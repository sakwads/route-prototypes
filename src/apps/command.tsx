// RouTe Central Command on iPhone Duo. One app, two layouts: the outer display (closed, portrait)
// is the glance; the inner display (open, landscape) is list + detail with an Inspector.
// Chrome follows Apple's Duo layout: 84 pt top toolbar and an 84 pt trailing Vertical Bar.
import { type ReactNode } from 'react';
import {
  IconLayoutDashboard, IconMap, IconTruck, IconCoins, IconBuildingWarehouse, IconSearch, IconCalendar, IconFilter, IconX, IconCheck, IconChevronRight,
  IconAlertTriangle, IconBuildingStore, IconSparkles, IconInfoCircle, IconCalendarPlus,
} from '@tabler/icons-react';
import { createStore, go, useRoute, haptic } from '../lib/store';
import { AiNote, Badge, Button, Card, Chip, KV, Meter, Row, Segmented, cx, useDevice } from '../lib/ui';
import { useClock } from '../shell/Frame';

const initial = { region: '' as '' | 'Mombasa' | 'Nairobi', sheet: '' as '' | 'held' | 'transfer' | 'truck', costs: 'Fuel', transfer: false, thuRun: false, between: false, fleet: 'By hour', msg: false };
export const commandStore = createStore('command', initial);
export const commandRoutes = ['overview', 'regions', 'fleet', 'costs', 'stock'];
const close = () => commandStore.set({ sheet: '', region: '' });

const TABS = [['Overview', IconLayoutDashboard, 'overview'], ['Regions', IconMap, 'regions'], ['Fleet', IconTruck, 'fleet'], ['Costs', IconCoins, 'costs'], ['Stock', IconBuildingWarehouse, 'stock']] as const;

function Shell({ tab, title, subtitle, children, overlay, inspector }: { tab: string; title: string; subtitle: string; children: ReactNode; overlay?: ReactNode; inspector?: ReactNode }) {
  useClock('18:50');
  const { device } = useDevice();
  const outer = device.layout === 'phone';
  const docked = !outer && !!inspector;
  return (
    <div className={cx('d-screen', docked && 'has-inspector')}>
      <header className="duo-toolbar"><h1>{title}</h1><p>{subtitle}</p></header>
      <main className={cx('duo-content', outer ? 'outer' : 'inner')}>{children}</main>
      <div className="duo-vbar" aria-label="Vertical bar">
        <div className="glass duo-group" style={{ top: outer ? 169 : 119 }}>
          <button type="button" aria-label="Search"><IconSearch size={24} /></button>
          <button type="button" aria-label="Date"><IconCalendar size={24} /></button>
          <button type="button" aria-label="Filter"><IconFilter size={24} /></button>
        </div>
        <nav className="glass duo-tabs" style={{ top: outer ? 384 : 375 }} aria-label="Main">
          {TABS.map(([label, Icon, route]) => (
            <button key={label} type="button" className={cx(label === tab && 'on')} aria-label={label} aria-current={label === tab ? 'page' : undefined} title={label}
              onClick={() => { haptic(); commandStore.set({ sheet: '', region: '' }); go(route); }}><Icon size={24} stroke={2} /></button>
          ))}
        </nav>
      </div>
      {docked && inspector}
      {overlay}
    </div>
  );
}

// Inner display: tasks open in the Inspector. On iPhone Duo, fully open, SwiftUI's .inspector is a docked trailing
// column, not a floating panel: from just right of the fold (x 586) to the display edge, full height, square, no shadow,
// nothing dimmed. Its flat background runs under the vertical bar; its own content is 281 wide.
function Inspector({ title, confirm, onConfirm, children }: { title: string; confirm?: string; onConfirm?: () => void; children: ReactNode }) {
  return (
    <aside className="duo-inspector" role="complementary" aria-label={title}>
      <header><button type="button" className="glass ios-round r48" aria-label="Close" onClick={close}><IconX size={24} /></button><h2>{title}</h2>
        {confirm && <button type="button" className="ios-round r48 prominent" aria-label={confirm} title={confirm} onClick={() => { haptic(20); onConfirm?.(); }}><IconCheck size={24} stroke={2.6} /></button>}</header>
      <div className="duo-inspector-body">{children}</div>
    </aside>
  );
}
// Outer display: Apple's sheet, 450 × 356 anchored 8 pt from the sides and bottom, with its own bar:
// Close on top, the action under it.
function DuoSheet({ title, action, actionLabel, onAction, children }: { title: string; action?: ReactNode; actionLabel?: string; onAction?: () => void; children: ReactNode }) {
  return (
    <div className="duo-overlay" onClick={close}>
      <section className="glass-panel duo-sheet" role="dialog" aria-modal="true" aria-label={title} onClick={e => e.stopPropagation()}>
        <span className="ios-grabber" aria-hidden />
        <div className="duo-sheet-main"><h2>{title}</h2><div className="duo-sheet-body">{children}</div></div>
        <div className="duo-sheet-bar">
          <button type="button" className="glass ios-round r48" aria-label="Close" onClick={close}><IconX size={24} /></button>
          {action && <button type="button" className="ios-round r48 prominent" aria-label={actionLabel} title={actionLabel} onClick={() => { haptic(20); onAction?.(); }}>{action}</button>}
        </div>
      </section>
    </div>
  );
}

const REGIONS = [
  { name: 'Nairobi', tone: 'success' as const, state: 'Above target', trucks: '14 trucks · 11 of 14 on time', sales: 'KES 2.31M', pct: '110% of target', gap: '+10%', open: '2 open', lead: 'Jane Wanjiku · 11 of 14 · 1 away', short: '11 of 14 · 1 away' },
  { name: 'Mombasa', tone: 'warning' as const, state: 'Late at port', trucks: '13 trucks · 9 of 13 on time', sales: 'KES 1.96M', pct: '103% of target', gap: '+3%', open: '1 open', lead: 'Hassan Mwinyi · 9 of 13 · +1 held', short: '9 of 13 · +1 held' },
  { name: 'Kisumu', tone: 'warning' as const, state: 'Below target', trucks: '12 trucks · 10 of 12 on time', sales: 'KES 1.38M', pct: '92% of target', gap: '−8%', open: '2 open', lead: 'Brenda Atieno · 10 of 12 on time', short: '10 of 12 on time' },
  { name: 'Nakuru', tone: 'warning' as const, state: 'Below target', trucks: '11 trucks · 11 of 11 on time', sales: 'KES 1.12M', pct: '93% of target', gap: '−7%', open: 'None', lead: 'Samuel Kiprono · 11 of 11 on time', short: '11 of 11 on time' },
  { name: 'Eldoret', tone: 'success' as const, state: 'Above target', trucks: '11 trucks · 11 of 11 on time', sales: 'KES 0.94M', pct: '104% of target', gap: '+4%', open: 'None', lead: 'Faith Chebet · 11 of 11 on time', short: '11 of 11 on time' },
];
const GAP_ORDER = ['Kisumu', 'Nakuru', 'Mombasa', 'Eldoret', 'Nairobi'];
const truckChip = <span className="icon-chip accent"><IconTruck size={20} /></span>;

