/**
 * 從 assets-data.mjs 產生執行期用的 manifest
 *   public/assets/manifest.json
 *
 * 遊戲端只讀這份，不依賴工作單。
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { ASSETS, sheetLabel } from './assets-data.mjs';

const KIND_BY_PRESET = {
  S: 'bg',
  C: 'cg',
  P: 'portrait',
  R: 'design',
  W: 'walk',
  B: 'battle',
  E: 'battle',
  I: 'icon',
  X: 'fx',
  U: 'ui',
};

const FPS = { idle: 8, attack: 14, hurt: 12, cast: 12, victory: 8, special: 10, walk: 10, rune: 12 };
const LOOP = { idle: true, walk: true, rune: true };

/* 行走圖 atlas 的列序依來源而不同：
   - 真正的 4×4 grid：down / left / right / up
   - 單張圖 fallback（只有正面，左右是鏡像）：down / right / left / up */
const WALK_ROW_GRID = { down: 0, left: 1, right: 2, up: 3 };
const WALK_ROW_FALLBACK = { down: 0, right: 1, left: 2, up: 3 };
const WALK_FALLBACK = new Set(['walk_chuyunche', 'walk_chief', 'walk_herbalist']);

const images = {};

for (const a of ASSETS) {
  const rel = a.path.replace(/^public\//, '');
  const kind = KIND_BY_PRESET[a.preset] || 'ui';

  const entry = {
    id: a.file,
    code: a.id,
    path: rel,
    kind,
    desc: a.desc,
    w: Number(a.size.split('x')[0]) || 512,
    h: Number(a.size.split('x')[1]) || 512,
  };

  if (a.sheet) {
    const isWalk = !!a.motions && 'down' in a.motions;
    // rows: 每個動作一列（行走圖）；grid: 依序橫向排滿再換列
    entry.sheet = { ...a.sheet, layout: isWalk ? 'rows' : 'grid' };
    entry.frames = a.frames;
    entry.pivot = a.pivot;
    entry.anims = {};

    let offset = 0;
    let rowIdx = 0;

    if (a.motions) {
      for (const [k, arr] of Object.entries(a.motions)) {
        if (isWalk) {
          // 行走圖：每個方向一列；列序依 atlas 來源（4×4 grid / 單張 fallback）
          const table = WALK_FALLBACK.has(a.file) ? WALK_ROW_FALLBACK : WALK_ROW_GRID;
          const row = table[k] ?? rowIdx;
          rowIdx++;
          entry.anims[k] = { frames: arr.length, fps: 10, loop: true, row, offset: 0 };
        } else {
          // 其餘：單列橫排，動畫以 offset 串接
          entry.anims[k] = {
            frames: arr.length,
            fps: FPS[k] ?? 12,
            loop: !!LOOP[k],
            row: 0,
            offset,
          };
          offset += arr.length;
        }
      }
    }
    entry.layoutLabel = sheetLabel(a);
  }

  // 遊戲端一律用「檔名」查找，因此以 file 為 key
  images[a.file] = entry;
}

const out = {
  generated: new Date().toISOString(),
  count: ASSETS.length,
  images,
};

const dest = path.resolve('public/assets/manifest.json');
await fs.mkdir(path.dirname(dest), { recursive: true });
await fs.writeFile(dest, JSON.stringify(out, null, 1), 'utf8');

console.log(`✅ manifest 已產生：${dest}`);
console.log(`   ${ASSETS.length} 筆素材，${Object.values(images).filter((i) => i.sheet).length} 組 sprite sheet`);
