// <place-sheet> — the floating sheet on the interactive map, over the tab bar. Two uses:
//   - a place tapped on the map (Figma "Map - POI Detail", node 3380:83331): the place's name and
//     floor, a walking-time button, favourite and share buttons, and the next session there;
//   - My Agenda, from the quick link (Figma node 3436:94979): the same header, Nearby and Today
//     pills, and the agenda's session cards, each with a favourite button.
//
// Properties:
//   place    { name, level, walk, upcoming? }: walk in minutes; upcoming { badge, title, details }
//   agenda   { level, sessions: [{ badge, title, details, nearby?, today? }] }: shows My Agenda
//   venue    venue name, shown before the level ("Javits Center - North, Level 4")
//
// Attributes:
//   open    boolean; slides the sheet in or out
//
// Events (bubble, composed):
//   close   X button, Escape, or swipe down on the handle
//
// The walking-time, favourite and share buttons don't do anything yet. "Add to agenda" toggles to
// "Added" (Figma Toggle button, Selected state). On My Agenda the pills switch between the sessions
// near you and today's (Today first, as in Figma). There's no backdrop: the map stays usable.

import { xmark, heartFill, figureWalk, squareArrowUp, bookmarkFill, checkmark } from './shared/icons.js';
import { attachSheetDrag } from './shared/sheet-drag.js';
import { attachScrollbar } from './shared/scrollbar.js';

const HANDLE = new URL('../assets/drawer-handle.svg', import.meta.url).href;
const PLUS = new URL('../assets/interactive/add-to-agenda.svg', import.meta.url).href;

