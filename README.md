# RouTe · device prototypes

One prototype, four journeys, switched by device frame. Built to the device-frame prototype switcher convention
(registry-driven frames, platform decides behaviour, frame decides size, real device = no frame).

| Path | Frame | App | Journey |
|---|---|---|---|
| `/android` | Google Pixel 11 (412 × 923) | Driver app, Material 3 Expressive | Start of Day → On Route → At the Shop → Problems → End of Route |
| `/iphone` | iPhone 18 Pro (402 × 874) | Lead app | Plan approval 05:01 → live decisions 10:34 → breakdown 12:33 → sign-off 18:32 |
| `/tablet` | iPad Pro 13″ landscape (1376 × 1032) | Region dashboard | Dispatch board, Live map, Decisions, Routes, Reconciliation |
| `/duo` and `/duo-open` | iPhone Duo outer (466 × 678) and inner (951 × 669) | Central Command | Overview, Regions, Fleet, Costs, Stock |

`/` is the chooser. `?frame=iphone` also works. Screens are hash routes (`/android#/shop`), so any state can be linked.

## Run it

```
node server.js          # serves dist/ on http://localhost:4173 (no install needed, dist is prebuilt)
npm install             # only if you want to change the source
npm run build           # or: npm run dev (rebuilds on save)
```

`server.js` has `/health` and reads `PORT`, so it deploys to Railway as is.

## How it is put together

- `src/devices.ts` is the device registry. The switcher, the frame renderer and the system UI read it.
- `src/shell/Frame.tsx` draws the body, buttons, cutout, status bar and bottom zone from a registry entry and scales it to the window.
  Under 560 px wide (phones), or on a touch tablet, the frame drops away and the app runs full screen on safe areas.
- `src/apps/driver.tsx`, `driverShell.tsx` and `driverExtra.tsx` (Android; most of the extra screens are data in `SPECS`), `lead.tsx` (iPhone), `region.tsx` (iPad), `command.tsx` (Duo, both displays).
- The iPhone and iPad share one store (`leadParts.tsx`): approve the plan on the phone, switch frame, the tablet shows it approved.
  The Duo's two displays share one store too: open a sheet closed, unfold, and it becomes the Inspector.
- State is per app in `localStorage` (`route.store.*`); the theme is applied before first paint.
- `src/tokens/route-ds.txt` is the RouTe DS colour set resolved from the 01 Tokens Figma file (Light and Dark).
  `build.mjs` turns it into CSS variables. Nothing else defines colour.
- Fonts: Figtree and DM Mono (bundled). The status bar uses the platform font: SF Pro on Apple devices when the machine has it, Roboto on Android.

## Adding a frame

1. Measure the frame in the platform kit, then add one entry to `devices.ts`.
2. Point it at an app (`app`) and a layout (`phone`, `tablet`, `fold`).
3. Add a system-UI variant in `Frame.tsx` only if the status bar, cutout or bottom zone differs from an existing one.
4. Screenshot it in Light and Dark.

## What is wired, and what is not

Wording comes from the Figma screens (05 Drive App, 06 Dashboard App, 07 iPhone and Apple Watch), read on 9 Dec 2026.

