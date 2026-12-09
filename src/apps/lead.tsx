// RouTe Lead app (iPhone 18 Pro): every decision of the dashboard, not every tool.
// Tabs Today · Map · Decisions · Routes. Today changes with the time of day. Wording from the 07 file.
import { type ReactNode } from 'react';
import {
  IconHome, IconMap, IconListDetails, IconRoute, IconSearch, IconUser, IconX, IconCheck, IconChevronLeft, IconClock, IconUserX, IconRefresh,
  IconBuildingStore, IconArrowsSplit2, IconAlertTriangle, IconDeviceIpad, IconPlus, IconMinus, IconCurrentLocation, IconRoad, IconSend, IconWifiOff, IconSparkles,
} from '@tabler/icons-react';
import { go, back, useRoute, haptic } from '../lib/store';
import { AiCard, AiNote, Badge, Button, Card, Chip, EmptyState, Freshness, IconButton, KV, Meter, Row, cx, useCountdown, useScrolled } from '../lib/ui';
import { RouteMap, MapAttribution } from '../lib/RouteMap';
import { useClock } from '../shell/Frame';
import {
  leadStore, closeSheet, clockFor, daySummary, decisions, ChangesBody, ReassignBody, FixShopBody, DeliveryBody, RerouteBody, RecoveryBody, R01Body, R04Body,
  RECON_CARDS, BALANCED, type LeadState, type Decision,
} from './leadParts';
import { EXTRA, SystemSurface, VEHICLES, LoadMeter, VehicleCargo, LaneLists } from './leadExtra';

export const leadRoutes = ['today', 'map', 'decisions', 'routes', 'truck', 'load', 'sys-lock', 'sys-live', 'sys-home', 'sys-island', 'sys-lockw'];

const TABS = [['Today', IconHome, 'today'], ['Map', IconMap, 'map'], ['Decisions', IconListDetails, 'decisions'], ['Routes', IconRoute, 'routes']] as const;
const set = (p: Partial<LeadState>) => leadStore.set(p);

function TabBar({ tab }: { tab: string }) {
  return (
    <div className="ios-tabbar">
      <div className="ios-scroll-edge" aria-hidden />
      <nav className="glass ios-tabs" aria-label="Main">
        {TABS.map(([label, Icon, route]) => (
          <button key={label} type="button" className={cx('ios-tab', label === tab && 'on')} aria-current={label === tab ? 'page' : undefined} onClick={() => { haptic(); go(route); }}>
            <Icon size={24} stroke={2} /><span>{label}</span>
          </button>
        ))}
      </nav>
      <button type="button" className="glass ios-search" aria-label="Search"><IconSearch size={24} /></button>
    </div>
  );
}

function Screen({ title, subtitle, tab, large = true, onBack, children, flush, overlay }: {
  title: string; subtitle?: string; tab: string; large?: boolean; onBack?: () => void; children: ReactNode; flush?: boolean; overlay?: ReactNode;
}) {
  const s = leadStore.use();
  useClock(clockFor(s));
  const { ref, scrolled } = useScrolled<HTMLDivElement>();
  return (
    <div className="i-screen">
      <header className={cx('ios-nav', (scrolled || !large) && 'inline', scrolled && 'scrolled')}>
        {onBack ? <button type="button" className="glass ios-round" aria-label="Back" onClick={onBack}><IconChevronLeft size={24} /></button> : <span className="ios-round-spacer" />}
        <span className="ios-nav-title">{title}</span>
        <button type="button" className="glass ios-round" aria-label="Account"><IconUser size={22} /></button>
      </header>
      <div className={cx('i-content', flush && 'flush')} ref={ref}>
        {large && <div className="ios-large"><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>}
        {children}
      </div>
      <TabBar tab={tab} />
      {overlay}
      <Sheets s={s} />
    </div>
  );
}

// Sheets hug their content (custom detent), dim the screen, Close left and Confirm right.
function Sheet({ title, onConfirm, children }: { title: string; onConfirm?: () => void; children: ReactNode }) {
  return (
    <div className="ios-sheet-layer dim" onClick={closeSheet}>
      <section className="ios-sheet" role="dialog" aria-modal="true" aria-label={title} onClick={e => e.stopPropagation()}>
        <span className="ios-grabber" aria-hidden />
        <header className="ios-sheet-bar">
          <button type="button" className="glass ios-round" aria-label="Close" onClick={closeSheet}><IconX size={22} /></button>
          <h2>{title}</h2>
          {onConfirm ? <button type="button" className="ios-round prominent" aria-label="Approve" onClick={() => { haptic(20); onConfirm(); }}><IconCheck size={22} stroke={2.6} /></button> : <span className="ios-round-spacer" />}
        </header>
        <div className="ios-sheet-body">{children}</div>
      </section>
    </div>
  );
}

