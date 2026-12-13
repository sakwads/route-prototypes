// iPad pages beyond the five journeys: Routes (all 14), Shops (list and shop sheet), Help and Settings.
// Every page follows the same day as the rest of the lead story (Nairobi, Wed 9 Dec).
import { useState } from 'react';
import {
  IconSearch, IconTruck, IconPhone, IconChevronRight, IconBook2, IconRoute, IconWifi, IconChartBar, IconPackage, IconSparkles, IconBuildingStore,
  IconMessageCircle, IconBug, IconDeviceTablet, IconDeviceMobile, IconDeviceWatch, IconLogout, IconChevronDown,
} from '@tabler/icons-react';
import { go, haptic, setTheme, useTheme } from '../lib/store';
import { AiNote, Badge, Button, Card, Chip, KV, Meter, Segmented, cx, type Tone } from '../lib/ui';
import { leadStore, type LeadState } from './leadParts';
import { IpadSheet, Avatar, r03Driver } from './regionShared';

type Phase = LeadState['phase'];
const PRE = (p: Phase) => p === 'dispatch' || p === 'loadout';

// ---------- Routes ----------
// [id, truck, driver, shops, load %, area]
export const ROUTES14: Array<[string, string, string, number, number, string]> = [
  ['R-01', 'KCD-104', 'Peter Mwangi', 18, 92, 'Kasarani · Roysambu'], ['R-02', 'KCB-552', 'Aisha Otieno', 16, 85, 'Githurai'], ['R-03', 'KDA-219', 'David Njoroge', 14, 78, 'Kahawa · Mombasa Rd'],
  ['R-04', 'KDC-407', 'Grace Wanjiru', 15, 81, 'Kasarani · Mwiki'], ['R-05', 'KBZ-330', 'Mercy Achieng', 15, 84, 'Ngong Rd · Karen'], ['R-06', 'KBX-118', 'Daniel Otieno', 14, 62, 'Ngara · Eastleigh'],
  ['R-07', 'KCG-341', 'Joseph Kariuki', 16, 92, 'Thika Rd · Zimmerman'], ['R-08', 'KCH-452', 'Hassan Ali', 18, 88, 'Embakasi'], ['R-09', 'KCK-207', 'Samuel Kiprono', 15, 86, 'Westlands'],
  ['R-10', 'KCF-118', 'Ruth Achieng', 14, 80, 'Kilimani'], ['R-11', 'KCE-310', 'Paul Kimani', 16, 100, 'Industrial Area'], ['R-12', 'KCL-226', 'Faith Wambui', 14, 83, 'Kayole'],
  ['R-13', 'KCM-409', 'Dennis Owino', 13, 79, 'Donholm'], ['R-14', 'KCN-115', 'Ann Mutua', 14, 77, 'Lang’ata'],
];
// Shops done per route, by moment of the day (totals 96, 134, 148, 176; all done at the close except 3 not served).
const DONE: Partial<Record<Phase, number[]>> = {
  live: [8, 7, 7, 8, 7, 8, 7, 6, 8, 7, 8, 7, 5, 3], breakdown: [13, 11, 9, 11, 9, 9, 9, 8, 10, 9, 10, 9, 8, 9],
  rain: [13, 12, 10, 13, 10, 10, 10, 9, 11, 10, 11, 10, 9, 10], fresh: [13, 15, 11, 15, 12, 12, 13, 13, 14, 13, 13, 12, 10, 10],
};
export type RouteRow = { id: string; truck: string; driver: string; shops: number; load: number; area: string; done: number; status: [string, Tone]; attention: boolean };
export function routeRows(s: LeadState): RouteRow[] {
  return ROUTES14.map(([id, truck, drv, shopsBase, load, area], i) => {
    const driver = id === 'R-03' && s.driverAssigned ? r03Driver() : drv;
    const split = s.split && s.phase !== 'live' && !PRE(s.phase);
    const shops = split && id === 'R-02' ? 18 : split && id === 'R-04' ? 18 : shopsBase;
    let status: [string, Tone] = ['On route', 'info'];
    let done = DONE[s.phase]?.[i] ?? (s.phase === 'recon' ? shops - (id === 'R-05' ? 2 : id === 'R-01' ? 5 : 0) : 0);
    if (PRE(s.phase)) status = id === 'R-03' && !s.driverAssigned ? ['No driver', 'warning'] : s.planApproved ? ['Approved', 'success'] : ['Proposed', 'draft'];
    else if (s.phase === 'recon') status = id === 'R-02' ? ['Awaiting count', 'pending'] : s.signed || (id !== 'R-01' && id !== 'R-04') ? ['Signed off', 'success'] : id === 'R-04' ? (s.r04Resolved ? ['Resolved', 'success'] : ['Discrepancy', 'error']) : (s.r01Accepted ? ['Accepted', 'success'] : ['Minor variance', 'warning']);
    else if (id === 'R-01') status = s.phase === 'live' ? (s.reroute ? ['On route', 'info'] : ['Delayed · traffic', 'warning']) : s.phase === 'breakdown' ? ['Breakdown 12:31', 'error'] : ['Back at base', 'neutral'];
    else if (id === 'R-08' && s.phase === 'live') status = ['Delayed · 12 min', 'warning'];
    else if (id === 'R-13' && s.phase === 'live') status = ['Delayed · 9 min', 'warning'];
    else if (id === 'R-04' && s.phase === 'rain' && !s.rainOk) status = ['Delayed · rain', 'warning'];
    else if (id === 'R-03' && s.phase === 'fresh') status = s.variant === 'syncing' ? ['Syncing 4 of 6', 'info'] : s.variant ? ['On route', 'info'] : ['No signal · 15:13', 'neutral'];
    else if (id === 'R-05' && s.phase === 'fresh' && s.variant === 'nosignal') status = ['No signal · 16:02', 'neutral'];
    if (id === 'R-01' && s.phase === 'recon') done = 13;
    return { id, truck, driver, shops, load, area, done, status, attention: ['warning', 'error'].includes(status[1]) };
  });
}

