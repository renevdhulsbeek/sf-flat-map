# SF flat map

Mobile prototype of the venue map (flat floor plan) with a level switcher. The design lives in the Figma file **Feature Forward · Q4 2027**:

- [Switch venue](https://www.figma.com/design/SmE1UIe9C6qhvXvV3SdshJ/Feature-Forward-%C2%B7-Q4-2027?node-id=1777-52821): the default map screen
- [Event menu](https://www.figma.com/design/SmE1UIe9C6qhvXvV3SdshJ/Feature-Forward-%C2%B7-Q4-2027?node-id=1971-44448): the venue menu
- [Sheet to switch level](https://www.figma.com/design/SmE1UIe9C6qhvXvV3SdshJ/Feature-Forward-%C2%B7-Q4-2027?node-id=1978-4638): the Venue Levels bottom sheet

Open `index.html` through a local web server (ES modules don't load from `file://`):

```sh
python3 -m http.server 5174
```

On a desktop browser the screen shows in a 402 × 874 frame (iPhone 16 Pro Max). Below 500px wide it fills the viewport and uses the device's safe areas.

## Structure

```
index.html     The map screen: wires the components to the venue data
components/    Web Components, one per Figma component
data/          Mock location: venues, levels and floor plans
assets/        Floor plan and icons exported from Figma
tokens/        Design tokens from the Figma Library (copied from the Time range slider repo)
fonts/         Brand fonts (Salesforce Sans, Avant Garde For Salesforce)
```

| Component | Figma |
| --- | --- |
| `<venue-header>` | Venue name and level card at the top |
| `<venue-menu>` | Event menu (venues at this location) |
| `<flat-map>` | Floor plan |
| `<levels-control>` | Levels control (floating pill on the right) |
| `<levels-sheet>` | Venue Levels bottom sheet |
| `<tab-bar>` | Navbar (static) |

## Behaviour

- **Venue menu:** tap the venue name or the chevron next to it to open the menu with the venues at this location. The current venue has a blue location badge. Tap a venue to close the menu, replace the title and show that venue's map; the level and the rest of the screen stay the same. Close with Escape or a tap outside the menu.
- **Levels control:** shows the current level. The up or down chevron turns grey when there is no level in that direction. Tap it to open the Venue Levels sheet.
- **Venue Levels sheet:** lists the levels, top first, with the current level in blue. Rows show the level name, or "Level {number}" when a level has no name. Tap a level to close the sheet and update the map, the level line in the header and the control. While the sheet is open, a scrim (#032D60 at 16%) dims the whole screen. Close with the X, Escape, a tap on the scrim or a swipe down on the grabber; the scrim fades out with the sheet.
- **Map zoom:** double tap zooms in by 50% and centers on the tapped point, unless the edge of the map prevents it. A two-finger double tap zooms out by the same step. Zoom runs from 100% to 200%. With a mouse, double-click zooms in and Shift or Alt + double-click zooms out. When zoomed in, drag to pan.

## Not in this prototype yet

- Floor plans: only Javits Center - North, Level 4 has a map in Figma, so every other venue and level shows a placeholder. Add the image to the venue's `maps` in `data/venue.js` (keyed by level number) when it's ready.
- All venues share the same levels for now.
- Search and the tab bar don't do anything yet.
- The transition when switching levels is marked TBD in Figma; the map cross-fades for now.
- The SF Symbols (chevrons, location arrow, magnifying glass, X) are drawn as simple SVG stand-ins.

## Fonts

The fonts are licensed. The four files in `fonts/` are the ones `fonts/fonts.css` loads. The deployed site serves these files, so check the license allows that.
