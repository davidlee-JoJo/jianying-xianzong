/* ================================================================
   存檔：localStorage，3 個手動格 + 1 個自動存檔
   ================================================================ */

import type { SaveData } from './core/types';
import { fromSave, state, toSave } from './game/state';

const PREFIX = 'jyxz_save_v1_';
export const AUTO_SLOT = 0;
export const SLOTS = [1, 2, 3];

/** 由 main 注入：回傳目前畫面縮圖（dataURL） */
let thumbProvider: (() => string | undefined) | null = null;
export function setThumbProvider(fn: () => string | undefined) {
  thumbProvider = fn;
}

function key(slot: number) {
  return `${PREFIX}${slot}`;
}

export function saveToSlot(slot: number, thumb?: string): boolean {
  try {
    state.playtime = Math.floor((Date.now() - state.startedAt) / 1000);
    const data = toSave();
    const t = thumb ?? thumbProvider?.();
    if (t) data.thumb = t;
    localStorage.setItem(key(slot), JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function loadFromSlot(slot: number): boolean {
  const raw = localStorage.getItem(key(slot));
  if (!raw) return false;
  try {
    const data = JSON.parse(raw) as SaveData;
    fromSave(data);
    return true;
  } catch {
    return false;
  }
}

export function readSlot(slot: number): SaveData | null {
  const raw = localStorage.getItem(key(slot));
  if (!raw) return null;
  try {
    return JSON.parse(raw) as SaveData;
  } catch {
    return null;
  }
}

export function deleteSlot(slot: number) {
  localStorage.removeItem(key(slot));
}

export function listSlots() {
  return SLOTS.map((s) => ({ slot: s, data: readSlot(s) }));
}

export function hasAnySave() {
  return readSlot(AUTO_SLOT) != null || SLOTS.some((s) => readSlot(s) != null);
}

export function latestSlot(): number | null {
  const all = [AUTO_SLOT, ...SLOTS]
    .map((s) => ({ s, d: readSlot(s) }))
    .filter((x) => x.d)
    .sort((a, b) => (b.d!.savedAt ?? 0) - (a.d!.savedAt ?? 0));
  return all.length ? all[0].s : null;
}
