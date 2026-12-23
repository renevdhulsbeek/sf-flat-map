// <interactive-map> — the Interactive Maps view of the venue ("Map - Venue", Figma node 3380:82055).
// A street-level map picture with the venue pin, your location, and places around it (help desk,
// food, restrooms, favourites). Drag to look around; the Centre button brings the view back.
// Over the map: quick links (My Agenda, My Favorites, Recommendations), which scroll sideways, and
// soft fades at the top and bottom. The header, map button, levels control and tab bar are the
// page's own components, shared with Venue Maps.
//
// The map is a picture, not a live map: places are placed by hand on it.
// Tapping a place selects it: its pin grows (Figma "Map - POI Detail", 3380:83331) and
// `placeselect` asks the page to open the place sheet. A tap elsewhere on the map clears it.
// My Agenda in the quick links emits `quicklink` (the page opens My Agenda); the others don't do
// anything yet.
//
// Attributes:
//   venue    venue name, shown under the venue pin
//   hidden   boolean; hides the view (Venue Maps is showing)
//   sheet-open  boolean; the place sheet is up, so the Centre button steps aside
//
// Methods:
//   select(id | null)            grow that place's pin (null: none)
//   place(id)                    that place's details, as `placeselect` gives them (or undefined)
//   reveal(id, bottom)           pan, if needed, so the pin's tip sits above `bottom` (px from the top)
//
// Events (bubble, composed):
//   placeselect   detail { place: { id, name, level, walk, upcoming?, logo?, icon, iconColor?, favourite } }: a place was tapped
//   placeclear    the map was tapped away from any place
//   quicklink     detail { id }: a quick link was tapped (agenda, favorites, recommendations)

import { heartFill, starFill, calendarFill, questionCircle, forkKnife, restroom } from './shared/icons.js';
import { attachDragScroll } from './shared/drag-scroll.js';

const asset = (name, folder = 'interactive') => new URL(`../assets/${folder}/${name}`, import.meta.url).href;

// The map picture (the Javits Center and the streets around it) in world px, as the pins below:
// 1247 × 1009 at 140%, placed so the pins fall inside the building, clear of the map's own labels.
const MAP = { left: -490, top: -80, w: 1746, h: 1413 };
// The starting view: how far the world is moved, so every place shows between the quick links and
// the tab bar. The picture has to cover the screen there (MAP.top at most -START.y).
const START = { x: 0, y: 80 };

// Places, in world px (the starting view moves them by START): pin top-left (x, y), the pin's inner colour, its glyph,
// and an optional label to the right of the pin (label center height `ly`). `name` is the place
// sheet's title (the label, or a name for an unlabelled pin), `level` its floor, and `upcoming`
// the next session there, when Figma shows one. `logo` (as for the sponsors in data/event.json) goes
// in the place sheet's header; a place without one shows its pin's glyph there. The pink pins are the
// favourites, so their favourite button starts selected.
const PLACES = [
  { id: 'executive-support', x: 229, y: 229, inner: 'navy', glyph: questionCircle, label: 'Executive Support', lx: 272, ly: 247.5 },
  { id: 'parc', x: 32, y: 282, inner: 'navy', glyph: forkKnife, label: 'Parc', lx: 76, ly: 300.5 },
  { id: 'restrooms', x: 344, y: 329, inner: 'navy', glyph: restroom, name: 'Restrooms' },
  { id: 'theater', x: 274, y: 388, inner: 'pink', glyph: heartFill, label: 'Theater', lx: 318.5, ly: 407.5, soft: true },
  { id: 'trailblazer-forest', x: 106.5, y: 319, inner: 'pink', glyph: heartFill, label: 'Trailblazer Forest', lx: 150.5, ly: 337.5, soft: true,
    logo: { src: asset('trailblazer-forest.png', 'places'), w: 32, h: 32, crop: { left: -7.14, top: -7.14, width: 114.29, height: 114.29 } },
    upcoming: {
      badge: 'Theater',
      title: '7 Free Apps Every Salesforce Admin Should Have in a Toolkit',
      details: 'Wed · 9:00 AM – 9:30 AM PT · Javits Center North, Level 4, Trailblazer Forest',
    } },
].map(p => ({ name: p.label, level: 4, ...p }));
// Walking time: Figma gives Trailblazer Forest 3 mins from My Location, so about 26 map px a minute.
const ME = { x: 201.8, y: 378.2 }, PX_PER_MINUTE = 26;
const walkMinutes = p => Math.max(1, Math.round(Math.hypot(p.x + 20 - ME.x, p.y + 39 - ME.y) / PX_PER_MINUTE));
// Labels without a pin of their own.
const LABELS = [{ label: 'North Exit', lx: 62, ly: 170.5 }];

