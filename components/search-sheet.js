// <search-sheet> — the booth list sheet ("Map - POI", Figma node 3380:88421). Opens from a category
// chip in the Explore sheet and stacks on top of it (the page pushes the Explore sheet back). From
// the full-screen search page on Interactive Maps (scrim, Figma node 3409:91654) it rises over a
// scrim instead, and the page stays where it is.
// The title is the category; Salesforce Booths and Sponsors list their booths as cards under a search
// field that filters them by name (Figma 3556:158856); the other categories have no places yet.
//
// Properties:
//   salesforce   [{ number, name, location, level }]   shown with the number in the tile
//   sponsors     [{ name, location, level, booth, color, logo: { src, w, h, crop? }, mark? }]
//
// Attributes:
//   open      boolean; slides the sheet in or out
//   view      category id: "salesforce" (default), "sponsors", or one without places yet
//   heading   the title, e.g. "Sponsors"
//   scrim     boolean; dim what's behind with a scrim and sit 64px from the top (Interactive Maps)
//   walk      boolean; show each booth's walking time (Interactive Maps only: Venue Maps can't tell where
//             you are)
//   alone     boolean; opened with no sheet behind it (from the booth mini sheet): over the scrim, 64px
//             from the top
//
// Events (bubble, composed):
//   select  detail { booth, category }   a booth row was tapped (category: "salesforce" or "sponsors") (the page closes this sheet and opens <booth-sheet>)
//   close   X button, Escape, tap outside the sheet, or swipe down

import { closeButtonStyles } from './shared/close-button.js';
import './ios-keyboard.js';
import { xmark, magnifyingGlass } from './shared/icons.js';
import { attachSheetDrag } from './shared/sheet-drag.js';
import { boothRowStyles, boothParts } from './shared/booth-row.js';
import { attachScrollbar } from './shared/scrollbar.js';
import { standInWalk } from './shared/walk.js';

const HANDLE = new URL('../assets/drawer-handle.svg', import.meta.url).href;

const PLACEHOLDERS = { salesforce: 'Search Salesforce Booths', sponsors: 'Search Sponsors' };

