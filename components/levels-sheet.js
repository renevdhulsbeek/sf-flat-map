// <levels-sheet> — the "Venue Levels" bottom sheet (Figma node 1978:4838).
//
// Properties:
//   levels     [{ number, name? }], top level first. Rows show the name, or "Level {number}"
//              when a level has no name (Figma content annotation).
//
// Attributes:
//   selected   number of the current level (blue badge and label)
//   open       boolean; slides the sheet in or out
//
// Events (bubble, composed):
//   select   detail { number }   a row was tapped. The page updates the map and closes the sheet.
//   close                        X button, Escape, tap on the scrim, or swipe down
//
// While open, a scrim (#032d60 at 16%) covers the whole screen behind the sheet.

import { xmark } from './shared/icons.js';

const GRABBER = new URL('../assets/sheet-grabber.svg', import.meta.url).href;

const template = document.createElement('template');
template.innerHTML = `
<style>
  :host {
    position: absolute; inset: 0;
    z-index: 30;                                          /* above the status bar, so the scrim covers it too */
    pointer-events: none;
  }
  :host([open]) { pointer-events: auto; }
  /* Scrim: dims the whole screen while the sheet is open and catches taps outside the sheet. */
  .backdrop {
    position: absolute; inset: 0;
    background: rgba(3, 45, 96, 0.16);                    /* no token: blue/20 (#032d60) at 16% */
    opacity: 0;
    transition: opacity 280ms ease;
  }
  :host([open]) .backdrop { opacity: 1; }
  .sheet {
    position: absolute;
    left: 0; right: 0; bottom: 0;
    box-sizing: border-box;
    min-height: 334px;                                    /* Figma sheet height with three levels */
    padding: 83px var(--space-24) var(--space-48);       /* 83: list starts below the header */
    border-radius: var(--radius-xx-large);
    background: rgba(255, 255, 255, 0.96);                /* no token: white at 96% */
    border: 1px solid var(--surface-base-primary-default);
    box-shadow: 0 4px 24px 0 rgba(3, 45, 96, 0.28);       /* no token */
    -webkit-backdrop-filter: blur(12px);
    backdrop-filter: blur(12px);
    transform: translateY(calc(100% + 32px));
    transition: transform 280ms cubic-bezier(0.2, 0.9, 0.2, 1);
    will-change: transform;
  }
  :host([open]) .sheet { transform: translateY(var(--drag, 0px)); }
  .sheet.dragging { transition: none; }
  .handle {
    position: absolute; left: 0; right: 0; top: 0;
    height: 72px;
    touch-action: none;
    cursor: grab;
  }
  .grabber {
    position: absolute;
    left: 50%; top: 13px;
    transform: translateX(-50%);
  }
  h2 {
    position: absolute;
    left: 23px; top: 23px;
    height: 44px;
    margin: 0;
    display: flex; align-items: center;
    color: var(--content-base-primary);
    font-family: var(--type-family-avant-garde-for-salesforce), system-ui, sans-serif;
    font-weight: var(--type-weight-semibold);
    font-size: 18px;                                      /* no token: Avant Garde 18 */
    line-height: normal;
    pointer-events: none;
  }
  .close {
    all: unset;
    position: absolute;
    right: 23px; top: 23px;
    width: 44px; height: 44px;
    display: grid; place-items: center;
    border-radius: 24px;
    color: #b0bccc;                                       /* no token */
    cursor: pointer;
  }
  .close:focus-visible { outline: 2px solid var(--border-accent-primary); }
  ul {
    list-style: none;
    margin: 0; padding: 0;
    border-top: 1px solid var(--border-base-tertiary);
  }
  li { border-bottom: 1px solid var(--border-base-tertiary); }
  li button {
    all: unset;
    box-sizing: border-box;
    width: 100%;
    display: flex; align-items: center;
    gap: var(--space-12);
    padding: var(--space-16) 0;
    cursor: pointer;
    color: var(--content-base-primary);
    font-family: var(--type-family-salesforce-sans), system-ui, sans-serif;
    font-weight: var(--type-weight-semibold);
    font-size: 16px;                                      /* no token: Salesforce Sans Semibold 16 */
    line-height: normal;
  }
  li button:focus-visible { outline: 2px solid var(--border-accent-primary); outline-offset: -2px; border-radius: var(--radius-small); }
  .badge {
    box-sizing: border-box;
    width: 32px; height: 32px;
    flex: none;
    display: grid; place-items: center;
    border-radius: var(--radius-x-large);
    border: 1px solid rgba(193, 208, 229, 0.64);          /* no token */
    font-family: var(--type-family-avant-garde-for-salesforce), system-ui, sans-serif;
    font-weight: var(--type-weight-semibold);
  }
  [aria-current="true"] { color: var(--content-accent-primary-default); }
  [aria-current="true"] .badge {
    border-color: transparent;
    background: var(--surface-accent-primary-default);
    color: var(--content-accent-on-accent);
  }
</style>
<div class="backdrop"></div>
<section class="sheet" role="dialog" aria-modal="true" aria-labelledby="title">
  <div class="handle"><img class="grabber" src="${GRABBER}" width="41" height="4" alt=""></div>
  <h2 id="title">Venue Levels</h2>
  <button class="close" type="button" aria-label="Close">${xmark}</button>
  <ul></ul>
</section>`;