const QUICK_LINKS = [
  { id: 'agenda', label: 'My Agenda', color: '#34c24a', glyph: calendarFill },        /* no token: Figma fills */
  { id: 'favorites', label: 'My Favorites', color: '#f3367e', glyph: heartFill },
  { id: 'recommendations', label: 'Recommendations', color: '#e0c22d', glyph: starFill },
];

const pin = ({ id, name, x, y, inner, glyph, soft }) => `
  <button class="pin${soft ? ' soft' : ''}" type="button" data-id="${id}" aria-label="${name}" style="left:${x}px;top:${y}px">
    <img class="shape" src="${asset('pin-shape.svg')}" alt="">
    <img class="inner" src="${asset(`pin-inner-${inner}.svg`)}" alt="">
    <span class="glyph">${glyph}</span>
  </button>`;
const label = ({ id, label: text, lx, ly }) =>
  `<span class="label"${id ? ` data-id="${id}"` : ''} style="left:${lx}px;top:${ly}px">${text}</span>`;

const template = document.createElement('template');
template.innerHTML = `
<style>
  :host {
    position: absolute; inset: 0;
    display: block;
    overflow: hidden;
    background: #f1f6fd;                                  /* no token: screen fill */
  }
  :host([hidden]) { display: none; }
  .viewport { position: absolute; inset: 0; touch-action: none; cursor: grab; }
  .viewport.dragging { cursor: grabbing; }
  .world { position: absolute; left: 0; top: 0; will-change: transform; }
  .world > * { position: absolute; }
  .picture { max-width: none; object-fit: cover; pointer-events: none; user-select: none; -webkit-user-drag: none; }
  .me { left: 118px; top: 316px; }                        /* My Location: center 201.8 × 378.2 */
  /* 40px pins (Figma Pin): the shape, the coloured circle, and the glyph on it. */
  .pin { width: 40px; height: 40px; filter: drop-shadow(0 2px 4px rgba(1, 19, 41, 0.4)); }   /* no token */
  button.pin {
    all: unset; position: absolute; box-sizing: border-box; width: 40px; height: 40px; cursor: pointer;
    filter: drop-shadow(0 2px 4px rgba(1, 19, 41, 0.4));
    transform-origin: 50% 96.75%;                         /* the pin's tip */
    transition: transform 240ms cubic-bezier(0.2, 0.9, 0.2, 1);
  }
  button.pin:focus-visible { outline: 2px solid var(--border-accent-primary); outline-offset: 2px; border-radius: 50%; }
  /* Selected: 64px (Figma), growing from the tip; its label moves out and up with it. */
  button.pin.selected { transform: scale(1.6); z-index: 1; filter: drop-shadow(0 3px 6px rgba(1, 19, 41, 0.24)); }
  .label { transition: translate 240ms cubic-bezier(0.2, 0.9, 0.2, 1); }
  .label.selected { translate: 12px -14px; }
  .pin.soft, button.pin.soft { filter: drop-shadow(0 2px 4px rgba(1, 19, 41, 0.24)); }
  .pin .shape { position: absolute; left: 10%; top: 3.23%; width: 80%; height: 93.25%; }
  .pin .inner { position: absolute; left: 18%; top: 11.22%; width: 64%; height: 64%; }
  .pin .glyph {
    position: absolute; left: 0; right: 0; top: 23.23%; bottom: 36.77%;
    display: grid; place-items: center;
    color: #fff;
  }
  .venue {
    left: 150px; top: 458px; width: 129px;
    display: flex; flex-direction: column; align-items: center; gap: var(--space-8);
  }
  .venue .pin { position: relative; filter: drop-shadow(0 2px 4px rgba(1, 19, 41, 0.24)); }
  .venue .pin img { position: absolute; left: 10%; top: 3.23%; width: 80%; height: 93.25%; }
  /* The venue's name, set like the place labels. */
  .venue-name {
    text-align: center;
    white-space: nowrap;
    color: var(--content-base-primary);
    font-family: var(--type-family-salesforce-sans), system-ui, sans-serif;
    font-weight: var(--type-weight-semibold);
    font-size: 12px;                                      /* no token: Salesforce Sans Semibold 12 */
    line-height: normal;
  }
  .label {
    transform: translateY(-50%);
    white-space: nowrap;
    color: var(--content-base-primary);
    font-family: var(--type-family-salesforce-sans), system-ui, sans-serif;
    font-weight: var(--type-weight-semibold);
    font-size: 12px;                                      /* no token: Salesforce Sans Semibold 12 */
    line-height: normal;
  }
  /* Fades so the header and tab bar read well over the map. */
  .fade {
    position: absolute; left: 0; right: 0; height: 135px;
    background: linear-gradient(to bottom, rgba(241, 246, 253, 0.64) 19.054%, rgba(241, 246, 253, 0));   /* no token */
    pointer-events: none;
  }
  .fade.top { top: 0; }
  .fade.bottom { bottom: 0; transform: scaleY(-1); }
  /* Quick links: under the header, running past the screen edge and scrolling sideways. */
  .links {
    position: absolute;
    left: 0; right: 0;
    top: calc(var(--inset-top, 54px) + 82px);             /* 136 in the Figma frame */
    display: flex; gap: var(--space-8);
    padding: 4px 16px;
    margin-top: -4px;                                     /* the padding keeps the shadows */
    overflow-x: auto;
    overscroll-behavior-x: contain;
    scrollbar-width: none;
    touch-action: pan-x;                                  /* touch scrolls natively; mouse drag: drag-scroll.js */
  }
  .links::-webkit-scrollbar { display: none; }
  .links.dragging .link { pointer-events: none; }
  .link {
    all: unset;
    box-sizing: border-box;
    flex: none;
    height: 40px;
    display: flex; align-items: center; gap: 6px;
    padding: 7px 11px 7px 7px;                            /* 8/12/8/8 minus the 1px border */
    border-radius: 99px;
    background: rgba(255, 255, 255, 0.88);                /* no token: white at 88% */
    border: 1px solid var(--surface-base-primary-default);
    box-shadow: 0 2px 4px 0 rgba(3, 45, 96, 0.24);        /* no token */
    -webkit-backdrop-filter: blur(12px);
    backdrop-filter: blur(12px);
    color: var(--content-base-primary);
    font-family: var(--type-family-salesforce-sans), system-ui, sans-serif;
    font-weight: var(--type-weight-semibold);
    font-size: 13px;                                      /* no token: Salesforce Sans Semibold 13 */
    line-height: normal;
    white-space: nowrap;
    cursor: pointer;
  }
  .badge { width: 24px; height: 24px; flex: none; display: grid; place-items: center; border-radius: 99px; color: #fff; }
  .centre {
    all: unset;
    box-sizing: border-box;
    position: absolute;
    left: 16px;
    bottom: 120px;                                        /* top at 706 in the 874px Figma frame */
    width: 48px; height: 48px;
    display: grid; place-items: center;
    padding: 12px 8px 8px;                                /* 13/9/9 minus the 1px border */
    border-radius: 16px;                                  /* no token */
    background: rgba(255, 255, 255, 0.8);                 /* no token: white at 80% */
    border: 1px solid var(--surface-base-primary-default);
    box-shadow: 0 2px 8px 0 var(--elevation-2-2-color);
    -webkit-backdrop-filter: blur(12px);
    backdrop-filter: blur(12px);
    cursor: pointer;
  }
  .link:focus-visible, .centre:focus-visible { outline: 2px solid var(--border-accent-primary); outline-offset: 2px; }
  .centre:active, .link:active { transform: scale(0.95); }
  .centre { transition: opacity 200ms ease; }
  :host([sheet-open]) .centre { opacity: 0; visibility: hidden; transition: opacity 200ms ease, visibility 0s 200ms; }
  @media (prefers-reduced-motion: no-preference) { .world.easing { transition: transform 360ms cubic-bezier(0.2, 0.9, 0.2, 1); } }
</style>
<div class="viewport" role="group" aria-label="Interactive map of the venue">
  <div class="world">
    <img class="picture" src="${asset('map.webp')}" alt="" style="left:${MAP.left}px;top:${MAP.top}px;width:${MAP.w}px;height:${MAP.h}px">
    ${LABELS.map(label).join('')}
    <img class="me" src="${asset('my-location.svg')}" width="167.596" height="124.439" alt="">
    <span class="venue"><span class="pin"><img src="${asset('venue-pin.svg')}" alt=""></span><span class="venue-name"></span></span>
    ${PLACES.map(p => pin(p) + (p.label ? label(p) : '')).join('')}
  </div>
</div>
<div class="fade top"></div>
<div class="fade bottom"></div>
<div class="links" role="group" aria-label="Quick links">
  ${QUICK_LINKS.map(l => `<button class="link" type="button" data-id="${l.id}"><span class="badge" style="background:${l.color}">${l.glyph}</span>${l.label}</button>`).join('')}
</div>
<button class="centre" type="button" aria-label="Centre the map"><img src="${asset('centre.svg')}" width="24" height="24" alt=""></button>`;

