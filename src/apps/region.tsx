// RouTe regional dashboard on iPad Pro 13" (landscape): the region lead's board with a sidebar,
// Inspector for drawers and an iPad sheet for focused tasks. Shares the lead store with the iPhone app.
import { useState, type ReactNode } from 'react';
import {
  IconLayoutDashboard, IconMapPin, IconCircleCheck, IconRoute, IconBuildingStore, IconChartBar, IconHelp, IconSettings, IconSearch, IconMenu2,
  IconCalendar, IconFilter, IconSparkles, IconTruck, IconX, IconCheck, IconAlertTriangle, IconChevronDown, IconPlus, IconMinus, IconCurrentLocation, IconRoad, IconClock,
} from '@tabler/icons-react';
import { createStore, go, useRoute, haptic } from '../lib/store';
import { AiNote, Badge, Button, Card, Chip, EmptyState, IconButton, KV, Row, Segmented, cx, useCountdown } from '../lib/ui';
import { RouteMap, MapAttribution } from '../lib/RouteMap';
import { useClock } from '../shell/Frame';
import {
  leadStore, closeSheet, clockFor, daySummary, decisions, ROUTES, ChangesBody, ReassignBody, FixShopBody, DeliveryBody, RerouteBody, RecoveryBody, R01Body, R04Body,
  RECON_CARDS, BALANCED, type LeadState,
} from './leadParts';
import { EXTRA, VEHICLES, VEHICLE_LABELS, LoadMeter, VehicleCargo, LaneLists } from './leadExtra';

export const regionRoutes = ['dispatch', 'dispatch-map', 'live', 'decisions', 'routes', 'shops', 'recon', 'help', 'settings', 'cargo'];

const NAV = [
  ['Dispatch', IconLayoutDashboard, 'dispatch', ''], ['Live map', IconMapPin, 'live', ''], ['Decisions', IconCircleCheck, 'decisions', 'n'],
  ['Routes', IconRoute, 'routes', '14'], ['Shops', IconBuildingStore, 'shops', '220'],
] as const;
const MORE = [['Reconciliation', IconChartBar, 'recon'], ['Help', IconHelp, 'help'], ['Settings', IconSettings, 'settings']] as const;

const openCount = (s: LeadState) => decisions(s, true).open.length;

// Sidebar collapse (the menu button). In landscape it collapses the sidebar and the content reflows to full width.
// Map views open collapsed, as in the Figma map views; other pages keep it open unless the lead collapses it.
const MAP_PAGES = ['dispatch-map', 'live'];
export const sidebarStore = createStore('region.sidebar', { collapsed: {} as Record<string, boolean> });
const isCollapsed = (page: string, c: Record<string, boolean>) => c[page] ?? MAP_PAGES.includes(page);

function Shell({ page, title, subtitle, center, children }: { page: string; title: string; subtitle: string; center?: ReactNode; children: ReactNode }) {
  const s = leadStore.use();
  useClock(clockFor(s));
  const item = (label: string, Icon: typeof IconHelp, route: string, count: string) => {
    const on = page === route || (route === 'dispatch' && page === 'dispatch-map') || (route === 'live' && page === 'cargo');
    return (
      <button key={label} type="button" className={cx('side-item', on && 'on')} aria-current={on ? 'page' : undefined} onClick={() => { haptic(); go(route); }}>
        <Icon size={20} stroke={2} /><span>{label}</span>{count && <span className="mono-s side-count">{count === 'n' ? openCount(s) : count}</span>}
      </button>
    );
  };
  const { collapsed } = sidebarStore.use();
  const shut = isCollapsed(page, collapsed);
  const toggle = () => { haptic(); sidebarStore.set({ collapsed: { ...collapsed, [page]: !shut } }); };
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
      <Overlays s={s} />
    </div>
  );
}