function Sheets({ s }: { s: LeadState }) {
  const x = EXTRA[s.sheet];
  if (x) return <Sheet title={x.title}><x.Body /></Sheet>;
  switch (s.sheet) {
    case 'changes': return <Sheet title="Changes from yesterday (4)" onConfirm={() => set({ planApproved: true, variant: '', sheet: '' })}><ChangesBody /></Sheet>;
    case 'reassign': return <Sheet title="Reassign R-03"><ReassignBody /></Sheet>;
    case 'fixshop': return <Sheet title="Fix Kahawa Wholesale"><FixShopBody /></Sheet>;
    case 'delivery': return <Sheet title="Plan delivery"><DeliveryBody /></Sheet>;
    case 'reroute': return <Sheet title="Reroute KCD-104"><RerouteBody /></Sheet>;
    case 'recovery': return <Sheet title="Recover route R-01"><RecoveryBody /></Sheet>;
    case 'r01': return <Sheet title="R-01 · Minor variance"><R01Body /></Sheet>;
    case 'r04': return <Sheet title="R-04 · Discrepancy"><R04Body /></Sheet>;
    case 'ipad': return (
      <Sheet title="Continue on iPad">
        <Badge tone="info">Open on iPad · 18:33</Badge>
        <h3 className="t-h2">R-04 is open on your iPad</h3>
        <p className="t-body">Jane’s iPad Pro now shows Resolve discrepancy for R-04 · KDC-407. Unlock it to carry on; this phone stays in sync.</p>
        <div className="group"><Row tall lead={<span className="icon-chip soft"><IconDeviceIpad size={20} /></span>} title="Jane’s iPad Pro" sub="Nearby · signed in to RouTe" trail={<Chip>Open</Chip>} /></div>
        <Button variant="primary" size="lg" block onClick={closeSheet}>Done</Button>
        <Button variant="link" block onClick={closeSheet}>Open on the web instead</Button>
      </Sheet>
    );
    default: return null;
  }
}

const Stats = ({ items }: { items: Array<[string, string]> }) =>
  <Card className="stat-4">{items.map(([v, k]) => <div key={k}><b>{v}</b><span>{k}</span></div>)}</Card>;
const Eyebrow = ({ children }: { children: ReactNode }) => <h2 className="eyebrow">{children}</h2>;
const PLAN_STATS: Array<[string, string]> = [['14', 'Routes'], ['14/16', 'Trucks'], ['212/220', 'Shops'], ['88%', 'Avg load']];
const ICON: Record<string, ReactNode> = { d: <IconUserX size={22} />, s: <IconBuildingStore size={22} />, c: <IconArrowsSplit2 size={22} />, t: <IconBuildingStore size={22} /> };
const NeedRow = ({ d }: { d: Decision }) =>
  <Row tall chevron lead={ICON[d.key] ?? <IconAlertTriangle size={22} />} title={d.title} sub={d.sub} onClick={() => (d.primary || !d.sheet ? go('decisions') : set({ sheet: d.sheet }))} />;
const DoneRows = ({ rows }: { rows: Array<[string, string]> }) =>
  rows.length ? <><Eyebrow>Resolved today</Eyebrow><div className="group">{rows.map(([t, sub]) => <Row key={t} tall lead={<IconCheck size={22} />} title={t} sub={sub} />)}</div></> : null;
const StateBanner = ({ badge, title, body, action }: { badge: string; title: string; body: string; action?: ReactNode }) =>
  <Card className="state-banner"><Badge tone="warning" icon={<IconWifiOff size={14} />}>{badge}</Badge><b className="t-h3">{title}</b><p className="t-small">{body}</p>{action}</Card>;

