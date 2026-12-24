// The header of the place and booth sheets (Figma 3699:114044): a 48px outlined tile with the logo,
// the name with the venue and level under it, and the close button in the sheet's corner, over both.
//
//   <div class="head">
//     <span class="slot"></span>              the tile, from headTile(); hidden while empty
//     <div class="info">name, <p class="where"></p></div>
//     <button class="close">…</button>        see close-button.js
//   </div>
//
// Put closeButtonStyles before sheetHeadStyles.

import { boothParts, tileStyles } from './booth-row.js';

export const sheetHeadStyles = `${tileStyles}
  .head {
    position: relative;
    display: flex; align-items: center; gap: var(--space-12);
    padding: 8px 50px 8px 0;                              /* right: clear of the close button */
    color: var(--content-base-primary);
  }
  .head .slot { flex: none; }
  .head .slot:empty { display: none; }
  .head .tile {
    box-sizing: border-box;
    width: 48px; height: 48px;
    border: 1px solid #cfd8e5;                            /* no token: Figma stroke */
    border-radius: 12px;
    background: none;                                     /* over .tile.white: no fill, as in Figma. Logos need a transparent background */
  }
  .head .tile .num { font-size: 18px; }
  .head .tile .icon { display: grid; place-items: center; }
  .head .tile .icon > svg { width: auto; height: 22px; }
  .head .tile .art { display: grid; place-items: center; }   /* a search result's picture (explore-sheet.js) */
  .head .tile .art img { display: block; object-fit: cover; }
  .head .tile .crop { position: relative; overflow: hidden; }
  .head .tile .crop img { position: absolute; max-width: none; }
  .head .info { flex: 1 0 0; min-width: 0; min-height: 50px; display: flex; flex-direction: column; gap: var(--space-4); }
  .head .name {
    margin: 0;
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    font-family: var(--type-family-avant-garde-for-salesforce), system-ui, sans-serif;
    font-weight: var(--type-weight-semibold);
    font-size: 18px;                                      /* no token: Avant Garde Demi 18 (all sheet titles at 18, on request) */
    line-height: normal;
    letter-spacing: 0.25px;
  }
  .head .where {
    margin: 0;
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    font-family: var(--type-family-salesforce-sans), system-ui, sans-serif;
    font-size: 15px;                                      /* no token: Salesforce Sans Regular 15 */
    line-height: normal;
    letter-spacing: 0.01em;
  }
  .head .close { position: absolute; right: 0; top: 0; }
`;

// The tile for a place or booth: its logo, else its icon (markup, e.g. the map pin's glyph, with an
// optional colour), else its booth number or initials.
export function headTile(item) {
  if (item.icon && !item.logo) {
    const tile = document.createElement('span');
    tile.className = 'tile';
    tile.innerHTML = `<span class="icon" aria-hidden="true">${item.icon}</span>`;
    if (item.iconColor) tile.style.color = item.iconColor;
    return tile;
  }
  return boothParts(item)[0];
}