export function RoutesBody() {
  const s = leadStore.use();
  const [filter, setFilter] = useState('All');
  const rows = routeRows(s);
  const shown = rows.filter(r => filter === 'All' || (filter === 'Needs attention' ? r.attention : !r.attention));
  const pre = PRE(s.phase);
  const done = rows.reduce((a, r) => a + r.done, 0), total = rows.reduce((a, r) => a + r.shops, 0);
  const open = (id: string) => { haptic(); leadStore.set({ sheet: id === 'R-01' ? 'trucksheet' : 'route-' + id }); };
  return <>
    <div className="kpi-row">{([['Routes', '14'], [pre ? 'Shops planned' : 'Shops visited', pre ? `${total} of 220` : `${done} of ${total}`], ['Average load', '84%'], ['Need attention', String(rows.filter(r => r.attention).length)]] as Array<[string, string]>).map(([k, v]) => <Card key={k} className="kpi"><span className="t-small t-secondary">{k}</span><b className="t-kpi-s">{v}</b></Card>)}</div>
    <div className="row between center"><Segmented label="Filter routes" options={['All', 'Needs attention', 'On plan']} value={filter} onChange={setFilter} /><span className="t-cap t-secondary">{shown.length} of 14 shown · tap a route for its sheet</span></div>
    <table className="table routes-table">
      <thead><tr><th>Route</th><th>Truck</th><th>Driver</th><th>Area</th><th className="num">{pre ? 'Shops' : 'Done'}</th><th>Progress</th><th className="num">Load</th><th>Status</th><th><span className="sr-only">Open</span></th></tr></thead>
      <tbody>{shown.map(r => (
        <tr key={r.id} className="tr-btn" tabIndex={0} onClick={() => open(r.id)} onKeyDown={e => { if (e.key === 'Enter') open(r.id); }}>
          <td className="mono">{r.id}</td><td className="mono">{r.truck}</td><td>{r.driver}</td><td className="t-secondary">{r.area}</td>
          <td className="mono num">{pre ? r.shops : `${r.done}/${r.shops}`}</td>
          <td><span className="mini-bar"><i style={{ width: (pre ? 0 : (r.done / r.shops) * 100) + '%' }} /></span></td>
          <td className="mono num">{r.load}%</td><td><Badge tone={r.status[1]}>{r.status[0]}</Badge></td><td><IconChevronRight size={16} className="t-secondary" /></td>
        </tr>
      ))}</tbody>
    </table>
  </>;
}

