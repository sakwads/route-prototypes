// RouTe regional dashboard on iPad Pro 13" (landscape): the region lead's board. Every journey of the tablet
// screens: Dispatch, Live operations, Data freshness, Reconciliation and Cargo views. Shares the lead store with
// the iPhone app, so the story stays one day (Nairobi, Wed 9 Dec).
// Focused tasks open in the iPad Sheet (936 wide, centred, over a 20% scrim): grabber, Close, centred title,
// a subtitle line, the content, and the actions in a footer. A truck picked on the live map opens a small card on the map.
import { useState, type ReactNode } from 'react';
import {
  IconLayoutDashboard, IconMapPin, IconCircleCheck, IconRoute, IconBuildingStore, IconChartBar, IconHelp, IconSettings, IconSearch, IconMenu2,
  IconCalendar, IconFilter, IconSparkles, IconTruck, IconX, IconCheck, IconAlertTriangle, IconChevronDown, IconPlus, IconMinus, IconCurrentLocation, IconRoad, IconClock,
  IconArrowNarrowRight, IconArrowRight, IconCloudRain, IconWifiOff, IconRefresh, IconPhone, IconReceipt, IconGasStation, IconPackage, IconSelector, IconCircleDashed,
} from '@tabler/icons-react';
import { createStore, go, useRoute, haptic } from '../lib/store';
import { AiNote, Badge, Button, Card, Chip, EmptyState, Freshness, IconButton, KV, Meter, Segmented, cx, useCountdown, type Tone } from '../lib/ui';
import { RouteMap, MapAttribution } from '../lib/RouteMap';
import { useClock } from '../shell/Frame';
import { leadStore, closeSheet, clockFor, daySummary, decisions, ROUTES, RECON_CARDS, type LeadState } from './leadParts';
import { VEHICLES, VEHICLE_LABELS, VehicleCargo, type Vehicle } from './leadExtra';

export const regionRoutes = ['dispatch', 'dispatch-map', 'live', 'decisions', 'routes', 'shops', 'recon', 'help', 'settings', 'cargo'];

const NAV = [
  ['Dispatch', IconLayoutDashboard, 'dispatch', ''], ['Live map', IconMapPin, 'live', ''], ['Decisions', IconCircleCheck, 'decisions', 'n'],
  ['Routes', IconRoute, 'routes', '14'], ['Shops', IconBuildingStore, 'shops', '220'],
] as const;
const MORE = [['Reconciliation', IconChartBar, 'recon'], ['Help', IconHelp, 'help'], ['Settings', IconSettings, 'settings']] as const;
const openCount = (s: LeadState) => decisions(s, true).open.length;

// Sidebar collapse (the menu button). Map views open collapsed; the choice is remembered per page.
const MAP_PAGES = ['dispatch-map', 'live'];
export const sidebarStore = createStore('region.sidebar', { collapsed: {} as Record<string, boolean> });
const isCollapsed = (page: string, c: Record<string, boolean>) => c[page] ?? MAP_PAGES.includes(page);

// iPad-only view state (not part of the shared story): the tab a sheet shows, the route picked on the map, the cargo view.
export const viewStore = createStore('region.view', { truckTab: 'Route', mapRoute: 'R-01', why: false, cargoView: 'Top', more: false, r03: 'John Kamau' });
const r03Driver = () => viewStore.get().r03 || 'John Kamau';

function Shell({ page, title, subtitle, center, children }: { page: string; title: string; subtitle: string; center?: ReactNode; children: ReactNode }) {
  const s = leadStore.use();
  useClock(clockFor(s));
  const { collapsed } = sidebarStore.use();
  const shut = isCollapsed(page, collapsed);
  const toggle = () => { haptic(); sidebarStore.set({ collapsed: { ...collapsed, [page]: !shut } }); };
  const item = (label: string, Icon: typeof IconHelp, route: string, count: string) => {
    const on = page === route || (route === 'dispatch' && page === 'dispatch-map') || (route === 'live' && page === 'cargo');
    return (
      <button key={label} type="button" className={cx('side-item', on && 'on')} aria-current={on ? 'page' : undefined} onClick={() => { haptic(); leadStore.set({ sheet: '' }); go(route); }}>
        <Icon size={20} stroke={2} /><span>{label}</span>{count && <span className="mono-s side-count">{count === 'n' ? openCount(s) : count}</span>}
      </button>
    );
  };
  return (
    <div className={cx('t-screen', shut && 'collapsed')}>
      {/* Kit sidebar: edge to edge, 320 wide, full height, behind the transparent status bar; no corners, no shadow. */}
      <aside className="sidebar" aria-label="Sidebar" aria-hidden={shut || undefined}>
        <div className="side-head"><b className="t-h4">Nairobi region</b><IconButton icon={<IconMenu2 size={20} />} label="Hide sidebar" onClick={toggle} /></div>
        <label className="side-search"><IconSearch size={18} /><input placeholder="Search shops, routes, trucks" aria-label="Search shops, routes, trucks" /></label>
        <nav>{NAV.map(([l, I, r, c]) => item(l, I, r, c))}</nav>
        <div className="side-more"><span>More</span><IconChevronDown size={16} /></div>
        <nav>{MORE.map(([l, I, r]) => item(l, I, r, ''))}</nav>
      </aside>
      {shut && <button type="button" className="glass ios-round side-show" aria-label="Show sidebar" onClick={toggle}><IconMenu2 size={20} /></button>}
      <header className="t-toolbar">
        <div><h1>{title}</h1><p>{subtitle}</p></div>
        <div className="t-toolbar-center">{center}</div>
        <div className="glass t-toolbar-actions"><IconButton icon={<IconCalendar size={20} />} label="Date" /><IconButton icon={<IconFilter size={20} />} label="Filter" /></div>
      </header>
      <main className="t-content">{children}</main>
      <Sheets s={s} page={page} />
    </div>
  );
}

// ---------- iPad Sheet ----------
function IpadSheet({ title, sub, children, footer }: { title: string; sub?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="ipad-scrim" onClick={closeSheet}>
      <section className="glass-panel ipad-sheet" role="dialog" aria-modal="true" aria-label={title} onClick={e => e.stopPropagation()}>
        <span className="ipad-grabber" aria-hidden />
        <header><button type="button" className="glass ios-round" aria-label="Close" onClick={closeSheet}><IconX size={20} /></button><h2>{title}</h2><span className="ios-round-spacer" /></header>
        <div className="ipad-sheet-body">{sub && <p className="t-cap t-secondary">{sub}</p>}{children}</div>
        {footer && <footer className="ipad-sheet-foot">{footer}</footer>}
      </section>
    </div>
  );
}

// Ranked options, as the tablet screens draw them: numbered cards, Best fit on the first, the action under each,
// then the manual way out, then the AI line.
type Opt = { title: string; best?: boolean; body: string; chips: Array<[string, Tone?]>; cta: string; run?: () => void };
function Ranked({ label, items, alt, note }: { label: string; items: Opt[]; alt?: { title: string; body: string; cta: string; run?: () => void }; note: string }) {
  return <>
    <h3 className="t-h4">{label} ({items.length})</h3>
    {items.map((o, i) => (
      <div key={o.title} className={cx('ipad-opt', o.best && 'best')}>
        <div className="row between center gap-8"><b className="t-label"><span className="mono-s t-secondary opt-n">{i + 1}</span>{o.title}</b>{o.best && <Badge tone="info">Best fit</Badge>}</div>
        <p className="t-small">{o.body}</p>
        <div className="row gap-8 wrap">{o.chips.map(([c, tone]) => tone ? <Badge key={c} tone={tone}>{c}</Badge> : <Chip key={c}>{c}</Chip>)}</div>
        <Button variant={o.best ? 'primary' : 'secondary'} onClick={o.run ?? closeSheet}>{o.cta}</Button>
      </div>
    ))}
    {alt && <div className="ipad-opt alt"><b className="t-label">{alt.title}</b><p className="t-small t-secondary">{alt.body}</p><Button onClick={alt.run ?? closeSheet}>{alt.cta}</Button></div>}
    <AiNote>{note}</AiNote>
  </>;
}

const Avatar = ({ n, on }: { n: string; on?: boolean }) => <span className={cx('avatar', on && 'on')} aria-hidden>{n.split(' ').map(w => w[0]).join('')}</span>;

function Sheets({ s, page }: { s: LeadState; page: string }) {
  switch (s.sheet) {
    case 'reassign': return <ReassignSheet />;
    case 'fixshop': case 'fix-mama': case 'fix-kasarani': return <FixShopSheet which={s.sheet} />;
    case 'delivery': return <DeliverySheet />;
    case 'truckload': return <TruckSheet tab="Load" />;
    case 'trucksheet': return <TruckSheet />;
    case 'changes': return page === 'dispatch' ? null : <ChangesSheet />;
    case 'reroute': return <RerouteSheet />;
    case 'recovery': return <RecoverySheet />;
    case 'rain': return <RainSheet />;
    case 'truck': return <TruckDetailSheet />;
    case 'stockout': return <StockoutSheet />;
    case 'signal': return <SignalSheet />;
    case 'resolve': case 'r04': case 'ipad': case 'noipad': return <ResolveSheet />;
    case 'r01': return <R01Sheet />;
    case 'notserved': return <NotServedSheet />;
    default: return null;
  }
}

// ---------- Dispatch sheets ----------
function ReassignSheet() {
  const [pick, setPick] = useState('John Kamau');
  const avail = [['John Kamau', 'Best fit · medium truck licence · 8 h left · drove R-03 12 times'], ['Brian Otieno', 'Medium truck licence · 8 h left · drove R-03 3 times'], ['Samuel Kiprono', 'Medium truck licence · 6 h 30 left · new to R-03']];
  const not = [['Faith Njeri', 'Licence covers light vehicles only; R-03 needs medium', 'Licence'], ['Daniel Mutua', '1 h 15 left today; R-03 needs about 7 h', 'Hours'], ['Kevin Omondi', 'On leave until Mon', 'On leave']];
  return (
    <IpadSheet title="Reassign R-03 · KDA-219" sub="Pick a driver · 3 available"
      footer={<Button variant="primary" onClick={() => { viewStore.set({ r03: pick }); leadStore.set({ driverAssigned: true, sheet: '' }); }}>Assign {pick}</Button>}>
      <p className="t-small">David Njoroge called in sick at 05:02. R-03 · KDA-219 · medium truck · 14 shops · departs 07:00.</p>
      <h3 className="t-h4">Available drivers (3)</h3>
      <div className="pick-list" role="radiogroup" aria-label="Available drivers">
        {avail.map(([n, sub]) => (
          <button key={n} type="button" role="radio" aria-checked={pick === n} className={cx('pick-row', pick === n && 'on')} onClick={() => { haptic(); setPick(n); }}>
            <Avatar n={n} on={pick === n} /><span className="row-text"><span className="row-title">{n}</span><span className="row-sub">{sub}</span></span>{pick === n && <IconCheck size={20} aria-hidden />}
          </button>
        ))}
      </div>
      <h3 className="t-h4">Not available (3)</h3>
      <div className="pick-list">{not.map(([n, sub, why]) => <div key={n} className="pick-row off"><Avatar n={n} /><span className="row-text"><span className="row-title">{n}</span><span className="row-sub">{sub}</span></span><Badge tone="neutral">{why}</Badge></div>)}</div>
      <p className="t-cap t-secondary">Ranked by licence, hours left today and how often each driver has driven R-03.</p>
    </IpadSheet>
  );
}

