/* ================================================================
   主選單：狀態 / 道具 / 存檔 / 系統
   ================================================================ */

import { assets } from '../assets/loader';
import { audio } from '../core/audio';
import { skillIcon } from '../core/skillIcon';
import type { ItemDef, LoreEntry, SkillDef } from '../core/types';
import { el } from '../core/util';
import { db, getChar, getItem, getMap } from '../data/db';
import {
  addItem,
  clampMember,
  equipItem,
  expToNext,
  hasFlag,
  inventoryList,
  itemCount,
  maxHp,
  maxQi,
  removeItem,
  spendGold,
  state,
  statsOf,
  unequipItem,
  type EquipSlot,
  type Member,
} from '../game/state';
import { deleteSlot, listSlots, loadFromSlot, saveToSlot } from '../save';

export interface MenuHandlers {
  onLoad: () => void;
  onTitle: () => void;
}

type Tab = 'status' | 'items' | 'alchemy' | 'lore' | 'save' | 'system';

export class Menu {
  private layer: HTMLElement;
  private handlers: MenuHandlers;
  private overlay: HTMLDivElement | null = null;
  private tab: Tab = 'status';
  private body: HTMLDivElement | null = null;
  private tabBar: HTMLDivElement | null = null;
  private alchemyMsg = '';

  /** 以 DOM 是否存在為準，避免狀態不同步 */
  get open() {
    return this.overlay != null;
  }

  constructor(layer: HTMLElement, handlers: MenuHandlers) {
    this.layer = layer;
    this.handlers = handlers;
  }

