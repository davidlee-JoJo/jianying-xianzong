/* ================================================================
   遊戲狀態：隊伍、背包、旗標、位置
   ================================================================ */

import { getChar, getItem } from '../data/db';
import type { MemberSave, SaveData, Stats } from '../core/types';
import { clamp } from '../core/util';

export interface Member {
  id: string;
  level: number;
  exp: number;
  hp: number;
  qi: number;
  equip: { weapon?: string; armor?: string; accessory?: string };
  /** 已習得技能（建立時帶入角色預設，劇情可再傳授） */
  skills: string[];
}

export interface GameState {
  party: Member[];
  /** 暫時離隊的同伴（保留等級與裝備） */
  reserve: Map<string, Member>;
  inventory: Map<string, number>;
  gold: number;
  flags: Set<string>;
  mapId: string;
  pos: [number, number];
  chapter: string;
  playtime: number;
  startedAt: number;
}

export const state: GameState = {
  party: [],
  reserve: new Map(),
  inventory: new Map(),
  gold: 30,
  flags: new Set(),
  mapId: 'ch01_village',
  pos: [0.5, 0.82],
  chapter: '序章・青石村',
  playtime: 0,
  startedAt: 0,
};

/* ---------------- 等級與屬性 ---------------- */

export function expToNext(level: number) {
  return Math.round(45 * Math.pow(level, 1.55));
}

export function statsOf(m: Member): Stats {
  const def = getChar(m.id);
  if (!def) return { hp: 1, qi: 1, atk: 1, def: 1, spd: 1 };
  const lv = m.level - 1;
  const s: Stats = {
    hp: Math.round(def.base.hp + def.growth.hp * lv),
    qi: Math.round(def.base.qi + def.growth.qi * lv),
    atk: Math.round(def.base.atk + def.growth.atk * lv),
    def: Math.round(def.base.def + def.growth.def * lv),
    spd: Math.round(def.base.spd + def.growth.spd * lv),
  };

  for (const slot of ['weapon', 'armor', 'accessory'] as const) {
    const id = m.equip[slot];
    if (!id) continue;
    const it = getItem(id);
    if (!it?.mod) continue;
    s.atk += it.mod.atk ?? 0;
    s.def += it.mod.def ?? 0;
    s.spd += it.mod.spd ?? 0;
  }
  return s;
}

export function maxHp(m: Member) {
  return statsOf(m).hp;
}
export function maxQi(m: Member) {
  return statsOf(m).qi;
}

export function clampMember(m: Member) {
  const s = statsOf(m);
  m.hp = clamp(m.hp, 0, s.hp);
  m.qi = clamp(m.qi, 0, s.qi);
}

/* ---------------- 隊伍 ---------------- */

export function createMember(id: string, level = 1): Member {
  const def = getChar(id);
  const m: Member = {
    id,
    level,
    exp: 0,
    hp: 1,
    qi: 1,
    equip: { ...(def?.defaultEquip ?? {}) },
    skills: [...(def?.skills ?? [])],
  };
  const s = statsOf(m);
  m.hp = s.hp;
  m.qi = s.qi;
  return m;
}

export function addMember(id: string, level?: number): Member | null {
  if (state.party.length >= 3) return null;
  if (state.party.some((m) => m.id === id)) return null;
  const def = getChar(id);
  const m = createMember(id, level ?? def?.joinLevel ?? 1);
  state.party.push(m);
  return m;
}

export function memberOf(id: string) {
  return state.party.find((m) => m.id === id);
}

/** 讓角色（隊伍或暫時離隊）習得技能；已學會則回傳 false */
export function learnSkill(id: string, skillId: string): boolean {
  const m = memberOf(id) ?? state.reserve.get(id);
  if (!m) return false;
  if (m.skills.includes(skillId)) return false;
  m.skills.push(skillId);
  return true;
}

/** 暫時離隊：保留等級與裝備，之後可原樣歸隊 */
export function leaveMember(id: string): Member | null {
  const idx = state.party.findIndex((m) => m.id === id);
  if (idx < 0 || state.party.length <= 1) return null;
  const [m] = state.party.splice(idx, 1);
  state.reserve.set(id, m);
  return m;
}

/** 歸隊：優先用離隊時保留的成員，避免裝備與等級消失 */
export function rejoinMember(id: string, level?: number): Member | null {
  if (state.party.some((m) => m.id === id)) return null;
  if (state.party.length >= 3) return null;
  const m = state.reserve.get(id);
  if (m) {
    state.reserve.delete(id);
    if (level && level > m.level) {
      m.level = level;
      const s = statsOf(m);
      m.hp = s.hp;
      m.qi = s.qi;
    }
    state.party.push(m);
    return m;
  }
  return addMember(id, level);
}

/** 全隊獲得經驗，回傳升級的角色 */
export function gainExp(amount: number): { id: string; from: number; to: number }[] {
  const ups: { id: string; from: number; to: number }[] = [];
  for (const m of state.party) {
    m.exp += amount;
    let from = m.level;
    while (m.exp >= expToNext(m.level)) {
      m.exp -= expToNext(m.level);
      m.level++;
      const s = statsOf(m);
      /* 升級回滿 */
      m.hp = s.hp;
      m.qi = s.qi;
    }
    if (m.level > from) ups.push({ id: m.id, from, to: m.level });
    clampMember(m);
  }
  return ups;
}

