// Shared by the iPhone lead app and the iPad dashboard: one region-lead story (Nairobi, Wed 9 Dec),
// one store. Approve on the phone, switch frame, and the tablet shows it approved.
import { IconArrowNarrowRight, IconUser } from '@tabler/icons-react';
import { createStore } from '../lib/store';
import { AiNote, Badge, Button, Chip, KV, Row, cx } from '../lib/ui';

export type Phase = 'dispatch' | 'loadout' | 'live' | 'breakdown' | 'rain' | 'fresh' | 'recon';
export type LeadSheet = string;
const initial = {
  phase: 'dispatch' as Phase,
  // other versions of a moment: escalated, auto, aioff, secterr, stale, mapre (dispatch); syncing, nosignal, reconnecting, stale2 (afternoon); counting (18:10)
  variant: '',
  planApproved: false, driverAssigned: false, shopFixed: false,
  overOk: false, placedOk: false,
  reroute: false, topup: false, split: false, rainOk: false,
  signed: false, r01Accepted: false, r04Resolved: false,
  sheet: '' as LeadSheet,
  veh: 'kcd',
};
export const leadStore = createStore('lead', initial);
export type LeadState = typeof initial;
export const closeSheet = () => leadStore.set({ sheet: '' });

// [label, state, iPhone screen, iPad screen (empty = iPhone only)]
const base = { sheet: '', variant: '' };
const am = { ...base, phase: 'dispatch', planApproved: false };
const live = { ...base, phase: 'live', planApproved: true, driverAssigned: true, shopFixed: true, overOk: true, placedOk: true };
const pm = { ...live, reroute: true, topup: true, split: true, rainOk: true };
const eve = { ...pm, phase: 'recon', signed: false, r01Accepted: false, r04Resolved: false };
// Where a page opens when you go to it from the iPad sidebar at another time of day.
export const pagePresets = { live: { ...live, reroute: false, topup: false }, recon: eve };
type J = [string, object, string, string];
export const leadJumps: Array<{ group: string; items: J[] }> = [
  { group: 'Dispatch · 05:01', items: [['Plan ready', am, 'today', 'dispatch'], ['Escalated · 05:15', { ...am, variant: 'escalated' }, 'today', 'dispatch'], ['Auto-approved · 05:20', { ...am, planApproved: true, variant: 'auto' }, 'today', 'dispatch'],
    ['Plan approved · 05:12', { ...am, planApproved: true }, 'today', 'dispatch'], ['AI unavailable', { ...am, variant: 'aioff' }, 'today', 'dispatch'], ['Section error', { ...am, variant: 'secterr' }, 'today', 'dispatch'],
    ['Data stale', { ...am, variant: 'stale' }, 'today', 'dispatch'], ['Approved routes on the map', { ...am, planApproved: true, sheet: 'approved' }, 'map', 'dispatch-map'], ['Map reconnecting', { ...am, planApproved: true, variant: 'mapre' }, 'map', 'dispatch-map'],
    ['Review changes', { ...am, sheet: 'changes' }, '', 'dispatch'], ['Reassign driver', { ...am, sheet: 'reassign' }, '', 'dispatch'], ['Truck sheet · KCD-104 load', { ...am, sheet: 'truckload' }, '', 'dispatch'],
    ['Fix unassigned shop', { ...am, sheet: 'fixshop' }, '', 'dispatch'], ['Plan delivery', { ...am, planApproved: true, sheet: 'delivery' }, '', 'dispatch'],
    ['Map view · proposed', am, '', 'dispatch-map'], ['Map view · data stale', { ...am, variant: 'stale' }, '', 'dispatch-map']] },
  { group: 'Load-out · 06:24', items: [['Over capacity and unplaced', { ...live, phase: 'loadout', overOk: false, placedOk: false }, 'decisions', 'decisions'],
    ['Unplaced units · 06:40', { ...live, phase: 'loadout', overOk: true, placedOk: false, veh: 'kcd' }, '', 'cargo'], ['Over capacity · KDC-407', { ...live, phase: 'loadout', overOk: false, placedOk: true, veh: 'kdc' }, '', 'cargo']] },
  { group: 'Live Operations', items: [['Live board · 10:34', { ...live, reroute: false, topup: false }, 'decisions', 'live'], ['Stock-out fixes', { ...live, reroute: false, topup: false, sheet: 'stockout' }, 'decisions', 'live'],
    ['Breakdown · 12:33', { ...live, phase: 'breakdown', reroute: true, topup: true, split: false }, 'decisions', 'live'], ['Heavy rain · 13:12', { ...pm, phase: 'rain', rainOk: false }, 'decisions', 'live'],
    ['Truck selected', { ...live, reroute: false, topup: false, sheet: 'pop' }, '', 'live'], ['Traffic reroute', { ...live, reroute: false, topup: false, sheet: 'reroute' }, '', 'live'],
    ['Truck detail · KCD-104', { ...live, reroute: false, topup: false, sheet: 'truck' }, '', 'live'], ['Breakdown · recovery plan', { ...live, phase: 'breakdown', reroute: true, topup: true, split: false, sheet: 'recovery' }, '', 'live'],
    ['Breakdown · recovery approved', { ...live, phase: 'breakdown', reroute: true, topup: true, split: true }, '', 'live'], ['Heavy rain · review plans', { ...pm, phase: 'rain', rainOk: false, sheet: 'rain' }, '', 'live']] },
  { group: 'Data Freshness', items: [['Dead zone · 15:20', { ...pm, phase: 'fresh' }, 'routes', 'live'], ['Back online, syncing · 15:24', { ...pm, phase: 'fresh', variant: 'syncing' }, 'routes', 'live'], ['Fleet signal', { ...pm, phase: 'fresh', sheet: 'signal' }, 'routes', 'live'],
    ['Reconnecting · 15:31', { ...pm, phase: 'fresh', variant: 'reconnecting' }, 'today', 'live'], ['Stale · 15:37', { ...pm, phase: 'fresh', variant: 'stale2' }, 'today', 'live'], ['No signal for 15 min · 16:17', { ...pm, phase: 'fresh', variant: 'nosignal' }, 'decisions', 'live']] },
  { group: 'Reconciliation', items: [['Counting · 18:10', { ...eve, variant: 'counting' }, 'today', 'recon'], ['Ready for sign-off · 18:32', eve, 'today', 'recon'], ['Shops not served', { ...eve, sheet: 'notserved' }, 'today', 'recon'],
    ['Resolve R-04', { ...eve, sheet: 'r04' }, 'today', 'recon'], ['Signed off · 18:47', { ...eve, signed: true, r01Accepted: true, r04Resolved: true }, '', 'recon']] },
  { group: 'Cargo Views', items: [['KCD-104 load · 10:34', { ...live, veh: 'kcd' }, 'load', 'cargo'], ['Van · KBX-118', { ...pm, phase: 'rain', veh: 'van' }, 'load', 'cargo'], ['Motorbike · KMF-318', { ...pm, phase: 'rain', veh: 'bike' }, 'load', 'cargo'],
    ['Large order · KDK-512', { ...live, veh: 'large' }, 'load', 'cargo']] },
  { group: 'System Surfaces', items: [['Lock Screen notification · 05:01', am, 'sys-lock', ''], ['Live Activity · 10:34', live, 'sys-live', ''], ['Home Screen widgets', live, 'sys-home', ''], ['Dynamic Island · 12:31', { ...live, phase: 'breakdown', reroute: true, topup: true }, 'sys-island', ''],
    ['Lock Screen widgets', live, 'sys-lockw', '']] },
];