// ---------- Today, by time of day ----------
function TodayDispatch({ s }: { s: LeadState }) {
  const v = s.variant, esc = v === 'escalated', auto = v === 'auto', stale = v === 'stale';
  const clock = useCountdown(esc ? 4 * 60 + 12 : stale ? 600 : 18 * 60 + 42, !s.planApproved);
  const need = decisions(s).open;
  const brief = v === 'aioff' ? (
    <Card><EmptyState icon={<IconSparkles size={24} />} title="AI brief unavailable" body="The routing agent timed out. The baseline plan and the rules check still work." action={<Button icon={<IconRefresh size={18} />} onClick={() => set({ variant: '' })}>Retry</Button>} /></Card>
  ) : stale ? null : (
    <AiCard title="AI brief">
      <div className="row gap-8 wrap"><Badge tone="success">Rules check passed</Badge><Badge tone="info">AI confidence 92%</Badge></div>
      <p className="t-body">14 routes cover 212 of 220 shops. 8 shops are held back: 5 for capacity, 3 for delivery windows.</p>
      <p className="t-small t-secondary">Windows met 212 of 212 · Thika Rd flooding · KCD-311 in service · Mombasa Rd peak 07:10</p>
      <AiNote>AI can make mistakes. Check routes, loads and delivery windows before {s.planApproved ? 'trucks leave at 07:00' : 'you approve'}.</AiNote>
    </AiCard>
  );
  if (s.planApproved) {
    return <>
      <Card className="pop">
        <Badge tone="success">{auto ? 'Auto-approved' : 'Approved'}</Badge>
        <h2 className="t-h2">{auto ? 'Plan auto-approved at 05:20' : 'Plan approved at 05:12'}</h2>
        <p className="t-body">{auto ? 'Every hard rule passed · sent to 14 drivers · 9 opened' : 'By Jane Wanjiku · sent to 14 drivers · 11 opened'}</p>
        <Button size="lg" block icon={<IconSend size={20} />} onClick={() => set({ sheet: 'delivery' })}>Track delivery</Button>
      </Card>
      <Stats items={PLAN_STATS} />
      <Eyebrow>Still open</Eyebrow>
      <div className="group">
        <Row tall chevron lead={<IconBuildingStore size={22} />} title={s.shopFixed ? '7 shops held back' : '8 shops held back'} sub="5 for capacity · 3 for delivery windows" onClick={() => set({ sheet: 'fixshop' })} />
        <Row tall chevron lead={<IconSend size={22} />} title="Plan delivery" sub={auto ? '14 sent · 9 opened · 5 not yet' : '14 sent · 11 opened · 3 not yet'} onClick={() => set({ sheet: 'delivery' })} />
      </div>
      {brief}
    </>;
  }
  return <>
    {stale && <StateBanner badge="Stale · 6 min" title="Data is 6 min old" body="Last update 05:04. Approve is paused until fresh data arrives. The 05:15 escalation and 05:20 auto-approval still run on the server."
      action={<Button size="lg" block icon={<IconRefresh size={18} />} onClick={() => set({ variant: '' })}>Refresh</Button>} />}
    <Card>
      <Badge tone={esc ? 'error' : 'warning'}>{esc ? 'Overdue' : 'Needs approval'}</Badge>
      <h2 className="t-h2">{esc ? 'Approval overdue' : v === 'aioff' ? 'Baseline plan ready for approval' : 'Plan ready for approval'}</h2>
      <p className="t-body">{esc ? 'Escalated to Grace Otieno at 05:15 · 3 routes still need review' : v === 'aioff' ? 'AI routing did not answer by 05:00. This is yesterday’s plan adjusted to today’s orders; every hard rule is still checked.' : '14 routes · 3 need review · trucks depart 07:00'}</p>
      <span className="request-clock" role="timer" aria-label={`${clock} until auto-approval at 05:20`}><IconClock size={16} /><b className="mono-strong">{clock}</b><span>until auto-approval at 05:20</span></span>
      <div className="row gap-8">
        <Button size="lg" block onClick={() => set({ sheet: 'changes' })}>Review changes</Button>
        <Button variant="primary" size="lg" block disabled={stale} onClick={() => set({ planApproved: true, variant: '' })}>Approve all</Button>
      </div>
    </Card>
    <Stats items={PLAN_STATS} />
    <Eyebrow>Needs you</Eyebrow>
    {v === 'secterr' ? (
      <Card><EmptyState icon={<IconBuildingStore size={24} />} title="Couldn’t load held-back shops" body="The rest of the plan is fine. Try again; Approve all stays available." action={<Button icon={<IconRefresh size={18} />} onClick={() => set({ variant: '' })}>Retry</Button>} /></Card>
    ) : (
      <div className="group">
        {s.driverAssigned && <Row tall lead={<IconCheck size={22} />} title="R-03 has a driver" sub="John Kamau assigned by you" />}
        {need.map(d => <NeedRow key={d.key} d={d} />)}
      </div>
    )}
    {brief}
  </>;
}

