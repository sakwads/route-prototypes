# RouTe · device prototypes

Clickable prototypes of RouTe, a fleet routing and field sales platform. One prototype, six devices, four journeys, switched by device frame.

## Read the case study

The prototypes go with a four-part case study on Medium:

1. [RouTe Pt I: Designing the morning before the trucks roll](https://medium.com/@sakwads/route-pt-i-designing-the-morning-before-the-trucks-roll-2d6ec8a88cf8)
2. [RouTe Pt II: Twenty minutes at 5 AM](https://medium.com/@sakwads/route-pt-ii-twenty-minutes-at-5-am-011f43a59538)
3. [RouTe Pt III: A driver's day, one stop at a time](https://medium.com/@sakwads/route-pt-iii-a-drivers-day-one-stop-at-a-time-0a6603dab39f)
4. [RouTe Pt IV: Command center, the whole country on one fold](https://medium.com/@sakwads/route-pt-iii-command-center-the-whole-country-on-one-fold-0acbb68e42d7)

## Routes

| Path | Device | Persona | Product | State |
|---|---|---|---|---|
| `/android` | Google Pixel 11 (412 × 923) | Driver | Driver app, Material 3 Expressive | Clickable |
| `/wearos` | Wear OS watch, 45 mm | Driver | Driver app on the wrist | Clickable |
| `/iphone` | iPhone 18 Pro (402 × 874) | Region lead | Lead app | Clickable |
| `/applewatch` | Apple Watch Ultra 3 | Region lead | Lead app on the wrist | Clickable |
| `/tablet` | iPad Pro 13″, landscape (1376 × 1032) | Region lead | Region dashboard | Clickable |
| `/duo` and `/duo-open` | iPhone Duo, outer (466 × 678) and inner (951 × 669) display | National lead | Central Command | Clickable |

`/` is the chooser. `?frame=iphone` also works. Screens are hash routes (`/android#/shop`), so any state can be linked.

## Run it

```
node server.js          # serves dist/ on http://localhost:4173 (no install needed, dist is prebuilt)
npm install             # only if you want to change the source
npm run build           # or: npm run dev (rebuilds on save)
```

`server.js` has `/health` and reads `PORT`, so it deploys to Railway as is.

## How it works

- **Device registry.** `src/devices.ts` holds every device. The switcher, the frame renderer and the system UI read from it.
- **Frame.** `src/shell/Frame.tsx` draws the body, buttons, cutout, status bar and bottom zone from a registry entry and scales it to the window.
  On a phone (under 560 px wide) or a touch tablet the frame drops away and the app runs full screen on the safe areas. Watches always stay in their case.
- **System UI.** The status bar uses the platform font: SF Pro on Apple devices when the machine has it, Roboto on Android. Everything the app draws uses Figtree, with DM Mono for identifiers and stacked numbers.
- **Demo panel (desktop).** Switches device and theme (Light, Dark, System), jumps to any moment of the day, and resets the story.
- **State.** Each app keeps its own store in `localStorage` (`route.store.*`), so a flow survives reloads and device switches.
  The iPhone, iPad and Apple Watch share the lead store: approve the plan on the phone, switch to the tablet, and it shows as approved.
  The Android phone and Wear OS share the driver store and the same moment. The Duo's two displays share the command store.
  The theme is applied before first paint.
- **Colour.** `src/tokens/route-ds.txt` is the RouTe colour set (Light and Dark). `build.mjs` turns it into CSS variables, and nothing else defines colour.
- **Timed steps** stand in for waiting: M-Pesa confirms after about 4 s, the breakdown moves on by itself, and the warehouse count returns after about 4 s.
- **Maps** are drawings in the RouTe map colours, not live map data.

### iPad (region dashboard)
- The sidebar runs edge to edge: 320 wide, full height, square and with no shadow, behind a transparent status bar. Rows start just under the status bar.
- The status bar has the iPadOS menu bar on, collapsed to the app name: time and date, then **RouTe**, then Wi-Fi, 100% and battery.
- The menu button collapses the sidebar, and the content reflows to the full width with a glass button to bring it back.
  Map views (the Dispatch map and Live operations) open with the sidebar collapsed, so the map gets the room. The choice is remembered per page.
- Drawers open in a glass Inspector on the trailing edge. Focused tasks open in a centred iPad sheet.

### iPhone Duo (Central Command)
- Closed, the outer display is a glance. Open, the inner display shows a list and detail on either side of the fold.
- The status bar, toolbar and tab bar stack down the trailing vertical bar.
- On the inner display, tasks open in the Inspector as a docked trailing column. It runs from just right of the fold to the display edge, full height, flat and square, with nothing dimmed, and its background runs under the vertical bar. The trailing pane steps aside while it is open, and the list row it came from stays shaded.
- On the fleet timeline, the selected truck's day shows in the trailing pane.
- On the outer display, tasks open in a sheet anchored to the bottom, with Close and the action in its own bar.

## Stories

- **Driver (Android, Wear OS):** Start of day 05:08 → plan ready → pre-trip check → load check → route → arrive, check in, order, M-Pesa, deliver → problems and breakdown → hand-over → end of route → count cash → day closed. Alternative moments (payment failed, cutoff, take-over) open from Jump to.
- **Region lead (iPhone, iPad, Apple Watch):** approve the plan at 05:01 → load-out → live decisions at 10:34 (reroute, stock-out) → breakdown at 12:33 → heavy rain → data freshness → reconciliation and sign-off at 18:32 → cargo views.
- **National lead (iPhone Duo):** Overview → Regions (Nairobi read-only, held truck KDK-512, between regions) → Fleet (by hour, timeline, KBT-221's day) → Costs (fuel, route margin) → Stock (cover Ruaraka: review and approve the Nakuru transfer).

## Checked

- 13 Dec 2026: iPad dispatch board, dispatch map, live operations, reassign and reconciliation, and Duo regions, held truck, stock transfers and fleet timeline, all screenshotted in Light and Dark.
  The sidebar collapse and the Inspector open and close were clicked through. Text contrast passes WCAG AA in both modes.

## Changelog

### 13 Dec 2026 · iPad side panel and status bar, Duo Inspector
- **iPad sidebar:** now edge to edge (320 wide, full height, square, no shadow) and behind the status bar, instead of a floating rounded panel. Content and toolbar line up beside it.
- **iPad sidebar collapse:** the menu button now works. Collapsing gives the content the full width and shows a glass button to reopen it. Map views open collapsed, and the map fills the content area.
- **iPad status bar:** rebuilt as the iPadOS status bar with the menu bar showing the app name (time, date, RouTe; Wi-Fi, 100%, battery).
- **iPad Inspector:** keeps a soft drop shadow, so it reads as floating over the board.
- **Duo Inspector:** now a docked trailing column (flat, square, no dim, running under the vertical bar) instead of a floating rounded panel. The trailing pane steps aside, and the selected list row stays shaded.
  Titles are shortened so they fit on one line ("KDK-512").
- **Duo fleet timeline:** KBT-221's day now shows in the trailing pane beside the timeline instead of in the Inspector.
- **README:** added the Medium case study links and trimmed it to the prototypes.
- Checked: the screens listed under Checked, in Light and Dark.

### 9 Dec 2026 · batch 5: watches
- **Apple Watch Ultra 3 (`/applewatch`):** the lead app on the wrist, sharing the lead store with the iPhone and iPad. The Digital Crown, side button and Action button work.
- **Wear OS watch (`/wearos`):** the driver app on the wrist, following the Android phone moment by moment. The crown and side button work.
- **Chooser:** lists six devices. Small frames scale up on desktop so the watches are readable.

### 9 Dec 2026 · batch 4: remaining journeys and one story
- **iPhone:** every remaining lead-app state (dispatch variants, load-out, heavy rain, stock-out, data freshness, reconciliation, cargo views) and five system surfaces (Lock Screen notification, Live Activity, Home Screen widgets, Dynamic Island, Lock Screen widgets).
- **iPad:** the same states, the Resolve R-04 ledger and the Cargo view page.
- **Duo:** Between regions, the fleet timeline with KBT-221's day, the fuel trend, the stock impact tree and tomorrow's 14 routes.
- **One story across all devices:** one Nairobi lead (Jane Wanjiku), one R-01 stop list, KCD-104 at 6.1 t, the plan published at 05:12, and matching names, times and figures on every device.
- **Jump to:** opens the right page on each device. Meters turn amber or red, with a badge in words, near or over capacity.

### 9 Dec 2026 · batch 3: story check
- Six mismatches between the four journeys fixed (shop names, split counts, live tallies and money on the driver route screen).

### 9 Dec 2026 · batch 2: Android complete
- Every driver app screen: start of day, load, deliver, problems, hand-over, take-over, move goods, end of day and the takeovers.

### 9 Dec 2026 · batch 1: first build
- Device registry, frame switcher and demo panel; the Android driver, iPhone lead, iPad region and Duo Central Command main paths; Light, Dark and System themes.

## Structure

```
server.js            static server with /health (Railway)
build.mjs            tokens → CSS, esbuild bundle, cache-busted index.html
dist/                prebuilt prototype (served as is)
src/
  devices.ts         device registry
  main.tsx           chooser, demo panel, app per device
  shell/Frame.tsx    device frame and system UI
  apps/              driver*.tsx (Android), wear.tsx (Wear OS), lead*.tsx (iPhone), watchLead.tsx (Apple Watch),
                     region.tsx (iPad), command.tsx (iPhone Duo)
  lib/               store, shared UI, route map
  tokens/            RouTe colour set and generated CSS
  static/            files copied into dist/
```