export function clockFor(s: LeadState) {
  const v = s.variant;
  if (s.phase === 'dispatch') return v === 'escalated' ? '5:15' : v === 'auto' ? '5:20' : v === 'stale' ? '5:10' : s.planApproved ? '5:12' : '5:01';
  if (s.phase === 'loadout') return s.overOk && s.placedOk ? '6:58' : '6:24';
  if (s.phase === 'live') return s.reroute || s.topup ? '10:36' : '10:34';
  if (s.phase === 'breakdown') return s.split ? '12:44' : '12:33';
  if (s.phase === 'rain') return s.rainOk ? '13:15' : '13:12';
  if (s.phase === 'fresh') return v === 'syncing' ? '15:24' : v === 'reconnecting' ? '15:31' : v === 'stale2' ? '15:37' : v === 'nosignal' ? '16:17' : '15:20';
  return v === 'counting' ? '18:10' : s.signed ? '18:47' : '18:32';
}

// Day summary numbers by phase (from the 04 / 06 / 07 story).
export function daySummary(s: LeadState) {
  const d = (updated: string, onTime: string, pct: number, sales: string, shops: number, late: number, open: number) => ({ updated, onTime, pct, sales, shops: shops + '/212', shopsLong: shops + ' of 212', late, open });
  if (s.phase === 'breakdown') return s.split ? d('12:44', '10 of 14', 84, 'KES 1.76M', 135, 4, 0) : d('12:33', '10 of 14', 83, 'KES 1.74M', 134, 4, 1);
  if (s.phase === 'rain') return d(s.rainOk ? '13:15' : '13:12', '10 of 14', 91, 'KES 1.92M', 148, 4, s.rainOk ? 0 : 1);
  if (s.phase === 'fresh') {
    if (s.variant === 'reconnecting' || s.variant === 'stale2') return d('15:30', '11 of 14', 99, 'KES 2.09M', 181, 3, 0);
    if (s.variant === 'nosignal') return d('16:17', '11 of 14', 100, 'KES 2.21M', 196, 3, 1);
    return s.variant === 'syncing' ? d('15:24', '11 of 14', 98, 'KES 2.06M', 178, 3, 0) : d('15:20', '11 of 14', 97, 'KES 2.04M', 176, 3, 0);
  }
  const open = (s.reroute ? 0 : 1) + (s.topup ? 0 : 1);
  return d(s.reroute ? '10:36' : '10:34', '11 of 14', 59, 'KES 1.24M', 96, 3, open);
}

