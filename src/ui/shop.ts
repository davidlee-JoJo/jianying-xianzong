/* ================================================================
   商店：買入 / 賣出
   - 由劇情指令 { "t": "shop", "id": "..." } 開啟
   - 關閉後才讓劇情繼續（scene 在劇情期間已封鎖）
   ================================================================ */

import { assets } from '../assets/loader';
import { audio } from '../core/audio';
import type { ItemDef, ShopDef } from '../core/types';
import { el } from '../core/util';
import { getItem, getShop } from '../data/db';
import { addGold, addItem, itemCount, removeItem, spendGold, state } from '../game/state';

export class Shop {
  private layer: HTMLElement;
  private root: HTMLDivElement | null = null;
  private shop: ShopDef | null = null;
  private tab: 'buy' | 'sell' = 'buy';
  private body: HTMLDivElement | null = null;
  private goldEl: HTMLElement | null = null;
  private tip: HTMLDivElement | null = null;
  private resolve: (() => void) | null = null;
  private keyHandler: ((e: KeyboardEvent) => void) | null = null;

  constructor(layer: HTMLElement) {
    this.layer = layer;
  }

  get open() {
    return this.root != null;
  }

  async show(id: string): Promise<void> {
    if (this.root) return;
    const def = getShop(id);
    if (!def) {
      console.warn('找不到商店', id);
      return;
    }
    this.shop = def;
    this.tab = 'buy';

    /* 先確保商品圖示到位，避免整排佔位圖 */
    const icons = def.items.map((i) => getItem(i)?.icon).filter((x): x is string => !!x);
    await assets.ensureMany(icons);

    return new Promise<void>((resolve) => {
      this.resolve = resolve;

      const overlay = el('div', 'overlay');
      const panel = el('div', 'panel shop-panel');

      const h = el('h2', undefined, def.name);
      const sub = el('div', 'sub', def.greeting ?? '');
      const top = el('div', 'shop-top');
      const tabs = el('div', 'shop-tabs');
      this.goldEl = el('div', 'shop-gold');

      top.append(tabs, this.goldEl);
      this.body = el('div', 'shop-body');
      panel.append(h, sub, top, this.body);

      const actions = el('div', 'actions');
      const close = el('button', 'btn primary', '離開');
      close.addEventListener('click', () => {
        audio.play('cancel');
        this.hide();
      });
      actions.appendChild(close);
      panel.appendChild(actions);

      overlay.appendChild(panel);
      const tip = el('div', 'shop-tooltip');
      tip.style.display = 'none';
      overlay.appendChild(tip);
      this.tip = tip;
      this.layer.appendChild(overlay);
      this.root = overlay;

      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) this.hide();
      });

      this.keyHandler = (e: KeyboardEvent) => {
        if (e.code === 'Escape') {
          e.preventDefault();
          this.hide();
        }
      };
      window.addEventListener('keydown', this.keyHandler);

