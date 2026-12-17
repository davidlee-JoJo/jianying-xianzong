/* ================================================================
   對話框：打字機、立繪、選項
   ================================================================ */

import { assets } from '../assets/loader';
import { audio } from '../core/audio';
import { el } from '../core/util';

export class Dialog {
  private layer: HTMLElement;
  private root: HTMLDivElement | null = null;
  private textEl: HTMLDivElement | null = null;
  private nameEl: HTMLDivElement | null = null;
  private portraitEl: HTMLDivElement | null = null;
  private nextEl: HTMLDivElement | null = null;
  private choiceEl: HTMLDivElement | null = null;

  private full = '';
  private shown = 0;
  private timer = 0;
  private resolveAdvance: (() => void) | null = null;
  private keyHandler: ((e: KeyboardEvent) => void) | null = null;
  private currentPortrait = '';

  visible = false;

  constructor(layer: HTMLElement) {
    this.layer = layer;
  }

  private ensure() {
    if (this.root) return;
    const root = el('div', 'dialog');
    root.style.display = 'none';
    root.style.pointerEvents = 'auto';

    const portrait = el('div', 'dialog-portrait');
    const body = el('div', 'dialog-body');
    const name = el('div', 'dialog-name');
    const text = el('div', 'dialog-text');
    const next = el('div', 'dialog-next');
    next.style.backgroundImage = assets.cssUrl('ui_dialog_arrow');
    void assets.ensure('ui_dialog_arrow').then(() => {
      if (this.nextEl) this.nextEl.style.backgroundImage = assets.cssUrl('ui_dialog_arrow');
    });
    const choices = el('div', 'dialog-choices');

    body.append(name, text, choices);
    root.append(portrait, body, next);
    this.layer.appendChild(root);

    this.root = root;
    this.portraitEl = portrait;
    this.nameEl = name;
    this.textEl = text;
    this.nextEl = next;
    this.choiceEl = choices;

    root.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).closest('.choice')) return;
      this.advance();
    });

    this.keyHandler = (e: KeyboardEvent) => {
      if (!this.visible) return;
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyZ') {
        e.preventDefault();
        this.advance();
      }
    };
    window.addEventListener('keydown', this.keyHandler);
  }

  private advance() {
    if (!this.resolveAdvance) return;
    if (this.shown < this.full.length) {
      /* 直接顯示全文 */
      this.shown = this.full.length;
      if (this.textEl) this.textEl.textContent = this.full;
      window.clearInterval(this.timer);
      if (this.nextEl) this.nextEl.style.display = '';
      return;
    }
    const r = this.resolveAdvance;
    this.resolveAdvance = null;
    r();
  }

  async say(opts: { who?: string; text: string; portrait?: string; narr?: boolean }): Promise<void> {
    this.ensure();
    const root = this.root!;
    root.style.display = '';
    this.visible = true;

    if (this.nameEl) {
      this.nameEl.textContent = opts.who ?? '';
      this.nameEl.style.display = opts.who ? '' : 'none';
    }

    if (this.portraitEl) {
      if (opts.portrait) {
        this.currentPortrait = opts.portrait;
        this.portraitEl.style.backgroundImage = assets.cssUrl(opts.portrait);
        this.portraitEl.style.display = '';
        /* 立繪可能還在延遲載入，載完後補上 */
        if (!assets.isSettled(opts.portrait)) {
          const pid = opts.portrait;
          void assets.ensure(pid).then(() => {
            if (this.visible && this.currentPortrait === pid && this.portraitEl) {
              this.portraitEl.style.backgroundImage = assets.cssUrl(pid);
            }
          });
        }
      } else {
        this.currentPortrait = '';
        this.portraitEl.style.display = 'none';
      }
    }

    if (this.choiceEl) this.choiceEl.innerHTML = '';
    if (this.nextEl) this.nextEl.style.display = 'none';

    this.full = opts.text;
    this.shown = 0;
    if (this.textEl) {
      this.textEl.className = opts.narr ? 'dialog-text narr' : 'dialog-text';
      this.textEl.textContent = '';
    }

    window.clearInterval(this.timer);
    this.timer = window.setInterval(() => {
      this.shown += 1;
      if (this.textEl) this.textEl.textContent = this.full.slice(0, this.shown);
      if (this.shown >= this.full.length) {
        window.clearInterval(this.timer);
        if (this.nextEl) this.nextEl.style.display = '';
      }
    }, 24);

    await new Promise<void>((resolve) => {
      this.resolveAdvance = resolve;
    });
  }

  async choose(opts: { text: string }[]): Promise<number> {
    this.ensure();
    const box = this.choiceEl!;
    box.innerHTML = '';
    if (this.nextEl) this.nextEl.style.display = 'none';

    return new Promise<number>((resolve) => {
      opts.forEach((o, i) => {
        const b = el('button', 'choice', o.text);
        b.addEventListener('click', (e) => {
          e.stopPropagation();
          audio.play('confirm');
          box.innerHTML = '';
          resolve(i);
        });
        box.appendChild(b);
      });
    });
  }

  hide() {
    this.visible = false;
    window.clearInterval(this.timer);
    this.resolveAdvance = null;
    if (this.root) this.root.style.display = 'none';
  }

  destroy() {
    if (this.keyHandler) window.removeEventListener('keydown', this.keyHandler);
    this.root?.remove();
    this.root = null;
  }
}
