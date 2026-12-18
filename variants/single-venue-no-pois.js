export default {
  id: 'single-venue-no-pois',
  name: 'Single venue wo/POIs',
  changes: [
    'Only one venue (Javits Center North) and no POIs.',
    'The venue pill has no list icon, and tapping it does nothing: there is no Explore sheet.',
  ],
  data: { venues: ['javits-north'], pois: false },
};
