/* ================================================================
   回合制戰鬥
   - 速度決定行動序
   - 五行相剋
   - 狀態異常
   - 破防（累積）
   - 演出：衝刺、震動、hit-stop、傷害數字
   ================================================================ */

import { assets } from '../assets/loader';
import { audio } from '../core/audio';
import { skillIcon } from '../core/skillIcon';
import type {
  Combatant,
  Element,
  EnemyDef,
  SkillDef,
  StatusId,
  StatusState,
} from '../core/types';
import { clamp, el, pick, rand, wait } from '../core/util';
import { ELEMENT_COLOR, FX } from '../fx/fx';
import { getChar, getEnemy, getEncounter, getItem, getSkill } from '../data/db';
import { addItem, clampMember, gainExp, maxHp, memberOf, state, statsOf } from '../game/state';

export interface BattleResult {
  outcome: 'win' | 'lose' | 'flee';
  exp: number;
  gold: number;
  drops: { item: string; qty: number }[];
}

const BEATS: Record<Element, Element> = {
  metal: 'wood',
  wood: 'earth',
  earth: 'water',
  water: 'fire',
  fire: 'metal',
  none: 'none',
};

const ELEM_NAME: Record<Element, string> = {
  metal: '金',
  wood: '木',
  water: '水',
  fire: '火',
  earth: '土',
  none: '無',
};

const STATUS_NAME: Record<StatusId, string> = {
  poison: '中毒',
  burn: '燃燒',
  freeze: '冰凍',
  paralyze: '麻痺',
  seal: '封印',
  shield: '護盾',
  haste: '加速',
  weak: '虛弱',
};

const STATUS_ICON: Record<StatusId, string> = {
  poison: 'ui_st_poison',
  burn: 'ui_st_burn',
  freeze: 'ui_st_freeze',
  paralyze: 'ui_st_paralyze',
  seal: 'ui_st_seal',
  shield: 'ui_st_shield',
  haste: 'ui_st_haste',
  weak: 'ui_st_weak',
};

interface Visual {
  ox: number;
  oy: number;
  flash: number;
  alpha: number;
  scale: number;
  shake: number;
}

type Command = { type: 'attack' | 'skill' | 'item' | 'defend' | 'flee' | 'link'; id?: string };
type CommandResolver = (v: Command | null) => void;

interface Slot {
  c: Combatant;
  v: Visual;
  plate?: HTMLDivElement;
  plateHp?: HTMLElement;
  anim: string;
  animT: number;
  x: number;
  y: number;
  h: number;
}

export class Battle {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private ui: HTMLElement;
  private fx: FX;

  private root: HTMLDivElement | null = null;
  private logEl: HTMLDivElement | null = null;
  private cmdEl: HTMLDivElement | null = null;
  private orderEl: HTMLDivElement | null = null;
  private linkEl: HTMLDivElement | null = null;
  private linkFill: HTMLElement | null = null;

  private allies: Slot[] = [];
  private enemies: Slot[] = [];
  private slots: Slot[] = [];

  private encounterId = '';
  private bg = '';
  private round = 0;
  private running = false;
  /** 連攜值 0~100 */
  private link = 0;
  private readonly LINK_MAX = 100;

  private targetResolver: ((slot: Slot | null) => void) | null = null;
  private targeting = false;

  private result: BattleResult | null = null;
  private time = 0;

