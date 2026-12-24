// <levels-sheet> — the bottom sheet to switch level (Figma node 3444:95794): a floating sheet titled
// with the venue's name, listing its levels.
//
// Properties:
//   levels     [{ number, name? }], top level first. Rows show the name, or "Level {number}"
//              when a level has no name (Figma content annotation).
//
// Attributes:
//   venue      the venue's name, the sheet's title ("Venue Levels" without one)
//   selected   number of the current level (navy badge)
//   open       boolean; slides the sheet in or out
//
// Events (bubble, composed):
//   select   detail { number }   a row was tapped. The page updates the map and closes the sheet.
//   close                        X button, Escape, tap outside the sheet, or swipe down

import { closeButtonStyles } from './shared/close-button.js';
import { xmark } from './shared/icons.js';
import { attachSheetDrag } from './shared/sheet-drag.js';

const HANDLE = new URL('../assets/drawer-handle.svg', import.meta.url).href;

const template = document.createElement('template');
template.innerHTML = `
<style>
  :host {
    position: absolute; inset: 0;
    z-index: 10;
    pointer-events: none;
  }
  :host([open]) { pointer-events: auto; }
  .backdrop { position: absolute; inset: 0; }           /* no scrim; catches taps outside the sheet */
  /* Floats 8px in from the screen's edges, like the place sheet: 386 x 302 with three levels. The
     title row, then the list 24px below it. */
  .sheet {
    position: absolute;
    left: 8px; right: 8px;
    bottom: 8px;                                          /* the frame includes the home bar: no safe area on top */
    box-sizing: border-box;
    display: flex; flex-direction: column; gap: var(--space-24);
    padding: 19px;                                        /* 20 minus the 1px border (21 in Figma, changed on request) */
    /* Concentric with the screen's corners, as the place sheet (55 - 8 = 47; Figma draws 40). */
    border-radius: calc(var(--screen-radius, 55px) - 8px);
    background: rgba(245, 249, 255, 0.94);                /* no token: #f5f9ff at 94% */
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
    height: 24px;
    z-index: 1;
    touch-action: none;
    cursor: grab;
  }
  .handle img { position: absolute; left: 50%; top: 5.5px; transform: translateX(-50%); }
  .title-row { display: flex; align-items: center; gap: 10px; height: 40px; }
  h2 {
    flex: 1 0 0; min-width: 0;
    margin: 0;
    color: var(--content-base-primary);
    font-family: var(--type-family-avant-garde-for-salesforce), system-ui, sans-serif;
    font-weight: var(--type-weight-semibold);
    font-size: 18px;                                      /* no token: Avant Garde Demi 18 (all sheet titles at 18, on request) */
    line-height: normal;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    pointer-events: none;
  }
${closeButtonStyles}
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
  /* The current level: a navy badge; its label stays navy (Figma). */
  [aria-current="true"] .badge {
    border-color: transparent;
    background: var(--content-base-primary);              /* #032d60 */
    color: var(--content-brand-on-brand);
  }
</style>
<div class="backdrop"></div>
<section class="sheet" role="dialog" aria-modal="true" aria-labelledby="title">
  <div class="handle"><img src="${HANDLE}" width="40" height="3" alt=""></div>
  <div class="title-row"><h2 id="title">Venue Levels</h2><button class="close" type="button" aria-label="Close">${xmark}</button></div>
  <ul></ul>
</section>`;

export class LevelsSheet extends HTMLElement {
  static observedAttributes = ['selected', 'open', 'venue'];

  #levels = [];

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
    attachSheetDrag($('.handle'), this.$sheet, () => this.#emit('close'));
  }

  set levels(list) { this.#levels = list ?? []; this.#renderList(); }
  get levels() { return this.#levels; }

  attributeChangedCallback(name) {
    if (name === 'selected') this.#renderList();
    if (name === 'venue') this.shadowRoot.getElementById('title').textContent = this.getAttribute('venue') || 'Venue Levels';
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