const FIXES: Record<string, { title: string; reason: string; intro: string; items: Opt[]; alt: { title: string; body: string; cta: string } }> = {
  fixshop: { title: 'Fix Kahawa Wholesale', reason: 'Held back · Window missed', intro: 'Kahawa Wholesale · 96 cases · window 06:00–08:00. Would arrive 08:40 on R-03.',
    items: [
      { title: 'Re-sequence R-03', best: true, body: 'Visit Kahawa Wholesale first, then Kasarani. Arrives 06:40, inside the window.', chips: [['ETA 06:40', 'success'], ['Windows 14 of 14'], ['+3.1 km']], cta: 'Apply fix' },
      { title: 'Move to KDC-407 · R-04', body: 'Truck is at 81% load. Adding 96 cases brings it to 97%. Arrives 07:05.', chips: [['ETA 07:05'], ['Load 97%'], ['+5.8 km']], cta: 'Apply fix' },
      { title: 'Split across two days', body: 'Deliver 60 cases today on R-04 and 36 cases tomorrow, 06:00–08:00. The shop must accept a part delivery.', chips: [['2 deliveries'], ['Needs shop OK', 'warning']], cta: 'Apply fix' },
    ], alt: { title: 'Or request a window exception', body: 'Ask the shop to accept delivery at 08:40. This breaks the window rule, so you approve it and the reason is logged.', cta: 'Request exception' } },
  'fix-mama': { title: 'Fix Mama Njeri Duka', reason: 'Held back · Over capacity', intro: 'Mama Njeri Duka · 12 cases · window 06:00–08:00. KCB-210 on R-05 is full.',
    items: [
      { title: 'Move to KCB-552 · R-02', best: true, body: 'R-02 passes 400 m away at 07:20 with room for 12 cases. Load goes from 85% to 89%.', chips: [['ETA 07:20', 'success'], ['Load 89%'], ['+1.2 km']], cta: 'Apply fix' },
      { title: 'Swap with a later stop on R-05', body: 'Move Kiwanja Corner (8 cases, window to 16:00) to tomorrow to free room.', chips: [['1 shop moved'], ['Needs shop OK', 'warning']], cta: 'Apply fix' },
    ], alt: { title: 'Or hold it for tomorrow', body: 'Keep the shop off today’s plan and deliver tomorrow at 06:00. The shop is told by SMS.', cta: 'Hold for tomorrow' } },
  'fix-kasarani': { title: 'Fix Kasarani Fresh Mart', reason: 'Held back · No truck fits', intro: 'Kasarani Fresh Mart · 40 cases of 1 L crates · window 11:00–16:00. No truck on a nearby route has room.',
    items: [
      { title: 'Add to KDC-407 after stop 9', best: true, body: 'R-04 is in Kasarani at 11:40. 40 cases bring it from 81% to 88%.', chips: [['ETA 11:40', 'success'], ['Load 88%'], ['+2.6 km']], cta: 'Apply fix' },
      { title: 'Send motorbike KMF-318 in two runs', body: 'Two runs from Ruaraka at 11:00 and 12:30. Each run carries 20 cases.', chips: [['ETA 11:30 and 13:00'], ['2 runs'], ['+14 km']], cta: 'Apply fix' },
    ], alt: { title: 'Or request a window exception', body: 'Ask the shop to accept delivery tomorrow morning. You approve it and the reason is logged.', cta: 'Request exception' } },
};
function FixShopSheet({ which }: { which: string }) {
  const f = FIXES[which];
  const done = () => leadStore.set({ ...(which === 'fixshop' ? { shopFixed: true } : {}), sheet: '' });
  return (
    <IpadSheet title={f.title} sub={f.reason}>
      <p className="t-small">{f.intro}</p>
      <Ranked label="Ranked fixes" items={f.items.map(o => ({ ...o, run: done }))} alt={f.alt} note="AI can make mistakes. Check each fix before you apply it." />
    </IpadSheet>
  );
}

const STEPS = ['Sent', 'Delivered', 'Opened', 'Acknowledged'];
function DeliverySheet() {
  const behind: Array<[string, string, string, number, boolean]> = [
    ['John Kamau', 'R-03 · KDA-219', 'Opened 05:21 · not acknowledged', 3, false], ['Grace Wanjiru', 'R-04 · KDC-407', 'Delivered 05:13 · not opened', 2, true],
    ['Samuel Kiprono', 'R-09', 'Phone offline since 04:50', 1, true], ['Faith Wambui', 'R-12', 'Opened 05:19 · not acknowledged', 3, false], ['Hassan Ali', 'R-08 · KCH-452', 'Delivered 05:14 · not opened', 2, true],
  ];
  const [sent, setSent] = useState(false);
  return (
    <IpadSheet title="Plan delivery" sub="Approved 05:12 · sent to 14 drivers"
      footer={sent ? <Badge tone="success">Resent to 3</Badge> : <Button variant="primary" onClick={() => { haptic(20); setSent(true); }}>Resend to 3</Button>}>
      <p className="t-small">5 drivers are behind. Trucks depart at 07:00.</p>
      <div className="tile-row">{[['14', 'sent'], ['13', 'delivered'], ['11', 'opened'], ['9', 'acknowledged']].map(([v, k]) => <div key={k} className="tile"><b>{v}</b><span>{k}</span></div>)}</div>
      <h3 className="t-h4">Behind (5)</h3>
      {behind.map(([n, r, st, step, resend], i) => (
        <div key={n} className={cx('deliv-card', i === 2 && 'warn')}>
          <div className="row center gap-12"><Avatar n={n} /><span className="grow"><b className="t-label">{n}</b><span className="t-cap t-secondary block">{r}</span></span><span className={cx('t-cap', i === 2 ? 'tone-text-warning' : 't-secondary')}>{st}</span></div>
          <div className="row center gap-16 wrap">
            {STEPS.map((x, j) => <span key={x} className={cx('step', j < step && 'done')}>{j < step ? <IconCircleCheck size={16} /> : <IconClock size={16} />}{x}</span>)}
            <span className="grow" />{resend && <Button size="sm">Resend</Button>}<Button size="sm" variant="link" icon={<IconPhone size={16} />}>Call driver</Button>
          </div>
        </div>
      ))}
      <p className="t-cap t-secondary">Acknowledged (9): Peter Mwangi, Aisha Otieno and 7 more</p>
    </IpadSheet>
  );
}

// R-01's stops in the plan, as the driver app shows them.
const R01_STOPS: Array<[number, string, string, string]> = [
  [1, 'Ruaraka Corner Shop', 'Small · 6 cases', '07:20'], [2, 'Kasarani Mini Mart', '06:00–08:00 window · 10 cases', '07:45'], [3, 'Kahawa Sukari Duka', 'Small · 6 cases', '08:10'],
  [4, 'Zimmerman Supplies', 'Medium · 12 cases', '08:35'], [5, 'Mwiki Stores', 'Medium · 8 cases', '09:05'], [6, 'Roysambu Kiosk', 'Small · 14 cases', '09:25'],
  [7, 'Githurai 45 Traders', 'Large · 10 cases', '09:40'], [8, 'Kamiti Road Mart', 'Medium · 6 cases', '10:10'], [9, 'Zimmerman Mini Mart', '10:00–10:45 window · 6 cases', '10:30'],
  [10, 'Roysambu Fresh', '10:00–16:00 window · 6 cases', '10:55'], [11, 'Githurai Corner Shop', '11:00–14:00 window · 5 cases', '11:20'], [12, 'Kahawa West Duka', 'Small · 4 cases', '11:45'],
  [13, 'Mwihoko Minimart', 'Medium · 22 cases', '12:00'], [14, 'Kahawa Wendani Shop', 'Medium · 18 cases', '12:20'], [15, 'Kenyatta Road Store', 'Small · 12 cases', '12:45'],
  [16, 'Githurai Wholesale', '06:00–14:00 window · 21 cases', '13:30'], [17, 'Kiwanja Stores', '14:00–16:00 window · 15 cases', '14:05'], [18, 'Kamakis Depot', 'Large · 26 cases', '14:40'],
];
function TruckSheet({ tab }: { tab?: string }) {
  const s = leadStore.use(), vs = viewStore.use();
  const [cur, setCur] = useState(tab ?? vs.truckTab);
  const v = VEHICLES.kcd0540;
  const tabs: Array<[string, string]> = [['Route', ''], ['Load', ''], ['Activity', ''], ['Issues', '0']];
  return (
    <IpadSheet title="Truck KCD-104 · R-01" sub="Peter Mwangi · 18 shops · departs 07:00 · loaded 05:40 · 92% of space · 5.6 t of 6.1 t"
      footer={cur === 'Load' ? <Button onClick={() => { leadStore.set({ sheet: '', veh: 'kcd' }); go('cargo'); }}>Open cargo view</Button> : cur === 'Route' ? <Button onClick={() => { leadStore.set({ sheet: '' }); viewStore.set({ mapRoute: 'R-01' }); go('dispatch-map'); }}>Show on map</Button> : undefined}>
      <div className="u-tabs" role="tablist">{tabs.map(([t, n]) => <button key={t} type="button" role="tab" aria-selected={cur === t} className={cx(cur === t && 'on')} onClick={() => { haptic(); setCur(t); }}>{t}{n && <span className="mono-s t-secondary">{n}</span>}</button>)}</div>
      {cur === 'Route' && <>
        <div className="row gap-8 wrap"><Badge tone={s.planApproved ? 'success' : 'draft'}>{s.planApproved ? 'Approved' : 'Proposed'}</Badge><Chip>Windows 18 of 18 met</Chip><Chip>92% load</Chip><Chip>Leaves 07:00</Chip></div>
        <div className="stop-grid">{R01_STOPS.map(([n, t, sub, eta]) => <div key={n} className="stop-cell"><span className="stop-num">{n}</span><span className="grow"><b className="t-label">{t}</b><span className="t-cap t-secondary block">{sub}</span></span><span className="mono-s t-secondary">{eta}</span></div>)}</div>
        <p className="t-cap t-secondary">Planned times. Tightest window: Kasarani Mini Mart 06:00–08:00, arrives 07:45 (15 min to spare).</p>
      </>}
      {cur === 'Load' && <>
        <VehicleCargo v={v} />
        <CargoLegend />
        <div className="placed-card"><IconCircleCheck size={20} /><span><b className="t-label">All units placed</b><span className="t-cap t-secondary block">Every unit on KCD-104 has a zone. The load matches the plan.</span></span></div>
      </>}
      {cur === 'Activity' && <div className="activity">
        {([['05:01', 'Plan proposed by the routing agent', '18 shops · 92% load'], ...(s.planApproved ? [['05:12', 'Approved by Jane Wanjiku', 'Sent to Peter Mwangi'], ['05:14', 'Opened by Peter Mwangi', 'Acknowledged 05:15']] : []),
          ['05:40', 'Loaded at Ruaraka', 'One stack per stop, S1 to S18 · scanned by J. Otieno'], ['05:52', 'Pre-trip check passed', 'Tyres, lights, fuel 68 L']] as Array<[string, string, string]>).map(([t, a, b]) => (
          <div key={t + a} className="act-row"><span className="mono-s t-secondary">{t}</span><span className="act-dot" aria-hidden /><span><b className="t-label">{a}</b><span className="t-cap t-secondary block">{b}</span></span></div>))}
      </div>}
      {cur === 'Issues' && <EmptyState icon={<IconCheck size={24} />} title="No issues on KCD-104" body="The load matches the plan, every window is met and the pre-trip check passed." />}
    </IpadSheet>
  );
}
const CargoLegend = () => (
  <div className="cargo-legend t-cap">{[['in', 'In use'], ['free', 'Free space'], ['sel', 'Selected'], ['heavy', 'Heavy'], ['ooo', 'Out of order'], ['diff', 'Difference'], ['door', 'Doors and curtains']].map(([k, l]) => <span key={k}><i className={'lg-' + k} aria-hidden />{l}</span>)}</div>
);