      this.renderTabs();
      this.render();
      audio.play('open');
    });
  }

  private renderTabs() {
    if (!this.root) return;
    const box = this.root.querySelector<HTMLDivElement>('.shop-tabs');
    if (!box) return;
    box.innerHTML = '';
    for (const [id, label] of [
      ['buy', '買入'],
      ['sell', '賣出'],
    ] as const) {
      const b = el('button', `btn ${this.tab === id ? 'primary' : 'ghost'}`, label);
      b.addEventListener('click', () => {
        this.tab = id;
        audio.play('click');
        this.renderTabs();
        this.render();
      });
      box.appendChild(b);
    }
  }

  private render() {
    if (!this.body || !this.shop) return;
    this.hideTip();
    if (this.goldEl) {
      this.goldEl.innerHTML = `金錢 <b>${state.gold}</b> 文`;
    }
    this.body.innerHTML = '';
    if (this.tab === 'buy') this.renderBuy();
    else this.renderSell();
  }

  private renderBuy() {
    const body = this.body!;
    const shop = this.shop!;
    const list = el('div', 'shop-list');

    for (const id of shop.items) {
      const def = getItem(id);
      if (!def) continue;
      list.appendChild(
        this.row(def, {
          price: def.price,
          owned: itemCount(id),
          action: '買入',
          disabled: state.gold < def.price,
          onAction: () => {
            if (!spendGold(def.price)) {
              audio.play('cancel');
              return;
            }
            addItem(id, 1);
            audio.play('confirm');
            this.render();
          },
        }),
      );
    }

    if (!list.children.length) list.appendChild(el('div', 'sub', '店裡暫時沒有貨。'));
    body.appendChild(list);
  }

  private renderSell() {
    const body = this.body!;
    const shop = this.shop!;
    const rate = shop.sellRate ?? 0.5;
    const list = el('div', 'shop-list');

    const sellable = [...state.inventory.entries()]
      .map(([id, qty]) => ({ id, qty, def: getItem(id) }))
      .filter((x): x is { id: string; qty: number; def: ItemDef } => !!x.def && x.def.type !== 'quest')
      .sort((a, b) => a.def.price - b.def.price);

    for (const it of sellable) {
      const price = Math.max(1, Math.floor(it.def.price * rate));
      list.appendChild(
        this.row(it.def, {
          price,
          owned: it.qty,
          action: '賣出',
          disabled: false,
          onAction: () => {
            if (!removeItem(it.id, 1)) {
              audio.play('cancel');
              return;
            }
            addGold(price);
            audio.play('confirm');
            this.render();
          },
        }),
      );
    }

    if (!list.children.length) list.appendChild(el('div', 'sub', '沒有可以賣的東西。'));
    body.appendChild(list);
  }

  private row(
    def: ItemDef,
    o: { price: number; owned: number; action: string; disabled: boolean; onAction: () => void },
  ) {
    const row = el('div', 'shop-row');

    const ico = el('div', 'shop-ico');
    ico.style.backgroundImage = assets.cssUrl(def.icon);

    const info = el('div', 'shop-info');
    const nm = el('div', 'nm');
    nm.innerHTML = `${def.name}　<span class="own">持有 ${o.owned}</span>`;
    const ds = el('div', 'ds', def.desc);
    info.append(nm, ds);

    const price = el('div', 'shop-price');
    price.innerHTML = `<b>${o.price}</b> 文`;

    const btn = el('button', 'btn primary', o.action);
    btn.disabled = o.disabled;
    btn.addEventListener('click', () => o.onAction());

    /* 滑鼠移過或鍵盤聚焦時顯示完整效果與屬性 */
    row.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'touch') this.showTip(def, e.clientX, e.clientY);
    });
    row.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'touch' && this.tip?.style.display !== 'none') {
        this.positionTip(e.clientX, e.clientY);
      }
    });
    row.addEventListener('pointerleave', () => this.hideTip());
    row.addEventListener('focusin', () => {
      const r = row.getBoundingClientRect();
      this.showTip(def, r.left + 24, r.bottom - 4);
    });
    row.addEventListener('focusout', () => this.hideTip());

    row.append(ico, info, price, btn);
    return row;
  }

  private showTip(def: ItemDef, x: number, y: number) {
    const tip = this.tip;
    if (!tip) return;
    tip.innerHTML = '';

    const head = el('div', 'shop-tip-head');
    head.append(el('div', 'shop-tip-name', def.name), el('div', 'shop-tip-type', itemTypeName(def.type)));

    const desc = el('div', 'shop-tip-desc', def.desc);
    tip.append(head, desc);

    const lines: { label: string; value: string; good?: boolean }[] = [];
    if (def.mod) {
      if (def.mod.atk) lines.push({ label: '攻擊', value: signed(def.mod.atk), good: def.mod.atk > 0 });
      if (def.mod.def) lines.push({ label: '防禦', value: signed(def.mod.def), good: def.mod.def > 0 });
      if (def.mod.spd) lines.push({ label: '速度', value: signed(def.mod.spd), good: def.mod.spd > 0 });
    }
    if (def.effect) {
      if (def.effect.hp) lines.push({ label: '恢復生命', value: `+${def.effect.hp}` });
      if (def.effect.qi) lines.push({ label: '恢復真氣', value: `+${def.effect.qi}` });
      if (def.effect.revive) {
        lines.push({ label: '倒下復甦', value: `${Math.round(def.effect.revive * 100)}% 生命` });
      }
      if (def.effect.cure?.length) {
        lines.push({ label: '解除異常', value: def.effect.cure.map(statusName).join('、') });
      }
    }
    if (lines.length) {
      const stats = el('div', 'shop-tip-stats');
      for (const line of lines) {
        const item = el('div', 'shop-tip-stat');
        const val = el('b', line.good === false ? 'bad' : undefined, line.value);
        item.append(el('span', undefined, line.label), val);
        stats.appendChild(item);
      }
      tip.appendChild(stats);
    }

    tip.style.display = 'block';
    this.positionTip(x, y);
  }

  private positionTip(x: number, y: number) {
    const tip = this.tip;
    if (!tip || tip.style.display === 'none') return;
    const w = tip.offsetWidth;
    const h = tip.offsetHeight;
    const pad = 12;
    let left = x + 18;
    let top = y + 18;
    if (left + w > window.innerWidth - pad) left = x - w - 18;
    if (top + h > window.innerHeight - pad) top = y - h - 18;
    left = Math.max(pad, Math.min(left, window.innerWidth - w - pad));
    top = Math.max(pad, Math.min(top, window.innerHeight - h - pad));
    tip.style.left = `${left}px`;
    tip.style.top = `${top}px`;
  }

  private hideTip() {
    if (this.tip) this.tip.style.display = 'none';
  }

  hide() {
    if (!this.root) return;
    if (this.keyHandler) window.removeEventListener('keydown', this.keyHandler);
    this.keyHandler = null;
    this.root.remove();
    this.root = null;
    this.shop = null;
    this.body = null;
    this.goldEl = null;
    this.tip = null;
    const r = this.resolve;
    this.resolve = null;
    r?.();
  }
}

const TYPE_NAMES: Record<ItemDef['type'], string> = {
  consumable: '消耗品',
  weapon: '武器',
  armor: '防具',
  accessory: '飾品',
  material: '材料',
  quest: '任務道具',
};

const STATUS_NAMES: Record<string, string> = {
  poison: '中毒',
  paralyze: '麻痺',
  burn: '燃燒',
  freeze: '冰凍',
  seal: '封印',
  shield: '護盾',
  haste: '加速',
  weak: '虛弱',
};

function itemTypeName(type: ItemDef['type']) {
  return TYPE_NAMES[type] ?? type;
}

function statusName(id: string) {
  return STATUS_NAMES[id] ?? id;
}

function signed(n: number) {
  return `${n > 0 ? '+' : ''}${n}`;
}
