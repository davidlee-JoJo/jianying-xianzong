/**
 * 把逐幀 PNG 合成 sprite sheet
 * ---------------------------------------------------------------
 * 來源：public/assets/_src/<素材檔名>/<動作>_<幀>.png
 * 輸出：public/assets/<manifest 路徑>
 *
 * 支援兩種輸入：
 *   A. 逐幀圖  idle_1.png, idle_2.png ...
 *   B. 已合成好的整張 atlas  sheet.png（會自動縮放到正確尺寸）
 *
 * 用法：
 *   npm run atlas                 合成全部
 *   npm run atlas -- --only=enemy_wolf
 *   npm run atlas -- --dry        只列出會做什麼，不寫檔
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { PNG } from 'pngjs';

const ROOT = path.resolve('public/assets');
const SRC = path.join(ROOT, '_src');

const args = process.argv.slice(2);
const DRY = args.includes('--dry');
const ONLY = args.find((a) => a.startsWith('--only='))?.split('=')[1] ?? null;

/* ------------------------------------------------------------------ */
/* 影像處理                                                            */
/* ------------------------------------------------------------------ */

function blank(w, h) {
  const png = new PNG({ width: w, height: h });
  png.data.fill(0);
  return png;
}

/** 預乘 alpha 的雙線性縮放（避免透明邊緣出現黑邊） */
function resize(src, dw, dh) {
  if (src.width === dw && src.height === dh) return src;

  const out = blank(dw, dh);
  const sx = src.width / dw;
  const sy = src.height / dh;

  const sample = (x, y) => {
    const i = (y * src.width + x) * 4;
    const a = src.data[i + 3] / 255;
    return [src.data[i] * a, src.data[i + 1] * a, src.data[i + 2] * a, src.data[i + 3]];
  };

  for (let y = 0; y < dh; y++) {
    const fy = (y + 0.5) * sy - 0.5;
    const y0 = Math.max(0, Math.min(src.height - 1, Math.floor(fy)));
    const y1 = Math.max(0, Math.min(src.height - 1, y0 + 1));
    const wy = Math.max(0, Math.min(1, fy - y0));

    for (let x = 0; x < dw; x++) {
      const fx = (x + 0.5) * sx - 0.5;
      const x0 = Math.max(0, Math.min(src.width - 1, Math.floor(fx)));
      const x1 = Math.max(0, Math.min(src.width - 1, x0 + 1));
      const wx = Math.max(0, Math.min(1, fx - x0));

      const a0 = sample(x0, y0);
      const a1 = sample(x1, y0);
      const b0 = sample(x0, y1);
      const b1 = sample(x1, y1);

      const mix = (i) => {
        const top = a0[i] + (a1[i] - a0[i]) * wx;
        const bot = b0[i] + (b1[i] - b0[i]) * wx;
        return top + (bot - top) * wy;
      };

      const r = mix(0);
      const g = mix(1);
      const b = mix(2);
      const a = mix(3);

      const o = (y * dw + x) * 4;
      if (a > 0) {
        out.data[o] = Math.round(Math.min(255, r / (a / 255)));
        out.data[o + 1] = Math.round(Math.min(255, g / (a / 255)));
        out.data[o + 2] = Math.round(Math.min(255, b / (a / 255)));
      }
      out.data[o + 3] = Math.round(a);
    }
  }
  return out;
}

function blit(dst, src, ox, oy) {
  for (let y = 0; y < src.height; y++) {
    const dy = oy + y;
    if (dy < 0 || dy >= dst.height) continue;
    for (let x = 0; x < src.width; x++) {
      const dx = ox + x;
      if (dx < 0 || dx >= dst.width) continue;
      const si = (y * src.width + x) * 4;
      const di = (dy * dst.width + dx) * 4;
      const a = src.data[si + 3];
      if (a === 0) continue;
      dst.data[di] = src.data[si];
      dst.data[di + 1] = src.data[si + 1];
      dst.data[di + 2] = src.data[si + 2];
      dst.data[di + 3] = a;
    }
  }
}

