/* ================================================================
   手機虛擬搖桿
   - 只在觸控裝置顯示（指標為 coarse 或有觸控點）
   - 輸出 -1~1 的向量給 Scene，鍵盤與點擊移動仍可並用
   ================================================================ */

import { el } from '../core/util';

const RADIUS = 44;

export class Joystick {
  private root: HTMLDivElement;
  private knob: HTMLDivElement;
  private pointerId = -1;
  private center = { x: 0, y: 0 };
  private visible = false;
  private supported =
    typeof window !== 'undefined' &&
    (window.matchMedia('(pointer: coarse)').matches ||
      new URLSearchParams(window.location.search).has('touch'));

  /** 每次方向改變時回呼（x, y 為 -1~1） */
  onChange: (x: number, y: number) => void = () => {};

  constructor(layer: HTMLElement) {
    this.root = el('div', 'joystick');
    this.knob = el('div', 'joystick-knob');
    this.root.appendChild(this.knob);
    this.root.style.display = 'none';
    layer.appendChild(this.root);

    this.root.addEventListener('pointerdown', this.onDown);
    this.root.addEventListener('pointermove', this.onMove);
    this.root.addEventListener('pointerup', this.onUp);
    this.root.addEventListener('pointercancel', this.onUp);
    this.root.addEventListener('lostpointercapture', this.onUp);
    /* 避免拖動時頁面捲動／縮放 */
    this.root.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  }

  private onDown = (e: PointerEvent) => {
    if (this.pointerId !== -1) return;
    e.preventDefault();
    this.pointerId = e.pointerId;
    try {
      this.root.setPointerCapture(e.pointerId);
    } catch {
      /* 合成事件沒有真實指標，忽略 */
    }

    const r = this.root.getBoundingClientRect();
    this.center = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    this.update(e.clientX, e.clientY);
  };

  private onMove = (e: PointerEvent) => {
    if (e.pointerId !== this.pointerId) return;
    e.preventDefault();
    this.update(e.clientX, e.clientY);
  };

  private onUp = (e: PointerEvent) => {
    if (e.pointerId !== this.pointerId) return;
    this.pointerId = -1;
    this.reset();
  };

  private update(cx: number, cy: number) {
    let dx = cx - this.center.x;
    let dy = cy - this.center.y;
    const d = Math.hypot(dx, dy);
    if (d > RADIUS) {
      dx = (dx / d) * RADIUS;
      dy = (dy / d) * RADIUS;
    }
    this.knob.style.transform = `translate(${dx}px, ${dy}px)`;
    this.onChange(dx / RADIUS, dy / RADIUS);
  }

  private reset() {
    this.knob.style.transform = 'translate(0, 0)';
    this.onChange(0, 0);
  }

  /** 依遊戲狀態顯示／隱藏；隱藏時會歸零，避免角色繼續走 */
  setEnabled(on: boolean) {
    const show = this.supported && on;
    if (this.visible === show) return;
    this.visible = show;
    this.root.style.display = show ? '' : 'none';
    if (!show) {
      this.pointerId = -1;
      this.reset();
    }
  }

  get isVisible() {
    return this.visible;
  }
}