  constructor(canvas: HTMLCanvasElement, ui: HTMLElement, fx: FX) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.ui = ui;
    this.fx = fx;
  }

  get w() {
    return this.canvas.width / Math.min(window.devicePixelRatio || 1, 2);
  }
  get h() {
    return this.canvas.height / Math.min(window.devicePixelRatio || 1, 2);
  }

  get active() {
    return this.running;
  }

  /* ================================================================
     開戰
     ================================================================ */

  /** 預載這場戰鬥會用到的圖，避免開場閃出佔位圖 */
  async preload(encounterId: string) {
    const enc = getEncounter(encounterId);
    if (!enc) return;

    const ids: string[] = [enc.bg ?? 'bt_bg_forest'];
    for (const m of state.party) {
      const d = getChar(m.id);
      if (!d) continue;
      ids.push(d.portrait);
      for (const a of ['idle', 'attack', 'cast', 'hurt']) ids.push(`${d.battle}_${a}`);
      for (const sid of m.skills) {
        const sk = getSkill(sid);
        if (sk) ids.push(skillIcon(sk));
      }
    }
    for (const id of enc.enemies) {
      const e = getEnemy(id);
      if (e) ids.push(e.sprite);
    }
    ids.push('ui_cmd_attack', 'ui_cmd_skill', 'ui_cmd_item', 'ui_cmd_defend', 'ui_cmd_flee', 'ui_cmd_link');

    await assets.ensureMany(ids);
  }

  async start(encounterId: string): Promise<BattleResult> {
    const enc = getEncounter(encounterId);
    if (!enc) throw new Error(`找不到遭遇：${encounterId}`);

    await this.preload(encounterId);

    this.encounterId = encounterId;
    this.bg = enc.bg ?? 'bt_bg_forest';
    this.round = 0;
    this.link = 0;
    this.result = null;
    this.running = true;

    this.buildAllies();
    this.buildEnemies(enc.enemies);
    this.slots = [...this.enemies, ...this.allies];

    /* 先算版面，再建 UI，血條才會落在正確位置 */
    this.layout();
    this.buildUI();

    this.log(`遭遇　${enc.name}`, true);
    await wait(280);

    /* 主循環 */
    while (this.running) {
      this.round++;
      this.log(`— 第 ${this.round} 回合 —`, true);
      const order = this.turnOrder();

      for (const s of order) {
        if (!s.c.alive) continue;
        if (this.checkEnd()) break;
        await this.takeTurn(s);
        this.updatePlates();
        if (this.checkEnd()) break;
      }

      if (!this.running) break;
      this.endOfRound();
      this.updatePlates();
    }

    return this.result ?? { outcome: 'flee', exp: 0, gold: 0, drops: [] };
  }

  /* ---------------- 建立參戰者 ---------------- */

  private buildAllies() {
    this.allies = state.party.map((m, i) => {
      const def = getChar(m.id);
      const s = statsOf(m);
      const c: Combatant = {
        uid: `a${i}`,
        side: 'ally',
        defId: m.id,
        name: def?.name ?? m.id,
        level: m.level,
        hp: m.hp,
        maxHp: maxHp(m),
        qi: m.qi,
        maxQi: s.qi,
        atk: s.atk,
        def: s.def,
        spd: s.spd,
        element: def?.element ?? 'none',
        statuses: [],
        guard: false,
        alive: m.hp > 0,
        sprite: def?.battle ?? 'bat_chuyunche',
        portrait: def?.portrait ?? 'por_chuyunche_normal',
        scale: 1,
      };
      return { c, v: this.newVisual(), anim: 'idle', animT: 0, x: 0, y: 0, h: 0 };
    });
  }

  private buildEnemies(ids: string[]) {
    this.enemies = ids.map((id, i) => {
      const def = getEnemy(id);
      const e = def ?? ({} as EnemyDef);
      const c: Combatant = {
        uid: `e${i}`,
        side: 'enemy',
        defId: id,
        name: e.name ?? id,
        level: 1,
        hp: e.hp ?? 50,
        maxHp: e.hp ?? 50,
        qi: 0,
        maxQi: 0,
        atk: e.atk ?? 10,
        def: e.def ?? 5,
        spd: e.spd ?? 10,
        element: e.element ?? 'none',
        statuses: [],
        guard: false,
        alive: true,
        sprite: e.sprite ?? 'enemy_wolf',
        portrait: '',
        scale: e.scale ?? 1,
      };
      return { c, v: this.newVisual(), anim: 'idle', animT: 0, x: 0, y: 0, h: 0 };
    });
  }

  private newVisual(): Visual {
    return { ox: 0, oy: 0, flash: 0, alpha: 1, scale: 1, shake: 0 };
  }

  /* ---------------- 版面 ---------------- */

  private layout() {
    const W = this.w;
    const H = this.h;

    const n = this.enemies.length;
    this.enemies.forEach((s, i) => {
      const spread = n === 1 ? 0 : (i - (n - 1) / 2) * 0.15;
      s.x = (0.34 + spread) * W;
      /* 站在畫面中段，避免被左下角戰鬥紀錄遮住 */
      s.y = (0.64 + (i % 2) * 0.035) * H;
      s.h = H * 0.3 * s.c.scale;
    });

    const m = this.allies.length;
    this.allies.forEach((s, i) => {
      const spread = m === 1 ? 0 : (i - (m - 1) / 2) * 0.085;
      s.x = (0.56 + spread) * W;
      s.y = 0.96 * H;
      s.h = H * 0.22;
    });
  }

  /* ================================================================
     UI
     ================================================================ */

  private buildUI() {
    this.destroyUI();
    const root = el('div', 'battle-ui');
    this.root = root;

    this.orderEl = el('div', 'turn-order');
    this.logEl = el('div', 'battle-log');
    this.cmdEl = el('div', 'battle-command');

    this.linkEl = el('div', 'link-gauge');
    const linkIco = el('span', 'ico');
    linkIco.style.backgroundImage = assets.cssUrl('ui_cmd_link');
    const linkBar = el('span', 'bar');
    this.linkFill = el('i');
    linkBar.appendChild(this.linkFill);
    this.linkEl.append(linkIco, linkBar, el('span', 'lbl', '連攜'));
    this.updateLink();

    root.append(this.linkEl, this.orderEl, this.logEl, this.cmdEl);

    /* 敵人血條 */
    for (const s of this.enemies) {
      const plate = el('div', 'enemy-plate');
      const nm = el('div', 'nm', s.c.name);
      const bar = el('div', 'bar');
      const fill = el('i');
      bar.appendChild(fill);
      plate.append(nm, bar);
      plate.style.pointerEvents = 'auto';
      plate.style.cursor = 'default';
      plate.addEventListener('click', () => {
        if (this.targeting && s.c.alive) this.resolveTarget(s);
      });
      root.appendChild(plate);
      s.plate = plate;
      s.plateHp = fill;
    }

    this.ui.appendChild(root);

    /* 點擊選目標 */
    this.canvas.addEventListener('click', this.onCanvasClick);

    this.updatePlates();
    this.updateOrder();
  }

  private destroyUI() {
    this.canvas.removeEventListener('click', this.onCanvasClick);
    this.canvas.style.cursor = 'default';
    this.root?.remove();
    this.root = null;
  }

  private onCanvasClick = (ev: MouseEvent) => {
    if (!this.targeting || !this.targetResolver) return;
    const r = this.canvas.getBoundingClientRect();
    const x = ((ev.clientX - r.left) / r.width) * this.w;
    const y = ((ev.clientY - r.top) / r.height) * this.h;

    for (const s of this.enemies) {
      if (!s.c.alive) continue;
      /* 加大命中範圍，並把敵人名牌上方也算進去 */
      if (Math.abs(x - s.x) < s.h * 0.58 && y > s.y - s.h * 1.3 && y < s.y + 14) {
        this.resolveTarget(s);
        return;
      }
    }
  };

  private resolveTarget(s: Slot) {
    if (!this.targeting || !this.targetResolver) return;
    const res = this.targetResolver;
    this.targetResolver = null;
    this.targeting = false;
    this.canvas.style.cursor = 'default';
    this.clearTargetHighlight();
    res(s);
  }

  private clearTargetHighlight() {
    for (const s of this.enemies) {
      s.plate?.classList.remove('targeted');
      if (s.plate) s.plate.style.cursor = 'default';
    }
  }

  private updatePlates() {
    for (const s of this.enemies) {
      if (!s.plate || !s.plateHp) continue;
      const topPct = ((s.y - s.h - this.h * 0.055) / this.h) * 100;
      s.plate.style.left = `${(s.x / this.w) * 100}%`;
      s.plate.style.top = `${Math.max(9, topPct)}%`;
      s.plate.style.opacity = s.c.alive ? '1' : '0';
      s.plateHp.style.width = `${clamp((s.c.hp / s.c.maxHp) * 100, 0, 100)}%`;
    }
  }

  private updateOrder() {
    if (!this.orderEl) return;
    this.orderEl.innerHTML = '';
    const order = this.turnOrder().filter((s) => s.c.alive).slice(0, 7);
    for (const s of order) {
      const chip = el('div', 'turn-chip');
      if (s.c.side === 'ally') {
        chip.style.backgroundImage = assets.cssUrl(s.c.portrait);
      } else {
        chip.textContent = s.c.name.slice(0, 1);
      }
      this.orderEl.appendChild(chip);
    }
  }

  private updateLink() {
    if (this.linkFill) this.linkFill.style.width = `${clamp(this.link, 0, this.LINK_MAX)}%`;
    this.linkEl?.classList.toggle('ready', this.link >= this.LINK_MAX);
  }

  private gainLink(n: number) {
    if (this.link >= this.LINK_MAX) return;
    this.link = Math.min(this.LINK_MAX, this.link + n);
    this.updateLink();
  }

  private log(text: string, dim = false) {
    if (!this.logEl) return;
    const line = el('div', 'log-line', text);
    if (dim) {
      line.style.color = 'rgba(246,241,228,0.6)';
      line.style.borderLeftColor = 'rgba(200,162,74,0.35)';
    }
    this.logEl.appendChild(line);
    while (this.logEl.children.length > 6) this.logEl.firstElementChild?.remove();
  }

  /* ================================================================
     回合流程
     ================================================================ */

  private effSpd(c: Combatant) {
    let spd = c.spd;
    if (c.statuses.some((s) => s.id === 'haste')) spd *= 1.3;
    if (c.statuses.some((s) => s.id === 'freeze')) spd *= 0.5;
    return spd;
  }

  private turnOrder(): Slot[] {
    return [...this.slots]
      .filter((s) => s.c.alive)
      .sort((a, b) => this.effSpd(b.c) - this.effSpd(a.c) + rand(-1.5, 1.5));
  }

  private async takeTurn(slot: Slot) {
    if (!slot.c.alive) return;
    this.updateOrder();

    /* 回合開始：狀態結算 */
    if (!(await this.tickStatuses(slot))) return;

    if (slot.c.side === 'ally') {
      await this.allyTurn(slot);
    } else {
      await this.enemyTurn(slot);
    }

    slot.c.guard = false;
    this.updatePlates();
  }

  /** 回傳 false 表示無法行動 */
  private async tickStatuses(slot: Slot): Promise<boolean> {
    const c = slot.c;

    /* 持續傷害 */
    for (const st of [...c.statuses]) {
      if (st.id === 'poison') {
        const dmg = Math.max(1, Math.round(c.maxHp * 0.05));
        await this.applyDamage(slot, dmg, 'none', { silent: false, dot: true, label: '中毒' });
      } else if (st.id === 'burn') {
        const dmg = Math.max(1, Math.round(c.maxHp * 0.04 + c.atk * 0.15));
        await this.applyDamage(slot, dmg, 'fire', { dot: true, label: '燃燒' });
      }
    }
    if (!c.alive) return false;

    /* 行動限制 */
    if (c.statuses.some((s) => s.id === 'freeze')) {
      this.log(`${c.name} 被冰封，無法行動`);
      await wait(400);
      this.decayStatuses(c);
      return false;
    }
    if (c.statuses.some((s) => s.id === 'paralyze') && Math.random() < 0.5) {
      this.log(`${c.name} 麻痺，動彈不得`);
      await wait(400);
      this.decayStatuses(c);
      return false;
    }

    return true;
  }

  private decayStatuses(c: Combatant) {
    for (const st of [...c.statuses]) {
      st.turns -= 1;
      if (st.turns <= 0) {
        c.statuses = c.statuses.filter((x) => x !== st);
      }
    }
  }

  private endOfRound() {
    for (const s of this.slots) {
      if (s.c.alive) this.decayStatuses(s.c);
    }
    this.updatePlates();
  }

  /* ---------------- 我方 ---------------- */

  private async allyTurn(slot: Slot) {
    const cmd = await this.askCommand(slot);
    if (!cmd) return;

    switch (cmd.type) {
      case 'attack': {
        const target = await this.pickTarget();
        if (!target) return;
        await this.performAttack(slot, target, null);
        break;
      }
      case 'skill': {
        if (!cmd.id) return;
        const skill = getSkill(cmd.id);
        if (!skill) return;
        await this.performSkill(slot, skill);
        break;
      }
      case 'item': {
        if (!cmd.id) return;
        await this.performItem(slot, cmd.id);
        break;
      }
      case 'defend': {
        slot.c.guard = true;
        this.log(`${slot.c.name} 擺出防禦架勢`);
        this.popText(slot, '防禦', 'weak');
        await wait(320);
        break;
      }
      case 'link': {
        await this.performLink(slot);
        break;
      }
      case 'flee': {
        if (await this.tryFlee()) return;
        break;
      }
    }

    if (cmd.type !== 'link') this.gainLink(18);
  }

  private askCommand(slot: Slot): Promise<Command | null> {
    return new Promise((resolve) => {
      const box = this.cmdEl!;
      box.innerHTML = '';
      box.style.display = '';

      const head = el('div');
      head.style.cssText =
        'display:flex;align-items:center;gap:10px;margin-bottom:10px;padding-bottom:8px;border-bottom:1px solid rgba(200,162,74,0.2)';
      const face = el('div');
      face.style.cssText = `width:34px;height:34px;border-radius:50%;border:1px solid rgba(200,162,74,.45);background:${assets.cssUrl(slot.c.portrait)} center/cover`;
      const info = el('div');
      info.style.cssText = 'font-size:12px;line-height:1.6;color:#f6f1e4';
      info.innerHTML = `<div style="color:#e8c877">${slot.c.name}</div><div style="color:#9aa">生命 ${slot.c.hp}/${slot.c.maxHp}　真氣 ${slot.c.qi}/${slot.c.maxQi}</div>`;
      head.append(face, info);
      box.appendChild(head);

      const grid = el('div', 'cmd-grid');
      const mk = (label: string, ico: string, fn: () => void, disabled = false, title = '') => {
        const b = el('button', 'cmd');
        b.disabled = disabled;
        if (title) b.title = title;
        const i = el('span', 'ico');
        i.style.backgroundImage = assets.cssUrl(ico);
        b.append(i, document.createTextNode(label));
        b.addEventListener('click', () => {
          audio.play('click');
          fn();
        });
        grid.appendChild(b);
      };

      const sealed = slot.c.statuses.some((s) => s.id === 'seal');

      mk('攻擊', 'ui_cmd_attack', () => resolve({ type: 'attack' }));
      mk('技能', 'ui_cmd_skill', () => this.openSkillMenu(slot, resolve), sealed);
      mk('道具', 'ui_cmd_item', () => this.openItemMenu(slot, resolve));
      mk('防禦', 'ui_cmd_defend', () => resolve({ type: 'defend' }));
      mk(
        '連攜',
        'ui_cmd_link',
        () => resolve({ type: 'link' }),
        this.link < this.LINK_MAX,
        this.link >= this.LINK_MAX ? '全隊連攜技' : `連攜值 ${this.link}/${this.LINK_MAX}`,
      );
      mk('逃跑', 'ui_cmd_flee', () => resolve({ type: 'flee' }), getEncounter(this.encounterId)?.flee === false);

      box.appendChild(grid);
    });
  }

  private openSkillMenu(slot: Slot, resolve: CommandResolver) {
    const def = getChar(slot.c.defId);
    const box = this.cmdEl!;
    box.innerHTML = '';

    const back = el('button', 'btn ghost', '← 返回');
    back.style.marginBottom = '8px';
    back.addEventListener('click', () => {
      audio.play('cancel');
      this.askCommand(slot).then(resolve);
    });
    box.appendChild(back);

    const list = el('div');
    list.style.cssText = 'display:flex;flex-direction:column;gap:6px';

    const learned = memberOf(slot.c.defId)?.skills ?? def?.skills ?? [];
    for (const sid of learned) {
      const sk = getSkill(sid);
      if (!sk) continue;
      const can = slot.c.qi >= sk.qi;
      const b = el('button', 'cmd');
      b.style.justifyContent = 'space-between';
      b.disabled = !can;
      const left = el('span');
      left.style.cssText = 'display:flex;align-items:center;gap:8px;min-width:0';
      const ico = el('span', 'ico');
      ico.style.backgroundImage = assets.cssUrl(skillIcon(sk));
      const nm = el('span', undefined, sk.name);
      const elm = el('span', undefined, ELEM_NAME[sk.element]);
      elm.style.cssText = `color:${ELEMENT_COLOR[sk.element]};font-size:11px`;
      left.append(ico, nm, elm);
      const cost = el('span', undefined, `${sk.qi} 氣`);
      cost.style.cssText = 'color:#9aa;font-size:11px;flex:none';
      b.append(left, cost);
      b.title = sk.desc;
      b.addEventListener('click', () => {
        audio.play('confirm');
        resolve({ type: 'skill', id: sid });
      });
      list.appendChild(b);
    }

    if (!list.children.length) {
      const none = el('div', 'sub', '尚未習得技能。');
      list.appendChild(none);
    }

    box.appendChild(list);
  }

  private openItemMenu(slot: Slot, resolve: CommandResolver) {
    const box = this.cmdEl!;
    box.innerHTML = '';

    const back = el('button', 'btn ghost', '← 返回');
    back.style.marginBottom = '8px';
    back.addEventListener('click', () => {
      audio.play('cancel');
      this.askCommand(slot).then(resolve);
    });
    box.appendChild(back);

    const list = el('div');
    list.style.cssText = 'display:flex;flex-direction:column;gap:6px;max-height:34vh;overflow:auto';

    const items = [...state.inventory.entries()]
      .map(([id, qty]) => ({ id, qty, def: getItem(id) }))
      .filter((x) => x.def?.type === 'consumable');

    for (const it of items) {
      const b = el('button', 'cmd');
      b.style.justifyContent = 'space-between';
      b.innerHTML = `<span>${it.def!.name}</span><span style="color:#9aa;font-size:11px">×${it.qty}</span>`;
      b.title = it.def!.desc;
      b.addEventListener('click', () => {
        audio.play('confirm');
        resolve({ type: 'item', id: it.id });
      });
      list.appendChild(b);
    }

    if (!items.length) list.appendChild(el('div', 'sub', '沒有可用的道具。'));
    box.appendChild(list);
  }

  private pickTarget(): Promise<Slot | null> {
    return new Promise((resolve) => {
      const alive = this.enemies.filter((s) => s.c.alive);
      if (!alive.length) return resolve(null);
      if (alive.length === 1) return resolve(alive[0]);

      this.targeting = true;
      this.targetResolver = resolve;
      this.canvas.style.cursor = 'crosshair';
      for (const s of alive) {
        s.plate?.classList.add('targeted');
        if (s.plate) s.plate.style.cursor = 'pointer';
      }

      if (this.cmdEl) {
        this.cmdEl.innerHTML = '<div class="sub" style="text-align:center;padding:18px 0">選擇目標</div>';
      }
    });
  }

  /* ---------------- 敵方 ---------------- */

  private async enemyTurn(slot: Slot) {
    await wait(280);
    const e = getEnemy(slot.c.defId);
    const skills = (e?.skills ?? []).map((id) => getSkill(id)).filter(Boolean) as SkillDef[];

    const aliveAllies = this.allies.filter((s) => s.c.alive);
    if (!aliveAllies.length) return;

    const hpRatio = slot.c.hp / slot.c.maxHp;
    const useSkill = skills.length > 0 && Math.random() < (hpRatio < 0.5 ? 0.55 : 0.35);

    if (useSkill) {
      const sk = pick(skills);
      await this.performSkill(slot, sk);
    } else {
      const target = pick(aliveAllies);
      await this.performAttack(slot, target, null);
    }
  }

  /* ================================================================
     行動執行
     ================================================================ */

  private spriteId(c: Combatant, anim: string) {
    if (c.side === 'ally') return `${c.sprite}_${anim}`;
    return c.sprite;
  }

  private async performAttack(attacker: Slot, target: Slot, skill: SkillDef | null) {
    await this.lunge(attacker, target);
    const dmg = this.computeDamage(attacker.c, target.c, skill ?? null);
    await this.applyDamage(target, dmg.amount, dmg.element, {
      crit: dmg.crit,
      weak: dmg.weak,
      resist: dmg.resist,
    });
    await this.recoil(attacker);
  }

  private async performSkill(caster: Slot, skill: SkillDef) {
    caster.c.qi = Math.max(0, caster.c.qi - skill.qi);
    this.log(`${caster.c.name} 施展「${skill.name}」`);

    caster.anim = caster.c.side === 'ally' ? 'cast' : 'attack';
    caster.animT = 0;
    await wait(360);

    const targets = this.resolveTargets(caster, skill);

    if (skill.heal && skill.heal > 0) {
      for (const t of targets) {
        const amount = Math.round(caster.c.atk * skill.heal);
        await this.applyHeal(t, amount);
      }
    }

    if (skill.power > 0) {
      const hits = skill.hits ?? 1;
      for (const t of targets) {
        for (let h = 0; h < hits; h++) {
          const dmg = this.computeDamage(caster.c, t.c, skill);
          await this.applyDamage(t, dmg.amount, skill.element, {
            crit: dmg.crit,
            weak: dmg.weak,
            resist: dmg.resist,
          });
          if (!t.c.alive) break;
        }
      }
    }

    /* 狀態 */
    if (skill.status) {
      for (const t of targets) {
        if (t.c.alive && Math.random() < (skill.status.chance ?? 1)) {
          this.applyStatus(t.c, skill.status.id, skill.status.turns);
        }
      }
    }

    caster.anim = 'idle';
    caster.animT = 0;
    await wait(200);
  }

  /** 全隊連攜技：消耗 100 連攜值，全體敵人受到大傷並回復少許生命 */
  private async performLink(caster: Slot) {
    if (this.link < this.LINK_MAX) return;
    this.link = 0;
    this.updateLink();

    this.log('全隊連攜・萬劍歸宗！', true);
    audio.play('levelup');
    this.fx.flash('#ffe9a8', 0.35);
    this.fx.shake(12, 0.45);
    this.fx.stop(120);

    caster.anim = 'cast';
    caster.animT = 0;
    this.popText(caster, '連攜！', 'crit');
    await wait(520);

    const linkSkill: SkillDef = {
      id: 'link_attack',
      name: '連攜・萬劍歸宗',
      element: caster.c.element,
      power: 3.2,
      qi: 0,
      target: 'allEnemies',
      fx: 'fx_rune_metal',
      desc: '全隊合力一擊。',
      pierce: 0.35,
    };

    for (const t of this.enemies.filter((s) => s.c.alive)) {
      this.fx.slash(
        t.x,
        t.y - t.h * 0.5,
        rand(-0.5, 0.5) - 0.4,
        ELEMENT_COLOR[caster.c.element] ?? '#ffe9a8',
        this.w * 0.28,
      );
      const dmg = this.computeDamage(caster.c, t.c, linkSkill);
      await this.applyDamage(t, dmg.amount, dmg.element, {
        crit: dmg.crit,
        weak: dmg.weak,
        resist: dmg.resist,
      });
    }

    /* 連攜之餘，全隊回復少許生命 */
    for (const a of this.allies.filter((s) => s.c.alive)) {
      const heal = Math.round(a.c.maxHp * 0.12);
      a.c.hp = Math.min(a.c.maxHp, a.c.hp + heal);
      this.popText(a, `+${heal}`, 'heal');
    }
    this.log('連攜之餘，全隊恢復了些許生命');

    caster.anim = 'idle';
    caster.animT = 0;
    await wait(260);
  }

  private async performItem(user: Slot, itemId: string) {    const def = getItem(itemId);
    if (!def?.effect) return;
    if ((state.inventory.get(itemId) ?? 0) <= 0) return;

    state.inventory.set(itemId, (state.inventory.get(itemId) ?? 0) - 1);
    if ((state.inventory.get(itemId) ?? 0) <= 0) state.inventory.delete(itemId);

    this.log(`${user.c.name} 使用「${def.name}」`);

    const target = this.allies.find((s) => s.c.alive && s.c.hp < s.c.maxHp) ?? user;

    if (def.effect.hp) {
      await this.applyHeal(target, def.effect.hp);
    }
    if (def.effect.qi) {
      target.c.qi = Math.min(target.c.maxQi, target.c.qi + def.effect.qi);
      this.popText(target, `+${def.effect.qi} 氣`, 'heal');
      audio.play('heal');
      await wait(300);
    }
    if (def.effect.revive) {
      const dead = this.allies.find((s) => !s.c.alive);
      if (dead) {
        dead.c.alive = true;
        dead.c.hp = Math.max(1, Math.round(dead.c.maxHp * def.effect.revive));
        dead.v.alpha = 1;
        this.popText(dead, '復甦', 'heal');
        audio.play('heal');
        await wait(420);
      }
    }
    if (def.effect.cure) {
      target.c.statuses = target.c.statuses.filter((s) => !def.effect!.cure!.includes(s.id));
      this.popText(target, '解毒', 'heal');
      await wait(260);
    }
  }

  private resolveTargets(caster: Slot, skill: SkillDef): Slot[] {
    const foes = caster.c.side === 'ally' ? this.enemies : this.allies;
    const friends = caster.c.side === 'ally' ? this.allies : this.enemies;

    switch (skill.target) {
      case 'allEnemies':
        return foes.filter((s) => s.c.alive);
      case 'allAllies':
        return friends.filter((s) => s.c.alive);
      case 'self':
        return [caster];
      case 'deadAlly':
        return friends.filter((s) => !s.c.alive).slice(0, 1);
      case 'ally': {
        const hurt = friends.filter((s) => s.c.alive && s.c.hp < s.c.maxHp);
        return hurt.length ? [hurt.sort((a, b) => a.c.hp / a.c.maxHp - b.c.hp / b.c.maxHp)[0]] : [caster];
      }
      case 'enemy':
      default: {
        const alive = foes.filter((s) => s.c.alive);
        return alive.length ? [pick(alive)] : [];
      }
    }
  }

  /* ================================================================
     數值
     ================================================================ */

  private computeDamage(atk: Combatant, def: Combatant, skill: SkillDef | null) {
    const power = skill?.power ?? 1.0;
    const pierce = skill?.pierce ?? 0;

    let base = atk.atk * power - def.def * 0.6 * (1 - pierce);
    base = Math.max(1, base);

    const el = skill?.element ?? atk.element;
    let mult = 1;
    if (el !== 'none' && def.element !== 'none') {
      if (BEATS[el] === def.element) mult = 1.5;
      else if (BEATS[def.element] === el) mult = 0.6;
    }

    const crit = Math.random() < 0.05;
    if (crit) mult *= 1.6;

    if (def.statuses.some((s) => s.id === 'shield')) mult *= 0.7;
    if (def.statuses.some((s) => s.id === 'weak')) mult *= 1.3;
    if (def.guard) mult *= 0.5;

    const variance = rand(0.92, 1.08);
    const amount = Math.max(1, Math.round(base * mult * variance));

    return {
      amount,
      crit,
      element: el,
      weak: mult > 1.2,
      resist: mult < 0.75,
    };
  }

  private applyStatus(c: Combatant, id: StatusId, turns: number) {
    if (turns <= 0) {
      c.statuses = c.statuses.filter((s) => s.id !== id);
      return;
    }
    const exist = c.statuses.find((s) => s.id === id);
    if (exist) {
      exist.turns = Math.max(exist.turns, turns);
    } else {
      c.statuses.push({ id, turns } as StatusState);
    }
    this.log(`${c.name} 陷入「${STATUS_NAME[id]}」`);
  }

  private async applyDamage(
    target: Slot,
    amount: number,
    element: Element,
    opts: { crit?: boolean; weak?: boolean; resist?: boolean; dot?: boolean; label?: string; silent?: boolean } = {},
  ) {
    /* 弱點命中與隊友挨打都會累積連攜值 */
    if (opts.weak && target.c.side === 'enemy') this.gainLink(8);
    if (target.c.side === 'ally' && !opts.dot) this.gainLink(4);

    target.c.hp = Math.max(0, target.c.hp - amount);
    target.v.flash = 0.28;
    target.v.shake = 0.3;

    const color = ELEMENT_COLOR[element] ?? '#ffe9a8';
    this.fx.burst(target.x, target.y - target.h * 0.5, {
      color,
      count: opts.crit ? 26 : 14,
      speed: opts.crit ? 360 : 240,
      size: 4,
    });

    if (!opts.dot) {
      this.fx.shake(opts.crit ? 12 : 6, 0.22);
      this.fx.stop(opts.crit ? 110 : 70);
      audio.play(opts.crit ? 'crit' : 'hit');
    } else {
      audio.play('hit');
    }

    const text = opts.dot ? `${opts.label ?? ''} ${amount}` : `${amount}`;
    this.popText(target, text, opts.crit ? 'crit' : opts.resist ? 'weak' : 'normal');

    if (!opts.silent) {
      if (opts.weak) this.log(`弱點命中！${target.c.name} 受到 ${amount} 點傷害`);
      else if (opts.resist) this.log(`屬性被抵抗。${target.c.name} 受到 ${amount} 點傷害`);
      else this.log(`${target.c.name} 受到 ${amount} 點傷害`);
    }

    if (target.c.hp <= 0) {
      target.c.alive = false;
      target.v.alpha = 0;
      this.log(`${target.c.name} 倒下了`);
      this.fx.burst(target.x, target.y - target.h * 0.5, {
        color: '#c8a24a',
        count: 30,
        speed: 200,
        gravity: -60,
        life: 1.1,
      });
      await wait(420);
    } else {
      await wait(opts.dot ? 260 : 200);
    }
    this.updatePlates();
  }

  private async applyHeal(target: Slot, amount: number) {
    const before = target.c.hp;
    target.c.hp = Math.min(target.c.maxHp, target.c.hp + amount);
    const gain = target.c.hp - before;
    this.popText(target, `+${gain}`, 'heal');
    this.fx.burst(target.x, target.y - target.h * 0.4, {
      color: '#a8f0b0',
      count: 18,
      speed: 120,
      gravity: -180,
      size: 3,
      life: 0.9,
    });
    audio.play('heal');
    this.log(`${target.c.name} 恢復 ${gain} 點生命`);
    await wait(320);
  }

  private popText(slot: Slot, text: string, kind: 'normal' | 'crit' | 'heal' | 'weak' | 'miss') {
    this.fx.number(slot.x, slot.y - slot.h * 0.72, text, kind);
  }

  /* ================================================================
     演出
     ================================================================ */

  private async lunge(attacker: Slot, target: Slot) {
    const dx = target.x - attacker.x;
    const dy = target.y - attacker.y;
    const len = Math.hypot(dx, dy) || 1;
    const reach = Math.min(len * 0.55, this.w * 0.16);

    const steps = 8;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      attacker.v.ox = (dx / len) * reach * t;
      attacker.v.oy = (dy / len) * reach * t * 0.5;
      await wait(14);
    }

    attacker.anim = attacker.c.side === 'ally' ? 'attack' : 'attack';
    attacker.animT = 0;

    const color = ELEMENT_COLOR[attacker.c.element] ?? '#fff';
    this.fx.slash(target.x, target.y - target.h * 0.5, rand(-0.5, 0.5) - 0.4, color, this.w * 0.2);
    await wait(120);
  }

  private async recoil(attacker: Slot) {
    const steps = 6;
    const fromX = attacker.v.ox;
    const fromY = attacker.v.oy;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      attacker.v.ox = fromX * (1 - t);
      attacker.v.oy = fromY * (1 - t);
      await wait(12);
    }
    attacker.v.ox = 0;
    attacker.v.oy = 0;
    attacker.anim = 'idle';
    attacker.animT = 0;
  }

  /* ================================================================
     勝負
     ================================================================ */

  private checkEnd(): boolean {
    if (!this.running) return true;

    if (this.enemies.every((s) => !s.c.alive)) {
      void this.finish('win');
      return true;
    }
    if (this.allies.every((s) => !s.c.alive)) {
      void this.finish('lose');
      return true;
    }
    return false;
  }

  private async tryFlee(): Promise<boolean> {
    if (getEncounter(this.encounterId)?.flee === false) {
      this.log('無法逃離這場戰鬥！');
      await wait(400);
      return false;
    }
    if (Math.random() < 0.6) {
      this.log('成功逃離戰鬥');
      await wait(400);
      void this.finish('flee');
      return true;
    }
    this.log('逃跑失敗！');
    await wait(400);
    return false;
  }

  private async finish(outcome: 'win' | 'lose' | 'flee') {
    this.running = false;

    /* 把戰鬥結果寫回隊伍 */
    for (const s of this.allies) {
      const m = memberOf(s.c.defId);
      if (!m) continue;
      m.hp = Math.max(0, s.c.hp);
      m.qi = s.c.qi;
      clampMember(m);
    }

    const enc = getEncounter(this.encounterId);
    let exp = 0;
    let gold = 0;
    const drops: { item: string; qty: number }[] = [];

    if (outcome === 'win' && enc) {
      exp = enc.exp ?? 0;
      gold = enc.gold ?? 0;

      for (const id of enc.enemies) {
        const e = getEnemy(id);
        for (const d of e?.drops ?? []) {
          if (Math.random() < d.chance) {
            const found = drops.find((x) => x.item === d.item);
            if (found) found.qty += 1;
            else drops.push({ item: d.item, qty: 1 });
          }
        }
      }

      state.gold += gold;
      for (const d of drops) addItem(d.item, d.qty);
      const ups = gainExp(exp);
      if (ups.length) audio.play('levelup');
    }

    this.result = { outcome, exp, gold, drops };

    await this.showResult(outcome, exp, gold, drops);
    this.destroyUI();
    this.fx.clear();
  }

  private showResult(
    outcome: 'win' | 'lose' | 'flee',
    exp: number,
    gold: number,
    drops: { item: string; qty: number }[],
  ): Promise<void> {
    return new Promise((resolve) => {
      const overlay = el('div', 'overlay');
      const panel = el('div', 'panel');
      panel.style.width = 'min(70%, 520px)';

      const title =
        outcome === 'win' ? '戰鬥勝利' : outcome === 'lose' ? '全軍覆沒' : '脫離戰鬥';
      panel.appendChild(el('h2', undefined, title));

      const body = el('div');
      body.style.cssText = 'margin-top:14px;font-size:14px;line-height:2;color:#f6f1e4';

      if (outcome === 'win') {
        body.innerHTML = `
          <div>獲得經驗　<b style="color:#e8c877">${exp}</b></div>
          <div>獲得金錢　<b style="color:#e8c877">${gold}</b></div>
        `;
        if (drops.length) {
          const d = drops.map((x) => `${getItem(x.item)?.name ?? x.item} ×${x.qty}`).join('、');
          body.innerHTML += `<div>獲得物品　<b style="color:#e8c877">${d}</b></div>`;
        }
        const ups = state.party.filter((m) => m.exp < 20);
        if (ups.length) {
          body.innerHTML += `<div style="color:#9ecbff">等級提升！</div>`;
        }
      } else if (outcome === 'lose') {
        body.innerHTML = '<div>你倒下了。但故事還沒結束。</div>';
      } else {
        body.innerHTML = '<div>你退了幾步，消失在霧裡。</div>';
      }

      panel.appendChild(body);

      const actions = el('div', 'actions');
      const btn = el('button', 'btn primary', '繼續');
      btn.addEventListener('click', () => {
        audio.play('confirm');
        overlay.remove();
        resolve();
      });
      actions.appendChild(btn);
      panel.appendChild(actions);

      overlay.appendChild(panel);
      this.ui.appendChild(overlay);
      btn.focus();
    });
  }

  /* ================================================================
     繪製
     ================================================================ */

  update(dt: number) {
    this.time += dt;
    for (const s of this.slots) {
      if (s.anim !== 'idle') s.animT += dt;
      else s.animT += dt;

      const v = s.v;
      if (v.flash > 0) v.flash = Math.max(0, v.flash - dt);
      if (v.shake > 0) v.shake = Math.max(0, v.shake - dt);

      /* 死亡淡出 */
      if (!s.c.alive && v.alpha > 0) v.alpha = Math.max(0, v.alpha - dt * 2.4);
    }
  }

  render() {
    const g = this.ctx;
    const W = this.w;
    const H = this.h;

    g.clearRect(0, 0, W, H);
    assets.drawCover(g, this.bg, 0, 0, W, H);

    /* 暗角 */
    const vg = g.createRadialGradient(W / 2, H * 0.55, H * 0.2, W / 2, H * 0.55, H * 0.95);
    vg.addColorStop(0, 'rgba(0,0,0,0.05)');
    vg.addColorStop(1, 'rgba(0,0,0,0.55)');
    g.fillStyle = vg;
    g.fillRect(0, 0, W, H);

    const drawOrder = [...this.slots].sort((a, b) => a.y - b.y);

    for (const s of drawOrder) {
      if (s.v.alpha <= 0.01) continue;
      const x = s.x + s.v.ox + (s.v.shake > 0 ? rand(-4, 4) : 0);
      const y = s.y + s.v.oy;

      /* 影子 */
      g.save();
      g.globalAlpha = 0.32 * s.v.alpha;
      g.fillStyle = '#000';
      g.beginPath();
      g.ellipse(s.x, s.y, s.h * 0.26, s.h * 0.07, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();

      g.save();
      g.globalAlpha = s.v.alpha;

      const anim = s.c.alive ? s.anim : 'hurt';
      const id = this.spriteId(s.c, anim);
      assets.drawFrame(g, id, anim, s.animT, x, y, s.h);

      /* 受擊白閃 */
      if (s.v.flash > 0) {
        g.globalCompositeOperation = 'lighter';
        g.globalAlpha = s.v.flash * 2.2;
        assets.drawFrame(g, id, anim, s.animT, x, y, s.h);
        g.globalCompositeOperation = 'source-over';
      }

      g.restore();

      /* 狀態圖示 */
      if (s.c.alive && s.c.statuses.length) {
        g.save();
        let sx = s.x - s.c.statuses.length * 9;
        for (const st of s.c.statuses) {
          const img = assets.get(STATUS_ICON[st.id]);
          if (img) g.drawImage(img as CanvasImageSource, sx, s.y - s.h - 18, 16, 16);
          sx += 18;
        }
        g.restore();
      }
    }

    /* 選目標時的高亮 */
    if (this.targeting) {
      g.save();
      g.strokeStyle = 'rgba(232,200,119,0.5)';
      g.lineWidth = 1;
      g.setLineDash([6, 6]);
      for (const s of this.enemies) {
        if (!s.c.alive) continue;
        g.beginPath();
        g.ellipse(s.x, s.y, s.h * 0.3, s.h * 0.08, 0, 0, Math.PI * 2);
        g.stroke();
      }
      g.restore();
    }
  }
}
