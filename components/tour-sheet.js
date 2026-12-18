// <tour-sheet> — the Demo tour sheet (Figma node 3448:96791): a floating bottom sheet that plays
// the guided tour. A play/pause button, the tour's progress, its length, and a 1x / 2x speed
// switch. The page opens it on a two-finger hold of 1.5 seconds, and hands it to the tour runner
// as its player.
//
// Attributes:
//   open       boolean; slides the sheet in or out
//   playing    boolean; shows the pause glyph (otherwise play)
//   progress   0 … 1, how much of the tour has played
//
// Properties:
//   duration   the tour's length in seconds, shown at the end of the track
//
// Events (bubble, composed):
//   toggle   the play / pause button was pressed
//   speed    detail { rate }   1 or 2 was picked
//   close    X button, Escape, or swipe down

import { closeButtonStyles } from './shared/close-button.js';
import { xmark } from './shared/icons.js';
import { attachSheetDrag } from './shared/sheet-drag.js';

const HANDLE = new URL('../assets/drawer-handle.svg', import.meta.url).href;
const SPEEDS = [1, 2];

const template = document.createElement('template');
template.innerHTML = `
<style>
  /* Under the other sheets, so the ones the tour opens show over it, and over the map and its
     controls. Only the sheet takes taps: the prototype stays usable around it. */
  :host {
    position: absolute; inset: 0;
    z-index: 8;
    pointer-events: none;
  }
  .sheet {
    position: absolute;
    left: 8px; right: 8px;
    bottom: 8px;                                          /* the frame includes the home bar: no safe area on top */
    box-sizing: border-box;
    display: flex; flex-direction: column; gap: var(--space-16);
    padding: 19px;                                        /* 20 minus the 1px border (21 in Figma, changed on request) */
    /* Concentric with the screen's corners, like the other floating sheets (Figma draws 32). */
    border-radius: calc(var(--screen-radius, 55px) - 8px);
    background: rgba(245, 249, 255, 0.94);                /* no token: #f5f9ff at 94% */
    border: 1px solid var(--surface-base-primary-default);
    box-shadow: 0 4px 24px 0 rgba(3, 45, 96, 0.28);       /* no token */
    -webkit-backdrop-filter: blur(12px);
    backdrop-filter: blur(12px);
    color: var(--content-base-primary);
    transform: translateY(calc(100% + 32px));
    transition: transform 280ms cubic-bezier(0.2, 0.9, 0.2, 1);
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
  .title-row { display: flex; align-items: center; gap: 10px; height: 40px; }
  h2 {
    flex: 1 0 0; min-width: 0;
    margin: 0;
    font-family: var(--type-family-avant-garde-for-salesforce), system-ui, sans-serif;
    font-weight: var(--type-weight-semibold);
    font-size: 20px;                                      /* no token: Avant Garde Demi 20 (all sheet titles at 20, on request) */
    line-height: normal;
  }
${closeButtonStyles}
  /* Playback: the button, the track with its knob, and the tour's length. */
  .playback { display: flex; align-items: center; gap: var(--space-8); height: 40px; }
  .play {
    all: unset;
    box-sizing: border-box;
    width: 40px; height: 40px; flex: none;
    display: grid; place-items: center;
    border-radius: 99px;
    background: var(--content-accent-primary-default);   /* #2654ff */
    color: #fff;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
    transition: transform 120ms ease;
  }
  .play:active { transform: scale(0.94); }
  .play:focus-visible, .speed button:focus-visible { outline: 2px solid var(--border-accent-primary); outline-offset: 2px; }
  :host([playing]) .glyph-play, :host(:not([playing])) .glyph-pause { display: none; }
  .track {
    position: relative;
    flex: 1 0 0; min-width: 0;
    height: 12px;
    border-radius: 99px;
    background: rgba(206, 222, 245, 0.8);                 /* no token: #cedef5 at 80% */
  }
  .knob {
    position: absolute; top: 0;
    left: calc(var(--progress, 0) * (100% - 12px));
    width: 12px; height: 12px;
    border-radius: 99px;
    background: var(--content-accent-primary-default);
  }
  .time {
    flex: none;
    font-family: var(--type-family-salesforce-sans), system-ui, sans-serif;
    font-weight: var(--type-weight-regular);
    font-size: 12px;                                      /* no token: Salesforce Sans Regular 12 */
    font-variant-numeric: tabular-nums;
  }
  /* Playback speed: a pale blue pill with the picked speed in blue. */
  .speed-row { display: flex; justify-content: center; padding: var(--space-4) 0; }
  .speed { display: flex; border-radius: 99px; background: #d6e4f7; }   /* no token: Figma fill */
  .speed button {
    all: unset;
    padding: 8px 16px;
    border-radius: 99px;
    color: var(--content-base-primary);
    font-family: var(--type-family-salesforce-sans), system-ui, sans-serif;
    font-weight: var(--type-weight-semibold);
    font-size: 14px;                                      /* no token: Salesforce Sans Semibold 14 */
    line-height: 18px;
    cursor: pointer;
    transition: background-color 160ms ease, color 160ms ease;
  }
  .speed button[aria-checked="true"] { background: var(--content-accent-primary-default); color: #f4f8ff; }   /* no token: Figma fill */
</style>
<section class="sheet" role="dialog" aria-labelledby="title">
  <div class="handle"><img src="${HANDLE}" width="40" height="3" alt=""></div>
  <div class="title-row"><h2 id="title">Demo tour</h2><button class="close" type="button" aria-label="Close">${xmark}</button></div>
  <div class="playback">
    <button class="play" type="button" aria-label="Play the demo tour">
      <svg class="glyph-play" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 6.2c0-.8.9-1.3 1.6-.9l8.2 5c.7.4.7 1.4 0 1.8l-8.2 5c-.7.4-1.6-.1-1.6-.9z" fill="currentColor"/></svg>
      <svg class="glyph-pause" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="6" width="3" height="12" fill="currentColor"/><rect x="14" y="6" width="3" height="12" fill="currentColor"/></svg>
    </button>
    <div class="track" role="progressbar" aria-label="Tour progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span class="knob"></span></div>
    <span class="time">0:00</span>
  </div>
  <div class="speed-row">
    <div class="speed" role="radiogroup" aria-label="Playback speed">
      ${SPEEDS.map(r => `<button type="button" role="radio" data-rate="${r}" aria-checked="${r === 1}">${r}x</button>`).join('')}
    </div>
  </div>
</section>`;

