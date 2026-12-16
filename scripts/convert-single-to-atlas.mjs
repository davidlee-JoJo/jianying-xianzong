/**
 * 把「單張 AI 圖」轉成正確的 sprite atlas
 * ---------------------------------------------------------------
 * 背景：Wave 0/1 匯入的 30 張 sprite 素材其實都是單張 2048×2048
 *       白底插畫，不是工作單要求的格狀 atlas。`drawFrame()` 會依
 *       manifest 的 cellW/cellH 去切左上角，結果畫面出現白方塊。
 *
 * 這支工具會：
 *   1. 備份原圖到 backup/single-images/<檔名>.png（只備份一次）
 *   2. 白底去背（邊界 flood fill + 半透明陰影 + 封閉白色區塊）
 *   3. 依 alpha 裁掉多餘留白，縮放進每一格
 *   4. 用平移／旋轉／縮放產生逐幀動作（idle / walk / attack / …）
 *   5. 輸出成 manifest 指定的 cols×cellW、rows×cellH 尺寸
 *
 * 用法：
 *   npm run atlas:single                轉換全部（已轉過的會跳過）
 *   npm run atlas:single -- --only=walk_chuyunche
 *   npm run atlas:single -- --dry
 *   npm run atlas:single -- --force     從備份重新轉換
 *
 * 注意：`fx_*` 是黑底，不做去背，只做縮放與動態。
 * 完成後請執行 `npm run webp`，把 public/assets 的 PNG 轉成遊戲用的 WebP。
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { constants as fsConst } from 'node:fs';
import { PNG } from 'pngjs';

const ROOT = path.resolve('public/assets');
const MANIFEST = path.join(ROOT, 'manifest.json');
const BACKUP = path.resolve('backup/single-images');
/** WebP 轉檔後，PNG 原檔會移到這裡；作者流程可從這裡重讀 */
const BACKUP_PNG = path.resolve('backup/assets-png');

const args = process.argv.slice(2);
const DRY = args.includes('--dry');
const FORCE = args.includes('--force');
const ONLY = args.find((a) => a.startsWith('--only='))?.split('=')[1] ?? null;

/** 只有這些 ID 需要挖掉封閉白色區塊（劍氣內側、腿間空隙）；其他角色保留白色衣料 */
const REMOVE_POCKETS = new Set([
  'walk_chuyunche',
  'bat_chuyunche_attack',
  'bat_chuyunche_cast',
  'bat_chuyunche_hurt',
  'bat_chuyunche_idle',
  'bat_chuyunche_victory',
  'enemy_wolf',
  'enemy_boar',
  'boss_wolf_king',
]);

/* ------------------------------------------------------------------ */
/* 影像工具                                                            */
/* ------------------------------------------------------------------ */

function blank(w, h) {
  const png = new PNG({ width: w, height: h });
  png.data.fill(0);
  return png;
}

const sat = (d, i) => Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]);
const bri = (d, i) => Math.max(d[i], d[i + 1], d[i + 2]);

/** 邊界平均亮度，用來判斷白底或黑底 */
function borderBrightness(img) {
  const { width: W, height: H, data } = img;
  let sum = 0;
  let n = 0;
  const step = Math.max(1, Math.floor(Math.min(W, H) / 64));
  for (let x = 0; x < W; x += step) {
    for (const y of [0, H - 1]) {
      const i = (y * W + x) * 4;
      sum += bri(data, i);
      n++;
    }
  }
  for (let y = 0; y < H; y += step) {
    for (const x of [0, W - 1]) {
      const i = (y * W + x) * 4;
      sum += bri(data, i);
      n++;
    }
  }
  return n ? sum / n : 255;
}

