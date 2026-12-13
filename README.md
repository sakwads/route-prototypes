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

`/` is the chooser, with the four Medium articles under the devices and a link at the top that scrolls to them. `?frame=iphone` also works. Screens are hash routes (`/android#/shop`), so any state can be linked.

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
- Focused tasks open in the iPad sheet: centred, 936 wide, over a dimmed screen, with a grabber, Close, a centred title, a subtitle line, the content and the actions in a footer.
- A truck picked on the live map opens a small card on the map; "Open truck" opens its full sheet.
- **Dispatch:** the board in every state (plan ready, escalated, auto-approved, approved, AI unavailable, data stale, map reconnecting, section error); the changes from yesterday listed in place of the held-back shops;
  Reassign driver (pick a driver), the KCD-104 truck sheet (Route, Load, Activity and Issues tabs), ranked fixes for each held-back shop, and Plan delivery (who is behind, resend, call).
  The map view has a routes panel: pick a route to see its windows and why it was chosen.
- **Live operations:** the live board, the truck card and truck detail (today so far, time per shop tier, next stops), ranked reroutes, stock-out fixes, breakdown recovery, heavy rain plans, and the board after each is approved.
- **Data freshness:** dead zone, back online and syncing, no signal for 15 min, reconnecting, data stale, and the Fleet signal sheet.
- **Reconciliation:** counting, ready for sign-off, signed off (with the end-of-day package), Resolve R-04 (stock and cash choices side by side), R-01's minor variance and Shops not served.
- **Routes, Shops, Help and Settings:** all 14 routes with a sheet each; the shop list with search, filters and a sheet per shop; guides and the operations desk; notifications, approval rules, appearance and devices.
- **Time buttons:** a page waiting for its moment (Live map before 07:00, Reconciliation before 18:00) offers a button that moves the day on.
- **Cargo views:** box truck, van, motorbike and the large-order trip, each from the top, left, back and right; tap a zone for its orders; unplaced units and KDC-407 over capacity at load-out.

### iPhone Duo (Central Command)
- Closed, the outer display is a glance. Open, the inner display shows a list and detail on either side of the fold.
- The status bar, toolbar and tab bar stack down the trailing vertical bar.
- On the inner display, tasks open in the Inspector as a docked trailing column. It runs from just right of the fold to the display edge, full height, flat and square, with nothing dimmed, and its background runs under the vertical bar. The trailing pane steps aside while it is open, and the list row it came from stays shaded.
- On the fleet timeline, the selected truck's day shows in the trailing pane.
- On the outer display, tasks open in a sheet anchored to the bottom, with Close and the action in its own bar.

## Stories

- **Driver (Android, Wear OS):** Start of day 05:08 → plan ready → pre-trip check → load check → route → arrive, check in, order, M-Pesa, deliver → problems and breakdown → hand-over → end of route → count cash → day closed. Alternative moments (payment failed, cutoff, take-over) open from Jump to.
- **Region lead on the iPad:** Dispatch board → Reassign R-03 (pick a driver) → Fix Kahawa Wholesale → Review changes → Approve all → open KCD-104's truck sheet → View plan → Map view (pick a route) →
  Live map: tap KCD-104 → Open truck → Review reroute → Approve → Notify warehouse → Approve top-up → (Jump to) breakdown, heavy rain, data freshness →
  Reconciliation: Resolve R-04 → R-01 → Shops not served → Sign off → Cargo view: tap a zone, switch views and vehicles.
  At 05:01, Live map and Reconciliation offer "Simulate past 07:00" and "Simulate past 18:00". Routes, Shops, Help and Settings work at any time of day.