function TodayLive({ s }: { s: LeadState }) {
  const d = daySummary(s), bd = s.phase === 'breakdown', split = s.split && s.phase !== 'live', v = s.variant;
  const { open, done } = decisions(s);
  return <>
    {v === 'reconnecting' && <StateBanner badge="Reconnecting" title="Reconnecting" body="Showing data from 15:30. New changes appear when the connection is back." />}
    {v === 'stale2' && <StateBanner badge="Stale · 7 min" title="Data is 7 min old" body="You are online, but nothing new has arrived since 15:30. Approvals are paused until it does."
      action={<Button size="lg" block icon={<IconRefresh size={18} />} onClick={() => set({ variant: '' })}>Refresh</Button>} />}
    <Card>
      <div className="row between center">{v === 'reconnecting' ? <Badge tone="info">Cached · data from 15:30</Badge> : v === 'stale2' ? <Badge tone="warning">Stale · last update 15:30</Badge> : <Badge tone="success" live>Live · updated {d.updated}</Badge>}</div>
      <h2 className="t-h2">{d.onTime} routes on time</h2>
      <div className="row between"><span className="t-small t-secondary">Sales against target</span><b className="mono-strong">{d.pct}%</b></div>
      <Meter value={d.pct} label="Sales against target" />
      <p className="t-small">{d.sales} of KES 2.10M target</p>
      <div className="stat-3 flat"><div><b>{d.shops}</b><span>Shops</span></div><div><b>{d.late}</b><span>Late</span></div><div><b>{d.open}</b><span>Open</span></div></div>
    </Card>
    {open.length > 0 && <><Eyebrow>Needs you · {open.length}</Eyebrow><div className="group">{open.map(o => <NeedRow key={o.key} d={o} />)}</div></>}
    <DoneRows rows={done} />
    <Eyebrow>Routes · 14 live</Eyebrow>
    <div className="group">
      <Row tall chevron title={<span className="mono-strong">R-01 · KCD-104</span>} sub={s.phase === 'fresh' ? 'Peter Mwangi · Back at base' : s.phase !== 'live' ? 'Peter Mwangi · Breakdown 12:31' : s.reroute ? 'Peter Mwangi · On route' : 'Peter Mwangi · Delayed · traffic'} trail={<span className="mono">{s.phase === 'live' ? '8/18' : '13/18'}</span>} onClick={() => go('truck')} />
      <Row tall title={<span className="mono-strong">R-02 · KCB-552</span>} sub={split ? 'Aisha Otieno · +2 shops' : 'Aisha Otieno · On route'} trail={<span className="mono">{s.phase === 'fresh' ? '14/18' : bd || s.phase === 'rain' ? (split ? '11/18' : '11/16') : '7/16'}</span>} />
      <Row tall title={<span className="mono-strong">R-04 · KDC-407</span>} sub={split ? 'Grace Wanjiru · +3 shops' : 'Grace Wanjiru · On route'} trail={<span className="mono">{s.phase === 'fresh' ? '15/18' : bd || s.phase === 'rain' ? (split ? '11/18' : '11/15') : '8/15'}</span>} />
    </div>
  </>;
}

