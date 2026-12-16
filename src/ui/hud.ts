/* ================================================================
   HUD：章節、按鈕、隊伍狀態
   ================================================================ */

import { assets } from '../assets/loader';
import { audio } from '../core/audio';
import { el } from '../core/util';
import { getChar } from '../data/db';
import { maxHp, maxQi, state } from '../game/state';

export interface HudHandlers {
  onMenu: () => void;
  onSave: () => void;
}

export class HUD {
  private layer: HTMLElement;
  private root: HTMLDivElement;
  private chapterEl: HTMLSpanElement;
  private partyEl: HTMLDivElement;
  private rows = new Map<string, { hp: HTMLElement; qi: HTMLElement }>();
  private handlers: HudHandlers;

  constructor(layer: HTMLElement, handlers: HudHandlers) {
    this.layer = layer;
    this.handlers = handlers;

    this.root = el('div', 'hud');
    this.root.style.display = 'none';

    const top = el('div', 'hud-top');
    const chip = el('div', 'chapter-chip');
    chip.innerHTML = '<span class="dot"></span>';
    this.chapterEl = el('span');
    this.chapterEl.textContent = state.chapter;
    chip.appendChild(this.chapterEl);

    const btns = el('div', 'hud-buttons');

    const mk = (label: string, title: string, fn: () => void) => {
      const b = el('button', 'icon-btn', label);
      b.title = title;
      b.setAttribute('aria-label', title);
      b.addEventListener('click', () => {
        audio.play('click');
        fn();
      });
      return b;
    };

    btns.append(
      mk('☰', '選單', () => this.handlers.onMenu()),
      mk('⌸', '存檔', () => this.handlers.onSave()),
      mk('♪', '音效開關', () => {
        const m = audio.toggle();
        audio.play('click');
        this.toast(m ? '音效已關閉' : '音效已開啟');
      }),
    );

    top.append(chip, btns);

    this.partyEl = el('div', 'hud-party');

    this.root.append(top, this.partyEl);
    this.layer.appendChild(this.root);
  }

  show() {
    this.root.style.display = '';
    this.refresh();
  }

  hide() {
    this.root.style.display = 'none';
  }

  setChapter(name: string) {
    this.chapterEl.textContent = name;
  }

  refresh() {
    this.partyEl.innerHTML = '';
    this.rows.clear();

    for (const m of state.party) {
      const def = getChar(m.id);
      if (!def) continue;

      const row = el('div', 'party-row');
      const face = el('div', 'face');
      face.style.backgroundImage = assets.cssUrl(def.portrait);

      const meta = el('div', 'meta');
      const nm = el('div', 'nm', `${def.name}　Lv.${m.level}`);

      const hpBar = el('div', 'bar hp');
      const hpFill = el('i');
      hpBar.appendChild(hpFill);

      const qiBar = el('div', 'bar qi');
      const qiFill = el('i');
      qiBar.appendChild(qiFill);

      meta.append(nm, hpBar, qiBar);
      row.append(face, meta);
      this.partyEl.appendChild(row);

      this.rows.set(m.id, { hp: hpFill, qi: qiFill });
    }

    this.updateBars();

    /* 立繪若還在載入，載完後重畫一次 */
    const pending = state.party
      .map((m) => getChar(m.id)?.portrait)
      .filter((id): id is string => !!id && !assets.isSettled(id));
    if (pending.length) {
      void assets.ensureMany(pending).then(() => {
        if (this.root.style.display !== 'none') this.refresh();
      });
    }
  }

  updateBars() {
    for (const m of state.party) {
      const r = this.rows.get(m.id);
      if (!r) continue;
      const mh = maxHp(m) || 1;
      const mq = maxQi(m) || 1;
      r.hp.style.width = `${Math.max(0, Math.min(100, (m.hp / mh) * 100))}%`;
      r.qi.style.width = `${Math.max(0, Math.min(100, (m.qi / mq) * 100))}%`;
    }
  }

  toast(text: string) {
    let box = this.layer.querySelector<HTMLDivElement>('.toasts');
    if (!box) {
      box = el('div', 'toasts');
      this.layer.appendChild(box);
    }
    const t = el('div', 'toast', text);
    box.appendChild(t);
    window.setTimeout(() => t.remove(), 2200);
  }
}