const template = document.createElement('template');
template.innerHTML = `
<style>
  :host {
    position: absolute;
    left: 8px; right: 8px;
    bottom: calc(8px + var(--inset-bottom, 0px));
    z-index: 9;
    pointer-events: none;
  }
  .sheet {
    position: relative;
    box-sizing: border-box;
    /* Concentric with the screen's corners: the sheet sits 8px in, so 8px less radius (55 - 8 = 47).
       On a phone the frame's radius is 0, but the display's corners are still about 55. */
    border-radius: calc(var(--screen-radius, 55px) - 8px);
    background: rgba(245, 249, 255, 0.94);                /* no token: #f5f9ff at 94% */
    border: 1px solid var(--surface-base-primary-default);
    box-shadow: 0 4px 24px 0 rgba(3, 45, 96, 0.28);       /* no token */
    -webkit-backdrop-filter: blur(12px);
    backdrop-filter: blur(12px);
    overflow: hidden;
    transform: translateY(calc(100% + 48px));
    transition: transform 320ms cubic-bezier(0.2, 0.9, 0.2, 1);
    will-change: transform;
  }
  :host([open]) .sheet { transform: translateY(var(--drag, 0px)); pointer-events: auto; }
  .sheet.dragging { transition: none; }
  /* With an upcoming session the sheet is 352px tall (Figma) and the rest scrolls. */
  .sheet.tall { height: 352px; }
  .scroll {
    box-sizing: border-box;
    height: 100%;
    padding: 19px;                                        /* 20 minus the 1px border */
    display: flex; flex-direction: column; gap: var(--space-24);
    overflow-y: auto;
    overscroll-behavior: contain;
    scrollbar-width: none;
  }
  .scroll::-webkit-scrollbar { display: none; }
  .handle {
    position: absolute; left: 0; right: 0; top: 0;
    height: 24px;
    z-index: 1;
    touch-action: none;
    cursor: grab;
  }
  .handle img { position: absolute; left: 50%; top: 5.5px; transform: translateX(-50%); }
  .top { display: flex; flex-direction: column; gap: var(--space-24); }
  /* The title sits level with the close button; the venue and level go under both (Figma 3380:83441). */
  .head { display: flex; flex-direction: column; color: var(--content-base-primary); }
  .title-row { display: flex; align-items: center; gap: 10px; }
  h2 {
    flex: 1 0 0; min-width: 0;
    margin: 0;
    font-family: var(--type-family-avant-garde-for-salesforce), system-ui, sans-serif;
    font-weight: var(--type-weight-semibold);
    font-size: 20px;                                      /* no token: Avant Garde Demi 20 */
    line-height: normal;
  }
  .where {
    margin: 0;
    font-family: var(--type-family-salesforce-sans), system-ui, sans-serif;
    font-size: 14px;                                      /* no token: Salesforce Sans Regular 14 */
    line-height: normal;
  }
  /* Frosted round buttons: the close button, and the favourite and share buttons. */
  .glass {
    all: unset;
    box-sizing: border-box;
    height: 40px;
    display: grid; place-items: center;
    border-radius: 40px;
    background: rgba(255, 255, 255, 0.4);                 /* no token: white at 40% */
    border: 1px solid rgba(255, 255, 255, 0.4);
    box-shadow: 0 2px 8px 0 var(--elevation-2-2-color);
    -webkit-backdrop-filter: blur(12px);
    backdrop-filter: blur(12px);
    color: #33373d;                                       /* no token: Figma fill */
    cursor: pointer;
  }
  .close { width: 40px; flex: none; }
  .actions { display: flex; gap: var(--space-8); padding: 1px 0; }
  .actions .glass { flex: 1 0 0; }
  .favourite { color: #f3367e; }                          /* no token: Figma fill */
  .favourite svg { width: 17px; height: 16px; }
  .walk {
    all: unset;
    box-sizing: border-box;
    height: 44px;
    display: flex; align-items: center; justify-content: center; gap: 6px;
    padding: 8px 12px;
    border-radius: 40px;
    background: var(--content-accent-primary-default);
    color: #fefeff;                                       /* no token: Figma fill */
    font-family: var(--type-family-salesforce-sans), system-ui, sans-serif;
    font-weight: var(--type-weight-semibold);
    font-size: 15px;                                      /* no token: Salesforce Sans Semibold 15 */
    letter-spacing: -0.2px;
    cursor: pointer;
  }
  .glass:focus-visible, .walk:focus-visible, .toggle:focus-visible { outline: 2px solid var(--border-accent-primary); outline-offset: 2px; }
  .glass:active, .walk:active { transform: scale(0.97); }
  .upcoming { display: flex; flex-direction: column; gap: var(--space-12); }
  .upcoming[hidden] { display: none; }
  h3 {
    margin: 0;
    color: var(--content-base-primary);
    font-family: var(--type-family-avant-garde-for-salesforce), system-ui, sans-serif;
    font-weight: var(--type-weight-semibold);
    font-size: 16px;                                      /* no token: Avant Garde Demi 16 */
    line-height: normal;
  }
  /* Card / Entity */
  .card {
    display: flex; flex-direction: column; gap: var(--space-16);
    padding: var(--space-16);
    border-radius: var(--radius-x-large);
    background: var(--surface-base-primary-default);
    box-shadow: var(--elevation-1-1-x) var(--elevation-1-1-y) var(--elevation-1-1-blur) var(--elevation-1-1-spread) var(--elevation-1-1-color);
  }
  .info { display: flex; flex-direction: column; gap: var(--space-8); color: var(--content-base-primary); }
  .badge {
    align-self: flex-start;
    height: 20px;
    display: flex; align-items: center;
    padding: 0 var(--space-8);
    border-radius: var(--radius-full);
    background: var(--background-overlay-tertiary);
    color: var(--content-brand-on-brand);
    font-family: var(--type-family-salesforce-sans), system-ui, sans-serif;
    font-weight: var(--type-weight-bold);
    font-size: 12px;                                      /* caption/medium-bold */
    line-height: 18px;
  }
  .meta { display: flex; flex-direction: column; gap: var(--space-4); }
  .meta h4, .meta p { margin: 0; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; }
  .meta h4 {
    font-family: var(--type-family-avant-garde-for-salesforce), system-ui, sans-serif;
    font-weight: var(--type-weight-semibold);
    font-size: 16px;                                      /* no token: Avant Garde Demi 16/24 */
    line-height: 24px;
  }
  .meta p {
    font-family: var(--type-family-salesforce-sans), system-ui, sans-serif;
    font-size: 14px;                                      /* body/small */
    line-height: 20px;
  }
  .card-actions { display: flex; align-items: center; gap: var(--space-8); }
  /* Toggle button, S, White flat */
  .toggle {
    all: unset;
    box-sizing: border-box;
    height: 36px;
    display: flex; align-items: center;
    padding: 0 11px;                                      /* 12 minus the 1px border */
    border-radius: var(--radius-full);
    background: var(--surface-base-primary-default);
    border: 1px solid var(--border-base-primary);
    color: var(--content-base-primary);
    cursor: pointer;
  }
  .toggle .icon { width: 20px; height: 20px; display: grid; place-items: center; color: var(--content-accent-primary-default); }
  .toggle .text {
    padding: 0 var(--space-8);
    font-family: var(--type-family-salesforce-sans), system-ui, sans-serif;
    font-weight: var(--type-weight-bold);
    font-size: 14px;                                      /* action/medium */
    line-height: 20px;
    letter-spacing: -0.2px;
  }
  .toggle[aria-pressed="true"] .text { color: var(--content-accent-primary-default); }
  /* My Agenda: the Nearby and Today pills; the current one is blue. */
  .tabs { display: none; gap: var(--space-8); }
  .sheet.agenda .tabs { display: flex; }
  .sheet.agenda :is(.walk, .actions, .upcoming h3) { display: none; }
  .tab {
    all: unset;
    box-sizing: border-box;
    padding: 7px 15px;                                    /* 8/16 minus the 1px border */
    border-radius: 99px;
    background: rgba(255, 255, 255, 0.8);                 /* no token: white at 80% */
    border: 1px solid rgba(255, 255, 255, 0.8);
    box-shadow: 0 1px 4px 0 rgba(3, 45, 96, 0.24);        /* no token */
    color: var(--content-accent-primary-default);
    font-family: var(--type-family-salesforce-sans), system-ui, sans-serif;
    font-weight: var(--type-weight-semibold);
    font-size: 15px;                                      /* no token: Salesforce Sans Semibold 15 */
    line-height: normal;
    cursor: pointer;
  }
  .tab[aria-selected="true"] {
    background: var(--content-accent-primary-default);
    border-color: var(--content-accent-primary-default);
    color: var(--content-brand-on-brand);
  }
  .tab:focus-visible { outline: 2px solid var(--border-accent-primary); outline-offset: 2px; }
  .cards { display: flex; flex-direction: column; gap: var(--space-12); }
  .empty {
    margin: 0;
    color: var(--content-base-primary);
    font-family: var(--type-family-salesforce-sans), system-ui, sans-serif;
    font-size: 14px;
    line-height: 20px;
  }
  /* The agenda cards' favourite: a white 36px circle with a pink heart. */
  .fav {
    all: unset;
    margin-left: auto;
    box-sizing: border-box;
    width: 36px; height: 36px; flex: none;
    display: grid; place-items: center;
    border-radius: 99px;
    background: var(--surface-base-primary-default);
    border: 1px solid var(--border-base-primary);
    color: #f3367e;                                       /* no token: Figma fill */
    cursor: pointer;
  }
  .fav svg { width: 16px; height: 15px; }
  .fav:focus-visible { outline: 2px solid var(--border-accent-primary); outline-offset: 2px; }
  .bookmark {
    margin-left: auto;
    width: 28px; height: 28px; flex: none;
    display: grid; place-items: center;
    border-radius: 99px;
    background: #f38436;                                  /* no token: Figma fill */
    color: #fff;
  }
</style>
<section class="sheet" role="dialog" aria-modal="false" aria-labelledby="name">
  <div class="handle"><img src="${HANDLE}" width="40" height="3" alt=""></div>
  <div class="scroll">
    <div class="top">
      <div class="head">
        <div class="title-row"><h2 id="name"></h2><button class="glass close" type="button" aria-label="Close">${xmark}</button></div>
        <p class="where"></p>
      </div>
      <button class="walk" type="button"><span aria-hidden="true">${figureWalk}</span><span class="minutes"></span></button>
      <div class="actions">
        <button class="glass favourite" type="button" aria-label="Favourite">${heartFill}</button>
        <button class="glass" type="button" aria-label="Share">${squareArrowUp}</button>
      </div>
      <div class="tabs" role="tablist" aria-label="Agenda">
        <button class="tab" type="button" role="tab" data-tab="nearby" aria-selected="false">Nearby</button>
        <button class="tab" type="button" role="tab" data-tab="today" aria-selected="true">Today</button>
      </div>
    </div>
    <div class="upcoming" hidden>
      <h3>Upcoming</h3>
      <div class="cards"></div>
    </div>
  </div>
</section>`;