function Inspector({ title, children }: { title: string; children: ReactNode }) {
  return (
    <aside className="glass-panel inspector" role="dialog" aria-label={title}>
      <header><button type="button" className="glass ios-round" aria-label="Close" onClick={closeSheet}><IconX size={20} /></button><h2>{title}</h2></header>
      <div className="inspector-body">{children}</div>
    </aside>
  );
}
function Overlays({ s }: { s: LeadState }) {
  const x = EXTRA[s.sheet === 'r04' || s.sheet === 'ipad' || s.sheet === 'noipad' ? 'resolve' : s.sheet];
  if (x) return <Inspector title={x.title}><x.Body onIpad /></Inspector>;
  switch (s.sheet) {
    case 'changes': return (
      <div className="ipad-scrim" onClick={closeSheet}>
        <section className="glass-panel ipad-sheet" role="dialog" aria-modal="true" aria-label="Changes from yesterday (4)" onClick={e => e.stopPropagation()}>
          <header><button type="button" className="glass ios-round" aria-label="Close" onClick={closeSheet}><IconX size={20} /></button><h2>Changes from yesterday (4)</h2>
            <Button variant="primary" onClick={() => leadStore.set({ planApproved: true, variant: '', sheet: '' })}>Approve with changes</Button></header>
          <div className="inspector-body"><ChangesBody /></div>
        </section>
      </div>
    );
    case 'reassign': return <Inspector title="Reassign R-03"><ReassignBody /></Inspector>;
    case 'fixshop': return <Inspector title="Fix Kahawa Wholesale"><FixShopBody /></Inspector>;
    case 'delivery': return <Inspector title="Plan delivery"><DeliveryBody /></Inspector>;
    case 'reroute': return <Inspector title="Reroute KCD-104"><RerouteBody /></Inspector>;
    case 'recovery': return <Inspector title="Recover route R-01"><RecoveryBody /></Inspector>;
    case 'r01': return <Inspector title="R-01 · Minor variance"><R01Body /></Inspector>;
    case 'truck': return (
      <Inspector title="KCD-104 · R-01">
        <div className="row gap-8 wrap">{s.phase === 'breakdown' ? <Badge tone="error">Breakdown 12:31</Badge> : s.reroute ? <Badge tone="success">On route</Badge> : <Badge tone="warning">Delayed · traffic</Badge>}</div>
        <b className="t-h4">Peter Mwangi · Route R-01</b>
        <p className="t-small">Next stop 9 · Zimmerman Mini Mart · {s.reroute ? 'ETA 10:41, inside the window' : 'ETA 10:52, window closes 10:45'}</p>
        <div className="group pad"><KV k="Shops" v="8 of 18" /><KV k="Sales" v="KES 124K" /><KV k="Load left" v="68%" /><KV k="Fuel" v="42 L" /><KV k="Idle" v="34 min" /><KV k="Adherence" v="94%" /></div>
        <Button size="lg" block>Call driver</Button>
        <Button size="lg" block onClick={() => { leadStore.set({ sheet: '', veh: 'kcd' }); go('cargo'); }}>Open load view</Button>
        {!s.reroute && s.phase === 'live' && <Button variant="primary" size="lg" block onClick={() => leadStore.set({ sheet: 'reroute' })}>Review reroute</Button>}
      </Inspector>
    );
    default: return null;
  }
}

const Tiles = ({ items }: { items: Array<[string, string]> }) =>
  <div className="kpi-row">{items.map(([k, v]) => <Card key={k} className="kpi"><span className="t-small t-secondary">{k}</span><b className="t-kpi-s">{v}</b></Card>)}</div>;