// ---------- Overview ----------
function Attention({ outer }: { outer?: boolean }) {
  const s = commandStore.use();
  return (
    <Card>
      <div className="row between center"><h2 className="t-h4">Needs attention</h2><span className="t-cap t-secondary">{s.transfer ? '1 open' : '2 open'}</span></div>
      <div className="attn">
        <div className="attn-row">
          <span className={cx('icon-chip', s.transfer ? 'soft' : 'tone-warning')}>{s.transfer ? <IconCheck size={18} /> : <IconBuildingStore size={18} />}</span>
          <div className="grow"><b className="t-label">{s.transfer ? 'Ruaraka covered by 05:30' : 'Ruaraka is low on 500 ml crates'}</b>
            <p className="t-cap t-secondary">{s.transfer ? '800 cases from Nakuru · 21:00 → 23:40 · approved by you' : 'Tomorrow needs 1,120 cases · 340 in stock · 18:44'}</p>
            {!s.transfer && <Button size="sm" onClick={() => go('stock')}>Plan transfer</Button>}</div>
          {!s.transfer && <span className="t-cap t-secondary">New</span>}
        </div>
        {outer ? <p className="t-cap t-secondary attn-foot">Also open: Mombasa trucks idle at the port (seen)</p> : (
          <div className="attn-row">
            <span className="icon-chip tone-warning"><IconAlertTriangle size={18} /></span>
            <div className="grow"><b className="t-label">Mombasa trucks idle 11:00–13:00 at the port</b><p className="t-cap t-secondary">6 trucks · 2.4 h idle each · 9 shops not served</p>
              <Button size="sm" variant="link" onClick={() => go('fleet')}>See utilisation</Button></div>
          </div>
        )}
      </div>
    </Card>
  );
}
function SalesHero({ meter }: { meter?: boolean }) {
  return (
    <Card>
      <div className="row between center"><span className="t-label">National sales today</span><Badge tone="success" live>Live</Badge></div>
      <b className="t-kpi-l">KES 7.71M</b>
      <p className="t-cap t-secondary">101% of KES 7.60M target · as of 18:50</p>
      {meter && <><div className="row between"><span className="t-small">Sales against target</span><b className="mono">101%</b></div><Meter value={100} label="Sales against target, 101%" /></>}
    </Card>
  );
}
const Tile = ({ k, v }: { k: string; v: string }) => <Card className="kpi"><span className="t-small t-secondary">{k}</span><b className="t-kpi-s">{v}</b></Card>;

function Overview() {
  const outer = useDevice().device.layout === 'phone';
  if (outer) {
    return (
      <Shell tab="Overview" title="Overview" subtitle="Wed 18:50 · 5 regions">
        <SalesHero meter />
        <div className="grid-2"><Tile k="Routes on time" v="52 of 61" /><Tile k="Shops served" v="931 of 948" /></div>
        <Attention outer />
        <p className="unfold-hint"><IconInfoCircle size={16} />Unfold to compare regions and open the charts.</p>
      </Shell>
    );
  }
  return (
    <Shell tab="Overview" title="Overview" subtitle="Wednesday 18:50 · 5 regions · KES 7.71M, 101% of target">
      <div className="pane lead">
        <SalesHero />
        <div className="row between center"><h2 className="t-h4">Regions · sales against target</h2><span className="t-cap t-secondary">5 regions · 61 trucks</span></div>
        <div className="group bordered">
          {REGIONS.map(r => (
            <Row key={r.name} tall chevron lead={truckChip} title={<span className="row gap-8 center">{r.name}<Badge tone={r.tone}>{r.state}</Badge></span>} sub={r.trucks}
              trail={<span className="trail-2"><b className="mono-strong">{r.sales}</b><span className="t-cap t-secondary">{r.pct}</span></span>}
              onClick={() => { commandStore.set({ region: r.name === 'Nairobi' ? 'Nairobi' : r.name === 'Mombasa' ? 'Mombasa' : '', sheet: r.name === 'Mombasa' ? 'held' : '' }); go('regions'); }} />
          ))}
        </div>
      </div>
      <div className="pane trail">
        <div className="grid-2"><Tile k="Routes on time" v="52 of 61" /><Tile k="Fleet use" v="78%" /><Tile k="Fuel · L/100 km" v="18.9" /><Tile k="Shops served" v="931 of 948" /></div>
        <Attention />
      </div>
    </Shell>
  );
}