function ReconCard({ c, actions }: { c: typeof RECON_CARDS[number]; actions?: ReactNode }) {
  return (
    <Card>
      <div className="row between center gap-8"><b className="mono-strong">{c.id}</b><Badge tone={c.tone}>{c.status}</Badge></div>
      <p className="t-small t-secondary">{c.who}</p>
      <div className="kv-list">{c.rows.map(r => <KV key={r[0]} k={r[0]} v={r[1]} tone={r[2] as 'error' | 'warning' | undefined} />)}</div>
      {actions}
    </Card>
  );
}
function TodayRecon({ s }: { s: LeadState }) {
  const notServed = <div className="group"><Row tall chevron lead={<IconBuildingStore size={22} />} title="Shops not served · 3" sub="Roysambu Kiosk, Ngong Road Traders, Karen Provision Store" onClick={() => set({ sheet: 'notserved' })} /></div>;
  if (s.variant === 'counting') {
    return <>
      <Card>
        <Badge tone="pending">Counting · 9 of 14 trucks</Badge>
        <h2 className="t-h2">Warehouse counts coming in</h2>
        <p className="t-body">Cutoff was 18:00. Ruaraka is counting returns and cash.</p>
      </Card>
      <Stats items={[['8 of 14', 'Balanced'], ['KES 2,200', 'Cash short'], ['1 case', 'Stock missing'], ['3 of 212', 'Not served']]} />
      <Eyebrow>Still counting · 3</Eyebrow>
      <div className="group">
        <Row tall title={<span className="mono-strong">R-01 · KCD-104</span>} sub="Minor variance · 1 case, KES 400" />
        <Row tall title={<span className="mono-strong">R-04 · KDC-407</span>} sub="Awaiting warehouse count" />
        <Row tall title={<span className="mono-strong">R-02 · KCB-552</span>} sub="Awaiting warehouse count" />
      </div>
      {notServed}
      <Eyebrow>Balanced · 8</Eyebrow>
      <div className="group">{BALANCED.map(([t, sub]) => <Row key={t} tall title={t} sub={sub} />)}</div>
    </>;
  }
  if (s.signed) {
    return <>
      <Card className="pop">
        <Badge tone="success">Signed off 18:47</Badge>
        <h2 className="t-h2">13 of 14 routes signed off</h2>
        <p className="t-body">By you. R-02 joins the package when Ruaraka finishes counting KCB-552.</p>
      </Card>
      <Stats items={[['13 of 14', 'Signed off'], ['KES 400', 'Cash short'], ['13 cases', 'Stock missing'], ['3 of 212', 'Not served']]} />
      <Eyebrow>Waiting · 1</Eyebrow>
      <ReconCard c={RECON_CARDS[2]} />
      <Eyebrow>End-of-day package</Eyebrow>
      <div className="group">
        {[['Sales ledger', '13 routes', 'Done'], ['Cash and mobile money', 'KES 2.31M · KES 400 written off', 'Done'], ['Fuel and expenses', '13 routes', 'Done'], ['Return stock', 'R-02 still counting', 'Waiting']].map(([t, sub, st]) =>
          <Row key={t} tall title={t} sub={sub} trail={<Badge tone={st === 'Done' ? 'success' : 'pending'}>{st}</Badge>} />)}
      </div>
      <Eyebrow>Signed off · 13</Eyebrow>
      <div className="group">
        <Row tall title="R-04 · KDC-407 · Grace Wanjiru" sub="Resolved 18:38 · load-out shortfall · KES 1,800 topped up" />
        <Row tall title="R-01 · KCD-104 · Peter Mwangi" sub="Accepted 18:40 · 1 case of soap · KES 400 written off" />
        <Row tall title="R-03 · KDA-219 · John Kamau" sub="214 in, 214 out · KES 213,900" />
      </div>
    </>;
  }
  const left = (s.r01Accepted ? 0 : 1) + (s.r04Resolved ? 0 : 1);
  return <>
    <Card>
      <Badge tone="warning">{left === 1 ? '1 needs you' : `${left} need you`}</Badge>
      <h2 className="t-h2">Ready for sign-off</h2>
      <p className="t-body">13 of 14 trucks counted. 11 routes balanced.</p>
      <Button variant="primary" size="lg" block onClick={() => set({ signed: true, r01Accepted: true, r04Resolved: true })}>Sign off 11 balanced</Button>
    </Card>
    <Stats items={[['11 of 14', 'Balanced'], ['KES 2,200', 'Cash short'], ['13 cases', 'Stock missing'], ['3 of 212', 'Not served']]} />
    {notServed}
    <Eyebrow>Needs your sign-off · 3 · biggest gap first</Eyebrow>
    <ReconCard c={s.r04Resolved ? { ...RECON_CARDS[0], tone: 'success' as never, status: 'Resolved 18:38' } : RECON_CARDS[0]}
      actions={!s.r04Resolved && <div className="row gap-8"><Button size="lg" block onClick={() => set({ sheet: 'r04' })}>Hold route</Button><Button variant="primary" size="lg" block onClick={() => set({ sheet: 'ipad' })}>Continue on iPad</Button></div>} />
    <ReconCard c={s.r01Accepted ? { ...RECON_CARDS[1], tone: 'success' as never, status: 'Accepted 18:40' } : RECON_CARDS[1]}
      actions={!s.r01Accepted && <div className="row gap-8"><Button size="lg" block onClick={() => set({ sheet: 'r01' })}>Review</Button><Button variant="primary" size="lg" block onClick={() => set({ r01Accepted: true })}>Accept KES 400</Button></div>} />
    <ReconCard c={RECON_CARDS[2]} />
    <Eyebrow>Balanced · 8</Eyebrow>
    <div className="group">{BALANCED.map(([t, sub]) => <Row key={t} tall title={t} sub={sub} />)}</div>
  </>;
}

function Today() {
  const s = leadStore.use();
  return (
    <Screen title="Today" subtitle="Nairobi region · Wed 9 Dec" tab="Today">
      {s.phase === 'dispatch' || s.phase === 'loadout' ? <TodayDispatch s={s} /> : s.phase === 'recon' ? <TodayRecon s={s} /> : <TodayLive s={s} />}
    </Screen>
  );
}