const CHANGES: Array<[string, Tone, string, string, string, string]> = [
  ['Truck swapped', 'info', 'R-07', 'KCJ-118', 'KCG-341', 'Avoids the flooded Thika Rd sector; load fits at 92% of capacity.'],
  ['Stop moved', 'pending', 'R-12', 'Stop 5', 'Stop 3', 'Zimmerman Kiosk opens at 06:30, so it moves earlier in the order.'],
  ['Route split', 'warning', 'R-11', 'R-11', 'R-11a + R-11b', 'Orders are 118% of truck KCE-310 capacity; the second part takes the overflow.'],
  ['Shop held back', 'neutral', 'R-05', 'Mama Njeri Duka', 'Held back', '12 cases over capacity on KCB-210; held back for a fix.'],
];
function ChangesList() {
  const { more } = viewStore.use();
  return <>
    <div className="row between center"><h2 className="t-h4">Changes from yesterday’s plan (4)</h2><Button size="sm" variant="link" onClick={closeSheet}>Done</Button></div>
    {CHANGES.slice(0, more ? 4 : 3).map(c => (
      <div key={c[2]} className="change-row">
        <Badge tone={c[1]}>{c[0]}</Badge>
        <div className="grow"><p className="mono row gap-8 center wrap"><b className="mono-strong">{c[2]}</b><span className="t-secondary">{c[3]}</span><IconArrowNarrowRight size={16} aria-label="to" /><b className="mono-strong">{c[4]}</b></p><p className="t-cap t-secondary">{c[5]}</p></div>
      </div>
    ))}
    {!more && <Button variant="link" onClick={() => viewStore.set({ more: true })}>Show 1 more change</Button>}
  </>;
}
function ChangesSheet() {
  return <IpadSheet title="Changes from yesterday (4)" sub="3 routes need review before 05:20" footer={<Button variant="primary" onClick={() => { leadStore.set({ planApproved: true, variant: '', sheet: '' }); go('dispatch'); }}>Approve with changes</Button>}><ChangesList /></IpadSheet>;
}

// ---------- Live sheets ----------
function RerouteSheet() {
  const ok = () => leadStore.set({ reroute: true, sheet: '' });
  return (
    <IpadSheet title="Reroute KCD-104" sub="R-01 · 18 min late · traffic jam on Thika Rd">
      <p className="t-small">Jam on Thika Rd near Roysambu. Next stop: Zimmerman Mini Mart, window 10:00–10:45. Current ETA 10:52.</p>
      <Ranked label="Ranked reroutes" note="AI can make mistakes. Check the new ETAs. The driver sees the change only after you approve."
        items={[
          { title: 'Via Outer Ring Rd', best: true, body: 'Leave Thika Rd at Roysambu for Outer Ring Rd. Arrives 10:41, inside the window.', chips: [['ETA 10:41', 'success'], ['Windows 18 of 18'], ['+2.4 km']], cta: 'Approve reroute', run: ok },
          { title: 'Swap stops 9 and 10', body: 'Serve Roysambu Fresh first. Zimmerman arrives 10:44.', chips: [['ETA 10:44'], ['Windows 18 of 18'], ['+0.8 km']], cta: 'Approve swap', run: ok },
          { title: 'Stay on Thika Rd', body: 'No change. Arrives 7 min after the window closes.', chips: [['ETA 10:52'], ['1 window missed', 'warning']], cta: 'Keep route' },
        ]}
        alt={{ title: 'Or ask the shop to wait', body: 'Ask the shop to accept 10:52. Logged as an exception.', cta: 'Request exception' }} />
    </IpadSheet>
  );
}
function RecoverySheet() {
  const ok = () => leadStore.set({ split: true, sheet: '' });
  return (
    <IpadSheet title="Recover route R-01" sub="KCD-104 broke down · 5 shops affected">
      <p className="t-small">Driver safe, mechanic on the way. 5 shops not yet visited, 105 cases on board.</p>
      <Ranked label="Ranked recovery plans" note="AI can make mistakes. Check loads and windows. Drivers see new stops only after you approve."
        items={[
          { title: 'Split across KDC-407 and KCB-552', best: true, body: 'Both trucks meet KCD-104 on Kamiti Rd at 13:05 and 13:30. KDC-407 takes 3 shops (45 cases of 60 spare), KCB-552 takes 2 (60 of 70).', chips: [['Windows 5 of 5', 'success'], ['Done by 16:50'], ['+11.2 km']], cta: 'Approve plan', run: ok },
          { title: 'Send standby van KBX-118', body: 'Leaves Ruaraka 13:00, reaches Kamiti Rd 13:35, takes all 5. Githurai Wholesale (window to 14:00) is at risk.', chips: [['Windows 4 of 5', 'warning'], ['Done by 17:30'], ['+18.6 km']], cta: 'Approve plan', run: ok },
          { title: 'Move the 5 shops to tomorrow', body: 'Goods return to Ruaraka with KCD-104. Each shop must agree to 06:00–10:00 tomorrow.', chips: [['5 shops tomorrow'], ['Needs shop OK', 'warning']], cta: 'Approve plan' },
        ]}
        alt={{ title: 'Or split it yourself', body: 'Pick the truck for each shop. Window and load checks still run.', cta: 'Split manually' }} />
    </IpadSheet>
  );
}
function RainSheet() {
  const ok = () => leadStore.set({ rainOk: true, sheet: '' });
  return (
    <IpadSheet title="Heavy rain over Kasarani" sub="13:10–14:30 · 4 routes slowed">
      <p className="t-small">Heavy rain over Kasarani and Thika Rd, 13:10 to about 14:30 (Kenya Met). 4 routes pass through; ETAs up 12 to 25 min.</p>
      <Ranked label="Ranked plans" note="AI can make mistakes. Weather forecasts change; check the new ETAs before you approve."
        items={[
          { title: 'Re-sequence R-04 and R-01', best: true, body: 'Serve the stops outside the rain first, Kasarani after 14:30. Every window still met.', chips: [['Windows at risk 0', 'success'], ['2 routes changed'], ['+3.8 km']], cta: 'Approve plan', run: ok },
          { title: 'Hold KDC-407 at Kasarani', body: 'Park for 30 min until the rain eases, then continue on plan.', chips: [['1 window missed', 'warning'], ['+30 min']], cta: 'Approve hold', run: ok },
          { title: 'Keep plans, update ETAs', body: 'No route changes. Drivers and shops get the new ETAs.', chips: [['3 windows at risk', 'warning'], ['0 km']], cta: 'Update ETAs' },
        ]}
        alt={{ title: 'Or tell the shops at risk', body: 'Send new ETAs by SMS to the 3 shops whose windows are at risk.', cta: 'Notify shops' }} />
    </IpadSheet>
  );
}
function StockoutSheet() {
  const ok = () => leadStore.set({ topup: true, sheet: '' });
  return (
    <IpadSheet title="Fix stock-out at Kasarani Duka" sub="R-04 stop 6 · 12 cases short">
      <p className="t-small">Kasarani Duka (R-04 stop 6) ordered 30 cases of 500 ml crates; KDC-407 had 18 left. Window 10:00 to 16:00.</p>
      <Ranked label="Ranked fixes" note="AI can make mistakes. Check stock on board before you approve."
        items={[
          { title: 'Top up from Ruaraka', best: true, body: 'Motorbike KMF-318 brings 12 cases from the warehouse and reaches Kasarani at 11:15. KDC-407 waits 6 min.', chips: [['12 of 12 cases', 'success'], ['Window met'], ['+6 min']], cta: 'Approve top-up', run: ok },
          { title: 'Deliver 18, backorder 12', body: 'The shop gets 12 cases tomorrow, 06:00 to 10:00, on R-04. Invoice for 18 now.', chips: [['Needs shop OK', 'warning'], ['Invoice 18']], cta: 'Approve backorder', run: ok },
          { title: 'Offer 1 L crates instead', body: 'KDC-407 has 15 spare 1 L crates. Same price per litre.', chips: [['Needs shop OK', 'warning']], cta: 'Offer swap' },
        ]}
        alt={{ title: 'Or flag a warehouse shortfall', body: 'Tell Ruaraka the load-out was short so tomorrow’s plan covers it.', cta: 'Flag warehouse' }} />
    </IpadSheet>
  );
}
function TruckDetailSheet() {
  const s = leadStore.use();
  const bd = s.phase === 'breakdown';
  const status: [string, Tone] = bd ? ['Breakdown 12:31', 'error'] : s.reroute ? ['On route', 'info'] : ['Delayed · traffic', 'warning'];
  const tiles: Array<[string, string, string]> = [['Shops', '8 of 18', '2 visits behind plan'], ['Sales', 'KES 124K', 'of KES 312K target'], ['Load left', '68%', '4.1 t of 6.1 t'],
    ['Fuel', '42 L used', '18.6 L per 100 km'], ['Idle time', '34 min', '18 min in the Thika Rd jam'], ['Route adherence', '94%', '1 detour, 0.8 km']];
  return (
    <IpadSheet title="KCD-104 · R-01" sub="Peter Mwangi · left Ruaraka 07:02"
      footer={<><Button icon={<IconPhone size={16} />}>Call driver</Button><Button onClick={() => { leadStore.set({ sheet: '', veh: 'kcd' }); go('cargo'); }}>Open load view</Button>
        {!s.reroute && s.phase === 'live' && <Button variant="primary" onClick={() => leadStore.set({ sheet: 'reroute' })}>Review reroute</Button>}</>}>
      <div className="row gap-8 center wrap"><Badge tone={status[1]}>{status[0]}</Badge><Freshness at="10:34" /></div>
      <h3 className="t-h4">Today so far</h3>
      <div className="stat-tiles">{tiles.map(([k, v, sub]) => <div key={k} className="stat-tile"><span className="t-cap t-secondary">{k}</span><b>{v}</b><span className="t-cap t-secondary">{sub}</span></div>)}</div>
      <div className="two-col">
        <div className="col gap-8"><h3 className="t-h4">Time per shop tier</h3>
          {([['Large shops', '22 min · target 25', 'On target', 'success'], ['Medium shops', '16 min · target 15', '+1 min', 'warning'], ['Small shops', '8 min · target 8', 'On target', 'success']] as Array<[string, string, string, Tone]>).map(([t, v, b, tone]) =>
            <div key={t} className="kv"><span>{t}</span><span className="row gap-8 center"><span className="mono-s">{v}</span><Badge tone={tone}>{b}</Badge></span></div>)}
        </div>
        <div className="col gap-8"><h3 className="t-h4">Next stops</h3>
          {([['9 · Zimmerman Mini Mart', s.reroute ? 'ETA 10:41 · window 10:00–10:45' : 'ETA 10:52 · window 10:00–10:45', s.reroute ? 'On time' : 'At risk', s.reroute ? 'success' : 'warning'],
            ['10 · Roysambu Fresh', 'ETA 11:18 · window 10:00–16:00', 'On time', 'success'], ['11 · Githurai Corner Shop', 'ETA 11:44 · window 11:00–14:00', 'On time', 'success']] as Array<[string, string, string, Tone]>).map(([t, sub, b, tone]) =>
            <div key={t} className="kv"><span><b className="t-label">{t}</b><small>{sub}</small></span><Badge tone={tone}>{b}</Badge></div>)}
        </div>
      </div>
    </IpadSheet>
  );
}
function SignalSheet() {
  const rows: Array<[string, string, string, Tone, string]> = [
    ['KDA-219 · R-03', 'John Kamau · last ping 15:13 on Mombasa Rd past Bellevue, a known weak-signal stretch', 'Stale', 'warning', '7 min ago'],
    ['KBZ-330 · R-05', 'Mercy Achieng · last ping 15:19 · 2 events waiting to send', 'Cached, syncing', 'info', 'as of 15:19'],
  ];
  const live: Array<[string, string, string]> = [['KCD-104 · R-01', 'Peter Mwangi · Ruaraka warehouse since 14:25', '15:20:08'], ['KDC-407 · R-04', 'Grace Wanjiru · Kasarani', '15:20:11'], ['KCB-552 · R-02', 'Aisha Otieno · Githurai, on her 2 extra stops', '15:20:02']];
  return (
    <IpadSheet title="Fleet signal" sub="14 trucks · as of 15:20">
      <div className="row gap-8"><Badge tone="success" live>Live 12</Badge><Badge tone="info">Syncing 1</Badge><Badge tone="warning">Stale 1</Badge></div>
      <p className="t-small t-secondary">Live: a ping in the last 60 s. Syncing: 60 s to 5 min, or events waiting to send. Stale: no ping for more than 5 min. After 15 min the feed asks you to call the driver.</p>
      <h3 className="t-h4">Needs a look (2)</h3>
      <div className="list-card">{rows.map(([t, sub, st, tone, at], i) => (
        <div key={t} className="list-line"><span className="grow"><b className="mono-strong">{t}</b><span className="t-cap t-secondary block">{sub}</span></span>
          <Badge tone={tone}>{st}</Badge><span className="mono-s t-secondary">{at}</span>{i === 0 ? <Button size="sm" icon={<IconPhone size={16} />}>Call driver</Button> : <span className="btn-spacer" />}</div>))}</div>
      <h3 className="t-h4">Live (12)</h3>
      <div className="list-card">{live.map(([t, sub, at]) => <div key={t} className="list-line"><span className="grow"><b className="mono-strong">{t}</b><span className="t-cap t-secondary block">{sub}</span></span><Badge tone="success" live>Live</Badge><span className="mono-s t-secondary">{at}</span></div>)}</div>
      <p className="t-cap t-secondary">9 more live trucks</p>
    </IpadSheet>
  );
}

