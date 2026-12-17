/* ================================================================
   《劍影仙蹤》主程式
   ================================================================ */

import './style.css';

import { assets } from './assets/loader';
import { Battle } from './battle/battle';
import { audio } from './core/audio';
import type { ExitDef, StoryCmd } from './core/types';
import { clamp, el, wait } from './core/util';
import { getChar, getItem, getScript, getSkill, loadData } from './data/db';
import { FX } from './fx/fx';
import {
  addItem,
  addMember,
  clampMember,
  equipItem,
  hasFlag,
  learnSkill,
  leaveMember,
  memberOf,
  newGame,
  rejoinMember,
  removeItem,
  setFlag,
  state,
  statsOf,
  type EquipSlot,
} from './game/state';
import { AUTO_SLOT, hasAnySave, latestSlot, loadFromSlot, saveToSlot, setThumbProvider } from './save';
import { Cinematic } from './ui/cinematic';
import { Dialog } from './ui/dialog';
import { HUD } from './ui/hud';
import { Joystick } from './ui/joystick';
import { Menu } from './ui/menu';
import { Shop } from './ui/shop';
import { Scene, type Interactable } from './world/scene';

/* ---------------- DOM ---------------- */

const stage = document.getElementById('stage') as HTMLDivElement;
const sceneCanvas = document.getElementById('scene') as HTMLCanvasElement;
const fxCanvas = document.getElementById('fx') as HTMLCanvasElement;
const uiLayer = document.getElementById('ui') as HTMLDivElement;
const bootEl = document.getElementById('boot') as HTMLDivElement;
const bootBar = document.getElementById('bootbar') as HTMLElement;
const bootSub = bootEl.querySelector('.boot-sub') as HTMLDivElement;

/* ---------------- 系統 ---------------- */

let scene: Scene;
let battle: Battle | null = null;
let dialog: Dialog;
let hud: HUD;
let menu: Menu;
let shop: Shop;
let joystick: Joystick;
let fx: FX;
let cine: Cinematic;
let fadeEl: HTMLDivElement;

type Mode = 'title' | 'world' | 'battle';
let mode: Mode = 'title';
let scriptRunning = false;
let scriptToTitle = false;
let titleEl: HTMLDivElement | null = null;

/* ================================================================
   啟動
   ================================================================ */

async function boot() {
  scene = new Scene(sceneCanvas);
  fx = new FX(fxCanvas, uiLayer, stage);
  dialog = new Dialog(uiLayer);
  cine = new Cinematic(uiLayer);
  shop = new Shop(uiLayer);
  joystick = new Joystick(uiLayer);
  joystick.onChange = (x, y) => scene.setVirtual(x, y);
  setThumbProvider(captureThumb);

  fadeEl = el('div', 'fade');
  uiLayer.appendChild(fadeEl);

  hud = new HUD(uiLayer, {
    onMenu: () => menu.show(),
    onSave: () => {
      if (saveToSlot(1)) {
        hud.toast('已存入存檔 1');
        audio.play('confirm');
      }
    },
  });

  menu = new Menu(uiLayer, {
    onLoad: async () => {
      await enterWorld(true);
    },
    onTitle: () => showTitle(),
  });

  scene.onExit = (e) => void handleExit(e);
  scene.onExitLocked = (e) => hud.toast(`${e.label}：現在還過不去`);

  /* 進度條 */
  bootSub.textContent = '載入資源⋯';
  await assets.load((done, total) => {
    bootBar.style.width = `${(done / total) * 100}%`;
    bootSub.textContent = `載入資源⋯ ${done}/${total}`;
  });

  bootSub.textContent = '載入劇本⋯';
  await loadData();

  if (assets.missing.length) {
    console.info(
      `[劍影仙蹤] 有 ${assets.missing.length} 張圖尚未到位，已用佔位圖代替。`,
      assets.missing.slice(0, 12),
    );
  }

  resize();
  window.addEventListener('resize', resize);

  bootBar.style.width = '100%';
  await wait(180);
  bootEl.classList.add('hidden');

  showTitle();
  requestAnimationFrame(loop);
}

function resize() {
  scene.resize();
  fx.resize();
}

/** 存檔縮圖：把目前畫面縮成 320×180 JPEG，避免 localStorage 爆量 */
function captureThumb(): string | undefined {
  try {
    if (!sceneCanvas.width || !sceneCanvas.height) return undefined;
    const c = document.createElement('canvas');
    c.width = 320;
    c.height = 180;
    const g = c.getContext('2d');
    if (!g) return undefined;
    g.drawImage(sceneCanvas, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.55);
  } catch {
    return undefined;
  }
}