/** 從影像邊界 flood fill，找出與外界相連的背景（含柔和陰影） */
function backgroundMask(img, strict = false) {
  const { width: W, height: H, data } = img;
  const seen = new Uint8Array(W * H);
  const q = new Int32Array(W * H);
  let qh = 0;
  let qt = 0;

  /* strict：保護有色衣料（例如蘇綰的綠裙），只吃近白與中性灰陰影 */
  const pass = strict
    ? (i) => (bri(data, i) >= 235 && sat(data, i) <= 16) || (bri(data, i) >= 150 && sat(data, i) <= 10)
    : (i) => bri(data, i) >= 150 && sat(data, i) <= 30;
  const push = (x, y) => {
    const p = y * W + x;
    if (seen[p] || !pass(p * 4)) return;
    seen[p] = 1;
    q[qt++] = p;
  };

  for (let x = 0; x < W; x++) {
    push(x, 0);
    push(x, H - 1);
  }
  for (let y = 0; y < H; y++) {
    push(0, y);
    push(W - 1, y);
  }
  while (qh < qt) {
    const p = q[qh++];
    const x = p % W;
    const y = (p - x) / W;
    if (x > 0) push(x - 1, y);
    if (x < W - 1) push(x + 1, y);
    if (y > 0) push(x, y - 1);
    if (y < H - 1) push(x, y + 1);
  }
  return seen;
}

/**
 * 白底去背：
 *   與邊界相連的近白 → 透明；150~235 的灰 → 半透明黑（保留地面陰影）。
 *   strict 模式會保護有色衣料，避免把綠裙、藍袍當背景。
 *   另外可選擇挖掉「被角色圍住」的純白區塊（例如劍氣弧線內側）。
 */
function cutWhite(img, { removePockets = false, strict = false } = {}) {
  const { width: W, height: H, data } = img;
  const bg = backgroundMask(img, strict);
  const out = new PNG({ width: W, height: H });
  out.data.set(data);

  for (let p = 0; p < W * H; p++) {
    if (!bg[p]) continue;
    const i = p * 4;
    const b = bri(data, i);
    const a = b >= 235 ? 0 : Math.round(((235 - b) / 85) * 150);
    out.data[i] = 0;
    out.data[i + 1] = 0;
    out.data[i + 2] = 0;
    out.data[i + 3] = a;
  }

  if (removePockets) {
    const isWhite = (i) => bri(data, i) >= 245 && sat(data, i) <= 12;
    const seen = new Uint8Array(W * H);
    for (let p = 0; p < W * H; p++) {
      if (bg[p] || seen[p] || !isWhite(p * 4)) continue;
      const stack = [p];
      seen[p] = 1;
      const pixels = [];
      while (stack.length) {
        const cur = stack.pop();
        pixels.push(cur);
        const x = cur % W;
        const y = (cur - x) / W;
        const nb = [
          x > 0 ? cur - 1 : -1,
          x < W - 1 ? cur + 1 : -1,
          y > 0 ? cur - W : -1,
          y < H - 1 ? cur + W : -1,
        ];
        for (const v of nb) {
          if (v < 0 || seen[v] || bg[v] || !isWhite(v * 4)) continue;
          seen[v] = 1;
          stack.push(v);
        }
      }
      /* 太小的白點通常是眼睛反光、衣料高光，保留 */
      if (pixels.length < 1200) continue;
      for (const cur of pixels) {
        const i = cur * 4;
        out.data[i] = 0;
        out.data[i + 1] = 0;
        out.data[i + 2] = 0;
        out.data[i + 3] = 0;
      }
    }
  }
  return out;
}

/** alpha 邊界框（含淡淡陰影） */
function alphaBBox(img) {
  const { width: W, height: H, data } = img;
  let minX = W;
  let minY = H;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (data[(y * W + x) * 4 + 3] <= 4) continue;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  if (maxX < 0) return { x: 0, y: 0, w: W, h: H };
  return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
}

function crop(img, box) {
  const out = blank(box.w, box.h);
  PNG.bitblt(img, out, box.x, box.y, box.w, box.h, 0, 0);
  return out;
}

/**
 * 偵測真正的 4×4 行走圖。
 * 真 sheet 的 16 格都有內容；單張圖只會有少數格子有內容。
 * 回傳 { cells, maxW, maxH } 或 null。
 */