// ---------- Map ----------
function MapTab() {
  const s = leadStore.use();
  const sel = s.sheet === 'truck', pre = s.phase === 'dispatch' || s.phase === 'loadout';
  const mode = pre ? (s.planApproved ? 'approved' : 'dispatch') : s.phase === 'live' ? (s.reroute ? 'rerouted' : 'live') : s.phase === 'breakdown' && !s.split ? 'breakdown' : 'recovered';
  const bd = s.phase === 'breakdown';
  return (
    <Screen title="Map" tab="Map" large={false} flush>
      <div className="lead-map">
        <RouteMap view="60 60 420 600" mode={mode} selected={sel ? 'KCD-104' : undefined} onSelect={id => id === 'KCD-104' && set({ sheet: pre ? 'truckload' : 'truck' })} />
        <span className="map-live">{s.variant === 'mapre' ? <Badge tone="info" icon={<IconRefresh size={14} />}>Reconnecting</Badge> : <Badge tone="success" live>Live</Badge>}</span>
        <div className="map-controls">
          <IconButton icon={<IconPlus size={22} />} label="Zoom in" /><IconButton icon={<IconMinus size={22} />} label="Zoom out" />
          <IconButton icon={<IconCurrentLocation size={22} />} label="Centre on the region" /><IconButton icon={<IconRoad size={22} />} label="Traffic" />
        </div>
        {pre && s.planApproved && <span className="map-cta"><Button onClick={() => set({ sheet: 'approved' })}>Approved routes · 14</Button></span>}
        <span className={cx('map-attr-wrap', sel && 'raised')}><MapAttribution /></span>
      </div>
      {sel && (
        <section className="ios-sheet inline" role="dialog" aria-label="KCD-104 · R-01">
          <span className="ios-grabber" aria-hidden />
          <header className="ios-sheet-bar"><button type="button" className="glass ios-round" aria-label="Close" onClick={closeSheet}><IconX size={22} /></button><h2 className="mono-strong">KCD-104 · R-01</h2><span className="ios-round-spacer" /></header>
          <div className="ios-sheet-body">
            <div className="row gap-8 center wrap">{bd ? <Badge tone="error">Breakdown 12:31</Badge> : s.reroute ? <Badge tone="success">On route</Badge> : <Badge tone="warning">Delayed · traffic</Badge>}<Freshness at={daySummary(s).updated} /></div>
            <b className="t-h4">Peter Mwangi · Route R-01</b>
            <p className="t-small">{bd ? 'Kamiti Rd · 5 shops and 105 cases left' : s.reroute ? 'Next stop 9 · Zimmerman Mini Mart · ETA 10:41, inside the window' : 'Next stop 9 · Zimmerman Mini Mart · ETA 10:52, window closes 10:45'}</p>
            <p className="t-small">{bd ? 'Shops 13 of 18' : 'Shops 8 of 18 · load 68%'}</p>
            <div className="row gap-8"><Button size="lg" block>Call driver</Button><Button variant="primary" size="lg" block onClick={() => { closeSheet(); go('truck'); }}>Open truck</Button></div>
          </div>
        </section>
      )}
    </Screen>
  );
}

// ---------- Decisions ----------
function Decisions() {
  const s = leadStore.use();
  const { open, done, clear } = decisions(s);
  const cards = open.filter(o => o.primary), rows = open.filter(o => !o.primary);
  return (
    <Screen title="Decisions" subtitle={`${open.length} open · Nairobi region`} tab="Decisions">
      <h2 className="eyebrow">Open · {open.length}</h2>
      {open.length === 0 && <Card className="center-card"><span className="empty-chip"><IconCheck size={24} /></span><h3 className="t-h3">{clear ? clear[0] : 'Nothing needs you'}</h3><p className="t-small t-secondary">{clear ? clear[1] : 'New decisions appear here and on your watch.'}</p></Card>}
      {cards.map(o => (
        <Card key={o.key}>
          <Badge tone={o.tone}>{o.flag}</Badge>
          <h3 className="t-h3">{o.title}</h3>
          <p className="t-small t-secondary">{o.sub}</p>
          {o.best && <p className="ai-strip">{o.best}</p>}
          <div className="row gap-8"><Button size="lg" block onClick={() => (o.sheet ? set({ sheet: o.sheet }) : set({ variant: '' }))}>{o.optLabel ?? 'Options'}</Button><Button variant="primary" size="lg" block onClick={o.run}>{o.primary}</Button></div>
        </Card>
      ))}
      {rows.length > 0 && <div className="group">{rows.map(o => <NeedRow key={o.key} d={o} />)}</div>}
      <DoneRows rows={done} />
    </Screen>
  );
}

