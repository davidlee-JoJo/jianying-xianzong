/**
 * 立繪／圖示／UI 圖示去白底
 * ---------------------------------------------------------------
 * 只處理「單張、白底、需要透明」的素材：
 *   portrait（立繪）、icon（道具／技能）、ui（圖示型元件）
 *
 * 不處理滿版元件（對話框、面板、章節字卡、結算框、商店框…），
 * 因為那些本來就是整張背景圖，去背會破壞設計。
 *
 * 做法：
 *   1. 從邊界 flood fill 找出與外界相連的近白背景
 *   2. 純白 → 全透明；灰階過渡 → 半透明黑（保留淡淡陰影）
 *   3. 不裁切、不縮放，維持原尺寸與構圖
 *   4. 原圖備份到 backup/single-images/（只備份一次）
 *
 * 用法：
 *   npm run alpha
 *   npm run alpha -- --only=por_npc_chief
 *   npm run alpha -- --dry
 *   npm run alpha -- --force
 *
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

/** 滿版元件：整張都是設計，不做去背 */
const FULL_FRAME = new Set([
  'ui_chapter_02',
  'ui_chapter_03',
  'ui_result_frame',
  'ui_shop_shelf',
]);

const KINDS = new Set(['portrait', 'icon', 'ui']);

const sat = (d, i) => Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]);
const bri = (d, i) => Math.max(d[i], d[i + 1], d[i + 2]);

function borderBrightness(img) {
  const { width: W, height: H, data } = img;
  let sum = 0;
  let n = 0;
  const step = Math.max(1, Math.floor(Math.min(W, H) / 64));
  for (let x = 0; x < W; x += step) {
    for (const y of [0, H - 1]) {
      sum += bri(data, (y * W + x) * 4);
      n++;
    }
  }
  for (let y = 0; y < H; y += step) {
    for (const x of [0, W - 1]) {
      sum += bri(data, (y * W + x) * 4);
      n++;
    }
  }
  return n ? sum / n : 255;
}

/** 是否已經有透明像素（代表去背過） */
function hasAlpha(img) {
  const d = img.data;
  for (let i = 3; i < d.length; i += 4) if (d[i] < 250) return true;
  return false;
}

/**
 * 去白底。回傳新 PNG，尺寸不變。
 * 只移除與邊界相連的近白；角色內部的白色（眼白、白衣）不動。
 */
function cutWhite(img) {
  const { width: W, height: H, data } = img;
  const seen = new Uint8Array(W * H);
  const q = new Int32Array(W * H);
  let qh = 0;
  let qt = 0;

  const pass = (i) => bri(data, i) >= 150 && sat(data, i) <= 30;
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

  const out = new PNG({ width: W, height: H });
  out.data.set(data);
  let cleared = 0;
  for (let p = 0; p < W * H; p++) {
    if (!seen[p]) continue;
    const i = p * 4;
    const b = bri(data, i);
    const a = b >= 235 ? 0 : Math.round(((235 - b) / 85) * 150);
    out.data[i] = 0;
    out.data[i + 1] = 0;
    out.data[i + 2] = 0;
    out.data[i + 3] = a;
    if (a === 0) cleared++;
  }
  return { out, cleared };
}

const manifest = JSON.parse(await fs.readFile(MANIFEST, 'utf8'));
await fs.mkdir(BACKUP, { recursive: true });

let done = 0;
let skipped = 0;
let failed = 0;

for (const e of Object.values(manifest.images)) {
  if (ONLY && e.id !== ONLY) continue;
  if (!KINDS.has(e.kind) || FULL_FRAME.has(e.id)) continue;
  const pngRel = e.path.replace(/\.webp$/i, '.png');
  if (!pngRel.endsWith('.png')) continue;

  const rel = pngRel.replace(/^assets\//, '');
  const outPath = path.join(ROOT, rel);
  const backupPath = path.join(BACKUP, `${e.id}.png`);
  const pngBackupPath = path.join(BACKUP_PNG, rel);

  let current;
  /* --force 時優先用原始備份，否則從目前 PNG／轉檔備份讀 */
  const sources = FORCE ? [backupPath, outPath, pngBackupPath] : [outPath, pngBackupPath, backupPath];
  for (const p of sources) {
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

  if (borderBrightness(current) < 200) {
    skipped++;
    continue;
  }

  if (!FORCE && hasAlpha(current)) {
    skipped++;
    continue;
  }

  /* 來源優先用備份，避免二次去背 */
  let source = current;
  let sourceName = path.relative(process.cwd(), outPath);
  try {
    await fs.access(backupPath, fsConst.F_OK);
    source = PNG.sync.read(await fs.readFile(backupPath));
    sourceName = path.relative(process.cwd(), backupPath);
  } catch {
    if (!DRY) await fs.copyFile(outPath, backupPath, fsConst.COPYFILE_EXCL).catch(() => {});
  }

  if (DRY) {
    console.log(`[dry] ${e.id}  ${source.width}x${source.height}  去白底`);
    done++;
    continue;
  }

  const { out, cleared } = cutWhite(source);
  if (cleared === 0) {
    skipped++;
    console.log(`－ ${e.id}  找不到相連白底，保持原樣`);
    continue;
  }
  await fs.mkdir(path.dirname(outPath), { recursive: true });
  await fs.writeFile(outPath, PNG.sync.write(out));
  done++;
  const pct = ((cleared / (source.width * source.height)) * 100).toFixed(1);
  console.log(`✅ ${e.id}  ${source.width}x${source.height}  透明 ${pct}%  來源 ${sourceName}`);
}

console.log('');
console.log(`去背 ${done} 張｜跳過 ${skipped} 張（不存在、非白底、或已處理）｜失敗 ${failed} 張`);
if (skipped && !done) {
  console.log('提示：加 --force 可從 backup/single-images/ 重新去背。');
}
