// Mock location with its venues. The levels are shared by all venues for now; each venue has
// its own floor plans, keyed by level number.
// Level `name` is optional: without it the UI shows "Level {number}".
// A missing floor plan shows a placeholder. Only Javits North, Level 4 has one from Figma so far.

export const location = {
  defaultVenue: 'javits-north',
  defaultLevel: 4,
  levels: [                                // top level first, as in the sheet
    { number: 4, name: 'Exhibition Halls' },
    { number: 3, name: 'Meeting Rooms' },
    { number: 2, name: 'Conference Rooms & Auditoriums' },
  ],
  venues: [
    { id: 'javits-north', name: 'Javits Center - North', maps: { 4: 'assets/map-level-4.png' } },
    { id: 'javits-south', name: 'Javits Center - South', maps: {} },
  ],
};