const template = document.createElement('template');
template.innerHTML = `
<style>
  :host {
    position: absolute; inset: 0;
    z-index: 10;
    pointer-events: none;
  }
  :host([open]) { pointer-events: auto; }
  .backdrop { position: absolute; inset: 0; }           /* the Explore sheet's scrim is behind; this catches taps */
  :host(:is([scrim], [alone])) .backdrop {
    background: rgba(3, 45, 96, 0.16);                    /* no token: #032d60 at 16% */
    opacity: 0;
    transition: opacity 280ms ease;
  }
  :host(:is([scrim], [alone])[open]) .backdrop { opacity: 1; }
  /* Over the scrim (from the search page on Interactive Maps, or on its own back from the booth mini
     sheet): 64px from the top, like the other full sheets. */
  :host(:is([scrim], [alone])) .sheet { top: calc(var(--inset-top, 54px) + 10px); }
  .sheet {
    position: absolute;
    left: 0; right: 0; bottom: 0;
    top: calc(var(--inset-top, 54px) + 22px);            /* 76 in the Figma frame, 12px under the sheet behind */
    box-sizing: border-box;
    overflow: hidden;                                     /* clips the header and list to the rounded corners */
    border-radius: 32px;                                  /* no token */
    background: rgba(250, 252, 255, 0.96);                /* no token: #fafcff at 96% (Figma 3556:158856) */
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
    position: absolute; left: 0; right: 0; top: 0;      /* inside the header, under the title and close button */
    height: 24px;
    touch-action: none;
    cursor: grab;
  }
  .handle img { position: absolute; left: 50%; top: 6.5px; transform: translateX(-50%); }   /* line centered 8px down */
  /* The header stays put and the list scrolls underneath it. Its background is the sheet's fill
     without the transparency, so the rows disappear behind it. */
  header {
    position: absolute;
    left: 0; right: 0; top: 0;
    z-index: 1;
    padding: 19px 19px var(--space-16);                   /* 20 minus the 1px border (21 in Figma 3380:88421, changed on request), then the 16px gap */
    background: rgb(250, 252, 255);                       /* no token */
  }
  .title { position: relative; height: 48px; display: flex; align-items: center; gap: 12px; }
  h2 {
    flex: 1 0 0;
    margin: 0;
    color: var(--content-base-primary);
    font-family: var(--type-family-avant-garde-for-salesforce), system-ui, sans-serif;
    font-weight: var(--type-weight-semibold);
    font-size: 18px;                                      /* no token: Avant Garde Demi 18 (all sheet titles at 18, on request) */
    line-height: normal;
    pointer-events: none;
  }
${closeButtonStyles}
  /* The search field, 16px under the title. No focus ring: the caret shows it, as on the search page. */
  .search {
    box-sizing: border-box;
    height: 48px;
    margin-top: var(--space-16);
    display: flex; align-items: center; gap: var(--space-4);
    padding: 0 11px;                                      /* 12 minus the 1px border */
    border-radius: var(--radius-xx-large);
    background: rgba(255, 255, 255, 0.8);                 /* no token: white at 80% */
    border: 1px solid rgba(255, 255, 255, 0.4);
    box-shadow: 0 2px 8px 0 var(--elevation-2-2-color);
    cursor: text;
  }
  .search[hidden] { display: none; }
  .search .glass { width: 24px; height: 24px; flex: none; display: grid; place-items: center; color: var(--content-base-primary); }
  .search .glass svg { width: 17px; height: 17px; }      /* SF magnifyingglass at 18pt */
  .search input {
    all: unset;
    flex: 1; min-width: 0;
    color: var(--content-base-primary);
    font-family: var(--type-family-salesforce-sans), system-ui, sans-serif;
    font-weight: var(--type-weight-regular);
    font-size: 16px;
    line-height: 20px;
    caret-color: var(--content-accent-primary-default);
  }
  .search input::placeholder { color: var(--content-base-primary); opacity: 0.4; }
  .search input::-webkit-search-cancel-button { display: none; }   /* .reset stands in for it */
  .search .reset {
    all: unset;
    width: 24px; height: 24px; flex: none;
    display: grid; place-items: center;
    border-radius: 50%;
    background: #e6eefa;                                  /* no token: as on the search page */
    color: var(--content-base-primary);
    cursor: pointer;
  }
  .search .reset[hidden] { display: none; }
  .search .reset svg { width: 9px; height: 9px; }
  .search .reset:focus-visible { outline: 2px solid var(--content-accent-primary-default); outline-offset: 2px; }
  .panel {
    position: absolute; inset: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    scrollbar-width: none;                                /* the thin one from scrollbar.js shows while scrolling */
    padding: var(--header-h, 83px) 19px calc(var(--space-48) + var(--inset-bottom, 0px) + var(--keyboard-h, 0px));   /* rows 16 under the title (the header's gap); 20 at the sides with the border */
    box-sizing: border-box;
  }
  .panel::-webkit-scrollbar { display: none; }
  ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: var(--space-8); }
  .empty {
    margin: var(--space-16) 0 0;
    color: var(--content-base-primary);
    font-family: var(--body-medium-family), system-ui, sans-serif;
    font-size: var(--body-medium-size);
    line-height: var(--body-medium-line-height);
  }
  /* Each booth is a card (Figma 3556:158878): 66px tall with its border. */
  .row {
    all: unset;
    box-sizing: border-box;
    width: 100%;
    display: flex; align-items: center;
    gap: 12px;
    padding: 12px;
    border: 1px solid #dce7f9;                            /* no token */
    border-radius: 16px;                                  /* no token */
    cursor: pointer;
  }
  .row:active { opacity: 0.6; }
  .row:focus-visible { outline: 2px solid var(--border-accent-primary); outline-offset: -2px; }
${boothRowStyles}
  :host(:not([walk])) .walk { display: none; }
  .row .tile { box-sizing: border-box; border: 1px solid #e2ebfa; border-radius: 8px; }   /* no token */
  /* Salesforce booth numbers sit in a 32px outlined circle, centered in the logos' 40px (Figma 3699:114433). */
  .row .tile.number {
    width: 32px; height: 32px;
    margin: 4px;
    border: 1px solid rgba(193, 208, 229, 0.64);          /* no token: #c1d0e5 at 64% */
    border-radius: 50%;
    background: none;
  }
  .row .tile.number .num { font-size: 15px; line-height: normal; }   /* Avant Garde Demi, from tileStyles */
  /* Phone: the sheet starts 10px under iOS's own status bar, so its shadow filled that gap and
     stopped at the bar's edge, and Safari lets a backdrop blur bleed past rounded edges: both read
     as a haze over the rim. Over a scrim it needs neither: no shadow, no blur, the fill opaque. */
  @media (max-width: 500px), (hover: none) and (pointer: coarse) { .sheet { box-shadow: none; -webkit-backdrop-filter: none; backdrop-filter: none; background: rgb(250, 252, 255); } }
</style>
<div class="backdrop"></div>
<section class="sheet" role="dialog" aria-modal="true" aria-labelledby="title">
  <header>
    <div class="handle"><img src="${HANDLE}" width="40" height="3" alt=""></div>
    <div class="title">
      <h2 id="title">Salesforce Booths</h2>
      <button class="close" type="button" aria-label="Close">${xmark}</button>
    </div>
    <label class="search"><span class="glass">${magnifyingGlass}</span><input type="search" enterkeyhint="search" autocomplete="off"><button class="reset" type="button" aria-label="Clear search" hidden>${xmark}</button></label>
  </header>
  <div class="panel" tabindex="-1"><ul></ul></div>
</section>
<ios-keyboard></ios-keyboard>`;