// One list of what needs the lead, used by the iPhone (Today, Decisions) and the iPad (Live map, Decisions).
export type Decision = { key: string; tone: 'warning' | 'error'; flag: string; title: string; sub: string; best?: string; primary?: string; run?: () => void; optLabel?: string; sheet?: string };
export function decisions(s: LeadState, ipad = false): { open: Decision[]; done: Array<[string, string]>; clear?: [string, string] } {
  const set = (p: Partial<LeadState>) => () => leadStore.set(p);
  const open: Decision[] = [], done: Array<[string, string]> = [];
  const reroute: [string, string] = ['KCD-104 rerouted via Outer Ring Rd', 'By you 10:36 · ETA 10:41'], topup: [string, string] = ['Kasarani Duka topped up', 'From Ruaraka · by you 10:39 · 12 of 12 cases'];
  const recovery: [string, string] = ['KCD-104 recovery approved', 'Split to KDC-407 and KCB-552 · by you 12:44'], rain: [string, string] = ['Heavy rain plan approved', 'R-04 and R-01 re-sequenced · by you 13:15'];
  if (s.phase === 'dispatch') {
    if (!s.driverAssigned) open.push({ key: 'd', tone: 'warning', flag: 'No driver', title: 'R-03 needs a driver', sub: 'David Njoroge off sick · John Kamau fits best', sheet: 'reassign' });
    if (!s.shopFixed) open.push({ key: 's', tone: 'warning', flag: 'Held back', title: '8 shops held back', sub: '5 for capacity · 3 for delivery windows', sheet: 'fixshop' });
    if (!s.planApproved) open.push({ key: 'c', tone: 'warning', flag: 'Changed', title: '3 routes changed', sub: 'Truck swap, stop moved, route split', sheet: 'changes' });
  } else if (s.phase === 'loadout') {
    if (!s.overOk) open.push({ key: 'o', tone: 'error', flag: 'Over capacity', title: 'KDC-407 is 1.2 t over capacity', sub: 'R-04 · Grace Wanjiru · 14.7 of 13.5 t · leaves 07:00', best: 'Best fit: unload Kahawa Wholesale’s 96 cases. They ride on R-03 since 05:14.', optLabel: 'Load view', primary: 'Ask to unload', run: set({ overOk: true }), sheet: 'overcap' });
    else done.push(['KDC-407 back within capacity', 'Crew unloaded 96 cases · 06:51']);
    if (!s.placedOk) open.push({ key: 'u', tone: 'warning', flag: 'Not placed', title: '3 units on KCD-104 have no zone', sub: 'R-01 · Peter Mwangi · loaded 06:31, not scanned', optLabel: 'Load view', primary: 'Remind crew', run: set({ placedOk: true }), sheet: 'unplaced' });
    else done.push(['KCD-104 all units placed', 'Crew scanned 3 units · 06:49']);
    done.push(['Plan approved with 4 changes', 'By you 05:12 · sent to 14 drivers']);
    return { open, done, clear: ['All trucks loaded', 'Nothing needs you. 14 trucks leave Ruaraka from 07:00.'] };
  } else if (s.phase === 'live') {
    if (!s.reroute) open.push({ key: 'r', tone: 'warning', flag: '18 min late', title: 'KCD-104 is 18 min late on Thika Rd', sub: 'R-01 · Peter Mwangi · next window closes 10:45', best: 'Best fit: via Outer Ring Rd · ETA 10:41 · window met', primary: 'Approve reroute', run: set({ reroute: true }), sheet: 'reroute' });
    if (!s.topup) open.push({ key: 't', tone: 'warning', flag: '12 cases short', title: 'Kasarani Duka is out of 500 ml crates', sub: 'R-04 stop 6 · KDC-407 had 18 of the 30 ordered', best: 'Best fit: top up from Ruaraka at 11:15 · +6 min', primary: 'Approve top-up', run: set({ topup: true }), sheet: 'stockout' });
    if (s.topup) done.push(topup); if (s.reroute) done.push(reroute);
  } else if (s.phase === 'breakdown') {
    if (!s.split) open.push({ key: 'b', tone: 'error', flag: 'Breakdown', title: 'KCD-104 broke down on Kamiti Rd', sub: 'R-01 · driver safe · 5 shops and 105 cases left', best: 'Best fit: split across KDC-407 and KCB-552 · windows 5 of 5', primary: 'Approve split', run: set({ split: true }), sheet: 'recovery' });
    else done.push(recovery);
    done.push(topup, reroute);
  } else if (s.phase === 'rain') {
    if (!s.rainOk) open.push({ key: 'w', tone: 'warning', flag: 'Heavy rain', title: 'Heavy rain over Kasarani from 13:10', sub: '4 routes slowed · ETAs +12 to +25 min · until about 14:30', best: 'Best fit: re-sequence R-04 and R-01 · 0 windows at risk', primary: 'Approve plan', run: set({ rainOk: true }), sheet: 'rain' });
    else done.push(rain);
    done.push(recovery, topup, reroute);
  } else if (s.phase === 'fresh') {
    if (s.variant === 'nosignal') open.push({ key: 'n', tone: 'warning', flag: 'No signal · 15 min', title: 'No signal from KBZ-330 for 15 min', sub: 'R-05 · Mercy Achieng · last ping 16:02 on Ngong Rd', optLabel: 'Remind in 10 min', primary: 'Call driver', run: set({ variant: '' }) });
    done.push(rain, recovery, reroute);
  } else if (!s.signed && s.variant !== 'counting') {
    if (!s.r04Resolved) open.push({ key: 'g', tone: 'error', flag: 'Discrepancy', title: 'R-04 · KDC-407', sub: 'Grace Wanjiru · counted 18:21 · 12 cases and KES 1,800 short', sheet: ipad ? 'resolve' : 'r04' });
    else done.push(['R-04 · KDC-407 resolved', 'Resolved 18:38 · 12 cases recorded as a load-out shortfall']);
    if (!s.r01Accepted) open.push({ key: 'm', tone: 'warning', flag: 'Minor variance', title: 'R-01 · KCD-104', sub: 'Peter Mwangi · route ended early at 13:40 · 1 case, KES 400', primary: 'Accept KES 400', run: set({ r01Accepted: true }), sheet: 'r01' });
    else done.push(['R-01 · KCD-104 accepted', 'Accepted 18:40 · 1 case of soap · KES 400 written off']);
  }
  return { open, done };
}

