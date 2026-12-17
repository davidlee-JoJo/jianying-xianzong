/* ================================================================
   場景：背景、角色走動、互動點、傳送點
   座標一律用 0~1 的歸一化值，繪製時才換算成像素
   ================================================================ */

import { assets } from '../assets/loader';
import { audio } from '../core/audio';
import type { ExitDef, MapDef, ObjectDef, Rect } from '../core/types';
import { clamp, dist } from '../core/util';
import { getChar, getMap } from '../data/db';
import { hasFlag, state } from '../game/state';

export interface Interactable {
  kind: 'npc' | 'object' | 'exit';
  id: string;
  label: string;
  x: number;
  y: number;
  npc?: { script: string; name: string };
  object?: ObjectDef;
  exit?: ExitDef;
}

type Dir = 'down' | 'left' | 'right' | 'up';

const GRID_W = 64;
const GRID_H = 36;
const SPEED = 0.2;

export class Scene {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;

  map: MapDef | null = null;
  /** 劇情暫時覆寫的背景；換地圖時清除 */
  bgOverride: string | null = null;
  player = { x: 0.5, y: 0.8, dir: 'down' as Dir, moving: false, animT: 0 };
  blocked = false;
  focus: Interactable | null = null;

  /** 虛擬搖桿輸入（-1~1），與鍵盤並用 */
  private virtual = { x: 0, y: 0 };

  private keys = new Set<string>();
  private path: { x: number; y: number }[] = [];
  private walkGrid = new Uint8Array(GRID_W * GRID_H);
  private exitCooldown = 0;
  private time = 0;
  private stepTimer = 0;

  onExit: ((exit: ExitDef) => void) | null = null;
  /** 點到需要旗標但尚未開放的出口 */
  onExitLocked: ((exit: ExitDef) => void) | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const r = this.canvas.getBoundingClientRect();
    this.canvas.width = Math.max(1, Math.round(r.width * dpr));
    this.canvas.height = Math.max(1, Math.round(r.height * dpr));
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /** 劇情換背景；傳 null 恢復地圖預設背景 */
  setBgOverride(id: string | null) {
    this.bgOverride = id;
  }

  /** 目前應繪製的背景（劇情覆寫 → 旗標替換 → 地圖預設） */
  displayBg(): string {
    if (this.bgOverride) return this.bgOverride;
    const map = this.map;
    if (!map) return 'bg_title';
    if (map.bgByFlag && hasFlag(map.bgByFlag.flag)) return map.bgByFlag.bg;
    return map.bg;
  }

  get w() {
    return this.canvas.width / Math.min(window.devicePixelRatio || 1, 2);
  }
  get h() {
    return this.canvas.height / Math.min(window.devicePixelRatio || 1, 2);
  }

  /* ---------------- 載入 ---------------- */

  load(mapId: string, at?: [number, number]) {
    const map = getMap(mapId);
    if (!map) {
      console.error('找不到地圖', mapId);
      return;
    }
    this.map = map;
    this.bgOverride = null;
    state.mapId = mapId;
    state.chapter = map.chapter;

    const p = at ?? map.spawn;
    this.player.x = p[0];
    this.player.y = p[1];
    this.player.dir = 'down';
    this.player.moving = false;
    this.path = [];
    this.exitCooldown = 0.6;
    this.blocked = false;
    this.pendingInteract = null;
    this.pendingExit = null;

    this.buildGrid();
  }

  /* ---------------- 可行走區域 ---------------- */

  private inRect(x: number, y: number, r: Rect) {
    return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  }

  isWalkable(x: number, y: number) {
    if (!this.map) return false;
    if (x < 0.01 || x > 0.99 || y < 0.02 || y > 0.99) return false;
    return this.map.walk.some((r) => this.inRect(x, y, r));
  }

  private buildGrid() {
    this.walkGrid.fill(0);
    for (let gy = 0; gy < GRID_H; gy++) {
      for (let gx = 0; gx < GRID_W; gx++) {
        const x = (gx + 0.5) / GRID_W;
        const y = (gy + 0.5) / GRID_H;
        this.walkGrid[gy * GRID_W + gx] = this.isWalkable(x, y) ? 1 : 0;
      }
    }
  }

  private cellWalkable(gx: number, gy: number) {
    if (gx < 0 || gy < 0 || gx >= GRID_W || gy >= GRID_H) return false;
    return this.walkGrid[gy * GRID_W + gx] === 1;
  }

