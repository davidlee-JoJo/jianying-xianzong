/* ================================================================
   特效層：粒子、刀光、傷害數字、震動、閃光、hit-stop
   ================================================================ */

import type { Element } from '../core/types';
import { clamp, rand } from '../core/util';

export const ELEMENT_COLOR: Record<Element, string> = {
  metal: '#f0d78a',
  wood: '#7fbf6a',
  water: '#6fb6e8',
  fire: '#ef7a4a',
  earth: '#c79a63',
  none: '#e8e0c8',
};

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  color: string;
  gravity: number;
  drag: number;
  glow: boolean;
}

interface Slash {
  x: number;
  y: number;
  angle: number;
  len: number;
  life: number;
  max: number;
  color: string;
}

export class FX {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private uiLayer: HTMLElement;
  private stage: HTMLElement;

  private particles: Particle[] = [];
  private slashes: Slash[] = [];

  private shakeMag = 0;
  private shakeLeft = 0;
  private shakeDur = 0;

  private flashEl: HTMLDivElement;
  private flashLeft = 0;

  private tintEl: HTMLDivElement;
  private tintTimeout = 0;

  hitStop = 0;

  constructor(canvas: HTMLCanvasElement, uiLayer: HTMLElement, stage: HTMLElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.uiLayer = uiLayer;
    this.stage = stage;

    this.flashEl = document.createElement('div');
    this.flashEl.className = 'screen-tint';
    this.flashEl.style.background = '#fff';
    uiLayer.appendChild(this.flashEl);

    this.tintEl = document.createElement('div');
    this.tintEl.className = 'screen-tint';
    uiLayer.appendChild(this.tintEl);
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const r = this.canvas.getBoundingClientRect();
    this.canvas.width = Math.max(1, Math.round(r.width * dpr));
    this.canvas.height = Math.max(1, Math.round(r.height * dpr));
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  get width() {
    return this.canvas.width / Math.min(window.devicePixelRatio || 1, 2);
  }
  get height() {
    return this.canvas.height / Math.min(window.devicePixelRatio || 1, 2);
  }

  /* ---------------- 粒子 ---------------- */

  burst(
    x: number,
    y: number,
    opts: {
      color: string;
      count?: number;
      speed?: number;
      size?: number;
      gravity?: number;
      life?: number;
      spread?: number;
      dir?: number;
      glow?: boolean;
    },
  ) {
    const {
      color,
      count = 18,
      speed = 260,
      size = 4,
      gravity = 420,
      life = 0.7,
      spread = Math.PI * 2,
      dir = -Math.PI / 2,
      glow = true,
    } = opts;

    for (let i = 0; i < count; i++) {
      const a = dir + rand(-spread / 2, spread / 2);
      const s = speed * rand(0.35, 1);
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        life: life * rand(0.6, 1),
        max: life,
        size: size * rand(0.6, 1.4),
        color,
        gravity,
        drag: 0.92,
        glow,
      });
    }
    if (this.particles.length > 900) this.particles.splice(0, this.particles.length - 900);
  }

  slash(x: number, y: number, angle: number, color: string, len = 180) {
    this.slashes.push({ x, y, angle, len, life: 0.22, max: 0.22, color });
  }

  /* ---------------- 傷害數字 ---------------- */

  number(x: number, y: number, text: string, kind: 'normal' | 'crit' | 'heal' | 'weak' | 'miss' = 'normal') {
    const d = document.createElement('div');
    d.className = `dmg ${kind === 'normal' ? '' : kind}`;
    d.textContent = text;
    d.style.left = `${(x / this.width) * 100}%`;
    d.style.top = `${(y / this.height) * 100}%`;
    this.uiLayer.appendChild(d);
    window.setTimeout(() => d.remove(), 900);
  }

  /* ---------------- 鏡頭 ---------------- */

  shake(mag = 8, dur = 0.28) {
    this.shakeMag = Math.max(this.shakeMag, mag);
    this.shakeDur = Math.max(this.shakeDur, dur);
    this.shakeLeft = Math.max(this.shakeLeft, dur);
  }

  flash(color = '#fff', dur = 0.18) {
    this.flashEl.style.background = color;
    this.flashEl.classList.add('on');
    this.flashLeft = dur;
  }

  tint(color: string, ms = 900) {
    this.tintEl.style.background = color;
    this.tintEl.classList.add('on');
    window.clearTimeout(this.tintTimeout);
    this.tintTimeout = window.setTimeout(() => this.tintEl.classList.remove('on'), ms);
  }

  stop(ms = 90) {
    this.hitStop = Math.max(this.hitStop, ms / 1000);
  }

  /* ---------------- 更新 ---------------- */

  update(dt: number) {
    /* 粒子 */
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.vx *= Math.pow(p.drag, dt * 60);
      p.vy *= Math.pow(p.drag, dt * 60);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    for (let i = this.slashes.length - 1; i >= 0; i--) {
      const s = this.slashes[i];
      s.life -= dt;
      if (s.life <= 0) this.slashes.splice(i, 1);
    }

    /* 閃光 */
    if (this.flashLeft > 0) {
      this.flashLeft -= dt;
      if (this.flashLeft <= 0) this.flashEl.classList.remove('on');
    }

    /* 震動 */
    if (this.shakeLeft > 0) {
      this.shakeLeft -= dt;
      const k = clamp(this.shakeLeft / Math.max(0.0001, this.shakeDur), 0, 1);
      const m = this.shakeMag * k * k;
      const dx = rand(-m, m);
      const dy = rand(-m, m);
      this.stage.style.transform = `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px)`;
      if (this.shakeLeft <= 0) {
        this.stage.style.transform = '';
        this.shakeMag = 0;
      }
    }

    if (this.hitStop > 0) this.hitStop = Math.max(0, this.hitStop - dt);
  }

  draw() {
    const g = this.ctx;
    const w = this.width;
    const h = this.height;
    g.clearRect(0, 0, w, h);

    g.globalCompositeOperation = 'lighter';

    for (const p of this.particles) {
      const a = clamp(p.life / p.max, 0, 1);
      g.globalAlpha = a;
      if (p.glow) {
        g.shadowBlur = p.size * 4;
        g.shadowColor = p.color;
      }
      g.fillStyle = p.color;
      g.beginPath();
      g.arc(p.x, p.y, Math.max(0.5, p.size * a), 0, Math.PI * 2);
      g.fill();
    }
    g.shadowBlur = 0;

    for (const s of this.slashes) {
      const a = clamp(s.life / s.max, 0, 1);
      const grow = 1 - a;
      g.save();
      g.translate(s.x, s.y);
      g.rotate(s.angle);
      g.globalAlpha = a;
      g.shadowBlur = 22;
      g.shadowColor = s.color;
      const grad = g.createLinearGradient(-s.len / 2, 0, s.len / 2, 0);
      grad.addColorStop(0, 'transparent');
      grad.addColorStop(0.45, s.color);
      grad.addColorStop(0.55, '#ffffff');
      grad.addColorStop(0.7, s.color);
      grad.addColorStop(1, 'transparent');
      g.strokeStyle = grad;
      g.lineWidth = 3 + grow * 5;
      g.beginPath();
      g.moveTo(-s.len / 2, 0);
      g.quadraticCurveTo(0, -26 * (1 - a), s.len / 2, 0);
      g.stroke();
      g.restore();
    }

    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
  }

  clear() {
    this.particles.length = 0;
    this.slashes.length = 0;
    this.hitStop = 0;
    this.ctx.clearRect(0, 0, this.width, this.height);
  }
}