// "Add to agenda" (Toggle button): off shows a plus, on a check and "Added" in blue.
function setAdded(toggle, added) {
  toggle.setAttribute('aria-pressed', String(added));
  toggle.querySelector('.icon').innerHTML = added ? checkmark : `<img src="${PLUS}" width="20" height="20" alt="">`;
  toggle.querySelector('.text').textContent = added ? 'Added' : 'Add to agenda';
}

// Card / Entity for a session: badge, title, details, and "Add to agenda". On the right, the
// place sheet's orange bookmark or the agenda's favourite button.
function card({ badge, title, details }, trailing) {
  const el = document.createElement('article');
  el.className = 'card';
  el.innerHTML = `
    <div class="info">
      <span class="badge"></span>
      <div class="meta"><h4></h4><p></p></div>
    </div>
    <div class="card-actions">
      <button class="toggle" type="button" aria-pressed="false"><span class="icon"></span><span class="text"></span></button>
      ${trailing === 'favourite'
        ? `<button class="fav" type="button" aria-label="Favourite">${heartFill}</button>`
        : `<span class="bookmark" aria-hidden="true">${bookmarkFill}</span>`}
    </div>`;
  el.querySelector('.badge').textContent = badge;
  el.querySelector('h4').textContent = title;
  el.querySelector('.meta p').textContent = details;
  setAdded(el.querySelector('.toggle'), false);
  return el;
}

