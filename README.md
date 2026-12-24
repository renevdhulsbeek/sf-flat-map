# SF flat map

Mobile prototype of the venue map (flat floor plan) with a level switcher. The design lives in the Figma file **Feature Forward · Q4 2027**:

- [Switch venue](https://www.figma.com/design/SmE1UIe9C6qhvXvV3SdshJ/Feature-Forward-%C2%B7-Q4-2027?node-id=1777-52821): the default map screen
- [Venue maps - Explore POIs](https://www.figma.com/design/SmE1UIe9C6qhvXvV3SdshJ/Feature-Forward-%C2%B7-Q4-2027?node-id=3380-86619): the Explore sheet with categories and venues
- [Map - POI](https://www.figma.com/design/SmE1UIe9C6qhvXvV3SdshJ/Feature-Forward-%C2%B7-Q4-2027?node-id=3380-88339): the booth list sheet, stacked on the Explore sheet
- [POI - Mini sheet](https://www.figma.com/design/SmE1UIe9C6qhvXvV3SdshJ/Feature-Forward-%C2%B7-Q4-2027?node-id=1978-2287): the selected-booth mini sheet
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
data/          event.json: all content (venues, levels, floor plans, booths); tour.json: the guided tour
tour/          runner.js: plays the guided tour; recorder.js: records it as a video (?record)
variants/      Versions of the prototype, picked in the panel on the right (see Versions)
tools/         voice-over.mjs: generates the tour's voice-over with ElevenLabs
docs/          voice-over-script.md: the tour's narration as a readable script
assets/        Floor plan, sponsor logos and icons exported from Figma
tokens/        Design tokens from the Figma Library (copied from the Time range slider repo)
fonts/         Brand fonts (Salesforce Sans, Avant Garde For Salesforce)
```

| Component | Figma |
| --- | --- |
| `<venue-header>` | Venue pill and map button at the top |
| `<map-type-menu>` | Map type popover (Interactive Maps / Venue Maps) from the map button |
| `<interactive-map>` | Interactive Maps view: the venue on a street map, with places and quick links |
| `<ios-keyboard>` | Stand-in iPhone keyboard for the search page in the drawn phone |
| `<explore-sheet>` | Explore sheet: Points of Interest carousel and the venues at this location |
| `<flat-map>` | Floor plan |
| `<levels-control>` | Levels control (floating pill on the right) |
| `<levels-sheet>` | Venue Levels bottom sheet |
| `<search-sheet>` | Booth list sheet for a category (Salesforce Booths, Sponsors, …) |
| `<booth-sheet>` | POI mini sheet for the selected booth |
| `<place-sheet>` | Sheet for a place tapped on the Interactive Maps street map, and My Agenda |
| `<tab-bar>` | Navbar (static) |
| `<tour-player>` | Mini player (hidden; replaced by `<tour-sheet>`) |
| `<tour-sheet>` | Demo tour sheet: plays the guided tour, opened with a two-finger hold |
| `<tour-cursor>` | Touch indicator for the guided tour (not in Figma) |
| `<variant-panel>` | Versions panel to the right of the phone (not in Figma) |

## Versions

A panel to the right of the phone picks the version of the prototype to show, one at a time, and lists what it changes under the dropdown. Picking another reloads the page with that version (`?variant=id` in the address, so a link opens it directly). The panel also has a switch that shows or hides the header's map button. The minimise button tucks the panel into a small tab at the top right. The version, the switch and whether the panel is minimised are kept for the next visit. In a window too narrow for both, the phone moves left of the open panel. The panel is desktop-only and is hidden with `?record`.

Every version uses the same components and data; a version file in `variants/` only describes its differences, so a change to a shared component reaches every version. A version has:

- `id`, `name` and `changes` (the bullet list in the panel)
- `data`: `venues` (the ids to keep) and `pois: false` for a version without POIs
- `styles`: CSS keyed by component tag, added inside that component after its own styles (`page` is CSS for the page itself)
- `flags`: switches for differences in behaviour, read in the code as `variant.flags.name`

To add one, copy a version file, change it and add it to the list in `variants/index.js`.

On Venue Maps, the venue pill and Explore sheet follow the data:

- **One venue:** the Explore sheet shows only the Points of Interest carousel, without the venue list.
- **No POIs:** the Explore sheet shows only the venue list.
- **One venue and no POIs:** the venue pill has no list icon and tapping it does nothing.

Interactive Maps' search page is the same in every version. The guided tour is written for the baseline: in other versions some of its steps find nothing to tap.

## Data

All content is in [`data/event.json`](data/event.json); the components only render what they're given. `index.html` fetches the file on load, so editing the JSON changes the app without touching code. To switch to a live source later, serve the same shape from an API and change `DATA_URL` in `index.html`.

```jsonc
{
  "location": {
    "defaultVenue": "javits-north",        // venue id shown on load
    "defaultLevel": 4,                     // level number shown on load
    "levels": [                            // top level first
      { "number": 4, "name": "Exhibition Hall" }      // name optional: falls back to "Level {number}"
    ],
    "venues": [
      { "id": "javits-north", "name": "Javits Center North",
        "maps": { "4": "assets/map-level-4.png" },    // floor plan per level number; missing = placeholder
        "boothPositions": { "4": { "201": [468, 740] } } }  // per level: booth number → point in the floor plan image, in its own px
    ]
  },
  "booths": {
    "salesforce": [                        // shown with the number instead of a logo
      { "number": 1, "name": "…", "location": "Level 4 - Exhibition Hall", "level": 4 }
    ],
    "sponsors": [
      { "name": "…", "location": "Level 4 - Room 409", "level": 4,   // level: selected when the booth is tapped
        "booth": "201", "color": "#6bc367",                         // badge text and color
        "logo": { "src": "assets/sponsors/….png", "w": 32, "h": 32,  // logo box in px
                  "crop": { "left": -7.14, "top": -7.14, "width": 114.29, "height": 114.29 } } }  // optional, in %
    ]
  }
}
```

Image paths are relative to `index.html`. A logo without `crop` is scaled to fit its box. A sponsor without `logo` shows its initials as a placeholder. An optional `mark` (same shape as `logo`) is the compact version from Figma, used in the booth list; the sheets keep using `logo`.

[`data/sponsors.json`](data/sponsors.json) is the event's exhibitor export (names, tiers, descriptions, logo URLs; no booth numbers). The Groundbreaker and Navigator sponsors use its names and the logos from its `logoUrl`s, resized to 256px. Box and Google logos are the companies' site icons; Cisco and TikTok come from [Simple Icons](https://simpleicons.org). Swap in official brand assets before using this outside a prototype.

The badge color is the sponsor tier: blue `#8ecaf2` for Innovator (1xx), and the floor plan's area colors for the rest: green `#44c65a` for Groundbreaker (201–207) and purple `#ae7bee` for Navigator (302–311). Groundbreakers and Navigators get their area's booth numbers in the order of `data/sponsors.json` (alphabetical); that's a placeholder until the real booth assignments are known. Innovator booth numbers follow the sponsor legend at the bottom of `assets/map-level-4.png`. JUNE doesn't have a logo yet, so it shows initials.

## Guided tour

The Demo tour sheet ([Demo tour sheet](https://www.figma.com/design/SmE1UIe9C6qhvXvV3SdshJ/Feature-Forward-%C2%B7-Q4-2027?node-id=3448-96791)) plays a guided tour of the prototype. Hold two fingers on the screen for 1.5 seconds to open it (with a mouse: hold Shift or Alt while pressing), or press T on the keyboard; T hides it again. It has play / pause, the tour's progress and length, and a 1x / 2x speed switch. Play hides the sheet so the tour has the whole screen; closing it with X or a swipe pauses the tour. In the tour, a cursor taps through the real interface, step by step, in step with a voice-over of the narration in [`docs/voice-over-script.md`](docs/voice-over-script.md). The old mini player at the top ([Mini player](https://www.figma.com/design/SmE1UIe9C6qhvXvV3SdshJ/Feature-Forward-%C2%B7-Q4-2027?node-id=2399-1923)) is hidden and no longer wired up; the tour also plays from the Record tour button on `?record`.

- **Player:** the button plays and pauses; the track fills as the tour goes. Play at the start (or after the end) resets the screen first: default venue and level, nothing open, 100% zoom. Touching the prototype while the tour plays pauses it; the button resumes. Pausing pauses the voice-over too.
- **Sync:** each step plays its clip from `assets/tour/`, and the tour's clock follows the clip, so the cursor waits if the audio loads slowly. After a clip ends, the step runs on to its `duration`. If the browser can't play the audio, the tour runs silently on its own clock.
- **Cursor:** a 30px translucent dark circle with a white ring, like the touches iOS shows in screen recordings, so it reads on the blue map and on the white sheets. A tap presses it in and sends out a ripple; a pinch or two-finger double tap shows a second circle.
- **Timeline:** [`data/tour.json`](data/tour.json) has one entry per sentence group of the script: its `text`, its `audio` and `duration` (written by the voice-over tool below) and the `actions` the cursor performs. An action starts on a spoken word: `"word": "pinch"`, with `nth` when the word is said more than once in the step and `delay` for seconds after it. The word times come from `assets/tour/timings.json`; a cursor that has to travel leaves 0.6s early so it arrives, or taps, on the word. `at` (seconds into the step) is used when an action has no word, or the word isn't found. Targets are names such as `venue`, `level-down`, `chip:sponsors`, `sponsor:Kosmos` or `map@437,930` (a point in the floor plan image); `index.html` maps the names to elements. The action types are listed in [`tour/runner.js`](tour/runner.js). Taps click the real buttons; zoom, pinch and pan use small methods on `<flat-map>` that do what the gestures do.

### Generating the voice-over

[`tools/voice-over.mjs`](tools/voice-over.mjs) turns each step's `text` in `data/tour.json` into an MP3 with [ElevenLabs](https://elevenlabs.io), one clip per step. Run it on your own machine with your own ElevenLabs key:

1. Create a `.env` file in the project root (it's git-ignored, never commit it):
   ```sh
   ELEVENLABS_API_KEY=your-key
   ELEVENLABS_VOICE_ID=the-voice-id
   # ELEVENLABS_MODEL=eleven_multilingual_v2   (the default)
   ```
2. Check what it will do, without calling ElevenLabs: `npm run voice-over -- --dry-run`
3. Generate: `npm run voice-over`

It writes `assets/tour/<step id>.mp3`, the time each word is spoken in `assets/tour/timings.json`, and each step's `audio` and `duration` (the clip plus a 0.6s pause) in `data/tour.json`. Each request includes the text before and after the step, so the clips keep one tone and pace. Running it again only regenerates steps whose text, voice or model changed (`assets/tour/manifest.json` remembers); `--force` redoes all of them and `--only intro,header` redoes just those. The whole script is about 2,200 characters.

After editing a step's `text`, run it again and check that the step's action words are still in the text. When a word is missing, the tour warns in the console and falls back to `at`.

### Recording the tour as a video

To share the tour as a video file, open the prototype with `?record` at the end of the address (`http://127.0.0.1:5174/?record`) in Chrome or Brave. A **Record tour** button appears top right, outside the phone.

1. Make the window tall enough to show the whole phone plus the browser's sharing bar: about 1000px of page.
2. Press **Record tour**. The browser asks to share this tab: tick **Share tab audio** and press Share. Recording starts a second later, once the sharing bar has appeared. If the phone doesn't fit, it says how much taller to make the window.
3. Keep the tab visible, don't resize the window and don't touch the prototype (touching it pauses the tour). The tour plays from the start, about 2.5 minutes.
4. When it ends, `venue-map-tour.mp4` downloads: the phone with its bezel and the voice-over, at your screen's resolution. Pressing the button again stops early.

[`tour/recorder.js`](tour/recorder.js) does this with the browser's own screen capture, cropped to the phone. Two things keep the MP4 playable in QuickTime, Keynote and Safari: the captured phone is redrawn into a canvas of a fixed size and that canvas is recorded (Chromium's MP4 recorder writes captured tab video that Apple's decoder rejects), and the phone stays full size while recording, so the recorded area never changes size. Other browsers record the whole tab, as WebM if they can't make MP4.

## Behaviour

- **Explore sheet:** tap the venue pill in the header to open the Explore sheet over a scrim. Under "Points of Interest" a carousel of tiles scrolls sideways ([Figma](https://www.figma.com/design/SmE1UIe9C6qhvXvV3SdshJ/Feature-Forward-%C2%B7-Q4-2027?node-id=3464-85584)): Salesforce Booths, Sponsors, Food & Beverages, Water Refill Stations, Transport & Parking, Information & Help, Entrances & Exits and Restrooms. Transport & Parking, Information & Help, Entrances & Exits and Restrooms have no picture in Figma yet and use stand-in line icons. Tapping a tile opens its list in a second sheet (see Booth lists). Below are the venues at this location, with a blue pin on the current one. Tap a venue to close the sheet, replace the venue name and show that venue's map; the level and the rest of the screen stay the same. Close with the X, Escape, a tap on the scrim or a swipe down on the handle.
- **Levels control:** shows the current level. Tap the up or down chevron to switch one level without opening a sheet; a chevron turns grey and stops responding when there is no level in that direction. Tap the level number to open the Venue Levels sheet.
- **Levels sheet** ([Figma](https://www.figma.com/design/SmE1UIe9C6qhvXvV3SdshJ/Feature-Forward-%C2%B7-Q4-2027?node-id=3444-95794)): a floating sheet, 8px in from the screen's edges, titled with the venue's name. It lists the levels, top first, with the current level's badge in navy. Rows show the level name, or "Level {number}" when a level has no name. Tap a level to close the sheet and update the map and the control. Close with the X, Escape, a tap outside the sheet or a swipe down on the grabber.
- **Reset zoom** ([Centre](https://www.figma.com/design/SmE1UIe9C6qhvXvV3SdshJ/Feature-Forward-%C2%B7-Q4-2027?node-id=3409-92479)): on Venue Maps, a button with a blue dot appears at the bottom left, level with the levels control, once the floor plan is zoomed in (double tap, pinch or trackpad pinch), panned or not. Tapping it zooms back out to 100% and the button fades away. It moves up with the levels control while the booth mini sheet is open. <flat-map> marks the zoomed state with a `zoomed` attribute and a `zoomedchange` event.
- **Map type popover:** the round map button next to the venue pill opens a popover with Interactive Maps and Venue Maps; the current type is blue. Tap one to switch; Escape or a tap outside closes it.
- **Interactive Maps** ([Map - Venue](https://www.figma.com/design/SmE1UIe9C6qhvXvV3SdshJ/Feature-Forward-%C2%B7-Q4-2027?node-id=3380-82055)): the venue on a street map, with its pin, your location and places around it (Executive Support, Parc, restrooms, Theater, Trailblazer Forest). Drag (or scroll with a trackpad) to look around; the Centre button at the bottom left goes back to the starting view. The header's pill becomes a "Search on map" field, and quick links (My Agenda, My Favorites, Recommendations) sit under it and scroll sideways. The map button, levels control and tab bar are the same as on Venue Maps. Tapping the search field cross-fades to a full-screen search page ([Map - Explore](https://www.figma.com/design/SmE1UIe9C6qhvXvV3SdshJ/Feature-Forward-%C2%B7-Q4-2027?node-id=3409-90930)), the Explore sheet in search mode: a focused search field with the close button replaces the title, and the same points of interest as on Venue Maps (the tile carousel, or the list or nothing in versions that change it) sit under a "Nearby" heading, so a change to them reaches both views; its Venues list is the same as on Venue Maps (Javits Center North and South), and picking one also changes the name under the street map's venue pin; venues and closing work as on Venue Maps, but a chip's booth list rises as a bottom sheet over a scrim ([Map - POI](https://www.figma.com/design/SmE1UIe9C6qhvXvV3SdshJ/Feature-Forward-%C2%B7-Q4-2027?node-id=3409-91348)) and the search page stays put; closing it (X, a tap on the scrim, Escape or a swipe down) goes back to the search page. Once the keyboard is up, the placeholder's second word types itself ("Search Sessions"), stays 3 seconds, backspaces and types the next: Sessions, Sponsors, Workshops, Experiences, round and round (with reduced motion the word just changes). The keyboard comes up with it: in the drawn phone a stand-in iOS keyboard (`<ios-keyboard>`) slides up and types into the field; on a phone, iOS shows its own. It goes down on return or when the field loses focus. Typing ([Map - Search](https://www.figma.com/design/SmE1UIe9C6qhvXvV3SdshJ/Feature-Forward-%C2%B7-Q4-2027?node-id=3380-83021)) turns the field white with a blue outline and swaps the chips and venues for the places whose name contains the text ("Tra" finds Trailblazer Forest, Restaurant, Refill Station and Coffee Bar), each with its picture, walking time, venue and level; with no match it says so. Tapping a result goes back to the map and opens that place's sheet (Trailblazer Forest also selects its pin). Picking a booth there switches to Venue Maps to show it. The map is a picture of the Javits Center and the streets around it (`assets/interactive/map.webp`), not a live map; My Favorites and Recommendations don't do anything yet. Switching opens with the view centred and closes the booth mini sheet.
- **Place sheet** ([Map - POI Detail](https://www.figma.com/design/SmE1UIe9C6qhvXvV3SdshJ/Feature-Forward-%C2%B7-Q4-2027?node-id=3380-83331)): on Interactive Maps, tap a place's pin (or focus it and press Enter) and it grows to 64px while a floating sheet rises over the tab bar: a header with a logo tile, the place's name and the venue and level ([Sheet](https://www.figma.com/design/SmE1UIe9C6qhvXvV3SdshJ/Feature-Forward-%C2%B7-Q4-2027?node-id=3699-114044), shared with the booth mini sheet in `components/shared/sheet-head.js`; a place without a logo shows its pin's icon, a booth its number or initials), a blue walking-time button (worked out from the distance to your location; Trailblazer Forest is 3 mins as in Figma), favourite and share buttons and, where Figma shows one, the next session there (Trailblazer Forest's Theater session, with an Add to agenda toggle that switches to Added). The map pans if the pin would sit under the sheet, and the levels control and Centre button step aside. Tap another pin to switch; tap the map, the X, Escape or swipe down to close. Dragging from a pin still pans the map. The favourite button toggles between an outlined heart and a filled pink one ([off](https://www.figma.com/design/SmE1UIe9C6qhvXvV3SdshJ/Feature-Forward-%C2%B7-Q4-2027?node-id=3708-5915), [selected](https://www.figma.com/design/SmE1UIe9C6qhvXvV3SdshJ/Feature-Forward-%C2%B7-Q4-2027?node-id=3708-5912)); places with a pink pin start selected, and the choice lasts until the page reloads (the pin doesn't change with it). Switching it on throws a little pink confetti out from the heart (not with reduced motion). Walking time and share don't do anything yet.
- **My Agenda** ([Figma](https://www.figma.com/design/SmE1UIe9C6qhvXvV3SdshJ/Feature-Forward-%C2%B7-Q4-2027?node-id=3436-94979)): the My Agenda quick link opens the same floating sheet with "My Agenda", the venue and level, Nearby and Today filter pills (Today on at first) and the agenda's session cards, each with Add to agenda and a favourite button. The sessions come from `agenda` in data/event.json; each says which pill lists it. The pills are toggles that combine: a session shows when it matches every pill that's on, and with both off all sessions show. Closing and swiping work as for a place; tapping a pin switches the sheet to that place. Tapping a card (anywhere but its buttons) sends the sheet down and brings it back up with the session's place, its pin selected (both cards are in Trailblazer Forest; `place` in the data). On these cards Add to agenda starts in its Selected state ([Figma](https://www.figma.com/design/SmE1UIe9C6qhvXvV3SdshJ/Feature-Forward-%C2%B7-Q4-2027?node-id=3439-95282)): light blue, a check and a blue label. The favourite buttons toggle as on a place's sheet, and start selected.
- **Full sheet** ([Map - POI Full sheet](https://www.figma.com/design/SmE1UIe9C6qhvXvV3SdshJ/Feature-Forward-%C2%B7-Q4-2027?node-id=3439-95124)): drag the handle of the place or My Agenda sheet up and it grows with your finger, widening to the full screen width; let go past halfway (or flick up) and it snaps to full size, 64px from the top over a light scrim, with 40px top corners. Drag down and it shrinks with your finger to its minimal height, 166px ([Map - POI Detail minimized](https://www.figma.com/design/SmE1UIe9C6qhvXvV3SdshJ/Feature-Forward-%C2%B7-Q4-2027?node-id=3380-83504)): title, venue and the walking-time button. On release it settles on the nearest of minimal, the floating card or full (a flick goes on to the next one); dragging below the minimal height closes it. A tap on the scrim brings a full sheet back to the card. With the sheet open, tapping another POI (or My Agenda) cross-fades the old content into the new and keeps the sheet's size; as a card it glides to the new content's height.
- **Booth lists:** tapping a category chip in the Explore sheet opens a second sheet on top, titled "Salesforce Booths" or "Sponsor Booths" (other categories use the chip's name), and pushes the Explore sheet back (370px wide at 60%, the iOS stacked-sheet look). Salesforce Booths lists made-up booths with a number instead of a logo; Sponsors lists logos and names from Figma, without booth number pills (the booth mini sheet doesn't show one either). Each booth is a card with its tile, name, location and, on Interactive Maps only, walking time (Venue Maps can't tell where you are) ([List item](https://www.figma.com/design/SmE1UIe9C6qhvXvV3SdshJ/Feature-Forward-%C2%B7-Q4-2027?node-id=3556-158878)); the times are stand-ins worked out from the name (`components/shared/walk.js`), the same as on the place sheet. A search field under the title ([Sheet](https://www.figma.com/design/SmE1UIe9C6qhvXvV3SdshJ/Feature-Forward-%C2%B7-Q4-2027?node-id=3556-158856)) filters the list by name and is empty again each time the sheet opens. The other categories have no places yet and say so. The list scrolls underneath the title, whose background is opaque. There's no browser scrollbar: a thin 4px one ([Scrollbar](https://www.figma.com/design/SmE1UIe9C6qhvXvV3SdshJ/Feature-Forward-%C2%B7-Q4-2027?node-id=3409-91654)) shows while the list scrolls and fades out shortly after. Close with the X, Escape, a tap outside the sheet or a swipe down on the handle: the Explore sheet comes back to the front.
- **Selecting a booth:** tapping a booth in a booth list closes both sheets, opens the mini sheet with that booth ([Figma](https://www.figma.com/design/SmE1UIe9C6qhvXvV3SdshJ/Feature-Forward-%C2%B7-Q4-2027?node-id=3440-95535): a floating sheet with the booth's logo or number in an outlined tile, its name, the venue and level, a favourite button that toggles as on the place sheet (and shares its state), and a share button that doesn't do anything yet; Figma's walking-time button is left out on Venue Maps; tapping the name goes back to the booth list, which then opens on its own over a scrim, 64px from the top, like the other full sheets), and selects the booth's level, so the map and Levels control update. The Levels control moves up above the mini sheet. A sponsor booth also gets a location pin on the map, centered over the booth's number on the floor plan with its tip 8px above it; for the logo tiles (booths 101–105) it's centered over the tile, 8px above its top edge. The point is looked up by booth number in the venue's `boothPositions` (the top-center of the number or tile). The pin enters with a jump: it pops out of the booth, rises 20px, lands and rebounds a little (with reduced motion it just appears). It keeps its size and that 8px gap at every zoom and goes away when the mini sheet closes. Salesforce booths don't get a pin yet. Tap the mini sheet's title or flick its grabber up to go back to the list; close it with the X, Escape or a swipe down.
- **Map zoom and pan:** the map starts at 100%, 16px from the left and right edges and vertically centered (`RAISE` in `components/flat-map.js` moves it off center), and never gets smaller. Double tap zooms in by 75% and moves the tapped point to the center of the screen; a two-finger double tap zooms out by 75% (steps: 100, 175, 250, 300%). Pinch zooms gradually around the fingers and never rotates the map. Zoom goes up to 300%. When the map is wider than the screen, press-drag pans it, but its edges never come more than 16px inside the screen; a side that still fits stays centered. With a mouse: double-click zooms in, Shift or Alt + double-click zooms out, a trackpad pinch zooms, drag pans.

## Not in this prototype yet

- Floor plans: only Javits Center North, Level 4 has a map in Figma, so every other venue and level shows a placeholder. Add the image to the venue's `maps` in `data/event.json` (keyed by level number) when it's ready.
- All venues share the same levels for now.
- Salesforce booths have no position on the map, so they don't get a pin; the booth lists have no search field.
- The Figma search screen has a scrim behind the sheet; it's left out to match the Venue Levels sheet.
- The tab bar doesn't do anything yet.
- The transition when switching levels is marked TBD in Figma; the map cross-fades for now.
- The SF Symbols (chevrons, location arrow, magnifying glass, X, play, pause) are drawn as simple SVG stand-ins.

## Fonts

The fonts are licensed. The four files in `fonts/` are the ones `fonts/fonts.css` loads. The deployed site serves these files, so check the license allows that.
