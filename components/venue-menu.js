// <venue-menu> — the "Event menu" that lists the venues at this location (Figma node 1978:4137).
// Opens over the venue header when the chevron next to the venue name is tapped.
//
// Properties:
//   venues     [{ id, name }]
//
// Attributes:
//   selected   id of the current venue (blue location badge)
//   open       boolean; shows or hides the menu
//
// Events (bubble, composed):
//   select   detail { id }   a venue was tapped. The page updates the title and map and closes the menu.
//   close                    Escape or a tap outside the menu

import { locationFill } from './shared/icons.js';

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
  .menu {
    position: absolute;
    top: calc(var(--inset-top, 54px) + 54px);             /* 78 in the Figma frame, + 30 for the tour's mini player */
    left: 50%;
    width: min(332px, calc(100% - 70px));
    box-sizing: border-box;
    margin: 0;
    padding: var(--space-12) var(--space-16);
    list-style: none;
    border-radius: 32px;                                  /* no token */
    background: rgba(255, 255, 255, 0.8);                 /* no token: white at 80% */
    border: 1px solid rgba(255, 255, 255, 0.4);
    box-shadow: 0 4px 24px 0 rgba(3, 45, 96, 0.16);       /* no token */
    -webkit-backdrop-filter: blur(20px);
    backdrop-filter: blur(20px);
    transform-origin: 50% 0;
    transform: translateX(-50%) scale(0.92);
    opacity: 0;
    visibility: hidden;
    transition: transform 220ms cubic-bezier(0.2, 0.9, 0.2, 1), opacity 160ms ease, visibility 0s 220ms;
  }
  :host([open]) .menu {
    transform: translateX(-50%);
    opacity: 1;
    visibility: visible;
    transition: transform 220ms cubic-bezier(0.2, 0.9, 0.2, 1), opacity 160ms ease;
  }
  li { padding: 0 var(--space-4); }
  button {
    all: unset;
    box-sizing: border-box;
    width: 100%;
    height: 44px;
    display: flex; align-items: center;
    gap: 10px;                                            /* no token */
    cursor: pointer;
    color: var(--content-base-primary);
    font-family: var(--body-medium-family), system-ui, sans-serif;
    font-weight: var(--body-medium-weight);
    font-size: var(--body-medium-size);
    line-height: 20px;                                    /* menus/menu-items/title-line-height */
  }
  button:focus-visible { outline: 2px solid var(--border-accent-primary); outline-offset: 2px; border-radius: var(--radius-small); }
  .icon {
    width: 24px; height: 24px;
    flex: none;
    display: grid; place-items: center;
    border-radius: 24px;
  }
  [aria-checked="true"] .icon {
    background: var(--surface-accent-primary-default);
    color: var(--content-accent-on-accent);
  }
  .label { flex: 1 0 0; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  @media (prefers-reduced-motion: reduce) { .menu { transition: opacity 160ms ease, visibility 0s 160ms; } }
</style>
<div class="backdrop"></div>
<ul class="menu" role="menu" aria-label="Venues"></ul>`;

export class VenueMenu extends HTMLElement {
  static observedAttributes = ['selected', 'open'];

  #venues = [];

  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).append(document.importNode(template.content, true));
    this.$menu = this.shadowRoot.querySelector('.menu');
    this.shadowRoot.querySelector('.backdrop').addEventListener('click', () => this.#emit('close'));
    this.$menu.addEventListener('click', e => {
      const btn = e.target.closest('button[data-id]');
      if (btn) this.#emit('select', { id: btn.dataset.id });
    });
    this.addEventListener('keydown', e => {
      if (e.key === 'Escape') this.#emit('close');
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const items = [...this.$menu.querySelectorAll('button')];
        const i = items.indexOf(this.shadowRoot.activeElement);
        items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus();
      }
    });
  }

  set venues(list) { this.#venues = list ?? []; this.#render(); }
  get venues() { return this.#venues; }

  connectedCallback() { this.$menu.toggleAttribute('inert', !this.hasAttribute('open')); }

  attributeChangedCallback(name) {
    if (name === 'selected') this.#render();
    if (name === 'open') {
      const open = this.hasAttribute('open');
      this.$menu.toggleAttribute('inert', !open);
      if (open) setTimeout(() => this.$menu.querySelector('[aria-checked="true"]')?.focus({ preventScroll: true }), 50);
    }
  }

  #render() {
    const selected = this.getAttribute('selected');
    this.$menu.replaceChildren(...this.#venues.map(({ id, name }) => {
      const li = document.createElement('li');
      li.setAttribute('role', 'none');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.id = id;
      btn.setAttribute('role', 'menuitemradio');
      const active = id === selected;
      btn.setAttribute('aria-checked', String(active));
      // Active: 12pt white glyph on a blue badge. Inactive: 13pt navy glyph, no badge.
      btn.innerHTML = `<span class="icon">${locationFill(active ? 12 : 13)}</span><span class="label"></span>`;
      btn.querySelector('.label').textContent = name;
      li.append(btn);
      return li;
    }));
  }

  #emit(type, detail) {
    this.dispatchEvent(new CustomEvent(type, { bubbles: true, composed: true, detail }));
  }
}

customElements.define('venue-menu', VenueMenu);