// ---------- Routes ----------
function RouteCard({ id, status, tone, line, shops, at, state, extra, onClick }: { id: string; status: string; tone: 'success' | 'warning' | 'draft' | 'error' | 'neutral' | 'info'; line: string; shops: string; at: string; state?: 'Live' | 'Stale' | 'Cached, syncing'; extra?: ReactNode; onClick?: () => void }) {
  return (
    <Card onClick={onClick}>
      <div className="row between center gap-8"><b className="mono-strong">{id}</b><Badge tone={tone}>{status}</Badge></div>
      <p className="t-small t-secondary">{line}</p>
      <div className="row between center"><span className="t-body">{shops}</span><Freshness at={at} state={state} /></div>
      {extra}
    </Card>
  );
}
function Routes() {
  const s = leadStore.use();
  const d = daySummary(s), bd = s.phase === 'breakdown' || s.phase === 'rain', pre = s.phase === 'dispatch' || s.phase === 'loadout';
  const at = pre ? clockFor(s).padStart(5, '0') : s.phase === 'recon' ? '18:32' : d.updated;
  if (s.phase === 'fresh') {
    const sync = s.variant === 'syncing';
    return (
      <Screen title="Routes" subtitle="14 live · Nairobi region" tab="Routes">
        <h2 className="eyebrow">Fleet signal</h2>
        <div className="group"><Row tall chevron lead={<IconClock size={22} />} title={`Fleet signal · as of ${sync ? '15:24' : '15:20'}`} sub={sync ? 'Live 13 · Syncing 1 · Stale 0' : 'Live 12 · Syncing 1 · Stale 1'} onClick={() => set({ sheet: 'signal' })} /></div>
        <h2 className="eyebrow">{sync ? 'Syncing · 1' : 'Needs a look · 1'}</h2>
        {sync
          ? <RouteCard id="KDA-219 · R-03" status="Syncing 4 of 6" tone="info" line="John Kamau · back in coverage, sending queued events" shops="13 of 14 shops" at="15:24" state="Cached, syncing" extra={<div className="row between"><span className="t-small t-secondary">Sending</span><span className="mono-s">4 of 6 events · 2 visits, KES 18,400</span></div>} />
          : <RouteCard id="KDA-219 · R-03" status="No signal · 15:13" tone="neutral" line="John Kamau · Mombasa Rd past Bellevue" shops="11 of 14 shops" at="15:13" state="Stale" />}
        <h2 className="eyebrow">On the road · 13</h2>
        <RouteCard id="KDC-407 · R-04" status="On route" tone="success" line="Grace Wanjiru · Kasarani · +3 shops" shops="15 of 18 shops" at="15:20" />
        <RouteCard id="KCB-552 · R-02" status="On route" tone="success" line="Aisha Otieno · Githurai · +2 shops" shops="14 of 18 shops" at="15:20" />
        <RouteCard id="KCD-104 · R-01" status="Back at base" tone="neutral" line="Peter Mwangi · Ruaraka warehouse since 14:25" shops="13 of 18 shops · ended early" at="15:20" onClick={() => go('truck')} />
      </Screen>
    );
  }
  const st = (): [string, 'success' | 'draft'] => (pre ? (s.planApproved ? ['Approved', 'success'] : ['Proposed', 'draft']) : ['On route', 'success']);
  const split = bd && s.split;
  return (
    <Screen title="Routes" subtitle={pre ? '14 planned · Nairobi region' : '14 live · Nairobi region'} tab="Routes">
      <h2 className="eyebrow">Fleet signal</h2>
      <div className="group"><Row tall lead={<IconClock size={22} />} title={`Fleet signal · as of ${at}`} sub={pre ? 'Trucks leave at 07:00' : 'Live 14 · Syncing 0 · Stale 0'} /></div>
      <h2 className="eyebrow">{pre ? 'Planned · 14' : 'On the road · 14'}</h2>
      <RouteCard id="KCD-104 · R-01" status={pre ? st()[0] : bd ? 'Breakdown 12:31' : s.reroute ? 'On route' : 'Delayed · traffic'} tone={pre ? st()[1] : bd ? 'error' : s.reroute ? 'success' : 'warning'}
        line={pre ? 'Peter Mwangi · 18 shops · departs 07:00' : bd ? 'Peter Mwangi · Kamiti Rd' : 'Peter Mwangi · Thika Rd'} shops={pre ? '92% load' : bd ? '13 of 18 shops' : '8 of 18 shops'} at={at} onClick={pre ? undefined : () => go('truck')} />
      <RouteCard id="KCB-552 · R-02" status={st()[0]} tone={st()[1]} line={pre ? 'Aisha Otieno · 16 shops' : split ? 'Aisha Otieno · Githurai · +2 shops' : 'Aisha Otieno · Githurai'} shops={pre ? '85% load' : bd ? (split ? '11 of 18 shops' : '11 of 16 shops') : '7 of 16 shops'} at={at} />
      <RouteCard id="KDA-219 · R-03" status={pre && !s.driverAssigned ? 'Needs a driver' : st()[0]} tone={pre && !s.driverAssigned ? 'warning' as never : st()[1]} line={pre ? `${s.driverAssigned ? 'John Kamau' : 'David Njoroge · off sick'} · 14 shops` : 'John Kamau · Mombasa Rd'} shops={pre ? '78% load' : bd ? '9 of 14 shops' : '6 of 14 shops'} at={at} />
      <RouteCard id="KDC-407 · R-04" status={st()[0]} tone={st()[1]} line={pre ? 'Grace Wanjiru · 15 shops' : split ? 'Grace Wanjiru · Kasarani · +3 shops' : 'Grace Wanjiru · Kasarani'} shops={pre ? '81% load' : bd ? (split ? '11 of 18 shops' : '11 of 15 shops') : '8 of 15 shops'} at={at} />
    </Screen>
  );
}

