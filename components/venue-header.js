// <venue-header> — the header at the top of the map screen (Figma node 3380:84618): a frosted pill
// with the venue name and a list icon, and a round map button next to it.
//
// Attributes:
//   venue      venue name, e.g. "Javits Center - North"
//   expanded       boolean; the Explore sheet is open (sets aria-expanded on the venue pill)
//   map-expanded   boolean; the map type popover is open (sets aria-expanded on the map button)
//
// Events (bubble, composed):
//   venueclick   the venue pill was tapped → open the Explore sheet
//   mapclick     the map button was tapped → open the map type popover

import { listBullet, mapSymbol } from './shared/icons.js';

const template = document.createElement('template');
template.innerHTML = `
<style>
  :host { display: flex; gap: 10px; }                     /* no token: 10px in Figma */
  button {
    all: unset;
    box-sizing: border-box;
    height: 48px;
    display: flex;
    align-items: center;
    color: var(--content-base-primary);
    box-shadow: 0 2px 8px 0 var(--elevation-2-2-color);
    -webkit-backdrop-filter: blur(12px);
    backdrop-filter: blur(12px);
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }
  button:focus-visible { outline: 2px solid var(--border-accent-primary); outline-offset: 2px; }
  .venue {
    flex: 1 0 0;
    min-width: 0;
    gap: var(--space-4);
    padding: 0 15px;                                      /* 16 minus the 1px border (inside stroke in Figma) */
    border-radius: var(--radius-xx-large);
    background: rgba(255, 255, 255, 0.64);                /* no token: white at 64% */
    border: 1px solid rgba(255, 255, 255, 0.4);
  }
  .name {
    flex: 1 0 0;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-family: var(--type-family-salesforce-sans), system-ui, sans-serif;
    font-weight: var(--type-weight-semibold);
    font-size: 16px;                                      /* no token: Salesforce Sans Semibold 16/20 */
    line-height: 20px;
  }
  .icon { width: 24px; height: 24px; flex: none; display: grid; place-items: center; }
  .map {
    width: 48px;
    flex: none;
    justify-content: center;
    border-radius: 99px;
    background: rgba(255, 255, 255, 0.8);                 /* no token: white at 80% */
    border: 1px solid var(--surface-base-primary-default);
  }
  button:active { transform: scale(0.97); }
  .map:active { transform: scale(0.92); }
</style>
<button class="venue" type="button" aria-haspopup="dialog" aria-expanded="false">
  <span class="name"></span><span class="icon">${listBullet}</span>
</button>
<button class="map" type="button" aria-label="Map type" aria-haspopup="menu" aria-expanded="false">
  <span class="icon">${mapSymbol}</span>
</button>`;

export class VenueHeader extends HTMLElement {
  static observedAttributes = ['venue', 'expanded', 'map-expanded'];

  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).append(document.importNode(template.content, true));
    this.$venue = this.shadowRoot.querySelector('.name');
    this.$button = this.shadowRoot.querySelector('.venue');
    this.$map = this.shadowRoot.querySelector('.map');
    const fire = type => () => this.dispatchEvent(new CustomEvent(type, { bubbles: true, composed: true }));
    this.$button.addEventListener('click', fire('venueclick'));
    this.$map.addEventListener('click', fire('mapclick'));
  }

  attributeChangedCallback(name, _, value) {
    if (name === 'expanded') this.$button.setAttribute('aria-expanded', String(value !== null));
    else if (name === 'map-expanded') this.$map.setAttribute('aria-expanded', String(value !== null));
    else this.$venue.textContent = value ?? '';
  }

  focus(options) { this.$button.focus(options); }

  // The map button, which opens the map type popover: focus returns here when it closes.
  get mapButton() { return this.$map; }
}

customElements.define('venue-header', VenueHeader);
