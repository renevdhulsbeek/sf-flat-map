// <place-sheet> — the floating sheet on the interactive map, over the tab bar. Two uses:
//   - a place tapped on the map (Figma "Map - POI Detail", node 3380:83331): the place's name and
//     floor, a walking-time button, favourite and share buttons, and the next session there;
//   - My Agenda, from the quick link (Figma node 3436:94979): the same header, Nearby and Today
//     pills, and the agenda's session cards, each with a favourite button.
//
// Properties:
//   place    { name, level, walk, upcoming? }: walk in minutes; upcoming { badge, title, details }
//   agenda   { level, sessions: [{ badge, title, details, nearby?, today? }] }: shows My Agenda
//   venue    venue name, shown before the level ("Javits Center North, Level 4")
//
// Attributes:
//   open       boolean; slides the sheet in or out
//   expanded   boolean, set by the sheet: dragged up to full size (Figma "Map - POI Full sheet",
//              3439:95124): full width, 64px from the top, over a light scrim
//   minimized  boolean, set by the sheet: dragged down to its lowest height, 168px (Figma "Map - POI
//              Detail minimized", 3380:83504)
//
// Getters:
//   sheetTop   the sheet's top in px from the top of the screen, when it's up and not expanded
//
// Drag the handle and the sheet follows the finger, between 168px and full size (growing to the full
// screen width on the way up). Let go and it settles on the nearest of three heights: minimal
// (168px), the floating card, or full; a flick goes on to the next one. Dragging below the minimal
// height closes it. A tap on the scrim brings it back to the card.
//
// Events (bubble, composed):
//   close   X button, Escape, or swipe down on the handle
//   sessionselect {place}   a My Agenda card was tapped (anywhere but its buttons): show that place
//
// The walking-time, favourite and share buttons don't do anything yet. "Add to agenda" toggles to
// "Added" (Figma Toggle button, Selected state). On My Agenda the pills switch between the sessions
// near you and today's (Today first, as in Figma). There's no backdrop: the map stays usable.

import { closeButtonStyles } from './shared/close-button.js';
import { xmark, heartFill, figureWalk, squareArrowUp } from './shared/icons.js';
import { attachScrollbar } from './shared/scrollbar.js';

// The sheet's lowest resting height: title, venue and the walking-time button (Figma 3380:83504).
const MIN_HEIGHT = 168;
const HANDLE = new URL('../assets/drawer-handle.svg', import.meta.url).href;
const PLUS = new URL('../assets/interactive/add-to-agenda.svg', import.meta.url).href;
const CHECK = new URL('../assets/interactive/added-check.svg', import.meta.url).href;