export class LevelsSheet extends HTMLElement {
  static observedAttributes = ['selected', 'open'];

  #levels = [];
  #drag = null;

  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).append(document.importNode(template.content, true));
    const $ = s => this.shadowRoot.querySelector(s);
    this.$sheet = $('.sheet');
    this.$list = $('ul');
    this.$close = $('.close');
    this.$close.addEventListener('click', () => this.#emit('close'));
    $('.backdrop').addEventListener('click', () => this.#emit('close'));
    this.$list.addEventListener('click', e => {
      const btn = e.target.closest('button[data-number]');
      if (btn) this.#emit('select', { number: Number(btn.dataset.number) });
    });
    this.addEventListener('keydown', e => { if (e.key === 'Escape') this.#emit('close'); });

    const handle = $('.handle');
    handle.addEventListener('pointerdown', e => {
      handle.setPointerCapture(e.pointerId);
      this.#drag = { y: e.clientY, dy: 0, t: e.timeStamp };
      this.$sheet.classList.add('dragging');
    });
    handle.addEventListener('pointermove', e => {
      if (!this.#drag) return;
      this.#drag.dy = Math.max(0, e.clientY - this.#drag.y);
      this.$sheet.style.setProperty('--drag', `${this.#drag.dy}px`);
    });
    const end = e => {
      if (!this.#drag) return;
      const { dy, t } = this.#drag;
      this.#drag = null;
      this.$sheet.classList.remove('dragging');
      this.$sheet.style.removeProperty('--drag');
      const fast = dy / Math.max(1, e.timeStamp - t) > 0.5;
      if (dy > 80 || (fast && dy > 20)) this.#emit('close');
    };
    handle.addEventListener('pointerup', end);
    handle.addEventListener('pointercancel', end);
  }

  set levels(list) { this.#levels = list ?? []; this.#renderList(); }
  get levels() { return this.#levels; }

  attributeChangedCallback(name) {
    if (name === 'selected') this.#renderList();
    if (name === 'open') {
      const open = this.hasAttribute('open');
      this.$sheet.toggleAttribute('inert', !open);
      if (open) setTimeout(() => this.shadowRoot.querySelector('[aria-current="true"]')?.focus({ preventScroll: true }), 50);
    }
  }

  connectedCallback() { this.$sheet.toggleAttribute('inert', !this.hasAttribute('open')); }

  #renderList() {
    const selected = Number(this.getAttribute('selected'));
    this.$list.replaceChildren(...this.#levels.map(({ number, name }) => {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.number = number;
      btn.setAttribute('aria-current', String(number === selected));
      const badge = document.createElement('span');
      badge.className = 'badge';
      badge.textContent = number;
      const label = document.createElement('span');
      label.textContent = name || `Level ${number}`;
      btn.append(badge, label);
      li.append(btn);
      return li;
    }));
  }

  #emit(type, detail) {
    this.dispatchEvent(new CustomEvent(type, { bubbles: true, composed: true, detail }));
  }
}

customElements.define('levels-sheet', LevelsSheet);