/* ------------------------------------------------------------------ */
/* 主流程                                                              */
/* ------------------------------------------------------------------ */

const manifest = JSON.parse(await fs.readFile(path.join(ROOT, 'manifest.json'), 'utf8'));
const entries = Object.values(manifest.images).filter((e) => e.sheet);

let done = 0;
let skipped = 0;
let failed = 0;

for (const e of entries) {
  if (ONLY && e.id !== ONLY) continue;

  const srcDir = path.join(SRC, e.id);
  let files = [];
  try {
    files = await fs.readdir(srcDir);
  } catch {
    skipped++;
    continue;
  }

  const { rows, cols, cellW, cellH } = e.sheet;
  const atlasW = cols * cellW;
  const atlasH = rows * cellH;
  /* 作者流程輸出 PNG；遊戲用的 WebP 由 npm run webp 轉換 */
  const outPath = path.join(ROOT, e.path.replace(/^assets\//, '').replace(/\.webp$/i, '.png'));

  /* --- 情況 B：整張 atlas 已備好 --- */
  const ready = files.find((f) => /^(sheet|atlas|full)\.png$/i.test(f));
  if (ready) {
    const img = PNG.sync.read(await fs.readFile(path.join(srcDir, ready)));
    if (DRY) {
      console.log(`[dry] ${e.id}  整張 ${img.width}x${img.height} → ${atlasW}x${atlasH}`);
      done++;
      continue;
    }
    const out = resize(img, atlasW, atlasH);
    await fs.mkdir(path.dirname(outPath), { recursive: true });
    await fs.writeFile(outPath, PNG.sync.write(out));
    console.log(`✅ ${e.id}  整張縮放 ${img.width}x${img.height} → ${atlasW}x${atlasH}`);
    done++;
    continue;
  }

  /* --- 情況 A：逐幀合成 --- */
  const lower = new Map(files.map((f) => [f.toLowerCase(), f]));
  const atlas = blank(atlasW, atlasH);
  const missing = [];
  let placed = 0;

  for (const [anim, info] of Object.entries(e.anims ?? {})) {
    for (let i = 0; i < info.frames; i++) {
      const candidates = [`${anim}_${i + 1}.png`, `${anim}-${i + 1}.png`];
      const name = candidates.map((c) => lower.get(c.toLowerCase())).find(Boolean);

      if (!name) {
        missing.push(`${anim}_${i + 1}`);
        continue;
      }

      const img = PNG.sync.read(await fs.readFile(path.join(srcDir, name)));
      const frame = resize(img, cellW, cellH);

      const idx = info.offset + i;
      const isRows = e.sheet.layout === 'rows';
      const col = isRows ? i : idx % cols;
      const row = isRows ? info.row : Math.floor(idx / cols);
      blit(atlas, frame, col * cellW, row * cellH);
      placed++;
    }
  }

  if (placed === 0) {
    console.log(`⚠️  ${e.id}  找不到任何幀（資料夾：_src/${e.id}/）`);
    failed++;
    continue;
  }

  if (DRY) {
    console.log(`[dry] ${e.id}  ${placed} 幀 → ${atlasW}x${atlasH}${missing.length ? `  缺 ${missing.length}` : ''}`);
    done++;
    continue;
  }

  await fs.mkdir(path.dirname(outPath), { recursive: true });
  await fs.writeFile(outPath, PNG.sync.write(atlas));
  console.log(
    `✅ ${e.id}  ${placed} 幀 → ${atlasW}x${atlasH}${missing.length ? `　⚠️ 缺 ${missing.join(', ')}` : ''}`,
  );
  done++;
}

console.log('');
console.log(`合成 ${done} 組｜跳過 ${skipped} 組（沒有來源資料夾）｜失敗 ${failed} 組`);
if (skipped && !done) {
  console.log('');
  console.log('提示：把逐幀圖放在 public/assets/_src/<素材檔名>/ 底下，例如');
  console.log('  public/assets/_src/enemy_wolf/idle_1.png ... attack_6.png ... hurt_3.png');
}
