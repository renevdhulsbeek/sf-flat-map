// <levels-control> — the floating pill on the right of the map (Figma node 2007:5603).
// Shows the current level number between two chevrons. A chevron turns grey when there is no
// level in that direction. Tapping anywhere on the control opens the levels sheet.
//
// Attributes:
//   level        current level number
//   has-above    boolean; a higher level exists (up chevron is navy, otherwise grey)
//   has-below    boolean; a lower level exists
//
// Events: a normal `click` (the whole control is one button).

import { chevronCompactUp, chevronCompactDown } from './shared/icons.js';

const template = document.createElement('template');
template.innerHTML = `
<style>
  :host { display: block; width: 48px; }
  button {
    all: unset;
    box-sizing: border-box;
    width: 48px;
    padding: 11px 7px 7px;                                 /* 12/8/8 minus the 1px border (inside stroke in Figma) */
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-2);
    border-radius: 24px;                                   /* no token */
    background: rgba(255, 255, 255, 0.88);                 /* no token: white at 88% */
    border: 1px solid var(--surface-base-primary-default);
    box-shadow: 0 2px 8px 0 var(--elevation-2-2-color);
    -webkit-backdrop-filter: blur(12px);
    backdrop-filter: blur(12px);
    cursor: pointer;
    transition: transform 120ms ease;
  }
  button:active { transform: scale(0.96); }
  button:focus-visible { outline: 2px solid var(--border-accent-primary); outline-offset: 2px; }
  .chev {
    width: 16px; height: 16px;
    display: grid;
    place-items: center;
    color: var(--content-base-primary);
  }
  .chev.off { color: var(--content-base-tertiary); }
  .badge {
    width: 26px; height: 26px;
    display: grid;
    place-items: center;
    border-radius: var(--radius-x-large);
    background: var(--surface-accent-primary-default);
    color: var(--content-accent-on-accent);
    font-family: var(--type-family-salesforce-sans), system-ui, sans-serif;
    font-weight: var(--type-weight-semibold);
    font-size: 16px;                                       /* no token: Salesforce Sans Semibold 16/20 */
    line-height: 20px;
    letter-spacing: -0.25px;
  }
</style>
<button type="button">
  <span class="chev up">${chevronCompactUp}</span>
  <span class="badge"></span>
  <span class="chev down">${chevronCompactDown}</span>
</button>`;

export class LevelsControl extends HTMLElement {
  static observedAttributes = ['level', 'has-above', 'has-below'];

  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).append(document.importNode(template.content, true));
    const $ = s => this.shadowRoot.querySelector(s);
    this.$button = $('button');
    this.$badge = $('.badge');
    this.$up = $('.up');
    this.$down = $('.down');
  }

  attributeChangedCallback() {
    const level = this.getAttribute('level') ?? '';
    this.$badge.textContent = level;
    this.$up.classList.toggle('off', !this.hasAttribute('has-above'));
    this.$down.classList.toggle('off', !this.hasAttribute('has-below'));
    this.$button.setAttribute('aria-label', `Level ${level}. Change level`);
  }

  focus(options) { this.$button.focus(options); }
}

customElements.define('levels-control', LevelsControl);
