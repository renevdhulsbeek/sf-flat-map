// <explore-sheet> — the "Explore" sheet (Figma node 3380:86731, screen "Venue maps - Explore POIs").
// Opens from the venue pill in the header, over a scrim. "Points of Interest" is a carousel of
// tiles that scrolls sideways (Figma 3464:85584): Salesforce Booths, Sponsors, Food & Beverages,
// Water Refill Stations, Transport & Parking, Information & Help, Entrances & Exits and Restrooms.
// Below it are the
// venues at this location; the current venue has a blue pin.
// On Interactive Maps it opens from the search field instead (mode="search", Figma node 3409:91011,
// screen "Map - Explore"): a full-screen page that cross-fades in, with a focused search field and
// the close button in place of the title, and a "Nearby" heading over the same points of interest
// as on Venue Maps (tiles or list, as the version has them). The keyboard comes
// up with it (<ios-keyboard> in the drawn phone; iOS's own on a phone) and goes down when the field
// loses focus or on return. Everything else (chips, venues, stacking, closing) works the same.
// Once the keyboard is up, the placeholder's second word types itself, waits 3 seconds, backspaces
// and types the next one: Sessions, Sponsors, Workshops, Experiences, round and round.
// With a single venue, Explore mode leaves out the Venues list and shows only the chips.
// Typing (Figma "Map - Search", 3380:83021): the field turns white with a blue outline, and the
// chips and venues give way to the places whose name contains what's typed, each with its walking
// time, venue and level. Tapping one emits `result`.
//
// Properties:
//   venues     [{ id, name }]
//
// Attributes:
//   selected   id of the current venue
//   heading    the sheet's title in Explore mode; "Explore" when not set
//   mode       "explore" (default) or "search"
//   open       boolean; slides the sheet in or out
//   no-pois    boolean; no points of interest (a version without POIs), on both views
//   poi-layout "carousel" (default) or "list", on both views. The list shows the categories as
//              56px rows with their pictogram and a chevron (Figma 3464:84423); a row works as a tile.
//   behind     boolean; a second sheet is on top: this one shrinks to 370px wide and fades to 60%
//              (Figma "Map - POI"), the iOS stacked-sheet look
//
// Events (bubble, composed):
//   select     detail { id }   a venue was tapped. The page switches the venue and closes the sheet.
//   category   detail { id, label }   a tile or chip was tapped (id: salesforce, sponsors, food, water,
//              transport, information, entrances, restrooms)
//   close                      X button, Escape, tap on the scrim, or swipe down
//   result     detail { id, name, level, walk, icon, place? }   a search result was tapped; `place` is the
//              id of its pin on the street map, when it has one

import { closeButtonStyles } from './shared/close-button.js';
import { xmark, magnifyingGlass, figureWalk, chevronForward } from './shared/icons.js';
import { attachSheetDrag } from './shared/sheet-drag.js';
import { attachDragScroll } from './shared/drag-scroll.js';
import './ios-keyboard.js';

const asset = path => new URL(`../assets/${path}`, import.meta.url).href;

