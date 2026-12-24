// Booth row content shared by the Explore The Map list (<search-sheet>) and the selected-booth
// mini sheet (<booth-sheet>): a number tile or logo, the name and location, and the booth badge.
//
// boothParts(booth, { scale, tile, badge, mark, walk }) returns the nodes to put in a flex row:
//   scale   logo size multiplier (1 in the list, 44/32 in the mini sheet where the logo is 44px)
//   tile    true: logos sit in a white 40px tile (list). false: the logo stands alone (mini sheet).
//   badge   true shows the booth number pill after the text. Off everywhere for now: the Sponsor
//           Booths list and the booth mini sheet both hide it.
//   mark    true: the sponsor's compact mark (booth.mark, from Figma) where there is one, else its logo
//   walk    minutes on foot, shown at the end of the row; left out when it isn't given

import { figureWalk } from './icons.js';

// The tile alone, for the sheet header (sheet-head.js).
export const tileStyles = `
  .tile {
    position: relative;
    width: 40px; height: 40px;
    flex: none;
    overflow: hidden;
    border-radius: var(--radius-medium);
    display: grid; place-items: center;
  }
  .tile.white { background: var(--surface-base-primary-default); }
  .tile .num {
    color: var(--content-base-primary);
    font-family: var(--type-family-avant-garde-for-salesforce), system-ui, sans-serif;
    font-weight: var(--type-weight-semibold);
    font-size: 18px;
  }
  .logo { position: relative; overflow: hidden; }
  .logo img { position: absolute; max-width: none; }
`;

export const boothRowStyles = `${tileStyles}
  .text {
    flex: 1 0 0;
    min-width: 0;
    display: flex; flex-direction: column;
    color: var(--content-base-primary);
    text-align: left;
  }
  .name, .where { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; line-height: 20px; }
  .name {
    font-family: var(--type-family-salesforce-sans), system-ui, sans-serif;
    font-weight: var(--type-weight-bold);
    font-size: 16px;
  }
  .where {
    font-family: var(--type-family-salesforce-sans), system-ui, sans-serif;
    font-weight: var(--type-weight-regular);
    font-size: 15px;
    letter-spacing: -0.25px;
  }
  .walk {
    flex: none;
    display: flex; align-items: center; gap: 2px;
    opacity: 0.6;
    color: var(--content-base-primary);
    font-family: var(--type-family-salesforce-sans), system-ui, sans-serif;
    font-weight: var(--type-weight-regular);
    font-size: 13px;
    line-height: 24px;
    white-space: nowrap;
  }
  .walk .figure { width: 16px; height: 16px; display: grid; place-items: center; }
  .walk svg { width: auto; height: 14px; }               /* SF figure.walk at 13pt */
  .badge {
    box-sizing: border-box;
    min-width: 40px; height: 24px;
    flex: none;
    padding: 3px 8px 4px;
    display: grid; place-items: center;
    border-radius: var(--radius-xx-large);
    color: #000;
    font: 600 13px/20px -apple-system, 'SF Compact Text', system-ui, sans-serif;   /* SF Compact Semibold in Figma */
    letter-spacing: -0.25px;
  }
`;

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

const initials = name => name.split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();

export function boothParts(booth, { scale = 1, tile = true, badge: showBadge = false, mark = false, walk } = {}) {
  const { number, name, location, booth: code, color } = booth;
  const logo = (mark && booth.mark) || booth.logo;
  const parts = [];

  if (logo) {
    const box = el('span', 'logo');
    const size = logo === booth.mark ? 1 : scale;         // marks are already at their size in the list
    box.style.width = `${logo.w * size}px`;
    box.style.height = `${logo.h * size}px`;
    const img = el('img');
    img.src = logo.src;
    img.alt = `${name} logo`;
    // With a crop, place the image exactly as in Figma; without one, fit the whole image in the box.
    const c = logo.crop ?? { left: 0, top: 0, width: 100, height: 100 };
    Object.assign(img.style, { left: `${c.left}%`, top: `${c.top}%`, width: `${c.width}%`, height: `${c.height}%` });
    if (!logo.crop) img.style.objectFit = 'contain';
    box.append(img);
    const wrap = el('span', tile ? 'tile white' : 'tile');
    wrap.append(box);
    parts.push(wrap);
  } else {
    // Salesforce booths show their number. A sponsor without a logo shows its initials as a
    // placeholder until a logo is added in data/event.json.
    const wrap = el('span', number != null ? 'tile white number' : 'tile white');
    wrap.append(el('span', 'num', number ?? initials(name)));
    parts.push(wrap);
  }

  const text = el('span', 'text');
  text.append(el('span', 'name', name), el('span', 'where', location));
  parts.push(text);

  if (code && showBadge) {
    const badge = el('span', 'badge', code);
    badge.style.background = color;
    badge.setAttribute('aria-label', `Booth ${code}`);
    parts.push(badge);
  }
  if (walk != null) {
    const eta = el('span', 'walk');
    eta.setAttribute('aria-label', `${walk} minute${walk === 1 ? '' : 's'} on foot`);
    const figure = el('span', 'figure');
    figure.innerHTML = figureWalk;
    eta.append(figure, `${walk} min`);
    parts.push(eta);
  }
  return parts;
}