Android covers every phone screen in 05 Drive App (all six modules, 101 screens), including the lock screen, moving blocker, camera and emergency takeovers.
Alternative versions of a moment (payment failed, lead declined, count differs, cutoff, the other drivers' hand-off screens) open from "Jump to".

iPhone covers the 07 file's six modules: dispatch (escalated, auto-approved, AI unavailable, section error, stale data, map reconnecting), load-out (over capacity, unplaced units),
live operations (traffic, stock-out fixes, breakdown, heavy rain), data freshness (dead zone, syncing, fleet signal, reconnecting, stale, no signal), reconciliation (counting, not served, R-01, R-04)
and cargo views (box truck, van, motorbike, large-order trip), plus the system surfaces: Lock Screen notification, Live Activity, Home Screen widgets, Dynamic Island and Lock Screen widgets.

iPad covers the same states of 06 Dashboard App on the dispatch board, live operations, decisions, routes and reconciliation (with the Resolve R-04 ledger), and a Cargo view page with four vehicles and four views.

Apple Watch (`/applewatch`) runs the lead app on the wrist and shares the lead store with the iPhone and iPad: approve a reroute or a split on the watch and both show it.
It covers every Apple Watch screen in 07: Short Look and Long Look notifications for each decision, the app's Today and Decisions lists through the day, the watch face and the Smart Stack.
The Digital Crown switches between the watch face and the app, the side button opens the Smart Stack, and the Action button raises the newest notification.

Wear OS (`/wearos`) runs the driver app on the wrist and follows the phone moment by moment (same screen, same driver store), so switching between Android and Wear OS keeps your place.
It covers the Wear OS screens in 05: tiles, title cards with an edge button, dialogs, confirmations, the progress ring, voice input and the suggestion map. The crown and side button go back to the route at hand.
Both watches are always dark, as watchOS and Wear OS are, whatever the page theme.

Duo covers Overview, Regions (list, Nairobi read-only, held truck, Between regions), Fleet (by hour, timeline, truck day), Costs (fuel with the 8-week trend, route margin) and Stock (cover, transfers, impact, tomorrow's routes).

Not wired yet, and shown with the empty-state pattern or left out:
- Android: Payments and Alerts tabs (no Figma screen exists).
- iPad: Shops, Help, Settings, and the other two unassigned-shop fixes.
- Duo: nothing from Figma is left out. The outer display keeps its glance versions; timeline, trend and Between regions need the phone unfolded.

Where the prototype departs from Figma to keep one story (see the project doc "story check"):
- Cargo views use the driver app's stacks (S1 to S18) and a 6.1 t KCD-104, not the dashboard file's S1 to S4 drop groups.
- The 05:40 load-order alert for KCD-104 is left out, because the driver app says the load matches the plan.
- Resolve R-04 names Kasarani Duka. Figma names Roysambu Fresh, which is an R-01 stop.
- The weekly points between week 41 and week 48 on the fuel trend are filled in evenly; Figma only labels the ends.
- Watches carry the same story fixes as the phones: the plan is published at 05:12 (Wear OS said 05:20 and 05:21), Roysambu Kiosk is stop 6, the load difference is "Rear B · S4" (Wear OS said "Zone B4"),
  David Njoroge is the driver off sick and John Kamau fits best (Apple Watch said John Kamau and Mercy Achieng), the held-back shop is Kahawa Wholesale, and the top-up comes from Ruaraka.
- Apple Watch "Load-out clear" shows 06:52; Figma shows 10:36, which is after the trucks left.

Prototype-only wording (not in Figma): the driver "More" menu, the "Flagged to the warehouse" snackbar, the zone-check message for "Empty", the Left cargo view caption, "Nothing needs you" in Decisions, "Back to the list" and the "Covered" / "Waits on transfer" badges on the Duo, the By hour / Timeline switch, the watches' toasts ("Opened on your iPhone", "Calling …", "Reminder in 5 min", "Opened on your phone"), the Apple Watch list before approval and its Long Looks for auto-approved, unplaced units, ready for sign-off and day closed, the watch glance figures outside 10:34, the tablet empty states before 07:00 and before 18:00,
and the pre-departure state of the iPhone Routes tab.

Timed steps stand in for waiting: M-Pesa confirms after about 4 s; the breakdown moves Sent → Stops paused → Rescue plan and
Help on the way → Breakdown closed by itself; the warehouse count returns after about 4 s.

Maps are drawings in the RouTe map tokens, not live map data. Device bodies are drawn from the kit measurements; the Duo does not use Apple's bezel image.

## Changelog

### 9 Dec 2026 · batch 5: watches
- New frame: Apple Watch Ultra 3 (`/applewatch`), lead app, sharing the lead store with the iPhone and iPad. All Apple Watch screens from 07.
- New frame: Wear OS watch (`/wearos`), driver app, following the Android phone moment by moment. The Wear OS screens from 05, plus a "Wear OS only" group in Jump to.
- Watch hardware works: Digital Crown, side button and Action button on the Apple Watch; crown and side button on Wear OS.
- Small frames scale up on desktop so the watches are readable. The chooser lists six devices.
- Story fixes carried onto the watches (see "Where the prototype departs from Figma").

### 9 Dec 2026 · batch 4: remaining journeys and one story
- iPhone: added every remaining state in the 07 file (dispatch variants, load-out, heavy rain, stock-out, data freshness, reconciliation counting and not served, cargo views) and the five system surfaces.
- iPad: added the same states, the Resolve R-04 ledger and the Cargo view page.
- Duo: added Between regions, the fleet timeline with the KBT-221 truck day, the fuel trend, the stock impact tree and tomorrow's 14 routes.
- Story fixes applied across all four frames:
  - One Nairobi lead: Jane Wanjiku (the Duo said Agnes Kariuki).
  - R-03: David Njoroge called in sick, John Kamau takes the route. Mercy Achieng stays on R-05. R-03 has 14 shops.
  - KCD-104 carries 6.1 t everywhere (the driver app said 13.5 t). KDC-407 stays at 13.5 t.
  - One R-01 stop list, times and case counts. Stop 9 is Zimmerman Mini Mart at 10:34; stops 1 to 12 carry 93 cases.
  - R-01 was counted at 15:12; the KES 400 change was given at Zimmerman Mini Mart.
  - The breakdown closes at 13:34 and KCD-104 is back at Ruaraka from 14:25.
  - The plan is published at 05:12 (driver Today card and lock screen).
  - The take-over driver's route reads "Route R-04 · 11 of 18 stops", stops 12 to 16.
  - The stock-out top-up comes from Ruaraka.
  - The unassigned shop on the iPad is Kasarani Fresh Mart, so it no longer shares a name with R-01 stop 2.
  - Route margin chart: R-01 is the loss (−1%), R-02 is +6%, matching the loss list.
  - Kahawa Wendani Shop is a Medium shop on every card.
- "Jump to" for the lead app now opens the right page on each frame, and hides iPhone-only items on the iPad.
- Meters turn amber or red (with a badge in words) when a vehicle is near or over capacity.

### 9 Dec 2026 · batch 3: story check
- Compared the four journeys against each other and fixed six mismatches (Kahawa Wholesale name, split counts, dynamic tallies and money on the driver route screen).

### 9 Dec 2026 · batch 2: Android complete
- All 101 phone screens of 05 Drive App: start of day, load, deliver, problems, hand-over, take-over, move goods, end of day, and the takeovers.

### 9 Dec 2026 · batch 1: first build
- Device registry, frame switcher and demo panel; Android driver, iPhone lead, iPad region and Duo Central Command main paths; Light, Dark and System themes.
