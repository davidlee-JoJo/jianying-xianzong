/**
 * 素材健檢
 *   1. 建立 public/assets 的資料夾結構
 *   2. 掃描實際檔案，比對工作單
 *   3. 回報：缺少 / 多餘 / 副檔名不符
 *
 * 用法：
 *   node scripts/check-assets.mjs          只檢查
 *   node scripts/check-assets.mjs --mkdir  順便建立資料夾
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { ASSETS } from './assets-data.mjs';

const ROOT = path.resolve('public/assets');
const mkdir = process.argv.includes('--mkdir');

async function ensureDirs() {
  const dirs = [...new Set(ASSETS.map((a) => path.dirname(path.join(ROOT, a.path.replace('public/assets/', '')))))];
  for (const d of dirs) await fs.mkdir(d, { recursive: true });
  return dirs.length;
}

async function walk(dir, out = []) {
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const e of entries) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) await walk(p, out);
    else out.push(path.relative(ROOT, p).replace(/\\/g, '/'));
  }
  return out;
}

if (mkdir) {
  const n = await ensureDirs();
  console.log(`📁 已建立 ${n} 個資料夾於 public/assets/`);
}

const files = new Set(await walk(ROOT));
const expected = new Map(ASSETS.map((a) => [a.path.replace('public/assets/', ''), a]));

const missing = [];
const wrongExt = [];

for (const [rel, a] of expected) {
  if (files.has(rel)) continue;
  const base = rel.replace(/\.[^.]+$/, '');
  const alt = [...files].find((f) => f.replace(/\.[^.]+$/, '') === base);
  if (alt) wrongExt.push({ id: a.id, want: rel, got: alt });
  else missing.push({ id: a.id, want: rel });
}

const IGNORED = new Set(['manifest.json', 'anim-scale.json']);

const extra = [...files].filter((f) => !expected.has(f) && !IGNORED.has(f));

const total = ASSETS.length;
const done = total - missing.length - wrongExt.length;

console.log('');
console.log(`素材完成度：${done} / ${total}  (${((done / total) * 100).toFixed(1)}%)`);
console.log(`  缺少 ${missing.length} 筆｜副檔名不符 ${wrongExt.length} 筆｜多餘檔案 ${extra.length} 筆`);

if (wrongExt.length) {
  console.log('\n⚠ 副檔名不符：');
  for (const w of wrongExt.slice(0, 20)) console.log(`   ${w.id}  期望 ${w.want}  實際 ${w.got}`);
}

if (missing.length) {
  console.log('\n📋 尚缺（前 30 筆）：');
  for (const m of missing.slice(0, 30)) console.log(`   ${m.id}  ${m.want}`);
  if (missing.length > 30) console.log(`   …其餘 ${missing.length - 30} 筆`);
}

if (extra.length) {
  console.log('\n🗑 不在工作單內的檔案（前 20 筆）：');
  for (const e of extra.slice(0, 20)) console.log(`   ${e}`);
}

if (!missing.length && !wrongExt.length) console.log('\n🎉 全部到齊！');