export const ROUTES = [
  { id: 'R-01', truck: 'KCD-104', driver: 'Peter Mwangi', shops: 18, windows: 'Windows 18 of 18 met', load: 92 },
  { id: 'R-02', truck: 'KCB-552', driver: 'Aisha Otieno', shops: 16, windows: 'Windows 16 of 16 met', load: 85 },
  { id: 'R-03', truck: 'KDA-219', driver: 'David Njoroge', shops: 14, windows: 'Windows 13 of 14 · 1 at risk', load: 78 },
  { id: 'R-04', truck: 'KDC-407', driver: 'Grace Wanjiru', shops: 15, windows: 'Windows 15 of 15 met', load: 81 },
];

// ---------- Sheet / inspector bodies (same wording on iPhone and iPad) ----------
const CHANGES = [
  ['Truck swapped', 'R-07', 'KCJ-118', 'KCG-341', 'Avoids the flooded Thika Rd sector; fits at 92%.'],
  ['Stop moved', 'R-12', 'Stop 5', 'Stop 3', 'Zimmerman Kiosk opens at 06:30, so it goes earlier.'],
  ['Route split', 'R-11', 'R-11', 'R-11a + R-11b', 'Orders are 118% of KCE-310; R-11b takes the rest.'],
  ['Shop removed', 'R-05', 'Mama Njeri Duka', 'Held back', '12 cases over capacity on KCB-210; held back for a fix.'],
];
export function ChangesBody() {
  return <>
    <p className="t-body">3 routes need review before 05:20.</p>
    <div className="group">
      {CHANGES.map(c => (
        <div key={c[1]} className="group-item">
          <div className="row between center"><Badge tone="info">{c[0]}</Badge><b className="mono-strong">{c[1]}</b></div>
          <p className="mono row gap-8 center">{c[2]}<IconArrowNarrowRight size={16} aria-label="to" />{c[3]}</p>
          <p className="t-small t-secondary">{c[4]}</p>
        </div>
      ))}
    </div>
    <div className="row between center gap-16">
      <p className="t-cap t-secondary">AI can make mistakes. Check each change before you approve.</p>
      <Button variant="link" onClick={closeSheet}>Discard changes</Button>
    </div>
  </>;
}