// ---------- Reconciliation sheets ----------
function ResolveSheet() {
  const [stock, setStock] = useState('a'), [cash, setCash] = useState('a');
  const pick = (v: string, cur: string, setter: (s: string) => void, title: string, sub: string) => (
    <button type="button" role="radio" aria-checked={cur === v} className={cx('resolve-opt', cur === v && 'on')} onClick={() => { haptic(); setter(v); }}>
      {cur === v ? <IconCircleCheck size={18} aria-hidden /> : <IconCircleDashed size={18} aria-hidden />}<span><b className="t-label">{title}</b><span className="t-cap t-secondary block">{sub}</span></span>
    </button>
  );
  return (
    <IpadSheet title="Resolve R-04 · KDC-407" sub="Grace Wanjiru · 12 cases and KES 1,800 short"
      footer={<><Button onClick={closeSheet}>Hold route</Button><Button variant="primary" onClick={() => leadStore.set({ r04Resolved: true, sheet: '' })}>Resolve and sign off</Button></>}>
      <div className="row gap-8 center"><Badge tone="error">Discrepancy</Badge><span className="t-cap t-secondary">Counted 18:21 at Ruaraka</span></div>
      <div className="two-col">
        <div className="col gap-8">
          <h3 className="t-h4">Three-way check</h3>
          <div className="kv-list"><KV k="Loaded 06:10 + taken over from KCD-104" v={<span className="mono">232 + 45 = 277 cases</span>} /><KV k="Sold (18 shops)" v={<span className="mono">259 cases · KES 278,500</span>} />
            <KV k="Returned and counted" v={<span className="mono">6 cases</span>} /><KV k="Missing stock" v={<span className="mono">12 cases</span>} tone="error" /><KV k="Cash and M-Pesa in" v={<span className="mono">KES 276,700</span>} /><KV k="Cash short" v={<span className="mono">KES 1,800</span>} tone="error" /></div>
          <div className="ai-card"><div className="ai-card-title"><IconSparkles size={18} /><span>AI note</span></div><p className="t-small">The 12 cases match the shortfall Kasarani Duka reported at 10:16. Likely a load-out miscount at Ruaraka, not a loss on the road.</p></div>
        </div>
        <div className="col gap-8">
          <h3 className="t-h4">Stock · 12 cases missing</h3>
          <div className="col gap-8" role="radiogroup" aria-label="Stock gap">{pick('a', stock, setStock, 'Record as a load-out shortfall', 'Ruaraka recounts bay 4 tomorrow at 06:00. Not charged to the driver.')}{pick('b', stock, setStock, 'Hold for a recount tonight', 'The route stays open until the warehouse recounts.')}</div>
          <h3 className="t-h4">Cash · KES 1,800 short</h3>
          <div className="col gap-8" role="radiogroup" aria-label="Cash gap">{pick('a', cash, setCash, 'Driver tops up at the cashier', 'Kasarani Duka paid KES 7,200 in cash; KES 5,400 was banked.')}{pick('b', cash, setCash, 'Open a variance case', 'Finance reviews it. The route is signed off with the gap noted.')}</div>
        </div>
      </div>
      <AiNote>AI can make mistakes. Check the counts before you sign off. Your choices are logged with your name.</AiNote>
    </IpadSheet>
  );
}
function R01Sheet() {
  return (
    <IpadSheet title="R-01 · KCD-104" sub="Peter Mwangi · route ended early at 13:40 · 1 case and KES 400 short"
      footer={<><Button onClick={closeSheet}>Hold route</Button><Button variant="primary" onClick={() => leadStore.set({ r01Accepted: true, sheet: '' })}>Accept and sign off</Button></>}>
      <div className="row gap-8 center"><Badge tone="warning">Minor variance</Badge><span className="t-cap t-secondary">Counted 15:12 at Ruaraka</span></div>
      <p className="t-small">Peter Mwangi’s route ended early after the 12:31 breakdown. 1 case of bar soap was not found at the count.</p>
      <div className="two-col">
        <div className="col gap-8"><h3 className="t-h4">Stock</h3>
          <div className="kv-list"><KV k={<>Loaded<small>06:10 at Ruaraka</small></>} v={<span className="mono">220 cases</span>} /><KV k={<>Delivered<small>13 of 18 stops</small></>} v={<span className="mono">100 cases</span>} />
            <KV k={<>Handed over<small>To KDC-407 and KCB-552</small></>} v={<span className="mono">105 cases</span>} /><KV k={<>Returned and counted<small>15:12</small></>} v={<span className="mono">14 cases</span>} /><KV k="Missing" v={<span className="mono">1 case</span>} tone="warning" /></div></div>
        <div className="col gap-8"><h3 className="t-h4">Cash</h3>
          <div className="kv-list"><KV k={<>Cash due<small>M-Pesa and cash</small></>} v={<span className="mono">KES 195,670</span>} /><KV k={<>Cash in<small>Counted 15:12</small></>} v={<span className="mono">KES 195,270</span>} />
            <KV k={<>Short<small>KES 400 change given at Zimmerman Mini Mart</small></>} v={<span className="mono">KES 400</span>} tone="warning" /></div></div>
      </div>
      <p className="t-cap t-secondary">Accepting writes off KES 400 and 1 case and signs the route off. Your choice is logged with your name.</p>
    </IpadSheet>
  );
}
const NOT_SERVED: Array<[string, string, string[], string, string]> = [
  ['Roysambu Kiosk · R-01 stop 6', 'Closed before departure · 06:12 · reported by you', ['Owner called 06:12', 'Truck did not go · no photo'], '14 cases returned · counted 15:12', 'Add to tomorrow'],
  ['Ngong Road Traders · R-05 stop 13', 'Closed on arrival · 16:40 · reported by Mercy Achieng', ['Photo of closed shutter', 'GPS at shop 16:38–16:44', 'Called twice'], '16 cases returned · counted 18:14', 'Add to tomorrow'],
  ['Karen Provision Store · R-05 stop 14', 'Refused delivery · 17:05 · wrong crate size on the order', ['Signed refusal note', 'GPS at shop 17:01–17:09'], '8 cases returned · counted 18:14', 'Fix order and re-plan'],
];
function NotServedSheet() {
  const [done, setDone] = useState<string[]>([]);
  return (
    <IpadSheet title="Shops not served (3)" sub="R-01 · KCD-104 and R-05 · KBZ-330">
      <p className="t-small">3 of 212 shops were not served today. Their stock came back and is counted, so the stock still reconciles for R-01 and R-05.</p>
      {NOT_SERVED.map(([t, sub, ev, ret, cta]) => (
        <div key={t} className="ns-card">
          <div className="grow col gap-4"><b className="t-label">{t}</b><span className="t-small">{sub}</span><span className="row gap-8 wrap">{ev.map(e => <Chip key={e}>{e}</Chip>)}</span><span className="t-cap t-secondary">{ret}</span></div>
          <div className="col gap-8 ns-actions">{done.includes(t) ? <Badge tone="success">{cta === 'Add to tomorrow' ? 'On tomorrow’s plan' : 'Sent to re-plan'}</Badge> : <Button variant="primary" onClick={() => { haptic(); setDone([...done, t]); }}>{cta}</Button>}<Button icon={<IconPhone size={16} />}>Call shop</Button></div>
        </div>
      ))}
      <p className="t-cap t-secondary">A not-served shop does not count against the driver when the evidence is complete.</p>
    </IpadSheet>
  );
}

// ---------- shared board pieces ----------
const Tiles = ({ items }: { items: Array<[string, string]> }) =>
  <div className="kpi-row">{items.map(([k, v]) => <Card key={k} className="kpi"><span className="t-small t-secondary">{k}</span><b className="t-kpi-s">{v}</b></Card>)}</div>;

function MapCard({ mode, tall, legend, badge, children, rain }: { mode: Parameters<typeof RouteMap>[0]['mode']; tall?: boolean; legend: Array<[string, string]>; badge?: ReactNode; children?: ReactNode; rain?: boolean }) {
  const s = leadStore.use();
  const pickable = !(mode === 'dispatch' || mode === 'approved');
  return (
    <div className={cx('t-map', tall && 'tall')}>
      <RouteMap mode={mode} selected={s.sheet === 'pop' || s.sheet === 'truck' ? 'KCD-104' : undefined} onSelect={pickable ? id => id === 'KCD-104' && leadStore.set({ sheet: 'pop' }) : undefined} />
      {rain && <div className="map-rain" aria-hidden><span className="chip"><IconCloudRain size={14} />Heavy rain · 13:10–14:30</span></div>}
      <span className="map-live">{badge ?? <Badge tone="success" live>Live</Badge>}</span>
      <div className="map-controls"><IconButton icon={<IconPlus size={20} />} label="Zoom in" /><IconButton icon={<IconMinus size={20} />} label="Zoom out" />
        <IconButton icon={<IconCurrentLocation size={20} />} label="Centre on the region" /><IconButton icon={<IconRoad size={20} />} label="Traffic" /></div>
      <div className="map-legend">{legend.map(([cls, l]) => <span key={l}><i className={cls} />{l}</span>)}</div>
      <span className="map-attr-wrap"><MapAttribution /></span>
      {children}
    </div>
  );
}