  /** 直線是否可通行（取樣） */
  private lineWalkable(ax: number, ay: number, bx: number, by: number) {
    const d = dist(ax, ay, bx, by);
    const steps = Math.max(2, Math.ceil(d / 0.012));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      if (!this.isWalkable(ax + (bx - ax) * t, ay + (by - ay) * t)) return false;
    }
    return true;
  }

  /** A* 尋路 */
  private findPath(tx: number, ty: number): { x: number; y: number }[] {
    const sx = Math.floor(this.player.x * GRID_W);
    const sy = Math.floor(this.player.y * GRID_H);
    const gx = clamp(Math.floor(tx * GRID_W), 0, GRID_W - 1);
    const gy = clamp(Math.floor(ty * GRID_H), 0, GRID_H - 1);

    if (!this.cellWalkable(gx, gy)) return [];

    const idx = (x: number, y: number) => y * GRID_W + x;
    const open: number[] = [idx(sx, sy)];
    const came = new Map<number, number>();
    const gScore = new Map<number, number>([[idx(sx, sy), 0]]);
    const fScore = new Map<number, number>([[idx(sx, sy), 0]]);
    const goal = idx(gx, gy);

    const hfn = (x: number, y: number) => Math.hypot(x - gx, y - gy);

    let guard = 0;
    while (open.length && guard++ < 4000) {
      /* 取 f 最小 */
      let bestI = 0;
      let bestF = Infinity;
      for (let i = 0; i < open.length; i++) {
        const f = fScore.get(open[i]) ?? Infinity;
        if (f < bestF) {
          bestF = f;
          bestI = i;
        }
      }
      const cur = open.splice(bestI, 1)[0];
      if (cur === goal) break;

      const cx = cur % GRID_W;
      const cy = Math.floor(cur / GRID_W);

      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const nx = cx + dx;
          const ny = cy + dy;
          if (!this.cellWalkable(nx, ny)) continue;
          if (dx && dy && (!this.cellWalkable(cx + dx, cy) || !this.cellWalkable(cx, cy + dy))) continue;

          const nid = idx(nx, ny);
          const cost = dx && dy ? 1.414 : 1;
          const tentative = (gScore.get(cur) ?? Infinity) + cost;
          if (tentative < (gScore.get(nid) ?? Infinity)) {
            came.set(nid, cur);
            gScore.set(nid, tentative);
            fScore.set(nid, tentative + hfn(nx, ny));
            if (!open.includes(nid)) open.push(nid);
          }
        }
      }
    }

    if (!came.has(goal) && goal !== idx(sx, sy)) return [];

    const out: { x: number; y: number }[] = [];
    let cur = goal;
    let hops = 0;
    while (cur !== idx(sx, sy) && hops++ < 2000) {
      out.push({ x: ((cur % GRID_W) + 0.5) / GRID_W, y: (Math.floor(cur / GRID_W) + 0.5) / GRID_H });
      const prev = came.get(cur);
      if (prev == null) break;
      cur = prev;
    }
    out.reverse();

    /* 平滑：能直線到達的點就跳過 */
    const smooth: { x: number; y: number }[] = [];
    let ax = this.player.x;
    let ay = this.player.y;
    for (let i = 0; i < out.length; i++) {
      const p = out[i];
      const next = out[i + 1];
      if (!next || !this.lineWalkable(ax, ay, next.x, next.y)) {
        smooth.push(p);
        ax = p.x;
        ay = p.y;
      }
    }
    return smooth;
  }

  /* ---------------- 互動點 ---------------- */

  interactables(): Interactable[] {
    if (!this.map) return [];
    const list: Interactable[] = [];

    for (const n of this.map.npcs) {
      if (n.showIf && !hasFlag(n.showIf)) continue;
      if (n.hideIf && hasFlag(n.hideIf)) continue;
      list.push({
        kind: 'npc',
        id: n.id,
        label: n.name,
        x: n.x,
        y: n.y,
        npc: { script: n.script, name: n.name },
      });
    }

    for (const o of this.map.objects) {
      if (o.once && hasFlag(`obj_${o.id}`)) continue;
      if (o.hideIf && hasFlag(o.hideIf)) continue;
      if (o.showIf && !hasFlag(o.showIf)) continue;
      list.push({ kind: 'object', id: o.id, label: o.label, x: o.x, y: o.y, object: o });
    }

    for (const e of this.map.exits) {
      list.push({
        kind: 'exit',
        id: `${e.to}_${e.x}`,
        label: e.label,
        x: e.x + e.w / 2,
        y: e.y + e.h / 2,
        exit: e,
      });
    }

    return list;
  }

  /* ---------------- 更新 ---------------- */

  update(dt: number) {
    this.time += dt;
    if (this.exitCooldown > 0) this.exitCooldown -= dt;

    if (this.blocked || !this.map) {
      this.player.moving = false;
      return;
    }

    let vx = 0;
    let vy = 0;

    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) vx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) vx += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) vy -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) vy += 1;

    /* 虛擬搖桿優先，保留類比速度 */
    const vmag = Math.hypot(this.virtual.x, this.virtual.y);
    if (vmag > 0.08) {
      vx = this.virtual.x;
      vy = this.virtual.y;
    }

    const mag = Math.min(1, Math.hypot(vx, vy));
    if (mag > 0.08) {
      this.path = [];
      const len = Math.hypot(vx, vy) || 1;
      const nx = vx / len;
      const ny = vy / len;
      this.move(nx * SPEED * mag * dt, ny * SPEED * mag * dt);
      this.player.dir = Math.abs(nx) > Math.abs(ny) ? (nx > 0 ? 'right' : 'left') : ny > 0 ? 'down' : 'up';
      this.player.moving = true;
    } else if (this.path.length) {
      const next = this.path[0];
      const d = dist(this.player.x, this.player.y, next.x, next.y);
      if (d < 0.006) {
        this.path.shift();
        this.player.moving = this.path.length > 0;
      } else {
        const vx2 = (next.x - this.player.x) / d;
        const vy2 = (next.y - this.player.y) / d;
        this.move(vx2 * SPEED * dt, vy2 * SPEED * dt);
        this.player.dir =
          Math.abs(vx2) > Math.abs(vy2) ? (vx2 > 0 ? 'right' : 'left') : vy2 > 0 ? 'down' : 'up';
        this.player.moving = true;
      }
    } else {
      this.player.moving = false;
    }

    if (this.player.moving) {
      this.player.animT += dt;
      this.stepTimer += dt;
      if (this.stepTimer > 0.34) {
        this.stepTimer = 0;
        audio.play('step');
      }
    } else {
      this.player.animT = 0;
    }

    this.updateFocus();
    this.checkExits();
    this.updatePendingExit();
  }

  private move(dx: number, dy: number) {
    const nx = this.player.x + dx;
    if (this.isWalkable(nx, this.player.y)) this.player.x = nx;
    const ny = this.player.y + dy;
    if (this.isWalkable(this.player.x, ny)) this.player.y = ny;
    state.pos = [this.player.x, this.player.y];
  }

  private updateFocus() {
    this.focus = this.nearest();
  }

  /** 即時計算最近的互動物件（不依賴上一幀快取，避免輸入延遲） */
  nearest(): Interactable | null {
    const list = this.interactables().filter((i) => i.kind !== 'exit');
    let best: Interactable | null = null;
    let bestD = 0.075;
    for (const i of list) {
      const d = dist(this.player.x, this.player.y, i.x, i.y);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    return best;
  }

  private checkExits() {
    if (!this.map || this.exitCooldown > 0) return;
    for (const e of this.map.exits) {
      if (e.needFlag && !hasFlag(e.needFlag)) continue;
      if (this.inRect(this.player.x, this.player.y, e)) {
        this.exitCooldown = 1.2;
        this.pendingExit = null;
        audio.play('open');
        this.onExit?.(e);
        return;
      }
    }
  }

  /** 點擊出口後，若出口與可走區沒有重疊，走到附近也觸發 */
  private updatePendingExit() {
    const e = this.pendingExit;
    if (!e) return;
    if (this.exitCooldown > 0) return;
    if (e.needFlag && !hasFlag(e.needFlag)) {
      this.pendingExit = null;
      return;
    }
    if (this.distToRect(this.player.x, this.player.y, e) < 0.035) {
      this.pendingExit = null;
      this.exitCooldown = 1.2;
      audio.play('open');
      this.onExit?.(e);
      return;
    }
    if (!this.path.length) this.pendingExit = null;
  }

  /* ---------------- 輸入 ---------------- */

  keyDown(code: string) {
    this.keys.add(code);
  }

  keyUp(code: string) {
    this.keys.delete(code);
  }

  /** 虛擬搖桿輸入；放開時傳 0, 0 */
  setVirtual(x: number, y: number) {
    this.virtual.x = x;
    this.virtual.y = y;
  }

  pendingInteract: Interactable | null = null;
  private pendingExit: ExitDef | null = null;

  /** 滑鼠命中判定：NPC 用整個 sprite 範圍，物件用視覺範圍，出口用矩形 */
  hitTest(i: Interactable, nx: number, ny: number): boolean {
    if (i.kind === 'exit' && i.exit) {
      const e = i.exit;
      return (
        nx >= e.x - 0.015 &&
        nx <= e.x + e.w + 0.015 &&
        ny >= e.y - 0.02 &&
        ny <= e.y + e.h + 0.02
      );
    }
    if (i.kind === 'npc') {
      /* 行走圖高度約 0.24，寬度約 0.09（歸一化） */
      return nx >= i.x - 0.06 && nx <= i.x + 0.06 && ny >= i.y - 0.26 && ny <= i.y + 0.04;
    }
    const o = i.object;
    if (o?.kind === 'chest') {
      return nx >= i.x - 0.055 && nx <= i.x + 0.055 && ny >= i.y - 0.09 && ny <= i.y + 0.035;
    }
    /* 妖氣點：光環較大 */
    return Math.hypot(nx - i.x, ny - i.y) < 0.08;
  }

  /** 滑鼠目前是否停在可互動物件上（給 cursor 用） */
  hoverTarget(nx: number, ny: number): Interactable | null {
    const list = this.interactables();
    for (const i of list) {
      if (i.kind !== 'exit' && this.hitTest(i, nx, ny)) return i;
    }
    for (const i of list) {
      if (i.kind === 'exit' && this.hitTest(i, nx, ny)) return i;
    }
    return null;
  }

  /** 出口的可站立點：出口矩形與可走區的交集中心 */
  private exitApproachPoint(e: ExitDef): { x: number; y: number } | null {
    let best: { x: number; y: number } | null = null;
    let bestArea = 0;
    for (const r of this.map?.walk ?? []) {
      const x0 = Math.max(r.x, e.x);
      const x1 = Math.min(r.x + r.w, e.x + e.w);
      const y0 = Math.max(r.y, e.y);
      const y1 = Math.min(r.y + r.h, e.y + e.h);
      if (x1 - x0 > 0.005 && y1 - y0 > 0.005) {
        const area = (x1 - x0) * (y1 - y0);
        if (area > bestArea) {
          bestArea = area;
          best = { x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
        }
      }
    }
    if (best) return best;

    /* 沒有交集：在出口附近找最近的可走點 */
    let nearest: { x: number; y: number } | null = null;
    let bestD = Infinity;
    for (let i = 0; i <= 10; i++) {
      for (let j = 0; j <= 10; j++) {
        const x = e.x + (e.w * i) / 10;
        const y = e.y + (e.h * j) / 10;
        if (!this.isWalkable(x, y)) continue;
        const d = Math.hypot(x - (e.x + e.w / 2), y - (e.y + e.h / 2));
        if (d < bestD) {
          bestD = d;
          nearest = { x, y };
        }
      }
    }
    return nearest;
  }

  /** 找 NPC／物件旁邊可站的位置，避免尋路失敗 */
  private pathToInteract(i: Interactable) {
    const offsets: [number, number][] = [
      [0, 0.035],
      [0, 0.06],
      [-0.04, 0.04],
      [0.04, 0.04],
      [0, -0.05],
      [-0.05, 0],
      [0.05, 0],
    ];
    for (const [dx, dy] of offsets) {
      const p = this.findPath(i.x + dx, i.y + dy);
      if (p.length) {
        this.path = p;
        return;
      }
    }
  }

  /** 點到不可走的位置時，走到最近的可行走點 */
  private nearestWalkable(x: number, y: number): { x: number; y: number } | null {
    let best: { x: number; y: number } | null = null;
    let bestD = Infinity;
    for (const r of this.map?.walk ?? []) {
      const cx = clamp(x, r.x + 0.01, r.x + r.w - 0.01);
      const cy = clamp(y, r.y + 0.01, r.y + r.h - 0.01);
      if (!this.isWalkable(cx, cy)) continue;
      const d = Math.hypot(cx - x, cy - y);
      if (d < bestD) {
        bestD = d;
        best = { x: cx, y: cy };
      }
    }
    return best;
  }

  private distToRect(x: number, y: number, r: Rect) {
    const dx = Math.max(r.x - x, 0, x - (r.x + r.w));
    const dy = Math.max(r.y - y, 0, y - (r.y + r.h));
    return Math.hypot(dx, dy);
  }

  click(nx: number, ny: number) {
    if (this.blocked || !this.map) return;

    const list = this.interactables();

    /* 1. NPC／物件：整個 sprite 都可以點 */
    for (const i of list) {
      if (i.kind === 'exit') continue;
      if (!this.hitTest(i, nx, ny)) continue;
      this.pendingExit = null;
      this.pendingInteract = i;
      if (dist(this.player.x, this.player.y, i.x, i.y) > 0.07) this.pathToInteract(i);
      return;
    }

    /* 2. 出口：走到出口內，由 checkExits 自動觸發 */
    for (const i of list) {
      if (i.kind !== 'exit' || !i.exit) continue;
      if (!this.hitTest(i, nx, ny)) continue;
      if (i.exit.needFlag && !hasFlag(i.exit.needFlag)) {
        this.pendingInteract = null;
        this.pendingExit = null;
        this.onExitLocked?.(i.exit);
        return;
      }
      this.pendingInteract = null;
      this.pendingExit = i.exit;
      const at = this.exitApproachPoint(i.exit);
      if (!at) {
        this.pendingExit = null;
        return;
      }
      let p = this.findPath(at.x, at.y);
      if (!p.length) {
        /* 出口與可走區重疊很窄時，A* 格子中心可能落在外面；
           改走最近可走點，抵達後由 updatePendingExit 依距離觸發 */
        const near = this.nearestWalkable(at.x, at.y);
        if (near) p = this.findPath(near.x, near.y);
      }
      if (p.length) this.path = p;
      else this.pendingExit = null;
      return;
    }

    /* 3. 地面：直接尋路；點到不可走處就走到最近可走點 */
    this.pendingInteract = null;
    this.pendingExit = null;
    const p = this.findPath(nx, ny);
    if (p.length) {
      this.path = p;
      return;
    }
    const near = this.nearestWalkable(nx, ny);
    if (near) {
      const p2 = this.findPath(near.x, near.y);
      if (p2.length) this.path = p2;
    }
  }

  /** 主迴圈每幀呼叫；若已抵達待互動目標則回傳它 */
  consumePending(): Interactable | null {
    if (!this.pendingInteract) return null;
    const i = this.pendingInteract;
    if (dist(this.player.x, this.player.y, i.x, i.y) < 0.09) {
      this.pendingInteract = null;
      return i;
    }
    if (!this.path.length) this.pendingInteract = null;
    return null;
  }

  /* ---------------- 繪製 ---------------- */

  render() {
    const g = this.ctx;
    const W = this.w;
    const H = this.h;
    if (!this.map) {
      g.clearRect(0, 0, W, H);
      return;
    }

    assets.drawCover(g, this.displayBg(), 0, 0, W, H);

    /* 場景暗角，讓角色更突出 */
    const vg = g.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 0.95);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.24)');
    g.fillStyle = vg;
    g.fillRect(0, 0, W, H);

    /* 劇情背景覆寫時只顯示該場景，不畫地圖 NPC、寶箱、玩家與出口提示 */
    if (this.bgOverride) return;

    const drawList: { y: number; fn: () => void }[] = [];

    /* NPC */
    for (const n of this.map.npcs) {
      if (n.showIf && !hasFlag(n.showIf)) continue;
      if (n.hideIf && hasFlag(n.hideIf)) continue;
      drawList.push({
        y: n.y,
        fn: () => {
          this.shadow(n.x, n.y, H * 0.075);
          assets.drawFrame(g, n.sprite, 'down', 0, n.x * W, n.y * H, H * 0.24);
          /* 對話提示 */
          const bob = Math.sin(this.time * 3) * 3;
          g.fillStyle = '#e8c877';
          g.globalAlpha = 0.85;
          g.beginPath();
          g.arc(n.x * W, n.y * H - H * 0.29 + bob, 3.5, 0, Math.PI * 2);
          g.fill();
          g.globalAlpha = 1;
        },
      });
    }

    /* 物件 */
    for (const o of this.map.objects) {
      if (o.once && hasFlag(`obj_${o.id}`)) continue;
      if (o.hideIf && hasFlag(o.hideIf)) continue;
      if (o.showIf && !hasFlag(o.showIf)) continue;
      drawList.push({
        y: o.y,
        fn: () => this.drawObject(o, W, H),
      });
    }

    /* 玩家 */
    drawList.push({
      y: this.player.y,
      fn: () => {
        const id = getChar('chuyunche')?.walk ?? 'walk_chuyunche';
        this.shadow(this.player.x, this.player.y, H * 0.08);
        assets.drawFrame(
          g,
          id,
          this.player.dir,
          this.player.moving ? this.player.animT : 0,
          this.player.x * W,
          this.player.y * H,
          H * 0.26,
        );
      },
    });

    drawList.sort((a, b) => a.y - b.y);
    for (const d of drawList) d.fn();

    /* 互動提示 */
    if (this.focus && !this.blocked) {
      const i = this.focus;
      const label = `E　${i.label}`;
      g.font = `600 ${Math.round(H * 0.024)}px "Noto Sans TC", system-ui, sans-serif`;
      const tw = g.measureText(label).width;
      const bw = tw + H * 0.05;
      const bh = H * 0.048;
      const bx = i.x * W - bw / 2;
      const by = i.y * H - H * 0.33;

      g.fillStyle = 'rgba(18,24,15,0.86)';
      g.strokeStyle = 'rgba(200,162,74,0.6)';
      g.lineWidth = 1;
      const r = bh / 2;
      g.beginPath();
      g.moveTo(bx + r, by);
      g.arcTo(bx + bw, by, bx + bw, by + bh, r);
      g.arcTo(bx + bw, by + bh, bx, by + bh, r);
      g.arcTo(bx, by + bh, bx, by, r);
      g.arcTo(bx, by, bx + bw, by, r);
      g.closePath();
      g.fill();
      g.stroke();

      g.fillStyle = '#f6f1e4';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(label, i.x * W, by + bh / 2 + 1);
    }

    /* 傳送點提示 */
    if (this.map.exits.length) {
      for (const e of this.map.exits) {
        const cx = (e.x + e.w / 2) * W;
        const cy = (e.y + e.h / 2) * H;
        const pulse = 0.5 + 0.5 * Math.sin(this.time * 2.4);
        g.strokeStyle = `rgba(232,200,119,${0.25 + pulse * 0.35})`;
        g.lineWidth = 2;
        g.beginPath();
        g.arc(cx, cy, H * 0.03 + pulse * 4, 0, Math.PI * 2);
        g.stroke();
      }
    }
  }

  private shadow(nx: number, ny: number, size: number) {
    const g = this.ctx;
    const W = this.w;
    const H = this.h;
    g.save();
    g.globalAlpha = 0.35;
    g.fillStyle = '#000';
    g.beginPath();
    g.ellipse(nx * W, ny * H, size, size * 0.32, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  private drawObject(o: ObjectDef, W: number, H: number) {
    const g = this.ctx;
    const cx = o.x * W;
    const cy = o.y * H;
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 2.2 + o.x * 10);

    if (o.kind === 'chest') {
      g.save();
      g.translate(cx, cy);
      const s = H * 0.05;
      g.fillStyle = '#6b4a2b';
      g.fillRect(-s, -s * 0.9, s * 2, s * 1.1);
      g.fillStyle = '#8a6438';
      g.fillRect(-s, -s * 1.25, s * 2, s * 0.5);
      g.strokeStyle = '#c8a24a';
      g.lineWidth = 1.5;
      g.strokeRect(-s, -s * 0.9, s * 2, s * 1.1);
      g.fillStyle = '#c8a24a';
      g.fillRect(-s * 0.12, -s * 0.55, s * 0.24, s * 0.35);
      g.restore();
    } else {
      /* 妖氣點：旋轉的光環 */
      g.save();
      g.translate(cx, cy);
      g.rotate(this.time * 0.8);
      g.strokeStyle = `rgba(200,80,80,${0.35 + pulse * 0.4})`;
      g.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        g.beginPath();
        g.arc(0, 0, H * (0.022 + i * 0.012), i * 1.1, i * 1.1 + Math.PI * 1.2);
        g.stroke();
      }
      g.restore();

      g.save();
      g.globalAlpha = 0.3 + pulse * 0.4;
      const grad = g.createRadialGradient(cx, cy, 0, cx, cy, H * 0.09);
      grad.addColorStop(0, 'rgba(220,90,90,0.55)');
      grad.addColorStop(1, 'rgba(220,90,90,0)');
      g.fillStyle = grad;
      g.beginPath();
      g.arc(cx, cy, H * 0.09, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
  }
}
