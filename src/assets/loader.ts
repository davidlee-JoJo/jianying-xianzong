/* ================================================================
   資源載入器（延遲載入版）
   - 開機只讀 manifest 與少量必要圖，其餘依需求載入
   - 缺圖自動生成佔位圖，遊戲永遠可跑
   - 支援 sprite sheet 的動畫取幀
   - 依 anim-scale.json 校正動作圖的角色本體大小
   ================================================================ */

import { makePlaceholder, type PlaceholderKind } from './placeholder';

export interface SheetInfo {
  rows: number;
  cols: number;
  cellW: number;
  cellH: number;
  /** rows = 每個動作一列（行走圖）；grid = 依序排滿換列 */
  layout?: 'rows' | 'grid';
}

export interface AnimInfo {
  frames: number;
  fps: number;
  loop: boolean;
  /** 在 atlas 中的列 */
  row: number;
  /** 在該列中的起始格 */
  offset: number;
}

export interface ImageEntry {
  id: string;
  path: string;
  kind: PlaceholderKind;
  desc: string;
  w: number;
  h: number;
  sheet?: SheetInfo;
  frames?: number;
  pivot?: [number, number];
  anims?: Record<string, AnimInfo>;
}

interface Manifest {
  generated: string;
  count: number;
  images: Record<string, ImageEntry>;
}

type Drawable = HTMLImageElement | HTMLCanvasElement;

const BASE = import.meta.env.BASE_URL;

/** 開機就載入的少量必要圖（標題畫面用） */
const BOOT_IDS = ['bg_title', 'ui_logo'];

/** 同時下載張數；延遲載入時不宜太高，避免卡住主執行緒 */
const MAX_CONCURRENT = 6;

export class Assets {
  private data = new Map<string, Drawable>();
  private meta = new Map<string, ImageEntry>();
  private placeholderCache = new Map<string, HTMLCanvasElement>();
  /** 真正載入成功的圖（佔位圖不算） */
  private real = new Set<string>();
  /** 載入失敗（缺檔），不再重試 */
  private failed = new Set<string>();
  /** 已排入佇列或載入中 */
  private queued = new Set<string>();
  private queue: string[] = [];
  private active = 0;
  private waiters = new Map<string, (() => void)[]>();
  /** atlas id → 動作 → 縮放倍率 */
  private animScale = new Map<string, Record<string, number>>();

  missing: string[] = [];
  loadedCount = 0;
  totalCount = 0;

  /**
   * 讀 manifest，並只預載標題畫面需要的圖。
   * 其餘素材在第一次被繪製時自動排入佇列（見 get）。
   */
  async load(onProgress?: (done: number, total: number) => void): Promise<void> {
    const res = await fetch(`${BASE}assets/manifest.json`, { cache: 'no-cache' });
    if (!res.ok) throw new Error('找不到 assets/manifest.json，請先執行 npm run manifest');
    const manifest = (await res.json()) as Manifest;

    const entries = Object.values(manifest.images);
    this.totalCount = entries.length;
    for (const e of entries) this.meta.set(e.id, e);

    await this.loadAnimScale();

    const boot = BOOT_IDS.filter((id) => this.meta.has(id));
    let done = 0;
    onProgress?.(0, boot.length);
    await Promise.all(
      boot.map(async (id) => {
        await this.ensure(id);
        onProgress?.(++done, boot.length);
      }),
    );
  }

  private async loadAnimScale() {
    try {
      const res = await fetch(`${BASE}assets/anim-scale.json`, { cache: 'no-cache' });
      if (!res.ok) return;
      const data = (await res.json()) as Record<string, Record<string, number>>;
      for (const [id, anims] of Object.entries(data)) this.animScale.set(id, anims);
    } catch {
      /* 沒有校正表也能玩 */
    }
  }

  /* ---------------- 佇列 ---------------- */

  private enqueue(id: string) {
    if (this.data.has(id) || this.failed.has(id) || this.queued.has(id)) return;
    if (!this.meta.has(id)) return;
    this.queued.add(id);
    this.queue.push(id);
    this.pump();
  }