export class PlaceSheet extends HTMLElement {
  static observedAttributes = ['open'];
  #place = null;
  #agenda = null;
  #tab = 'today';
  #venue = '';

  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).append(document.importNode(template.content, true));
    const $ = s => this.shadowRoot.querySelector(s);
    this.$ = $;
    this.$sheet = $('.sheet');
    $('.close').addEventListener('click', () => this.#emit('close'));
    this.addEventListener('keydown', e => { if (e.key === 'Escape') this.#emit('close'); });
    attachSheetDrag($('.handle'), this.$sheet, () => this.#emit('close'));
    attachScrollbar($('.scroll'), { bottom: 24 });
    $('.cards').addEventListener('click', e => {
      const t = e.target.closest('.toggle');
      if (t) setAdded(t, t.getAttribute('aria-pressed') !== 'true');
    });
    $('.tabs').addEventListener('click', e => {
      const tab = e.target.closest('[data-tab]');
      if (tab) { this.#tab = tab.dataset.tab; this.#render(); }
    });
  }

  set venue(name) { this.#venue = name ?? ''; this.#render(); }

  set place(place) {
    this.#place = place;
    this.#agenda = null;
    this.$('.scroll').scrollTop = 0;
    this.#render();
  }

  set agenda(agenda) {
    this.#agenda = agenda;
    this.#place = null;
    this.#tab = 'today';
    this.$('.scroll').scrollTop = 0;
    this.#render();
  }

  connectedCallback() { this.attributeChangedCallback(); }

  attributeChangedCallback() {
    const open = this.hasAttribute('open');
    this.$sheet.toggleAttribute('inert', !open);
    if (open) setTimeout(() => this.$('.close').focus({ preventScroll: true, focusVisible: false }), 50);
  }

  #render() {
    const p = this.#place, a = this.#agenda;
    if (!p && !a) return;
    const $ = this.$;
    const level = (p ?? a).level;
    this.$sheet.classList.toggle('agenda', !!a);
    $('h2').textContent = p ? p.name : 'My Agenda';
    $('.where').textContent = [this.#venue, level != null && `Level ${level}`].filter(Boolean).join(', ');
    if (a) {
      for (const t of this.shadowRoot.querySelectorAll('.tab')) t.setAttribute('aria-selected', String(t.dataset.tab === this.#tab));
      const sessions = (a.sessions ?? []).filter(s => s[this.#tab]);
      $('.upcoming').hidden = false;
      this.$sheet.classList.add('tall');
      $('.cards').replaceChildren(...(sessions.length ? sessions.map(s => card(s, 'favourite'))
        : [Object.assign(document.createElement('p'), { className: 'empty', textContent: this.#tab === 'today' ? 'Nothing on your agenda today.' : 'Nothing on your agenda nearby.' })]));
      return;
    }
    $('.minutes').textContent = `${p.walk} min${p.walk === 1 ? '' : 's'}`;
    $('.walk').setAttribute('aria-label', `Walk there: ${$('.minutes').textContent}`);
    const u = p.upcoming;
    $('.upcoming').hidden = !u;
    this.$sheet.classList.toggle('tall', !!u);
    $('.cards').replaceChildren(...(u ? [card(u, 'bookmark')] : []));
  }

  #emit(type) { this.dispatchEvent(new CustomEvent(type, { bubbles: true, composed: true })); }
}

customElements.define('place-sheet', PlaceSheet);