export function RouteSheet({ id }: { id: string }) {
  const s = leadStore.use();
  const r = routeRows(s).find(x => x.id === id)!;
  const pre = PRE(s.phase);
  const pct = pre ? 0 : Math.round((r.done / r.shops) * 100);
  const salesK = Math.round((r.done / r.shops) * (120 + r.shops * 9));
  return (
    <IpadSheet title={`${r.truck} · ${r.id}`} sub={`${r.driver} · ${r.area} · departs Ruaraka 07:00`}
      footer={<><Button icon={<IconPhone size={16} />}>Call driver</Button><Button onClick={() => { leadStore.set({ sheet: '' }); go(pre ? 'dispatch-map' : 'live'); }}>Show on map</Button></>}>
      <div className="row gap-8 wrap"><Badge tone={r.status[1]}>{r.status[0]}</Badge>{id === 'R-11' && pre && <Chip>Split into R-11a and R-11b</Chip>}{id === 'R-07' && pre && <Chip>Truck swapped from KCJ-118</Chip>}</div>
      <div className="stat-tiles">
        {([['Shops', pre ? String(r.shops) : `${r.done} of ${r.shops}`, pre ? 'planned today' : `${pct}% of the route`], ['Load', `${r.load}%`, id === 'R-11' ? '118% before the split' : 'of truck capacity'],
          ['Windows', pre ? `${r.shops} of ${r.shops} met` : r.status[1] === 'warning' ? '1 at risk' : 'All met', 'hard rule'], ['Sales', pre ? '—' : `KES ${salesK}K`, pre ? 'starts at the first stop' : 'cash and mobile money'],
          ['Driver', r.driver, id === 'R-03' && s.driverAssigned ? 'assigned at 05:10 · David Njoroge off sick' : 'licence and hours checked'], ['Area', r.area, 'Nairobi region']] as Array<[string, string, string]>).map(([k, v, sub]) =>
          <div key={k} className="stat-tile"><span className="t-cap t-secondary">{k}</span><b>{v}</b><span className="t-cap t-secondary">{sub}</span></div>)}
      </div>
      {!pre && <><div className="row between"><span className="t-small">Shops done</span><b className="mono">{r.done} of {r.shops}</b></div><Meter value={pct} label="Shops done" /></>}
      <h3 className="t-h4">Today</h3>
      <div className="activity">
        {([['05:01', 'Planned by the routing agent', `${r.shops} shops · ${r.load}% load`], ...(s.planApproved || !pre ? [['05:12', 'Approved by Jane Wanjiku', 'Sent to the driver']] : []),
          ...(!pre ? [['07:04', 'Left Ruaraka', 'Load matched the plan'], ['10:34', `${r.done} shops done by now`, r.status[0]]] : [])] as Array<[string, string, string]>).map(([t, a, b]) => (
          <div key={t + a} className="act-row"><span className="mono-s t-secondary">{t}</span><span className="act-dot" aria-hidden /><span><b className="t-label">{a}</b><span className="t-cap t-secondary block">{b}</span></span></div>))}
      </div>
    </IpadSheet>
  );
}