  private pump() {
    while (this.active < MAX_CONCURRENT && this.queue.length) {
      const id = this.queue.shift()!;
      this.active++;
      void this.loadAndStore(id).finally(() => {
        this.active--;
        this.queued.delete(id);
        this.pump();
      });
    }
  }

  private async loadAndStore(id: string) {
    const meta = this.meta.get(id);
    if (!meta) return;
    const r = await this.loadOne(meta);
    this.data.set(id, r.drawable);
    if (r.real) {
      this.real.add(id);
    } else {
      this.failed.add(id);
      if (!this.missing.includes(id)) this.missing.push(id);
    }
    this.loadedCount++;

    const ws = this.waiters.get(id);
    if (ws) {
      this.waiters.delete(id);
      for (const w of ws) w();
    }
  }

  /** 確保某張圖已載入（會等待）；缺圖或不存在時直接完成 */
  ensure(id: string): Promise<void> {
    if (this.data.has(id) || this.failed.has(id) || !this.meta.has(id)) return Promise.resolve();
    return new Promise<void>((resolve) => {
      const list = this.waiters.get(id) ?? [];
      list.push(resolve);
      this.waiters.set(id, list);
      this.enqueue(id);
    });
  }

  /** 一次確保多張圖 */
  ensureMany(ids: readonly string[]): Promise<void> {
    return Promise.all([...new Set(ids)].map((id) => this.ensure(id))).then(() => undefined);
  }

  /** 只排隊、不等待（畫面每幀呼叫時用） */
  request(id: string) {
    this.enqueue(id);
  }

  private async loadOne(e: ImageEntry): Promise<{ drawable: Drawable; real: boolean }> {
    const url = `${BASE}${e.path}`;
    try {
      const img = new Image();
      img.decoding = 'async';
      img.src = url;
      await img.decode();
      if (!img.naturalWidth) throw new Error('empty');
      return { drawable: img, real: true };
    } catch {
      return { drawable: this.placeholder(e), real: false };
    }
  }

  placeholder(e: ImageEntry): HTMLCanvasElement {
    const cached = this.placeholderCache.get(e.id);
    if (cached) return cached;

    const { w, h } = this.placeholderSize(e);
    const c = makePlaceholder(e.id, e.desc, e.kind, w, h);
    this.placeholderCache.set(e.id, c);
    return c;
  }

  private placeholderSize(e: ImageEntry) {
    switch (e.kind) {
      case 'bg':
      case 'cg':
        return { w: 640, h: 360 };
      case 'portrait':
      case 'design':
        return { w: 256, h: 384 };
      case 'battle':
        return { w: 256, h: 340 };
      case 'walk':
        return { w: 96, h: 128 };
      case 'fx':
        return { w: 128, h: 128 };
      default:
        return { w: 128, h: 128 };
    }
  }

  get(id: string): Drawable | null {
    const hit = this.data.get(id);
    if (hit) return hit;
    const meta = this.meta.get(id);
    if (meta) {
      /* 第一次被畫到才載入，之後自動替換成真圖 */
      this.enqueue(id);
      return this.placeholder(meta);
    }
    return null;
  }

  info(id: string): ImageEntry | undefined {
    return this.meta.get(id);
  }

  has(id: string) {
    return this.real.has(id);
  }

  /** 已載入或已確定缺圖（不會再變動） */
  isSettled(id: string) {
    return this.data.has(id) || this.failed.has(id);
  }

  /** 除錯用：目前載入進度 */
  stats() {
    return {
      total: this.totalCount,
      loaded: this.loadedCount,
      missing: this.missing.length,
      pending: this.queue.length + this.active,
    };
  }

  /* ---------------- 繪製輔助 ---------------- */

  /** 以 cover 方式填滿（背景用） */
  drawCover(ctx: CanvasRenderingContext2D, id: string, x: number, y: number, w: number, h: number) {
    const img = this.get(id);
    if (!img) return;
    const iw = img instanceof HTMLImageElement ? img.naturalWidth : img.width;
    const ih = img instanceof HTMLImageElement ? img.naturalHeight : img.height;
    if (!iw || !ih) return;
    const s = Math.max(w / iw, h / ih);
    const dw = iw * s;
    const dh = ih * s;
    ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  }

