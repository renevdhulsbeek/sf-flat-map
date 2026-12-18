// Versions of the prototype, picked in the panel on the right (<variant-panel>). One shows at a
// time. Everything is shared; a version only describes how it differs from the baseline, so a
// change to a shared component reaches every version.
//
// A version (one file per version in this folder):
//   id        used in the address (?variant=id)
//   name      shown in the dropdown
//   changes   the bullet list under the dropdown: what's different from the baseline
//   data      optional changes to data/event.json:
//               venues  ids of the venues to keep, e.g. ['javits-north']
//               pois    false: no POIs (no category chips on the Venue Maps Explore sheet)
//   styles    optional CSS, keyed by component tag ('explore-sheet', 'booth-sheet', …); it goes
//             inside that component's shadow root, after its own styles. 'page' is CSS for the page
//             itself, e.g. to move levels-control.
//   flags     optional switches for differences in behaviour, read with `variant.flags.name`
//
// To add one: copy a version file, change it and add it to the list below.

import baseline from './baseline.js';
import singleVenue from './single-venue.js';
import noPois from './no-pois.js';
import singleVenueNoPois from './single-venue-no-pois.js';

export const variants = [baseline, singleVenue, singleVenueNoPois, noPois];

const KEY = 'sf-flat-map.variant';

// The version in the address (?variant=), else the last one picked, else the baseline.
export function activeVariant() {
  const id = new URLSearchParams(location.search).get('variant') ?? localStorage.getItem(KEY);
  return variants.find(v => v.id === id) ?? variants[0];
}

// Swaps the prototype for another version: it reloads, so the new one starts from a clean screen.
export function showVariant(id) {
  localStorage.setItem(KEY, id);
  const url = new URL(location.href);
  url.searchParams.set('variant', id);
  location.replace(url);
}

// The event data with the version's changes. Returns { data, pois }.
export function applyData(data, variant) {
  const { venues, pois = true } = variant.data ?? {};
  if (venues) {
    const site = data.location;
    site.venues = site.venues.filter(v => venues.includes(v.id));
    if (!site.venues.some(v => v.id === site.defaultVenue)) site.defaultVenue = site.venues[0]?.id;
  }
  return { data, pois };
}

// Adds the version's CSS to the page and to every component it names, in nested shadow roots too.
export function applyStyles(variant, root = document) {
  const { page, ...components } = variant.styles ?? {};
  const sheet = css => { const s = new CSSStyleSheet(); s.replaceSync(css); return s; };
  if (page && root === document) document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet(page)];
  const visit = scope => {
    for (const el of scope.querySelectorAll('*')) {
      if (!el.shadowRoot) continue;
      const css = components[el.localName];
      if (css) el.shadowRoot.adoptedStyleSheets = [...el.shadowRoot.adoptedStyleSheets, sheet(css)];
      visit(el.shadowRoot);
    }
  };
  if (Object.keys(components).length) visit(root);
}