// ---------- Dispatch ----------
const UNASSIGNED: Array<[string, string, string, string]> = [['Mama Njeri Duka', '06:00–08:00', 'Over capacity', 'fix-mama'], ['Kasarani Fresh Mart', '11:00–16:00', 'No truck fits', 'fix-kasarani'], ['Kahawa Wholesale', '06:00–08:00', 'Window missed', 'fixshop']];
function RouteCards({ ok, compact, onPick, picked }: { ok: boolean; compact?: boolean; onPick?: (id: string) => void; picked?: string }) {
  const s = leadStore.use();
  return <>{ROUTES.map(r => {
    const needsDriver = r.id === 'R-03' && !s.driverAssigned;
    const click = onPick ? () => onPick(r.id) : r.id === 'R-01' ? () => leadStore.set({ sheet: 'trucksheet' }) : undefined;
    return (
      <div key={r.id} className={cx('route-card', !ok && 'proposed', click && 'btnlike', picked === r.id && 'picked', compact && 'compact')} role={click ? 'button' : undefined} tabIndex={click ? 0 : undefined}
        aria-pressed={onPick ? picked === r.id : undefined} onClick={click} onKeyDown={e => { if (click && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); click(); } }}>
        <span className="icon-chip soft"><IconTruck size={20} /></span>
        <div className="grow"><b className="mono-strong">{r.truck} · {r.id}</b>
          <p className="t-small">{r.id === 'R-03' && s.driverAssigned ? r03Driver() : r.driver} · {r.shops} shops</p>
          <p className="t-cap t-secondary row gap-4 center"><IconClock size={14} />{r.windows}</p></div>
        <div className="route-load"><b className="mono-strong">{r.load}%</b><span className="t-cap t-secondary">{ok ? 'load' : 'AI · load'}</span></div>
        {needsDriver && !onPick ? <Button size="sm" onClick={() => leadStore.set({ sheet: 'reassign' })}>Reassign</Button> : <Badge tone={ok ? 'success' : 'draft'}>{ok ? 'Approved' : 'Proposed'}</Badge>}
      </div>
    );
  })}</>;
}

const MAP_DETAIL: Record<string, [string, string]> = {
  'R-01': ['All 18 windows met. Tightest: Kasarani Mini Mart 06:00–08:00, arrives 07:45 (15 min to spare).', 'Avoids the flooded Thika Rd sector and keeps this truck at 92% load.'],
  'R-02': ['All 16 windows met. Tightest: Githurai Corner Shop 07:00–09:00, arrives 08:20 (40 min to spare).', 'Takes Outer Ring Rd out of Ruaraka to miss the Mombasa Rd peak at 07:10.'],
  'R-03': ['13 of 14 windows met. Kahawa Wholesale 06:00–08:00 is at risk, arrives 08:40.', 'Medium truck at 78% load. Fix Kahawa Wholesale on the board to meet every window.'],
  'R-04': ['All 15 windows met. Tightest: Mwiki Fresh 08:00–10:00, arrives 09:35 (25 min to spare).', 'Serves Kasarani before the 11:00 market traffic and keeps the truck at 81% load.'],
};
function Dispatch({ map }: { map?: boolean }) {
  const s = leadStore.use();
  const vs = viewStore.use();
  const v = s.variant, esc = v === 'escalated', auto = v === 'auto', aioff = v === 'aioff', stale = v === 'stale', mapre = v === 'mapre';
  const clock = useCountdown(esc ? 252 : stale ? 600 : 18 * 60 + 42, !s.planApproved);
  const ok = s.planApproved, reviewing = s.sheet === 'changes';
  const switcher = <Segmented label="Dispatch view" options={['Board', 'Map']} value={map ? 'Map' : 'Board'} onChange={x => { leadStore.set({ sheet: '' }); go(x === 'Map' ? 'dispatch-map' : 'dispatch'); }} />;
  const banner = ok ? (
    <div className="plan-banner ok pop"><IconCircleCheck size={20} /><div className="grow"><b>{auto ? 'Plan auto-approved at 05:20' : 'Plan approved by Jane Wanjiku at 05:12'}</b><p>{auto ? 'Every hard rule passed · sent to 14 drivers · 11 opened' : 'Sent to 14 drivers · 11 opened'}</p></div>
      <Button size="sm" onClick={() => leadStore.set({ sheet: 'delivery' })}>View plan</Button></div>
  ) : (
    <div className={cx('plan-banner', esc && 'late')}><IconSparkles size={20} />
      <div className="grow"><b>{esc ? 'Approval overdue · escalated to Grace Otieno' : aioff ? 'Baseline plan ready for approval' : 'Plan ready for approval'}</b>
        <p>{esc ? '3 routes still need review · auto-approves at 05:20' : aioff ? '14 routes from the usual pattern · auto-approves at 05:20 if every rule passes' : '14 routes · 3 need review · auto-approves at 05:20'}</p></div>
      <div className="banner-clock" role="timer"><b className="mono-strong">{clock} left</b><span>until auto-approval</span></div>
      <Button size="sm" onClick={() => leadStore.set({ sheet: reviewing ? '' : 'changes' })}>{reviewing ? 'Hide changes' : 'Review changes'}</Button>
      <Button size="sm" variant="primary" disabled={stale} onClick={() => leadStore.set({ planApproved: true, variant: '', sheet: '' })}>Approve all</Button></div>
  );
  const staleCard = stale && <div className="plan-banner late"><IconClock size={20} /><div className="grow"><b>Data is 6 min old</b><p>Last update 05:04. Approve is paused until fresh data arrives.{map ? '' : ' The 05:15 escalation and 05:20 auto-approval still run on the server.'}</p></div><Button size="sm" icon={<IconRefresh size={16} />} onClick={() => leadStore.set({ variant: '' })}>Refresh</Button></div>;
  const legend: Array<[string, string]> = [[ok ? 'lg-active' : 'lg-planned', ok ? 'Approved route' : aioff ? 'Baseline route' : 'AI proposed route'], ['lg-slow', 'Flood risk zone']];
  const mapBadge = mapre || stale ? <span className="row gap-8 center"><Badge tone={mapre ? 'info' : 'warning'}>{mapre ? 'Reconnecting' : 'Stale'}</Badge>{stale && <span className="mono-s map-asof">as of 05:04</span>}</span> : undefined;
  const subtitle = esc ? 'Nairobi region · approval overdue · escalated to Grace Otieno' : auto ? 'Nairobi region · auto-approved at 05:20 · trucks depart 07:00'
    : ok ? 'Nairobi region · approved at 05:12 · trucks depart 07:00' : aioff ? 'Nairobi region · baseline plan · AI unavailable' : stale ? 'Nairobi region · data 6 min old'
    : mapre ? 'Nairobi region · map reconnecting' : v === 'secterr' ? 'Nairobi region · held-back shops failed to load' : reviewing ? 'Nairobi region · 4 changes from yesterday' : 'Nairobi region · plan ready for review · trucks depart 07:00';

  if (map) {
    const r = ROUTES.find(x => x.id === vs.mapRoute) ?? ROUTES[0];
    const driver = r.id === 'R-03' && s.driverAssigned ? r03Driver() : r.driver;
    return (
      <Shell page="dispatch-map" title="Dispatch map" subtitle={`Nairobi region · expanded map · ${stale ? 'data 6 min old' : ok ? 'plan approved 05:12' : 'routes proposed until 05:20'}`} center={switcher}>
        <MapCard mode={ok ? 'approved' : 'dispatch'} tall legend={legend} badge={mapBadge}>
          <div className="map-panel">
            {staleCard}
            <div className="row between center"><h2 className="t-h4">{ok ? 'Routes (14)' : 'Proposed routes (14)'}</h2><span className="t-cap t-secondary">4 of 14 shown</span></div>
            <RouteCards ok={ok} compact picked={r.id} onPick={id => viewStore.set({ mapRoute: id, why: false })} />
            <div className="map-panel-detail">
              <b className="mono-strong">{r.truck} · {r.id}</b>
              <p className="t-small t-secondary">{driver} · {r.shops} shops · {r.load}% load · leaves 07:00</p>
              <p className="t-small row gap-8"><IconClock size={16} className="flex-none" />{MAP_DETAIL[r.id][0]}</p>
              <p className="t-small row gap-8"><IconSparkles size={16} className="flex-none" />{MAP_DETAIL[r.id][1]}</p>
              {vs.why && <AiNote>Licence, hours and load fit, and no other truck meets every window on this cluster. AI can make mistakes; check before you approve.</AiNote>}
              <div className="row gap-8"><Button size="sm" onClick={() => viewStore.set({ why: !vs.why })}>{vs.why ? 'Hide reason' : 'Why this truck?'}</Button>
                <Button size="sm" onClick={() => leadStore.set({ sheet: 'reassign' })}>Reassign driver</Button></div>
            </div>
          </div>
        </MapCard>
      </Shell>
    );
  }
  return (
    <Shell page="dispatch" title="Dispatch board" subtitle={subtitle} center={switcher}>
      {banner}
      {staleCard}
      <Tiles items={[['Routes proposed', '14'], ['Trucks assigned', '14 of 16'], ['Shops covered', s.shopFixed ? '213 of 220' : '212 of 220'], ['Average load', '88%'], ['Weather risk', '2 sectors']]} />
      <div className="t-cols">
        <div className="col gap-16">
          <div className="ai-card">
            <div className="ai-card-title"><IconSparkles size={18} /><span>AI brief · {aioff ? 'Proposal unavailable' : auto ? 'Auto-approved at 05:20' : ok ? 'Approved by Jane Wanjiku at 05:12' : 'Plan ready for review'}</span></div>
            {aioff ? <>
              <p className="t-small">The planning agent did not respond. The baseline plan is kept and every rule check still runs.</p>
              <div className="row gap-8 wrap"><Badge tone="neutral">Unavailable</Badge><Badge tone="success">Rules check passed</Badge></div>
              <Button size="sm" icon={<IconRefresh size={16} />} onClick={() => leadStore.set({ variant: '' })}>Retry</Button>
            </> : <>
              <p className="t-small">{auto ? 'Every hard rule passed, so the plan went out unchanged.' : ok ? `${s.shopFixed ? '213' : '212'} of 220 shops are covered.` : '14 routes cover 212 of 220 shops.'} {s.shopFixed ? '7 shops are held back: 5 for capacity, 2 for delivery windows.' : '8 shops are held back: 5 for capacity, 3 for delivery windows.'}</p>
              <div className="row gap-8 wrap"><Badge tone="success">Rules check passed</Badge><Badge tone="info">AI confidence 92%</Badge><Badge tone="success">Windows met 212 of 212</Badge></div>
              <div className="row gap-8 wrap"><Chip>Thika Rd flooding</Chip><Chip>KCD-311 in service</Chip><Chip>Mombasa Rd peak 07:10</Chip></div>
              <AiNote>AI can make mistakes. Check routes, loads and delivery windows before {ok ? 'trucks leave at 07:00' : 'you approve'}.</AiNote>
            </>}
          </div>
          <h2 className="t-h4">{ok ? 'Routes (14)' : 'Proposed routes (14)'}</h2>
          <RouteCards ok={ok} />
          <Button variant="link" onClick={() => go('routes')}>View all 14 routes</Button>
        </div>
        <div className="col gap-16">
          <MapCard mode={ok ? 'approved' : 'dispatch'} legend={legend} badge={mapBadge} />
          {reviewing ? <ChangesList /> : <>
            <h2 className="t-h4">Unassigned shops ({s.shopFixed ? 7 : 8})</h2>
            {v === 'secterr' ? <Card><EmptyState icon={<IconBuildingStore size={24} />} title="Couldn’t load held-back shops" body="Routes, loads and the map are up to date. 8 shops are held back; retry to see which before you approve." action={<Button icon={<IconRefresh size={16} />} onClick={() => leadStore.set({ variant: '' })}>Retry</Button>} /></Card> : <table className="table">
              <thead><tr><th><span className="th-sort">Shop<IconSelector size={14} /></span></th><th><span className="th-sort">Window<IconSelector size={14} /></span></th><th><span className="th-sort">Reason<IconSelector size={14} /></span></th><th><span className="sr-only">Action</span></th></tr></thead>
              <tbody>{UNASSIGNED.filter(u => !(s.shopFixed && u[3] === 'fixshop')).map(([n, w, why, sheet]) => (
                <tr key={n}><td>{n}</td><td className="mono">{w}</td><td>{why}</td><td><Button size="sm" onClick={() => leadStore.set({ sheet })}>Fix</Button></td></tr>
              ))}</tbody>
            </table>}
            {s.shopFixed && <p className="t-cap t-secondary row gap-4 center"><IconCircleCheck size={14} />Kahawa Wholesale fixed by you · R-03 re-sequenced</p>}
          </>}
        </div>
      </div>
    </Shell>
  );
}