/* ---------------- 背包 ---------------- */

export function addItem(id: string, qty = 1) {
  const cur = state.inventory.get(id) ?? 0;
  state.inventory.set(id, cur + qty);
}

export function removeItem(id: string, qty = 1): boolean {
  const cur = state.inventory.get(id) ?? 0;
  if (cur < qty) return false;
  if (cur === qty) state.inventory.delete(id);
  else state.inventory.set(id, cur - qty);
  return true;
}

export function itemCount(id: string) {
  return state.inventory.get(id) ?? 0;
}

export function addGold(n: number) {
  state.gold = Math.max(0, state.gold + n);
}

export function spendGold(n: number): boolean {
  if (state.gold < n) return false;
  state.gold -= n;
  return true;
}

/* ---------------- 裝備 ---------------- */

export type EquipSlot = 'weapon' | 'armor' | 'accessory';

/** 把背包裡的道具裝到指定欄位；原本的裝備會回到背包 */
export function equipItem(m: Member, slot: EquipSlot, itemId: string): boolean {
  const it = getItem(itemId);
  if (!it || it.type !== slot) return false;
  if ((state.inventory.get(itemId) ?? 0) <= 0) return false;

  removeItem(itemId, 1);
  const cur = m.equip[slot];
  if (cur) addItem(cur, 1);
  m.equip[slot] = itemId;
  clampMember(m);
  return true;
}

/** 卸下裝備，放回背包 */
export function unequipItem(m: Member, slot: EquipSlot): boolean {
  const cur = m.equip[slot];
  if (!cur) return false;
  addItem(cur, 1);
  delete m.equip[slot];
  clampMember(m);
  return true;
}

export function inventoryList() {
  return [...state.inventory.entries()]
    .map(([id, qty]) => ({ def: getItem(id), id, qty }))
    .filter((x) => !!x.def)
    .sort((a, b) => {
      const order = { consumable: 0, weapon: 1, armor: 2, accessory: 3, material: 4, quest: 5 };
      return (order[a.def!.type] ?? 9) - (order[b.def!.type] ?? 9);
    });
}

/* ---------------- 旗標 ---------------- */

export function setFlag(name: string, value = true) {
  if (value) state.flags.add(name);
  else state.flags.delete(name);
}

export function hasFlag(name: string) {
  return state.flags.has(name);
}

/* ---------------- 新遊戲 ---------------- */

export function newGame() {
  state.party = [];
  state.reserve.clear();
  state.inventory.clear();
  state.gold = 30;
  state.flags.clear();
  state.mapId = 'ch01_village';
  state.pos = [0.5, 0.82];
  state.chapter = '序章・青石村';
  state.playtime = 0;
  state.startedAt = Date.now();

  addMember('chuyunche', 1);
  addItem('wound_salve', 3);
}

/* ---------------- 存檔序列化 ---------------- */

export function toSave(): SaveData {
  return {
    version: 1,
    savedAt: Date.now(),
    chapter: state.chapter,
    mapId: state.mapId,
    pos: [...state.pos] as [number, number],
    party: state.party.map<MemberSave>((m) => ({
      id: m.id,
      level: m.level,
      exp: m.exp,
      hp: m.hp,
      qi: m.qi,
      equip: { ...m.equip },
      skills: [...m.skills],
    })),
    reserve: [...state.reserve.values()].map<MemberSave>((m) => ({
      id: m.id,
      level: m.level,
      exp: m.exp,
      hp: m.hp,
      qi: m.qi,
      equip: { ...m.equip },
      skills: [...m.skills],
    })),
    inventory: [...state.inventory.entries()].map(([id, qty]) => ({ id, qty })),
    gold: state.gold,
    flags: [...state.flags],
    playtime: state.playtime,
  };
}

export function fromSave(d: SaveData) {
  const restoreSkills = (m: MemberSave) =>
    m.skills ? [...m.skills] : [...(getChar(m.id)?.skills ?? [])];
  state.party = d.party.map((m) => ({
    id: m.id,
    level: m.level,
    exp: m.exp,
    hp: m.hp,
    qi: m.qi,
    equip: { ...m.equip },
    skills: restoreSkills(m),
  }));
  state.reserve = new Map(
    (d.reserve ?? []).map((m) => [
      m.id,
      {
        id: m.id,
        level: m.level,
        exp: m.exp,
        hp: m.hp,
        qi: m.qi,
        equip: { ...m.equip },
        skills: restoreSkills(m),
      },
    ]),
  );
  state.inventory = new Map(d.inventory.map((i) => [i.id, i.qty]));
  state.gold = d.gold;
  state.flags = new Set(d.flags);
  state.mapId = d.mapId;
  state.pos = d.pos;
  state.chapter = d.chapter;
  state.playtime = d.playtime ?? 0;
  state.startedAt = Date.now() - state.playtime * 1000;
}
