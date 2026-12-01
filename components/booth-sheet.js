// <booth-sheet> — the mini sheet for a selected booth (Figma "POI - Mini sheet", node 1978:2367).
// Shows one booth so attendees can orient themselves on the map.
//
// Properties:
//   booth     { number?, name, location, booth?, color?, logo? }, the same shape as the
//             Explore The Map lists (booths in data/event.json)
//   heading   sheet title: "Salesforce Booth" or "Sponsor Booth", set by the page from the
//             list the booth was picked from
//
// Attributes:
//   open    boolean; slides the sheet in or out
//
// Events (bubble, composed):
//   expand   the title was tapped or the grabber flicked up → back to the Explore The Map sheet
//            (Figma: "Tap / flick to open the sheet with all sponsors.")
//   close    X button, Escape, or swipe down
//
// The sheet doesn't block the map: there's no backdrop, so the map stays usable behind it.

import { xmark } from './shared/icons.js';
import { attachSheetDrag } from './shared/sheet-drag.js';
import { boothRowStyles, boothParts } from './shared/booth-row.js';

const GRABBER = new URL('../assets/sheet-grabber.svg', import.meta.url).href;

const template = document.createElement('template');
template.innerHTML = `
<style>
  :host {
    position: absolute;
    left: 0; right: 0; bottom: 0;
    z-index: 9;
    pointer-events: none;
  }
  .sheet {
    position: relative;
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    gap: var(--space-16);
    padding: 23px 23px calc(39px + var(--inset-bottom, 0px));   /* 24/24/40 minus the 1px border */
    border-radius: var(--radius-xx-large);
    background: linear-gradient(to bottom, rgba(245, 249, 255, 0.96), rgba(255, 255, 255, 0.96) 40%);   /* no token */
    border: 1px solid var(--surface-base-primary-default);
    box-shadow: 0 4px 24px 0 rgba(3, 45, 96, 0.28);       /* no token */
    -webkit-backdrop-filter: blur(12px);
    backdrop-filter: blur(12px);
    transform: translateY(calc(100% + 32px));
    transition: transform 320ms cubic-bezier(0.2, 0.9, 0.2, 1);
    will-change: transform;
  }
  :host([open]) .sheet { transform: translateY(var(--drag, 0px)); pointer-events: auto; }
  .sheet.dragging { transition: none; }
  .handle {
    position: absolute; left: 0; right: 0; top: 0;
    height: 56px;
    touch-action: none;
    cursor: grab;
  }
  .grabber { position: absolute; left: 50%; top: 14px; transform: translateX(-50%); }
  .title {
    all: unset;
    position: relative;
    align-self: flex-start;
    height: 44px;
    display: flex; align-items: center;
    cursor: pointer;
    color: var(--content-base-primary);
    font-family: var(--type-family-avant-garde-for-salesforce), system-ui, sans-serif;
    font-weight: var(--type-weight-semibold);
    font-size: 18px;                                      /* no token: Avant Garde 18 */
  }
  .title:focus-visible { outline: 2px solid var(--border-accent-primary); outline-offset: 2px; border-radius: var(--radius-small); }
  .close {
    all: unset;
    position: absolute;
    right: 15px; top: 15px;                               /* 16 minus the 1px border */
    width: 44px; height: 44px;
    display: grid; place-items: center;
    border-radius: 24px;
    color: #b0bccc;                                       /* no token */
    cursor: pointer;
  }
  .close:focus-visible { outline: 2px solid var(--border-accent-primary); }
  .booth {
    display: flex; align-items: center;
    gap: var(--space-12);
  }
${boothRowStyles}
  /* Mini sheet overrides, after the shared row styles so they win. */
  .name { font-size: 18px; line-height: normal; }       /* larger than in the list */
  .where { font-size: 16px; line-height: 1.4; }         /* larger than in the list; line height from Figma */
</style>
<section class="sheet" role="region" aria-label="Selected booth">
  <div class="handle"><img class="grabber" src="${GRABBER}" width="41" height="4" alt=""></div>
  <button class="title" type="button"></button>
  <button class="close" type="button" aria-label="Close">${xmark}</button>
  <div class="booth"></div>
</section>`;

export class BoothSheet extends HTMLElement {
  static observedAttributes = ['open'];

  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).append(document.importNode(template.content, true));
    const $ = s => this.shadowRoot.querySelector(s);
    this.$sheet = $('.sheet');
    this.$booth = $('.booth');
    $('.close').addEventListener('click', () => this.#emit('close'));
    this.$title = $('.title');
    this.$title.addEventListener('click', () => this.#emit('expand'));
    this.addEventListener('keydown', e => { if (e.key === 'Escape') this.#emit('close'); });
    attachSheetDrag($('.handle'), this.$sheet, () => this.#emit('close'), () => this.#emit('expand'));
  }

  set heading(text) { this.$title.textContent = text ?? ''; }

  set booth(booth) {
    this.$booth.replaceChildren(...(booth ? boothParts(booth, { scale: 44 / 32, tile: false }) : []));
  }

  connectedCallback() { this.$sheet.toggleAttribute('inert', !this.hasAttribute('open')); }

  attributeChangedCallback() { this.$sheet.toggleAttribute('inert', !this.hasAttribute('open')); }

  #emit(type) {
    this.dispatchEvent(new CustomEvent(type, { bubbles: true, composed: true }));
  }
}

customElements.define('booth-sheet', BoothSheet);