export class InteractiveMap extends HTMLElement {
  static observedAttributes = ['venue'];

  #x = 0;
  #y = 0;

  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).append(document.importNode(template.content, true));
    const $ = s => this.shadowRoot.querySelector(s);
    this.$world = $('.world');
    this.$name = $('.venue-name');
    this.#attachPan($('.viewport'));
    $('.centre').addEventListener('click', () => this.centre({ animate: true }));
    // Quick links scroll sideways: touch, trackpad, mouse drag or wheel; the end of a drag isn't a tap.
    const wasDrag = attachDragScroll($('.links'));
    $('.links').addEventListener('click', e => {
      const link = e.target.closest('[data-id]');
      if (link && !wasDrag()) this.dispatchEvent(new CustomEvent('quicklink', { bubbles: true, composed: true, detail: { id: link.dataset.id } }));
    });
  }

  attributeChangedCallback() { this.$name.textContent = this.getAttribute('venue') ?? ''; }

  select(id) {
    for (const el of this.$world.querySelectorAll('[data-id]')) el.classList.toggle('selected', el.dataset.id === id);
  }

  // Pan so the place's pin tip is at least 24px above `bottom` (and below the quick links).
  reveal(id, bottom) {
    const p = PLACES.find(q => q.id === id);
    if (!p) return;
    const tip = p.y + 38.7 + this.#y, top = p.y - 24 + this.#y;   // the 64px pin's top
    const want = Math.max(Math.min(0, bottom - 24 - tip), 200 - top);
    if (Math.abs(want) < 1) return;
    this.$world.classList.add('easing');
    this.#move(this.#x, this.#y + want);
  }

  place(id) {
    const p = PLACES.find(q => q.id === id);
    if (!p) return undefined;
    const { name, level, upcoming, logo, glyph, inner } = p;
    return { id, name, level, upcoming, logo, icon: glyph, iconColor: inner === 'pink' ? '#f3367e' : undefined, favourite: inner === 'pink', walk: walkMinutes(p) };
  }

  #tap(target) {
    const place = this.place(target.closest?.('[data-id]')?.dataset.id);
    this.dispatchEvent(place
      ? new CustomEvent('placeselect', { bubbles: true, composed: true, detail: { place } })
      : new CustomEvent('placeclear', { bubbles: true, composed: true }));
  }

  // Back to the starting view.
  centre({ animate = false } = {}) {
    this.$world.classList.toggle('easing', animate);
    this.#move(START.x, START.y);
  }

  // Keep the picture covering the screen.
  #move(x, y) {
    const W = this.clientWidth, H = this.clientHeight;
    this.#x = Math.min(-MAP.left, Math.max(W - (MAP.left + MAP.w), x));
    this.#y = Math.min(-MAP.top, Math.max(H - (MAP.top + MAP.h), y));
    this.$world.style.transform = `translate(${this.#x}px, ${this.#y}px)`;
  }

  #attachPan(viewport) {
    let drag = null;
    viewport.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      viewport.setPointerCapture(e.pointerId);
      viewport.classList.add('dragging');
      this.$world.classList.remove('easing');
      drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, x: this.#x, y: this.#y, target: e.target, moved: false };
    });
    viewport.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 5) drag.moved = true;
      this.#move(drag.x + e.clientX - drag.sx, drag.y + e.clientY - drag.sy);
    });
    // The viewport captures the pointer, so a tap is told apart from a drag here rather than by click.
    const end = (e, cancelled) => {
      if (!drag || e.pointerId !== drag.id) return;
      const { moved, target } = drag;
      drag = null;
      viewport.classList.remove('dragging');
      if (!cancelled && !moved) this.#tap(target);
    };
    viewport.addEventListener('pointerup', e => end(e));
    viewport.addEventListener('pointercancel', e => end(e, true));
    // Keyboard: Enter or Space on a focused pin.
    viewport.addEventListener('click', e => { if (e.detail === 0) this.#tap(e.target); });
    // Trackpad or wheel scrolling pans too.
    viewport.addEventListener('wheel', e => {
      e.preventDefault();
      this.$world.classList.remove('easing');
      this.#move(this.#x - e.deltaX, this.#y - e.deltaY);
    }, { passive: false });
  }
}

customElements.define('interactive-map', InteractiveMap);