// ---------- Shops ----------
type Shop = { name: string; seg: 'Large' | 'Medium' | 'Small'; route: string; stop: number; window: string; pays: string; cases: number; owner: string; open: string };
export const SHOPS: Shop[] = [
  { name: 'Ruaraka Corner Shop', seg: 'Small', route: 'R-01', stop: 1, window: 'Any time', pays: 'M-Pesa', cases: 6, owner: 'Mary Wairimu', open: '06:30–20:00, closed Sun' },
  { name: 'Kasarani Mini Mart', seg: 'Medium', route: 'R-01', stop: 2, window: '06:00–08:00', pays: 'M-Pesa', cases: 10, owner: 'Joseph Mutua', open: '06:00–21:00' },
  { name: 'Kahawa Sukari Duka', seg: 'Small', route: 'R-01', stop: 3, window: 'Any time', pays: 'Cash', cases: 6, owner: 'Esther Njeri', open: '07:00–20:00' },
  { name: 'Zimmerman Supplies', seg: 'Medium', route: 'R-01', stop: 4, window: 'Any time', pays: 'M-Pesa', cases: 12, owner: 'Kevin Otieno', open: '07:00–19:30' },
  { name: 'Mwiki Stores', seg: 'Medium', route: 'R-01', stop: 5, window: 'Any time', pays: 'Airtel Money', cases: 8, owner: 'Lucy Mwende', open: '06:30–20:00' },
  { name: 'Roysambu Kiosk', seg: 'Small', route: 'R-01', stop: 6, window: 'Any time', pays: 'Cash', cases: 14, owner: 'James Kariuki', open: 'Often closed mornings this month' },
  { name: 'Githurai 45 Traders', seg: 'Large', route: 'R-01', stop: 7, window: 'Any time', pays: 'M-Pesa', cases: 10, owner: 'Ahmed Yusuf', open: '06:00–22:00' },
  { name: 'Kamiti Road Mart', seg: 'Medium', route: 'R-01', stop: 8, window: 'Any time', pays: 'M-Pesa', cases: 6, owner: 'Rose Achieng', open: '07:00–20:00' },
  { name: 'Zimmerman Mini Mart', seg: 'Small', route: 'R-01', stop: 9, window: '10:00–10:45', pays: 'Cash', cases: 6, owner: 'Paul Njoroge', open: '08:00–20:00' },
  { name: 'Roysambu Fresh', seg: 'Small', route: 'R-01', stop: 10, window: '10:00–16:00', pays: 'Cash', cases: 6, owner: 'Ann Wanjiku', open: '07:30–19:00' },
  { name: 'Githurai Corner Shop', seg: 'Small', route: 'R-01', stop: 11, window: '11:00–14:00', pays: 'M-Pesa', cases: 5, owner: 'Peter Kamau', open: '07:00–20:00' },
  { name: 'Kahawa West Duka', seg: 'Small', route: 'R-01', stop: 12, window: 'Any time', pays: 'M-Pesa', cases: 4, owner: 'Grace Muthoni', open: '06:30–21:00' },
  { name: 'Mwihoko Minimart', seg: 'Medium', route: 'R-01', stop: 13, window: 'Any time', pays: 'M-Pesa', cases: 22, owner: 'Samuel Ndungu', open: '06:00–21:00' },
  { name: 'Kahawa Wendani Shop', seg: 'Medium', route: 'R-01', stop: 14, window: 'Any time', pays: 'Airtel Money', cases: 18, owner: 'Beatrice Atieno', open: '07:00–20:00' },
  { name: 'Kenyatta Road Store', seg: 'Small', route: 'R-01', stop: 15, window: 'Any time', pays: 'Cash', cases: 12, owner: 'Francis Waweru', open: '07:00–19:00' },
  { name: 'Githurai Wholesale', seg: 'Large', route: 'R-01', stop: 16, window: '06:00–14:00', pays: 'M-Pesa', cases: 34, owner: 'Hussein Abdi', open: '06:00–18:00 · moving to a new site' },
  { name: 'Kiwanja Stores', seg: 'Medium', route: 'R-01', stop: 17, window: '14:00–16:00', pays: 'M-Pesa', cases: 15, owner: 'Caroline Wambui', open: '13:00–21:00' },
  { name: 'Kamakis Depot', seg: 'Large', route: 'R-01', stop: 18, window: 'Any time', pays: 'M-Pesa', cases: 26, owner: 'David Kiprop', open: '06:00–20:00' },
  { name: 'Kasarani Duka', seg: 'Medium', route: 'R-04', stop: 6, window: '10:00–16:00', pays: 'Cash', cases: 30, owner: 'Naomi Wangari', open: '07:00–20:00' },
  { name: 'Kahawa Wholesale', seg: 'Large', route: 'R-03', stop: 1, window: '06:00–08:00', pays: 'M-Pesa', cases: 96, owner: 'Ibrahim Hassan', open: '05:30–18:00' },
  { name: 'Ngong Road Traders', seg: 'Medium', route: 'R-05', stop: 13, window: 'Any time', pays: 'M-Pesa', cases: 16, owner: 'Tom Odhiambo', open: 'Closed early on Wednesdays' },
  { name: 'Karen Provision Store', seg: 'Medium', route: 'R-05', stop: 14, window: 'Any time', pays: 'Cash', cases: 8, owner: 'Susan Kerubo', open: '08:00–19:00' },
  { name: 'Mama Njeri Duka', seg: 'Small', route: 'R-05', stop: 0, window: '06:00–08:00', pays: 'Cash', cases: 12, owner: 'Njeri Kamau', open: '06:00–20:00' },
  { name: 'Kasarani Fresh Mart', seg: 'Medium', route: 'R-04', stop: 0, window: '11:00–16:00', pays: 'M-Pesa', cases: 40, owner: 'Collins Mbugua', open: '08:00–21:00' },
];
function shopToday(sh: Shop, s: LeadState): [string, Tone] {
  const p = s.phase, pre = PRE(p);
  if (sh.stop === 0) return ['Held back', 'warning'];
  if (sh.name === 'Kahawa Wholesale') return pre ? (s.shopFixed ? ['Planned · stop 1', 'draft'] : ['Held back', 'warning']) : ['Delivered 06:40', 'success'];
  if (sh.name === 'Roysambu Kiosk' && !pre) return ['Not served · closed', 'error'];
  if (pre) return ['Planned', 'draft'];
  if (sh.route === 'R-01') {
    if (p === 'live') return sh.stop < 9 ? ['Delivered', 'success'] : sh.stop === 9 ? ['Next stop', 'info'] : ['Planned', 'draft'];
    if (sh.stop <= 13) return ['Delivered', 'success'];
    return s.split || p !== 'breakdown' ? ['Handed over', 'info'] : ['Waiting · breakdown', 'error'];
  }
  if (sh.name === 'Kasarani Duka') return p === 'live' && !s.topup ? ['12 cases short', 'warning'] : ['Delivered', 'success'];
  if (sh.name === 'Ngong Road Traders') return p === 'recon' || (p === 'fresh' && s.variant === 'nosignal') ? ['Not served · closed', 'error'] : ['Planned', 'draft'];
  if (sh.name === 'Karen Provision Store') return p === 'recon' ? ['Refused · wrong size', 'error'] : ['Planned', 'draft'];
  return ['Delivered', 'success'];
}
export function ShopsBody() {
  const s = leadStore.use();
  const [seg, setSeg] = useState('All');
  const [q, setQ] = useState('');
  const rows = SHOPS.filter(sh => (seg === 'All' || sh.seg === seg) && (!q || (sh.name + sh.route + sh.owner).toLowerCase().includes(q.toLowerCase())));
  const pre = PRE(s.phase);
  const served = pre ? 0 : s.phase === 'live' ? 96 : s.phase === 'breakdown' ? 134 : s.phase === 'rain' ? 148 : s.phase === 'fresh' ? 176 : 209;
  return <>
    <div className="kpi-row">{([['Shops', '220'], ['On today’s plan', s.shopFixed ? '213' : '212'], ['Held back', s.shopFixed ? '7' : '8'], [pre ? 'Served today' : 'Served so far', pre ? 'From 07:00' : `${served} of 212`]] as Array<[string, string]>).map(([k, v]) => <Card key={k} className="kpi"><span className="t-small t-secondary">{k}</span><b className="t-kpi-s">{v}</b></Card>)}</div>
    <div className="row gap-12 center">
      <label className="side-search shop-search"><IconSearch size={18} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search shops, owners, routes" aria-label="Search shops, owners, routes" /></label>
      <Segmented label="Shop size" options={['All', 'Large', 'Medium', 'Small']} value={seg} onChange={setSeg} />
      <span className="grow" /><span className="t-cap t-secondary">{rows.length} of {SHOPS.length} shown · 220 in the region</span>
    </div>
    <table className="table">
      <thead><tr><th>Shop</th><th>Size</th><th>Route · stop</th><th>Window</th><th>Pays by</th><th className="num">Order</th><th>Today</th><th><span className="sr-only">Open</span></th></tr></thead>
      <tbody>{rows.map(sh => {
        const t = shopToday(sh, s);
        const open = () => { haptic(); leadStore.set({ sheet: 'shop-' + SHOPS.indexOf(sh) }); };
        return (
          <tr key={sh.name} className="tr-btn" tabIndex={0} onClick={open} onKeyDown={e => { if (e.key === 'Enter') open(); }}>
            <td><b className="t-label">{sh.name}</b><span className="t-cap t-secondary block">{sh.owner}</span></td><td>{sh.seg}</td>
            <td className="mono">{sh.stop ? `${sh.route} · ${sh.stop}` : '—'}</td><td className="mono">{sh.window}</td><td>{sh.pays}</td><td className="mono num">{sh.cases} cases</td>
            <td><Badge tone={t[1]}>{t[0]}</Badge></td><td><IconChevronRight size={16} className="t-secondary" /></td>
          </tr>
        );
      })}</tbody>
    </table>
    {rows.length === 0 && <p className="t-small t-secondary">No shop matches “{q}”. Try a route like R-01 or an owner’s name.</p>}
    <Button variant="link">Show the next 196 shops</Button>
  </>;
}
const VISITS = (sh: Shop): Array<[string, string, Tone]> => [
  ['Mon 7 Dec', `${Math.max(2, sh.cases - 2)} cases · on time · ${sh.pays}`, 'success'], ['Fri 4 Dec', `${sh.cases} cases · on time · ${sh.pays}`, 'success'],
  ['Wed 2 Dec', `${sh.cases} cases · 12 min late`, 'warning'], ['Mon 30 Nov', `${Math.max(2, sh.cases - 1)} cases · on time`, 'success'],
];
export function ShopSheet({ i }: { i: number }) {
  const s = leadStore.use();
  const sh = SHOPS[i]; if (!sh) return null;
  const t = shopToday(sh, s);
  return (
    <IpadSheet title={sh.name} sub={`${sh.seg} shop · ${sh.stop ? `${sh.route} stop ${sh.stop}` : `held back from ${sh.route}`} · owner ${sh.owner}`}
      footer={<><Button icon={<IconPhone size={16} />}>Call shop</Button>{sh.stop === 0 ? <Button variant="primary" onClick={() => { leadStore.set({ sheet: sh.name === 'Mama Njeri Duka' ? 'fix-mama' : 'fix-kasarani' }); }}>Fix this shop</Button>
        : <Button onClick={() => { leadStore.set({ sheet: '' }); go(PRE(s.phase) ? 'dispatch-map' : 'live'); }}>Show on map</Button>}</>}>
      <div className="row gap-8 center"><Badge tone={t[1]}>{t[0]}</Badge><span className="t-cap t-secondary">Today · Wed 9 Dec</span></div>
      <div className="stat-tiles">
        {([["Today’s order", `${sh.cases} cases`, '500 ml and 1 L crates'], ['Delivery window', sh.window, sh.window === 'Any time' ? 'no hard window' : 'hard rule'], ['Pays by', sh.pays, 'invoice on delivery'],
          ['Usually open', sh.open.split(',')[0], sh.open.includes(',') ? sh.open.split(', ').slice(1).join(', ') : 'learned from visits'], ['Visits this month', '6', '5 on time'], ['Average order', `${sh.cases + 1} cases`, 'last 8 weeks']] as Array<[string, string, string]>).map(([k, v, sub]) =>
          <div key={k} className="stat-tile"><span className="t-cap t-secondary">{k}</span><b>{v}</b><span className="t-cap t-secondary">{sub}</span></div>)}
      </div>
      <div className="two-col">
        <div className="col gap-8"><h3 className="t-h4">Recent visits</h3>{VISITS(sh).map(([d, txt, tone]) => <div key={d} className="kv"><span><b className="t-label">{d}</b><small>{txt}</small></span><Badge tone={tone}>{tone === 'success' ? 'Delivered' : 'Late'}</Badge></div>)}</div>
        <div className="col gap-8"><h3 className="t-h4">What the routing agent has learned</h3>
          <div className="ai-card"><div className="ai-card-title"><IconSparkles size={18} /><span>Shop pattern</span></div>
            <p className="t-small">{sh.name === 'Roysambu Kiosk' ? 'Closed on 3 of the last 5 morning visits. Plan it after 11:00 or call ahead.' : sh.name === 'Githurai Wholesale' ? 'The owner asked to move to a new site. Drop a pin when the driver confirms it.' : `Orders peak on Mondays. ${sh.window === 'Any time' ? 'Fastest stop between 08:00 and 11:00.' : `Keeps the ${sh.window} window on every visit.`}`}</p>
            <AiNote>AI can make mistakes. Check the pattern before you change the plan.</AiNote></div></div>
      </div>
    </IpadSheet>
  );
}