// ---------- Live operations and data freshness ----------
const attnSub = (key: string, sub: string, s: LeadState) => key === 'r' ? `R-01 · traffic jam · ETA 10:52 · ${s.sheet === 'pop' ? 3 : 2} min ago` : key === 't' ? 'R-04 stop 6 · 12 cases short · 18 min ago'
  : key === 'b' ? 'R-01 · 5 shops affected · 4 min ago' : key === 'w' ? '4 routes slowed · ETAs +12 to +25 min · 2 min ago' : key === 'n' ? 'R-05 · Mercy Achieng · last ping 16:02 on Ngong Rd · just now' : sub;
function Live() {
  const s = leadStore.use();
  if (s.phase === 'dispatch' || s.phase === 'loadout') {
    return <Shell page="live" title="Live operations" subtitle="Nairobi region · trucks depart 07:00"><EmptyState icon={<IconMapPin size={24} />} title="No trucks on the road yet" body="The live board starts when the first truck leaves Ruaraka at 07:00." action={<Button onClick={() => go('dispatch')}>Open the dispatch board</Button>} /></Shell>;
  }
  if (s.phase === 'recon') {
    return <Shell page="live" title="Live operations" subtitle="Nairobi region · cutoff was 18:00"><EmptyState icon={<IconMapPin size={24} />} title="The day is closed" body="The last sale closed at 18:00. Trucks are back at Ruaraka for the count." action={<Button onClick={() => go('recon')}>Open reconciliation</Button>} /></Shell>;
  }
  const d = daySummary(s), bd = s.phase === 'breakdown', v = s.variant, fresh = s.phase === 'fresh', rain = s.phase === 'rain', after = s.phase !== 'live', split = after && s.split;
  const reconn = v === 'reconnecting', stale2 = v === 'stale2';
  const { open, done } = decisions(s, true);
  const mode = s.phase === 'live' ? (s.reroute ? 'rerouted' : 'live') : bd && !s.split ? 'breakdown' : 'recovered';
  const head = v === 'nosignal' ? 'KBZ-330 no signal for 15 min' : v === 'syncing' ? 'KDA-219 back online, sending 6 events' : reconn ? 'offline · showing data from 15:30' : stale2 ? 'data 7 min old · approvals paused'
    : fresh ? 'KDA-219 no signal since 15:13' : open[0]?.key === 'b' ? 'KCD-104 broke down on Kamiti Rd' : rain && !s.rainOk ? 'heavy rain over Kasarani from 13:10' : bd && s.split ? 'recovery approved 12:44 · 0 open'
    : s.sheet === 'pop' ? 'KCD-104 selected' : d.onTime + ' routes on time';
  const rows: Array<[string, string, string, string, Tone]> = fresh
    ? ([v === 'nosignal' ? ['KBZ-330 · R-05', 'Mercy Achieng', '11/15', 'No signal · 16:02', 'neutral'] : ['KDA-219 · R-03', 'John Kamau', v === 'syncing' || reconn || stale2 ? '13/14' : '11/14', v === 'syncing' ? 'Syncing 4 of 6' : reconn || stale2 ? 'On route' : 'No signal · 15:13', v === 'syncing' ? 'info' : reconn || stale2 ? 'info' : 'neutral'],
      ['KDC-407 · R-04', 'Grace Wanjiru · +3 shops', v === 'nosignal' ? '17/18' : reconn || stale2 ? '16/18' : '15/18', 'On route', 'info'], ['KCD-104 · R-01', 'Peter Mwangi', '13/18', 'Back at base', 'neutral']] as Array<[string, string, string, string, Tone]>).filter((_, i) => !(reconn || stale2) || i < 2)
    : rain ? [['KDC-407 · R-04', 'Grace Wanjiru · +3 shops', '13/18', s.rainOk ? 'On route' : 'Delayed · rain', s.rainOk ? 'info' : 'warning'], ['KCD-104 · R-01', 'Peter Mwangi', '13/18', 'Breakdown 12:31', 'error'], ['KCB-552 · R-02', 'Aisha Otieno · +2 shops', '12/18', 'On route', 'info']]
    : [['KCD-104 · R-01', 'Peter Mwangi', after ? '13/18' : '8/18', after ? 'Breakdown 12:31' : s.reroute ? 'On route' : 'Delayed · traffic', after ? 'error' : s.reroute ? 'info' : 'warning'],
      ['KCB-552 · R-02', split ? 'Aisha Otieno · +2 shops' : 'Aisha Otieno', after ? (split ? '11/18' : '11/16') : '7/16', 'On route', 'info'], ['KDC-407 · R-04', split ? 'Grace Wanjiru · +3 shops' : 'Grace Wanjiru', after ? (split ? '11/18' : '11/15') : '8/15', 'On route', 'info']];
  const mapBadge = reconn || stale2 ? <Badge tone="info">Reconnecting</Badge> : undefined;
  const legend: Array<[string, string]> = fresh ? [['lg-active', 'Active route'], ['lg-planned', 'Probable path, no signal']] : rain ? [['lg-active', 'Active route'], ['lg-rain', 'Heavy rain area']] : [['lg-active', 'Active route'], ['lg-slow', 'Slow traffic'], ['lg-jam', 'Traffic jam']];
  const quiet = open.length === 0;
  return (
    <Shell page="live" title="Live operations" subtitle={`Nairobi region · ${head} · updated ${d.updated}`}>
      {reconn && <div className="plan-banner late"><IconWifiOff size={20} /><div className="grow"><b>Reconnecting</b><p>Showing data from 15:30. New changes appear when the connection is back.</p></div></div>}
      {stale2 && <div className="plan-banner late"><IconClock size={20} /><div className="grow"><b>Data is 7 min old</b><p>You are online, but no new data has arrived since 15:30. Approvals are paused until it does.</p></div><Button size="sm" icon={<IconRefresh size={16} />} onClick={() => leadStore.set({ variant: '' })}>Refresh</Button></div>}
      <Tiles items={[['Routes on time', d.onTime], ['Shops visited', d.shopsLong], ['Sales today · target KES 2.10M', d.sales], ['Open exceptions', String(d.open)]]} />
      <div className="t-cols live">
        <MapCard mode={mode} tall legend={legend} badge={mapBadge} rain={rain}>
          {s.sheet === 'pop' && <TruckPop />}
        </MapCard>
        <Card className="col gap-16 live-side">
          <div className="row between center"><h2 className="t-h4">{!quiet ? 'Needs attention' : bd || rain ? 'Resolved today' : 'Activity'}</h2><span className="t-cap t-secondary">{!quiet ? `${open.length} open` : bd || rain ? '0 open' : '0 need you'}</span></div>
          <div className="attn">
            {open.map((o, i) => <AttnRow key={o.key} tone={o.tone} title={o.title} sub={attnSub(o.key, o.sub, s)} cta={o.key === 'b' ? 'Review recovery' : o.key === 'r' ? 'Reroute' : o.key === 't' ? 'Notify warehouse' : o.key === 'w' ? 'Review plans' : o.key === 'n' ? 'Call driver' : o.primary}
              link={o.key === 't'} run={o.key === 'n' ? o.run : o.sheet ? () => leadStore.set({ sheet: o.sheet! }) : o.run} isNew={i === 0} icon={o.key === 't' ? <IconBuildingStore size={18} /> : o.key === 'w' ? <IconCloudRain size={18} /> : o.key === 'n' ? <IconWifiOff size={18} /> : undefined} />)}
            {v === 'syncing' && <AttnRow done who="JK" title="KDA-219 back online" sub="Sending 4 of 6 events · 2 visits, KES 18,400" at="15:24" state="Sending" />}
            {(reconn || stale2) && <AttnRow done who="JK" title="KDA-219 back online" sub="6 events synced · 2 visits, KES 18,400" at="15:25" state="Synced" />}
            {done.slice(0, 2).map(([t, sub]) => <AttnRow key={t} done title={t} sub={sub} />)}
          </div>
          <div className="row between center"><h2 className="t-h4">Routes</h2><span className="t-cap t-secondary">14 live · {rows.length} shown</span></div>
          {rows.map(r => {
            const pick = r[0].startsWith('KCD') && s.phase === 'live';
            return (
              <button key={r[0]} type="button" className={cx('route-card btnlike', s.sheet === 'pop' && pick && 'picked')} onClick={() => pick && leadStore.set({ sheet: s.sheet === 'pop' ? '' : 'pop' })}>
                <span className="icon-chip soft"><IconTruck size={20} /></span>
                <div className="grow"><b className="mono-strong">{r[0]}</b><p className="t-small">{r[1]}</p></div>
                <div className="route-load"><b className="mono-strong">{r[2]}</b><span className="t-cap t-secondary">shops</span></div>
                <Badge tone={r[4]}>{r[3]}</Badge>
              </button>
            );
          })}
          <div className="row gap-16"><Button variant="link" onClick={() => go('routes')}>View all 14 routes</Button>{fresh && <Button variant="link" onClick={() => leadStore.set({ sheet: 'signal' })}>Fleet signal</Button>}</div>
        </Card>
      </div>
    </Shell>
  );
}
function TruckPop() {
  const s = leadStore.use();
  return (
    <div className="map-pop" role="dialog" aria-label="KCD-104">
      <div className="row between center"><b className="mono-strong">KCD-104</b><IconButton icon={<IconX size={18} />} label="Close" onClick={closeSheet} /></div>
      <p className="t-cap t-secondary">Peter Mwangi · Route R-01</p>
      <Badge tone={s.reroute ? 'info' : 'warning'}>{s.reroute ? 'On route' : 'Delayed · traffic'}</Badge>
      <p className="t-small">Next stop 9 · Zimmerman Mini Mart</p>
      <p className="t-small">{s.reroute ? 'ETA 10:41 · inside the window' : 'ETA 10:52 · window closes 10:45'}</p>
      <p className="t-small">Shops 8 of 18 · load 68%</p>
      <div className="row between center gap-8"><Freshness at="10:34" /><Button size="sm" variant="link" onClick={() => leadStore.set({ sheet: 'truck' })}>Open truck<IconArrowRight size={14} /></Button></div>
    </div>
  );
}
function AttnRow({ tone, title, sub, cta, run, isNew, link, done, icon, who, at, state }: { tone?: 'warning' | 'error'; title: string; sub: string; cta?: string; run?: () => void; isNew?: boolean; link?: boolean; done?: boolean; icon?: ReactNode; who?: string; at?: string; state?: string }) {
  return (
    <div className="attn-row">
      {who ? <span className="avatar sm" aria-hidden>{who}</span> : <span className={cx('icon-chip', done ? 'soft' : 'tone-' + tone)}>{done ? <IconCheck size={18} /> : icon ?? <IconAlertTriangle size={18} />}</span>}
      <div className="grow"><b className="t-label">{title}</b><p className="t-cap t-secondary">{sub}</p>{cta && <Button size="sm" variant={link ? 'link' : 'secondary'} onClick={run}>{cta}</Button>}</div>
      {isNew && <span className="t-cap t-secondary">New</span>}
      {at && <span className="col attn-at"><span className="mono-s t-secondary">{at}</span><span className="t-cap t-secondary">{state}</span></span>}
    </div>
  );
}

