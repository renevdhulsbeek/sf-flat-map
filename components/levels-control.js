// <levels-control> — the floating pill on the right of the map (Figma node 2218:1509).
// Shows the current level number between two chevrons, each in its own 28px tap target.
// A chevron turns grey and stops responding when there is no level in that direction.
//
//   Tap the level number  → opens the levels sheet (`open` event)
//   Tap a chevron         → switches one level up or down without opening the sheet (`step` event)
//
// Attributes:
//   level        current level number
//   has-above    boolean; a higher level exists (up chevron is navy and tappable, otherwise grey)
//   has-below    boolean; a lower level exists
//
// Events:
//   open   the level number was tapped
//   step   detail { direction: 'up' | 'down' }   a chevron was tapped

import { chevronCompactUp, chevronCompactDown } from './shared/icons.js';

const template = document.createElement('template');
template.innerHTML = `
<style>
  :host { display: block; width: 48px; }
  .pill {
    box-sizing: border-box;
    width: 48px;
    height: 138px;                                         /* Figma frame height */
    padding: 11px 7px 7px;                                 /* 12/8/8 minus the 1px border (inside stroke in Figma) */
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: var(--space-16);
    border-radius: 24px;                                   /* no token */
    background: rgba(255, 255, 255, 0.94);                 /* no token: white at 94% */
    border: 1px solid var(--surface-base-primary-default);
    box-shadow: 0 2px 8px 0 var(--elevation-2-2-color);
    -webkit-backdrop-filter: blur(12px);
    backdrop-filter: blur(12px);
  }
  button {
    all: unset;
    box-sizing: border-box;
    position: relative;
    width: 28px; height: 28px;
    display: grid;
    place-items: center;
    border-radius: 20px;                                   /* no token */
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
    transition: transform 120ms ease;
  }
  /* Widen the hit area to the full pill width and halfway into the 16px gaps. */
  button::after { content: ''; position: absolute; inset: -8px -10px; }
  button:active:not(:disabled) { transform: scale(0.9); }
  button:focus-visible { outline: 2px solid var(--border-accent-primary); outline-offset: 2px; }
  .chev { color: var(--content-base-primary); }
  .chev:disabled { color: var(--content-base-tertiary); cursor: default; }
  .badge {
    background: var(--surface-accent-primary-default);
    color: var(--content-accent-on-accent);
    font-family: var(--type-family-salesforce-sans), system-ui, sans-serif;
    font-weight: var(--type-weight-semibold);
    font-size: 16px;                                       /* no token: Salesforce Sans Semibold 16/20 */
    line-height: 20px;
    letter-spacing: -0.25px;
  }
</style>
<div class="pill" role="group" aria-label="Level">
  <button type="button" class="chev up">${chevronCompactUp}</button>
  <button type="button" class="badge" aria-haspopup="dialog"></button>
  <button type="button" class="chev down">${chevronCompactDown}</button>
</div>`;

export class LevelsControl extends HTMLElement {
  static observedAttributes = ['level', 'has-above', 'has-below'];

  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).append(document.importNode(template.content, true));
    const $ = s => this.shadowRoot.querySelector(s);
    this.$badge = $('.badge');
    this.$up = $('.up');
    this.$down = $('.down');
    this.$badge.addEventListener('click', () => this.dispatchEvent(new CustomEvent('open')));
    const step = direction => () => this.dispatchEvent(new CustomEvent('step', { detail: { direction } }));
    this.$up.addEventListener('click', step('up'));
    this.$down.addEventListener('click', step('down'));
  }

  attributeChangedCallback() {
    const level = this.getAttribute('level') ?? '';
    this.$badge.textContent = level;
    this.$badge.setAttribute('aria-label', `Level ${level}. Show all levels`);
    this.$up.disabled = !this.hasAttribute('has-above');
    this.$down.disabled = !this.hasAttribute('has-below');
    this.$up.setAttribute('aria-label', 'Level up');
    this.$down.setAttribute('aria-label', 'Level down');
  }

  // Focus returns to the level number after the sheet closes.
  focus(options) { this.$badge.focus(options); }
}

customElements.define('levels-control', LevelsControl);
