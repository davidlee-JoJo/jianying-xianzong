/* ================================================================
   演出層：CG 全畫面插圖、章節字卡
   - 圖片載入完成才顯示，避免閃出佔位圖
   - 可點擊 / Space / Enter 跳過；字卡預設自動停留
   ================================================================ */

import { assets } from '../assets/loader';
import { audio } from '../core/audio';
import { el, wait } from '../core/util';

export interface CineOpts {
  kind: 'cg' | 'card';
  /** 主圖：CG 檔名或 ui_chapter_0X */
  image: string;
  /** 字卡：上排（第幾章）；CG：說明文字 */
  caption?: string;
  /** 字卡：下排（章節名） */
  sub?: string;
  /** 字卡背景圖（預設 cg_chapter_title） */
  backdrop?: string;
  /** 自動停留毫秒；0 = 等玩家點擊 */
  hold?: number;
}

const SKIP_KEYS = new Set(['Space', 'Enter', 'KeyE', 'KeyZ', 'Escape']);

export class Cinematic {
  private layer: HTMLElement;
  private root: HTMLDivElement | null = null;
  private keyHandler: ((e: KeyboardEvent) => void) | null = null;
  private finish: (() => void) | null = null;
  private timer = 0;

  constructor(layer: HTMLElement) {
    this.layer = layer;
  }

  get visible() {
    return this.root != null;
  }

  async show(opts: CineOpts): Promise<void> {
    if (this.root) return;

    const ids = [opts.image];
    if (opts.kind === 'card' && opts.backdrop) ids.push(opts.backdrop);
    await assets.ensureMany(ids);

    const root = el('div', `cine cine-${opts.kind}`);
    const inner = el('div', 'cine-inner');

    if (opts.kind === 'cg') {
      const img = el('div', 'cine-img');
      img.style.backgroundImage = assets.cssUrl(opts.image);
      root.append(img, el('div', 'cine-shade'));
      if (opts.caption) {
        const cap = el('div', 'cine-caption');
        cap.textContent = opts.caption;
        root.appendChild(cap);
      }
    } else {
      const bg = el('div', 'cine-card-bg');
      if (opts.backdrop) bg.style.backgroundImage = assets.cssUrl(opts.backdrop);
      const plaque = el('div', 'cine-plaque');
      plaque.style.backgroundImage = assets.cssUrl(opts.image);
      const text = el('div', 'cine-card-text');
      const num = el('div', 'num');
      num.textContent = opts.caption ?? '';
      const rule = el('div', 'rule');
      const name = el('div', 'name');
      name.textContent = opts.sub ?? '';
      text.append(num, rule, name);
      plaque.appendChild(text);
      inner.appendChild(plaque);
      root.append(bg, inner);
    }

    const hint = el('div', 'cine-hint', opts.hold ? '點擊跳過' : '點擊繼續');
    root.appendChild(hint);

    this.layer.appendChild(root);
    this.root = root;

    /* 下一幀再上 opacity，讓 CSS transition 生效 */
    requestAnimationFrame(() => root.classList.add('on'));
    audio.play('open');

    await this.waitAdvance(opts.hold ?? 0);
    await this.close();
  }

  private waitAdvance(hold: number): Promise<void> {
    return new Promise<void>((resolve) => {
      const root = this.root!;
      let done = false;

      const finish = () => {
        if (done) return;
        done = true;
        window.clearTimeout(this.timer);
        root.removeEventListener('click', finish);
        if (this.keyHandler) window.removeEventListener('keydown', this.keyHandler);
        this.keyHandler = null;
        this.finish = null;
        resolve();
      };

      this.finish = finish;
      root.addEventListener('click', finish);
      this.keyHandler = (e: KeyboardEvent) => {
        if (!SKIP_KEYS.has(e.code)) return;
        e.preventDefault();
        finish();
      };
      window.addEventListener('keydown', this.keyHandler);

      if (hold > 0) this.timer = window.setTimeout(finish, hold);
    });
  }

  private async close() {
    const root = this.root;
    if (!root) return;
    root.classList.remove('on');
    await wait(520);
    root.remove();
    if (this.root === root) this.root = null;
  }

  hide() {
    window.clearTimeout(this.timer);
    this.finish?.();
    this.finish = null;
    this.keyHandler = null;
    this.root?.remove();
    this.root = null;
  }
}