export function ReassignBody() {
  const avail = [['John Kamau', 'Best fit · medium licence · 8 h left · drove R-03 12 times'], ['Brian Otieno', 'Medium licence · 8 h left · drove R-03 3 times'], ['Samuel Kiprono', 'Medium licence · 6 h 30 left · new to R-03']];
  const not = [['Faith Njeri', 'Licence covers light vehicles only', 'Licence'], ['Daniel Mutua', '1 h 15 left today; R-03 needs about 7 h', 'Hours'], ['Kevin Omondi', 'On leave until Mon', 'Leave']];
  return <>
    <p className="t-body">David Njoroge called in sick at 05:02. R-03 · KDA-219 · medium truck · 14 shops · departs 07:00.</p>
    <h4 className="eyebrow">Available · 3</h4>
    <div className="group">{avail.map(([n, sub], i) => <Row key={n} tall lead={<span className={cx('icon-chip', i === 0 ? '' : 'soft')}><IconUser size={20} /></span>} title={n} sub={sub} />)}</div>
    <h4 className="eyebrow">Not available · 3</h4>
    <div className="group">{not.map(([n, sub, why]) => <Row key={n} tall title={n} sub={sub} trail={<Chip>{why}</Chip>} />)}</div>
    <p className="t-cap t-secondary">Ranked by licence, hours left today and how often each driver has driven R-03.</p>
    <Button variant="primary" size="lg" block onClick={() => leadStore.set({ driverAssigned: true, sheet: '' })}>Assign John Kamau</Button>
  </>;
}