// Stand-in icons for the categories Figma has no picture for yet: navy line glyphs drawn at 28px,
// centred in a 44 × 44 box like the pictures.
const glyph = paths => `<svg class="glyph" width="44" height="44" viewBox="-8 -8 44 44" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
const GLYPHS = {
  transport: glyph('<path d="M5 17.5v-3.2c0-.6.2-1.2.6-1.7l2.6-3.6c.4-.6 1-.9 1.7-.9h8.2c.7 0 1.3.3 1.7.9l2.6 3.6c.4.5.6 1.1.6 1.7v3.2c0 .6-.4 1-1 1H6c-.6 0-1-.4-1-1Z"/><path d="M5.5 13h17"/><circle cx="9" cy="16" r=".6" fill="currentColor"/><circle cx="19" cy="16" r=".6" fill="currentColor"/><path d="M7.5 18.5v2M20.5 18.5v2"/>'),
  information: glyph('<circle cx="14" cy="14" r="9.5"/><path d="M14 12.5v6"/><circle cx="14" cy="9.2" r=".6" fill="currentColor"/>'),
  entrances: glyph('<path d="M15 5.5H8.5c-.6 0-1 .4-1 1v15c0 .6.4 1 1 1H15"/><path d="M13 14h9.5M19 10.5l3.5 3.5-3.5 3.5"/>'),
  restrooms: glyph('<circle cx="9" cy="6.5" r="1.8"/><circle cx="19" cy="6.5" r="1.8"/><path d="M6.5 11.5c0-.6.4-1 1-1h3c.6 0 1 .4 1 1v6h-1.5v5h-2v-5H6.5v-6Z"/><path d="M19 10.5l3 7h-2v5h-2v-5h-2l3-7Z"/><path d="M14 9v14"/>'),
};

// The categories. Each has a pictogram in assets/explore/pictograms (88 × 88, so 44 × 44 at 2×):
// 44px, centred in a tile, and 32px in a list row. Categories without a pictogram yet use a
// stand-in glyph.
const CATEGORIES = [
  { id: 'salesforce', label: 'Salesforce Booths', pictogram: 'salesforce-booths.png' },
  { id: 'sponsors', label: 'Sponsors', pictogram: 'sponsors.png' },
  { id: 'food', label: 'Food & Beverages', pictogram: 'food.png' },
  { id: 'water', label: 'Water Refill Stations', pictogram: 'water.png' },
  { id: 'transport', label: 'Transport & Parking', glyph: GLYPHS.transport },
  { id: 'information', label: 'Information & Help', glyph: GLYPHS.information },
  { id: 'entrances', label: 'Entrances & Exits', glyph: GLYPHS.entrances },
  { id: 'restrooms', label: 'Restrooms', glyph: GLYPHS.restrooms },
];

// What search finds, from Figma "Map - Search": name, walking minutes, level, the picture (as for the
// chips: box, size or crop) and its circle's fill, and the street map pin it belongs to, if any.
const SEARCH_RESULTS = [
  { id: 'trailblazer-forest', name: 'Trailblazer Forest', walk: 5, level: 4, place: 'trailblazer-forest',
    art: { src: 'explore/salesforce-booths.png', box: 40, size: 40 } },
  { id: 'trailblazer-restaurant', name: 'Trailblazer Restaurant', walk: 8, level: 4,
    art: { src: 'explore/restaurants.png', box: 32, size: 32 } },
  { id: 'trailblazer-refill', name: 'Trailblazer Refill Station', walk: 14, level: 4,
    art: { src: 'explore/drinks.png', box: 32, crop: [24, 29, -92.93, -29.38, 197.68, 161.32] } },
  { id: 'trailblazer-coffee', name: 'Trailblazer Coffee Bar', walk: 12, level: 2, fill: 'rgba(193, 208, 229, 0.64)',
    art: { src: 'explore/drinks.png', box: 28, crop: [28, 28, -1.23, -41.02, 175.44, 176.06] } },
];

// The search placeholder: "Search " and a word that types itself, then is erased for the next.
const SEARCH_WORDS = ['Sessions', 'Sponsors', 'Workshops', 'Experiences'];
const TYPING = {
  start: 320,       // the keyboard's slide up (260ms), and a beat
  type: 50,         // per character typed
  erase: 28,        // per character backspaced: faster, like holding delete
  hold: 3000,       // a whole word stays this long
  gap: 160,         // between erasing one word and typing the next
};

const chipImage = ({ src, box, size, crop }) => {
  const url = asset(src);
  if (!crop) return `<span class="art" style="width:${box}px;height:${box}px"><img src="${url}" width="${size}" height="${size}" alt=""></span>`;
  const [w, h, left, top, cw, ch] = crop;
  return `<span class="art" style="width:${box}px;height:${box}px"><span class="crop" style="width:${w}px;height:${h}px">` +
    `<img src="${url}" alt="" style="left:${left}%;top:${top}%;width:${cw}%;height:${ch}%"></span></span>`;
};

// A category's pictogram in its Venue Maps tile (44px), and in its search-page chip (32px).
const pictogram = (c, size) => c.glyph ??
  `<img src="${asset(`explore/pictograms/${c.pictogram}`)}" width="${size}" height="${size}" alt="">`;
const tileArt = c => `<span class="pict">${pictogram(c, 44)}</span>`;

const template = document.createElement('template');
template.innerHTML = `
<style>
  :host {
    position: absolute; inset: 0;
    z-index: 10;
    pointer-events: none;
  }
  :host([open]) { pointer-events: auto; }
  .scrim {
    position: absolute; inset: 0;
    background: rgba(3, 45, 96, 0.16);                    /* no token: #032d60 at 16% */
    opacity: 0;
    transition: opacity 280ms ease;
  }
  :host([open]) .scrim { opacity: 1; }
  .sheet {
    position: absolute;
    left: 0; right: 0; bottom: 0;
    top: calc(var(--inset-top, 54px) + 10px);            /* 64 in the Figma frame: 810px tall */
    box-sizing: border-box;
    overflow: hidden;
    padding: 19px;                                        /* 20 minus the 1px border (16 in Figma, changed on request) */
    display: flex; flex-direction: column; gap: var(--space-16);
    border-radius: 32px;                                  /* no token */
    background: rgba(245, 249, 255, 0.96);                /* no token: #f5f9ff at 96% */
    border: 1px solid var(--surface-base-primary-default);
    box-shadow: 0 4px 24px 0 rgba(3, 45, 96, 0.28);       /* no token */
    -webkit-backdrop-filter: blur(12px);
    backdrop-filter: blur(12px);
    color: var(--content-base-primary);
    transform: translateY(calc(100% + 32px));
    transform-origin: 50% 0;
    transition: transform 320ms cubic-bezier(0.2, 0.9, 0.2, 1), opacity 320ms ease;
    will-change: transform;
  }
  :host([open]) .sheet { transform: translateY(var(--drag, 0px)); }
  .sheet.dragging { transition: none; }
  :host([open][behind]) .sheet {
    transform: scale(calc(370 / 402));                    /* 370px wide, top edge stays at 64 */
    opacity: 0.6;
  }
  .handle {
    position: absolute; left: 0; right: 0; top: 0;
    height: 24px;
    touch-action: none;
    cursor: grab;
  }
  .handle img { position: absolute; left: 50%; top: 6.5px; transform: translateX(-50%); }   /* line centered 8px down */
  .title { flex: none; height: 48px; display: flex; align-items: center; gap: 6px; }
  h2, h3 {
    flex: 1 0 0;
    margin: 0;
    font-family: var(--type-family-avant-garde-for-salesforce), system-ui, sans-serif;
    font-weight: var(--type-weight-semibold);
    line-height: normal;
  }
  h2 { font-size: 18px; }                                 /* no token: Avant Garde Demi 18 (all sheet titles at 18, on request) */
  h3 { font-size: 18px; }                                 /* no token: Avant Garde Demi 18 */