function detectWalkGrid(img, sheet) {
  if (!sheet || sheet.rows !== 4 || sheet.cols !== 4) return null;
  const { width: W, height: H, data } = img;
  const cw = W / sheet.cols;
  const ch = H / sheet.rows;
  const cells = [];
  let filled = 0;

  for (let r = 0; r < sheet.rows; r++) {
    for (let c = 0; c < sheet.cols; c++) {
      const x0 = Math.floor(c * cw);
      const y0 = Math.floor(r * ch);
      const x1 = Math.floor((c + 1) * cw);
      const y1 = Math.floor((r + 1) * ch);
      let minX = x1;
      let minY = y1;
      let maxX = -1;
      let maxY = -1;
      let count = 0;

      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          if (data[(y * W + x) * 4 + 3] <= 4) continue;
          count++;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }

      const area = (x1 - x0) * (y1 - y0);
      if (count > area * 0.005) filled++;
      if (maxX >= 0) {
        cells.push({
          row: r,
          col: c,
          box: { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 },
        });
      }
    }
  }

  if (filled < 12) return null;
  return {
    cells,
    maxW: Math.max(...cells.map((c) => c.box.w)),
    maxH: Math.max(...cells.map((c) => c.box.h)),
  };
}

/**
 * 面積平均縮放（先預乘 alpha），大量縮小時比雙線性乾淨。
 * 輸出仍是未預乘的 RGBA。
 */