type Opt = { n: number; title: string; best?: boolean; body: string; chips: Array<[string, ('success' | 'warning')?]>; cta: string; primary?: boolean; run?: () => void };
export function Options({ items, label }: { items: Opt[]; label: string }) {
  return <>
    <h4 className="eyebrow">{label}</h4>
    {items.map(o => (
      <div key={o.n} className="option">
        <div className="row between center gap-8"><b className="t-h4">{o.n} · {o.title}</b>{o.best && <Badge tone="success">Best fit</Badge>}</div>
        <p className="t-small">{o.body}</p>
        <div className="row gap-8 wrap">{o.chips.map(([c, tone]) => tone ? <Badge key={c} tone={tone}>{c}</Badge> : <Chip key={c}>{c}</Chip>)}</div>
        <Button variant={o.best ? 'primary' : 'secondary'} size="lg" block onClick={o.run ?? closeSheet}>{o.cta}</Button>
      </div>
    ))}
  </>;
}

export function FixShopBody() {
  const done = () => leadStore.set({ shopFixed: true, sheet: '' });
  return <>
    <p className="t-body">Kahawa Wholesale · 96 cases · window 06:00–08:00. Would arrive 08:40 on R-03.</p>
    <Options label="Ranked fixes · 3" items={[
      { n: 1, title: 'Re-sequence R-03', best: true, body: 'Visit Kahawa first, then Kasarani. Arrives 06:40, inside the window.', chips: [['ETA 06:40', 'success'], ['Windows 14 of 14'], ['+3.1 km']], cta: 'Apply fix', run: done },
      { n: 2, title: 'Move to KDC-407 · R-04', body: 'Truck is at 81% load. Adding 96 cases brings it to 97%. Arrives 07:05.', chips: [['ETA 07:05'], ['Load 97%']], cta: 'Move to R-04', run: done },
      { n: 3, title: 'Split across two days', body: 'Deliver 60 cases today on R-04 and 36 tomorrow, 06:00–08:00. The shop must accept a part delivery.', chips: [['Needs shop OK', 'warning'], ['2 deliveries']], cta: 'Split delivery', run: done },
    ]} />
    <div className="row between center gap-16"><p className="t-cap t-secondary">AI can make mistakes. Check each fix before you apply it.</p><Button variant="link" onClick={closeSheet}>Request exception</Button></div>
  </>;
}

export function DeliveryBody() {
  const behind = [['John Kamau · R-03', 'Opened 05:21 · not acknowledged', 'Opened'], ['Grace Wanjiru · R-04', 'Delivered 05:13 · not opened', 'Delivered'],
    ['Samuel Kiprono · R-09', 'Sent 05:12 · phone offline', 'Sent'], ['Faith Wambui · R-12', 'Opened 05:19 · not acknowledged', 'Opened']];
  return <>
    <div className="stat-4 flat">{[['14', 'Sent'], ['13', 'Delivered'], ['11', 'Opened'], ['9', 'Acknowledged']].map(([v, k]) => <div key={k}><b>{v}</b><span>{k}</span></div>)}</div>
    <h4 className="eyebrow">Behind · 5</h4>
    <div className="group">{behind.map(([n, sub, st]) => <Row key={n} tall title={n} sub={sub} trail={<Chip>{st}</Chip>} />)}</div>
    <p className="t-cap t-secondary">1 more behind. Counts lag while a phone is offline.</p>
    <div className="row gap-8"><Button size="lg" block onClick={closeSheet}>Call a driver</Button><Button variant="primary" size="lg" block onClick={closeSheet}>Resend to 5</Button></div>
  </>;
}