  show() {
    if (this.open) return;
    audio.play('open');

    const overlay = el('div', 'overlay');
    const panel = el('div', 'panel');

    const h = el('h2', undefined, '選單');
    const sub = el('div', 'sub', `${state.chapter}　·　${state.mapId}`);
    this.tabBar = el('div', 'actions');
    this.tabBar.style.justifyContent = 'flex-start';
    this.tabBar.style.marginBottom = '16px';

    this.body = el('div');

    panel.append(h, sub, this.tabBar, this.body);
    overlay.appendChild(panel);
    this.layer.appendChild(overlay);
    this.overlay = overlay;

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) this.hide();
    });

    this.renderTabs();
    this.render();
  }

  hide() {
    if (!this.open) return;
    this.overlay?.remove();
    this.overlay = null;
    this.body = null;
    this.tabBar = null;
  }

  private renderTabs() {
    if (!this.tabBar) return;
    this.tabBar.innerHTML = '';
    const tabs: [Tab, string][] = [
      ['status', '狀態'],
      ['items', '道具'],
      ['alchemy', '煉丹'],
      ['lore', '見聞錄'],
      ['save', '存檔'],
      ['system', '系統'],
    ];
    for (const [id, label] of tabs) {
      const b = el('button', `btn ${this.tab === id ? 'primary' : 'ghost'}`, label);
      b.addEventListener('click', () => {
        this.tab = id;
        audio.play('click');
        this.renderTabs();
        this.render();
      });
      this.tabBar.appendChild(b);
    }
  }

  private render() {
    if (!this.body) return;
    this.body.innerHTML = '';
    switch (this.tab) {
      case 'status':
        this.renderStatus();
        break;
      case 'items':
        this.renderItems();
        break;
      case 'alchemy':
        this.renderAlchemy();
        break;
      case 'lore':
        this.renderLore();
        break;
      case 'save':
        this.renderSave();
        break;
      case 'system':
        this.renderSystem();
        break;
    }
  }

  /** 延遲載入的圖到位後，重畫一次目前頁籤 */
  private refreshAfterLoad(ids: (string | undefined)[]) {
    const pending = ids.filter((id): id is string => !!id && !assets.isSettled(id));
    if (!pending.length) return;
    void assets.ensureMany(pending).then(() => {
      if (this.open) this.render();
    });
  }

  /* ---------------- 狀態 ---------------- */

  private renderStatus() {
    const body = this.body!;
    for (const m of state.party) {
      const def = getChar(m.id);
      if (!def) continue;
      const s = statsOf(m);

      const row = el('div', 'save-slot');
      row.style.cursor = 'default';
      row.style.gridTemplateColumns = '72px 1fr';

      const face = el('div', 'save-thumb');
      face.style.width = '72px';
      face.style.height = '96px';
      face.style.backgroundImage = assets.cssUrl(def.portrait);
      face.style.backgroundSize = 'contain';

      const meta = el('div', 'save-meta');
      meta.innerHTML = `
        <div class="t">${def.name}　<span style="color:#9aa">${def.title}</span></div>
        <div>Lv.${m.level}　生命 ${m.hp}/${maxHp(m)}　真氣 ${m.qi}/${maxQi(m)}</div>
        <div>攻擊 ${s.atk}　防禦 ${s.def}　速度 ${s.spd}　五行 ${elemName(def.element)}</div>
        <div class="d">距離下一級 ${expToNext(m.level) - m.exp} 經驗</div>
      `;
      meta.appendChild(this.skillRow(m));
      meta.appendChild(this.equipRow(m));

      row.append(face, meta);
      body.appendChild(row);
    }

    const pending = state.party.map((m) => getChar(m.id)?.portrait);
    for (const m of state.party) {
      for (const sid of m.skills) {
        const sk = db.skills[sid];
        if (sk) pending.push(skillIcon(sk));
      }
    }
    this.refreshAfterLoad(pending);
  }

  /** 狀態頁技能列：小圖示 + 技能名 */
  private skillRow(m: Member) {
    const wrap = el('div');
    wrap.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin-top:4px';
    const learned = m.skills
      .map((sid) => db.skills[sid])
      .filter((sk): sk is SkillDef => !!sk);
    if (!learned.length) {
      wrap.appendChild(el('span', 'd', '尚未習得技能'));
      return wrap;
    }
    for (const sk of learned) {
      const chip = el('span');
      chip.title = sk.desc;
      chip.style.cssText =
        'display:inline-flex;align-items:center;gap:4px;padding:1px 7px;border:1px solid rgb(200 162 74 / 25%);border-radius:999px;font-size:11px;color:#d8d2c0;background:rgb(47 93 80 / 22%)';
      const ico = el('span');
      ico.style.cssText = `width:16px;height:16px;flex:none;background:${assets.cssUrl(skillIcon(sk))} center/contain no-repeat`;
      chip.append(ico, document.createTextNode(sk.name));
      wrap.appendChild(chip);
    }
    return wrap;
  }

  /** 狀態頁的裝備列：三個欄位，點擊更換 */
  private equipRow(m: Member) {
    const wrap = el('div', 'equip-row');
    const slots: [EquipSlot, string][] = [
      ['weapon', '武器'],
      ['armor', '防具'],
      ['accessory', '飾品'],
    ];
    for (const [slot, label] of slots) {
      const id = m.equip[slot];
      const it = id ? getItem(id) : undefined;
      const b = el('button', 'equip-slot');
      b.append(el('span', 'slot', label), el('span', 'val', it?.name ?? '—'));
      b.title = it ? `${it.name}：${it.desc}` : '尚未裝備';
      b.addEventListener('click', () => {
        audio.play('click');
        this.openEquipPicker(m, slot);
      });
      wrap.appendChild(b);
    }
    return wrap;
  }

  /** 換裝清單：目前裝備可卸下，背包中同類型道具可換上 */
  private openEquipPicker(m: Member, slot: EquipSlot) {
    const body = this.body;
    if (!body) return;
    body.innerHTML = '';

    const head = el('div', 'equip-head');
    const back = el('button', 'btn ghost', '← 返回');
    back.addEventListener('click', () => {
      audio.play('cancel');
      this.render();
    });
    const title = el('div', 'sub', `${getChar(m.id)?.name ?? m.id}　·　${slotName(slot)}`);
    title.style.margin = '0';
    head.append(back, title);
    body.appendChild(head);

    const list = el('div', 'shop-list');
    const ids: string[] = [];
    const cur = m.equip[slot];
    if (cur) {
      const it = getItem(cur);
      if (it) {
        ids.push(cur);
        list.appendChild(
          this.equipCandidate(it, '卸下', () => {
            if (unequipItem(m, slot)) {
              audio.play('confirm');
              this.render();
            }
          }),
        );
      }
    }

    const candidates = inventoryList().filter((x) => x.def?.type === slot);
    for (const c of candidates) {
      ids.push(c.id);
      list.appendChild(
        this.equipCandidate(c.def!, '裝備', () => {
          if (equipItem(m, slot, c.id)) {
            audio.play('confirm');
            this.render();
          } else {
            audio.play('cancel');
          }
        }),
      );
    }

    if (!cur && !candidates.length) {
      list.appendChild(el('div', 'sub', `背包裡沒有可替換的${slotName(slot)}。`));
    }
    body.appendChild(list);

    /* 圖示若還在載入，載完後重畫這個清單 */
    const pending = ids.map((id) => getItem(id)?.icon).filter((id): id is string => !!id && !assets.isSettled(id));
    if (pending.length) {
      void assets.ensureMany(pending).then(() => {
        if (this.open) this.openEquipPicker(m, slot);
      });
    }
  }

  private equipCandidate(def: ItemDef, action: string, onAction: () => void) {
    const row = el('div', 'shop-row');
    row.style.gridTemplateColumns = '48px minmax(0,1fr) auto';

    const ico = el('div', 'shop-ico');
    ico.style.backgroundImage = assets.cssUrl(def.icon);

    const info = el('div', 'shop-info');
    info.append(el('div', 'nm', def.name), el('div', 'ds', `${def.desc}${modText(def)}`));

    const btn = el('button', 'btn primary', action);
    btn.addEventListener('click', onAction);

    row.append(ico, info, btn);
    return row;
  }

  /* ---------------- 道具 ---------------- */

  private renderItems() {
    const body = this.body!;
    const list = inventoryList();

    if (!list.length) {
      body.innerHTML = '<div class="sub">背包是空的。</div>';
      return;
    }

    const grid = el('div', 'grid');
    for (const it of list) {
      const cell = el('div', 'cell');
      cell.tabIndex = 0;
      const ico = el('div', 'ico');
      ico.style.backgroundImage = assets.cssUrl(it.def!.icon);
      const lbl = el('div', 'lbl', it.def!.name);
      const qty = el('div', 'qty', `×${it.qty}`);
      cell.append(ico, lbl, qty);
      cell.title = it.def!.desc;

      cell.addEventListener('click', () => {
        if (it.def!.type !== 'consumable') {
          audio.play('cancel');
          return;
        }
        const used = this.useConsumable(it.id);
        if (used) {
          audio.play('heal');
          this.render();
        } else {
          audio.play('cancel');
        }
      });

      grid.appendChild(cell);
    }
    body.appendChild(grid);

    const hint = el('div', 'sub', '點擊消耗品即可使用（戰鬥外只對單一角色生效）');
    hint.style.marginTop = '14px';
    body.appendChild(hint);

    this.refreshAfterLoad(list.map((it) => it.def?.icon));
  }

  private useConsumable(id: string): boolean {
    const def = getItem(id);
    if (!def?.effect) return false;

    const target = state.party.find((m) => m.hp < maxHp(m)) ?? state.party[0];
    if (!target) return false;

    if (def.effect.hp) {
      target.hp = Math.min(maxHp(target), target.hp + def.effect.hp);
    }
    if (def.effect.qi) {
      target.qi = Math.min(maxQi(target), target.qi + def.effect.qi);
    }
    if (def.effect.revive && target.hp <= 0) {
      target.hp = Math.max(1, Math.floor(maxHp(target) * def.effect.revive));
    }
    clampMember(target);
    removeItem(id, 1);
    return true;
  }

  /* ---------------- 煉丹 ---------------- */

  private renderAlchemy() {
    const body = this.body!;
    const recipes = Object.values(db.recipes);
    const list = el('div', 'alchemy-list');

    for (const r of recipes) {
      const result = getItem(r.result);
      const row = el('div', 'shop-row');

      const ico = el('div', 'shop-ico');
      ico.style.backgroundImage = assets.cssUrl(result?.icon ?? '');

      const info = el('div', 'shop-info');
      const nm = el('div', 'nm', `${r.name} ×${r.qty}`);
      const mats = el('div', 'ds');
      mats.innerHTML = r.mats
        .map((m) => {
          const d = getItem(m.item);
          const have = itemCount(m.item);
          const ok = have >= m.qty;
          return `<span class="${ok ? 'ok' : 'lack'}">${d?.name ?? m.item} ${have}/${m.qty}</span>`;
        })
        .join('<span class="sep">、</span>');
      if (r.gold) mats.innerHTML += `<span class="sep">　·　</span><span class="${state.gold >= r.gold ? 'ok' : 'lack'}">${r.gold} 文</span>`;
      info.append(nm, mats);

      const can = r.mats.every((m) => itemCount(m.item) >= m.qty) && state.gold >= (r.gold ?? 0);
      const btn = el('button', 'btn primary', '煉製');
      btn.disabled = !can;
      btn.addEventListener('click', () => {
        if (!r.mats.every((m) => itemCount(m.item) >= m.qty)) {
          audio.play('cancel');
          return;
        }
        if (r.gold && !spendGold(r.gold)) {
          audio.play('cancel');
          return;
        }
        for (const m of r.mats) removeItem(m.item, m.qty);
        addItem(r.result, r.qty);
        this.alchemyMsg = `煉成「${result?.name ?? r.result}」×${r.qty}`;
        audio.play('levelup');
        this.render();
      });

      row.append(ico, info, btn);
      list.appendChild(row);
    }

    body.appendChild(list);

    const hint = el('div', 'sub', this.alchemyMsg || '材料齊了就能煉丹。');
    hint.style.marginTop = '14px';
    if (this.alchemyMsg) hint.style.color = 'var(--gold-lt)';
    body.appendChild(hint);

    this.refreshAfterLoad([
      ...recipes.map((r) => getItem(r.result)?.icon),
      ...recipes.flatMap((r) => r.mats.map((m) => getItem(m.item)?.icon)),
    ]);
  }

  /* ---------------- 見聞錄／羈絆 ---------------- */

  private renderLore() {
    const body = this.body!;
    const wrap = el('div');
    wrap.style.cssText = 'display:flex;flex-direction:column;gap:14px';
    const assetsToLoad: string[] = ['ui_heart_full', 'ui_heart_empty'];

    const heading = (text: string) => {
      const h = el('div', 'sub', text);
      h.style.cssText = 'margin:0 0 6px;color:var(--gold-lt);letter-spacing:0.18em';
      return h;
    };

    /* 羈絆 */
    const bondBox = el('div');
    bondBox.appendChild(heading('羈絆'));
    const bondList = el('div');
    bondList.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:8px';
    for (const b of db.lore.bonds) {
      const score = b.flags.filter((f) => hasFlag(f)).length;
      const row = el('div');
      row.style.cssText =
        'display:flex;align-items:center;gap:8px;padding:8px 12px;border:1px solid rgb(200 162 74 / 20%);border-radius:10px;background:rgb(30 38 28 / 70%)';
      const nm = el('span', undefined, b.name);
      nm.style.cssText = 'font-size:13px;color:var(--gold-lt);min-width:52px';
      const hearts = el('span');
      hearts.style.cssText = 'display:inline-flex;gap:3px';
      for (let i = 0; i < b.max; i++) {
        const h = el('span');
        const filled = i < score;
        h.style.cssText = `width:16px;height:16px;display:inline-block;background:${assets.cssUrl(filled ? 'ui_heart_full' : 'ui_heart_empty')} center/contain no-repeat;opacity:${filled ? 1 : 0.55}`;
        hearts.appendChild(h);
      }
      const desc = el('span', 'd', b.desc);
      desc.style.cssText = 'font-size:11.5px;line-height:1.5;color:#a9a695';
      row.append(nm, hearts, desc);
      bondList.appendChild(row);
    }
    bondBox.appendChild(bondList);
    wrap.appendChild(bondBox);

    const isOpen = (e: LoreEntry) => {
      const allOk = !e.unlockAll || e.unlockAll.every((f) => hasFlag(f));
      const anyOk = !e.unlockAny || e.unlockAny.some((f) => hasFlag(f));
      return allOk && anyOk;
    };

    const renderEntries = (category: string) => {
      const box = el('div');
      box.appendChild(heading(category));
      const list = el('div');
      list.style.cssText = 'display:flex;flex-direction:column;gap:8px';
      for (const e of db.lore.entries.filter((x) => x.category === category)) {
        const open = isOpen(e);
        const card = el('div');
        card.style.cssText =
          'display:grid;grid-template-columns:58px minmax(0,1fr);gap:12px;padding:10px 12px;border:1px solid rgb(200 162 74 / 20%);border-radius:10px;background:rgb(30 38 28 / 70%)';
        const thumb = el('div');
        thumb.style.cssText =
          'width:58px;height:72px;border:1px solid rgb(200 162 74 / 18%);border-radius:8px;background-color:rgb(16 21 15 / 70%);background-position:center;background-repeat:no-repeat;background-size:contain;display:flex;align-items:center;justify-content:center;color:#6f7a68;font-size:22px';
        if (open && e.image) {
          thumb.style.backgroundImage = assets.cssUrl(e.image);
          assetsToLoad.push(e.image);
        } else {
          thumb.textContent = '？';
        }
        const info = el('div');
        const title = el('div', undefined, open ? e.title : '？？？');
        title.style.cssText = 'font-size:13.5px;color:var(--gold-lt);letter-spacing:0.08em;margin-bottom:4px';
        const text = el('div', undefined, open ? e.text : '尚未知曉。繼續前行，或許會在某處找到答案。');
        text.style.cssText = 'font-size:12.5px;line-height:1.75;color:#d8d2c0';
        if (!open) text.style.color = '#7f8778';
        info.append(title, text);
        card.append(thumb, info);
        list.appendChild(card);
      }
      box.appendChild(list);
      wrap.appendChild(box);
    };

    renderEntries('人物');
    renderEntries('見聞');
    body.appendChild(wrap);
    this.refreshAfterLoad(assetsToLoad);
  }

  /* ---------------- 存檔 ---------------- */

  private renderSave() {
    const body = this.body!;
    const wrap = el('div', 'save-list');

    for (const { slot, data } of listSlots()) {
      const row = el('div', 'save-slot');
      row.tabIndex = 0;

      const thumb = el('div', 'save-thumb');
      if (data) {
        if (data.thumb) {
          thumb.style.backgroundImage = `url("${data.thumb}")`;
        } else {
          const map = getMap(data.mapId);
          if (map) thumb.style.backgroundImage = assets.cssUrl(map.bg);
        }
      }

      const meta = el('div', 'save-meta');
      if (data) {
        const d = new Date(data.savedAt);
        meta.innerHTML = `
          <div class="t">存檔 ${slot}　${data.chapter}</div>
          <div class="d">${d.toLocaleString('zh-TW')}　·　隊伍 Lv.${data.party[0]?.level ?? 1}　·　${fmtPlay(data.playtime)}</div>
        `;
      } else {
        meta.innerHTML = `<div class="t">存檔 ${slot}</div><div class="d">空</div>`;
      }

      const ops = el('div');
      ops.style.display = 'flex';
      ops.style.gap = '6px';

      const saveBtn = el('button', 'btn', '儲存');
      saveBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (saveToSlot(slot)) {
          audio.play('confirm');
          this.render();
        }
      });
      ops.appendChild(saveBtn);

      if (data) {
        const loadBtn = el('button', 'btn primary', '讀取');
        loadBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (loadFromSlot(slot)) {
            audio.play('confirm');
            this.hide();
            this.handlers.onLoad();
          }
        });
        ops.appendChild(loadBtn);

        const delBtn = el('button', 'btn ghost', '刪除');
        delBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          deleteSlot(slot);
          audio.play('cancel');
          this.render();
        });
        ops.appendChild(delBtn);
      }

      row.append(thumb, meta, ops);
      wrap.appendChild(row);
    }

    body.appendChild(wrap);

    this.refreshAfterLoad(
      listSlots().map(({ data }) => (data ? getMap(data.mapId)?.bg : undefined)),
    );
  }

  /* ---------------- 系統 ---------------- */

  private renderSystem() {
    const body = this.body!;
    const wrap = el('div');
    wrap.style.display = 'flex';
    wrap.style.flexDirection = 'column';
    wrap.style.gap = '10px';

    const mk = (label: string, fn: () => void) => {
      const b = el('button', 'btn', label);
      b.style.textAlign = 'left';
      b.addEventListener('click', () => {
        audio.play('click');
        fn();
      });
      return b;
    };

    wrap.append(
      mk(`音效：${audio.muted ? '關閉' : '開啟'}（點擊切換）`, () => {
        audio.toggle();
        this.render();
      }),
      mk('回標題畫面', () => {
        this.hide();
        this.handlers.onTitle();
      }),
      mk('關閉選單', () => this.hide()),
    );

    body.appendChild(wrap);

    const info = el('div', 'sub');
    info.style.marginTop = '18px';
    const coin = el('span');
    coin.style.cssText = `display:inline-block;width:14px;height:14px;margin:0 4px -2px 0;background:${assets.cssUrl('ui_coin')} center/contain no-repeat`;
    info.append(document.createTextNode(`遊戲時間 ${fmtPlay(state.playtime)}　·　金錢 `), coin, document.createTextNode(`${state.gold}`));
    body.appendChild(info);
    this.refreshAfterLoad(['ui_coin']);
  }
}

function fmtPlay(sec: number) {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return `${h} 時 ${m} 分`;
}

function elemName(e: string) {
  return (
    { metal: '金', wood: '木', water: '水', fire: '火', earth: '土', none: '無' } as Record<string, string>
  )[e] ?? e;
}

function slotName(s: EquipSlot) {
  return s === 'weapon' ? '武器' : s === 'armor' ? '防具' : '飾品';
}

function modText(it: ItemDef) {
  const parts: string[] = [];
  if (it.mod?.atk) parts.push(`攻擊 ${it.mod.atk > 0 ? '+' : ''}${it.mod.atk}`);
  if (it.mod?.def) parts.push(`防禦 ${it.mod.def > 0 ? '+' : ''}${it.mod.def}`);
  if (it.mod?.spd) parts.push(`速度 ${it.mod.spd > 0 ? '+' : ''}${it.mod.spd}`);
  return parts.length ? `　（${parts.join('、')}）` : '';
}

export { elemName };
