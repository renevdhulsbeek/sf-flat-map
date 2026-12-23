// Stand-ins for the SF Symbols used in the Figma screens (chevron.down, chevron.compact.up/down,
// magnifyingglass, list.bullet, map, xmark, and the interactive map's place, quick-link and place
// sheet glyphs).
// SF Symbols can't be used on the web, so these are simple strokes in
// currentColor at the symbol's point size. On iOS, use the real symbols.

const svg = (w, h, d, sw = 2) =>
  `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none" stroke="currentColor"
    stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

export const chevronForward = svg(9, 15, '<path d="M1.5 1.5 7.5 7.5l-6 6"/>', 2);
export const chevronDown = svg(12, 8, '<path d="M1.5 1.75 6 6.25l4.5-4.5"/>', 2.2);
export const chevronCompactUp = svg(16, 6, '<path d="M2 4.75 8 1.5l6 3.25"/>', 2.2);
export const chevronCompactDown = svg(16, 6, '<path d="M2 1.25 8 4.5l6-3.25"/>', 2.2);
export const magnifyingGlass = svg(20, 20, '<circle cx="8.5" cy="8.5" r="6.25"/><path d="m13.25 13.25 5 5"/>', 2);
export const locationFill = size =>
  `<svg width="${size}" height="${size}" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
    <path d="M11.2.8a.6.6 0 0 0-.66-.13L1.06 4.8a.6.6 0 0 0 .1 1.13l4.02.89.89 4.02a.6.6 0 0 0 1.13.1l4.13-9.48a.6.6 0 0 0-.13-.66Z"/></svg>`;
// list.bullet at 18pt (venue header) and map at 16pt (header button and the Maps tab).
export const listBullet = svg(18, 14,
  '<path d="M6.5 2h10M6.5 7h10M6.5 12h10"/><circle cx="2" cy="2" r=".6" stroke-width="2.4"/>' +
  '<circle cx="2" cy="7" r=".6" stroke-width="2.4"/><circle cx="2" cy="12" r=".6" stroke-width="2.4"/>', 1.8);
// map after Figma 3556:159327 (16pt Medium): own drawing, 15.6 × 14.8 in a 16px box.
export const mapSymbol = svg(16, 16,
  '<path d="M.8 4.9Q.8 4.1 1.5 3.7L4.7 1.9Q5.45 1.45 6.2 1.9L10.2 4.2 14 2.1Q14.9 1.6 14.9 2.5V11.5Q14.9 12.3 14.2 12.7L11 14.5Q10.25 14.9 9.5 14.5L5.45 12.25 1.7 14.3Q.8 14.8 .8 13.9Z"/><path d="M5.45 1.9V12.2M10.2 4.3V14.5"/>', 1.46);
// Filled glyphs at 13pt, white on the coloured pins and quick-link badges of the interactive map.
const glyph = (w, h, d) =>
  `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="currentColor" aria-hidden="true">${d}</svg>`;
export const heartFill = glyph(13, 12, '<path d="M6.5 11.6 1.6 6.9A3.3 3.3 0 0 1 6.5 2.4a3.3 3.3 0 0 1 4.9 4.5Z"/>');
// The favourite buttons' heart (Figma Favorite, 3708:5915 off and 3708:5912 selected): 15 × 14 at
// 16pt. One shape for both: the button's CSS strokes it when off and fills it when selected.
export const favouriteHeart = `<svg class="heart" width="17" height="16" viewBox="0 0 17 16" stroke-width="1.75" stroke-linejoin="round" aria-hidden="true">
    <path d="M8.5 14.9C4 12 1 8.9 1 5.6 1 2.9 2.8 1 5.2 1 6.7 1 7.8 1.8 8.5 3 9.2 1.8 10.3 1 11.8 1 14.2 1 16 2.9 16 5.6 16 8.9 13 12 8.5 14.9Z"/></svg>`;
export const starFill = glyph(13, 13, '<path d="m6.5.8 1.7 3.6 3.9.5-2.9 2.7.8 3.9-3.5-2-3.5 2 .8-3.9L.9 4.9l3.9-.5Z"/>');
export const calendarFill = glyph(13, 13,
  '<path d="M3 .6a.7.7 0 0 1 1.4 0v.8h4.2V.6a.7.7 0 0 1 1.4 0v.8h.5A2 2 0 0 1 12.5 3.4v7A2 2 0 0 1 10.5 12.4h-8a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2H3Zm-1.1 4.3v5.5c0 .3.3.6.6.6h8c.3 0 .6-.3.6-.6V4.9Z"/>' +
  '<rect x="3" y="6.4" width="2" height="2" rx=".5"/><rect x="5.5" y="6.4" width="2" height="2" rx=".5"/><rect x="8" y="6.4" width="2" height="2" rx=".5"/>');
export const questionCircle = `<svg width="13" height="13" viewBox="0 0 13 13" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" aria-hidden="true">
    <circle cx="6.5" cy="6.5" r="5.6"/><path d="M4.9 5a1.7 1.7 0 1 1 2.4 1.5c-.5.3-.8.6-.8 1.2"/><circle cx="6.5" cy="9.6" r=".3" fill="currentColor"/></svg>`;
export const forkKnife = `<svg width="11" height="13" viewBox="0 0 11 13" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" aria-hidden="true">
    <path d="M1 .8v3.4a1.8 1.8 0 0 0 3.6 0V.8M2.8.8v11.4"/><path d="M9.6 12.2V.8C8 1.6 7.2 3.4 7.2 5.6c0 1 .5 1.6 1.2 1.7h1.2" fill="currentColor"/></svg>`;
export const restroom = glyph(14, 13,
  '<circle cx="3.2" cy="1.6" r="1.4"/><path d="M1.6 3.6h3.2l1 4.4H4.4v4.4H2V8H.6Z"/><rect x="6.6" y=".4" width=".8" height="12.2" rx=".4"/>' +
  '<circle cx="10.8" cy="1.6" r="1.4"/><path d="M9.3 3.6h3c.5 0 .9.4.9.9v3.7h-1.1v4.2H9.5V8.2H8.4V4.5c0-.5.4-.9.9-.9Z"/>');
// The map type popover's Interactive Maps icon (Figma 3380:82485): an outlined location arrow, 24px.
// The path is Figma's; its stroke follows the row's colour (blue when selected, navy otherwise).
export const locationOutline = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
    <path d="M5.50038 10.5979C5.50189 10.8093 5.57133 11.0145 5.69843 11.1834C5.82554 11.3523 6.00357 11.4758 6.20625 11.5357L6.21876 11.5395L11.0954 12.9049L12.4609 17.7816L12.4647 17.7941C12.5247 17.9967 12.6483 18.1747 12.8171 18.3018C12.986 18.4289 13.1912 18.4983 13.4025 18.5H13.4213C13.6285 18.5019 13.8311 18.4385 14.0002 18.3187C14.1693 18.199 14.2964 18.029 14.3635 17.8329L18.4424 6.83601C18.4437 6.83276 18.4447 6.82942 18.4455 6.826C18.5065 6.64896 18.5165 6.45837 18.4745 6.2759C18.4325 6.09344 18.3401 5.92642 18.2079 5.79386C18.0756 5.6613 17.9089 5.56851 17.7265 5.52606C17.5441 5.4836 17.3535 5.49318 17.1763 5.5537L17.1663 5.55682L6.16749 9.63695C5.96833 9.70503 5.79617 9.835 5.67615 10.0079C5.55612 10.1808 5.49454 10.3875 5.50038 10.5979Z"/></svg>`;
