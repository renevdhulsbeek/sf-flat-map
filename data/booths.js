// Mock booths for the "Explore The Map" sheet. `level` is the level number in `location`;
// tapping a booth selects that level on the map.
//
// Salesforce booths are made up for the prototype. They show a number instead of a logo.
// Sponsor booths are copied from the Figma reference (Sponsor booths, node 1741:47198), including
// the badge colors and booth numbers. `crop` places each logo in its tile exactly as in Figma:
// the image box size and the image's position and size inside it, in %.

export const salesforceBooths = [
  { number: 1, name: 'Agentforce Demo Zone', location: 'Level 4 - Exhibition Hall', level: 4 },
  { number: 2, name: 'Data Cloud Studio', location: 'Level 4 - Exhibition Hall', level: 4 },
  { number: 3, name: 'Slack Lounge', location: 'Level 4 - Exhibition Hall', level: 4 },
  { number: 4, name: 'Tableau Viz Lab', location: 'Level 4 - Exhibition Hall', level: 4 },
  { number: 5, name: 'MuleSoft Integration Hub', location: 'Level 4 - Exhibition Hall', level: 4 },
  { number: 6, name: 'Service Cloud Showcase', location: 'Level 3 - Meeting Room 302', level: 3 },
  { number: 7, name: 'Commerce Cloud Corner', location: 'Level 3 - Meeting Room 305', level: 3 },
  { number: 8, name: 'Security & Trust Booth', location: 'Level 2 - Room 214', level: 2 },
];

const GREEN = '#6bc367', PURPLE = '#a67de7';   // no tokens: badge colors from Figma

export const sponsorBooths = [
  { name: 'Bandwidth', location: 'Level 4 - Room 409', level: 4, booth: '201', color: GREEN,
    logo: { src: 'assets/sponsors/bandwidth.png', w: 32, h: 32 } },
  { name: 'Flosum', location: 'Level 4 - Room 409', level: 4, booth: '202', color: GREEN,
    logo: { src: 'assets/sponsors/flosum.png', w: 32, h: 31, crop: { left: -32.45, top: 0, width: 164.9, height: 100 } } },
  { name: 'Knak', location: 'Level 4 - Room 409', level: 4, booth: '203', color: GREEN,
    logo: { src: 'assets/sponsors/knak.png', w: 32, h: 32, crop: { left: -7.14, top: -7.14, width: 114.29, height: 114.29 } } },
  { name: 'PandaDoc', location: 'Level 4 - Room 409', level: 4, booth: '204', color: GREEN,
    logo: { src: 'assets/sponsors/pandadoc.png', w: 32, h: 32, crop: { left: -14.12, top: -14.12, width: 128.24, height: 128.24 } } },
  { name: 'Outreach', location: 'Level 4 - Room 409', level: 4, booth: '201', color: PURPLE,
    logo: { src: 'assets/sponsors/outreach.png', w: 32, h: 32, crop: { left: -7.14, top: -7.14, width: 114.29, height: 114.29 } } },
  { name: 'Grax', location: 'Level 4 - Room 409', level: 4, booth: '201', color: PURPLE,
    logo: { src: 'assets/sponsors/grax.png', w: 28, h: 28 } },
];