// ---------- Truck detail and load (pushed) ----------
function TruckDetail() {
  const s = leadStore.use();
  const late = s.phase === 'live' && !s.reroute;
  return (
    <Screen title="KCD-104 · R-01" tab="Map" large={false} onBack={() => back('map')}>
      <Card>
        <div className="row gap-8 center wrap">{s.phase === 'breakdown' ? <Badge tone="error">Breakdown 12:31</Badge> : late ? <Badge tone="warning">Delayed · traffic</Badge> : <Badge tone="success">On route</Badge>}<Freshness at="10:34" /></div>
        <b className="t-h4">Peter Mwangi · left Ruaraka 07:02</b>
        <p className="t-small">Next stop 9 · Zimmerman Mini Mart · {late ? 'ETA 10:52, window closes 10:45' : 'ETA 10:41, inside the window'}</p>
        <div className="row gap-8"><Button size="lg" block>Call driver</Button>{late && <Button variant="primary" size="lg" block onClick={() => set({ sheet: 'reroute' })}>Review reroute</Button>}</div>
      </Card>
      <h2 className="eyebrow">Today so far</h2>
      <div className="tile-grid">
        {[['8 of 18', 'Shops · 2 visits behind plan'], ['KES 124K', 'Sales · of KES 312K target'], ['68%', 'Load left · 4.1 t of 6.1 t'], ['42 L', 'Fuel · 18.6 L per 100 km'], ['34 min', 'Idle · 18 min in the jam'], ['94%', 'Adherence · 1 detour, 0.8 km']].map(([v, k]) =>
          <Card key={k} className="tile"><b className="t-kpi-s">{v}</b><span className="t-cap t-secondary">{k}</span></Card>)}
      </div>
      <Button size="lg" block onClick={() => { set({ veh: 'kcd' }); go('load'); }}>Open load view</Button>
      <h2 className="eyebrow">Time per shop tier</h2>
      <div className="group">
        <Row tall title="Large shops" sub="Target 25 min · on target" trail={<span className="mono">22 min</span>} />
        <Row tall title="Medium shops" sub="Target 15 min · 1 min over" trail={<span className="mono">16 min</span>} />
        <Row tall title="Small shops" sub="Target 8 min · on target" trail={<span className="mono">8 min</span>} />
      </div>
      <h2 className="eyebrow">Next stops</h2>
      <div className="group">
        <Row tall title="9 · Zimmerman Mini Mart" sub={late ? 'Window 10:00–10:45 · at risk' : 'Window 10:00–10:45'} trail={<span className="mono">{late ? '10:52' : '10:41'}</span>} />
        <Row tall title="10 · Roysambu Fresh" sub="Window 10:30–12:00" trail={<span className="mono">11:08</span>} />
        <Row tall title="11 · Githurai Corner Shop" sub="Window 11:00–14:00" trail={<span className="mono">11:31</span>} />
      </div>
    </Screen>
  );
}
function Load() {
  const s = leadStore.use();
  const v = VEHICLES[s.veh] ?? VEHICLES.kcd;
  return (
    <Screen title={`${v.title} · Load`} tab="Map" large={false} onBack={() => back(s.veh === 'kcd' ? 'truck' : 'routes')}>
      <p className="t-small t-secondary pad-x">{v.who}</p>
      <LoadMeter v={v} />
      <VehicleCargo v={v} />
      <p className="t-cap t-secondary pad-x">{v.dims}</p>
      <LaneLists v={v} onZone={s.veh === 'kcd' ? () => set({ sheet: 'zone' }) : undefined} />
      <Button variant="link" block onClick={() => set({ sheet: 'noipad' })}>Side and back views on iPad</Button>
    </Screen>
  );
}

export function LeadApp() {
  const route = useRoute('today');
  if (route.startsWith('sys-')) return <SystemSurface kind={route.slice(4)} key={route} />;
  const screens: Record<string, ReactNode> = { today: <Today />, map: <MapTab />, decisions: <Decisions />, routes: <Routes />, truck: <TruckDetail />, load: <Load /> };
  return <div className="screen-anim" key={route}>{screens[route] ?? <Today />}</div>;
}
