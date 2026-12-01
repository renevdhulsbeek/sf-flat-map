// <search-sheet> — the "Explore The Map" bottom sheet (Figma node 1741:47363).
// Two filter tags at the top switch between a list of Salesforce booths and a list of sponsor
// booths. A horizontal flick on the list also switches: flick left for Sponsor Booths, right for
// Salesforce Booths. Every switch cross-fades the two lists.
//
// Properties:
//   salesforce   [{ number, name, location, level }]   shown with the number in the tile
//   sponsors     [{ name, location, level, booth, color, logo: { src, w, h, crop? } }]
//
// Attributes:
//   open   boolean; slides the sheet in or out
//   view   "salesforce" (default) or "sponsors"
//
// Events (bubble, composed):
//   select  detail { booth, category }   a booth row was tapped (category: "salesforce" or "sponsors") (the page closes this sheet and opens <booth-sheet>)
//   close   X button, Escape, tap outside the sheet, or swipe down
//
// The Figma screen puts a scrim behind this sheet; it's left out to match the Venue Levels sheet.

import { xmark } from './shared/icons.js';
import { attachSheetDrag } from './shared/sheet-drag.js';
import { boothRowStyles, boothParts } from './shared/booth-row.js';

const GRABBER = new URL('../assets/sheet-grabber.svg', import.meta.url).href;
const VIEWS = { salesforce: 'Salesforce Booths', sponsors: 'Sponsor Booths' };
const ORDER = Object.keys(VIEWS);
const FADE_MS = 220;
const FLICK = { distance: 50, quick: 25, speed: 0.4, ratio: 1.5 };   // px, px, px/ms, |dx| : |dy|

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
    overflow: hidden;                                     /* clips the header and list to the rounded corners */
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
    position: absolute; left: 0; right: 0; top: 0;      /* inside the header, under the close button */
    height: 72px;
    touch-action: none;
    cursor: grab;
  }
  .grabber { position: absolute; left: 50%; top: 13px; transform: translateX(-50%); }
  /* The header stays put and the list scrolls underneath it. Its background is opaque (the sheet's
     gradient without the transparency) so the rows disappear behind it. */
  header {
    position: absolute;
    left: 0; right: 0; top: 0;
    z-index: 1;
    display: flex;
    flex-direction: column;
    gap: var(--space-16);
    padding: 22px 22px var(--space-24);                   /* 23 in Figma, minus the 1px border */
    background: linear-gradient(to bottom, rgb(245, 249, 255), rgb(250, 252, 255));   /* no token */
  }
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
    right: 22px; top: 22px;
    z-index: 1;                                           /* above the swipe handle */
    width: 44px; height: 44px;
    display: grid; place-items: center;
    border-radius: 24px;
    color: #b0bccc;                                       /* no token */
    cursor: pointer;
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
    position: absolute; inset: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: var(--header-h, 146px) 22px calc(var(--space-48) + var(--inset-bottom, 0px));
    box-sizing: border-box;
    touch-action: pan-y;                                  /* vertical scroll stays native; horizontal is ours */
    user-select: none;
    -webkit-user-select: none;
  }
  ul { list-style: none; margin: 0; padding: 0; }
  ul.leaving {                                            /* the old list, held in place while it fades out */
    position: absolute;
    left: 22px; right: 22px;
    pointer-events: none;
  }
  li {
    border-top: 1px solid rgba(206, 222, 245, 0.8);       /* no token */
  }
  li:last-child { border-bottom: 1px solid rgba(206, 222, 245, 0.8); }
  .row {
    all: unset;
    box-sizing: border-box;
    width: 100%;
    display: flex; align-items: center;
    gap: var(--space-12);
    padding: var(--space-8) 0;
    cursor: pointer;
  }
  .row:active { opacity: 0.6; }
  .row:focus-visible { outline: 2px solid var(--border-accent-primary); outline-offset: -2px; border-radius: var(--radius-small); }