function MapCard({ mode, tall, legend }: { mode: Parameters<typeof RouteMap>[0]['mode']; tall?: boolean; legend: Array<[string, string]> }) {
  const s = leadStore.use();
  return (
    <div className={cx('t-map', tall && 'tall')}>
      <RouteMap mode={mode} selected={s.sheet === 'truck' ? 'KCD-104' : undefined} onSelect={mode === 'dispatch' || mode === 'approved' ? undefined : id => id === 'KCD-104' && leadStore.set({ sheet: 'truck' })} />
      <span className="map-live">{s.variant === 'mapre' ? <Badge tone="info">Reconnecting</Badge> : <Badge tone="success" live>Live</Badge>}</span>
      <div className="map-controls"><IconButton icon={<IconPlus size={20} />} label="Zoom in" /><IconButton icon={<IconMinus size={20} />} label="Zoom out" />
        <IconButton icon={<IconCurrentLocation size={20} />} label="Centre on the region" /><IconButton icon={<IconRoad size={20} />} label="Traffic" /></div>
      <div className="map-legend">{legend.map(([cls, l]) => <span key={l}><i className={cls} />{l}</span>)}</div>
      <span className="map-attr-wrap"><MapAttribution /></span>
    </div>
  );
}

// ---------- Dispatch ----------
function Dispatch({ map }: { map?: boolean }) {
  const s = leadStore.use();
  const v = s.variant, esc = v === 'escalated', auto = v === 'auto';
  const clock = useCountdown(esc ? 252 : v === 'stale' ? 600 : 18 * 60 + 42, !s.planApproved);
  const ok = s.planApproved;
  const switcher = <Segmented label="Dispatch view" options={['Board', 'Map']} value={map ? 'Map' : 'Board'} onChange={v => go(v === 'Map' ? 'dispatch-map' : 'dispatch')} />;
  const banner = ok ? (
    <div className="plan-banner ok pop"><IconCircleCheck size={20} /><div className="grow"><b>{auto ? 'Plan auto-approved at 05:20' : 'Plan approved by Jane Wanjiku at 05:12'}</b><p>{auto ? 'Every hard rule passed · sent to 14 drivers · 9 opened' : 'Sent to 14 drivers · 11 opened'}</p></div>
      <Button size="sm" onClick={() => leadStore.set({ sheet: 'delivery' })}>View plan</Button></div>
  ) : (
    <div className={cx('plan-banner', esc && 'late')}><IconSparkles size={20} /><div className="grow"><b>{esc ? 'Approval overdue' : v === 'aioff' ? 'Baseline plan ready for approval' : 'Plan ready for approval'}</b><p>{esc ? 'Escalated to Grace Otieno at 05:15 · 3 routes still need review' : v === 'aioff' ? 'AI routing did not answer by 05:00. Yesterday’s plan adjusted to today’s orders; every hard rule is still checked.' : '14 routes · 3 need review · auto-approves at 05:20'}</p></div>
      <div className="banner-clock" role="timer"><b className="mono-strong">{clock} left</b><span>until auto-approval</span></div>
      <Button size="sm" onClick={() => leadStore.set({ sheet: 'changes' })}>Review changes</Button>
      <Button size="sm" variant="primary" disabled={v === 'stale'} onClick={() => leadStore.set({ planApproved: true, variant: '' })}>Approve all</Button></div>
  );
  const legend: Array<[string, string]> = [[ok ? 'lg-active' : 'lg-planned', ok ? 'Approved route' : 'AI proposed route'], ['lg-slow', 'Flood risk zone']];
  if (map) {
    return (
      <Shell page="dispatch-map" title="Dispatch board" subtitle={`Nairobi region · ${ok ? 'plan approved 05:12' : 'plan ready for review'} · trucks depart 07:00`} center={switcher}>
        {banner}<MapCard mode={ok ? 'approved' : 'dispatch'} tall legend={legend} />
        {ok && <Button onClick={() => leadStore.set({ sheet: 'approved' })}>Approved routes · 14</Button>}
      </Shell>
    );
  }
  return (
    <Shell page="dispatch" title="Dispatch board" subtitle={`Nairobi region · ${ok ? 'plan approved 05:12' : 'plan ready for review'} · trucks depart 07:00`} center={switcher}>
      {v === 'stale' && <div className="plan-banner late"><IconClock size={20} /><div className="grow"><b>Data is 6 min old</b><p>Last update 05:04. Approve is paused until fresh data arrives. The 05:15 escalation and 05:20 auto-approval still run on the server.</p></div><Button size="sm" onClick={() => leadStore.set({ variant: '' })}>Refresh</Button></div>}
      {banner}
      <Tiles items={[['Routes proposed', '14'], ['Trucks assigned', '14 of 16'], ['Shops covered', s.shopFixed ? '213 of 220' : '212 of 220'], ['Average load', '88%'], ['Weather risk', '2 sectors']]} />
      <div className="t-cols">
        <div className="col gap-16">
          {v === 'aioff' ? <Card><EmptyState icon={<IconSparkles size={24} />} title="AI brief unavailable" body="The routing agent timed out. The baseline plan and the rules check still work." action={<Button onClick={() => leadStore.set({ variant: '' })}>Retry</Button>} /></Card> : <div className="ai-card">
            <div className="ai-card-title"><IconSparkles size={18} /><span>AI brief · {ok ? 'Approved by Jane Wanjiku at 05:12' : 'Plan ready for review'}</span></div>
            <p className="t-small">{ok ? '212 of 220 shops are covered.' : '14 routes cover 212 of 220 shops.'} 8 shops are held back: 5 for capacity, 3 for delivery windows.</p>
            <div className="row gap-8 wrap"><Badge tone="success">Rules check passed</Badge><Badge tone="info">AI confidence 92%</Badge><Badge tone="success">Windows met 212 of 212</Badge></div>
            <div className="row gap-8 wrap"><Chip>Thika Rd flooding</Chip><Chip>KCD-311 in service</Chip><Chip>Mombasa Rd peak 07:10</Chip></div>
            <AiNote>AI can make mistakes. Check routes, loads and delivery windows before {ok ? 'trucks leave at 07:00' : 'you approve'}.</AiNote>
          </div>}
          <h2 className="t-h4">{ok ? 'Routes (14)' : 'Proposed routes (14)'}</h2>
          {ROUTES.map(r => {
            const needsDriver = r.id === 'R-03' && !s.driverAssigned;
            return (
              <div key={r.id} className={cx('route-card', !ok && 'proposed')}>
                <span className="icon-chip soft"><IconTruck size={20} /></span>
                <div className="grow"><b className="mono-strong">{r.truck} · {r.id}</b>
                  <p className="t-small">{r.id === 'R-03' && s.driverAssigned ? 'John Kamau' : r.driver} · {r.shops} shops</p>
                  <p className="t-cap t-secondary row gap-4 center"><IconClock size={14} />{r.windows}</p></div>
                <div className="route-load"><b className="mono-strong">{r.load}%</b><span className="t-cap t-secondary">{ok ? 'load' : 'AI · load'}</span></div>
                {needsDriver ? <Button size="sm" onClick={() => leadStore.set({ sheet: 'reassign' })}>Reassign</Button> : <Badge tone={ok ? 'success' : 'draft'}>{ok ? 'Approved' : 'Proposed'}</Badge>}
              </div>
            );
          })}
        </div>
        <div className="col gap-16">
          <MapCard mode={ok ? 'approved' : 'dispatch'} legend={legend} />
          <h2 className="t-h4">Unassigned shops ({s.shopFixed ? 7 : 8})</h2>
          {v === 'secterr' ? <EmptyState icon={<IconBuildingStore size={24} />} title="Couldn’t load held-back shops" body="The rest of the plan is fine. Try again; Approve all stays available." action={<Button onClick={() => leadStore.set({ variant: '' })}>Retry</Button>} /> : <table className="table">
            <thead><tr><th>Shop</th><th>Window</th><th>Reason</th><th><span className="sr-only">Action</span></th></tr></thead>
            <tbody>
              <tr><td>Mama Njeri Duka</td><td className="mono">06:00–08:00</td><td>Over capacity</td><td><Button size="sm">Fix</Button></td></tr>
              <tr><td>Kasarani Fresh Mart</td><td className="mono">11:00–16:00</td><td>No truck fits</td><td><Button size="sm">Fix</Button></td></tr>
              {!s.shopFixed && <tr><td>Kahawa Wholesale</td><td className="mono">06:00–08:00</td><td>Window missed</td><td><Button size="sm" onClick={() => leadStore.set({ sheet: 'fixshop' })}>Fix</Button></td></tr>}
            </tbody>
          </table>}
        </div>
      </div>
    </Shell>
  );
}

