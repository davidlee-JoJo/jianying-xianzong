/* ================================================================
   資料庫：載入 public/data/*.json
   ================================================================ */

import type {
  CharacterDef,
  EnemyDef,
  EncounterDef,
  ItemDef,
  LoreFile,
  MapDef,
  RecipeDef,
  ShopDef,
  SkillDef,
  StoryCmd,
  StoryFile,
} from '../core/types';

const BASE = import.meta.env.BASE_URL;

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}data/${path}`);
  if (!res.ok) throw new Error(`載入失敗：data/${path}`);
  return (await res.json()) as T;
}

export interface DB {
  characters: Record<string, CharacterDef>;
  skills: Record<string, SkillDef>;
  items: Record<string, ItemDef>;
  enemies: Record<string, EnemyDef>;
  encounters: Record<string, EncounterDef>;
  maps: Record<string, MapDef>;
  story: Record<string, StoryCmd[]>;
  shops: Record<string, ShopDef>;
  recipes: Record<string, RecipeDef>;
  lore: LoreFile;
}

export const db: DB = {
  characters: {},
  skills: {},
  items: {},
  enemies: {},
  encounters: {},
  maps: {},
  story: {},
  shops: {},
  recipes: {},
  lore: { entries: [], bonds: [] },
};

const MAP_FILES = ['maps/ch01.json', 'maps/ch02.json', 'maps/ch03.json', 'maps/ch04.json', 'maps/ch05.json'];
const STORY_FILES = ['story/ch01.json', 'story/ch02.json', 'story/ch03.json', 'story/ch04.json', 'story/ch05.json'];

export async function loadData(): Promise<void> {
  const [characters, skills, items, enemies, encounters, shops, recipes, lore] = await Promise.all([
    getJson<Record<string, CharacterDef>>('characters.json'),
    getJson<Record<string, SkillDef>>('skills.json'),
    getJson<Record<string, ItemDef>>('items.json'),
    getJson<Record<string, EnemyDef>>('enemies.json'),
    getJson<Record<string, EncounterDef>>('encounters.json'),
    getJson<Record<string, ShopDef>>('shops.json'),
    getJson<Record<string, RecipeDef>>('recipes.json'),
    getJson<LoreFile>('lore.json'),
  ]);

  db.characters = characters;
  db.skills = skills;
  db.items = items;
  db.enemies = enemies;
  db.encounters = encounters;
  db.shops = shops;
  db.recipes = recipes;
  db.lore = lore;

  const mapSets = await Promise.all(MAP_FILES.map((f) => getJson<Record<string, MapDef>>(f)));
  for (const set of mapSets) Object.assign(db.maps, set);

  const storySets = await Promise.all(STORY_FILES.map((f) => getJson<StoryFile>(f)));
  for (const set of storySets) Object.assign(db.story, set.labels);
}

export const getChar = (id: string) => db.characters[id];
export const getSkill = (id: string) => db.skills[id];
export const getItem = (id: string) => db.items[id];
export const getEnemy = (id: string) => db.enemies[id];
export const getMap = (id: string) => db.maps[id];
export const getEncounter = (id: string) => db.encounters[id];
export const getScript = (id: string) => db.story[id];
export const getShop = (id: string) => db.shops[id];
export const getRecipe = (id: string) => db.recipes[id];