// ---------- Decisions, Routes ----------
function DecisionsPage() {
  const s = leadStore.use();
  const { open, done, clear } = decisions(s, true);
  const extra = s.phase === 'dispatch' && !s.planApproved;
  const openSheet = (sheet: string) => {
    if (sheet === 'changes') { leadStore.set({ sheet }); go('dispatch'); return; }
    if (sheet === 'overcap') { leadStore.set({ sheet: '', veh: 'kdc' }); go('cargo'); return; }
    if (sheet === 'unplaced') { leadStore.set({ sheet: '', veh: 'kcd' }); go('cargo'); return; }
    leadStore.set({ sheet });
  };
  return (
    <Shell page="decisions" title="Decisions" subtitle={`Nairobi region · ${open.length} open`}>
      {open.length === 0 && <EmptyState icon={<IconCheck size={24} />} title={clear ? clear[0] : 'Nothing needs you'} body={clear ? clear[1] : 'New decisions appear here, on your iPhone and on your watch.'} />}
      <div className="decision-grid">{open.map(o => (
        <Card key={o.key}>
          <Badge tone={o.tone}>{o.flag}</Badge><h3 className="t-h3">{o.title}</h3><p className="t-small t-secondary">{o.sub}</p>
          {o.best && <p className="ai-strip">{o.best}</p>}
          <div className="row gap-8">{o.sheet && <Button onClick={() => openSheet(o.sheet!)}>{o.optLabel ?? (o.primary ? 'Options' : 'Open')}</Button>}{o.primary && <Button variant="primary" onClick={o.run}>{o.primary}</Button>}
            {o.key === 'c' && extra && <Button variant="primary" onClick={() => leadStore.set({ planApproved: true, variant: '' })}>Approve all</Button>}</div>
        </Card>
      ))}</div>
      {done.length > 0 && <><h2 className="t-h4">Resolved today</h2>{done.map(([t, sub]) => <div key={t} className="route-card"><span className="icon-chip soft"><IconCheck size={18} /></span><div className="grow"><b className="t-label">{t}</b><p className="t-cap t-secondary">{sub}</p></div></div>)}</>}
    </Shell>
  );
}

function RoutesPage() {
  const s = leadStore.use();
  const pre = s.phase === 'dispatch' || s.phase === 'loadout', bd = s.phase !== 'live' && s.phase !== 'recon' && !pre;
  const status = (id: string): [string, Tone] => {
    if (pre) return s.planApproved ? ['Approved', 'success'] : ['Proposed', 'draft'];
    if (s.phase === 'recon') return ['Back at base', 'info'];
    if (id === 'R-01') return bd ? ['Breakdown 12:31', 'error'] : s.reroute ? ['On route', 'info'] : ['Delayed · traffic', 'warning'];
    return ['On route', 'info'];
  };
  return (
    <Shell page="routes" title="Routes" subtitle={`Nairobi region · 14 ${pre ? 'planned' : 'live'} · 4 shown`}>
      <table className="table">
        <thead><tr><th>Route</th><th>Truck</th><th>Driver</th><th className="num">Shops</th><th>Windows</th><th className="num">Load</th><th>Status</th></tr></thead>
        <tbody>{ROUTES.map(r => {
          const [label, tone] = status(r.id);
          return <tr key={r.id}><td className="mono">{r.id}</td><td className="mono">{r.truck}</td><td>{r.id === 'R-03' && s.driverAssigned ? r03Driver() : r.driver}</td>
            <td className="mono num">{r.shops}</td><td>{r.windows}</td><td className="mono num">{r.load}%</td><td><Badge tone={tone}>{label}</Badge></td></tr>;
        })}</tbody>
      </table>
    </Shell>
  );
}

// ---------- Reconciliation ----------
type ReconC = { id: string; tone: Tone; status: string; rows: string[][] };
function ReconCard({ c, onClick }: { c: ReconC; onClick?: () => void }) {
  const rows = c.rows.map(r => (r[0] === 'Short' ? ['Cash short', r[1], r[2]] : r));
  const has = (k: string) => rows.some(r => r[0] === k);
  const full = [...rows.slice(0, 2), ...(has('Missing stock') ? [] : [['Missing stock', '—']]), ...rows.slice(2), ...(has('Cash short') ? [] : [['Cash short', 'KES 0']])];
  return (
    <Card onClick={onClick} className={cx('recon-card', onClick && 'btnlike')}>
      <div className="row between center gap-8"><b className="mono-strong">{c.id}</b><Badge tone={c.tone}>{c.status}</Badge></div>
      <p className="t-small">Three-way check</p>
      <div className="kv-list">{full.map(r => <KV key={r[0]} k={r[0]} v={<span className="mono">{r[1]}</span>} tone={r[2] as 'error' | 'warning' | undefined} />)}</div>
      {onClick && <span className="t-cap link-text row gap-4 center">Open<IconArrowRight size={14} /></span>}
    </Card>
  );
}
const BALANCED_ROWS: Array<[string, string]> = [['R-03 · KDA-219 · John Kamau', '14 shops · 214 cases in, 214 out · KES 213,900 due and in'], ['R-05 · KBZ-330 · Mercy Achieng', '13 of 15 shops · 2 not served, 24 cases returned and counted · KES 171,300 due and in'],
  ['R-06 · KBX-118 · Daniel Otieno', '14 shops · 176 cases in, 176 out · KES 158,200 due and in']];
function Recon() {
  const s = leadStore.use();
  if (s.phase !== 'recon') {
    return <Shell page="recon" title="Reconciliation" subtitle="Nairobi region · opens at the 18:00 cutoff"><EmptyState icon={<IconChartBar size={24} />} title="Nothing to reconcile yet" body="The three-way check starts after the 18:00 cutoff, when trucks are back at Ruaraka." /></Shell>;
  }
  const counting = s.variant === 'counting', signed = s.signed;
  const base: ReconC[] = RECON_CARDS.map((c, i) => (i === 1 && s.r01Accepted ? { ...c, tone: 'success', status: 'Accepted 18:40' } : i === 0 && s.r04Resolved ? { ...c, tone: 'success', status: 'Resolved 18:38' } : { ...c }));
  const cards: ReconC[] = counting
    ? [base[1], { ...base[0], tone: 'pending', status: 'Awaiting warehouse count', rows: [['Loaded', '277 cases'], ['Sold + returned', '— waiting for count'], ['Missing stock', '—'], ['Cash due', 'KES 278,500'], ['Cash in', 'KES 276,700'], ['Short', 'KES 1,800']] }, base[2]]
    : base;
  const subtitle = counting ? 'Nairobi region · cutoff 18:00 · 9 of 14 trucks counted · updated 18:10' : signed ? 'Nairobi region · 13 of 14 signed off at 18:47 · R-02 waits for the count' : 'Nairobi region · 13 of 14 counted · 2 routes need you · updated 18:32';
  return (
    <Shell page="recon" title="Reconciliation" subtitle={subtitle}>
      <Tiles items={[[signed ? 'Routes signed off' : 'Routes balanced', signed ? '13 of 14' : counting ? '8 of 14' : '11 of 14'], ['Sales today', 'KES 2.31M'], ['Cash short', signed ? 'KES 400' : 'KES 2,200'], ['Stock missing', counting ? '1 case' : '13 cases'], ['Shops not served', '3 of 212']]} />
      {signed ? <>
        <div className="row gap-8 center"><h2 className="t-h4">Waiting (1)</h2><span className="t-cap t-secondary">Back at Ruaraka 18:40 · count under way</span></div>
        <div className="recon-wait">
          <ReconCard c={base[2]} />
          <Card>
            <div className="row between center gap-8"><div><b className="t-label">End-of-day package</b><p className="t-cap t-secondary">Route R-02 · KCB-552 · Aisha Otieno</p></div><Badge tone="pending">Awaiting warehouse count</Badge></div>
            <div className="kv-list">{([[IconReceipt, 'Sales ledger', 'Done'], [IconCircleCheck, 'Cash and mobile money', 'Done'], [IconGasStation, 'Fuel and expenses', 'Done'], [IconPackage, 'Return stock', 'Awaiting count']] as Array<[typeof IconReceipt, string, string]>).map(([I, k, val]) =>
              <div key={k} className="kv"><span className="row gap-8 center"><I size={16} />{k}</span><span className="mono-s">{val}</span></div>)}</div>
            <p className="t-cap t-secondary">Returned stock is counted by the driver; the warehouse count is still to come.</p>
          </Card>
        </div>
        <div className="row gap-8 center"><h2 className="t-h4">Signed off (13)</h2><span className="t-cap t-secondary">by you · 18:47</span></div>
        {([['R-04 · KDC-407 · Grace Wanjiru', 'Resolved 18:38 · 12 cases recorded as a load-out shortfall · driver topped up KES 1,800'], ['R-01 · KCD-104 · Peter Mwangi', 'Accepted 18:40 · 1 case of bar soap not found · KES 400 written off'], BALANCED_ROWS[0]] as Array<[string, string]>).map(([t, sub]) =>
          <div key={t} className="route-card"><div className="grow"><b className="t-label">{t}</b><p className="t-cap t-secondary">{sub}</p></div><Badge tone="success">Signed off</Badge></div>)}
        <Button variant="link">View all 13 signed-off routes</Button>
      </> : <>
        <div className="row gap-8 center"><h2 className="t-h4">{counting ? 'Still counting (3)' : 'Needs your sign-off (3)'}</h2><span className="t-cap t-secondary">{counting ? '9 of 14 trucks counted · cutoff was 18:00' : 'Biggest gap first'}</span><span className="grow" />
          {!counting && <Button size="sm" onClick={() => leadStore.set({ sheet: 'notserved' })}>Shops not served · 3</Button>}</div>
        <div className="recon-grid">
          {cards.map(c => {
            const click = counting ? undefined : c.id.startsWith('R-04') && !s.r04Resolved ? () => leadStore.set({ sheet: 'resolve' }) : c.id.startsWith('R-01') && !s.r01Accepted ? () => leadStore.set({ sheet: 'r01' }) : undefined;
            return <ReconCard key={c.id} c={c} onClick={click} />;
          })}
        </div>
        <div className="row between center"><div className="row gap-8 center"><h2 className="t-h4">{counting ? 'Balanced (8)' : 'Balanced (11)'}</h2><span className="t-cap t-secondary">No gaps in stock or cash</span></div>
          <Button onClick={() => leadStore.set({ signed: true, r01Accepted: true, r04Resolved: true, variant: '' })}>{counting ? 'Sign off 8 balanced' : 'Sign off 11 balanced'}</Button></div>
        {BALANCED_ROWS.map(([t, sub]) => <div key={t} className="route-card"><div className="grow"><b className="t-label">{t}</b><p className="t-cap t-secondary">{sub}</p></div><Badge tone="success">Balanced</Badge></div>)}
        <Button variant="link">{counting ? 'View all 8 balanced routes' : 'View all 11 balanced routes'}</Button>
      </>}
    </Shell>
  );
}