// ---------- Live operations ----------
function Live() {
  const s = leadStore.use();
  if (s.phase === 'dispatch' || s.phase === 'loadout') {
    return <Shell page="live" title="Live operations" subtitle="Nairobi region · trucks depart 07:00"><EmptyState icon={<IconMapPin size={24} />} title="No trucks on the road yet" body="The live board starts when the first truck leaves Ruaraka at 07:00." action={<Button onClick={() => go('dispatch')}>Open the dispatch board</Button>} /></Shell>;
  }
  if (s.phase === 'recon') {
    return <Shell page="live" title="Live operations" subtitle="Nairobi region · cutoff was 18:00"><EmptyState icon={<IconMapPin size={24} />} title="The day is closed" body="The last sale closed at 18:00. Trucks are back at Ruaraka for the count." action={<Button onClick={() => go('recon')}>Open reconciliation</Button>} /></Shell>;
  }
  const d = daySummary(s), bd = s.phase === 'breakdown', v = s.variant, fresh = s.phase === 'fresh', after = s.phase !== 'live', split = after && s.split;
  const { open, done } = decisions(s, true);
  const mode = s.phase === 'live' ? (s.reroute ? 'rerouted' : 'live') : bd && !s.split ? 'breakdown' : 'recovered';
  const head = v === 'nosignal' ? 'KBZ-330 no signal for 15 min' : v === 'syncing' ? 'KDA-219 back online, sending 6 events' : fresh ? 'KDA-219 no signal since 15:13' : open[0]?.key === 'b' ? 'KCD-104 broke down on Kamiti Rd' : s.phase === 'rain' && !s.rainOk ? 'heavy rain over Kasarani' : d.onTime + ' routes on time';
  const rows: Array<[string, string, string, string, 'info' | 'warning' | 'error' | 'neutral']> = fresh
    ? [v === 'nosignal' ? ['KBZ-330 · R-05', 'Mercy Achieng', '11/15', 'No signal · 16:02', 'neutral'] : ['KDA-219 · R-03', 'John Kamau', v === 'syncing' ? '13/14' : '11/14', v === 'syncing' ? 'Syncing 4 of 6' : 'No signal · 15:13', v === 'syncing' ? 'info' : 'neutral'],
      ['KDC-407 · R-04', 'Grace Wanjiru · +3 shops', v === 'nosignal' ? '17/18' : '15/18', 'On route', 'info'], ['KCD-104 · R-01', 'Peter Mwangi', '13/18', 'Back at base', 'neutral']]
    : [['KCD-104 · R-01', 'Peter Mwangi', after ? '13/18' : '8/18', after ? 'Breakdown 12:31' : s.reroute ? 'On route' : 'Delayed · traffic', after ? 'error' : s.reroute ? 'info' : 'warning'],
      ['KCB-552 · R-02', split ? 'Aisha Otieno · +2 shops' : 'Aisha Otieno', after ? (split ? '11/18' : '11/16') : '7/16', 'On route', 'info'], ['KDC-407 · R-04', split ? 'Grace Wanjiru · +3 shops' : 'Grace Wanjiru', after ? (split ? '11/18' : '11/15') : '8/15', 'On route', 'info']];
  return (
    <Shell page="live" title="Live operations" subtitle={`Nairobi region · ${head} · updated ${d.updated}`}>
      {v === 'reconnecting' && <div className="plan-banner late"><IconClock size={20} /><div className="grow"><b>Reconnecting</b><p>Showing data from 15:30. New changes appear when the connection is back.</p></div></div>}
      {v === 'stale2' && <div className="plan-banner late"><IconClock size={20} /><div className="grow"><b>Data is 7 min old</b><p>You are online, but nothing new has arrived since 15:30. Approvals are paused until it does.</p></div><Button size="sm" onClick={() => leadStore.set({ variant: '' })}>Refresh</Button></div>}
      <Tiles items={[['Routes on time', d.onTime], ['Shops visited', d.shopsLong], ['Sales today · target KES 2.10M', d.sales], ['Open exceptions', String(d.open)]]} />
      <div className="t-cols live">
        <MapCard mode={mode} tall legend={fresh ? [['lg-active', 'Active route'], ['lg-planned', 'Probable path, no signal']] : [['lg-active', 'Active route'], ['lg-slow', 'Slow traffic'], ['lg-jam', 'Traffic jam']]} />
        <Card className="col gap-16">
          <div className="row between center"><h2 className="t-h4">{open.length ? 'Needs attention' : 'Activity'}</h2><span className="t-cap t-secondary">{open.length ? `${open.length} open` : '0 need you'}</span></div>
          <div className="attn">
            {open.map((o, i) => <AttnRow key={o.key} tone={o.tone} title={o.title} sub={o.sub} cta={o.key === 'b' ? 'Review recovery' : o.key === 'r' ? 'Reroute' : o.key === 't' ? 'Notify warehouse' : o.sheet ? 'Review plans' : o.primary} link={o.key === 't'}
              run={o.sheet ? () => leadStore.set({ sheet: o.sheet! }) : o.run} isNew={i === 0} />)}
            {v === 'syncing' && <AttnRow done title="KDA-219 back online" sub="Sending 4 of 6 events · 2 visits, KES 18,400 · 15:24" />}
            {done.map(([t, sub]) => <AttnRow key={t} done title={t} sub={sub} />)}
          </div>
          <div className="row between center"><h2 className="t-h4">Routes</h2><span className="t-cap t-secondary">14 live · 3 shown</span></div>
          {rows.map(r => (
            <button key={r[0]} type="button" className="route-card btnlike" onClick={() => r[0].startsWith('KCD') && leadStore.set({ sheet: 'truck' })}>
              <span className="icon-chip soft"><IconTruck size={20} /></span>
              <div className="grow"><b className="mono-strong">{r[0]}</b><p className="t-small">{r[1]}</p></div>
              <div className="route-load"><b className="mono-strong">{r[2]}</b><span className="t-cap t-secondary">shops</span></div>
              <Badge tone={r[4]}>{r[3]}</Badge>
            </button>
          ))}
          <div className="row gap-16"><Button variant="link" onClick={() => go('routes')}>View all 14 routes</Button>{fresh && <Button variant="link" onClick={() => leadStore.set({ sheet: 'signal' })}>Fleet signal</Button>}</div>
        </Card>
      </div>
    </Shell>
  );
}
function AttnRow({ tone, title, sub, cta, run, isNew, link, done }: { tone?: 'warning' | 'error'; title: string; sub: string; cta?: string; run?: () => void; isNew?: boolean; link?: boolean; done?: boolean }) {
  return (
    <div className="attn-row">
      <span className={cx('icon-chip', done ? 'soft' : 'tone-' + tone)}>{done ? <IconCheck size={18} /> : <IconAlertTriangle size={18} />}</span>
      <div className="grow"><b className="t-label">{title}</b><p className="t-cap t-secondary">{sub}</p>{cta && <Button size="sm" variant={link ? 'link' : 'secondary'} onClick={run}>{cta}</Button>}</div>
      {isNew && <span className="t-cap t-secondary">New</span>}
    </div>
  );
}

