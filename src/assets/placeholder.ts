/* ================================================================
   缺圖佔位圖：用 canvas 即時畫，不需要任何檔案。
   圖片一到位就自動被真實圖取代，程式零修改。
   ================================================================ */

import { hashStr } from '../core/util';

export type PlaceholderKind = 'bg' | 'cg' | 'portrait' | 'design' | 'walk' | 'battle' | 'icon' | 'fx' | 'ui';

const PALETTE: Record<PlaceholderKind, [string, string, string]> = {
  bg: ['#2c4038', '#4d7d6c', '#e8c877'],
  cg: ['#3a2a2a', '#7d4a3f', '#e8c877'],
  portrait: ['#26303a', '#4f6478', '#e8e0c8'],
  design: ['#26303a', '#4f6478', '#e8e0c8'],
  walk: ['#2a3832', '#4d7d6c', '#f0e6c8'],
  battle: ['#3a2a24', '#7d5240', '#f0c898'],
  icon: ['#2e3426', '#5f7050', '#f0e0b0'],
  fx: ['#000000', '#000000', '#ffffff'],
  ui: ['#1a1a1a', '#3a3a3a', '#c8a24a'],
};

function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

export function makePlaceholder(
  id: string,
  desc: string,
  kind: PlaceholderKind,
  w: number,
  h: number,
): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  const [c0, c1, accent] = PALETTE[kind] ?? PALETTE.ui;
  const seed = hashStr(id);

  /* 底色 */
  if (kind === 'fx') {
    g.fillStyle = '#000';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,255,255,0.25)';
    g.lineWidth = Math.max(2, w * 0.01);
    g.beginPath();
    g.arc(w / 2, h / 2, w * 0.3, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.5)';
    g.font = `${Math.round(w * 0.09)}px sans-serif`;
    g.textAlign = 'center';
    g.fillText('FX', w / 2, h * 0.54);
    return c;
  }

  const grad = g.createLinearGradient(0, 0, w * 0.4, h);
  grad.addColorStop(0, c0);
  grad.addColorStop(1, c1);
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);

  /* 裝飾紋理 */
  g.globalAlpha = 0.09;
  g.strokeStyle = accent;
  for (let i = 0; i < 14; i++) {
    const y = ((seed >> i) % 100) / 100 * h;
    g.beginPath();
    g.moveTo(0, y);
    g.bezierCurveTo(w * 0.3, y - h * 0.1, w * 0.7, y + h * 0.1, w, y - h * 0.04);
    g.stroke();
  }
  g.globalAlpha = 1;

  /* 角色剪影 */
  if (kind === 'portrait' || kind === 'design' || kind === 'battle' || kind === 'walk') {
    const cx = w / 2;
    const baseY = h * 0.94;
    const scale = kind === 'walk' ? 0.55 : 0.78;
    const bodyH = h * scale;

    /* 描邊 */
    g.strokeStyle = 'rgba(255,255,255,0.35)';
    g.lineWidth = Math.max(1, bodyH * 0.012);

    g.fillStyle = 'rgba(232,224,200,0.62)';
    /* 頭 */
    g.beginPath();
    g.arc(cx, baseY - bodyH * 0.86, bodyH * 0.075, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    /* 身體 */
    roundRect(g, cx - bodyH * 0.085, baseY - bodyH * 0.78, bodyH * 0.17, bodyH * 0.5, bodyH * 0.03);
    g.fill();
    g.stroke();
    /* 腿 */
    roundRect(g, cx - bodyH * 0.075, baseY - bodyH * 0.3, bodyH * 0.06, bodyH * 0.3, bodyH * 0.02);
    g.fill();
    g.stroke();
    roundRect(g, cx + bodyH * 0.015, baseY - bodyH * 0.3, bodyH * 0.06, bodyH * 0.3, bodyH * 0.02);
    g.fill();
    g.stroke();
  }

  if (kind === 'icon') {
    g.globalAlpha = 0.85;
    g.strokeStyle = accent;
    g.lineWidth = Math.max(1, w * 0.02);
    roundRect(g, w * 0.1, h * 0.1, w * 0.8, h * 0.8, w * 0.14);
    g.stroke();
    g.globalAlpha = 1;
  }

  /* 標籤：只在大圖上顯示，小圖改用角落小字，避免遮住角色 */
  const big = kind === 'bg' || kind === 'cg';
  const showBox = big;

  if (showBox) {
    const fs = Math.max(10, Math.min(w, h) * 0.035);
    g.font = `600 ${fs}px system-ui, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';

    /* 放在畫面下方，避免遮住置中的 UI */
    const ly = h * 0.86;
    const label = desc || id;
    const tw = g.measureText(label).width;
    const pad = fs * 0.6;
    g.fillStyle = 'rgba(0,0,0,0.45)';
    roundRect(g, w / 2 - tw / 2 - pad, ly - fs * 0.8, tw + pad * 2, fs * 1.6, fs * 0.5);
    g.fill();

    g.fillStyle = accent;
    g.fillText(label, w / 2, ly);

    g.font = `500 ${fs * 0.62}px ui-monospace, monospace`;
    g.fillStyle = 'rgba(255,255,255,0.45)';
    g.fillText(id, w / 2, ly + fs * 1.35);
  } else {
    const fs = Math.max(8, Math.min(w, h) * 0.085);
    g.font = `500 ${fs}px ui-monospace, monospace`;
    g.textAlign = 'center';
    g.textBaseline = 'bottom';
    g.fillStyle = 'rgba(0,0,0,0.45)';
    g.fillText(id, w / 2 + 1, h - 3 + 1);
    g.fillStyle = accent;
    g.fillText(id, w / 2, h - 3);
  }

  return c;
}