  /** 以 contain 方式，底部對齊 */
  drawFitBottom(ctx: CanvasRenderingContext2D, id: string, cx: number, bottomY: number, maxH: number) {
    const img = this.get(id);
    if (!img) return;
    const iw = img instanceof HTMLImageElement ? img.naturalWidth : img.width;
    const ih = img instanceof HTMLImageElement ? img.naturalHeight : img.height;
    if (!iw || !ih) return;
    const s = Math.min(maxH / ih, maxH / iw);
    const dw = iw * s;
    const dh = ih * s;
    ctx.drawImage(img, cx - dw / 2, bottomY - dh, dw, dh);
  }

  /**
   * 繪製 sprite sheet 的某一幀
   * @param t 經過秒數（會自動依 fps 循環）
   */
  drawFrame(
    ctx: CanvasRenderingContext2D,
    id: string,
    anim: string,
    t: number,
    cx: number,
    bottomY: number,
    maxH: number,
    flip = false,
  ) {
    const meta = this.meta.get(id);
    const img = this.get(id);
    if (!img || !meta) return;

    const iw = img instanceof HTMLImageElement ? img.naturalWidth : img.width;
    const ih = img instanceof HTMLImageElement ? img.naturalHeight : img.height;

    let sx = 0;
    let sy = 0;
    let sw = iw;
    let sh = ih;

    const sheet = meta.sheet;
    const info = meta.anims?.[anim];
    const isPlaceholder = !this.has(id);

    if (sheet && info && !isPlaceholder) {
      const local = Math.floor(t * info.fps) % Math.max(1, info.frames);
      if (sheet.layout === 'rows') {
        sx = local * sheet.cellW;
        sy = info.row * sheet.cellH;
      } else {
        const idx = info.offset + local;
        sx = (idx % sheet.cols) * sheet.cellW;
        sy = Math.floor(idx / sheet.cols) * sheet.cellH;
      }
      sw = sheet.cellW;
      sh = sheet.cellH;
    } else if (sheet && !isPlaceholder) {
      /* 沒有動畫資料：只取第一格 */
      sw = sheet.cellW;
      sh = sheet.cellH;
    }

    /* 動作圖的角色本體比 idle 小時，依量測結果放大，避免換動作就變小 */
    const animScale = isPlaceholder ? 1 : (this.animScale.get(id)?.[anim] ?? 1);
    const targetH = maxH * animScale;

    const s = targetH / sh;
    const dw = sw * s;
    const dh = sh * s;

    ctx.save();
    if (flip) {
      ctx.translate(cx, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(img, sx, sy, sw, sh, -dw / 2, bottomY - dh, dw, dh);
    } else {
      ctx.drawImage(img, sx, sy, sw, sh, cx - dw / 2, bottomY - dh, dw, dh);
    }
    ctx.restore();
  }

  /** 單張圖（立繪、圖示）以 contain 置中 */
  drawContain(ctx: CanvasRenderingContext2D, id: string, cx: number, cy: number, maxW: number, maxH: number) {
    const img = this.get(id);
    if (!img) return;
    const iw = img instanceof HTMLImageElement ? img.naturalWidth : img.width;
    const ih = img instanceof HTMLImageElement ? img.naturalHeight : img.height;
    if (!iw || !ih) return;
    const s = Math.min(maxW / iw, maxH / ih);
    const dw = iw * s;
    const dh = ih * s;
    ctx.drawImage(img, cx - dw / 2, cy - dh / 2, dw, dh);
  }

  /** 轉成 CSS url（給 DOM 背景用） */
  cssUrl(id: string): string {
    const meta = this.meta.get(id);
    if (!meta) return 'none';
    if (this.has(id)) return `url("${BASE}${meta.path}")`;
    const ph = this.get(id);
    if (ph instanceof HTMLCanvasElement) return `url("${ph.toDataURL()}")`;
    return 'none';
  }
}

export const assets = new Assets();