export const xmark = svg(14, 14, '<path d="m1.5 1.5 11 11M12.5 1.5l-11 11"/>', 1.8);
// The place and booth sheets: figure.walk, square.and.arrow.up, checkmark.
export const figureWalk = glyph(11, 16,
  '<circle cx="6.4" cy="1.7" r="1.6"/><path d="M5.2 4.1c.7-.4 1.6-.3 2.1.3l1.2 1.6 1.8.7a.8.8 0 0 1-.6 1.5l-2-.8-.6-.7-.5 2.6 1.8 2.1.8 3.4a.8.8 0 0 1-1.6.4l-.7-3-1.5-1.6-.9 2.1-2.4 2.6a.8.8 0 0 1-1.2-1.1l2.2-2.3L4.4 6.3l-.9.6-.6 2a.8.8 0 0 1-1.6-.5l.7-2.4Z"/>');
export const squareArrowUp = svg(16, 18, '<path d="M8 11.5V1.5M4.8 4.5 8 1.3l3.2 3.2"/><path d="M5.5 7H3.8c-.9 0-1.6.7-1.6 1.6v6.3c0 .9.7 1.6 1.6 1.6h8.4c.9 0 1.6-.7 1.6-1.6V8.6c0-.9-.7-1.6-1.6-1.6h-1.7"/>', 1.6);
export const checkmark = svg(16, 16, '<path d="m3 8.5 3.2 3.2L13 4.5"/>', 2);