/* ================================================================
   標題
   ================================================================ */

function showTitle() {
  mode = 'title';
  hud.hide();
  dialog.hide();
  menu.hide();
  scene.blocked = true;
  battle = null;
  audio.playBgm('title');

  titleEl?.remove();
  const root = el('div', 'title-screen');
  root.style.backgroundImage = assets.cssUrl('bg_title');

  const inner = el('div', 'title-inner');
  const logoInfo = assets.info('ui_logo');
  let logo: HTMLElement;
  if (logoInfo && assets.has('ui_logo')) {
    const img = el('img', 'title-logo') as HTMLImageElement;
    img.alt = '劍影仙蹤';
    img.src = `${import.meta.env.BASE_URL}${logoInfo.path}`;
    logo = img;
  } else {
    logo = el('div', 'title-logo', '劍影仙蹤');
  }
  const sub = el('div', 'title-sub', '全五章　·　青石村到天裂');
  const menuBox = el('div', 'title-menu');

  const mk = (label: string, fn: () => void, primary = false) => {
    const b = el('button', `btn ${primary ? 'primary' : 'ghost'}`, label);
    b.addEventListener('click', () => {
      audio.unlock();
      audio.play('confirm');
      fn();
    });
    return b;
  };

  menuBox.appendChild(
    mk('新遊戲', () => void startNewGame(), true),
  );

  if (hasAnySave()) {
    menuBox.appendChild(
      mk('繼續遊戲', () => {
        const slot = latestSlot();
        if (slot != null && loadFromSlot(slot)) void enterWorld(true);
      }),
    );
  }

  menuBox.appendChild(mk('關於', () => showAbout()));

  const foot = el('div', 'title-foot', '滑鼠可完成所有操作　·　WASD / 方向鍵亦可移動');
  root.append(inner, foot);
  inner.append(logo, sub, menuBox);
  uiLayer.appendChild(root);
  titleEl = root;
}

function showAbout() {
  const overlay = el('div', 'overlay');
  const panel = el('div', 'panel');
  panel.innerHTML = `
    <h2>關於</h2>
    <div class="sub">原創仙俠回合制 RPG · 全五章</div>
    <p style="line-height:2;font-size:14px;color:#d8d2c0">
      本作以「五行相剋」的回合制戰鬥為核心，搭配場景探索與分支對話。<br>
      目前收錄第一章到第五章的完整主線，以及三種結局。<br><br>
      所有素材皆為原創設計，未使用任何既有作品的角色、地名或劇情。<br>
      尚未到位的圖片會以佔位圖顯示，可直接替換同名檔案。
    </p>
  `;
  const actions = el('div', 'actions');
  const b = el('button', 'btn primary', '關閉');
  b.addEventListener('click', () => overlay.remove());
  actions.appendChild(b);
  panel.appendChild(actions);
  overlay.appendChild(panel);
  uiLayer.appendChild(overlay);
  b.focus();
}

/* ================================================================
   開始 / 進入世界
   ================================================================ */

async function startNewGame() {
  newGame();
  titleEl?.remove();
  titleEl = null;

  await fadeTo(1, 300);
  scene.load('ch01_village');
  /* 開場先顯示屋內場景，避免淡入時先閃出村莊 NPC 與寶箱 */
  scene.setBgOverride('bg_ch01_home');
  audio.playBgm(bgmForMap('ch01_village'));
  await preloadScene();
  hud.setChapter(state.chapter);
  mode = 'world';
  scene.blocked = true;
  await fadeTo(0, 400);

  await runScript('intro');
  saveToSlot(AUTO_SLOT);
}

async function enterWorld(_fromSave: boolean) {
  titleEl?.remove();
  titleEl = null;

  await fadeTo(1, 260);
  scene.load(state.mapId, state.pos);
  audio.playBgm(bgmForMap(state.mapId));
  await preloadScene();
  hud.setChapter(state.chapter);
  hud.refresh();
  mode = 'world';
  scene.blocked = false;
  hud.show();
  await fadeTo(0, 320);
  await runMapEnter();
}

/* ================================================================
   場景預載：只先載入這張地圖看得到的圖，其餘交給延遲載入
   ================================================================ */

/** 依章節挑 BGM 主題 */
function bgmForMap(mapId: string) {
  if (mapId.startsWith('ch01')) return 'village';
  if (mapId.startsWith('ch02')) return 'water';
  if (mapId.startsWith('ch03')) return 'sword';
  if (mapId.startsWith('ch04')) return 'gu';
  if (mapId.startsWith('ch05')) return 'void';
  return 'village';
}