const template = document.createElement('template');
template.innerHTML = `
<style>
  /* The host covers the screen (for the scrim) but lets taps through; the sheet sits at the bottom.
     --p runs from 0 (floating card, 8px in) to 1 (full sheet): set while dragging and on snapping. */
  :host {
    --p: 0;
    --r: calc(var(--screen-radius, 55px) - 8px);
    position: absolute;
    inset: 0;
    z-index: 9;
    pointer-events: none;
  }
  .scrim {
    position: absolute; inset: 0;
    background: rgba(3, 45, 96, 0.16);                    /* no token: Figma scrim */
    opacity: var(--p);
    transition: opacity 320ms ease;
  }
  :host([open][expanded]) .scrim { pointer-events: auto; }
  :host(:not([open])) .scrim { opacity: 0; }
  .sheet {
    position: absolute;
    left: calc(8px * (1 - var(--p)));
    right: calc(8px * (1 - var(--p)));
    bottom: calc(8px * (1 - var(--p)));                  /* 8px from the display's edge, home bar or not */
    box-sizing: border-box;
    /* Floating: concentric with the screen's corners, 8px in, so 8px less radius (55 - 8 = 47; on a
       phone the frame has no radius, but the display's corners are still about 55). Full: 40px at
       the top (Figma), the screen's own at the bottom. */
    border-radius: calc(var(--r) + (40px - var(--r)) * var(--p)) calc(var(--r) + (40px - var(--r)) * var(--p))
      calc(var(--r) + 8px * var(--p)) calc(var(--r) + 8px * var(--p));
    background: rgba(245, 249, 255, 0.94);                /* no token: #f5f9ff at 94% */
    border: 1px solid var(--surface-base-primary-default);
    box-shadow: 0 4px 24px 0 rgba(3, 45, 96, 0.28);       /* no token */
    -webkit-backdrop-filter: blur(12px);
    backdrop-filter: blur(12px);
    overflow: hidden;
    transform: translateY(calc(100% + 48px));
    --ease: 320ms cubic-bezier(0.2, 0.9, 0.2, 1);
    transition: transform var(--ease), left var(--ease), right var(--ease), bottom var(--ease), height var(--ease), border-radius var(--ease);
    will-change: transform;
  }
  :host([open]) .sheet { transform: translateY(var(--drag, 0px)); pointer-events: auto; }
  :host(.dragging) :is(.sheet, .scrim) { transition: none; }
  /* With an upcoming session the sheet is 352px tall (Figma) and the rest scrolls. */
  .sheet.tall { height: 352px; }
  .scroll {
    box-sizing: border-box;
    height: 100%;
    padding: 19px;                                        /* 20 minus the 1px border */
    padding-bottom: calc(19px + var(--inset-bottom, 0px) * var(--p));   /* full size: clear the home bar */
    display: flex; flex-direction: column; gap: var(--space-24);
    overflow-y: auto;
    overscroll-behavior: contain;
    scrollbar-width: none;
  }
  .scroll::-webkit-scrollbar { display: none; }
  /* The previous place's content, fading out over the new one (see #swap). */
  .ghost { position: absolute; left: 0; right: 0; top: 0; pointer-events: none; }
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
    font-size: 20px;                                      /* no token: Avant Garde Demi 20 (all sheet titles at 20, on request) */
    line-height: normal;
  }
  .where {
    margin: 0;
    font-family: var(--type-family-salesforce-sans), system-ui, sans-serif;
    font-size: 15px;                                      /* no token: Salesforce Sans Regular 15 (14 in Figma, changed on request) */
    line-height: normal;
  }
  /* Frosted round buttons: the favourite and share buttons (the close button is the shared one). */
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
${closeButtonStyles}
  .actions { display: flex; gap: var(--space-8); padding: 1px 0; }
  .actions .glass { flex: 1 0 0; }
  .favourite { color: #f3367e; }                          /* no token: Figma fill */
  .favourite svg { width: 17px; height: 16px; }
  .walk {
    all: unset;
    box-sizing: border-box;
    height: 44px;
    display: flex; align-items: center; justify-content: center; gap: 8px;    /* icon to minutes (6 in Figma, changed on request) */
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
  .walk > span[aria-hidden] { display: grid; place-items: center; }   /* the walking figure, centred on the minutes */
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
    position: relative;
    display: flex; flex-direction: column; gap: var(--space-16);
    padding: var(--space-16);
    border-radius: var(--radius-x-large);
    background: var(--surface-base-primary-default);
    box-shadow: var(--elevation-1-1-x) var(--elevation-1-1-y) var(--elevation-1-1-blur) var(--elevation-1-1-spread) var(--elevation-1-1-color);
  }
  /* A My Agenda card opens its place: the title's button stretches over the whole card, with the
     card's own buttons above it. */
  .open { all: unset; cursor: pointer; }
  .open::after { content: ''; position: absolute; inset: 0; border-radius: inherit; }
  .card:has(.open) { cursor: pointer; }
  .card:has(.open:focus-visible) { outline: 2px solid var(--border-accent-primary); outline-offset: 2px; }
  .card .card-actions > * { position: relative; z-index: 1; }   /* beats .toggle's all: unset */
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
    line-height: 22px;                                    /* about 160% */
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
  /* Selected (Figma 3439:95282): light blue fill, no outline, check and blue label. */
  .toggle[aria-pressed="true"] { background: var(--surface-base-secondary); border-color: var(--surface-base-secondary); }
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
    color: var(--content-base-primary);                   /* #032d60; Figma has blue, changed on request */
    font-family: var(--type-family-salesforce-sans), system-ui, sans-serif;
    font-weight: var(--type-weight-semibold);
    font-size: 15px;                                      /* no token: Salesforce Sans Semibold 15 */
    line-height: normal;
    cursor: pointer;
  }
  .tab[aria-pressed="true"] {
    background: var(--content-accent-primary-default);
    border-color: var(--content-accent-primary-default);
    color: var(--content-brand-on-brand);
  }
  .tab:focus-visible { outline: 2px solid var(--border-accent-primary); outline-offset: 2px; }
  .cards { display: flex; flex-direction: column; gap: var(--space-24); }   /* 24 between cards (Figma 3439:95124) */
  .empty {
    margin: 0;
    color: var(--content-base-primary);
    font-family: var(--type-family-salesforce-sans), system-ui, sans-serif;
    font-size: 14px;
    line-height: 20px;
  }
  /* Every card's favourite (Figma 3436:95078): a white 36px circle, light blue outline, pink heart. */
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
  /* Phone: the sheet starts 10px under iOS's own status bar, so its shadow filled that gap and
     stopped at the bar's edge, and Safari lets a backdrop blur bleed past rounded edges: both read
     as a haze over the rim. Over a scrim it needs neither: no shadow, no blur, the fill opaque. */
  @media (max-width: 500px), (hover: none) and (pointer: coarse) { :host([expanded]) .sheet { box-shadow: none; -webkit-backdrop-filter: none; backdrop-filter: none; background: rgb(245, 249, 255); }   /* full height, over its scrim; the floating card keeps them */ }
</style>
<div class="scrim"></div>
<section class="sheet" role="dialog" aria-modal="false" aria-labelledby="name">
  <div class="handle"><img src="${HANDLE}" width="40" height="3" alt=""></div>
  <div class="scroll">
    <div class="top">
      <div class="head">
        <div class="title-row"><h2 id="name"></h2><button class="close" type="button" aria-label="Close">${xmark}</button></div>
        <p class="where"></p>
      </div>
      <button class="walk" type="button"><span aria-hidden="true">${figureWalk}</span><span class="minutes"></span></button>
      <div class="actions">
        <button class="glass favourite" type="button" aria-label="Favourite">${heartFill}</button>
        <button class="glass" type="button" aria-label="Share">${squareArrowUp}</button>
      </div>
      <div class="tabs" role="group" aria-label="Filter agenda">
        <button class="tab" type="button" data-tab="nearby" aria-pressed="false">Nearby</button>
        <button class="tab" type="button" data-tab="today" aria-pressed="true">Today</button>
      </div>
    </div>
    <div class="upcoming" hidden>
      <h3>Upcoming</h3>
      <div class="cards"></div>
    </div>
  </div>
</section>`;