const clock = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

export class TourSheet extends HTMLElement {
  static observedAttributes = ['open', 'playing', 'progress'];

  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).append(document.importNode(template.content, true));
    const $ = s => this.shadowRoot.querySelector(s);
    this.$sheet = $('.sheet');
    $('.close').addEventListener('click', () => this.#emit('close'));
    $('.play').addEventListener('click', () => this.#emit('toggle'));
    $('.speed').addEventListener('click', e => {
      const btn = e.target.closest('button[data-rate]');
      if (!btn) return;
      for (const b of this.shadowRoot.querySelectorAll('.speed button')) b.setAttribute('aria-checked', String(b === btn));
      this.#emit('speed', { rate: Number(btn.dataset.rate) });
    });
    this.addEventListener('keydown', e => { if (e.key === 'Escape') this.#emit('close'); });
    attachSheetDrag($('.handle'), this.$sheet, () => this.#emit('close'));
  }

  set duration(seconds) { this.shadowRoot.querySelector('.time').textContent = clock(seconds); }

  attributeChangedCallback(name) {
    if (name === 'open') {
      const open = this.hasAttribute('open');
      this.$sheet.toggleAttribute('inert', !open);
      if (open) setTimeout(() => this.shadowRoot.querySelector('.play').focus({ preventScroll: true, focusVisible: false }), 50);
    }
    if (name === 'playing') {
      this.shadowRoot.querySelector('.play').setAttribute('aria-label', this.hasAttribute('playing') ? 'Pause the demo tour' : 'Play the demo tour');
    }
    if (name === 'progress') {
      const p = Math.min(1, Math.max(0, Number(this.getAttribute('progress')) || 0));
      this.$sheet.style.setProperty('--progress', p);
      this.shadowRoot.querySelector('.track').setAttribute('aria-valuenow', Math.round(p * 100));
    }
  }

  connectedCallback() { this.$sheet.toggleAttribute('inert', !this.hasAttribute('open')); }

  #emit(type, detail) {
    this.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }));
  }
}

customElements.define('tour-sheet', TourSheet);