- **Region lead (iPhone, iPad, Apple Watch):** approve the plan at 05:01 → load-out → live decisions at 10:34 (reroute, stock-out) → breakdown at 12:33 → heavy rain → data freshness → reconciliation and sign-off at 18:32 → cargo views.
- **National lead (iPhone Duo):** Overview → Regions (Nairobi read-only, held truck KDK-512, between regions) → Fleet (by hour, timeline, KBT-221's day) → Costs (fuel, route margin) → Stock (cover Ruaraka: review and approve the Nakuru transfer).

## Checked

- 13 Dec 2026 (iPad journeys): all 44 iPad states in Jump to, screenshotted in Light and Dark; 7,898 text nodes, no WCAG AA contrast failures, no script errors. 22 click-through checks passed, from reassigning a driver to signing off the day.

- 13 Dec 2026: iPad dispatch board, dispatch map, live operations, reassign and reconciliation, and Duo regions, held truck, stock transfers and fleet timeline, all screenshotted in Light and Dark.
  The sidebar collapse and the Inspector open and close were clicked through. Text contrast passes WCAG AA in both modes.

## Changelog

### 13 Dec 2026 · iPad cargo views redrawn; "Not wired yet" toast everywhere
- **Cargo views, redrawn in full detail:** box truck, van, motorbike and the large-order trailer are now proper drawings from all four sides (Top, Left side, Back, Right side): cab, wheels, doors and curtains, side doors, panniers and the trailer's tractor. Each zone shows its stacks and how full it is, drawn as a fill level.
- **Every cargo zone is clickable:** tap a zone in the drawing or a row in "Zones in unload order" to select it. A card opens with the shops and cases it holds, where the count came from and its status; tap a shop to open its sheet. If the zone isn't in the current view, the list switches to Top. Escape or a tap outside closes it.
- **Cargo page layout:** a view card (freshness, title, capacity, drawing in its bay, caption) and the legend sit under the view tabs. Below are the load meter, the placement card (with "Assign zone" when units are unplaced) and the zones in unload order, each with a small position marker. The large-order trailer shows "Mombasa region dispatches this truck", and its Back view puts the load and the trip legs beside the drawing.
- **Vehicle menu:** the toolbar now has a compact vehicle menu, so the title and subtitle stay on one line.
- **Truck sheet, Load tab:** uses the same drawing, with clickable zones.
- **"Not wired yet" toast (all prototypes):** tapping a control that has nothing behind it yet (for example Date, Filter and Search in the toolbars) shows a toast at the top of the browser instead of doing nothing.
- **Story fix:** Githurai Wholesale (R-01 stop 16) holds 34 cases everywhere, so Front A's three shops add up to 61 cases, the same as on the iPhone and in the driver app.
- Checked: every vehicle and view in Light and Dark (4,570 text nodes, no WCAG AA failures, no script errors). Zone card, Escape, list selection, shop sheet from an order, Assign zone, unload KDC-407, the Load tab and the vehicle menu all clicked through. The toast was swept across the iPad, iPhone, Android, Duo and both watches.

### 13 Dec 2026 · iPad: every page built, time can be moved on
- **Move the day on:** a page that is waiting for its moment now says so and offers a button. Live map before 07:00 has "Simulate past 07:00" (opens the live board at 10:34), Reconciliation before 18:00 has "Simulate past 18:00" (opens the count at 18:32), and Live map after the close has "Replay from 10:34". The sidebar keeps the story time.
- **Routes:** all 14 routes with area, progress, load and status for the time of day; filter by Needs attention or On plan; each route opens its sheet (R-01 opens the truck sheet).
- **Shops:** the shop list with search, size filter, window, payment method, today’s order and today’s status for the time of day; each shop opens a sheet with its profile, recent visits and what the routing agent has learned. Held-back shops link to their fix.
- **Help:** guides for each part of the board, the operations desk, Report a problem and What’s new.
- **Settings:** profile, notifications, approval rules (auto-approve, escalation), appearance (Light, Dark, System) and signed-in devices.
- **Chooser page:** a “Read the case study” link under the intro scrolls down to the four articles.
- Checked: the new pages and sheets in Light and Dark (3,860 text nodes, no WCAG AA failures, no script errors), and the time buttons, filters, search, sheets, switches and the case-study link clicked through.

### 13 Dec 2026 · iPad journeys in depth
- **iPad sheets:** every focused task now opens in the centred iPad sheet, with the actions in a footer, replacing the narrow side panel.
- **Dispatch:** every board state now matches the dispatch screens, including the AI-unavailable brief with Retry and the changes from yesterday listed on the board. Added Reassign driver with a driver picker, the KCD-104 truck sheet with four tabs, ranked fixes for all three held-back shops, Plan delivery with resend and call, and a routes panel on the map view.
- **Live operations:** a truck card on the map, a truck detail sheet, and ranked reroutes, stock-out fixes, recovery plans and heavy rain plans, each with a manual way out and an AI line. A rain area shows on the map. The board reflects each approval.
- **Data freshness:** dead zone, syncing, no signal, reconnecting and stale states, with the Fleet signal sheet.
- **Reconciliation:** counting, ready for sign-off and signed off (with the end-of-day package); Resolve R-04 side by side; R-01 and Shops not served sheets that act.
- **Cargo views:** the views sit in one panel with a legend; tap a zone for its orders; load and placement cards; unplaced units and over-capacity states at load-out.
- **Jump to:** 19 new iPad-only moments, so every iPad state can be opened directly.
- Checked: all 44 iPad states in Light and Dark, and 22 click-throughs.

### 13 Dec 2026 · iPad side panel and status bar, Duo Inspector
- **Chooser page:** added a "Read the case study" section under the devices, with a card for each of the four Medium articles (opens in a new tab).
- **iPad sidebar:** now edge to edge (320 wide, full height, square, no shadow) and behind the status bar, instead of a floating rounded panel. Content and toolbar line up beside it.
- **iPad sidebar collapse:** the menu button now works. Collapsing gives the content the full width and shows a glass button to reopen it. Map views open collapsed, and the map fills the content area.
- **iPad status bar:** rebuilt as the iPadOS status bar with the menu bar showing the app name (time, date, RouTe; Wi-Fi, 100%, battery).
- **iPad Inspector:** keeps a soft drop shadow, so it reads as floating over the board.
- **Duo Inspector:** now a docked trailing column (flat, square, no dim, running under the vertical bar) instead of a floating rounded panel. The trailing pane steps aside, and the selected list row stays shaded.
  Titles are shortened so they fit on one line ("KDK-512").
- **Duo layout margins:** the inner panes now sit at x 20–456 and 496–859, so the 40 pt fold region is the only gap between them (it was 72) and the trailing pane ends 20 before the side bar's buttons. Outer content keeps 20 on the left and ends 20 before the side bar (x 374). The top bar's trailing padding is 8.
- **Duo tab bar:** the tab capsule is anchored 24 above the bottom edge on both displays. The status bar, button group and tab capsule sit 12 in from the side bar's edge (x 879 inner, 394 outer), so content ends 20 before them.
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