// ---------- Cargo views ----------
const ZONE_DETAIL: Record<string, { pct: string; orders: Array<[string, string, string]> }> = {
  'Middle A': { pct: '100% full · 3 orders', orders: [['S9', 'Zimmerman Mini Mart', '6 cases'], ['S10', 'Roysambu Fresh', '6 cases'], ['S11', 'Githurai Corner Shop', '5 cases']] },
  'Middle B': { pct: '35% full · 1 order', orders: [['S12', 'Kahawa West Duka', '4 cases']] },
  'Front A': { pct: '90% full · 3 orders', orders: [['S15', 'Kenyatta Road Store', '12 cases'], ['S16', 'Githurai Wholesale', '21 cases'], ['S17', 'Kiwanja Stores', '15 cases']] },
  'Front B': { pct: '100% full · 3 orders', orders: [['S13', 'Mwihoko Minimart', '22 cases'], ['S14', 'Kahawa Wendani Shop', '18 cases'], ['S18', 'Kamakis Depot', '26 cases']] },
  'Rear B': { pct: '45% · returning', orders: [['S6', 'Roysambu Kiosk · closed, returning', '14 cases']] },
  'Rear A': { pct: 'Empty · delivered', orders: [['S1 · S2 · S5', 'Delivered · stops 1, 2 and 5', '—']] },
};
function CargoPage() {
  const s = leadStore.use(), vs = viewStore.use();
  const [zone, setZone] = useState('');
  const pre = s.phase === 'dispatch' || s.phase === 'loadout';
  const key = s.veh === 'kcd' && pre ? 'kcd0540' : s.veh;
  const v: Vehicle = VEHICLES[key] ?? VEHICLES.kcd;
  const view = vs.cargoView;
  const unplaced = s.veh === 'kcd' && s.phase === 'loadout' && !s.placedOk;
  const over = s.veh === 'kdc' && !s.overOk;
  const seen = view === 'Top' ? 'Seen from above' : view === 'Back' ? 'Seen from the rear doors' : `Seen from the ${view === 'Left side' ? 'left · lane A' : 'right · lane B'}`;
  const subtitle = over ? 'Over by 1.2 t · unload Kahawa Wholesale’s 96 cases before 07:00 · updated 06:24' : unplaced ? '3 units have no zone yet · scan before 07:00 · updated 06:40'
    : zone && ZONE_DETAIL[zone] ? `${zone} · ${ZONE_DETAIL[zone].pct} · read-only · updated ${v.at}` : `${seen} · updated ${v.at}`;
  const labels: Array<[string, string]> = [...VEHICLE_LABELS, ...(s.veh === 'kdc' ? [['kdc', 'KDC-407'] as [string, string]] : [])];
  const zoneRows = v.lanes.flatMap(l => l.rows);
  return (
    <Shell page="cargo" title={`Cargo view · ${v.title}`} subtitle={subtitle}
      center={<Segmented label="Vehicle" options={labels.map(l => l[1])} value={labels.find(l => l[0] === s.veh)?.[1] ?? 'Box truck'} onChange={l => { setZone(''); leadStore.set({ veh: labels.find(x => x[1] === l)![0] }); }} />}>
      {s.veh === 'large' && <div className="plan-banner"><IconTruck size={20} /><div className="grow"><b>Mombasa region dispatches this truck</b><p>Large-order trip, day 3 of 5 · with Mombasa region until Thu 14:00. Read-only here.</p></div></div>}
      <Card className="cargo-stage">
        <div className="u-tabs" role="tablist">{['Top', 'Left side', 'Back', 'Right side'].map(t => <button key={t} type="button" role="tab" aria-selected={view === t} className={cx(view === t && 'on')} onClick={() => { setZone(''); viewStore.set({ cargoView: t }); }}>{t}</button>)}</div>
        <div className="cargo-wrap">
          <VehicleCargo v={v} view={view} />
          {zone && ZONE_DETAIL[zone] && (
            <div className="map-pop zone-pop" role="dialog" aria-label={`${zone} · ${v.title}`}>
              <div className="row between center"><b className="t-label">{zone} · {v.title}</b><IconButton icon={<IconX size={18} />} label="Close" onClick={() => setZone('')} /></div>
              <p className="t-cap t-secondary">{ZONE_DETAIL[zone].pct}</p>
              {ZONE_DETAIL[zone].orders.map(([st, n, q]) => <div key={st} className="kv"><span className="row gap-8"><span className="mono-s">{st}</span>{n}</span><span className="mono-s">{q}</span></div>)}
              <p className="t-cap t-secondary">Scanned at load-out · 06:52 · J. Otieno</p>
            </div>
          )}
        </div>
        <p className="t-cap t-secondary">{v.dims}</p>
        <CargoLegend />
      </Card>
      <div className="t-cols cargo-cols">
        <div className="col gap-16">
          <Card>
            <div className="row between center gap-8"><b className="t-label">Load · {v.title}</b><Freshness at={v.at} /></div>
            <Badge tone={v.status[1]}>{v.status[0]}</Badge>
            {over && <p className="t-small">Over by 1.2 t. Unload Kahawa Wholesale’s 96 cases; they moved to R-03 at 05:14.</p>}
            <div className="row between"><span className="t-small">Weight</span><b className="mono">{v.weight[0]}</b></div><Meter value={v.weight[1]} label="Weight" tone={v.status[1] === 'success' ? undefined : v.status[1]} />
            <div className="row between"><span className="t-small">Volume</span><b className="mono">{v.volume[0]}</b></div><Meter value={v.volume[1]} label="Volume" tone={v.status[1] === 'success' ? undefined : v.status[1]} />
            {over && <Button variant="primary" onClick={() => leadStore.set({ overOk: true })}>Ask crew to unload 96 cases</Button>}
            {s.veh === 'kdc' && s.overOk && <Badge tone="success">Crew unloaded 96 cases · 06:51</Badge>}
          </Card>
          {unplaced ? (
            <Card className="warn-card">
              <div className="row gap-8 center"><IconAlertTriangle size={18} /><b className="t-label">Unplaced · 3 units</b></div>
              <p className="t-small">Loaded at 06:31 but not scanned to a zone. Scan them before the truck leaves at 07:00.</p>
              <div className="row gap-8 wrap"><Chip>Githurai Corner Shop · 2 crates</Chip><Chip>Kahawa West Duka · 1 crate</Chip></div>
              <Button onClick={() => leadStore.set({ placedOk: true })}>Assign zone</Button>
            </Card>
          ) : <Card><div className="row gap-8 center"><IconCircleCheck size={18} /><b className="t-label">All units placed</b></div><p className="t-cap t-secondary">Every unit on {v.title} has a zone.</p></Card>}
        </div>
        <Card className="col gap-8">
          {s.veh === 'large' ? <>
            <div className="row between center gap-8"><div><b className="t-label">KDK-512 · Large order trip</b><p className="t-cap t-secondary">Day 3 of 5 · back Fri</p></div><Badge tone="info">On trip</Badge></div>
            <Chip>With Mombasa region until Thu 14:00</Chip>
            {([['Leg 1 · Machakos · Kilele Cash & Carry', 'Nairobi region · Mon 06:00 → 08:10', 'Delivered', 'success'], ['Leg 2 · Voi · Mwanga Mart', 'Handed to Mombasa region · Mon 08:30 → 14:20', 'Delivered', 'success'],
              ['Leg 3 · Mombasa · Pwani Wholesale', 'Mombasa region · Wed 06:00 → 10:30', 'In progress', 'pending'], ['Return · Nairobi warehouse', 'Mombasa to Nairobi region · Thu 14:00 → Fri 16:00', 'Planned', 'neutral']] as Array<[string, string, string, Tone]>).map(([t, sub, b, tone]) =>
              <div key={t} className="kv"><span><b className="t-label">{t}</b><small>{sub}</small></span><Badge tone={tone}>{b}</Badge></div>)}
            <p className="t-cap t-secondary">Can dispatch: the holding region’s lead or deputy, or the national lead or deputy.</p>
          </> : <>
            <b className="t-label">Zones in unload order</b>
            <p className="t-cap t-secondary">{v.note}</p>
            {zoneRows.length === 0 && over && <p className="t-small">Rear B holds Kahawa Wholesale’s 96 cases for R-03. Every other zone matches R-04’s plan.</p>}
            {zoneRows.map(r => {
              const zn = r[0].split(' · ')[0];
              const pickable = s.veh === 'kcd' && !!ZONE_DETAIL[zn] && !pre;
              return (
                <button key={r[0]} type="button" disabled={!pickable} aria-pressed={pickable ? zone === zn : undefined} className={cx('zone-line', zone === zn && 'on')} onClick={() => { haptic(); setZone(zone === zn ? '' : zn); }}>
                  <span className="mono-s zone-name">{r[0]}</span><span className="zone-chip">{zone === zn && <IconCheck size={14} />}{r[1]}</span><span className="mono-s t-secondary">{r[2]}</span>
                </button>
              );
            })}
          </>}
        </Card>
      </div>
    </Shell>
  );
}

function NotBuilt({ page, title }: { page: string; title: string }) {
  return <Shell page={page} title={title} subtitle="Nairobi region"><EmptyState icon={<IconBuildingStore size={24} />} title={`${title} is not in this prototype`} body="This section is not wired yet. The tablet journey covers Dispatch, Live map, Decisions, Routes, Reconciliation and Cargo views." action={<Button onClick={() => go('dispatch')}>Back to Dispatch</Button>} /></Shell>;
}

export function RegionApp() {
  const route = useRoute('dispatch');
  const screens: Record<string, ReactNode> = {
    dispatch: <Dispatch />, 'dispatch-map': <Dispatch map />, live: <Live />, decisions: <DecisionsPage />, routes: <RoutesPage />, recon: <Recon />, cargo: <CargoPage />,
    shops: <NotBuilt page="shops" title="Shops" />, help: <NotBuilt page="help" title="Help" />, settings: <NotBuilt page="settings" title="Settings" />,
  };
  return <>{screens[route] ?? <Dispatch />}</>;
}
