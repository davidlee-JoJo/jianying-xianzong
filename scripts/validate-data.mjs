/* ================================================================
   內容健檢：劇情標籤、旗標、跨檔引用、素材存在性
   ----------------------------------------------------------------
   目的是在「實際遊玩」前先抓出會卡關的低級錯誤：
   - goto / if / battle 指向不存在的標籤
   - give 不存在的道具、join 不存在的角色
   - 地圖出口指向不存在的地圖、NPC 指向不存在的劇本
   - 商店／煉丹引用不存在的道具
   - 劇情用到但沒有任何地方設定的旗標
   用法：npm run validate
   ================================================================ */

import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const D = path.join(ROOT, 'public/data');
const read = (f) => JSON.parse(fs.readFileSync(path.join(D, f), 'utf8'));

const chars = read('characters.json');
const skills = read('skills.json');
const items = read('items.json');
const enemies = read('enemies.json');
const encounters = read('encounters.json');
const shops = read('shops.json');
const recipes = read('recipes.json');
const lore = read('lore.json');

const mapFiles = ['ch01', 'ch02', 'ch03', 'ch04', 'ch05'];
const maps = {};
const story = {};
for (const f of mapFiles) Object.assign(maps, read(`maps/${f}.json`));
for (const f of mapFiles) Object.assign(story, read(`story/${f}.json`).labels);

const manifest = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'public/assets/manifest.json'), 'utf8'),
);
const assetIds = new Set(Object.keys(manifest.images));

const errors = [];
const warnings = [];
const err = (m) => errors.push(m);
const warn = (m) => warnings.push(m);

const has = (obj, id) => Object.prototype.hasOwnProperty.call(obj, id);

/* ---------------- 劇情 ---------------- */

const setFlags = new Set();
const usedFlags = new Set();
const addSet = (f) => f && setFlags.add(f);
const addUsed = (f) => f && usedFlags.add(f);

for (const e of lore.entries ?? []) {
  if (e.image && !assetIds.has(e.image)) err(`見聞錄 ${e.id}: 圖片不存在「${e.image}」`);
  for (const f of e.unlockAll ?? []) addUsed(f);
  for (const f of e.unlockAny ?? []) addUsed(f);
}
for (const b of lore.bonds ?? []) {
  for (const f of b.flags ?? []) addUsed(f);
}

for (const [label, cmds] of Object.entries(story)) {
  if (!Array.isArray(cmds)) {
    err(`劇情節點 ${label} 不是陣列`);
    continue;
  }
  for (const c of cmds) {
    switch (c.t) {
      case 'goto':
        if (!has(story, c.label)) err(`${label}: goto 不存在的節點「${c.label}」`);
        break;
      case 'if':
        if (!has(story, c.then)) err(`${label}: if.then 不存在的節點「${c.then}」`);
        if (c.else && !has(story, c.else)) err(`${label}: if.else 不存在的節點「${c.else}」`);
        addUsed(c.flag);
        break;
      case 'flag':
        addSet(c.name);
        break;
      case 'choice':
        for (const o of c.opts) {
          if (!has(story, o.goto)) err(`${label}: choice 不存在的節點「${o.goto}」`);
          addSet(o.setFlag);
        }
        break;
      case 'give':
      case 'take':
        if (!has(items, c.item)) err(`${label}: ${c.t} 不存在的道具「${c.item}」`);
        break;
      case 'equip': {
        const it = items[c.item];
        if (!it) err(`${label}: equip 不存在的道具「${c.item}」`);
        else if (!['weapon', 'armor', 'accessory'].includes(it.type)) {
          err(`${label}: equip 的道具「${c.item}」不是裝備`);
        }
        if (c.id && !has(chars, c.id)) err(`${label}: equip 不存在的角色「${c.id}」`);
        break;
      }
      case 'bg':
        if (!has(manifest.images, c.id)) err(`${label}: bg 不存在的素材「${c.id}」`);
        break;
      case 'bgm':
        if (!['title', 'village', 'water', 'sword', 'gu', 'void', 'battle', 'theme'].includes(c.name)) {
          err(`${label}: bgm 不存在的曲目「${c.name}」`);
        }
        break;
      case 'learn':
        if (!has(chars, c.id)) err(`${label}: learn 不存在的角色「${c.id}」`);
        if (!has(skills, c.skill)) err(`${label}: learn 不存在的技能「${c.skill}」`);
        break;
      case 'join':
      case 'leave':
        if (!has(chars, c.id)) err(`${label}: ${c.t} 不存在的角色「${c.id}」`);
        break;
      case 'battle':
        if (!has(encounters, c.id)) err(`${label}: battle 不存在的遭遇「${c.id}」`);
        if (c.win && !has(story, c.win)) err(`${label}: battle.win 不存在的節點「${c.win}」`);
        if (c.lose && !has(story, c.lose)) err(`${label}: battle.lose 不存在的節點「${c.lose}」`);
        break;
      case 'cg':
      case 'card':
        if (!has(manifest.images, c.id)) err(`${label}: ${c.t} 不存在的素材「${c.id}」`);
        break;
      case 'shop':
        if (!has(shops, c.id)) err(`${label}: shop 不存在的商店「${c.id}」`);
        break;
      case 'say':
        if (c.portrait && !has(manifest.images, c.portrait)) {
          err(`${label}: say 不存在的立繪「${c.portrait}」`);
        }
        break;
      case 'fade':
      case 'heal':
      case 'title':
      case 'end':
        break;
      default:
        err(`${label}: 未知指令「${c.t}」`);
    }
  }
}