// "Add to agenda" (Toggle button, Figma 1978:3370): off is white with a plus; on (Selected) is light
// blue with a check and a blue label. The label stays "Add to agenda" on My Agenda's cards (Figma
// 3439:95282) and reads "Added" on a place's card.
function setAdded(toggle, added) {
  toggle.setAttribute('aria-pressed', String(added));
  toggle.querySelector('.icon').innerHTML = `<img src="${added ? CHECK : PLUS}" width="20" height="20" alt="">`;
  toggle.querySelector('.text').textContent = added && !toggle.dataset.keepLabel ? 'Added' : 'Add to agenda';
}

// Card / Entity for a session: badge, title, details, and "Add to agenda". On the right, the
// favourite button (on a place's card it replaced the orange bookmark).
function card({ badge, title, details, place }, onAgenda) {
  const el = document.createElement('article');
  el.className = 'card';
  el.innerHTML = `
    <div class="info">
      <span class="badge"></span>
      <div class="meta"><h4></h4><p></p></div>
    </div>
    <div class="card-actions">
      <button class="toggle" type="button" aria-pressed="false"><span class="icon"></span><span class="text"></span></button>
      <button class="fav" type="button" aria-label="Favourite">${heartFill}</button>
    </div>`;
  el.querySelector('.badge').textContent = badge;
  const h4 = el.querySelector('h4');
  if (place && onAgenda) {
    const open = Object.assign(document.createElement('button'), { type: 'button', className: 'open', textContent: title });
    open.dataset.place = place;
    h4.append(open);
  } else h4.textContent = title;
  el.querySelector('.meta p').textContent = details;
  // Sessions on My Agenda are already added.
  const toggle = el.querySelector('.toggle');
  if (onAgenda) toggle.dataset.keepLabel = 'true';
  setAdded(toggle, onAgenda);
  return el;
}

