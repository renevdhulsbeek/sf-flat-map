// <map-type-menu> — the "Switch map type" popover (Figma node 3380:85266). Opens from the map
// button in the venue header and grows out of it, covering the button's top-right corner.
// Lists Interactive Maps and Venue Maps; the current one is blue.
//
// Attributes:
//   open       boolean; shows or hides the popover
//   selected   "interactive" or "venue" (default): the current map type
//
// Events (bubble, composed):
//   select   detail { type }   an item was tapped (the page switches the map and closes the popover)
//   close                      Escape or a tap outside the popover

import { mapSymbol, locationOutline } from './shared/icons.js';

const divider = new URL('../assets/popover-divider.svg', import.meta.url).href;

const TYPES = [
  { id: 'interactive', label: 'Interactive Maps', icon: locationOutline },   // Figma 3380:82485
  { id: 'venue', label: 'Venue Maps', icon: mapSymbol },
];

const template = document.createElement('template');
template.innerHTML = `
<style>
  :host {
    position: absolute; inset: 0;
    z-index: 5;
    pointer-events: none;
  }
  :host([open]) { pointer-events: auto; }
  .backdrop { position: absolute; inset: 0; }           /* no scrim in the design; catches outside taps */
  .popover {
    position: absolute;
    /* 8px above and 8px right of the map button (Figma: 64 from the top, 8 from the right). */
    top: calc(var(--inset-top, 54px) + 10px);
    right: 8px;
    width: 253px;
    box-sizing: border-box;
    margin: 0;
    padding: 7px 19px;                                    /* 8/20 minus the 1px border (inside stroke in Figma) */
    list-style: none;
    display: flex; flex-direction: column; gap: var(--space-4);
    border-radius: 32px;                                  /* no token */
    background: rgba(245, 249, 255, 0.88);                /* no token: #f5f9ff at 88% */
    border: 1px solid var(--surface-base-primary-default);
    box-shadow: 0 8px 24px 0 rgba(3, 45, 96, 0.24);       /* no token */
    -webkit-backdrop-filter: blur(12px);
    backdrop-filter: blur(12px);
    transform-origin: calc(100% - 32px) 32px;             /* the map button's center */
    transform: scale(0.4);
    opacity: 0;
    visibility: hidden;
    transition: transform 240ms cubic-bezier(0.2, 0.9, 0.2, 1), opacity 160ms ease, visibility 0s 240ms;
  }
  :host([open]) .popover {
    transform: none;
    opacity: 1;
    visibility: visible;
    transition: transform 240ms cubic-bezier(0.2, 0.9, 0.2, 1), opacity 160ms ease;
  }
  li { display: block; }
  [role="separator"] { height: 0; }                      /* a 0px-tall line in Figma, drawn 1px over it */
  .divider { display: block; margin: -0.5px auto 0; }
  button {
    all: unset;
    box-sizing: border-box;
    width: 100%;
    height: 44px;
    display: flex; align-items: center;
    gap: var(--space-4);
    cursor: pointer;
    color: var(--content-base-primary);
    font-family: var(--type-family-salesforce-sans), system-ui, sans-serif;
    font-weight: var(--type-weight-regular);
    font-size: 16px;                                      /* no token: Salesforce Sans Regular 16/20 */
    line-height: 20px;                                    /* menus/menu-items/title-line-height */
  }
  button[aria-checked="true"] { color: var(--content-accent-primary-default); }
  button:focus-visible { outline: 2px solid var(--border-accent-primary); outline-offset: 2px; border-radius: var(--radius-small); }
  .icon { width: 24px; height: 24px; flex: none; display: grid; place-items: center; }
  /* Venue Maps: the map glyph at its Figma size, about 15 x 14 in the 24px box (3380:82510); the
     stroke is thickened so it still draws about 1.5px wide once scaled down. */
  [data-type="venue"] .icon svg { width: 15px; height: 14px; stroke-width: 1.8; }
  .label { flex: 1 0 0; min-width: 0; white-space: nowrap; }
  @media (prefers-reduced-motion: reduce) { .popover { transition: opacity 160ms ease, visibility 0s 160ms; } }
</style>
<div class="backdrop"></div>
<ul class="popover" role="menu" aria-label="Map type">
  ${TYPES.map((t, i) => `${i ? `<li role="separator"><img class="divider" src="${divider}" width="212" height="1" alt=""></li>` : ''}
  <li role="none"><button type="button" role="menuitemradio" data-type="${t.id}" aria-checked="${t.id === 'venue'}">
    <span class="icon">${t.icon}</span><span class="label">${t.label}</span>
  </button></li>`).join('')}
</ul>`;

export class MapTypeMenu extends HTMLElement {
  static observedAttributes = ['open', 'selected'];

  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).append(document.importNode(template.content, true));
    this.$popover = this.shadowRoot.querySelector('.popover');
    const close = () => this.dispatchEvent(new CustomEvent('close', { bubbles: true, composed: true }));
    this.shadowRoot.querySelector('.backdrop').addEventListener('click', close);
    this.$popover.addEventListener('click', e => {
      const item = e.target.closest('button[data-type]');
      if (item) this.dispatchEvent(new CustomEvent('select', { bubbles: true, composed: true, detail: { type: item.dataset.type } }));
    });
    this.addEventListener('keydown', e => {
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const items = [...this.$popover.querySelectorAll('button')];
        const i = items.indexOf(this.shadowRoot.activeElement);
        items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus();
      }
    });
  }

  connectedCallback() { this.$popover.toggleAttribute('inert', !this.hasAttribute('open')); }

  attributeChangedCallback(name) {
    if (name === 'selected') {
      const selected = this.getAttribute('selected') || 'venue';
      for (const item of this.$popover.querySelectorAll('button[data-type]')) {
        item.setAttribute('aria-checked', String(item.dataset.type === selected));
      }
      return;
    }
    const open = this.hasAttribute('open');
    this.$popover.toggleAttribute('inert', !open);
    if (open) setTimeout(() => this.$popover.querySelector('[aria-checked="true"]')?.focus({ preventScroll: true }), 50);
  }
}

customElements.define('map-type-menu', MapTypeMenu);
