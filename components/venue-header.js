// <venue-header> — the frosted card at the top of the map screen (Figma node 2007:5409).
//
// Attributes:
//   venue   venue name, e.g. "Javits Center - North"
//   level   level line, e.g. "Level 4 - Exhibition Halls"
//
// Events (bubble, composed):
//   venueclick   the chevron next to the venue name (switching venues isn't in this prototype)

import { chevronDown } from './shared/icons.js';

const template = document.createElement('template');
template.innerHTML = `
<style>
  :host { display: block; }
  .card {
    box-sizing: border-box;
    padding: 15px;                                        /* 16 minus the 1px border (inside stroke in Figma) */
    border-radius: 32px;                                  /* no token */
    background: rgba(241, 246, 253, 0.88);                /* no token: screen fill at 88% */
    border: 1px solid rgba(255, 255, 255, 0.24);          /* no token */
    -webkit-backdrop-filter: blur(12px);
    backdrop-filter: blur(12px);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-4);
    text-align: center;
    color: var(--content-base-primary);
  }
  .venue {
    all: unset;
    display: flex;
    align-items: center;
    gap: var(--space-8);
    padding: var(--space-4) var(--space-16);
    border-radius: var(--radius-xx-large);
    cursor: pointer;
  }
  .venue:focus-visible { outline: 2px solid var(--border-accent-primary); outline-offset: 2px; }
  h1 {
    margin: 0;
    white-space: nowrap;
    font-family: var(--type-family-avant-garde-for-salesforce), system-ui, sans-serif;
    font-weight: var(--type-weight-semibold);
    font-size: 18px;                                      /* no token: Avant Garde 18/20 */
    line-height: 20px;
  }
  .chev {
    width: 24px; height: 24px;
    flex: none;
    display: grid;
    place-items: center;
    border-radius: var(--radius-xx-large);
    background: var(--surface-base-tertiary);
  }
  .chev svg { margin-top: 1px; }
  p {
    margin: 0;
    font-family: var(--body-medium-family), system-ui, sans-serif;
    font-weight: var(--body-medium-weight);
    font-size: var(--body-medium-size);
    line-height: var(--body-medium-line-height);
    letter-spacing: var(--body-medium-tracking);
  }
</style>
<header class="card">
  <button class="venue" type="button" aria-label="Switch venue">
    <h1></h1><span class="chev">${chevronDown}</span>
  </button>
  <p aria-live="polite"></p>
</header>`;

export class VenueHeader extends HTMLElement {
  static observedAttributes = ['venue', 'level'];

  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).append(document.importNode(template.content, true));
    this.$venue = this.shadowRoot.querySelector('h1');
    this.$level = this.shadowRoot.querySelector('p');
    this.shadowRoot.querySelector('.venue').addEventListener('click', () =>
      this.dispatchEvent(new CustomEvent('venueclick', { bubbles: true, composed: true })));
  }

  attributeChangedCallback(name, _, value) {
    (name === 'venue' ? this.$venue : this.$level).textContent = value ?? '';
  }
}

customElements.define('venue-header', VenueHeader);
