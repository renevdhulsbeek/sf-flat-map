// <search-sheet> — the "Explore The Map" bottom sheet (Figma node 1741:47363).
// Two filter tags at the top switch between a list of Salesforce booths and a list of sponsor
// booths.
//
// Properties:
//   salesforce   [{ number, name, location }]      shown with the number in the tile
//   sponsors     [{ name, location, booth, color, logo: { src, w, h, crop? } }]
//
// Attributes:
//   open   boolean; slides the sheet in or out
//   view   "salesforce" (default) or "sponsors"
//
// Events (bubble, composed):
//   close   X button, Escape, tap outside the sheet, or swipe down
//
// The Figma screen puts a scrim behind this sheet; it's left out to match the Venue Levels sheet.

import { xmark } from './shared/icons.js';
import { attachSheetDrag } from './shared/sheet-drag.js';

const GRABBER = new URL('../assets/sheet-grabber.svg', import.meta.url).href;
const VIEWS = { salesforce: 'Salesforce Booths', sponsors: 'Sponsor Booths' };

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
  .sheet {
    position: absolute;
    left: 0; right: 0; bottom: 0;
    top: calc(var(--inset-top, 54px) + 24px);            /* 78 in the Figma frame */
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    padding: 22px 22px 0;                                 /* 23 in Figma, minus the 1px border */
    border-radius: var(--radius-xx-large);
    background: linear-gradient(to bottom, rgba(245, 249, 255, 0.94), rgba(255, 255, 255, 0.94) 40%);   /* no token */
    border: 1px solid var(--surface-base-primary-default);
    box-shadow: 0 4px 24px 0 rgba(3, 45, 96, 0.28);       /* no token */
    -webkit-backdrop-filter: blur(12px);
    backdrop-filter: blur(12px);
    transform: translateY(calc(100% + 32px));
    transition: transform 320ms cubic-bezier(0.2, 0.9, 0.2, 1);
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
  .grabber { position: absolute; left: 50%; top: 13px; transform: translateX(-50%); }
  header {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: var(--space-16);
    margin-bottom: var(--space-24);
    pointer-events: none;
  }
  header > * { pointer-events: auto; }
  h2 {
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
    right: 0; top: 0;
    width: 44px; height: 44px;
    display: grid; place-items: center;
    border-radius: 24px;
    color: #b0bccc;                                       /* no token */
    cursor: pointer;
    pointer-events: auto;     /* after all: unset, which would inherit none from the header */
  }
  .close:focus-visible { outline: 2px solid var(--border-accent-primary); }
  .tabs { display: flex; gap: var(--space-8); }
  .tab {
    all: unset;
    box-sizing: border-box;
    height: 40px;
    padding: var(--space-8) var(--space-16);
    display: flex; align-items: center;
    border-radius: 24px;
    border: 1px solid rgba(193, 208, 229, 0.8);           /* no token */
    -webkit-backdrop-filter: blur(12px);
    backdrop-filter: blur(12px);
    cursor: pointer;
    color: var(--content-base-primary);
    font-family: var(--type-family-salesforce-sans), system-ui, sans-serif;
    font-weight: var(--type-weight-semibold);
    font-size: 14px;                                      /* no token: Salesforce Sans Semibold 14/20 */
    line-height: 20px;
    letter-spacing: -0.25px;
    white-space: nowrap;
    transition: color 120ms ease, border-color 120ms ease;
  }
  .tab[aria-selected="true"] {
    border-color: var(--border-accent-primary);
    color: var(--content-accent-primary-default);
  }
  .tab:focus-visible { outline: 2px solid var(--border-accent-primary); outline-offset: 2px; }
  .panel {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    margin: 0 -22px;
    padding: 0 22px var(--space-48);
  }
  ul { list-style: none; margin: 0; padding: 0; }
  li {
    display: flex; align-items: center;
    gap: var(--space-12);
    padding: var(--space-8) 0;
    border-top: 1px solid rgba(206, 222, 245, 0.8);       /* no token */
  }
  li:last-child { border-bottom: 1px solid rgba(206, 222, 245, 0.8); }
  .tile {
    position: relative;
    width: 44px; height: 44px;
    flex: none;
    overflow: hidden;
    border-radius: var(--radius-medium);
    background: var(--surface-base-primary-default);
    display: grid; place-items: center;
  }
  .tile .num {
    color: var(--content-base-primary);
    font-family: var(--type-family-avant-garde-for-salesforce), system-ui, sans-serif;
    font-weight: var(--type-weight-semibold);
    font-size: 18px;
  }
  .logo { position: relative; overflow: hidden; }
  .logo img { position: absolute; max-width: none; }
  .text {
    flex: 1 0 0;
    min-width: 0;
    display: flex; flex-direction: column;
    gap: var(--space-4);
    color: var(--content-base-primary);
  }
  .name, .where { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; line-height: 20px; }
  .name {
    font-family: var(--type-family-avant-garde-for-salesforce), system-ui, sans-serif;
    font-weight: var(--type-weight-semibold);
    font-size: 16px;
  }
  .where {
    font-family: var(--type-family-salesforce-sans), system-ui, sans-serif;
    font-weight: var(--type-weight-regular);
    font-size: 15px;
    letter-spacing: -0.25px;
  }
  .badge {
    box-sizing: border-box;
    min-width: 40px; height: 24px;
    flex: none;
    padding: 3px 8px 4px;
    display: grid; place-items: center;
    border-radius: var(--radius-xx-large);
    color: #000;
    font: 600 13px/20px -apple-system, 'SF Compact Text', system-ui, sans-serif;   /* SF Compact Semibold in Figma */
    letter-spacing: -0.25px;
  }
</style>
<div class="backdrop"></div>
<section class="sheet" role="dialog" aria-modal="true" aria-labelledby="title">
  <div class="handle"><img class="grabber" src="${GRABBER}" width="41" height="4" alt=""></div>
  <header>
    <h2 id="title">Explore The Map</h2>
    <button class="close" type="button" aria-label="Close">${xmark}</button>
    <div class="tabs" role="tablist" aria-label="Booths">
      ${Object.entries(VIEWS).map(([id, label]) =>
        `<button class="tab" type="button" role="tab" id="tab-${id}" data-view="${id}" aria-controls="panel">${label}</button>`).join('')}
    </div>
  </header>
  <div class="panel" id="panel" role="tabpanel" tabindex="0"><ul></ul></div>
</section>`;

export class SearchSheet extends HTMLElement {
  static observedAttributes = ['open', 'view'];

  #salesforce = [];
  #sponsors = [];

  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).append(document.importNode(template.content, true));
    const $ = s => this.shadowRoot.querySelector(s);
    this.$sheet = $('.sheet');
    this.$panel = $('.panel');
    this.$list = $('ul');
    this.$tabs = [...this.shadowRoot.querySelectorAll('.tab')];
    $('.close').addEventListener('click', () => this.#emit('close'));
    $('.backdrop').addEventListener('click', () => this.#emit('close'));
    $('.tabs').addEventListener('click', e => {
      const tab = e.target.closest('.tab');
      if (tab) this.view = tab.dataset.view;
    });
    $('.tabs').addEventListener('keydown', e => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      const i = this.$tabs.indexOf(this.shadowRoot.activeElement);
      const next = this.$tabs[(i + 1) % this.$tabs.length];
      this.view = next.dataset.view;
      next.focus();
    });
    this.addEventListener('keydown', e => { if (e.key === 'Escape') this.#emit('close'); });
    attachSheetDrag($('.handle'), this.$sheet, () => this.#emit('close'));
  }

  set salesforce(list) { this.#salesforce = list ?? []; this.#render(); }
  set sponsors(list) { this.#sponsors = list ?? []; this.#render(); }

  get view() { return this.getAttribute('view') === 'sponsors' ? 'sponsors' : 'salesforce'; }
  set view(v) { this.setAttribute('view', v); }

  connectedCallback() { this.$sheet.toggleAttribute('inert', !this.hasAttribute('open')); this.#render(); }

  attributeChangedCallback(name) {
    if (name === 'view') { this.#render(); this.$panel.scrollTop = 0; }
    if (name === 'open') {
      const open = this.hasAttribute('open');
      this.$sheet.toggleAttribute('inert', !open);
      if (open) setTimeout(() => this.$tabs.find(t => t.dataset.view === this.view)?.focus({ preventScroll: true, focusVisible: false }), 50);
    }
  }

  #render() {
    const view = this.view;
    for (const tab of this.$tabs) {
      const on = tab.dataset.view === view;
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
    }
    this.$panel.setAttribute('aria-labelledby', `tab-${view}`);
    const rows = view === 'sponsors' ? this.#sponsors.map(sponsorRow) : this.#salesforce.map(salesforceRow);
    this.$list.replaceChildren(...rows);
  }

  #emit(type, detail) {
    this.dispatchEvent(new CustomEvent(type, { bubbles: true, composed: true, detail }));
  }
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function textBlock(name, location) {
  const text = el('div', 'text');
  text.append(el('span', 'name', name), el('span', 'where', location));
  return text;
}

function salesforceRow({ number, name, location }) {
  const li = el('li');
  const tile = el('span', 'tile');
  tile.append(el('span', 'num', number));
  li.append(tile, textBlock(name, location));
  return li;
}

function sponsorRow({ name, location, booth, color, logo }) {
  const li = el('li');
  const tile = el('span', 'tile');
  const box = el('span', 'logo');
  box.style.width = `${logo.w}px`;
  box.style.height = `${logo.h}px`;
  const img = el('img');
  img.src = logo.src;
  img.alt = `${name} logo`;
  const c = logo.crop ?? { left: 0, top: 0, width: 100, height: 100 };
  Object.assign(img.style, { left: `${c.left}%`, top: `${c.top}%`, width: `${c.width}%`, height: `${c.height}%` });
  box.append(img);
  tile.append(box);
  const badge = el('span', 'badge', booth);
  badge.style.background = color;
  badge.setAttribute('aria-label', `Booth ${booth}`);
  li.append(tile, textBlock(name, location), badge);
  return li;
}

customElements.define('search-sheet', SearchSheet);
