// Mock venue. Levels are listed top level first, as in the sheet.
// `name` is optional: without it the UI shows "Level {number}".
// `map` is optional: only Level 4 has a floor plan from Figma so far.

export const venue = {
  name: 'Javits Center - North',
  defaultLevel: 4,
  levels: [
    { number: 4, name: 'Exhibition Halls', map: 'assets/map-level-4.png' },
    { number: 3, name: 'Meeting Rooms' },
    { number: 2, name: 'Conference Rooms & Auditoriums' },
  ],
};
