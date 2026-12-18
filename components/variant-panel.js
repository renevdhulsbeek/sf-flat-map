// <variant-panel> — the panel on the right of the page, outside the phone (not part of the Figma
// design). A dropdown picks the version of the prototype to show, with what it changes listed
// under it, and a switch shows or hides the header's map button. It opens on the right; the
// minimise button tucks it into a small tab at the edge, which opens it again.
//
// Properties:
//   variants   [{ id, name, changes: [string] }]
//
// Attributes:
//   selected     id of the version that's showing
//   map-switch   boolean; the map button is on
//   collapsed    boolean; the panel is minimised to the tab
//
// Events (bubble, composed):
//   variantchange   detail { id }        a version was picked in the dropdown
//   mapswitch       detail { on }        the map button switch was flipped
//   collapse        detail { collapsed } the panel was minimised or opened again

const chevron = `<svg width="8" height="13" viewBox="0 0 8 13" fill="none" aria-hidden="true"><path d="M1.5 1.5 6.5 6.5l-5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const sidebar = `<svg width="18" height="16" viewBox="0 0 18 16" fill="none" aria-hidden="true"><rect x="1" y="1" width="16" height="14" rx="3" stroke="currentColor" stroke-width="1.8"/><path d="M11.5 1v14" stroke="currentColor" stroke-width="1.8"/></svg>`;

const template = document.createElement('template');
template.innerHTML = `
<style>
  :host {
    position: fixed;
    top: 24px; right: 24px;
    z-index: 1500;
    color: var(--content-base-primary);
    font-family: var(--type-family-salesforce-sans), system-ui, sans-serif;
  }
  .panel {
    box-sizing: border-box;
    width: 304px;
    max-height: calc(100dvh - 48px);
    overflow-y: auto;
    padding: 20px;
    display: flex; flex-direction: column; gap: 20px;
    border-radius: 24px;
    background: rgba(245, 249, 255, 0.94);                /* as the sheets */
    border: 1px solid var(--surface-base-primary-default);
    box-shadow: 0 4px 24px 0 rgba(3, 45, 96, 0.16);
    -webkit-backdrop-filter: blur(12px);
    backdrop-filter: blur(12px);
    transform-origin: 100% 0;
    transition: opacity 200ms ease, transform 240ms cubic-bezier(0.2, 0.9, 0.2, 1), visibility 0s;
  }
  :host([collapsed]) .panel {
    opacity: 0; transform: translateX(16px) scale(0.96); visibility: hidden; pointer-events: none;
    transition: opacity 160ms ease, transform 200ms ease, visibility 0s 200ms;
  }
  .head { display: flex; align-items: center; gap: 8px; }
  h2 {
    flex: 1; margin: 0;
    font-family: var(--type-family-avant-garde-for-salesforce), system-ui, sans-serif;
    font-weight: var(--type-weight-semibold);
    font-size: 18px; line-height: normal;
  }
  h3 {
    margin: 0 0 8px;
    font-size: 13px; line-height: 16px;
    font-weight: var(--type-weight-semibold);
    text-transform: uppercase; letter-spacing: 0.4px;
    opacity: 0.6;
  }
  button { all: unset; box-sizing: border-box; cursor: pointer; }
  button:focus-visible, select:focus-visible, input:focus-visible {
    outline: 2px solid var(--border-accent-primary); outline-offset: 2px;
  }
  .minimise, .tab {
    width: 40px; height: 40px; flex: none;
    display: grid; place-items: center;
    border-radius: 99px;
    background: rgba(255, 255, 255, 0.4);
  }
  .minimise:active, .tab:active { transform: scale(0.92); }
  .field { display: block; }
  select {
    all: unset;
    box-sizing: border-box;
    width: 100%;
    padding: 13px 40px 13px 16px;                         /* 48px tall with the border */
    border-radius: 16px;
    background: #fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' fill='none'%3E%3Cpath d='M1.5 1.5 6 6l4.5-4.5' stroke='%23032d60' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") no-repeat right 16px center;
    border: 1px solid rgba(193, 208, 229, 0.8);
    font-size: 16px; line-height: 20px;
    font-weight: var(--type-weight-semibold);
    cursor: pointer;
  }
  ul { margin: 0; padding: 0 0 0 20px; display: flex; flex-direction: column; gap: 8px; }
  li { font-size: 14px; line-height: 20px; }
  li::marker { color: var(--content-accent-primary-default); }
  .toggle {
    display: flex; align-items: center; gap: 12px;
    padding-top: 16px;
    border-top: 1px solid rgba(193, 208, 229, 0.8);
    font-size: 15px; line-height: 20px;
    cursor: pointer;
  }
  .toggle span { flex: 1; }
  /* An iOS-style switch. */
  .toggle input {
    appearance: none; margin: 0; flex: none;
    position: relative;
    width: 51px; height: 31px;
    border-radius: 99px;
    background: rgba(120, 120, 128, 0.16);
    transition: background 200ms ease;
    cursor: pointer;
  }
  .toggle input::after {
    content: ''; position: absolute; top: 2px; left: 2px;
    width: 27px; height: 27px; border-radius: 50%;
    background: #fff;
    box-shadow: 0 3px 8px rgba(0, 0, 0, 0.15), 0 3px 1px rgba(0, 0, 0, 0.06);
    transition: transform 200ms ease;
  }
  .toggle input:checked { background: var(--content-accent-primary-default); }
  .toggle input:checked::after { transform: translateX(20px); }
  .tab {
    position: absolute; top: 0; right: 0;
    width: 48px; height: 48px;
    background: rgba(245, 249, 255, 0.94);
    border: 1px solid var(--surface-base-primary-default);
    box-shadow: 0 4px 24px 0 rgba(3, 45, 96, 0.16);
    opacity: 0; visibility: hidden; pointer-events: none;
    transition: opacity 160ms ease, visibility 0s 160ms;
  }
  :host([collapsed]) .tab { opacity: 1; visibility: visible; pointer-events: auto; transition: opacity 200ms ease 80ms; }
  @media (prefers-reduced-motion: reduce) { .panel, .tab { transition: none; } }