export function RerouteBody() {
  const ok = () => leadStore.set({ reroute: true, sheet: '' });
  return <>
    <p className="t-body">Jam on Thika Rd near Roysambu. Next stop: Zimmerman Mini Mart, window 10:00–10:45. Current ETA 10:52.</p>
    <Options label="Ranked reroutes · 3" items={[
      { n: 1, title: 'Via Outer Ring Rd', best: true, body: 'Leave Thika Rd at Roysambu for Outer Ring Rd. Arrives 10:41, inside the window.', chips: [['ETA 10:41', 'success'], ['Windows 18 of 18'], ['+2.4 km']], cta: 'Approve reroute', run: ok },
      { n: 2, title: 'Swap stops 9 and 10', body: 'Serve Roysambu Fresh first. Zimmerman arrives 10:44.', chips: [['ETA 10:44'], ['+0.8 km']], cta: 'Approve swap', run: ok },
      { n: 3, title: 'Stay on Thika Rd', body: 'Keep the plan and wait out the jam. Zimmerman arrives 10:52.', chips: [['1 window missed', 'warning']], cta: 'Keep route' },
    ]} />
    <div className="row between center gap-16"><p className="t-cap t-secondary">AI can make mistakes. Check each option before you approve.</p><Button variant="link" onClick={closeSheet}>Request exception</Button></div>
  </>;
}

export function RecoveryBody() {
  const ok = () => leadStore.set({ split: true, sheet: '' });
  return <>
    <p className="t-body">Driver safe, mechanic on the way. 5 shops not yet visited, 105 cases on board.</p>
    <Options label="Ranked recovery plans · 3" items={[
      { n: 1, title: 'Split across KDC-407 and KCB-552', best: true, body: 'Both trucks meet KCD-104 on Kamiti Rd at 13:05 and 13:30. KDC-407 takes 3 shops (45 cases), KCB-552 takes 2 (60 cases).', chips: [['Windows 5 of 5', 'success'], ['Done by 16:50'], ['+11.2 km']], cta: 'Approve plan', run: ok },
      { n: 2, title: 'Send standby van KBX-118', body: 'Leaves Ruaraka 13:00, reaches Kamiti Rd 13:35, takes all 5. Githurai Wholesale is at risk.', chips: [['Windows 4 of 5', 'warning'], ['Done by 17:30']], cta: 'Approve van', run: ok },
      { n: 3, title: 'Move the 5 shops to tomorrow', body: 'Goods return to Ruaraka with KCD-104. Each shop must agree.', chips: [['Needs shop OK', 'warning'], ['5 shops tomorrow']], cta: 'Move to tomorrow' },
    ]} />
    <div className="row between center gap-16"><p className="t-cap t-secondary">AI can make mistakes. Check each option before you approve.</p><Button variant="link" onClick={closeSheet}>Split manually</Button></div>
  </>;
}