// ---------- Help ----------
const TOPICS: Array<[typeof IconBook2, string, string, string[]]> = [
  [IconRoute, 'Approving the morning plan', 'Dispatch · 05:00 to 05:20', ['The plan is ready at 05:01. Review the routes that need you, then Approve all.', 'If you do nothing, it auto-approves at 05:20 when every hard rule passes.', 'At 05:15 an open plan is escalated to your deputy, Grace Otieno.']],
  [IconBuildingStore, 'Fixing held-back shops', 'Dispatch · Unassigned shops', ['Tap Fix on a shop to see ranked fixes, best fit first.', 'Each fix shows the new ETA, windows met and extra distance.', 'A window exception breaks a hard rule, so it is logged with your name.']],
  [IconTruck, 'Reroutes and breakdowns', 'Live map', ['Late trucks and breakdowns appear in Needs attention with a best fit.', 'Drivers only see a new route after you approve it.', 'Split manually if none of the ranked plans fit.']],
  [IconWifi, 'Signal and stale data', 'Live map · Fleet signal', ['Live: a ping in the last 60 s. Syncing: 60 s to 5 min. Stale: over 5 min.', 'After 15 min with no signal you are asked to call the driver.', 'Approvals pause while your own data is stale.']],
  [IconChartBar, 'End-of-day reconciliation', 'Reconciliation · from 18:00', ['Each route is checked three ways: stock loaded, sold and returned, and cash.', 'Biggest gaps come first; resolve them, then sign off the balanced routes.', 'Not-served shops do not count against the driver when evidence is complete.']],
  [IconPackage, 'Reading the cargo view', 'Live map · Cargo view', ['Top, left, back and right views show each zone and how full it is.', 'Stacks S1 to S18 sit in unload order, S1 at the rear doors.', 'The view is read-only; load changes go back to the loading crew.']],
];
export function HelpBody() {
  const [openT, setOpenT] = useState('Approving the morning plan');
  const [q, setQ] = useState('');
  const shown = TOPICS.filter(t => !q || (t[1] + t[3].join(' ')).toLowerCase().includes(q.toLowerCase()));
  return <>
    <label className="side-search shop-search wide"><IconSearch size={18} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search help, for example ‘auto-approve’" aria-label="Search help" /></label>
    <div className="t-cols">
      <div className="col gap-12">
        <h2 className="t-h4">Guides</h2>
        {shown.map(([I, title, where, steps]) => {
          const on = openT === title;
          return (
            <div key={title} className={cx('help-card', on && 'on')}>
              <button type="button" className="help-head" aria-expanded={on} onClick={() => { haptic(); setOpenT(on ? '' : title); }}>
                <span className="icon-chip soft"><I size={20} /></span><span className="grow"><b className="t-label">{title}</b><span className="t-cap t-secondary block">{where}</span></span><IconChevronDown size={18} className={cx('chev', on && 'up')} />
              </button>
              {on && <ol className="help-steps">{steps.map(x => <li key={x} className="t-small">{x}</li>)}</ol>}
            </div>
          );
        })}
        {shown.length === 0 && <p className="t-small t-secondary">No guide matches “{q}”.</p>}
      </div>
      <div className="col gap-16">
        <Card><b className="t-label">Operations desk</b><p className="t-small t-secondary">Ruaraka · open 04:30 to 21:00 every day. For anything the board cannot fix.</p>
          <div className="row gap-8 wrap"><Button icon={<IconPhone size={16} />}>Call the desk</Button><Button icon={<IconMessageCircle size={16} />}>Chat</Button></div></Card>
        <Card><b className="t-label">Report a problem</b><p className="t-small t-secondary">Something wrong on the board? Send what you see with a screenshot; it goes to the product team.</p>
          <Button icon={<IconBug size={16} />}>Report a problem</Button></Card>
        <Card><b className="t-label">What’s new</b>
          <div className="kv-list">{([['Heavy rain plans', 'Ranked plans when rain slows routes · 2 Dec'], ['Fleet signal', 'See which trucks are live, syncing or stale · 25 Nov'], ['Cargo views', 'Top, side and back views of every load · 18 Nov']] as Array<[string, string]>).map(([a, b]) =>
            <div key={a} className="kv"><span><b className="t-label">{a}</b><small>{b}</small></span></div>)}</div></Card>
      </div>
    </div>
  </>;
}

