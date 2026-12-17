/* ================================================================
   共用型別
   ================================================================ */

export type Element = 'metal' | 'wood' | 'water' | 'fire' | 'earth' | 'none';

export type StatusId =
  | 'poison'
  | 'burn'
  | 'freeze'
  | 'paralyze'
  | 'seal'
  | 'shield'
  | 'haste'
  | 'weak';

export type Side = 'ally' | 'enemy';

export interface Stats {
  hp: number;
  qi: number;
  atk: number;
  def: number;
  spd: number;
}

/* ---------------- 角色 ---------------- */

export interface CharacterDef {
  id: string;
  name: string;
  title: string;
  element: Element;
  base: Stats;
  growth: Stats;
  skills: string[];
  portrait: string;
  battle: string;
  walk: string;
  /** 加入時的等級 */
  joinLevel: number;
  /** 加入時自帶的裝備（不佔背包） */
  defaultEquip?: { weapon?: string; armor?: string; accessory?: string };
  bio: string;
}

/* ---------------- 技能 ---------------- */

export type TargetKind =
  | 'enemy'
  | 'allEnemies'
  | 'ally'
  | 'allAllies'
  | 'self'
  | 'deadAlly';

export interface StatusApply {
  id: StatusId;
  turns: number;
  chance?: number;
}

export interface SkillDef {
  id: string;
  name: string;
  element: Element;
  /** 傷害倍率（0 表示無傷害） */
  power: number;
  /** 治療量（依施術者 atk 換算） */
  heal?: number;
  /** 真氣消耗 */
  qi: number;
  target: TargetKind;
  /** 攻擊段數 */
  hits?: number;
  /** 特效 id（對應 fx_ 素材） */
  fx: string;
  /** 技能圖示（skl_*），省略時依五行使用元素圖示 */
  icon?: string;
  desc: string;
  status?: StatusApply;
  /** 無視防禦比例 0~1 */
  pierce?: number;
}

/* ---------------- 道具 ---------------- */

export type ItemType = 'consumable' | 'weapon' | 'armor' | 'accessory' | 'material' | 'quest';

export interface ItemDef {
  id: string;
  name: string;
  type: ItemType;
  icon: string;
  price: number;
  desc: string;
  effect?: {
    hp?: number;
    qi?: number;
    revive?: number;
    cure?: StatusId[];
  };
  mod?: Partial<Pick<Stats, 'atk' | 'def' | 'spd'>>;
}

/* ---------------- 商店／煉丹 ---------------- */

export interface ShopDef {
  id: string;
  name: string;
  greeting?: string;
  items: string[];
  /** 賣出價比例 0~1 */
  sellRate?: number;
}

export interface RecipeDef {
  id: string;
  name: string;
  result: string;
  qty: number;
  mats: { item: string; qty: number }[];
  gold?: number;
}

/* ---------------- 見聞錄／羈絆 ---------------- */

export interface LoreEntry {
  id: string;
  category: string;
  title: string;
  text: string;
  image?: string;
  /** 全部满足才解锁 */
  unlockAll?: string[];
  /** 任一满足即解锁 */
  unlockAny?: string[];
}

export interface BondDef {
  id: string;
  name: string;
  max: number;
  flags: string[];
  desc: string;
}

export interface LoreFile {
  entries: LoreEntry[];
  bonds: BondDef[];
}

/* ---------------- 敵人 ---------------- */

export interface EnemyDef {
  id: string;
  name: string;
  hp: number;
  atk: number;
  def: number;
  spd: number;
  element: Element;
  exp: number;
  gold: number;
  sprite: string;
  /** 顯示縮放 */
  scale: number;
  skills: string[];
  boss?: boolean;
  drops?: { item: string; chance: number }[];
}

export interface EncounterDef {
  id: string;
  name: string;
  enemies: string[];
  bg?: string;
  /** 覆寫獎勵 */
  exp?: number;
  gold?: number;
  /** 是否可逃跑 */
  flee?: boolean;
}

/* ---------------- 地圖 ---------------- */

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ExitDef extends Rect {
  to: string;
  label: string;
  /** 抵達目標地圖的座標 */
  at?: [number, number];
  /** 需要旗標才可通過 */
  needFlag?: string;
}