export function R01Body() {
  return <>
    <p className="t-body">Peter Mwangi’s route ended early after the 12:31 breakdown. 1 case of bar soap was not found at the count.</p>
    <h4 className="eyebrow">Stock</h4>
    <div className="group pad">
      <KV k={<>Loaded<small>06:10 at Ruaraka</small></>} v="220 cases" /><KV k={<>Delivered<small>13 of 18 stops</small></>} v="100 cases" />
      <KV k={<>Handed over<small>To KDC-407 and KCB-552</small></>} v="105 cases" /><KV k={<>Returned and counted<small>15:12</small></>} v="14 cases" />
    </div>
    <h4 className="eyebrow">Cash</h4>
    <div className="group pad">
      <KV k={<>Cash due<small>M-Pesa and cash</small></>} v="KES 195,670" /><KV k={<>Cash in<small>Counted 15:12</small></>} v="KES 195,270" />
      <KV k={<>Short<small>KES 400 change given at Zimmerman Mini Mart</small></>} v="KES 400" tone="warning" />
    </div>
    <p className="t-cap t-secondary">Accepting writes off KES 400 and 1 case and signs the route off. Your choice is logged with your name.</p>
    <div className="row gap-8"><Button size="lg" block onClick={closeSheet}>Hold route</Button>
      <Button variant="primary" size="lg" block onClick={() => leadStore.set({ r01Accepted: true, sheet: '' })}>Accept &amp; sign off</Button></div>
  </>;
}

export function R04Body({ onIpad }: { onIpad?: boolean }) {
  return <>
    <p className="t-body">Grace Wanjiru · 12 cases and KES 1,800 short · counted 18:21 at Ruaraka.</p>
    <h4 className="eyebrow">Three-way check</h4>
    <div className="group pad">
      <KV k={<>Loaded<small>06:10 + 45 from KCD-104</small></>} v="277 cases" /><KV k={<>Sold and returned<small>18 shops sold, 6 returned</small></>} v="265 cases" tone="error" />
      <KV k={<>Cash due · cash in<small>KES 278,500 due</small></>} v="KES 276,700" tone="error" />
    </div>
    <AiNote>The 12 cases match the shortfall Kasarani Duka reported at 10:16. Likely a load-out miscount at Ruaraka, not a loss on the road. AI can make mistakes; check the counts.</AiNote>
    {!onIpad && <p className="t-cap t-secondary">Resolving means a choice for the stock gap and one for the cash gap, line by line. Do it on iPad or the web, where the full ledger fits.</p>}
    <div className="row gap-8"><Button size="lg" block onClick={closeSheet}>Hold route</Button>
      {!onIpad && <Button variant="primary" size="lg" block onClick={() => leadStore.set({ sheet: 'ipad' })}>Continue on iPad</Button>}</div>
  </>;
}

export const RECON_CARDS = [
  { id: 'R-04 · KDC-407', tone: 'error' as const, status: 'Discrepancy', who: 'Grace Wanjiru · counted 18:21',
    rows: [['Loaded', '277 cases'], ['Sold + returned', '265 cases'], ['Missing stock', '12 cases', 'error'], ['Cash due', 'KES 278,500'], ['Cash in', 'KES 276,700'], ['Short', 'KES 1,800', 'error']] },
  { id: 'R-01 · KCD-104', tone: 'warning' as const, status: 'Minor variance', who: 'Peter Mwangi · route ended early at 13:40',
    rows: [['Loaded', '220 cases'], ['Sold + returned', '219 cases'], ['Missing stock', '1 case', 'warning'], ['Cash due', 'KES 195,670'], ['Cash in', 'KES 195,270'], ['Short', 'KES 400', 'warning']] },
  { id: 'R-02 · KCB-552', tone: 'pending' as const, status: 'Awaiting warehouse count', who: 'Aisha Otieno · back at Ruaraka 18:40',
    rows: [['Loaded', '270 cases'], ['Sold + returned', '270 sold · count due'], ['Cash due', 'KES 210,300'], ['Cash in', 'KES 210,300']] },
];
export const BALANCED = [
  ['R-03 · KDA-219 · John Kamau', '14 shops · 214 in, 214 out · KES 213,900'], ['R-05 · KBZ-330 · Mercy Achieng', '2 not served, 24 returned · KES 171,300'],
  ['R-06 · KBX-118 · Daniel Otieno', '14 shops · 176 in, 176 out · KES 158,200'],
];
