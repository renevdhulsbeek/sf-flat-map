// <venue-header> — the header at the top of the map screen (Figma node 3380:84618): a frosted pill
// with the venue name and a list icon (Figma "Search", 3380:84708), and a round map button next
// to it. On the interactive map
// (mode="search", Figma node 3380:82089) the pill becomes a "Search on map" field instead.
//
// Attributes:
//   mode       "venue" (default) or "search"
//   venue      venue name, e.g. "Javits Center North"
//   expanded       boolean; the Explore sheet is open (sets aria-expanded on the venue pill)
//   map-expanded   boolean; the map type popover is open (sets aria-expanded on the map button)
//   static     boolean; venue mode only: the pill has no list icon and tapping it does nothing
//              (one venue and no POIs, so there's no Explore sheet to open)
//   no-map     boolean; hides the map button, and the pill takes the whole width
//
// Events (bubble, composed):
//   venueclick   the venue pill was tapped → open the Explore sheet
//   searchclick  the search field was tapped (search mode) → open the Explore sheet in search mode
//   mapclick     the map button was tapped → open the map type popover

import { mapSymbol, magnifyingGlass, listBullet } from './shared/icons.js';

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
    padding: 0 16px;                                      /* content 17px in, after the 1px border (Figma 3440:95638) */
    border-radius: var(--radius-xx-large);
    background: rgba(255, 255, 255, 0.64);                /* no token: white at 64% */
    border: 1px solid rgba(255, 255, 255, 0.4);
  }
  /* Venue mode: the name starts 18px in (changed on request); search mode keeps 16. */
  :host(:not([mode="search"])) .venue { padding-left: 18px; }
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
  .list { width: 24px; height: 24px; flex: none; display: grid; place-items: center; }   /* list.bullet 18pt */
  .map {
    width: 48px;
    flex: none;
    justify-content: center;
    border-radius: 99px;
    background: rgba(255, 255, 255, 0.9);                 /* no token: white at 90% (changed on request; Figma 80%) */
    border: 1px solid var(--surface-base-primary-default);
  }
  /* Only the map button shrinks when pressed; the venue pill and search field don't. */
  .map:active { transform: scale(0.92); }
  /* Venue mode: the name, then the list icon. Search mode: the magnifier and the placeholder at 40%
     instead, on white at 90% (changed on request; Figma 80%). */
  :host(:not([mode="search"])) .glass { display: none; }
  .placeholder { display: none; }
  :host([static]:not([mode="search"])) .venue { cursor: default; }
  :host([static]:not([mode="search"])) .list { display: none; }
  :host([no-map]) .map { display: none; }
  :host([mode="search"]) .venue { background: rgba(255, 255, 255, 0.9); cursor: text; }   /* no token */
  /* Search mode as on the search page (Figma 3380:82090): 16px in, SF magnifyingglass at 18pt in a
     16px box, the placeholder 8px after it in Regular. */
  :host([mode="search"]) .venue { padding-left: 15px; gap: 8px; }   /* 16 minus the 1px border */
  :host([mode="search"]) .glass { width: 16px; }
  :host([mode="search"]) .glass svg { width: 17px; height: 17px; flex: none; }
  :host([mode="search"]) :is(.name, .list) { display: none; }
  :host([mode="search"]) .placeholder { display: block; }
  .placeholder {
    opacity: 0.4;
    white-space: nowrap;
    font-family: var(--type-family-salesforce-sans), system-ui, sans-serif;
    font-weight: var(--type-weight-regular, 400);
    font-size: 16px;                                      /* no token: Salesforce Sans Regular 16/20 */
    line-height: 20px;
  }
</style>
<button class="venue" type="button" aria-haspopup="dialog" aria-expanded="false">
  <span class="icon glass">${magnifyingGlass}</span><span class="name"></span><span class="list" aria-hidden="true">${listBullet}</span><span class="placeholder">Search on map</span>
</button>
<button class="map" type="button" aria-label="Map type" aria-haspopup="menu" aria-expanded="false">
  <span class="icon">${mapSymbol}</span>
</button>`;

export class VenueHeader extends HTMLElement {
  static observedAttributes = ['venue', 'expanded', 'map-expanded', 'mode', 'static'];

  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).append(document.importNode(template.content, true));
    this.$venue = this.shadowRoot.querySelector('.name');
    this.$button = this.shadowRoot.querySelector('.venue');
    this.$map = this.shadowRoot.querySelector('.map');
    const fire = type => () => this.dispatchEvent(new CustomEvent(type, { bubbles: true, composed: true }));
    this.$button.addEventListener('click', () => {
      if (this.#isStatic()) return;
      fire(this.getAttribute('mode') === 'search' ? 'searchclick' : 'venueclick')();
    });
    this.$map.addEventListener('click', fire('mapclick'));
  }

  attributeChangedCallback(name, _, value) {
    if (name === 'expanded') this.$button.setAttribute('aria-expanded', String(value !== null));
    else if (name === 'map-expanded') this.$map.setAttribute('aria-expanded', String(value !== null));
    else if (name === 'mode' || name === 'static') {
      if (this.getAttribute('mode') === 'search') this.$button.setAttribute('aria-label', 'Search on map');
      else this.$button.removeAttribute('aria-label');
      // A static pill is only a label: no popup, and screen readers hear it as dimmed.
      if (this.#isStatic()) { this.$button.setAttribute('aria-disabled', 'true'); this.$button.removeAttribute('aria-haspopup'); }
      else { this.$button.removeAttribute('aria-disabled'); this.$button.setAttribute('aria-haspopup', 'dialog'); }
    }
    else this.$venue.textContent = value ?? '';
  }

  #isStatic() { return this.hasAttribute('static') && this.getAttribute('mode') !== 'search'; }

  focus(options) { this.$button.focus(options); }

  // The map button, which opens the map type popover: focus returns here when it closes.
  get mapButton() { return this.$map; }
}

customElements.define('venue-header', VenueHeader);
