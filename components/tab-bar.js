// <tab-bar> — the floating navigation bar (Figma node 3380:84652). Static in this prototype:
// Maps is the active tab, the others don't navigate.

import { mapSymbol } from './shared/icons.js';

const icon = name => new URL(`../assets/nav-${name}.svg`, import.meta.url).href;

// Native icon sizes from the Figma export; each sits in a 20 × 20 slot. Maps uses the SF Symbol
// map, drawn by a stand-in.
const TABS = [
  { id: 'home', label: 'Home', w: 19.8333, h: 17.3973 },
  { id: 'agenda', label: 'Agenda', w: 20, h: 20 },
  { id: 'agentforce', label: 'Ask Agentforce', w: 21.818, h: 20 },
  { id: 'explore', label: 'Explore', w: 20, h: 20 },
  { id: 'map', label: 'Maps', symbol: mapSymbol },
];

const template = document.createElement('template');
template.innerHTML = `
<style>
  :host { display: block; }
  nav {
    box-sizing: border-box;
    width: 338px;
    max-width: calc(100vw - 32px);
    height: 64px;
    padding: var(--space-8);
    margin: 0 auto;
    display: flex; align-items: center;
    border-radius: 32px;
    background: rgba(241, 246, 253, 0.94);                /* no token: screen fill at 94% */
    border: 1px solid rgba(255, 255, 255, 0.4);
    box-shadow: 0 4px 16px 0 rgba(3, 45, 96, 0.24);        /* no token */
    -webkit-backdrop-filter: blur(20px);
    backdrop-filter: blur(20px);
  }
  a {
    flex: 1 0 0;
    min-width: 0;
    align-self: stretch;
    display: flex; flex-direction: column;
    align-items: center; justify-content: center;
    gap: 6px;                                             /* no token */
    padding: var(--space-4) var(--space-8);
    border-radius: 25px;
    text-decoration: none;
    color: var(--content-base-primary);
    font-family: -apple-system, 'SF Pro Text', system-ui, sans-serif;   /* SF Pro in Figma */
    font-weight: 510;
    font-size: 11px;
    letter-spacing: -0.2px;
    white-space: nowrap;
  }
  a.agentforce { flex: none; padding: 0; }
  a[aria-current="page"] { color: var(--content-accent-primary-default); }
  .slot { width: 20px; height: 20px; display: grid; place-items: center; }
  .slot img { display: block; }
  a:focus-visible { outline: 2px solid var(--border-accent-primary); outline-offset: -2px; }
</style>
<nav aria-label="Main">
  ${TABS.map(t => `
  <a href="#${t.id}" class="${t.id}"${t.id === 'map' ? ' aria-current="page"' : ''}>
    <span class="slot">${t.symbol ?? `<img src="${icon(t.id)}" width="${t.w}" height="${t.h}" alt="">`}</span>${t.label}
  </a>`).join('')}
</nav>`;

export class TabBar extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).append(document.importNode(template.content, true));
    this.shadowRoot.querySelector('nav').addEventListener('click', e => e.preventDefault());
  }
}

customElements.define('tab-bar', TabBar);