async function preloadScene() {
  const map = scene.map;
  if (!map) return;
  const ids: string[] = [scene.displayBg(), map.bg, 'walk_chuyunche'];
  if (map.bgByFlag) ids.push(map.bgByFlag.bg);
  for (const n of map.npcs) ids.push(n.sprite);
  for (const m of state.party) {
    const d = getChar(m.id);
    if (d) ids.push(d.portrait);
  }
  await assets.ensureMany(ids);
}

/** 第一次進入地圖時播放入場演出（章節字卡等） */
async function runMapEnter() {
  const en = scene.map?.enter;
  if (!en) return;
  if (en.flag && hasFlag(en.flag)) return;
  if (en.flag) setFlag(en.flag);
  await runScript(en.script);
}

/* ================================================================
   轉場
   ================================================================ */

async function fadeTo(opacity: number, ms: number) {
  fadeEl.style.transition = `opacity ${ms}ms ease`;
  fadeEl.classList.toggle('on', opacity > 0.5);
  await wait(ms);
}

async function handleExit(e: ExitDef) {
  if (scriptRunning) return;
  scene.blocked = true;
  await fadeTo(1, 260);
  scene.load(e.to, e.at);
  audio.playBgm(bgmForMap(e.to));
  await preloadScene();
  hud.setChapter(state.chapter);
  hud.refresh();
  saveToSlot(AUTO_SLOT);
  await fadeTo(0, 320);
  scene.blocked = false;
  await runMapEnter();
}

/* ================================================================
   劇情腳本
   ================================================================ */

async function runScript(label: string): Promise<void> {
  if (scriptRunning) return;
  scriptRunning = true;
  scriptToTitle = false;
  scene.blocked = true;
  hud.hide();

  try {
    let cur: string | null = label;
    let guard = 0;

    while (cur && guard++ < 300) {
      const cmds = getScript(cur);
      if (!cmds) {
        console.warn('找不到劇情節點', cur);
        break;
      }

      let next: string | null = null;
      let stop = false;

      for (const c of cmds) {
        const r = await execCmd(c);
        if (r === 'stop') {
          stop = true;
          break;
        }
        if (typeof r === 'string') {
          next = r;
          break;
        }
      }

      if (stop || !next) break;
      cur = next;
    }
  } catch (err) {
    console.error('劇情執行錯誤：', label, err);
  } finally {
    /* 不論成功或失敗，都必須解除封鎖，否則玩家會卡死 */
    dialog.hide();
    scene.setBgOverride(null);
    hud.show();
    hud.refresh();
    scene.blocked = false;
    scriptRunning = false;
    /* 劇情暫時切換的 BGM 結束後回到目前地圖主題（結局回首標題時不蓋掉主題曲） */
    if (!scriptToTitle) audio.playBgm(bgmForMap(state.mapId));
  }

  saveToSlot(AUTO_SLOT);

  if (scriptToTitle) {
    scriptToTitle = false;
    await fadeTo(1, 450);
    showTitle();
    await fadeTo(0, 350);
  }
}