// ---------- Regions ----------
const LEGS: Array<[string, string, string, 'success' | 'neutral']> = [
  ['Leg 1 · Machakos · Kilele Cash & Carry', 'Nairobi region · Mon 06:00 → 08:10', 'Delivered', 'success'], ['Leg 2 · Voi · Mwanga Mart', 'Handed to Mombasa region · Mon 08:30 → 14:20', 'Delivered', 'success'],
  ['Leg 3 · Mombasa · Pwani Wholesale', 'Mombasa region · Wed 06:00 → 10:30', 'Delivered', 'success'], ['Return · Nairobi warehouse', 'Mombasa to Nairobi region · Thu 14:00 → Fri 16:00', 'Planned', 'neutral'],
];
function HeldTruck({ outer }: { outer?: boolean }) {
  const s = commandStore.use();
  return <>
    <Chip icon={<IconBuildingWarehouse size={16} />}>With Mombasa region until Thu 14:00</Chip>
    <p className="t-small">{outer ? 'Nairobi heavy truck on a large-order trip, day 3 of 5. Back in Nairobi Fri 16:00.' : 'Mombasa lead or deputy, or the national lead or deputy, can dispatch.'}</p>
    <div className="ai-card">
      <div className="ai-card-title"><IconSparkles size={18} /><span>Suggestion</span></div>
      <p className="t-small">{outer ? 'It sits empty until 14:00 and could run the 9 moved Mombasa drops Thu 06:00–12:30. AI can make mistakes; check first.'
        : 'Mombasa moved 9 shops to tomorrow after the port queue. KDK-512 sits empty there until 14:00, so it could run those 9 drops on Thu 06:00–12:30 and still leave on time. AI can make mistakes; check the drops before you plan.'}</p>
    </div>
    {!outer && (s.thuRun ? <Badge tone="success">Thu morning run planned · 06:00–12:30</Badge> : <Button variant="primary" size="lg" block onClick={() => commandStore.set({ thuRun: true })}>Plan Thu morning run</Button>)}
    {outer && s.thuRun && <Badge tone="success">Thu morning run planned · 06:00–12:30</Badge>}
    <Card>
      <div className="row between center gap-8"><b className="t-label">KDK-512 · Large order trip</b><Badge tone="info">On trip</Badge></div>
      <p className="t-cap t-secondary">Day 3 of 5 · back Fri</p>
      <ol className="timeline">{LEGS.map(l => <li key={l[0]} className={l[3] === 'neutral' ? 'planned' : ''}><div className="grow"><b className="t-small">{l[0]}</b><p className="t-cap t-secondary">{l[1]}</p></div><Badge tone={l[3]}>{l[2]}</Badge></li>)}</ol>
    </Card>
    <p className="t-cap t-secondary">Can dispatch: the holding region’s lead or deputy, or the national lead or deputy.</p>
  </>;
}
const NODES: Array<[string, string, string, number, number]> = [
  ['Eldoret', '11 trucks', 'All at base', 60, 0], ['Kisumu', '12 trucks', 'Data as of 18:41', 0, 76], ['Nakuru', '11 trucks', '500 ml: 2,160 cases', 170, 110],
  ['Nairobi', '14 trucks', 'Ruaraka: 340 cases', 200, 240], ['Mombasa', '13 trucks', '+1 held · KDK-512', 230, 410],
];
function Network() {
  const s = commandStore.use();
  return (
    <Card>
      <div><h2 className="t-h4">Trucks and stock moving between regions</h2><p className="t-cap t-secondary">Wednesday 18:50. Regions sit roughly where they are on the map; arrows show who holds what and where stock is going.</p></div>
      <div className="row gap-16 t-cap wrap"><span className="row gap-4 center"><i className="net-key held" />Truck held by another region</span><span className="row gap-4 center"><i className="net-key stock" />Stock transfer</span></div>
      <div className="net" role="img" aria-label="Schematic of five regions. Truck KDK-512 from Nairobi is held by Mombasa until Thursday 14:00. A stock transfer of 800 cases runs from Nakuru to Ruaraka in Nairobi, 21:00 to 23:40.">
        <svg viewBox="0 0 388 480" preserveAspectRatio="xMinYMin meet" width="388" height="480" aria-hidden>
          <defs>{['held', 'stock'].map(k => <marker key={k} id={'ah-' + k} className={k} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 8 4 0 8z" /></marker>)}</defs>
          <path className="held" d="M278 298 L300 404" markerEnd="url(#ah-held)" /><path className="stock" d="M248 168 L270 236" markerEnd="url(#ah-stock)" />
        </svg>
        {NODES.map(([n, t, sub, x, y]) => <div key={n} className={cx('net-node', (n === 'Nairobi' || n === 'Mombasa' || n === 'Nakuru') && 'on')} style={{ left: x, top: y }}><b className="t-label">{n} · {t}</b><span className="t-cap">{n === 'Nairobi' && s.transfer ? 'Ruaraka: 1,140 cases from 23:40' : sub}</span></div>)}
        <span className="net-tag mono-s" style={{ left: 56, top: 192 }}>800 cases · 21:00 → 23:40</span><span className="net-tag mono-s" style={{ left: 60, top: 340 }}>KDK-512 · held until Thu 14:00</span>
      </div>
    </Card>
  );
}
function Regions() {
  const s = commandStore.use();
  const outer = useDevice().device.layout === 'phone';
  const rows = GAP_ORDER.map(n => REGIONS.find(r => r.name === n)!);
  const pick = (name: string) => commandStore.set(name === 'Mombasa' ? { region: 'Mombasa', sheet: 'held', between: s.between } : name === 'Nairobi' && !outer ? { region: 'Nairobi', sheet: '' } : { region: '', sheet: '' });
  const list = (
    <div className="group bordered">
      {rows.map(r => (
        <Row key={r.name} tall chevron lead={truckChip} selected={!outer && (s.region === r.name || (r.name === 'Mombasa' && s.sheet === 'held'))} title={<span className="row gap-8 center">{r.name}<Badge tone={r.open === 'None' ? 'success' : 'warning'}>{r.open}</Badge></span>}
          sub={outer ? r.short : r.lead} trail={<span className="trail-2"><b className="mono-strong">{r.sales}</b><span className="t-cap t-secondary">{r.gap}{outer ? '' : ' to target'}</span></span>}
          onClick={() => pick(r.name)} />
      ))}
    </div>
  );
  if (outer) {
    return (
      <Shell tab="Regions" title="Regions" subtitle="Wed 18:50 · 5 regions"
        overlay={s.sheet === 'held' && <DuoSheet title="KDK-512 · held by Mombasa" action={s.thuRun ? undefined : <IconCalendarPlus size={24} />} actionLabel="Plan Thu morning run" onAction={() => commandStore.set({ thuRun: true })}><HeldTruck outer /></DuoSheet>}>
        <div><h2 className="t-h4">Biggest gap first</h2><p className="t-cap t-secondary">Gap to target · as of 18:50</p></div>
        {list}
        <p className="unfold-hint"><IconInfoCircle size={16} />Unfold to see a region’s end of day beside the list.</p>
      </Shell>
    );
  }
  return (
    <Shell tab="Regions" title="Regions" subtitle={s.region === 'Nairobi' ? 'Nairobi · read-only · as of 18:50' : 'Wednesday 18:50 · 5 regions · 61 trucks'}
      inspector={s.sheet === 'held' && <Inspector title="KDK-512"><HeldTruck /></Inspector>}>
      <div className="pane lead">
        {s.between ? <Network /> : <>
        <div><h2 className="t-h4">Biggest gap first</h2><p className="t-cap t-secondary">Wednesday, as of 18:50. Tap a region to see it read-only.</p></div>
        {list}
        <p className="t-cap t-secondary">All regions: KES 7.71M of KES 7.60M (101%) · 61 trucks. KDK-512 belongs to Nairobi and is held by Mombasa until Thu 14:00.</p></>}
      </div>
      <div className="pane trail">
        {s.between ? <>
          <div className="row between center"><h2 className="t-h4">Between regions</h2><Button size="sm" variant="link" onClick={() => commandStore.set({ between: false })}>Back to the list</Button></div>
          <Card onClick={() => pick('Mombasa')}>
            <div className="row between center gap-8"><b className="mono-strong">KDK-512 · Nairobi → Mombasa</b><Badge tone="pending">Held</Badge></div>
            <p className="t-cap t-secondary">Large-order trip, day 3 of 5. Mombasa dispatches it until Thu 14:00; back in Nairobi Fri 16:00.</p>
          </Card>
          <Card onClick={() => { commandStore.set({ between: false }); go('stock'); }}>
            <div className="row between center gap-8"><b className="mono-strong">500 ml crates · Nakuru → Ruaraka</b><Badge tone={s.transfer ? 'success' : 'pending'}>{s.transfer ? 'Approved' : 'Waiting for approval'}</Badge></div>
            <p className="t-cap t-secondary">800 cases leave Nakuru at 21:00 and reach Ruaraka at 23:40. That covers all 14 Nairobi routes tomorrow.</p>
          </Card>
        </> : s.region === 'Nairobi' ? <>
          <Card>
            <div className="row between center gap-8"><h2 className="t-h4">Nairobi end of day</h2><Chip>Read-only</Chip></div>
            <p className="t-cap t-secondary">Jane Wanjiku · Ruaraka warehouse</p>
            <p className="t-small">You are viewing Nairobi as national lead. Sign-off stays with Jane Wanjiku. Signed off 18:47; as of 18:50.</p>
            <div className="kv-list"><KV k="Routes signed off" v="13 of 14" /><KV k="Sales today" v="KES 2.31M" /><KV k="Cash short" v="KES 400" /><KV k="Stock missing" v="13 cases" /><KV k="Shops not served" v="3 of 212" /></div>
          </Card>
          <Card>
            <div className="row between center"><h3 className="t-label">Waiting (1)</h3><span className="t-cap t-secondary">Back at Ruaraka 18:40</span></div>
            <div className="row between center gap-8"><b className="mono-strong">R-02 · KCB-552</b></div><Badge tone="pending">Awaiting warehouse count</Badge>
            <div className="kv-list"><KV k="Loaded" v="270 cases" /><KV k="Sold + returned" v="270 · count due" /><KV k="Cash due" v="KES 210,300" /><KV k="Cash in" v="KES 210,300" /></div>
          </Card>
          <Card>
            <div className="row between center"><h3 className="t-label">Signed off (13)</h3><span className="t-cap t-secondary">by Jane Wanjiku · 18:47</span></div>
            <div className="kv-list"><KV k="R-04 · KDC-407" v="Resolved 18:38" /><KV k="R-01 · KCD-104" v="Accepted 18:40" /><KV k="R-03 · KDA-219" v="KES 213,900" /></div>
          </Card>
        </> : <>
          <Card>
            <h2 className="t-h4">All regions</h2>
            <div className="kv-list"><KV k="Sales" v="KES 7.71M · 101%" /><KV k="Routes on time" v="52 of 61" /><KV k="Shops served" v="931 of 948" /><KV k="Trucks" v="61" /></div>
          </Card>
          <Card onClick={() => pick('Mombasa')}>
            <div className="row between center gap-8"><h3 className="t-label">Between regions</h3><Badge tone="pending">Held</Badge></div>
            <b className="mono-strong">KDK-512 · Nairobi → Mombasa</b>
            <p className="t-cap t-secondary">Large-order trip, day 3 of 5. Mombasa dispatches it until Thu 14:00; back in Nairobi Fri 16:00.</p>
          </Card>
          <Button onClick={() => commandStore.set({ between: true, region: '', sheet: '' })}>Show movements on the map</Button>
        </>}
      </div>
    </Shell>
  );
}

// ---------- Fleet ----------
const HOURS = ['06', '07', '08', '09', '10', '11', '12', '13', '14', '15', '16', '17'];
const HEAT: Array<[string, number, number[]]> = [
  ['Nairobi', 14, [12, 13, 13, 12, 11, 12, 11, 9, 10, 12, 11, 9]], ['Mombasa', 13, [11, 13, 12, 12, 11, 5, 5, 9, 11, 12, 11, 8]],
  ['Kisumu', 12, [10, 11, 11, 10, 10, 9, 9, 10, 10, 10, 9, 8]], ['Nakuru', 11, [10, 11, 11, 11, 10, 9, 9, 10, 10, 10, 9, 7]], ['Eldoret', 11, [9, 10, 10, 10, 10, 9, 9, 9, 9, 9, 9, 6]],
];
const USE: Array<[string, number]> = [['Nairobi', 82], ['Nakuru', 80], ['Eldoret', 79], ['Kisumu', 76], ['Mombasa', 71]];
const IDLE = [['KBT-221 · MSA R-03', 'Kipevu gate · port queue 11:00–13:00', '2.6 h'], ['KBT-308 · MSA R-05', 'Kipevu gate · port queue', '2.5 h'], ['KBQ-114 · MSA R-08', 'Kipevu gate · port queue', '2.4 h'],
  ['KCF-212 · KSM R-07', 'Kibos Rd detour · roadworks, 14 km longer', '1.4 h'], ['KCD-104 · R-01', 'Thika Rd near Roysambu · rerouted 10:36', '0.6 h']];
function FleetSide() {
  return <>
    <Card>
      <div className="row between center"><h2 className="t-h4">Today by region</h2><span className="t-cap t-secondary">target 80%</span></div>
      <div className="bars" role="img" aria-label="Fleet use by region: Nairobi 82%, Nakuru 80%, Eldoret 79%, Kisumu 76%, Mombasa 71%. Target 80%.">
        {USE.map(([n, v]) => <div key={n} className="bar-row"><span className="t-small">{n}</span><span className="bar-track"><i style={{ width: v + '%' }} /><em style={{ left: '80%' }} /></span><b className="mono">{v}%</b></div>)}
      </div>
    </Card>
    <Card>
      <div><h2 className="t-h4">Longest idle today</h2><p className="t-cap t-secondary">Engine on, not moving, over 30 min</p></div>
      <div className="kv-list">{IDLE.map(i => <div key={i[0]} className="kv"><span><b className="mono-strong">{i[0]}</b><small>{i[1]}</small></span><span className="mono">{i[2]}</span></div>)}</div>
    </Card>
  </>;
}
const MSA: Array<[string, string, boolean]> = [['KBT-221', 'R-03', true], ['KBT-308', 'R-05', true], ['KBQ-114', 'R-08', true], ['KBR-417', 'R-01', true], ['KBS-102', 'R-06', true], ['KBV-233', 'R-11', true],
  ['KBT-115', 'R-02', false], ['KBZ-220', 'R-04', false], ['KBR-341', 'R-07', false], ['KBS-219', 'R-09', false], ['KBV-118', 'R-10', false], ['KBX-404', 'R-12', false], ['KBZ-512', 'R-13', false]];
const DAY: Array<[string, string]> = [['06:12', 'Left Mombasa depot, 14 shops on R-03'], ['10:50–13:26', 'Idle at Kipevu gate in the port queue'], ['13:40', 'Back on route, 6 shops left'], ['16:50', 'Back at depot, 13 of 14 shops served']];
function TruckDay() {
  const s = commandStore.use();
  return <>
    <p className="t-small t-secondary">Mombasa · Wednesday</p>
    <div className="row gap-8 center wrap"><Badge tone="warning">Idle 2.6 h</Badge><span className="t-cap t-secondary">Longest idle in the fleet today</span></div>
    <Card><h3 className="t-label">Today</h3><div className="kv-list">{DAY.map(d => <div key={d[0]} className="kv"><span className="mono-s">{d[0]}</span><span className="t-small day-what">{d[1]}</span></div>)}</div></Card>
    <Card><h3 className="t-label">What the queue cost</h3>
      <div className="kv-list">{[['2.6 h', 'Engine on, not moving'], ['7.8 L', 'Fuel burnt while idle, about KES 1,400'], ['−12%', 'R-03 margin today, the worst in the country']].map(c => <div key={c[0]} className="kv"><b className="mono-strong">{c[0]}</b><span className="t-small day-what">{c[1]}</span></div>)}</div></Card>
    <div className="ai-card"><div className="ai-card-title"><IconSparkles size={18} /><span>Pattern</span></div>
      <p className="t-small">Six Mombasa trucks queued at the same gate between 11:00 and 13:00. A booked port slot before 10:00 would avoid it. AI can make mistakes; check the port bookings first.</p></div>
    {s.msg ? <Badge tone="success">Message sent to Hassan Mwinyi</Badge> : <Button variant="primary" size="lg" block onClick={() => commandStore.set({ msg: true })}>Message Hassan Mwinyi</Button>}
  </>;
}
// 06:00–18:00 is 12 hours; one lane = moving, with an unloading band and, for six trucks, the port queue.
const at = (h: number) => ((h - 6) / 12) * 100 + '%';
function Timeline() {
  const s = commandStore.use();
  return (
    <Card>
      <div><h2 className="t-h4">Fleet timeline · Wednesday 06:00–18:00</h2><p className="t-cap t-secondary">Mombasa expanded: 6 of 13 trucks waited at Kipevu gate in the port queue.</p></div>
      <div className="row gap-16 t-cap">{[['moving', 'Moving'], ['unload', 'Unloading'], ['idle', 'Idle']].map(k => <span key={k[0]} className="row gap-4 center"><i className={'lane-key ' + k[0]} />{k[1]}</span>)}</div>
      <div className="lanes">
        <div className="lane axis"><span /><span className="lane-track">{[6, 8, 10, 12, 14, 16, 18].map(h => <em key={h} className="mono-s" style={{ left: at(h) }}>{String(h).padStart(2, '0')}</em>)}</span></div>
        {HEAT.map(([n, fleet, vals]) => <div key={n}>
          <div className="lane sum"><span className="t-cap"><b>{n}</b> {n === 'Mombasa' ? '13 · 6 idle' : fleet}</span><span className="lane-cells">{vals.map((v, i) => <i key={i} className={'mono-s seq-' + Math.min(4, Math.floor((v / fleet) * 5))}>{v}</i>)}</span></div>
          {n === 'Mombasa' && <>{MSA.map(([id, r, idle]) => (
            <button key={id} type="button" className={cx('lane truck', s.sheet === 'truck' && id === 'KBT-221' && 'on')} disabled={id !== 'KBT-221'} aria-label={`${id}, ${r}${idle ? ', idle in the port queue 11:00 to 13:00' : ', on time'}`}
              onClick={() => commandStore.set({ sheet: 'truck' })}>
              <span className="mono-s">{id} <small>{r}</small></span>
              <span className="lane-track"><i className="moving" style={{ left: at(6.2), right: `calc(100% - ${at(16.8)})` }} /><i className="unload" style={{ left: at(8), width: '6%' }} /><i className="unload" style={{ left: at(14.6), width: '7%' }} />
                {idle && <i className="idle" style={{ left: at(id === 'KBT-221' ? 10.83 : 11), width: id === 'KBT-221' ? '21.7%' : '16.6%' }} />}</span>
            </button>))}
            <p className="t-cap t-secondary lane-note">Port queue 11:00–13:00. Idle is hatched as well as coloured. Tap KBT-221 for its day.</p></>}
        </div>)}
      </div>
    </Card>
  );
}
function Fleet() {
  const s = commandStore.use();
  const outer = useDevice().device.layout === 'phone';
  if (outer) return <Shell tab="Fleet" title="Fleet" subtitle="Wed · 78% in use"><FleetSide /></Shell>;
  return (
    <Shell tab="Fleet" title="Fleet" subtitle="Wednesday 06:00–17:00 · 61 trucks · 78% in use">
      <div className="pane lead">
        <Segmented label="Fleet view" options={['By hour', 'Timeline']} value={s.fleet} onChange={v => commandStore.set({ fleet: v, sheet: '' })} />
        {s.fleet === 'Timeline' ? <Timeline /> : <>
        <Card>
          <div><h2 className="t-h4">Fleet use by hour</h2><p className="t-cap t-secondary">Trucks moving or unloading each hour, 06:00–17:00. Shade is the share of that region’s fleet.</p></div>
          <table className="heat">
            <caption className="sr-only">Trucks moving or unloading per hour by region</caption>
            <thead><tr><th />{HOURS.map(h => <th key={h} className="mono-s">{h}</th>)}</tr></thead>
            <tbody>{HEAT.map(([n, fleet, vals]) => (
              <tr key={n}><th className="t-cap">{n}</th>{vals.map((v, i) => { const lvl = Math.min(4, Math.floor((v / fleet) * 5)); return <td key={i} className={'mono-s seq-' + lvl}>{v}</td>; })}</tr>
            ))}
              <tr><th className="t-cap">All · 61</th>{[52, 58, 57, 55, 52, 44, 43, 47, 50, 53, 49, 38].map((v, i) => <td key={i} className="mono-s">{v}</td>)}</tr></tbody>
          </table>
          <div className="heat-legend t-cap t-secondary">{['0–20%', '20–40%', '40–60%', '60–80%', '80–100%'].map((l, i) => <span key={l}><i className={'seq-' + i} />{l}</span>)}</div>
        </Card>
        <Card>
          <b className="t-h4">78% of the fleet in use</b>
          <p className="t-small">06:00–17:00 today. Mombasa dipped to 5 of 13 trucks at 11:00–13:00 while six waited in the Kipevu port queue.</p>
          <Button onClick={() => commandStore.set({ fleet: 'Timeline' })}>Open the fleet timeline</Button>
        </Card></>}
      </div>
      <div className="pane trail">{s.fleet === 'Timeline' && s.sheet === 'truck' ? <><h2 className="t-h3">KBT-221 · MSA R-03</h2><TruckDay /></> : <FleetSide />}</div>
    </Shell>
  );
}

// ---------- Costs ----------
const FUEL: Array<[string, number, number]> = [['Nairobi', 18.6, 18.4], ['Mombasa', 19.4, 18.6], ['Kisumu', 21.4, 18.9], ['Nakuru', 18.2, 18.6], ['Eldoret', 17.9, 18.2]];
const MARGIN: Array<[string, number]> = [['MSA R-03', -12], ['KSM R-07', -6], ['KSM R-02', -2], ['R-01', -1], ['ELD R-04', 4], ['R-02', 6], ['R-03', 11], ['ELD R-01', 14]];
const LOSS = [['MSA R-03 · KBT-221', 'Revenue KES 96,400, cost KES 108,000. 2.6 h in the port queue. Mombasa: move port runs before 10:00.'], ['KSM R-07 · KCF-212', 'Revenue KES 71,200, cost KES 75,500. Kibos Rd detour. Kisumu: re-plan around the roadworks.'],
  ['KSM R-02 · KCF-230', 'Revenue KES 88,900, cost KES 90,700. Overdue service. Kisumu: book the service.'], ['R-01 · KCD-104', 'Revenue KES 195,670, cost KES 197,400. Breakdown, mechanic call-out and two rescue trucks. Nairobi: no action, one-off.']];
const TREND = [20.1, 19.9, 19.6, 19.5, 19.2, 19.0, 18.8, 18.6];
function FuelTrend() {
  const x = (i: number) => 36 + i * 48, y = (v: number) => 12 + ((21 - v) / 5) * 140;
  return (
    <Card>
      <div><h2 className="t-h4">National fuel use is down 8% in 8 weeks</h2><p className="t-cap t-secondary">Litres per 100 km, weekly average, all regions. This week 18.6 against a plan of 18.0.</p></div>
      <svg className="trend" viewBox="0 0 388 190" role="img" aria-label="Weekly fuel use, litres per 100 km, week 41 to week 48: from 20.1 down to 18.6. Plan is 18.0.">
        {[16, 17, 18, 19, 20, 21].map(t => <g key={t}><line className="grid" x1="30" x2="380" y1={y(t)} y2={y(t)} /><text x="4" y={y(t) + 4}>{t}</text></g>)}
        <line className="plan" x1="30" x2="380" y1={y(18)} y2={y(18)} /><text className="lbl" x="318" y={y(18) + 14}>Plan 18.0</text>
        <polyline className="actual" points={TREND.map((v, i) => `${x(i)},${y(v)}`).join(' ')} />
        {TREND.map((v, i) => <circle key={i} className="pt" cx={x(i)} cy={y(v)} r="3.5" />)}
        <text className="lbl" x={x(0) - 10} y={y(20.1) - 8}>20.1</text><text className="lbl" x={x(7) - 12} y={y(18.6) - 8}>Actual 18.6</text>
        {[[0, 'Wk 41'], [3, 'Wk 44'], [7, 'Wk 48']].map(([i, l]) => <text key={l} x={x(i as number) - 14} y="186">{l}</text>)}
      </svg>
    </Card>
  );
}
const LossList = () => (
  <Card>
    <div><h2 className="t-h4">Loss-making today (4)</h2><p className="t-cap t-secondary">57 of 61 routes made money</p></div>
    <div className="kv-list">{LOSS.map(l => <div key={l[0]} className="loss"><div className="row between center gap-8"><b className="mono-strong">{l[0]}</b><Badge tone="error">Loss</Badge></div><p className="t-cap t-secondary">{l[1]}</p></div>)}</div>
  </Card>
);
function Costs() {
  const s = commandStore.use();
  const outer = useDevice().device.layout === 'phone';
  if (outer) {
    return (
      <Shell tab="Costs" title="Costs" subtitle="Wed · fuel and route margin">
        <Card><h2 className="t-h4">Costs today</h2>
          <div className="kv-list"><KV k="Fuel, national" v="18.9 L/100 km" /><KV k="Plan" v="18.0" /><KV k="Most over plan" v="Kisumu +13%" /><KV k="Routes that made money" v="57 of 61" /></div></Card>
        <LossList />
      </Shell>
    );
  }
  const pos = (v: number) => ((v - 16) / 6) * 100;
  return (
    <Shell tab="Costs" title="Costs" subtitle={s.costs === 'Fuel' ? 'Fuel · 18.9 L/100 km today · Kisumu 13% over plan' : 'Route margin · 57 of 61 routes made money'}>
      <div className="pane lead">
        <Segmented label="Costs view" options={['Fuel', 'Route margin']} value={s.costs} onChange={v => commandStore.set({ costs: v })} />
        {s.costs === 'Fuel' ? (<>
          <Card>
            <div><h2 className="t-h4">This week against plan</h2><p className="t-cap t-secondary">Litres per 100 km, this week</p></div>
            <div className="row gap-16 t-cap"><span className="row gap-4 center"><i className="dot actual" />This week</span><span className="row gap-4 center"><i className="dot plan" />Plan</span></div>
            <div className="dumbbells" role="img" aria-label="Fuel this week against plan, litres per 100 km. Kisumu is furthest over plan: 21.4 against 18.9.">
              {FUEL.map(([n, a, p]) => (
                <div key={n} className="db-row"><span className="t-small">{n}</span>
                  <span className="db-track"><i className="db-line" style={{ left: pos(Math.min(a, p)) + '%', width: Math.abs(pos(a) - pos(p)) + '%' }} /><i className="dot plan" style={{ left: pos(p) + '%' }} /><i className="dot actual" style={{ left: pos(a) + '%' }} /></span>
                  <span className="mono-s">{a.toFixed(1)} · plan {p.toFixed(1)}</span></div>
              ))}
              <div className="db-row axis"><span /><span className="db-track">{[16, 18, 20, 22].map(t => <em key={t} className="mono-s" style={{ left: pos(t) + '%' }}>{t}</em>)}</span><span /></div>
            </div>
          </Card>
          <FuelTrend /></>
        ) : (
          <Card>
            <div><h2 className="t-h4">Margin by route, worst first</h2><p className="t-cap t-secondary">Today, after fuel, driver and loading costs. 8 of 61 routes shown.</p></div>
            <div className="margins" role="img" aria-label="Route margin, worst first. MSA R-03 is the worst at minus 12 percent.">
              {MARGIN.map(([n, v]) => (
                <div key={n} className="mg-row"><span className="mono-s">{n}</span>
                  <span className="mg-track"><i className={v < 0 ? 'neg' : 'pos'} style={v < 0 ? { right: '50%', width: (Math.abs(v) / 20) * 50 + '%' } : { left: '50%', width: (v / 20) * 50 + '%' }} /></span>
                  <b className="mono-s">{v < 0 ? '−' + Math.abs(v) : '+' + v}%</b></div>
              ))}
              <div className="mg-row axis"><span /><span className="row between mono-s t-secondary"><span>−20%</span><span>0</span><span>+20%</span></span><span /></div>
            </div>
          </Card>
        )}
      </div>
      <div className="pane trail">
        {s.costs === 'Fuel' ? <>
          <Card><h2 className="t-h4">Fuel today</h2><div className="kv-list"><KV k="National, today" v="18.9 L/100 km" /><KV k="This week" v="18.6" /><KV k="Plan" v="18.0" /><KV k="Most over plan" v="Kisumu +13%" /></div></Card>
          <Card><div><h2 className="t-h4">Why Kisumu is over plan</h2><p className="t-cap t-secondary">21.4 against a plan of 18.9 this week</p></div>
            {[['Kibos Rd roadworks', 'Detour adds 14 km a day on 4 routes since Monday.'], ['2 trucks overdue for service', 'KCF-212 and KCF-230, about 8% more fuel each.'], ['Port idling is not the cause', 'Kisumu idle time is normal at 0.9 h a truck.']].map(([t, b]) =>
              <div key={t}><b className="t-label">{t}</b><p className="t-small t-secondary">{b}</p></div>)}</Card>
        </> : <>
          <Card><h2 className="t-h4">All routes today</h2><div className="kv-list"><KV k="Made money" v="57 of 61" /><KV k="Lost money" v="4" /><KV k="Worst" v="MSA R-03 · −12%" /></div></Card>
          <LossList />
        </>}
      </div>
    </Shell>
  );
}

// ---------- Stock ----------
const COVER: Array<[string, number, string]> = [['Ruaraka · 340 cases', 0.3, '0.3 days'], ['Nakuru · 2,160 cases', 2.4, '2.4 days'], ['Mombasa · 2,950 cases', 3.1, '3.1 days']];
function LowStock() {
  const s = commandStore.use();
  return <>
    <div className="row between center"><h2 className="t-h4">Low stock tonight</h2><span className="t-cap t-secondary">1 warehouse</span></div>
    <Card className={s.transfer ? '' : 'shaded'}>
      {s.transfer && <Badge tone="success">Transfer approved</Badge>}
      <div className="row between center gap-8"><b className="t-label">Ruaraka · 500 ml crates</b><b className="mono-strong">{s.transfer ? '1.3 days' : '0.3 days'}</b></div>
      <p className="t-cap t-secondary">{s.transfer ? '1,140 cases from 23:40 · tomorrow needs 1,120' : '340 in stock · tomorrow needs 1,120 · 18:44'}</p>
    </Card>
    <Card>
      <div><h2 className="t-h4">Days of cover · 500 ml crates</h2><p className="t-cap t-secondary">Tomorrow’s Nairobi plan needs 1,120 cases. Keep at least 1 day.</p></div>
      <div className="bars" role="img" aria-label="Days of cover: Ruaraka 0.3 days, Nakuru 2.4 days, Mombasa 3.1 days. Minimum 1 day.">
        {COVER.map(([n, v, l]) => <div key={n} className="bar-row wide"><span className="t-small">{n}</span><span className="bar-track"><i className={v < 1 ? 'low' : ''} style={{ width: (v / 3.5) * 100 + '%' }} /><em style={{ left: (1 / 3.5) * 100 + '%' }} /></span><b className="mono">{l}</b></div>)}
      </div>
      <p className="t-cap t-secondary">1 day minimum</p>
    </Card>
  </>;
}
function Transfers() {
  const approve = () => commandStore.set({ transfer: true, sheet: '' });
  return <>
    <p className="t-small">340 cases in stock · tomorrow needs 1,120. Ranked by when stock lands before load-out, then cost.</p>
    <div className="option">
      <div className="row between center gap-8"><b className="t-h4">1 · Move 800 cases from Nakuru tonight</b><Badge tone="success">Best fit</Badge></div>
      <p className="t-small">Leaves 21:00, at Ruaraka 23:40, before the 05:30 load-out. Nakuru keeps 1.5 days.</p>
      <div className="row gap-8 wrap"><Badge tone="success">Covered by 05:30</Badge><Chip>Cost KES 14,800</Chip><Chip>Nakuru 1.5 days</Chip></div>
      <Button variant="primary" size="lg" block onClick={approve}>Approve transfer</Button>
    </div>
    <div className="option">
      <b className="t-h4">2 · Move 1,200 cases from Mombasa</b>
      <p className="t-small">Arrives 07:40, after load-out starts. R-05 to R-08 would leave short.</p>
      <div className="row gap-8 wrap"><Badge tone="warning">4 routes short</Badge><Chip>Cost KES 31,200</Chip></div>
      <Button size="lg" block onClick={close}>Approve transfer</Button>
    </div>
    <div className="option">
      <b className="t-h4">Or ask the factory for an early delivery</b>
      <p className="t-small">Request 1,200 cases at Ruaraka by 05:30. Not confirmed yet.</p>
      <Button size="lg" block onClick={close}>Request delivery</Button>
    </div>
    <AiNote>AI can make mistakes. Check stock counts before you approve. Warehouses see the transfer only after you approve.</AiNote>
  </>;
}
const COVER_ROUTES: Array<[string, number, number]> = [['R-01', 18, 90], ['R-02', 18, 85], ['R-03', 14, 80], ['R-04', 20, 85], ['R-05', 15, 80], ['R-06', 16, 75], ['R-07', 15, 85], ['R-08', 14, 80], ['R-09', 15, 75], ['R-10', 13, 70], ['R-11', 14, 85], ['R-12', 15, 80], ['R-13', 13, 70], ['R-14', 12, 80]];
function Impact() {
  return (
    <div className="impact" role="img" aria-label="Nakuru sends 800 cases and keeps 1,360. Mombasa is not needed. Ruaraka has 1,140 cases from 23:40, which covers 212 shops on all 14 Nairobi routes.">
      <div className="impact-col"><span className="eyebrow">Supply</span>
        <div className="impact-node on"><b className="t-label">Nakuru</b><span className="t-cap">Sends 800 · keeps 1,360 (1.5 days)</span></div>
        <div className="impact-node"><b className="t-label">Mombasa</b><span className="t-cap">2,950 cases · 3.1 days · not needed</span></div></div>
      <span className="impact-arrow" aria-hidden><IconChevronRight size={20} /></span>
      <div className="impact-col"><span className="eyebrow">Transfer</span>
        <div className="impact-node on"><b className="t-label">Ruaraka</b><span className="t-cap">1,140 cases from 23:40</span></div>
        <div className="impact-node on"><b className="t-label">212 shops covered</b><span className="t-cap">All 14 Nairobi routes load in full</span></div></div>
    </div>
  );
}
function Stock() {
  const s = commandStore.use();
  const outer = useDevice().device.layout === 'phone';
  const approve = () => commandStore.set({ transfer: true, sheet: '' });
  if (outer) {
    return (
      <Shell tab="Stock" title="Stock" subtitle={s.transfer ? 'Wed · Ruaraka covered by 05:30' : 'Wed · 1 warehouse low'}
        overlay={s.sheet === 'transfer' && (
          <DuoSheet title="Cover Ruaraka by 05:30" action={<IconCheck size={24} stroke={2.6} />} actionLabel="Approve transfer" onAction={approve}>
            <div className="row between center gap-8"><b className="t-label">Move 800 cases from Nakuru tonight</b><Badge tone="success">Best fit</Badge></div>
            <p className="t-small">Leaves 21:00, at Ruaraka 23:40, before the 05:30 load-out. Nakuru keeps 1.5 days.</p>
            <div className="row gap-8 wrap"><Badge tone="success">Covered by 05:30</Badge><Chip>Cost KES 14,800</Chip><Chip>Nakuru 1.5 days</Chip></div>
            <h3 className="eyebrow">Other options</h3>
            <div><b className="t-label">Move 1,200 cases from Mombasa</b><p className="t-small t-secondary">Arrives 07:40, after load-out starts. R-05 to R-08 would leave short.</p></div>
            <div className="row gap-8 wrap"><Badge tone="warning">4 routes short</Badge><Chip>Cost KES 31,200</Chip></div>
            <div><b className="t-label">Or ask the factory for an early delivery</b><p className="t-small t-secondary">Request 1,200 cases at Ruaraka by 05:30. Not confirmed yet.</p></div>
            <p className="t-cap t-secondary">Approve applies to the best fit. To pick the Mombasa move or the factory request, unfold the phone. AI can make mistakes; check the counts first.</p>
          </DuoSheet>
        )}>
        <LowStock />
        {!s.transfer && <Button variant="primary" size="lg" block onClick={() => commandStore.set({ sheet: 'transfer' })}>Review transfers</Button>}
      </Shell>
    );
  }
  return (
    <Shell tab="Stock" title="Stock" subtitle={s.transfer ? 'Best fit · 800 cases from Nakuru by 23:40' : '500 ml crates · Ruaraka 0.3 days of cover'}
      inspector={s.sheet === 'transfer' && <Inspector title="Ruaraka · 500 ml crates"><Transfers /></Inspector>}>
      <div className="pane lead"><LowStock /></div>
      <div className="pane trail">
        <Card>
          <h2 className="t-h4">Thursday load-out: 500 ml crates at Ruaraka</h2>
          <p className="t-small">{s.transfer ? 'With the Nakuru transfer every route loads in full. Nakuru keeps 1.5 days of cover.' : 'Best fit: 800 cases from Nakuru tonight arrive at 23:40, before load-out starts at 05:30.'}</p>
          <Impact />
          <p className="mono-s t-secondary">800 cases · 21:00 → 23:40 · KES 14,800</p>
          {s.transfer ? <Badge tone="success">Transfer approved</Badge> : <>
            <Button variant="primary" size="lg" block onClick={approve}>Approve the Nakuru transfer</Button>
            <Button size="lg" block onClick={() => commandStore.set({ sheet: 'transfer' })}>Review transfers</Button></>}
        </Card>
        <Card>
          <div><h2 className="t-h4">Tomorrow’s 14 Nairobi routes</h2><p className="t-cap t-secondary">1,120 cases needed · loaded 05:30–07:40 in route order</p></div>
          <div className="kv-list">{COVER_ROUTES.map(([r, shops, cases]) => <div key={r} className="kv"><span><b className="mono-strong">{r} · {shops} shops</b><small>Needs {cases} cases</small></span>{s.transfer ? <Badge tone="success">Covered</Badge> : <Badge tone="pending">Waits on transfer</Badge>}</div>)}</div>
        </Card>
      </div>
    </Shell>
  );
}

export function CommandApp() {
  const route = useRoute('overview');
  const screens: Record<string, ReactNode> = { overview: <Overview />, regions: <Regions />, fleet: <Fleet />, costs: <Costs />, stock: <Stock /> };
  return <>{screens[route] ?? <Overview />}</>;
}

