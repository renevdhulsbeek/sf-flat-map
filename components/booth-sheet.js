// <booth-sheet> — the mini sheet for a selected booth (Figma 3440:95535). Shows one booth so
// attendees can orient themselves on the map: its logo (or number) in a white tile, its name, the
// venue and level, and bookmark and share buttons. Figma's walking-time button is left out on Venue
// Maps, the only map the sheet shows on.
//
// Properties:
//   booth     { number?, name, location, level, booth?, color?, logo? }, the same shape as the
//             Explore The Map lists (booths in data/event.json)
//   venue     the venue's name, shown with the booth's level under its name
//   heading   "Salesforce Booth" or "Sponsor Booth": the sheet's accessible name
//
// Attributes:
//   open    boolean; slides the sheet in or out
//
// Events (bubble, composed):
//   expand   the name was tapped or the grabber flicked up → back to the Explore The Map sheet
//            (Figma: "Tap / flick to open the sheet with all sponsors.")
//   close    X button, Escape, or swipe down
//
// The sheet doesn't block the map: there's no backdrop, so the map stays usable behind it. The
// bookmark and share buttons don't do anything yet.

import { closeButtonStyles } from './shared/close-button.js';
import { xmark, bookmark, squareArrowUp } from './shared/icons.js';
import { attachSheetDrag } from './shared/sheet-drag.js';
import { boothRowStyles, boothParts } from './shared/booth-row.js';

const HANDLE = new URL('../assets/drawer-handle.svg', import.meta.url).href;

const template = document.createElement('template');
template.innerHTML = `
<style>
  /* Floats 8px in from the screen's edges, like the place sheet. */
  :host {
    position: absolute;
    left: 8px; right: 8px;
    bottom: 8px;                                          /* the frame includes the home bar: no safe area on top */
    z-index: 9;
    pointer-events: none;
  }
  .sheet {
    position: relative;
    box-sizing: border-box;
    display: flex; flex-direction: column;
    gap: var(--space-24);
    padding: 19px;                                        /* 20 minus the 1px border (21 in Figma, changed on request) */
    border-radius: calc(var(--screen-radius, 55px) - 8px);   /* concentric with the screen, as the place sheet */
    background: rgba(245, 249, 255, 0.94);                /* no token: #f5f9ff at 94% */
    border: 1px solid var(--surface-base-primary-default);
    box-shadow: 0 4px 24px 0 rgba(3, 45, 96, 0.28);       /* no token */
    -webkit-backdrop-filter: blur(12px);
    backdrop-filter: blur(12px);
    transform: translateY(calc(100% + 48px));
    transition: transform 320ms cubic-bezier(0.2, 0.9, 0.2, 1);
    will-change: transform;
  }
  :host([open]) .sheet { transform: translateY(var(--drag, 0px)); pointer-events: auto; }
  .sheet.dragging { transition: none; }
  .handle {
    position: absolute; left: 0; right: 0; top: 0;
    height: 24px;
    z-index: 1;
    touch-action: none;
    cursor: grab;
  }
  .handle img { position: absolute; left: 50%; top: 5.5px; transform: translateX(-50%); }
${boothRowStyles}
  /* Logo (or number) tile, name with the close button, and the venue and level under the name. */
  .head { display: flex; align-items: center; gap: var(--space-12); }
  .head .tile { width: 56px; height: 56px; border-radius: 12px; background: var(--surface-base-primary-default); }
  .head .tile .num { font-size: 22px; }
  .info { flex: 1 0 0; min-width: 0; display: flex; flex-direction: column; color: var(--content-base-primary); }
  .title-row { display: flex; align-items: center; gap: 10px; }
  .name {
    all: unset;
    flex: 1 0 0; min-width: 0;
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    cursor: pointer;
    font-family: var(--type-family-avant-garde-for-salesforce), system-ui, sans-serif;
    font-weight: var(--type-weight-semibold);
    font-size: 20px;                                      /* no token: Avant Garde Demi 20 (all sheet titles at 20, on request) */
    line-height: normal;
  }
  .name:focus-visible { outline: 2px solid var(--border-accent-primary); outline-offset: 2px; border-radius: var(--radius-small); }
  .where {
    margin: 0;
    font-family: var(--type-family-salesforce-sans), system-ui, sans-serif;
    font-size: 15px;                                      /* no token: Salesforce Sans Regular 15 (14 in Figma, changed on request) */
    line-height: normal;
  }
${closeButtonStyles}
  /* Bookmark and share: frosted buttons sharing the width. */
  .actions { display: flex; gap: var(--space-8); padding: 1px 0; }
  .glass {
    all: unset;
    box-sizing: border-box;
    flex: 1 0 0;
    height: 40px;
    display: grid; place-items: center;
    border-radius: 40px;
    background: rgba(255, 255, 255, 0.4);                 /* no token: white at 40% */
    border: 1px solid rgba(255, 255, 255, 0.4);
    box-shadow: 0 2px 8px 0 var(--elevation-2-2-color);
    -webkit-backdrop-filter: blur(12px);
    backdrop-filter: blur(12px);
    color: #33373d;                                       /* no token: Figma fill */
    cursor: pointer;
  }
  .glass:active { transform: scale(0.97); }
  .glass:focus-visible { outline: 2px solid var(--border-accent-primary); outline-offset: 2px; }
</style>
<section class="sheet" role="region" aria-label="Selected booth">
  <div class="handle"><img src="${HANDLE}" width="40" height="3" alt=""></div>
  <div class="head">
    <span class="slot"></span>
    <div class="info">
      <div class="title-row"><button class="name" type="button"></button><button class="close" type="button" aria-label="Close">${xmark}</button></div>
      <p class="where"></p>
    </div>
  </div>
  <div class="actions">
    <button class="glass" type="button" aria-label="Bookmark">${bookmark}</button>
    <button class="glass" type="button" aria-label="Share">${squareArrowUp}</button>
  </div>
</section>`;

export class BoothSheet extends HTMLElement {
  static observedAttributes = ['open'];

  #booth = null;
  #venue = '';

  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).append(document.importNode(template.content, true));
    const $ = s => this.shadowRoot.querySelector(s);
    this.$ = $;
    this.$sheet = $('.sheet');
    $('.close').addEventListener('click', () => this.#emit('close'));
    $('.name').addEventListener('click', () => this.#emit('expand'));
    this.addEventListener('keydown', e => { if (e.key === 'Escape') this.#emit('close'); });
    attachSheetDrag($('.handle'), this.$sheet, () => this.#emit('close'), () => this.#emit('expand'));
  }

  set heading(text) { this.$sheet.setAttribute('aria-label', text || 'Selected booth'); }
  set venue(name) { this.#venue = name ?? ''; this.#render(); }
  set booth(booth) { this.#booth = booth; this.#render(); }

  #render() {
    const b = this.#booth, $ = this.$;
    if (!b) return;
    const [tile] = boothParts(b, { scale: 44 / 32, tile: true });
    $('.slot').replaceChildren(tile);
    $('.name').textContent = b.name;
    $('.name').setAttribute('aria-label', `${b.name}: show all booths`);
    $('.where').textContent = [this.#venue, b.level != null ? `Level ${b.level}` : b.location].filter(Boolean).join(', ');
  }

  connectedCallback() { this.$sheet.toggleAttribute('inert', !this.hasAttribute('open')); }

  attributeChangedCallback() { this.$sheet.toggleAttribute('inert', !this.hasAttribute('open')); }

  #emit(type) {
    this.dispatchEvent(new CustomEvent(type, { bubbles: true, composed: true }));
  }
}

customElements.define('booth-sheet', BoothSheet);