async function execCmd(c: StoryCmd): Promise<string | 'stop' | null> {
  switch (c.t) {
    case 'say':
      await dialog.say({ who: c.who, text: c.text, portrait: c.portrait, narr: c.narr });
      return null;

    case 'choice': {
      const idx = await dialog.choose(c.opts);
      const opt = c.opts[idx];
      if (opt.setFlag) setFlag(opt.setFlag);
      return opt.goto;
    }

    case 'flag':
      setFlag(c.name, c.value ?? true);
      return null;

    case 'give': {
      addItem(c.item, c.qty ?? 1);
      const name = getItem(c.item)?.name ?? c.item;
      hud.toast(`獲得 ${name} ×${c.qty ?? 1}`);
      audio.play('confirm');
      await wait(200);
      return null;
    }

    case 'take': {
      const qty = c.qty ?? 1;
      if (removeItem(c.item, qty)) {
        const name = getItem(c.item)?.name ?? c.item;
        hud.toast(`交出 ${name} ×${qty}`);
        audio.play('click');
        await wait(150);
      }
      return null;
    }

    case 'equip': {
      const m = memberOf(c.id ?? 'chuyunche');
      const it = getItem(c.item);
      if (m && it && (it.type === 'weapon' || it.type === 'armor' || it.type === 'accessory')) {
        if (equipItem(m, it.type as EquipSlot, c.item)) {
          const cname = getChar(m.id)?.name ?? m.id;
          hud.toast(`${cname} 裝備了 ${it.name}`);
          audio.play('confirm');
          await wait(180);
        }
      }
      return null;
    }

    case 'bg': {
      await assets.ensure(c.id);
      scene.setBgOverride(c.id);
      return null;
    }

    case 'bgm': {
      audio.playBgm(c.name);
      return null;
    }

    case 'learn': {
      if (learnSkill(c.id, c.skill)) {
        const cname = getChar(c.id)?.name ?? c.id;
        const sname = getSkill(c.skill)?.name ?? c.skill;
        hud.toast(`${cname} 習得「${sname}」`);
        audio.play('levelup');
        await wait(240);
      }
      return null;
    }

    case 'battle': {
      const outcome = await startBattle(c.id);
      if (outcome === 'win') return c.win ?? null;
      if (outcome === 'lose') return c.lose ?? null;
      return null;
    }

    case 'join': {
      const m = rejoinMember(c.id, c.level);
      if (m) {
        const name = getChar(c.id)?.name ?? c.id;
        hud.toast(`${name} 加入隊伍`);
        audio.play('confirm');
        await wait(200);
      }
      return null;
    }

    case 'leave': {
      const m = leaveMember(c.id);
      if (m) {
        const name = getChar(c.id)?.name ?? c.id;
        hud.toast(`${name} 離開隊伍`);
        await wait(200);
      }
      return null;
    }

    case 'goto':
      return c.label;

    case 'if':
      return hasFlag(c.flag) ? c.then : (c.else ?? null);

    case 'fade': {
      const ms = c.ms ?? 600;
      await fadeTo(1, ms);
      await wait(220);
      await fadeTo(0, ms);
      return null;
    }

    case 'cg': {
      await cine.show({
        kind: 'cg',
        image: c.id,
        caption: c.caption,
        hold: c.ms ?? 0,
      });
      return null;
    }

    case 'card': {
      await cine.show({
        kind: 'card',
        image: c.id,
        caption: c.title,
        sub: c.sub,
        backdrop: 'cg_chapter_title',
        hold: c.ms ?? 2400,
      });
      return null;
    }

    case 'shop': {
      await shop.show(c.id);
      return null;
    }

    case 'heal': {
      for (const m of state.party) {
        const s = statsOf(m);
        m.hp = s.hp;
        m.qi = s.qi;
      }
      hud.toast('全隊恢復了精神');
      audio.play('levelup');
      await wait(320);
      return null;
    }

    case 'title':
      scriptToTitle = true;
      return 'stop';

    case 'end':
      return 'stop';
  }
}

/* ================================================================
   戰鬥
   ================================================================ */

async function startBattle(encId: string): Promise<'win' | 'lose' | 'flee'> {
  dialog.hide();
  hud.hide();

  await fadeTo(1, 260);
  mode = 'battle';
  battle = new Battle(sceneCanvas, uiLayer, fx);
  audio.playBgm('battle');
  await battle.preload(encId);
  await fadeTo(0, 320);

  const res = await battle.start(encId);

  await fadeTo(1, 260);
  battle = null;
  mode = 'world';
  fx.clear();
  hud.show();
  hud.refresh();
  audio.playBgm(bgmForMap(state.mapId));
  await fadeTo(0, 320);

  if (res.outcome === 'lose') {
    /* 全滅：回村，保留劇情推進；恢復一半生命，避免 1 HP 卡死 */
    for (const m of state.party) {
      const s = statsOf(m);
      m.hp = Math.max(1, Math.round(s.hp * 0.5));
      m.qi = Math.max(0, Math.round(s.qi * 0.5));
      clampMember(m);
    }
  }

  return res.outcome;
}

/* ================================================================
   互動
   ================================================================ */

async function interactWith(t: Interactable) {
  if (t.kind === 'npc' && t.npc) {
    await runScript(t.npc.script);
    return;
  }

  if (t.kind === 'object' && t.object) {
    const o = t.object;
    /* 有 script 的寶箱（如上鎖的鐵箱）交給劇情處理；一般寶箱自動發道具 */
    if (o.kind === 'chest' && !o.script) {
      const itemId = o.item ?? 'wound_salve';
      const qty = o.qty ?? 1;
      addItem(itemId, qty);
      setFlag(`obj_${o.id}`);
      const name = getItem(itemId)?.name ?? itemId;
      hud.toast(`打開寶箱：${name} ×${qty}`);
      audio.play('levelup');
      return;
    }
    if (o.script) {
      await runScript(o.script);
      if (o.once) setFlag(`obj_${o.id}`);
    }
  }
}