export class SearchSheet extends HTMLElement {
  static observedAttributes = ['open', 'view', 'heading'];

  #salesforce = [];
  #sponsors = [];

  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).append(document.importNode(template.content, true));
    const $ = s => this.shadowRoot.querySelector(s);
    this.$sheet = $('.sheet');
    this.$panel = $('.panel');
    attachScrollbar(this.$panel, { bottom: 16 });
    this.$list = $('ul');
    this.$title = $('h2');
    this.$search = $('.search');
    this.$input = $('input');
    this.$reset = $('.reset');
    // The list starts below the header and scrolls up underneath it.
    new ResizeObserver(([entry]) => {
      this.$sheet.style.setProperty('--header-h', `${entry.target.offsetHeight}px`);
    }).observe($('header'));
    $('.close').addEventListener('click', () => this.#emit('close'));
    $('.backdrop').addEventListener('click', () => this.#emit('close'));
    this.$panel.addEventListener('click', e => {
      const row = e.target.closest('.row');
      if (!row) return;
      this.#emit('select', { booth: this.#booths()[Number(row.dataset.index)], category: this.view });
    });
    this.$input.addEventListener('input', () => { this.$panel.scrollTop = 0; this.#render(); });
    this.$reset.addEventListener('click', e => {
      e.preventDefault();                                   // inside the label: don't click the field too
      this.#clear();
      this.$input.focus();
    });
    // The drawn phone's keyboard is up while the field has the focus, and the list can scroll clear of it.
    const keyboard = $('ios-keyboard');
    keyboard.target = this.$input;
    this.$input.addEventListener('focus', () => {
      keyboard.setAttribute('up', '');
      this.$sheet.style.setProperty('--keyboard-h', `${keyboard.offsetHeight}px`);
    });
    this.$input.addEventListener('blur', () => {
      keyboard.removeAttribute('up');
      this.$sheet.style.removeProperty('--keyboard-h');
    });
    keyboard.addEventListener('done', () => this.$input.blur());
    this.$input.addEventListener('keydown', e => { if (e.key === 'Enter') this.$input.blur(); });
    this.addEventListener('keydown', e => { if (e.key === 'Escape') this.#emit('close'); });
    attachSheetDrag($('.handle'), this.$sheet, () => this.#emit('close'));
  }

  set salesforce(list) { this.#salesforce = list ?? []; this.#render(); }
  set sponsors(list) { this.#sponsors = list ?? []; this.#render(); }

  get view() { return this.getAttribute('view') || 'salesforce'; }
  set view(v) { this.setAttribute('view', v); }

  connectedCallback() { this.$sheet.toggleAttribute('inert', !this.hasAttribute('open')); this.#render(); }

  attributeChangedCallback(name) {
    if (name === 'view') { this.$panel.scrollTop = 0; this.#clear(); }
    if (name === 'heading') this.$title.textContent = this.getAttribute('heading') ?? '';
    if (name === 'open') {
      const open = this.hasAttribute('open');
      if (open) this.#clear(); else this.$input.blur();     // every opening starts with the whole list
      this.$sheet.toggleAttribute('inert', !open);
      if (open) setTimeout(() => this.shadowRoot.querySelector('.close').focus({ preventScroll: true, focusVisible: false }), 50);
    }
  }

  #booths() {
    return { salesforce: this.#salesforce, sponsors: this.#sponsors }[this.view] ?? [];
  }

  #clear() { this.$input.value = ''; this.#render(); }

  #render() {
    const all = this.#booths();
    const text = this.$input.value.trim(), q = text.toLowerCase();
    // data-index stays the booth's place in the whole list, so a filtered row opens the right booth.
    const booths = all.map((booth, i) => ({ booth, i })).filter(({ booth }) => booth.name.toLowerCase().includes(q));
    this.$search.hidden = !all.length;                      // nothing to search in a category without places
    this.$reset.hidden = !this.$input.value;
    this.$input.placeholder = PLACEHOLDERS[this.view] ?? 'Search';
    this.$input.setAttribute('aria-label', this.$input.placeholder);
    const list = document.createElement('ul');
    list.append(...booths.map(({ booth, i }) => {
      const li = document.createElement('li');
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'row';
      row.dataset.index = i;
      row.append(...boothParts(booth, { mark: true, scale: 28 / 32, walk: standInWalk(booth.name) }));
      li.append(row);
      return li;
    }));
    this.$list.replaceWith(list);
    this.$list = list;
    this.$panel.querySelector('.empty')?.remove();
    if (!booths.length) {
      const p = document.createElement('p');
      p.className = 'empty';
      p.textContent = all.length ? `No results for “${text}”` : 'No places to show here yet.';
      this.$panel.append(p);
    }
  }

  #emit(type, detail) {
    this.dispatchEvent(new CustomEvent(type, { bubbles: true, composed: true, detail }));
  }
}

customElements.define('search-sheet', SearchSheet);