export class PlaceSheet extends HTMLElement {
  static observedAttributes = ['open'];
  #place = null;
  #agenda = null;
  // The agenda's filter pills are toggles that combine: a session shows when it matches every pill
  // that's on; with both off, all sessions show.
  #filters = new Set(['today']);
  #venue = '';

  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).append(document.importNode(template.content, true));
    const $ = s => this.shadowRoot.querySelector(s);
    this.$ = $;
    this.$sheet = $('.sheet');
    $('.close').addEventListener('click', () => this.#emit('close'));
    this.addEventListener('keydown', e => { if (e.key === 'Escape') this.#emit('close'); });
    this.#attachDrag($('.handle'));
    $('.scrim').addEventListener('click', () => this.#snap('card'));
    attachScrollbar($('.scroll'), { bottom: 24 });
    $('.cards').addEventListener('click', e => {
      const t = e.target.closest('.toggle');
      if (t) { setAdded(t, t.getAttribute('aria-pressed') !== 'true'); return; }
      const open = e.target.closest('.open');
      if (open) this.dispatchEvent(new CustomEvent('sessionselect', { bubbles: true, composed: true, detail: { place: open.dataset.place } }));
    });
    $('.tabs').addEventListener('click', e => {
      const tab = e.target.closest('[data-tab]');
      if (!tab) return;
      const f = tab.dataset.tab;
      if (!this.#filters.delete(f)) this.#filters.add(f);
      this.#render();
    });
  }

  set venue(name) { this.#venue = name ?? ''; this.#render(); }

  // Where the sheet's top will be once it has settled (it may still be changing height).
  get sheetTop() {
    const s = this.$sheet;
    return s.offsetTop + (this.#target == null ? 0 : s.offsetHeight - this.#target);
  }

  set place(place) {
    this.#swap(() => { this.#place = place; this.#agenda = null; this.#render(); });
  }

  set agenda(agenda) {
    this.#swap(() => { this.#agenda = agenda; this.#place = null; this.#filters = new Set(['today']); this.#render(); });
  }

  #target = null;   // the height the sheet is animating to while it swaps content

  // Show new content. Closed: start over as the floating card. Open (tapping from one POI to the
  // next): cross-fade the old content into the new, keep the sheet's size (minimal or full), and as
  // the card glide to the new content's height.
  #swap(apply) {
    const sheet = this.$sheet, scroll = this.$('.scroll');
    for (const g of sheet.querySelectorAll('.ghost')) g.remove();
    if (!this.hasAttribute('open') || !(this.#place || this.#agenda)) {
      this.#reset();
      scroll.scrollTop = 0;
      apply();
      return;
    }
    const ghost = scroll.cloneNode(true);
    ghost.classList.add('ghost');
    for (const el of ghost.querySelectorAll('[id]')) el.removeAttribute('id');
    ghost.inert = true;
    ghost.setAttribute('aria-hidden', 'true');
    ghost.style.height = `${scroll.offsetHeight}px`;
    sheet.append(ghost);
    ghost.scrollTop = scroll.scrollTop;

    const from = sheet.offsetHeight;
    scroll.scrollTop = 0;
    apply();
    if (this.#size === 'card') {
      // Measure the new card's height without animating, then glide there from the old one.
      sheet.style.transition = 'none';
      sheet.style.removeProperty('height');
      const to = sheet.offsetHeight;
      if (to !== from) {
        sheet.style.height = `${from}px`;
        sheet.offsetHeight;
        sheet.style.removeProperty('transition');
        this.#target = to;
        sheet.style.height = `${to}px`;
        const done = e => {
          if (e && e.propertyName !== 'height') return;
          sheet.removeEventListener('transitionend', done);
          if (this.#target !== to) return;               // a newer swap took over
          this.#target = null;
          if (this.#size === 'card') sheet.style.removeProperty('height');
        };
        sheet.addEventListener('transitionend', done);
      } else sheet.style.removeProperty('transition');
    }
    const fade = { duration: 240, easing: 'ease' };
    ghost.animate([{ opacity: 1 }, { opacity: 0 }], fade).finished.then(() => ghost.remove(), () => {});
    scroll.animate([{ opacity: 0 }, { opacity: 1 }], fade);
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
      const on = [...this.#filters];
      for (const t of this.shadowRoot.querySelectorAll('.tab')) t.setAttribute('aria-pressed', String(this.#filters.has(t.dataset.tab)));
      const sessions = (a.sessions ?? []).filter(s => on.every(f => s[f]));
      const empty = on.length === 2 ? 'Nothing on your agenda nearby today.'
        : on[0] === 'today' ? 'Nothing on your agenda today.'
        : on[0] === 'nearby' ? 'Nothing on your agenda nearby.' : 'Nothing on your agenda yet.';
      $('.upcoming').hidden = false;
      this.$sheet.classList.add('tall');
      $('.cards').replaceChildren(...(sessions.length ? sessions.map(s => card(s, true))
        : [Object.assign(document.createElement('p'), { className: 'empty', textContent: empty })]));
      return;
    }
    $('.minutes').textContent = `${p.walk} min${p.walk === 1 ? '' : 's'}`;
    $('.walk').setAttribute('aria-label', `Walk there: ${$('.minutes').textContent}`);
    const u = p.upcoming;
    $('.upcoming').hidden = !u;
    this.$sheet.classList.toggle('tall', !!u);
    $('.cards').replaceChildren(...(u ? [card(u, false)] : []));
  }

  // Back to the floating card at once (a new place or the agenda).
  #reset() {
    this.#size = 'card';
    this.removeAttribute('expanded');
    this.removeAttribute('minimized');
    this.style.setProperty('--p', 0);
    this.$sheet.style.removeProperty('height');
  }

  #fullHeight() {
    const insetTop = parseFloat(getComputedStyle(this).getPropertyValue('--inset-top')) || 0;
    return this.clientHeight - insetTop - 10;               // 64px from the top in the 874px frame
  }

  // Snap to a resting height, animating from wherever the sheet is: 'min' (168px, Figma "Map - POI
  // Detail minimized"), 'card' (the floating card's own height) or 'full'.
  #snap(size) {
    const sheet = this.$sheet;
    if (!sheet.style.height) { sheet.style.height = `${sheet.offsetHeight}px`; sheet.offsetHeight; }
    this.#size = size;
    this.toggleAttribute('expanded', size === 'full');
    this.toggleAttribute('minimized', size === 'min');
    this.style.setProperty('--p', size === 'full' ? 1 : 0);
    sheet.style.height = `${size === 'full' ? this.#fullHeight() : size === 'min' ? MIN_HEIGHT : this.#compact}px`;
    if (size === 'card') {
      // Once there, let the card size itself again (its content may change).
      const done = e => {
        if (e.propertyName !== 'height') return;
        sheet.removeEventListener('transitionend', done);
        if (this.#size === 'card') sheet.style.removeProperty('height');
      };
      sheet.addEventListener('transitionend', done);
    }
  }

  #size = 'card';
  #compact = 0;     // the floating card's height, measured when a drag starts from it

  #attachDrag(handle) {
    let drag = null;
    handle.addEventListener('pointerdown', e => {
      try { handle.setPointerCapture(e.pointerId); } catch { /* the pointer is already gone */ }
      const h = this.$sheet.offsetHeight;
      if (this.#size === 'card') this.#compact = h;
      drag = { y: e.clientY, h, full: this.#fullHeight(), lastY: e.clientY, lastT: e.timeStamp, v: 0, below: 0, hNow: h };
      this.classList.add('dragging');
    });
    handle.addEventListener('pointermove', e => {
      if (!drag) return;
      const dy = e.clientY - drag.y;
      drag.v = (e.clientY - drag.lastY) / Math.max(1, e.timeStamp - drag.lastT);
      drag.lastY = e.clientY; drag.lastT = e.timeStamp;
      // The sheet follows the finger between the minimal height and full size; below the minimal
      // height it moves down as a whole, on its way to closing.
      const want = drag.h - dy;
      const h = Math.min(drag.full, Math.max(MIN_HEIGHT, want));
      const below = Math.max(0, MIN_HEIGHT - want);
      const p = drag.full > this.#compact ? Math.max(0, (h - this.#compact) / (drag.full - this.#compact)) : 0;
      this.$sheet.style.height = `${h}px`;
      this.style.setProperty('--p', p.toFixed(3));
      this.$sheet.style.setProperty('--drag', `${below}px`);
      drag.hNow = h; drag.below = below;
    });
    const end = () => {
      if (!drag) return;
      const { hNow, below, v } = drag;
      drag = null;
      this.classList.remove('dragging');
      this.$sheet.style.removeProperty('--drag');
      // Past the minimal height: close.
      // (It keeps its height while it slides away; opening it again starts from the card.)
      if (below > 40 || (below > 10 && v > 0.5)) { this.removeAttribute('expanded'); this.#emit('close'); return; }
      // Otherwise the nearest resting height; a flick goes to the next one in its direction.
      const stops = [['min', MIN_HEIGHT], ['card', this.#compact], ['full', this.#fullHeight()]]
        .filter(([name, at], i, all) => name !== 'card' || at > MIN_HEIGHT + 24);
      let target;
      if (v < -0.5) target = stops.find(([, at]) => at > hNow + 1) ?? stops.at(-1);
      else if (v > 0.5) target = [...stops].reverse().find(([, at]) => at < hNow - 1) ?? stops[0];
      else target = stops.reduce((a, b) => (Math.abs(b[1] - hNow) < Math.abs(a[1] - hNow) ? b : a));
      this.#snap(target[0]);
    };
    handle.addEventListener('pointerup', end);
    handle.addEventListener('pointercancel', end);
  }

  #emit(type) { this.dispatchEvent(new CustomEvent(type, { bubbles: true, composed: true })); }
}

customElements.define('place-sheet', PlaceSheet);