function resize(img, dw, dh) {
  if (img.width === dw && img.height === dh) return img;
  const { width: W, height: H, data } = img;
  const out = blank(dw, dh);
  const sx = W / dw;
  const sy = H / dh;

  for (let y = 0; y < dh; y++) {
    const y0 = Math.floor(y * sy);
    const y1 = Math.min(H, Math.max(y0 + 1, Math.ceil((y + 1) * sy)));
    for (let x = 0; x < dw; x++) {
      const x0 = Math.floor(x * sx);
      const x1 = Math.min(W, Math.max(x0 + 1, Math.ceil((x + 1) * sx)));
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      let n = 0;
      for (let yy = y0; yy < y1; yy++) {
        for (let xx = x0; xx < x1; xx++) {
          const i = (yy * W + xx) * 4;
          const al = data[i + 3];
          r += data[i] * al;
          g += data[i + 1] * al;
          b += data[i + 2] * al;
          a += al;
          n++;
        }
      }
      const o = (y * dw + x) * 4;
      if (a > 0) {
        out.data[o] = Math.round(r / a);
        out.data[o + 1] = Math.round(g / a);
        out.data[o + 2] = Math.round(b / a);
      }
      out.data[o + 3] = Math.round(a / n);
    }
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* 動作參數                                                            */
/* ------------------------------------------------------------------ */

const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (v) => Math.max(0, Math.min(1, v));

/** 由 0~1 進度取關鍵影格（均勻取樣） */
function key(arr, p) {
  const x = clamp01(p) * (arr.length - 1);
  const i = Math.floor(x);
  const j = Math.min(arr.length - 1, i + 1);
  return lerp(arr[i], arr[j], x - i);
}

/**
 * 回傳單幀的變換。單位：dx/dy 為格寬/格高比例，rot 為度。
 */
function transformFor(kind, anim, i, n, cellW, cellH) {
  const p = n <= 1 ? 0 : i / (n - 1);
  const loopP = n <= 1 ? 0 : i / n;

  if (kind === 'walk') {
    /* 只有一張正面圖，用上下起伏＋左右擺動模擬步伐 */
    const bob = [0, -0.035, -0.012, -0.035][i % 4] ?? 0;
    const sway = [0, -0.012, 0, 0.012][i % 4] ?? 0;
    return { dx: sway * cellW, dy: bob * cellH, rot: sway * 120, scale: 1 + Math.abs(bob) * 0.15 };
  }

  if (kind === 'fx') {
    const rune = anim === 'rune';
    if (rune) {
      return {
        dx: 0,
        dy: 0,
        rot: 360 * loopP,
        scale: 0.9,
        alpha: 0.7 + 0.3 * Math.sin(loopP * Math.PI * 2),
      };
    }
    const burst = /slash|sword|spark|lightning/.test(anim);
    if (burst) {
      return {
        dx: 0,
        dy: 0,
        rot: -12 + 24 * p,
        scale: 0.85 + 0.2 * Math.sin(p * Math.PI),
        alpha: 1 - 0.35 * Math.max(0, (p - 0.75) / 0.25),
      };
    }
    if (/explosion|splash|heal|ice/.test(anim)) {
      return { dx: 0, dy: 0, rot: 0, scale: 0.82 + 0.25 * p, alpha: 1 - 0.25 * p };
    }
    return { dx: 0, dy: 0, rot: Math.sin(loopP * Math.PI * 2) * 6, scale: 1, alpha: 1 };
  }

  /* battle / enemy / boss */
  if (anim === 'idle') {
    const s = Math.sin(loopP * Math.PI * 2);
    return { dx: 0, dy: -0.012 * cellH * (0.5 + 0.5 * s), rot: 0, scale: 1 + 0.006 * s };
  }
  if (anim === 'attack') {
    return {
      dx: key([-0.01, -0.022, -0.015, 0.02, 0.045, 0.04, 0.018, 0], p) * cellW,
      dy: key([0, 0.004, 0.008, 0.004, -0.012, -0.006, 0, 0], p) * cellH,
      rot: key([0, -1.5, 1, -2.2, 2.2, 1.2, 0, 0], p),
      scale: key([1, 0.995, 1, 1.005, 1.02, 1.012, 1, 1], p),
    };
  }
  if (anim === 'cast') {
    return {
      dx: key([0, -0.012, -0.022, -0.016, 0.006, 0.014, 0.008, 0], p) * cellW,
      dy: key([0, 0.004, 0.008, 0.006, 0, -0.004, 0, 0], p) * cellH,
      rot: key([0, -1, -1.8, -1.2, 1, 1.4, 0.6, 0], p),
      scale: key([1, 1.004, 1.008, 1.004, 1, 1.006, 1.002, 1], p),
    };
  }
  if (anim === 'hurt') {
    const shake = Math.sin(p * Math.PI * 5) * (1 - p);
    return { dx: shake * 0.022 * cellW, dy: 0, rot: shake * 2.5, scale: 1, tint: 1 - p };
  }
  if (anim === 'victory') {
    return { dx: 0, dy: -0.03 * cellH * p, rot: 0, scale: 1 + 0.02 * p };
  }
  if (anim === 'special') {
    const pulse = Math.sin(p * Math.PI * 3);
    return {
      dx: Math.sin(p * Math.PI * 7) * 0.008 * cellW,
      dy: -0.008 * cellH * Math.abs(pulse),
      rot: pulse * 2,
      scale: 1 + 0.05 * Math.abs(pulse),
    };
  }
  return { dx: 0, dy: 0, rot: 0, scale: 1 };
}

/* ------------------------------------------------------------------ */
/* 合成一格                                                            */
/* ------------------------------------------------------------------ */

/** 把 fitted（未預乘）畫進 cell，支援旋轉／縮放（角色繞腳底、特效繞中心） */
function drawCell(cell, fitted, t, cellW, cellH, bottom, anchor = 'bottom') {
  const sw = fitted.width;
  const sh = fitted.height;
  const anchorX = cellW / 2;
  const anchorY = anchor === 'center' ? cellH / 2 : cellH - bottom;
  const srcAx = sw / 2;
  const srcAy = anchor === 'center' ? sh / 2 : sh;
  const rad = ((t.rot ?? 0) * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const scale = t.scale ?? 1;
  const alpha = t.alpha ?? 1;
  const tint = t.tint ?? 0;
  const dx = t.dx ?? 0;
  const dy = t.dy ?? 0;

  const d = fitted.data;
  for (let y = 0; y < cellH; y++) {
    for (let x = 0; x < cellW; x++) {
      const px = x + 0.5 - anchorX - dx;
      const py = y + 0.5 - anchorY - dy;
      const rx = (px * cos + py * sin) / scale;
      const ry = (-px * sin + py * cos) / scale;
      const fx = rx + srcAx - 0.5;
      const fy = ry + srcAy - 0.5;

      if (fx < -1 || fy < -1 || fx > sw || fy > sh) continue;

      const x0 = Math.floor(fx);
      const y0 = Math.floor(fy);
      const wx = fx - x0;
      const wy = fy - y0;
      const xs = [x0, x0 + 1];
      const ys = [y0, y0 + 1];
      const ws = [(1 - wx) * (1 - wy), wx * (1 - wy), (1 - wx) * wy, wx * wy];

      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      let k = 0;
      for (let j = 0; j < 2; j++) {
        for (let i2 = 0; i2 < 2; i2++) {
          const sx = xs[i2];
          const sy = ys[j];
          const w = ws[k++];
          if (w === 0 || sx < 0 || sy < 0 || sx >= sw || sy >= sh) continue;
          const si = (sy * sw + sx) * 4;
          const sa = d[si + 3] / 255;
          r += d[si] * sa * w;
          g += d[si + 1] * sa * w;
          b += d[si + 2] * sa * w;
          a += sa * w;
        }
      }
      if (a <= 0) continue;

      let rr = r / a;
      let gg = g / a;
      let bb = b / a;
      if (tint > 0) {
        rr = lerp(rr, 190, 0.25 * tint);
        gg = lerp(gg, 40, 0.25 * tint);
        bb = lerp(bb, 40, 0.25 * tint);
      }
      const o = (y * cellW + x) * 4;
      const oa = a * alpha;
      cell.data[o] = Math.round(rr);
      cell.data[o + 1] = Math.round(gg);
      cell.data[o + 2] = Math.round(bb);
      cell.data[o + 3] = Math.round(Math.min(1, oa) * 255);
    }
  }
}

/* ------------------------------------------------------------------ */
/* 主流程                                                              */
/* ------------------------------------------------------------------ */

const manifest = JSON.parse(await fs.readFile(MANIFEST, 'utf8'));
const entries = Object.values(manifest.images).filter((e) => e.sheet);
await fs.mkdir(BACKUP, { recursive: true });

let done = 0;
let skipped = 0;
let failed = 0;

for (const e of entries) {
  if (ONLY && e.id !== ONLY) continue;

  const pngRel = e.path.replace(/\.webp$/i, '.png');
  const rel = pngRel.replace(/^assets\//, '');
  const outPath = path.join(ROOT, rel);
  const backupPath = path.join(BACKUP, `${e.id}.png`);
  const pngBackupPath = path.join(BACKUP_PNG, rel);

  let current;
  for (const p of [outPath, pngBackupPath, backupPath]) {
    try {
      current = PNG.sync.read(await fs.readFile(p));
      break;
    } catch {
      /* 換下一個來源 */
    }
  }
  if (!current) {
    skipped++;
    continue;
  }

  const { rows, cols, cellW, cellH } = e.sheet;
  const atlasW = cols * cellW;
  const atlasH = rows * cellH;

  if (!FORCE && current.width === atlasW && current.height === atlasH) {
    skipped++;
    continue;
  }

  /* 來源優先用備份，避免二次轉換時拿 atlas 當來源 */
  let source = current;
  let sourceName = path.relative(process.cwd(), outPath);
  try {
    await fs.access(backupPath, fsConst.F_OK);
    source = PNG.sync.read(await fs.readFile(backupPath));
    sourceName = path.relative(process.cwd(), backupPath);
  } catch {
    if (!DRY) await fs.copyFile(outPath, backupPath, fsConst.COPYFILE_EXCL).catch(() => {});
  }

  const blackBg = borderBrightness(source) < 60;
  const kind = e.kind;
  let prepared = source;

  if (!blackBg) {
    prepared = cutWhite(source, {
      removePockets: REMOVE_POCKETS.has(e.id),
      strict: true,
    });
  }

  const marginX = kind === 'walk' ? 0.06 : 0.03;
  const marginY = kind === 'walk' ? 0.04 : 0.025;
  const bottom = kind === 'walk' ? 0.02 * cellH : 0.015 * cellH;

  /* 真正的 4×4 行走圖：逐格轉換，不複製、不翻轉 */
  if (!blackBg && kind === 'walk') {
    const grid = detectWalkGrid(prepared, e.sheet);
    if (grid) {
      if (DRY) {
        console.log(
          `[dry] ${e.id}  ${source.width}x${source.height} → ${atlasW}x${atlasH}` +
            `（4×4 行走圖，逐格轉換）`,
        );
        done++;
        continue;
      }

      const maxW = cellW * (1 - marginX * 2);
      const maxH = cellH * (1 - marginY * 2) - bottom;
      const scale = Math.min(maxW / grid.maxW, maxH / grid.maxH);
      const atlas = blank(atlasW, atlasH);
      let placed = 0;

      for (const c of grid.cells) {
        const content = crop(prepared, c.box);
        const fw = Math.max(1, Math.round(content.width * scale));
        const fh = Math.max(1, Math.round(content.height * scale));
        const fitted = resize(content, fw, fh);
        const cell = blank(cellW, cellH);
        const ox = Math.round((cellW - fw) / 2);
        const oy = cellH - bottom - fh;
        PNG.bitblt(fitted, cell, 0, 0, fw, fh, ox, oy);
        PNG.bitblt(cell, atlas, 0, 0, cellW, cellH, c.col * cellW, c.row * cellH);
        placed++;
      }

      await fs.mkdir(path.dirname(outPath), { recursive: true });
      await fs.writeFile(outPath, PNG.sync.write(atlas));
      done++;
      console.log(
        `✅ ${e.id}  ${source.width}x${source.height} → ${atlasW}x${atlasH}` +
          `（${placed} 幀，4×4 行走圖）  來源 ${sourceName}`,
      );
      continue;
    }
  }

  if (!blackBg) {
    const box = alphaBBox(prepared);
    prepared = crop(prepared, box);
  }

  /* 縮放進格子（黑底特效直接鋪滿） */
  let fitW;
  let fitH;
  if (kind === 'fx') {
    fitW = cellW;
    fitH = cellH;
  } else {
    const maxW = cellW * (1 - marginX * 2);
    const maxH = cellH * (1 - marginY * 2) - bottom;
    const s = Math.min(maxW / prepared.width, maxH / prepared.height);
    fitW = Math.max(1, Math.round(prepared.width * s));
    fitH = Math.max(1, Math.round(prepared.height * s));
  }
  const fitted = resize(prepared, fitW, fitH);

  const anims = Object.entries(e.anims ?? {});
  if (!anims.length) {
    failed++;
    console.log(`⚠️  ${e.id}  manifest 沒有 anims，跳過`);
    continue;
  }

  if (DRY) {
    console.log(
      `[dry] ${e.id}  ${source.width}x${source.height} → ${atlasW}x${atlasH}` +
        `（${e.sheet.cols} 欄 x ${e.sheet.rows} 列，${anims.map(([a, i]) => `${a}:${i.frames}`).join(' ')}）`,
    );
    done++;
    continue;
  }

  const atlas = blank(atlasW, atlasH);
  let placed = 0;
  for (const [anim, info] of anims) {
    for (let i = 0; i < info.frames; i++) {
      const idx = info.offset + i;
      const col = e.sheet.layout === 'rows' ? i : idx % cols;
      const row = e.sheet.layout === 'rows' ? info.row : Math.floor(idx / cols);
      if (col >= cols || row >= rows) continue;

      const t = transformFor(kind, anim, i, info.frames, cellW, cellH);
      /* 行走圖：左向用水平翻轉 */
      const flip = kind === 'walk' && anim === 'left';
      const cell = blank(cellW, cellH);
      if (flip) {
        const mirror = blank(fitW, fitH);
        for (let y = 0; y < fitH; y++) {
          for (let x = 0; x < fitW; x++) {
            const si = (y * fitW + x) * 4;
            const di = (y * fitW + (fitW - 1 - x)) * 4;
            mirror.data[di] = fitted.data[si];
            mirror.data[di + 1] = fitted.data[si + 1];
            mirror.data[di + 2] = fitted.data[si + 2];
            mirror.data[di + 3] = fitted.data[si + 3];
          }
        }
        drawCell(cell, mirror, t, cellW, cellH, bottom, kind === 'fx' ? 'center' : 'bottom');
      } else {
        drawCell(cell, fitted, t, cellW, cellH, bottom, kind === 'fx' ? 'center' : 'bottom');
      }
      PNG.bitblt(cell, atlas, 0, 0, cellW, cellH, col * cellW, row * cellH);
      placed++;
    }
  }

  await fs.mkdir(path.dirname(outPath), { recursive: true });
  await fs.writeFile(outPath, PNG.sync.write(atlas));
  done++;
  console.log(
    `✅ ${e.id}  ${source.width}x${source.height} → ${atlasW}x${atlasH}` +
      `（${placed} 幀）${blackBg ? '  黑底' : ''}  來源 ${sourceName}`,
  );
}

console.log('');
console.log(`轉換 ${done} 組｜跳過 ${skipped} 組（不存在或已是 atlas）｜失敗 ${failed} 組`);
if (skipped && !done) {
  console.log('提示：加 --force 可從 backup/single-images/ 重新轉換。');
}
