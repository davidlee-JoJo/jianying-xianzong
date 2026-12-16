/* ================================================================
   量測我方戰鬥 atlas 的「角色本體高度」，產生動作縮放表
   ----------------------------------------------------------------
   問題：攻擊／施法等姿勢的圖，角色本體在格子裡比 idle 小，
         drawFrame 用格子高度縮放時，角色就會突然變小。
   作法：逐幀計算 alpha 邊界框高度，以 idle 的中位數為基準，
         算出每個動作要放大多少倍，寫入 public/assets/anim-scale.json。
   用法：
     npm run bbox            # 量測並寫檔
     npm run bbox -- --dry   # 只印結果
   ================================================================ */

import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const MANIFEST = path.join(ROOT, 'public/assets/manifest.json');
const OUT = path.join(ROOT, 'public/assets/anim-scale.json');
const DRY = process.argv.includes('--dry');

/** alpha 大於此值才視為角色像素，避開壓縮雜訊 */
const ALPHA_CUT = 16;
/** 縮放限制，避免異常姿勢被放大到爆格 */
const MIN_SCALE = 0.85;
const MAX_SCALE = 1.55;

const manifest = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));

/** 量一張 atlas 每一格的 alpha 邊界框高度（相對於格子高度） */
async function measureFrames(file, cols, rows) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const cellW = Math.floor(width / cols);
  const cellH = Math.floor(height / rows);
  const out = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      let top = cellH;
      let bottom = -1;
      const x0 = c * cellW;
      const y0 = r * cellH;
      for (let y = 0; y < cellH; y++) {
        const row = (y0 + y) * width;
        for (let x = 0; x < cellW; x++) {
          if (data[(row + x0 + x) * 4 + 3] > ALPHA_CUT) {
            if (y < top) top = y;
            if (y > bottom) bottom = y;
            break;
          }
        }
      }
      out.push(bottom >= 0 ? (bottom - top + 1) / cellH : 0);
    }
  }
  return out;
}

const median = (arr) => {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

const battle = Object.values(manifest.images).filter((e) => e.kind === 'battle');
console.log(`量測 ${battle.length} 張我方戰鬥 atlas…`);

/** 角色 id（bat_xuanzhen_attack → xuanzhen） */
const charOf = (id) => id.replace(/^bat_/, '').replace(/_(idle|attack|cast|hurt|victory)$/, '');

const byChar = new Map();
for (const e of battle) {
  const cid = charOf(e.id);
  if (!byChar.has(cid)) byChar.set(cid, []);
  byChar.get(cid).push(e);
}

const result = {};
const report = [];

for (const [cid, entries] of byChar) {
  const measured = [];
  for (const e of entries) {
    const anim = e.id.slice(e.id.lastIndexOf('_') + 1);
    const file = path.join(ROOT, 'public', e.path);
    if (!fs.existsSync(file)) {
      console.warn(`  缺少檔案，跳過：${e.path}`);
      continue;
    }
    const cols = e.sheet?.cols ?? e.frames ?? 1;
    const rows = e.sheet?.rows ?? 1;
    const hs = await measureFrames(file, cols, rows);
    measured.push({ e, anim, hs, median: median(hs.filter((h) => h > 0)) });
  }

  const idle = measured.find((m) => m.anim === 'idle');
  const ref = idle ? idle.median : median(measured.map((m) => m.median));
  if (!ref) continue;

  for (const m of measured) {
    if (!m.median) continue;
    const raw = ref / m.median;
    const scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, raw));
    const rounded = Math.round(scale * 100) / 100;
    if (Math.abs(rounded - 1) >= 0.03) {
      result[m.e.id] = { [m.anim]: rounded };
    }
    report.push(
      `${cid.padEnd(12)} ${m.anim.padEnd(8)} 本體 ${(m.median * 100).toFixed(0)}%  倍率 ${raw.toFixed(2)} → ${rounded}`,
    );
  }
}

console.log(report.join('\n'));
console.log(`\n需要調整的動作：${Object.keys(result).length} 張 atlas`);

if (DRY) {
  console.log('（--dry：不寫檔）');
} else {
  fs.writeFileSync(OUT, JSON.stringify(result, null, 2) + '\n', 'utf8');
  console.log(`已寫入 ${path.relative(ROOT, OUT)}`);
}