// ---------- Decisions, Routes ----------
function DecisionsPage() {
  const s = leadStore.use();
  const { open, done, clear } = decisions(s, true);
  const extra = s.phase === 'dispatch' && !s.planApproved;
  return (
    <Shell page="decisions" title="Decisions" subtitle={`Nairobi region · ${open.length} open`}>
      {open.length === 0 && <EmptyState icon={<IconCheck size={24} />} title={clear ? clear[0] : 'Nothing needs you'} body={clear ? clear[1] : 'New decisions appear here, on your iPhone and on your watch.'} />}
      <div className="decision-grid">{open.map(o => (
        <Card key={o.key}>
          <Badge tone={o.tone}>{o.flag}</Badge><h3 className="t-h3">{o.title}</h3><p className="t-small t-secondary">{o.sub}</p>
          {o.best && <p className="ai-strip">{o.best}</p>}
          <div className="row gap-8">{o.sheet && <Button onClick={() => leadStore.set({ sheet: o.sheet! })}>{o.optLabel ?? (o.primary ? 'Options' : 'Open')}</Button>}{o.primary && <Button variant="primary" onClick={o.run}>{o.primary}</Button>}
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
  const status = (id: string): [string, 'success' | 'draft' | 'warning' | 'error' | 'info'] => {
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
          return <tr key={r.id}><td className="mono">{r.id}</td><td className="mono">{r.truck}</td><td>{r.id === 'R-03' && s.driverAssigned ? 'John Kamau' : r.driver}</td>
            <td className="mono num">{r.shops}</td><td>{r.windows}</td><td className="mono num">{r.load}%</td><td><Badge tone={tone}>{label}</Badge></td></tr>;
        })}</tbody>
      </table>
    </Shell>
  );
}

// ---------- Reconciliation ----------
function Recon() {
  const s = leadStore.use();
  if (s.phase !== 'recon') {
    return <Shell page="recon" title="Reconciliation" subtitle="Nairobi region · opens at the 18:00 cutoff"><EmptyState icon={<IconChartBar size={24} />} title="Nothing to reconcile yet" body="The three-way check starts after the 18:00 cutoff, when trucks are back at Ruaraka." /></Shell>;
  }
  const counting = s.variant === 'counting';
  const cards = RECON_CARDS.map((c, i) => (i === 1 && s.r01Accepted ? { ...c, tone: 'success' as const, status: 'Accepted 18:40' } : i === 0 && s.r04Resolved ? { ...c, tone: 'success' as const, status: 'Resolved 18:38' } : i === 0 && counting ? { ...c, tone: 'pending' as const, status: 'Awaiting warehouse count', rows: [['Loaded', '277 cases'], ['Sold + returned', '— waiting for count'], ['Cash due', 'KES 278,500'], ['Cash in', 'KES 276,700']] } : c));
  return (
    <Shell page="recon" title="Reconciliation" subtitle={counting ? 'Nairobi region · cutoff 18:00 · 9 of 14 trucks counted · updated 18:10' : s.signed ? 'Nairobi region · 13 of 14 routes signed off · 18:47' : 'Nairobi region · 13 of 14 counted · 2 routes need you · updated 18:32'}>
      <Tiles items={[[s.signed ? 'Routes signed off' : 'Routes balanced', s.signed ? '13 of 14' : counting ? '8 of 14' : '11 of 14'], ['Sales today', 'KES 2.31M'], ['Cash short', s.signed ? 'KES 400' : 'KES 2,200'], ['Stock missing', counting ? '1 case' : '13 cases'], ['Shops not served', '3 of 212']]} />
      <div className="row gap-8 center"><h2 className="t-h4">{counting ? 'Still counting (3)' : 'Needs your sign-off (3)'}</h2><span className="t-cap t-secondary">{counting ? '9 of 14 trucks counted · cutoff was 18:00' : 'Biggest gap first'}</span><span className="grow" /><Button size="sm" onClick={() => leadStore.set({ sheet: 'notserved' })}>Shops not served · 3</Button></div>
      <div className="recon-grid">
        {cards.map((c, i) => (
          <Card key={c.id} onClick={counting ? undefined : i === 0 && !s.r04Resolved ? () => leadStore.set({ sheet: 'resolve' }) : i === 1 && !s.r01Accepted ? () => leadStore.set({ sheet: 'r01' }) : undefined}>
            <div className="row between center gap-8"><b className="mono-strong">{c.id}</b><Badge tone={c.tone}>{c.status}</Badge></div>
            <p className="t-small">Three-way check</p>
            <div className="kv-list">{c.rows.map(r => <KV key={r[0]} k={r[0]} v={r[1]} tone={r[2] as 'error' | undefined} />)}</div>
          </Card>
        ))}
      </div>
      <div className="row between center"><div className="row gap-8 center"><h2 className="t-h4">{counting ? 'Balanced (8)' : 'Balanced (11)'}</h2><span className="t-cap t-secondary">No gaps in stock or cash</span></div>
        {s.signed ? <Badge tone="success">Signed off 18:47</Badge> : <Button onClick={() => leadStore.set({ signed: true, r01Accepted: true, r04Resolved: true, variant: '' })}>{counting ? 'Sign off 8 balanced' : 'Sign off 11 balanced'}</Button>}</div>
      {BALANCED.map(([t, sub]) => <div key={t} className="route-card"><div className="grow"><b className="t-label">{t}</b><p className="t-cap t-secondary">{sub}</p></div><Badge tone="success">Balanced</Badge></div>)}
      <Button variant="link">{counting ? 'View all 8 balanced routes' : 'View all 11 balanced routes'}</Button>
    </Shell>
  );
}

function CargoPage() {
  const s = leadStore.use();
  const [view, setView] = useState('Top');
  const pre = s.phase === 'dispatch' || s.phase === 'loadout';
  const v = s.veh === 'kcd' && pre ? VEHICLES.kcd0540 : VEHICLES[s.veh] ?? VEHICLES.kcd;
  const seen = view === 'Top' ? 'Seen from above' : view === 'Back' ? 'Seen from the rear doors' : `Seen from the ${view === 'Left side' ? 'left · lane A' : 'right · lane B'}`;
  return (
    <Shell page="cargo" title={`Cargo view · ${v.title}`} subtitle={`${seen} · updated ${v.at}`}
      center={<Segmented label="Vehicle" options={VEHICLE_LABELS.map(l => l[1])} value={VEHICLE_LABELS.find(l => l[0] === s.veh)?.[1] ?? 'Box truck'} onChange={l => leadStore.set({ veh: VEHICLE_LABELS.find(x => x[1] === l)![0] })} />}>
      <p className="t-small t-secondary">{v.who}</p>
      <Segmented label="Cargo view" options={['Top', 'Left side', 'Back', 'Right side']} value={view} onChange={setView} />
      <VehicleCargo v={v} view={view} />
      <p className="t-cap t-secondary">{v.dims}</p>
      <div className="t-cols"><div className="col gap-16"><LoadMeter v={v} />
        <Card><div className="row gap-8 center"><IconCircleCheck size={18} /><b className="t-label">All units placed</b></div><p className="t-cap t-secondary">Every unit on {v.title} has a zone.</p></Card></div>
        <Card><LaneLists v={v} onZone={s.veh === 'kcd' && !pre ? () => leadStore.set({ sheet: 'zone' }) : undefined} /></Card></div>
    </Shell>
  );
}

function NotBuilt({ page, title }: { page: string; title: string }) {
  return <Shell page={page} title={title} subtitle="Nairobi region"><EmptyState icon={<IconBuildingStore size={24} />} title={`${title} is not in this prototype`} body="This section is not wired yet. The tablet journey covers Dispatch, Live map, Decisions, Routes and Reconciliation." action={<Button onClick={() => go('dispatch')}>Back to Dispatch</Button>} /></Shell>;
}

export function RegionApp() {
  const route = useRoute('dispatch');
  const screens: Record<string, ReactNode> = {
    dispatch: <Dispatch />, 'dispatch-map': <Dispatch map />, live: <Live />, decisions: <DecisionsPage />, routes: <RoutesPage />, recon: <Recon />, cargo: <CargoPage />,
    shops: <NotBuilt page="shops" title="Shops" />, help: <NotBuilt page="help" title="Help" />, settings: <NotBuilt page="settings" title="Settings" />,
  };
  return <>{screens[route] ?? <Dispatch />}</>;
}
