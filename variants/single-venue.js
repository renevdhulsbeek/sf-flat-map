export default {
  id: 'single-venue',
  name: 'Single venue w/POIs',
  changes: [
    'Only one venue: Javits Center North.',
    'The venue pill keeps its list icon. It opens the Explore sheet with the points of interest as a list instead of tiles, and no venue list (Figma 3464:84423).',
    'Tapping a point of interest opens its list in the same second sheet as in the baseline.',
  ],
  data: { venues: ['javits-north'] },
  flags: { poiLayout: 'list' },
  styles: {
    // Figma "Only flat maps - Single venue" (3464:84423): 40px of room at the bottom of the sheet.
    'explore-sheet': `
      :host(:not([mode="search"])) .sheet { padding-bottom: 39px; }   /* 40 minus the 1px border */
    `,
  },
};