</style>
<aside class="panel" aria-label="Prototype versions">
  <div class="head">
    <h2>Prototype</h2>
    <button class="minimise" type="button" aria-label="Minimise panel">${chevron}</button>
  </div>
  <label class="field"><h3>Version</h3><select></select></label>
  <section><h3>Changes</h3><ul></ul></section>
  <label class="toggle"><span>Map switch button</span><input type="checkbox" role="switch"></label>
</aside>
<button class="tab" type="button" aria-label="Show prototype versions">${sidebar}</button>`;

export class VariantPanel extends HTMLElement {
  static observedAttributes = ['selected', 'map-switch', 'collapsed'];

  #variants = [];

  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).append(document.importNode(template.content, true));
    const $ = s => this.shadowRoot.querySelector(s);
    this.$select = $('select');
    this.$changes = $('ul');
    this.$switch = $('input');
    this.$panel = $('.panel');
    this.$select.addEventListener('change', () => this.#emit('variantchange', { id: this.$select.value }));
    this.$switch.addEventListener('change', () => {
      this.toggleAttribute('map-switch', this.$switch.checked);
      this.#emit('mapswitch', { on: this.$switch.checked });
    });
    const collapse = collapsed => {
      this.toggleAttribute('collapsed', collapsed);
      this.#emit('collapse', { collapsed });
      $(collapsed ? '.tab' : '.minimise').focus({ focusVisible: false });
    };
    $('.minimise').addEventListener('click', () => collapse(true));
    $('.tab').addEventListener('click', () => collapse(false));
  }

  set variants(list) {
    this.#variants = list ?? [];
    this.$select.replaceChildren(...this.#variants.map(v => new Option(v.name, v.id)));
    this.#render();
  }
  get variants() { return this.#variants; }

  attributeChangedCallback(name) {
    if (name === 'selected') this.#render();
    if (name === 'map-switch') this.$switch.checked = this.hasAttribute('map-switch');
    if (name === 'collapsed') this.$panel.toggleAttribute('inert', this.hasAttribute('collapsed'));
  }

  #render() {
    const v = this.#variants.find(x => x.id === this.getAttribute('selected'));
    if (!v) return;
    this.$select.value = v.id;
    this.$changes.replaceChildren(...(v.changes ?? []).map(text => {
      const li = document.createElement('li');
      li.textContent = text;
      return li;
    }));
  }

  #emit(type, detail) {
    this.dispatchEvent(new CustomEvent(type, { bubbles: true, composed: true, detail }));
  }
}

customElements.define('variant-panel', VariantPanel);
