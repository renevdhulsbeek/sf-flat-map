// Stand-ins for the SF Symbols used in the Figma screens (chevron.down, chevron.compact.up/down,
// magnifyingglass, list.bullet, map, xmark). SF Symbols can't be used on the web, so these are simple strokes in
// currentColor at the symbol's point size. On iOS, use the real symbols.

const svg = (w, h, d, sw = 2) =>
  `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none" stroke="currentColor"
    stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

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
export const mapSymbol = svg(18, 16,
  '<path d="M1 3.2 6 1l6 2.2L17 1v11.8L12 15l-6-2.2L1 15Z"/><path d="M6 1v11.8M12 3.2V15"/>', 1.5);
export const xmark =svg(14, 14, '<path d="m1.5 1.5 11 11M12.5 1.5l-11 11"/>', 1.8);