${boothRowStyles}</style>
<div class="backdrop"></div>
<section class="sheet" role="dialog" aria-modal="true" aria-labelledby="title">
  <header>
    <div class="handle"><img class="grabber" src="${GRABBER}" width="41" height="4" alt=""></div>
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
  #shown = null;        // view currently in the list, to know when to cross-fade
  #flick = null;        // { id, x, y, t }
  #swallowClick = false;

  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).append(document.importNode(template.content, true));
    const $ = s => this.shadowRoot.querySelector(s);
    this.$sheet = $('.sheet');
    this.$panel = $('.panel');
    this.$list = $('ul');
    this.$tabs = [...this.shadowRoot.querySelectorAll('.tab')];
    // The list starts below the header and scrolls up underneath it.
    new ResizeObserver(([entry]) => {
      this.$sheet.style.setProperty('--header-h', `${entry.target.offsetHeight}px`);
    }).observe($('header'));
    $('.close').addEventListener('click', () => this.#emit('close'));
    $('.backdrop').addEventListener('click', () => this.#emit('close'));
    this.$panel.addEventListener('click', e => {
      if (this.#swallowClick) { this.#swallowClick = false; e.stopPropagation(); return; }
      const row = e.target.closest('ul:not(.leaving) .row');
      if (!row) return;
      const booths = this.view === 'sponsors' ? this.#sponsors : this.#salesforce;
      this.#emit('select', { booth: booths[Number(row.dataset.index)], category: this.view });
    });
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
    this.#attachFlick();
  }

  // Horizontal flick on the list switches views. Vertical scrolling cancels the pointer
  // (touch-action: pan-y), so a scroll never counts as a flick.
  #attachFlick() {
    const panel = this.$panel;
    panel.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      this.#flick = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp };
      this.#swallowClick = false;
    });
    panel.addEventListener('pointercancel', () => { this.#flick = null; });
    panel.addEventListener('pointerup', e => {
      const f = this.#flick;
      this.#flick = null;
      if (!f || f.id !== e.pointerId) return;
      const dx = e.clientX - f.x, dy = e.clientY - f.y;
      const ax = Math.abs(dx);
      const speed = ax / Math.max(1, e.timeStamp - f.t);
      const horizontal = ax > FLICK.ratio * Math.abs(dy);
      if (!horizontal || !(ax > FLICK.distance || (ax > FLICK.quick && speed > FLICK.speed))) return;
      this.#swallowClick = true;                  // the release must not also open a booth
      setTimeout(() => { this.#swallowClick = false; }, 0);
      const i = ORDER.indexOf(this.view) + (dx < 0 ? 1 : -1);
      if (i >= 0 && i < ORDER.length) this.view = ORDER[i];
    });
  }

  set salesforce(list) { this.#salesforce = list ?? []; this.#render(); }
  set sponsors(list) { this.#sponsors = list ?? []; this.#render(); }

  get view() { return this.getAttribute('view') === 'sponsors' ? 'sponsors' : 'salesforce'; }
  set view(v) { this.setAttribute('view', v); }

  connectedCallback() { this.$sheet.toggleAttribute('inert', !this.hasAttribute('open')); this.#render(); }

  attributeChangedCallback(name) {
    if (name === 'view') this.#render();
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
    const booths = view === 'sponsors' ? this.#sponsors : this.#salesforce;
    const list = document.createElement('ul');
    list.append(...booths.map((booth, i) => {
      const li = document.createElement('li');
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'row';
      row.dataset.index = i;
      row.append(...boothParts(booth));
      li.append(row);
      return li;
    }));

    const old = this.$list;
    const fade = this.#shown !== null && this.#shown !== view && this.isConnected;
    this.#shown = view;
    this.$list = list;
    if (!fade) { old.replaceWith(list); return; }

    // Cross-fade: hold the old list where it is on screen, put the new one at the top, and fade
    // one out while the other fades in.
    for (const l of this.$panel.querySelectorAll('ul.leaving')) l.remove();   // a switch mid-fade
    const scrolled = this.$panel.scrollTop;
    const top = old.offsetTop - scrolled;
    old.classList.add('leaving');
    old.style.top = `${top}px`;
    old.after(list);
    this.$panel.scrollTop = 0;
    const timing = { duration: FADE_MS, easing: 'ease-in-out' };
    list.animate([{ opacity: 0 }, { opacity: 1 }], timing);
    old.animate([{ opacity: 1 }, { opacity: 0 }], { ...timing, fill: 'forwards' }).finished
      .then(() => old.remove(), () => old.remove());
  }

  #emit(type, detail) {
    this.dispatchEvent(new CustomEvent(type, { bubbles: true, composed: true, detail }));
  }
}

customElements.define('search-sheet', SearchSheet);