/* ---------------- 地圖 ---------------- */

for (const [id, m] of Object.entries(maps)) {
  if (!assetIds.has(m.bg)) err(`地圖 ${id}: 背景素材不存在「${m.bg}」`);
  if (m.bgByFlag) {
    if (!assetIds.has(m.bgByFlag.bg)) err(`地圖 ${id}: 旗標替換背景不存在「${m.bgByFlag.bg}」`);
    addUsed(m.bgByFlag.flag);
  }
  for (const e of m.exits ?? []) {
    if (!has(maps, e.to)) err(`地圖 ${id}: 出口指向不存在的地圖「${e.to}」`);
    addUsed(e.needFlag);
  }
  for (const n of m.npcs ?? []) {
    if (!has(story, n.script)) err(`地圖 ${id}: NPC ${n.id} 劇本不存在「${n.script}」`);
    if (!assetIds.has(n.sprite)) err(`地圖 ${id}: NPC ${n.id} 行走圖不存在「${n.sprite}」`);
    addUsed(n.showIf);
    addUsed(n.hideIf);
  }
  for (const o of m.objects ?? []) {
    if (o.script && !has(story, o.script)) err(`地圖 ${id}: 物件 ${o.id} 劇本不存在「${o.script}」`);
    if (o.item && !has(items, o.item)) err(`地圖 ${id}: 物件 ${o.id} 道具不存在「${o.item}」`);
    if (o.once) addSet(`obj_${o.id}`);
    addUsed(o.showIf);
    addUsed(o.hideIf);
  }
  if (m.enter) {
    if (!has(story, m.enter.script)) err(`地圖 ${id}: enter 劇本不存在「${m.enter.script}」`);
    addSet(m.enter.flag);
  }
  for (const r of m.walk ?? []) {
    if (r.y + r.h > 0.76) warn(`地圖 ${id}: 可走區底部 ${(r.y + r.h).toFixed(2)} 超過 0.76，會被對話框遮住`);
  }
}

/* ---------------- 角色／敵人／技能 ---------------- */

for (const [id, c] of Object.entries(chars)) {
  for (const s of c.skills ?? []) if (!has(skills, s)) err(`角色 ${id}: 技能不存在「${s}」`);
  if (!assetIds.has(c.portrait)) err(`角色 ${id}: 立繪不存在「${c.portrait}」`);
  if (!assetIds.has(c.walk)) err(`角色 ${id}: 行走圖不存在「${c.walk}」`);
  for (const a of ['idle', 'attack', 'cast', 'hurt', 'victory']) {
    if (!assetIds.has(`${c.battle}_${a}`)) err(`角色 ${id}: 戰鬥圖不存在「${c.battle}_${a}」`);
  }
}

for (const [id, e] of Object.entries(enemies)) {
  for (const s of e.skills ?? []) if (!has(skills, s)) err(`敵人 ${id}: 技能不存在「${s}」`);
  if (!assetIds.has(e.sprite)) err(`敵人 ${id}: 素材不存在「${e.sprite}」`);
  for (const d of e.drops ?? []) if (!has(items, d.item)) err(`敵人 ${id}: 掉落道具不存在「${d.item}」`);
}

for (const [id, s] of Object.entries(skills)) {
  if (!assetIds.has(s.fx)) err(`技能 ${id}: 特效不存在「${s.fx}」`);
}

for (const [id, e] of Object.entries(encounters)) {
  for (const n of e.enemies) if (!has(enemies, n)) err(`遭遇 ${id}: 敵人不存在「${n}」`);
  if (e.bg && !assetIds.has(e.bg)) err(`遭遇 ${id}: 背景不存在「${e.bg}」`);
}

for (const [id, s] of Object.entries(shops)) {
  for (const i of s.items) if (!has(items, i)) err(`商店 ${id}: 商品不存在「${i}」`);
}

for (const [id, r] of Object.entries(recipes)) {
  if (!has(items, r.result)) err(`煉丹 ${id}: 產物不存在「${r.result}」`);
  for (const m of r.mats) if (!has(items, m.item)) err(`煉丹 ${id}: 材料不存在「${m.item}」`);
}

/* ---------------- 旗標 ---------------- */

for (const f of usedFlags) {
  if (!setFlags.has(f)) warn(`旗標「${f}」有被讀取，但找不到設定它的地方`);
}

/* ---------------- 輸出 ---------------- */

const stats = {
  地圖: Object.keys(maps).length,
  劇情節點: Object.keys(story).length,
  角色: Object.keys(chars).length,
  敵人: Object.keys(enemies).length,
  遭遇: Object.keys(encounters).length,
  道具: Object.keys(items).length,
  技能: Object.keys(skills).length,
  商店: Object.keys(shops).length,
  煉丹: Object.keys(recipes).length,
  旗標: setFlags.size,
};

console.log('內容統計：', stats);

if (warnings.length) {
  console.log(`\n警告 ${warnings.length} 筆：`);
  for (const w of warnings) console.log('  ⚠ ' + w);
}

if (errors.length) {
  console.log(`\n錯誤 ${errors.length} 筆：`);
  for (const e of errors) console.log('  ✗ ' + e);
  process.exit(1);
}

console.log('\n✓ 內容健檢通過：標籤、旗標、素材與跨檔引用都沒有問題。');