// ---------- Settings ----------
function Switch({ label, sub, on, onChange }: { label: string; sub: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="kv switch-row"><span><b className="t-label">{label}</b><small>{sub}</small></span>
      <button type="button" role="switch" aria-checked={on} aria-label={label} className={cx('switch', on && 'on')} onClick={() => { haptic(); onChange(!on); }}><i /></button></div>
  );
}
export function SettingsBody() {
  const theme = useTheme();
  const [sw, setSw] = useState({ phone: true, watch: true, brief: true, quiet: true, auto: true, escalate: true, smallReroutes: false, sms: true });
  const flip = (k: keyof typeof sw) => (v: boolean) => setSw({ ...sw, [k]: v });
  return (
    <div className="t-cols settings">
      <div className="col gap-16">
        <Card>
          <div className="row gap-12 center"><Avatar n="Jane Wanjiku" on /><span><b className="t-h4">Jane Wanjiku</b><span className="t-cap t-secondary block">Region lead · Nairobi · Ruaraka warehouse</span></span></div>
          <div className="kv-list"><KV k="Deputy" v="Grace Otieno" /><KV k="Region" v="Nairobi · 14 routes · 220 shops" /><KV k="Working hours" v="04:30–19:00, Mon to Sat" /></div>
        </Card>
        <Card><b className="t-label">Notifications</b>
          <Switch label="Decisions on iPhone" sub="Late trucks, breakdowns, stock-outs and sign-offs" on={sw.phone} onChange={flip('phone')} />
          <Switch label="Decisions on Apple Watch" sub="Short Look with Approve and Open on iPhone" on={sw.watch} onChange={flip('watch')} />
          <Switch label="Plan ready at 05:01" sub="Lock Screen notification and a Live Activity" on={sw.brief} onChange={flip('brief')} />
          <Switch label="Quiet hours 21:00–04:30" sub="Only breakdowns and safety alerts come through" on={sw.quiet} onChange={flip('quiet')} />
        </Card>
        <Card><b className="t-label">Appearance</b><p className="t-cap t-secondary">Applies to this iPad.</p>
          <Segmented label="Appearance" options={['Light', 'Dark', 'System']} value={theme === 'light' ? 'Light' : theme === 'dark' ? 'Dark' : 'System'} onChange={v => setTheme(v.toLowerCase() as 'light' | 'dark' | 'system')} /></Card>
      </div>
      <div className="col gap-16">
        <Card><b className="t-label">Approval rules</b><p className="t-cap t-secondary">Hard rules (windows, licences, hours, capacity) always run. These choose what happens around them.</p>
          <Switch label="Auto-approve at 05:20" sub="Only when every hard rule passes" on={sw.auto} onChange={flip('auto')} />
          <Switch label="Escalate at 05:15" sub="Send an open plan to Grace Otieno" on={sw.escalate} onChange={flip('escalate')} />
          <Switch label="Approve small reroutes for me" sub="Under 3 km and every window still met" on={sw.smallReroutes} onChange={flip('smallReroutes')} />
          <Switch label="Tell shops new ETAs by SMS" sub="When a window is at risk" on={sw.sms} onChange={flip('sms')} />
        </Card>
        <Card><b className="t-label">Signed in on</b>
          <div className="kv-list">{([[IconDeviceTablet, 'iPad Pro 13″', 'This iPad'], [IconDeviceMobile, 'iPhone 18 Pro', 'Active 2 min ago'], [IconDeviceWatch, 'Apple Watch Ultra 3', 'Active 2 min ago']] as Array<[typeof IconDeviceTablet, string, string]>).map(([I, d, a]) =>
            <div key={d} className="kv"><span className="row gap-8 center"><I size={18} />{d}</span><span className="t-cap t-secondary">{a}</span></div>)}</div>
          <Button icon={<IconLogout size={16} />}>Sign out of this iPad</Button></Card>
        <Card><b className="t-label">About</b><div className="kv-list"><KV k="Version" v="RouTe 2.4 (prototype)" /><KV k="Data" v="Live over SSE · as of the story time" /></div>
          <Button variant="link" onClick={() => go('help')}>Open Help</Button></Card>
      </div>
    </div>
  );
}