/* ================================================================
   主迴圈
   ================================================================ */

let last = performance.now();
let rafId = 0;
let paused = false;

function loop(now: number) {
  if (paused) return;
  rafId = requestAnimationFrame(loop);

  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;

  const frozen = fx.hitStop > 0;
  fx.update(dt);

  if (!frozen) {
    if (mode === 'battle' && battle) battle.update(dt);
    else if (mode === 'world') scene.update(dt);
  }

  if (mode === 'battle' && battle) battle.render();
  else if (mode === 'world') scene.render();
  else {
    /* 標題：畫一張靜態背景 */
    const g = sceneCanvas.getContext('2d')!;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = sceneCanvas.width / dpr;
    const h = sceneCanvas.height / dpr;
    g.clearRect(0, 0, w, h);
    assets.drawCover(g, 'bg_title', 0, 0, w, h);
  }

  joystick.setEnabled(
    mode === 'world' &&
      !scene.blocked &&
      !menu.open &&
      !shop.open &&
      !dialog.visible &&
      !cine.visible,
  );

  fx.draw();

  /* 待互動目標抵達 */
  if (mode === 'world' && !scene.blocked && !scriptRunning) {
    const p = scene.consumePending();
    if (p) void interactWith(p);
  }
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    /* 切到背景時完全停止迴圈與音訊，省電也避免時間跳躍 */
    paused = true;
    cancelAnimationFrame(rafId);
    audio.suspend();
  } else {
    paused = false;
    last = performance.now();
    rafId = requestAnimationFrame(loop);
    audio.resume();
  }
});

/* ================================================================
   輸入
   ================================================================ */

window.addEventListener('keydown', (e) => {
  audio.unlock();

  if (menu.open) {
    if (e.code === 'Escape') menu.hide();
    return;
  }

  if (dialog.visible) return;

  if (mode === 'world' && !scene.blocked) {
    scene.keyDown(e.code);

    if (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      const target = scene.nearest();
      if (target) void interactWith(target);
    }

    if (e.code === 'Escape') menu.show();
    if (e.code === 'KeyM') menu.show();
  }
});

window.addEventListener('keyup', (e) => {
  scene.keyUp(e.code);
});

sceneCanvas.addEventListener('click', (e) => {
  if (mode !== 'world' || scene.blocked) return;
  audio.unlock();
  const r = sceneCanvas.getBoundingClientRect();
  const nx = (e.clientX - r.left) / r.width;
  const ny = (e.clientY - r.top) / r.height;
  scene.click(nx, ny);
});

/* 滑鼠移到可互動物件上時顯示手指，讓玩家知道可以點 */
sceneCanvas.addEventListener('mousemove', (e) => {
  if (mode !== 'world' || scene.blocked) {
    sceneCanvas.style.cursor = 'default';
    return;
  }
  const r = sceneCanvas.getBoundingClientRect();
  const nx = (e.clientX - r.left) / r.width;
  const ny = (e.clientY - r.top) / r.height;
  sceneCanvas.style.cursor = scene.hoverTarget(nx, ny) ? 'pointer' : 'default';
});

sceneCanvas.addEventListener('mouseleave', () => {
  sceneCanvas.style.cursor = 'default';
});

/* ================================================================
   Go
   ================================================================ */

boot().catch((err) => {
  console.error(err);
  bootSub.textContent = `啟動失敗：${err instanceof Error ? err.message : String(err)}`;
  bootSub.style.color = '#d9534f';
});

/* 供除錯用 */
declare global {
  interface Window {
    __jyxz?: {
      state: typeof state;
      assets: typeof assets;
      audio: typeof audio;
      scene: () => Scene;
      save: (slot?: number) => void;
      give: (id: string, qty?: number) => void;
      join: (id: string) => void;
      flags: () => string[];
      talk: (label: string) => Promise<void>;
      battle: (id: string) => Promise<string>;
    };
  }
}

window.__jyxz = {
  state,
  assets,
  audio,
  scene: () => scene,
  save: (slot = 1) => saveToSlot(slot),
  give: (id, qty = 1) => addItem(id, qty),
  join: (id) => {
    const m = addMember(id);
    if (m) hud.refresh();
  },
  flags: () => [...state.flags],
  talk: (label: string) => runScript(label),
  battle: async (id) => {
    const r = await startBattle(id);
    return r;
  },
};
