/* ================================================================
   PNG → WebP 轉換
   ----------------------------------------------------------------
   - 掃描 public/assets 下所有 PNG（排除 _src 原始幀）
   - 依素材類型選品質，保留 alpha
   - 轉完把 PNG 移到 backup/assets-png/（可回溯）
   - 更新 public/assets/manifest.json 的路徑為 .webp
   - anim-scale.json 不受影響（尺寸不變）

   用法：
     npm run webp                # 轉換全部
     npm run webp -- --dry       # 只列出會轉哪些、不寫檔
     npm run webp -- --only=ui_  # 只轉檔名含 ui_ 的
     npm run webp -- --force     # 已有 WebP 也重轉（來源優先找備份 PNG）
   ================================================================ */

import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const ASSETS = path.join(ROOT, 'public/assets');
const BACKUP = path.join(ROOT, 'backup/assets-png');
const MANIFEST = path.join(ASSETS, 'manifest.json');

const argv = process.argv.slice(2);
const DRY = argv.includes('--dry');
const FORCE = argv.includes('--force');
const ONLY = (argv.find((a) => a.startsWith('--only=')) ?? '').split('=')[1] ?? '';
const QUALITY_ARG = argv.find((a) => a.startsWith('--quality='));
const DEFAULT_Q = QUALITY_ARG ? Number(QUALITY_ARG.split('=')[1]) : 84;

/** 依 manifest 的 kind 選品質；alphaQuality 一律保留邊緣 */
const QUALITY = {
  bg: 84,
  cg: 84,
  portrait: 87,
  design: 86,
  walk: 86,
  battle: 84,
  icon: 88,
  ui: 88,
  fx: 82,
};

const ALPHA_Q = 92;
const EFFORT = 4;

const exists = async (p) => {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
};

async function walk(dir, out = []) {
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const e of entries) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name === '_src') continue;
      await walk(p, out);
    } else if (/\.png$/i.test(e.name)) {
      out.push(p);
    }
  }
  return out;
}

const manifest = JSON.parse(await fs.readFile(MANIFEST, 'utf8'));
const kindOf = new Map();
for (const e of Object.values(manifest.images)) {
  const rel = e.path.replace(/^assets\//, '').toLowerCase();
  kindOf.set(rel, e.kind);
  /* 作者流程重新產生的 PNG 也要能對到正確類型 */
  kindOf.set(rel.replace(/\.webp$/i, '.png'), e.kind);
}

const pngs = (await walk(ASSETS)).filter((p) => {
  const rel = path.relative(ASSETS, p).replace(/\\/g, '/');
  return !ONLY || rel.toLowerCase().includes(ONLY.toLowerCase());
});

console.log(`找到 ${pngs.length} 張 PNG${ONLY ? `（篩選：${ONLY}）` : ''}`);
if (DRY) console.log('（--dry：只列出，不寫檔）\n');

await fs.mkdir(BACKUP, { recursive: true });

let done = 0;
let skipped = 0;
let failed = 0;
let beforeBytes = 0;
let afterBytes = 0;
const moved = [];

for (let i = 0; i < pngs.length; i++) {
  const input = pngs[i];
  const rel = path.relative(ASSETS, input).replace(/\\/g, '/');
  const output = input.replace(/\.png$/i, '.webp');
  const backup = path.join(BACKUP, rel);

  if (ONLY && !rel.toLowerCase().includes(ONLY.toLowerCase())) continue;

  if (!FORCE && (await exists(output))) {
    skipped++;
    continue;
  }

  /* 來源：目前 PNG，否則備份 PNG（--force 重轉時用） */
  let source = input;
  if (!(await exists(source))) {
    if (await exists(backup)) source = backup;
    else {
      skipped++;
      continue;
    }
  }

  const kind = kindOf.get(rel.toLowerCase()) ?? 'icon';
  const quality = QUALITY[kind] ?? DEFAULT_Q;

  try {
    const inputStat = await fs.stat(source);
    if (DRY) {
      console.log(`[dry] ${rel}  ${(inputStat.size / 1048576).toFixed(2)} MB  q${quality}`);
      done++;
      continue;
    }

    const info = await sharp(source, { failOn: 'none' })
      .webp({ quality, alphaQuality: ALPHA_Q, effort: EFFORT, smartSubsample: true })
      .toFile(output);

    beforeBytes += inputStat.size;
    afterBytes += info.size;
    if (await exists(input)) moved.push({ input, backup, rel });
    done++;

    const pct = ((info.size / inputStat.size) * 100).toFixed(0);
    console.log(
      `[${i + 1}/${pngs.length}] ${rel}  ${(inputStat.size / 1048576).toFixed(2)} MB → ${(
        info.size / 1048576
      ).toFixed(2)} MB (${pct}%)`,
    );
  } catch (err) {
    failed++;
    console.error(`✗ ${rel}：${err instanceof Error ? err.message : err}`);
  }
}

/* 更新 manifest 路徑：只更新已經有 WebP 的項目 */
let updated = 0;
for (const e of Object.values(manifest.images)) {
  if (!/\.png$/i.test(e.path)) continue;
  const rel = e.path.replace(/^assets\//, '');
  if (await exists(path.join(ASSETS, rel.replace(/\.png$/i, '.webp')))) {
    e.path = e.path.replace(/\.png$/i, '.webp');
    updated++;
  }
}

if (!DRY) {
  manifest.generated = new Date().toISOString();
  await fs.writeFile(MANIFEST, JSON.stringify(manifest, null, 1), 'utf8');
}

/* 把已轉換的 PNG 移到備份，讓 public/assets 不再被部署 */
let movedCount = 0;
if (!DRY) {
  for (const m of moved) {
    try {
      await fs.mkdir(path.dirname(m.backup), { recursive: true });
      await fs.rm(m.backup, { force: true });
      await fs.rename(m.input, m.backup);
      movedCount++;
    } catch (err) {
      console.warn(`⚠ 無法移動 ${m.rel}：${err instanceof Error ? err.message : err}`);
    }
  }
}

console.log('\n──────── 摘要 ────────');
console.log(`轉換 ${done} 張｜跳過 ${skipped} 張｜失敗 ${failed} 張`);
console.log(`manifest 更新 ${updated} 筆路徑`);
console.log(`PNG 移至備份 ${movedCount} 張 → backup/assets-png/`);
if (beforeBytes > 0) {
  console.log(
    `本次體積：${(beforeBytes / 1048576).toFixed(1)} MB → ${(afterBytes / 1048576).toFixed(1)} MB` +
      `（節省 ${(100 - (afterBytes / beforeBytes) * 100).toFixed(0)}%）`,
  );
}
if (failed > 0) process.exitCode = 1;