export interface NpcDef {
  id: string;
  name: string;
  x: number;
  y: number;
  sprite: string;
  script: string;
  /** 需要的旗標才出現 */
  showIf?: string;
  hideIf?: string;
}

export interface ObjectDef {
  id: string;
  x: number;
  y: number;
  kind: 'chest' | 'point';
  label: string;
  item?: string;
  qty?: number;
  script?: string;
  once?: boolean;
  hideIf?: string;
  showIf?: string;
}

export interface MapDef {
  id: string;
  name: string;
  chapter: string;
  bg: string;
  /** 滿足旗標時替換地圖背景（例如第一章結局後村莊轉為黃昏） */
  bgByFlag?: { flag: string; bg: string };
  spawn: [number, number];
  walk: Rect[];
  exits: ExitDef[];
  npcs: NpcDef[];
  objects: ObjectDef[];
  /** 第一次進入此地圖時自動播出的劇情（flag 用來避免重播） */
  enter?: { script: string; flag?: string };
}

/* ---------------- 劇情 ---------------- */

export type StoryCmd =
  | { t: 'say'; who?: string; text: string; portrait?: string; narr?: boolean }
  | { t: 'choice'; opts: { text: string; goto: string; setFlag?: string }[] }
  | { t: 'flag'; name: string; value?: boolean }
  | { t: 'give'; item: string; qty?: number }
  /** 交出／扣除道具（任務道具） */
  | { t: 'take'; item: string; qty?: number }
  /** 劇情中自動裝備背包裡的道具；id 省略為楚雲澈 */
  | { t: 'equip'; id?: string; item: string }
  /** 劇情中更換場景背景（換地圖或再次指定時才會改變） */
  | { t: 'bg'; id: string }
  /** 劇情中切換 BGM；劇情結束後恢復地圖 BGM */
  | { t: 'bgm'; name: string }
  /** 指定角色（含暫時離隊者）習得技能 */
  | { t: 'learn'; id: string; skill: string }
  | { t: 'battle'; id: string; win?: string; lose?: string }
  | { t: 'join'; id: string; level?: number }
  | { t: 'leave'; id: string }
  | { t: 'goto'; label: string }
  | { t: 'if'; flag: string; then: string; else?: string }
  | { t: 'fade'; ms?: number }
  /** 全畫面 CG；ms 省略 = 等玩家點擊 */
  | { t: 'cg'; id: string; caption?: string; ms?: number }
  /** 章節字卡；預設自動停留 2.4 秒，可點擊跳過 */
  | { t: 'card'; id: string; title?: string; sub?: string; ms?: number }
  | { t: 'shop'; id: string }
  /** 全隊回滿生命與真氣（旅店、丹房等休息點） */
  | { t: 'heal' }
  /** 劇情結束後淡出返回標題畫面（結局用） */
  | { t: 'title' }
  | { t: 'end' };

export interface StoryFile {
  labels: Record<string, StoryCmd[]>;
}

/* ---------------- 戰鬥 runtime ---------------- */

export interface StatusState {
  id: StatusId;
  turns: number;
}

export interface Combatant {
  uid: string;
  side: Side;
  defId: string;
  name: string;
  level: number;
  hp: number;
  maxHp: number;
  qi: number;
  maxQi: number;
  atk: number;
  def: number;
  spd: number;
  element: Element;
  statuses: StatusState[];
  guard: boolean;
  alive: boolean;
  sprite: string;
  portrait: string;
  scale: number;
}

/* ---------------- 存檔 ---------------- */

export interface MemberSave {
  id: string;
  level: number;
  exp: number;
  hp: number;
  qi: number;
  equip: { weapon?: string; armor?: string; accessory?: string };
  /** 已習得技能（舊存檔沒有時由角色預設帶入） */
  skills?: string[];
}

export interface SaveData {
  version: number;
  savedAt: number;
  chapter: string;
  mapId: string;
  pos: [number, number];
  party: MemberSave[];
  /** 暫時離隊的同伴（舊存檔沒有此欄位） */
  reserve?: MemberSave[];
  inventory: { id: string; qty: number }[];
  gold: number;
  flags: string[];
  playtime: number;
  /** 存檔當下的畫面縮圖（JPEG dataURL，舊存檔沒有） */
  thumb?: string;
}