${closeButtonStyles}
  .chip:focus-visible { outline: 2px solid var(--border-accent-primary); outline-offset: 2px; }
  /* Chips run past the sheet's edge and scroll sideways. The padding keeps their shadows. */
  .chips {
    flex: none;
    display: flex; gap: var(--space-12);
    margin: -4px -20px;                                   /* out to the sheet's edges, past its 20px padding */
    padding: 4px 20px;
    overflow-x: auto;
    overscroll-behavior-x: contain;
    scrollbar-width: none;
    touch-action: pan-x;                                  /* touch scrolls natively; mouse drag: drag-scroll.js */
  }
  .chips.dragging .chip { pointer-events: none; }
  .chips::-webkit-scrollbar { display: none; }
  .chip {
    all: unset;
    box-sizing: border-box;
    flex: none;
    height: 48px;
    display: flex; align-items: center; gap: 6px;
    padding: 6px 14px 6px 10px;                           /* 8/16/8/12 minus the 2px border */
    border-radius: 99px;
    background: rgba(255, 255, 255, 0.24);                /* no token: white at 24% */
    border: 2px solid var(--surface-base-primary-default);
    box-shadow: 0 1px 4px 0 rgba(3, 45, 96, 0.24);        /* no token */
    -webkit-backdrop-filter: blur(12px);
    backdrop-filter: blur(12px);
    font-family: var(--type-family-salesforce-sans), system-ui, sans-serif;
    font-weight: var(--type-weight-semibold);
    font-size: 15px;                                      /* no token: Salesforce Sans Semibold 15 */
    line-height: normal;
    white-space: nowrap;
    cursor: pointer;
  }
  .chip:active { transform: scale(0.96); }
  .art { flex: none; display: grid; place-items: center; }
  .art img { display: block; object-fit: cover; }
  .crop { position: relative; overflow: hidden; }
  .crop img { position: absolute; max-width: none; }
  .venues { display: flex; flex-direction: column; gap: var(--space-8); }
  .venues .heading { height: 40px; display: flex; align-items: center; }
  ul { list-style: none; margin: 0; padding: 0; }
  li { border-bottom: 1px solid rgba(193, 208, 229, 0.8); }   /* no token */
  li:first-child { border-top: 1px solid rgba(193, 208, 229, 0.8); }
  li button {
    all: unset;
    box-sizing: border-box;
    width: 100%;
    height: 55px;                                         /* 56 with the borders, as in Figma */
    display: flex; align-items: center; gap: var(--space-4);
    cursor: pointer;
    font-family: var(--body-large-family), system-ui, sans-serif;
    font-weight: var(--body-large-weight);
    font-size: 16px;
    line-height: var(--body-large-line-height);
    letter-spacing: var(--body-large-tracking);
  }
  li button:focus-visible { outline: 2px solid var(--border-accent-primary); outline-offset: -2px; border-radius: var(--radius-small); }
  li:first-child button { height: 54px; }
  .icon { width: 32px; height: 32px; flex: none; display: grid; place-items: center; }
  [aria-current="true"] {
    color: var(--content-accent-primary-default);
    font-family: var(--type-family-salesforce-sans), system-ui, sans-serif;
    font-weight: var(--type-weight-regular, 400);         /* every row Regular, the current one too (on request) */
    line-height: 20px;                                    /* menus/menu-items/title-line-height */
  }
  /* "Points of Interest", 8px under the title, and the categories as a carousel of tiles 8px under
     it (Figma 3464:85584): a 64px tile with a white border over a 12px label, 80px a column (90 in
     Figma, changed on request). The search page on Interactive Maps shows the same tiles, under
     "Nearby", so a change here reaches both views. */
  .pois-title { flex: none; height: 40px; display: flex; align-items: center; margin-top: -8px; }
  .pois-title h3,
  :host(:not([mode="search"])) .venues h3 { font-size: 16px; }   /* no token: Avant Garde Demi 16 (Figma 3464:85584) */
  .tile { display: none; }
  /* The scroll area clips the tiles' shadows, so it has 24px of room above and below them (the
     24px blur), taken back with negative margins: the tiles still sit 8px under the heading. */
  .pois-title + .chips { margin-top: -32px; }
  .chips { gap: 0; margin-bottom: -24px; padding: 24px 20px; }
  .chip {
    width: 80px; height: auto;
    flex-direction: column; gap: var(--space-12);
    padding: 0;
    border: 0; border-radius: 0;
    background: none; box-shadow: none;
    -webkit-backdrop-filter: none; backdrop-filter: none;
    font-size: 12px;                                      /* no token: Salesforce Sans Regular 12 (Semibold in Figma; changed on request) */
    font-weight: var(--type-weight-regular, 400);
    white-space: normal;
    text-align: center;
  }
  .chip:active { transform: none; }
  .chip:active .tile { transform: scale(0.94); }
  .chip:focus-visible { outline: 0; }
  .chip:focus-visible .tile { outline: 2px solid var(--border-accent-primary); outline-offset: 2px; }
  .tile {
    box-sizing: border-box;
    width: 64px; height: 64px; flex: none;
    display: grid; place-items: center;
    overflow: hidden;
    border: 2px solid #fff;
    border-radius: 13.091px;                              /* no token */
    box-shadow: 0 1px 4px 0 rgba(38, 84, 255, 0.16), 0 3px 24px 0 rgba(3, 45, 96, 0.16);   /* no token */
    color: var(--content-base-primary);
    transition: transform 120ms ease;
  }
  .tile img { display: block; object-fit: cover; }
  .pict { width: 44px; height: 44px; display: grid; place-items: center; overflow: hidden; }
  .chip .label {
    width: 80px; height: 36px;
    display: flex; justify-content: center; align-items: flex-start;
  }
  /* poi-layout="list" (Figma 3464:84423): the categories as rows instead of tiles, 16px under the
     title and 8px under their heading. Rows: 56px between hairlines, a 40px pictogram box, the name
     and a pale chevron. */
  .poi-list { display: none; }
  :host([poi-layout="list"]) .chips { display: none; }
  :host([poi-layout="list"]) .poi-list { display: block; margin-top: -8px; }
  :host([poi-layout="list"]) .pois-title { margin-top: 0; }
  :host([no-pois]) .poi-list { display: none !important; }
  .poi-list li button { gap: var(--space-8); }
  .poi-list .pict { width: 40px; height: 40px; flex: none; display: grid; place-items: center; }
  .poi-list .pict .glyph { width: 40px; height: 40px; }
  .poi-list .label { flex: 1 0 0; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .poi-list .chev { width: 24px; height: 24px; flex: none; display: grid; place-items: center; color: #c3cfe0; }   /* no token: Figma fill */
  .poi-list li button:active .pict { transform: scale(0.94); }
  /* Explore mode with one venue: no Venues list. Without POIs (no-pois): no chips. */
  .sheet.single .venues,
  :host([no-pois]) :is(.chips, .pois-title, .nearby) { display: none !important; }
  /* Search mode: a full-screen page that cross-fades in, a search field in place of the title, and
     "Nearby" above the chips. */
  .search, .nearby { display: none; }
  :host([mode="search"]) .sheet {
    top: 0;
    /* A full-screen page, not a sheet: square corners, and the field 18px under the status bar,
       level with the header's (72 in the frame, where the status bar is 54; minus the 1px border). */
    border-radius: 0;
    padding: calc(var(--inset-top, 54px) + 17px) 15px 15px;
    transform: translateY(var(--drag, 0px));
    opacity: 0;
    transition: transform 320ms cubic-bezier(0.2, 0.9, 0.2, 1), opacity 180ms ease;
  }
  :host([mode="search"][open]) .sheet { opacity: 1; }
  :host([mode="search"]) .scrim { transition-duration: 180ms; }
  :host([mode="search"][open][behind]) .sheet { transform: scale(calc(370 / 402)); opacity: 0.6; }
  ios-keyboard { display: none; }
  :host([mode="search"]) ios-keyboard { display: block; }
  :host([mode="search"]) h2 { display: none; }
  :host([mode="search"]) .handle { display: none; }      /* a full-screen page: no handle, no swipe down */
  :host([mode="search"]) .search { display: flex; }
  :host([mode="search"]) .title { gap: 10px; }
  :host([mode="search"]) .nearby { display: flex; }
  :host([mode="search"]) .pois-title { display: none; }
  :host([mode="search"]) .chips { margin: -24px -16px; padding: 24px 16px; }   /* the page's 16px sides */
  :host([mode="search"]) .pois-title + .chips { margin-top: -30px; }   /* 10px under "Nearby", not 8 */
  .search {
    flex: 1 0 0; min-width: 0;
    box-sizing: border-box;
    height: 48px;
    align-items: center; gap: 8px;
    padding: 0 10px 0 15px;                               /* 16 minus the 1px border (Figma 3380:82090) */
    border-radius: var(--radius-xx-large);
    background: rgba(255, 255, 255, 0.8);                 /* no token: white at 80% */
    border: 1px solid rgba(255, 255, 255, 0.4);
    box-shadow: 0 2px 8px 0 var(--elevation-2-2-color);
    -webkit-backdrop-filter: blur(12px);
    backdrop-filter: blur(12px);
    cursor: text;
  }
  /* No focus ring, as in Figma: the field opens focused and the caret shows it. */
  /* The magnifier: SF magnifyingglass at 18pt in a 16px box, the text 8px after it (Figma 3380:82090). */
  .search .glass { width: 16px; height: 24px; flex: none; display: grid; place-items: center; }
  .search .glass svg { width: 17px; height: 17px; flex: none; }
  .search .reset { margin-left: 2px; }                    /* 10px from the text, as before */
  .search input {
    all: unset;
    flex: 1; min-width: 0;
    color: var(--content-base-primary);
    font-family: var(--type-family-salesforce-sans), system-ui, sans-serif;
    font-weight: var(--type-weight-semibold);
    font-size: 16px;                                      /* no token: Salesforce Sans Semibold 16/20 */
    line-height: 20px;
    caret-color: var(--content-accent-primary-default);
  }
  /* Reset: a 24px pale blue circle with a small x, shown once something is typed; it clears the field. */
  .search .reset {
    all: unset;
    display: none;
    width: 24px; height: 24px; flex: none;
    place-items: center;
    border-radius: 50%;
    background: #e6eefa;                                  /* no token: Figma fill */
    color: var(--content-base-primary);
    cursor: pointer;
  }
  .search .reset svg { width: 9px; height: 9px; }        /* SF xmark at 12pt */
  .search .reset:focus-visible { outline: 2px solid var(--content-accent-primary-default); outline-offset: 2px; }
  :host([typing]) .search .reset { display: grid; }
  .search input::placeholder { color: var(--content-base-primary); opacity: 0.4; }
  .search input::-webkit-search-cancel-button { display: none; }   /* the .reset button stands in for it */
  .nearby { flex: none; height: 40px; align-items: center; }
  /* Typing: the typed text in Regular; the field keeps its look (Figma 3380:83105). */
  .search input { font-weight: var(--type-weight-regular, 400); letter-spacing: -0.2px; }
  .search input::placeholder { font-weight: var(--type-weight-regular, 400); letter-spacing: 0; }   /* Regular (Figma 3380:82090) */
  :host([typing]) :is(.nearby, .pois-title, .chips, .poi-list, .venues) { display: none !important; }
  .results { display: none; }
  :host([typing]) .results {
    display: block;
    flex: 1 1 auto; min-height: 0;
    margin-top: 8px;                                      /* 24 under the field, not 16 */
    overflow-x: hidden; overflow-y: auto;
    opacity: 0.8;                                         /* Figma: the list at 80% */
    list-style: none; padding: 0;
    scrollbar-width: none;
  }
  .results::-webkit-scrollbar { display: none; }
  .results li { border-bottom: 1px solid rgba(206, 222, 245, 0.8); }   /* no token: lighter than the venue rows */
  .results li:first-child { border-top: 1px solid rgba(206, 222, 245, 0.8); }
  .results li.empty { border: 0; }
  .results li button {
    all: unset; box-sizing: border-box; width: 100%; height: auto;
    display: flex; align-items: center; gap: var(--space-12);
    padding: var(--space-12) 0;
    cursor: pointer;
  }
  .results li button:focus-visible { outline: 2px solid var(--border-accent-primary); outline-offset: -2px; border-radius: var(--radius-small); }
  .results .disc {
    width: 40px; height: 40px; flex: none;
    display: grid; place-items: center;
    border-radius: 99px; overflow: hidden;
    background: #d8e1f0;                                  /* no token: Figma fill */
  }
  .results .text { flex: 1 0 0; min-width: 0; display: flex; flex-direction: column; gap: var(--space-4); }
  .results .name {
    font-family: var(--type-family-avant-garde-for-salesforce), system-ui, sans-serif;
    font-weight: var(--type-weight-semibold);
    font-size: 16px;                                      /* no token: Avant Garde Demi 16/20 */
    line-height: 20px;
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  }
  .results .meta, .results .empty {
    display: flex; align-items: center; gap: var(--space-4);
    font-family: var(--type-family-salesforce-sans), system-ui, sans-serif;
    font-size: 15px;                                      /* no token: Salesforce Sans Regular 15/20 */
    line-height: 20px;
    letter-spacing: -0.25px;
    white-space: nowrap;
  }
  .results .meta svg { width: 10px; height: 15px; margin-right: 4px; flex: none; }
  .results .empty { padding: var(--space-12) 0; }
  @media (prefers-reduced-motion: reduce) { .sheet { transition: none; } }
  /* Phone: the sheet starts 10px under iOS's own status bar, so its shadow filled that gap and
     stopped at the bar's edge, and Safari lets a backdrop blur bleed past rounded edges: both read
     as a haze over the rim. Over a scrim it needs neither: no shadow, no blur, the fill opaque. */
  @media (max-width: 500px), (hover: none) and (pointer: coarse) { .sheet { box-shadow: none; -webkit-backdrop-filter: none; backdrop-filter: none; background: rgb(245, 249, 255); } }
</style>
<div class="scrim"></div>
<section class="sheet" role="dialog" aria-modal="true" aria-labelledby="title">
  <div class="handle"><img src="${asset('drawer-handle.svg')}" width="40" height="3" alt=""></div>
  <div class="title">
    <h2 id="title">Explore</h2>
    <label class="search"><span class="glass">${magnifyingGlass}</span><input type="search" placeholder="Search Sponsors" aria-label="Search sessions, sponsors, workshops and experiences" enterkeyhint="search" autocomplete="off"><button class="reset" type="button" aria-label="Clear search">${xmark}</button></label>
    <button class="close" type="button" aria-label="Close">${xmark}</button>
  </div>
  <div class="nearby"><h3>Nearby</h3></div>
  <div class="pois-title"><h3>Points of Interest</h3></div>
  <div class="chips" role="group" aria-label="Points of interest">
    ${CATEGORIES.map(c => `<button class="chip" type="button" data-category="${c.id}"><span class="tile">${tileArt(c)}</span><span class="label">${c.label.replace('&', '&amp;')}</span></button>`).join('')}
  </div>
  <ul class="poi-list" aria-label="Points of interest">
    ${CATEGORIES.map(c => `<li><button type="button" data-category="${c.id}"><span class="pict">${pictogram(c, 32)}</span><span class="label">${c.label.replace('&', '&amp;')}</span><span class="chev" aria-hidden="true">${chevronForward}</span></button></li>`).join('')}
  </ul>
  <div class="venues">
    <div class="heading"><h3>Venues</h3></div>
    <ul></ul>
  </div>
  <ul class="results" aria-label="Search results" aria-live="polite"></ul>
</section>
<ios-keyboard></ios-keyboard>`;

export class ExploreSheet extends HTMLElement {
  static observedAttributes = ['selected', 'open', 'behind', 'mode', 'heading'];

  #venues = [];
  #typing = 0;      // bumps to stop the placeholder animation that's running

  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).append(document.importNode(template.content, true));
    const $ = s => this.shadowRoot.querySelector(s);
    this.$sheet = $('.sheet');
    this.$list = $('.venues ul');
    this.$results = $('.results');
    $('.close').addEventListener('click', () => this.#emit('close'));
    $('.scrim').addEventListener('click', () => this.#emit('close'));
    const wasDrag = attachDragScroll($('.chips'));
    $('.chips').addEventListener('click', e => {
      if (wasDrag()) return;                                  // the end of a drag isn't a tap
      const chip = e.target.closest('[data-category]');
      if (chip) this.#emit('category', { id: chip.dataset.category, label: chip.querySelector('.label').textContent });
    });
    $('.poi-list').addEventListener('click', e => {
      const row = e.target.closest('[data-category]');
      if (row) this.#emit('category', { id: row.dataset.category, label: row.querySelector('.label').textContent });
    });
    this.$list.addEventListener('click', e => {
      const btn = e.target.closest('button[data-id]');
      if (btn) this.#emit('select', { id: btn.dataset.id });
    });
    this.addEventListener('keydown', e => { if (e.key === 'Escape') this.#emit('close'); });
    // The keyboard is up while the search field has the focus; return puts it away.
    const input = $('input'), keyboard = $('ios-keyboard');
    keyboard.target = input;
    input.addEventListener('focus', () => keyboard.toggleAttribute('up', this.getAttribute('mode') === 'search'));
    input.addEventListener('blur', () => keyboard.removeAttribute('up'));
    input.addEventListener('keydown', e => { if (e.key === 'Enter') input.blur(); });
    input.addEventListener('input', () => this.#search(input.value));
    $('.reset').addEventListener('click', e => {
      e.preventDefault();                                 // keep the label from refocusing twice
      input.value = '';
      this.#search('');
      input.focus({ preventScroll: true });
    });
    this.$results.addEventListener('click', e => {
      const r = SEARCH_RESULTS.find(x => x.id === e.target.closest('button[data-id]')?.dataset.id);
      if (r) this.#emit('result', { id: r.id, name: r.name, level: r.level, walk: r.walk, icon: chipImage(r.art), place: r.place });
    });
    keyboard.addEventListener('done', () => input.blur());
    attachSheetDrag($('.handle'), this.$sheet, () => this.#emit('close'));
  }

  set venues(list) { this.#venues = list ?? []; this.#render(); }
  get venues() { return this.#venues; }

  connectedCallback() { this.$sheet.toggleAttribute('inert', !this.hasAttribute('open')); }

  attributeChangedCallback(name) {
    if (name === 'selected') this.#render();
    if (name === 'mode' || name === 'heading') {
      const search = this.getAttribute('mode') === 'search';
      const heading = this.getAttribute('heading') || 'Explore';
      this.shadowRoot.querySelector('h2').textContent = heading;
      this.$sheet.removeAttribute('aria-labelledby');
      this.$sheet.setAttribute('aria-label', search ? 'Search' : heading);
    }
    if (name === 'behind') this.$sheet.toggleAttribute('inert', !this.hasAttribute('open') || this.hasAttribute('behind'));
    if (name === 'open' && !this.hasAttribute('open')) { this.shadowRoot.querySelector('input').blur(); this.#typing++; }
    if (name === 'open') {
      const open = this.hasAttribute('open');
      this.$sheet.toggleAttribute('inert', !open || this.hasAttribute('behind'));
      if (open) {
        this.shadowRoot.querySelector('.chips').scrollLeft = 0;
        const input = this.shadowRoot.querySelector('input');
        input.value = '';
        this.#search('');
        // Search mode: the field takes the focus and the keyboard comes up. Right away, still inside
        // the tap, so that iOS on a phone shows its keyboard too.
        if (this.getAttribute('mode') === 'search') { input.focus({ preventScroll: true }); this.#animatePlaceholder(input); }
        else setTimeout(() => this.shadowRoot.querySelector('.close').focus({ preventScroll: true, focusVisible: false }), 50);
      }
    }
  }

  // Types the placeholder's second word, holds it, backspaces it and types the next, until the
  // page closes. With reduced motion the whole word just changes every 3 seconds.
  async #animatePlaceholder(input) {
    const run = ++this.#typing;
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const alive = () => run === this.#typing;
    const show = word => { input.placeholder = `Search ${word}`; };
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    show('');
    await wait(TYPING.start);
    for (let i = 0; alive(); i = (i + 1) % SEARCH_WORDS.length) {
      const word = SEARCH_WORDS[i];
      if (still) { show(word); await wait(TYPING.hold); continue; }
      for (let n = 1; n <= word.length && alive(); n++) { show(word.slice(0, n)); await wait(TYPING.type); }
      await wait(TYPING.hold);
      for (let n = word.length - 1; n >= 0 && alive(); n--) { show(word.slice(0, n)); await wait(TYPING.erase); }
      await wait(TYPING.gap);
    }
    if (!this.hasAttribute('open')) show('Sponsors');      // the resting text, for the next open
  }

  // Typing shows the places whose name contains the text (any case) instead of the chips and venues.
  #search(text) {
    const q = text.trim().toLowerCase();
    this.toggleAttribute('typing', !!q);
    if (!q) { this.$results.replaceChildren(); return; }
    const venue = this.#venues.find(v => v.id === this.getAttribute('selected'))?.name;
    const found = SEARCH_RESULTS.filter(r => r.name.toLowerCase().includes(q));
    if (!found.length) {
      const li = document.createElement('li');
      li.className = 'empty';
      li.textContent = `No results for “${text.trim()}”`;
      this.$results.replaceChildren(li);
      return;
    }
    this.$results.replaceChildren(...found.map(r => {
      const li = document.createElement('li');
      li.innerHTML = `<button type="button" data-id="${r.id}">
        <span class="disc"${r.fill ? ` style="background:${r.fill}"` : ''}>${chipImage(r.art)}</span>
        <span class="text"><span class="name"></span><span class="meta">${figureWalk}<span class="where"></span></span></span>
      </button>`;
      li.querySelector('.name').textContent = r.name;
      li.querySelector('.where').textContent = [`${r.walk} min${r.walk === 1 ? '' : 's'}`, venue, `Level ${r.level}`].filter(Boolean).join(' • ');
      return li;
    }));
  }

  #render() {
    const selected = this.getAttribute('selected');
    const pin = asset('explore/venue-pin.svg');
    this.$sheet.classList.toggle('single', this.#venues.length < 2);
    this.$list.replaceChildren(...this.#venues.map(({ id, name }) => {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.id = id;
      const current = id === selected;
      btn.setAttribute('aria-current', String(current));
      btn.innerHTML = `<span class="icon">${current ? `<img src="${pin}" width="24" height="24" alt="">` : ''}</span><span class="label"></span>`;
      btn.querySelector('.label').textContent = name;
      li.append(btn);
      return li;
    }));
  }

  #emit(type, detail) {
    this.dispatchEvent(new CustomEvent(type, { bubbles: true, composed: true, detail }));
  }
}

customElements.define('explore-sheet', ExploreSheet);
