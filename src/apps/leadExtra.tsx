// More of the lead story (07 iPhone and 06 iPad): load-out problems, heavy rain, stock-out, data freshness,
// not served, cargo views and the iOS system surfaces. Bodies are shared by the iPhone sheets and the iPad Inspector.
// KCD-104's load uses the driver app's stacks (S1 to S18, one per stop) and the 6.1 t capacity, so both sides agree.
import { useState, type ReactNode } from 'react';
import { IconChevronDown, IconSparkles, IconTruck } from '@tabler/icons-react';
import { go } from '../lib/store';
import { AiNote, Badge, Button, Card, Chip, Freshness, KV, Meter, Row, cx } from '../lib/ui';
import { Cargo, type Zone } from './driverShell';
import { leadStore, closeSheet, Options, type LeadState } from './leadParts';
import { useClock } from '../shell/Frame';

const Z = (name: string, stacks: string, pct: number, state?: Zone['state']): Zone => ({ name, stacks, pct, state });
const Eyebrow = ({ children }: { children: ReactNode }) => <h4 className="eyebrow">{children}</h4>;
const Foot = ({ note, link, run }: { note: string; link: string; run?: () => void }) =>
  <div className="row between center gap-16"><p className="t-cap t-secondary">{note}</p><Button variant="link" onClick={run ?? closeSheet}>{link}</Button></div>;

// ---------- vehicles (Top view data; side and back views are cut from it) ----------
export type Vehicle = { id: string; title: string; sub: string; who: string; at: string; weight: [string, number]; volume: [string, number]; status: [string, 'success' | 'warning' | 'error']; cols: number; zones: Zone[]; foot?: [string, string];
  lanes: Array<{ label: string; rows: Array<[string, string, string]> }>; note: string; dims: string };
const KCD_0540: Zone[] = [Z('Front A', 'S15 · S16 · S17', 90), Z('Middle A', 'S9 · S10 · S11', 100), Z('Rear A', 'S1 · S2 · S5', 100), Z('Front B', 'S13 · S14 · S18', 100), Z('Middle B', 'S7 · S8 · S12', 100), Z('Rear B', 'S3 · S4 · S6', 100)];
const KCD_1034: Zone[] = [Z('Front A', 'S15 · S16 · S17', 90), Z('Middle A', 'S9 · S10 · S11', 100), Z('Rear A', 'Done · S1 · S2 · S5', 0), Z('Front B', 'S13 · S14 · S18', 100), Z('Middle B', 'S12', 35), Z('Rear B', 'S6 returning', 45, 'returning')];
export const VEHICLES: Record<string, Vehicle> = {
  kcd: { id: 'kcd', title: 'KCD-104', sub: 'Plan view · box body, two split rear doors', who: 'Peter Mwangi · R-01 · 8 of 18 shops done · unloads from the rear doors', at: '10:34',
    weight: ['4.1 of 6.1 t', 68], volume: ['18.2 of 28 m³', 65], status: ['Within capacity', 'success'], cols: 3, zones: KCD_1034, dims: 'Cargo length 7.2 m · width 2.4 m · fill = share of zone in use',
    lanes: [{ label: 'Lane A · rear first', rows: [['Rear A · S1, S2, S5', 'Delivered · stops 1, 2 and 5', 'Empty'], ['Middle A · S9 to S11', 'Zimmerman Mini Mart +2 · 17 cases', '100%'], ['Front A · S15 to S17', 'Kenyatta Road Store +2 · 61 cases', '90%']] },
      { label: 'Lane B · rear first', rows: [['Rear B · S6', 'Roysambu Kiosk · closed, 14 cases returning', '45%'], ['Middle B · S12', 'Kahawa West Duka · 4 cases', '35%'], ['Front B · S13, S14, S18', 'Mwihoko Minimart +2 · 66 cases', '100%']] }],
    note: 'Read-only. Changes go back to the loading crew at Ruaraka.' },
  kcd0540: { id: 'kcd0540', title: 'KCD-104', sub: 'Plan view · box body, two split rear doors', who: 'Peter Mwangi · loaded 05:40 at Ruaraka', at: '05:40',
    weight: ['5.6 of 6.1 t', 92], volume: ['25.8 of 28 m³', 92], status: ['Near full', 'warning'], cols: 3, zones: KCD_0540, dims: 'Cargo length 7.2 m · width 2.4 m · fill = share of zone in use',
    lanes: [{ label: 'Zones in unload order', rows: [['Rear A · S1, S2, S5', 'Ruaraka Corner Shop +2 · 24 cases', '100%'], ['Rear B · S3, S4, S6', 'Kahawa Sukari Duka +2 · 32 cases', '100%'], ['Middle A · S9 to S11', 'Zimmerman Mini Mart +2 · 17 cases', '100%'],
      ['Middle B · S7, S8, S12', 'Githurai 45 Traders +2 · 20 cases', '100%'], ['Front B · S13, S14, S18', 'Mwihoko Minimart +2 · 66 cases', '100%'], ['Front A · S15 to S17', 'Kenyatta Road Store +2 · 61 cases', '90%']] }],
    note: 'One stack per stop, S1 to S18, loaded so the first stops sit at the rear doors. Read-only; changes go back to the loading crew.' },
  kdc: { id: 'kdc', title: 'KDC-407', sub: 'Plan view · box body, two split rear doors', who: 'Grace Wanjiru · R-04 · loaded 06:20 at Ruaraka', at: '06:24',
    weight: ['14.7 of 13.5 t', 100], volume: ['28 of 28 m³', 100], status: ['Over capacity', 'error'], cols: 3, dims: 'Cargo length 7.2 m · width 2.4 m · fill = share of zone in use',
    zones: [Z('Front A', 'S4', 100), Z('Middle A', 'S3', 100), Z('Rear A', 'S1', 100), Z('Front B', 'S4', 100), Z('Middle B', 'S2 · S3', 100), Z('Rear B', 'R-03 · 96 cases', 100, 'difference')],
    lanes: [], note: 'Over by 1.2 t. Unload before the truck leaves at 07:00.' },
  van: { id: 'van', title: 'KBX-118', sub: 'Plan view · rear doors and side doors', who: 'Daniel Otieno · R-06 · 9 of 14 shops done · side doors open at the front zones', at: '13:10',
    weight: ['0.8 of 1.6 t', 50], volume: ['2.1 of 5.4 m³', 39], status: ['Within capacity', 'success'], cols: 2, dims: 'Cargo length 3.2 m · width 1.7 m · fill = share of zone in use',
    zones: [Z('Front A', 'S4', 100), Z('Rear A', 'S3', 75), Z('Front B', 'Empty', 0), Z('Rear B', 'S3', 50)],
    lanes: [{ label: 'Zones · unload order', rows: [['Rear A · S3', 'Ngara Corner Store +1 · 12 crates', '75%'], ['Rear B · S3', 'Pangani Fresh · 8 crates', '50%'], ['Front A · S4', 'Eastleigh Mini Mart +2 · 20 crates', '100%'], ['Front B', 'Free for top-ups', 'Empty']] }],
    note: 'Read-only. Changes go back to the loading crew.' },
  bike: { id: 'bike', title: 'KMF-318', sub: 'Plan view · box and panniers', who: 'Brian Ouma · Kasarani top-ups · 3 drops left', at: '13:10',
    weight: ['90 of 120 kg', 75], volume: ['0.12 of 0.24 m³', 67], status: ['Within capacity', 'success'], cols: 2, foot: ['◂ Front', 'Rear ▸'], dims: 'Box 2 crates · panniers 1 each · max 120 kg',
    zones: [Z('Pannier A', 'S2', 100), Z('Box', 'S1', 100), Z('Pannier B', 'Empty', 0)],
    lanes: [{ label: 'Zones · unload order', rows: [['Box · S1', 'Kasarani Duka · 2 crates', '100%'], ['Pannier A · S2', 'Mwiki Kiosk · 1 crate', '100%'], ['Pannier B', 'Free for a top-up', 'Empty']] }],
    note: 'Box takes 2 crates, each pannier 1. Max 120 kg.' },
  large: { id: 'large', title: 'KDK-512', sub: 'Plan view · box trailer, two split rear doors', who: 'Mombasa region dispatches this truck · large-order trip, day 3 of 5', at: '09:15',
    weight: ['13.5 of 28 t', 48], volume: ['43 of 86 m³', 50], status: ['Within capacity', 'success'], cols: 4, dims: 'Trailer length 12.2 m · width 2.5 m · fill = share of zone in use',
    zones: [Z('Band 1 · A', 'S1', 100), Z('Band 2 · A', 'S1', 100), Z('Band 3 · A', 'Empty', 0), Z('Band 4 · A', 'Empty', 0), Z('Band 1 · B', 'S1', 100), Z('Band 2 · B', 'S1', 100), Z('Band 3 · B', 'Empty', 0), Z('Band 4 · B', 'Empty', 0)],
    lanes: [{ label: 'Trip', rows: [['Bands 1–2 · S1', 'Mombasa order · 13.5 t', '100%'], ['Bands 3–4', 'Emptied at Machakos and Voi', 'Empty']] }],
    note: 'Read-only here. Mombasa region holds this truck.' },
};
export const VEHICLE_LABELS: Array<[string, string]> = [['kcd', 'Box truck'], ['van', 'Van'], ['bike', 'Motorbike'], ['large', 'Large-order trip']];

export function LoadMeter({ v }: { v: Vehicle }) {
  const tone = v.status[1] === 'success' ? undefined : v.status[1];
  return (
    <Card>
      <div className="row between center gap-8"><b className="t-label">Load · {v.title}</b><Badge tone={v.status[1]}>{v.status[0]}</Badge></div>
      <Freshness at={v.at} />
      <div className="row between"><span className="t-small">Weight</span><b className="mono">{v.weight[0]}</b></div><Meter value={v.weight[1]} label="Weight" tone={tone} />
      <div className="row between"><span className="t-small">Volume</span><b className="mono">{v.volume[0]}</b></div><Meter value={v.volume[1]} label="Volume" tone={tone} />
    </Card>
  );
}
export function VehicleCargo({ v, view = 'Top' }: { v: Vehicle; view?: string }) {
  const w = v.weight[0].replace(' of', ' t of').replace(' t t', ' t').replace('kg t', 'kg');
  const half = v.zones.length / 2, laneA = v.zones.slice(0, Math.ceil(half)), laneB = v.zones.slice(Math.ceil(half));
  if (view === 'Left side') return <Cargo key="l" view="side" cols={laneA.length} title={`${v.title} · Left`} sub="Lane A · cab on the left" zones={laneA} at={v.at} open="cab" />;
  if (view === 'Right side') return <Cargo key="r" view="side" cab="right" cols={laneB.length || 1} title={`${v.title} · Right`} sub="Lane B · cab on the right" zones={[...laneB].reverse()} at={v.at} foot={['◂ Rear doors', 'Front ▸']} open="cab" />;
  if (view === 'Back') return <Cargo key="b" view="back" cols={laneB.length ? 2 : 1} title={`${v.title} · Back`} sub="Looking in from the rear doors" zones={[laneA[laneA.length - 1], ...(laneB.length ? [laneB[laneB.length - 1]] : [])]} at={v.at} foot={['A · left', 'B · right']} />;
  return <Cargo key="t" title={`${v.title} · Top`} sub={`${v.sub} · ${v.weight[1]}% of weight · ${v.volume[1]}% of space`} zones={v.zones} cols={v.cols} at={v.at} foot={v.foot} open="cab" />;
}
export function LaneLists({ v, onZone }: { v: Vehicle; onZone?: () => void }) {
  return <>{v.lanes.map(l => (
    <div key={l.label} className="col gap-8"><Eyebrow>{l.label}</Eyebrow>
      <div className="group">{l.rows.map(r => <Row key={r[0]} tall title={<span className="mono-strong">{r[0]}</span>} sub={r[1]} trail={<span className="mono">{r[2]}</span>} chevron={!!onZone && r[0].startsWith('Middle A')} onClick={onZone && r[0].startsWith('Middle A') ? onZone : undefined} />)}</div></div>
  ))}<p className="t-cap t-secondary">{v.note}</p></>;
}

// ---------- sheet / Inspector bodies ----------
function RainBody() {
  const ok = () => leadStore.set({ rainOk: true, sheet: '' });
  return <>
    <p className="t-body">Heavy rain over Kasarani and Thika Rd, 13:10 to about 14:30 (Kenya Met). 4 routes pass through; ETAs up 12 to 25 min.</p>
    <Options label="Ranked plans · 3" items={[
      { n: 1, title: 'Re-sequence R-04 and R-01', best: true, body: 'Serve the stops outside the rain first, Kasarani after 14:30. Every window still met.', chips: [['Windows at risk 0', 'success'], ['2 routes changed'], ['+3.8 km']], cta: 'Approve plan', run: ok },
      { n: 2, title: 'Hold KDC-407 at Kasarani', body: 'Park for 30 min until the rain eases, then continue on plan.', chips: [['1 window missed', 'warning'], ['+30 min']], cta: 'Approve hold', run: ok },
      { n: 3, title: 'Keep plans, update ETAs', body: 'No route changes. Shops get the new ETAs.', chips: [['3 windows at risk', 'warning']], cta: 'Keep plans' },
    ]} />
    <Foot note="AI can make mistakes. Check each option before you approve." link="Notify shops by SMS" />
  </>;
}
function StockoutBody() {
  const ok = () => leadStore.set({ topup: true, sheet: '' });
  return <>
    <p className="t-body">Kasarani Duka (R-04 stop 6) ordered 30 cases of 500 ml crates; KDC-407 had 18 left. Window 10:00 to 16:00.</p>
    <Options label="Ranked fixes · 3" items={[
      { n: 1, title: 'Top up from Ruaraka', best: true, body: 'Motorbike KMF-318 brings 12 cases from the warehouse and reaches Kasarani at 11:15. KDC-407 waits 6 min.', chips: [['12 of 12 cases', 'success'], ['Window met'], ['+6 min']], cta: 'Approve top-up', run: ok },
      { n: 2, title: 'Deliver 18, backorder 12', body: 'The shop gets 12 cases tomorrow, 06:00 to 10:00, on R-04. Invoice for 18 now.', chips: [['Needs shop OK', 'warning'], ['Invoice 18']], cta: 'Approve backorder', run: ok },
      { n: 3, title: 'Offer 1 L crates instead', body: 'KDC-407 has 15 spare 1 L crates. Same price per litre.', chips: [['Needs shop OK', 'warning']], cta: 'Offer swap' },
    ]} />
    <Foot note="AI can make mistakes. Check each option before you approve." link="Flag shortfall" />
  </>;
}
function OvercapBody({ onIpad }: { onIpad?: boolean }) {
  const v = VEHICLES.kdc;
  return <>
    <div className="row gap-8 wrap"><Badge tone="error">Over capacity · leaves 07:00</Badge></div>
    <p className="t-small t-secondary">{v.who}</p>
    <LoadMeter v={v} />
    <p className="t-small">{v.note}</p>
    <Card><b className="t-label">Kahawa Wholesale’s 96 cases are on the wrong truck</b>
      <p className="t-small t-secondary">They were loaded here at 06:20, but the 05:14 fix moved them to R-03 (KDA-219). They sit in Rear B, the heavy zone. Taking them off brings KDC-407 to 13.5 of 13.5 t.</p></Card>
    <VehicleCargo v={v} />
    <p className="t-cap t-secondary">{v.dims}</p>
    <Button variant="primary" size="lg" block onClick={() => leadStore.set({ overOk: true, sheet: '' })}>Ask crew to unload 96 cases</Button>
    {!onIpad && <Button variant="link" block onClick={() => leadStore.set({ sheet: 'noipad' })}>Continue on iPad</Button>}
  </>;
}
function UnplacedBody() {
  return <>
    <div className="row gap-8 wrap"><Badge tone="warning">Not placed · 3 units</Badge></div>
    <p className="t-small t-secondary">Peter Mwangi · R-01 · KCD-104 leaves Ruaraka at 07:00</p>
    <Eyebrow>Not in a zone</Eyebrow>
    <div className="group"><Row tall title="Githurai Corner Shop" sub="Stop 11 · S11" trail={<span className="mono">2 crates</span>} /><Row tall title="Kahawa West Duka" sub="Stop 12 · S12" trail={<span className="mono">1 crate</span>} /></div>
    <p className="t-cap t-secondary">Loaded at 06:31 but not scanned. The driver’s unload order stays wrong until the crew scans them; the phone does not place units.</p>
    <div className="row gap-8"><Button size="lg" block onClick={() => leadStore.set({ placedOk: true, sheet: '' })}>Remind crew</Button>
      <Button variant="primary" size="lg" block onClick={() => { closeSheet(); go(location.pathname.includes('tablet') ? 'cargo' : 'load'); }}>Open load view</Button></div>
  </>;
}
const NOT_SERVED = [
  ['Roysambu Kiosk · R-01 stop 6', 'Closed before departure · 06:12 · reported by you', ['Owner called 06:12', 'Truck did not go'], '14 cases returned · counted 15:12', ['Call shop', 'Add to tomorrow']],
  ['Ngong Road Traders · R-05 stop 13', 'Closed on arrival · 16:40 · reported by Mercy Achieng', ['Photo of closed shutter', 'GPS 16:38–16:44', 'Called twice'], '16 cases returned · counted 18:14', ['Call shop', 'Add to tomorrow']],
  ['Karen Provision Store · R-05 stop 14', 'Refused delivery · 17:05 · wrong crate size on the order', ['Signed refusal note', 'GPS 17:01–17:09'], '8 cases returned · counted 18:14', ['Fix order and re-plan']],
] as const;
function NotServedBody() {
  return <>
    <p className="t-body">3 of 212 shops were not served today. Their stock came back and is counted, so R-01 and R-05 still reconcile.</p>
    {NOT_SERVED.map(n => (
      <div key={n[0]} className="option"><b className="t-h4">{n[0]}</b><p className="t-small t-secondary">{n[1]}</p>
        <div className="row gap-8 wrap">{n[2].map(c => <Chip key={c}>{c}</Chip>)}</div><p className="mono-s">{n[3]}</p>
        <div className="row gap-8">{n[4].map((b, i) => <Button key={b} size="lg" block variant={i === n[4].length - 1 ? 'primary' : 'secondary'} onClick={closeSheet}>{b}</Button>)}</div></div>
    ))}
    <p className="t-cap t-secondary">A not-served shop does not count against the driver when the evidence is complete.</p>
  </>;
}
function SignalBody() {
  return <>
    <div className="stat-3 flat">{[['12', 'Live'], ['1', 'Syncing'], ['1', 'Stale']].map(([v, k]) => <div key={k}><b>{v}</b><span>{k}</span></div>)}</div>
    <p className="t-cap t-secondary">Live: a ping in the last 60 s. Syncing: 60 s to 5 min, or events waiting to send. Stale: no ping for more than 5 min. After 15 min you are asked to call the driver.</p>
    <Eyebrow>Needs a look · 2</Eyebrow>
    <div className="group"><Row tall title={<span className="mono-strong">KDA-219 · John Kamau</span>} sub="Last ping 15:13 on Mombasa Rd past Bellevue, a known weak-signal stretch" trail={<span className="mono">7 min</span>} />
      <Row tall title={<span className="mono-strong">KBZ-330 · Mercy Achieng</span>} sub="Last ping 15:19 · 2 events waiting to send" trail={<span className="mono">15:19</span>} /></div>
    <Button size="lg" block onClick={closeSheet}>Call John Kamau</Button>
    <Eyebrow>Live · 12</Eyebrow>
    <div className="group"><Row tall title={<span className="mono-strong">KCD-104 · Peter Mwangi</span>} sub="Ruaraka warehouse since 14:25" trail={<span className="mono">15:20:08</span>} />
      <Row tall title={<span className="mono-strong">KDC-407 · Grace Wanjiru</span>} sub="Kasarani" trail={<span className="mono">15:20:11</span>} />
      <Row tall title={<span className="mono-strong">KCB-552 · Aisha Otieno</span>} sub="Githurai, on her 2 extra stops" trail={<span className="mono">15:20:02</span>} /></div>
  </>;
}
function ApprovedBody() {
  const rows = [['R-01 · KCD-104', 'Peter Mwangi · 18 shops · departs 07:00', '92%'], ['R-02 · KCB-552', 'Aisha Otieno · 16 shops', '85%'], ['R-03 · KDA-219', 'John Kamau · 14 shops', '78%'], ['R-04 · KDC-407', 'Grace Wanjiru · 15 shops', '81%']];
  return <><Eyebrow>Approved routes · 14</Eyebrow>
    <div className="group">{rows.map((r, i) => <Row key={r[0]} tall chevron={i === 0} title={<span className="mono-strong">{r[0]}</span>} sub={r[1]} trail={<span className="mono">{r[2]}</span>} onClick={i === 0 ? () => leadStore.set({ sheet: 'truckload' }) : undefined} />)}</div></>;
}
function TruckLoadBody() {
  const v = VEHICLES.kcd0540;
  return <>
    <div className="row gap-8 wrap"><Badge tone="success">Approved · departs 07:00</Badge></div>
    <p className="t-small t-secondary">{v.who}</p>
    <LoadMeter v={v} /><VehicleCargo v={v} /><p className="t-cap t-secondary">{v.dims}</p>
    <LaneLists v={v} />
  </>;
}
function ZoneBody() {
  return <>
    <div className="row gap-8 wrap"><Chip>100% full · 3 orders</Chip></div>
    <p className="t-small t-secondary">KCD-104 · lane A, middle · next out</p>
    <Eyebrow>Orders · unload order</Eyebrow>
    <div className="group"><Row tall title="Zimmerman Mini Mart" sub="Stop 9 · S9" trail={<span className="mono">6 cases</span>} /><Row tall title="Roysambu Fresh" sub="Stop 10 · S10" trail={<span className="mono">6 cases</span>} /><Row tall title="Githurai Corner Shop" sub="Stop 11 · S11" trail={<span className="mono">5 cases</span>} /></div>
    <p className="t-cap t-secondary">Scanned at load-out 06:52 by J. Otieno. Cargo reader checked 2 min ago. Read-only; changes go back to the loading crew.</p>
  </>;
}
function NoIpadBody() {
  return <>
    <Badge tone="neutral">No iPad nearby</Badge>
    <h3 className="t-h2">Finish R-04 on a larger screen</h3>
    <p className="t-body">No iPad signed in to RouTe is nearby. Email yourself the link or set a reminder for when you are at your desk. R-04 stays in Decisions until it is resolved.</p>
    <Button variant="primary" size="lg" block onClick={closeSheet}>Email me the link</Button><Button size="lg" block onClick={closeSheet}>Remind me at 19:00</Button>
  </>;
}
function ResolveBody() {
  const [stock, setStock] = useState(''), [cash, setCash] = useState('');
  const pick = (v: string, cur: string, set: (s: string) => void, title: string, sub: string) => (
    <button type="button" role="radio" aria-checked={cur === v} className={cx('choice-row', cur === v && 'on')} onClick={() => set(v)}><span className="m3-radio" aria-hidden><i /></span><span className="row-text"><span className="row-title">{title}</span><span className="row-sub">{sub}</span></span></button>
  );
  return <>
    <div className="row gap-8 wrap"><Badge tone="error">Discrepancy</Badge><Chip>Counted 18:21 at Ruaraka</Chip></div>
    <p className="t-small t-secondary">Grace Wanjiru · 12 cases and KES 1,800 short</p>
    <Eyebrow>Three-way check</Eyebrow>
    <div className="group pad"><KV k="Loaded 06:10 + taken over from KCD-104" v="232 + 45 = 277 cases" /><KV k="Sold (18 shops)" v="259 cases · KES 278,500" /><KV k="Returned and counted" v="6 cases" /><KV k="Missing stock" v="12 cases" tone="error" /><KV k="Cash and M-Pesa in" v="KES 276,700" /><KV k="Cash short" v="KES 1,800" tone="error" /></div>
    <div className="ai-card"><div className="ai-card-title"><IconSparkles size={18} /><span>AI note</span></div><p className="t-small">The 12 cases match the shortfall Kasarani Duka reported at 10:16. Likely a load-out miscount at Ruaraka, not a loss on the road.</p></div>
    <Eyebrow>Stock · 12 cases missing</Eyebrow>
    <div className="group plain" role="radiogroup" aria-label="Stock gap">{pick('a', stock, setStock, 'Record as a load-out shortfall', 'Ruaraka recounts bay 4 tomorrow at 06:00. Not charged to the driver.')}{pick('b', stock, setStock, 'Hold for a recount tonight', 'The route stays open until the warehouse recounts.')}</div>
    <Eyebrow>Cash · KES 1,800 short</Eyebrow>
    <div className="group plain" role="radiogroup" aria-label="Cash gap">{pick('a', cash, setCash, 'Driver tops up at the cashier', 'Kasarani Duka paid KES 7,200 in cash; KES 5,400 was banked.')}{pick('b', cash, setCash, 'Open a variance case', 'Finance reviews it. The route is signed off with the gap noted.')}</div>
    <AiNote>AI can make mistakes. Check the counts before you sign off. Your choices are logged with your name.</AiNote>
    <div className="row gap-8"><Button size="lg" block onClick={closeSheet}>Hold route</Button><Button variant="primary" size="lg" block disabled={!stock || !cash} onClick={() => leadStore.set({ r04Resolved: true, sheet: '' })}>Resolve and sign off</Button></div>
  </>;
}

export const EXTRA: Record<string, { title: string; Body: (p: { onIpad?: boolean }) => ReactNode }> = {
  rain: { title: 'Heavy rain over Kasarani', Body: RainBody }, stockout: { title: 'Fix stock-out', Body: StockoutBody }, overcap: { title: 'KDC-407 · R-04', Body: OvercapBody },
  unplaced: { title: 'KCD-104 · R-01', Body: UnplacedBody }, notserved: { title: 'Shops not served · 3', Body: NotServedBody }, signal: { title: 'Fleet signal', Body: SignalBody },
  approved: { title: 'Approved routes', Body: ApprovedBody }, truckload: { title: 'KCD-104 · R-01', Body: TruckLoadBody }, zone: { title: 'Middle A', Body: ZoneBody }, noipad: { title: 'Continue on iPad', Body: NoIpadBody },
  resolve: { title: 'Resolve R-04 · KDC-407', Body: ResolveBody },
};

// ---------- iOS system surfaces (06): Lock Screen, Live Activity, Dynamic Island, widgets. Dark, on a wallpaper. ----------
const AppIcon = ({ size = 24 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 96 96" fill="none" aria-hidden><rect width="96" height="96" rx="22" fill="#F1F6F4" />
    <path d="M32 62V28H52C62 28 68 34 68 41C68 48 62 54 52 54H32M50 54L62 66" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" stroke="#114C5A" /><circle cx="32" cy="68" r="6" fill="#F1F6F4" strokeWidth="4" stroke="#114C5A" /><circle cx="66" cy="70" r="6" fill="#114C5A" /></svg>
);
const open = (phase: LeadState['phase'], route = 'today', extra: Partial<LeadState> = {}) => { leadStore.set({ phase, planApproved: phase !== 'dispatch', variant: '', sheet: '', ...extra }); go(route); };
function LiveActivity() {
  return (
    <button type="button" className="ios-notif" onClick={() => open('live')}>
      <span className="row between center"><span className="row gap-8 center t-cap"><AppIcon size={20} />RouTe · Nairobi day</span><span className="mono-s">10:34</span></span>
      <span className="row between center"><b className="t-h2">96 of 212 drops</b><span className="mono-s">1,610 cases</span></span>
      <span className="la-meter"><i style={{ width: '45%' }} /></span>
      <span className="t-cap">92% on time · 3 routes late · 2 need you</span>
    </button>
  );
}
function Widgets({ at, drops, pct, cases, onTime, need, line }: { at: string; drops: string; pct: string; cases: string; onTime: string; need: string; line: string }) {
  return <>
    <div className="ios-widget wide"><div className="col gap-4 grow"><span className="row gap-8 center t-cap"><AppIcon size={20} />Today · Nairobi</span><b className="t-h2">{drops}</b><span className="t-cap">drops · {pct}</span>
      <span className="la-meter"><i style={{ width: pct }} /></span><span className="mono-s">as of {at}</span></div>
      <div className="col gap-4"><b className="mono-strong">{cases}</b><span className="t-cap">cases delivered</span><b className="mono-strong">{onTime}</b><span className="t-cap">drops on time</span><b className="mono-strong">{need}</b><span className="t-cap">need you</span></div></div>
    <div className="ios-home-row"><div className="ios-widget"><span className="row gap-8 center t-cap"><AppIcon size={20} />Decisions</span><b className="t-kpi-m">{need}</b><span className="t-cap">need you</span><span className="t-cap">{line}</span></div>
      <div className="ios-apps">{['RouTe', 'Calendar', 'Notes', 'Weather'].map((a, i) => <span key={a}>{i === 0 ? <button type="button" aria-label="Open RouTe" onClick={() => open(need === '1' ? 'breakdown' : 'live')}><AppIcon size={56} /></button> : <i />}<small>{a}</small></span>)}</div></div>
    <div className="ios-apps four">{['Maps', 'Clock', 'Photos', 'Settings'].map(a => <span key={a}><i /><small>{a}</small></span>)}</div>
  </>;
}
export function SystemSurface({ kind }: { kind: string }) {
  const [pressed, setPressed] = useState(kind === 'press');
  const lock = kind === 'lock' || kind === 'press' || kind === 'live' || kind === 'lockw';
  const time = kind === 'lock' || kind === 'press' ? '5:01' : kind === 'island' ? '12:31' : '10:34';
  useClock(time);
  return (
    <div className={cx('takeover force-dark ios-sys', pressed && 'dimmed')}>
      {lock && <div className="lock-clock"><span>Wednesday 9 December</span><b>{time}</b></div>}
      {kind === 'lockw' && <div className="row gap-8 center ios-acc"><span className="acc-ring"><b>45%</b><small>drops</small></span><span className="acc-rect"><b>2 need you</b><small>KCD-104 late 18 min</small><small>96 of 212 shops · 10:34</small></span></div>}
      {(kind === 'lock' || kind === 'press') && (
        <div className="ios-notif-wrap">
          <button type="button" className="ios-notif" onClick={() => setPressed(!pressed)} aria-expanded={pressed}>
            <span className="row between center"><span className="row gap-8 center"><AppIcon size={28} /><b className="t-label">Plan ready · Nairobi</b></span><span className="mono-s">05:01</span></span>
            <span className="t-small">14 routes, 212 shops, 88% load. Approve by 05:20 or it auto-approves.</span>
          </button>
          {pressed ? <div className="ios-menu"><button type="button" onClick={() => open('dispatch', 'today', { planApproved: false })}>Review in app</button><button type="button" onClick={() => setPressed(false)}>Remind me in 5 min</button></div>
            : <p className="t-cap ios-hint"><IconChevronDown size={14} />Touch and hold the notification for actions</p>}
        </div>
      )}
      {(kind === 'live' || kind === 'lockw') && <div className="ios-bottom"><LiveActivity /></div>}
      {kind === 'home' && <><span className="island compact" role="status" aria-label="RouTe: 2 decisions open"><AppIcon size={20} /><b aria-hidden>2</b></span><Widgets at="10:34" drops="96 of 212" pct="45%" cases="1,610" onTime="92%" need="2" line="KCD-104 late 18 min · Kasarani Duka short" /></>}
      {kind === 'island' && <>
        <div className="island expanded"><span className="row between center"><span className="row gap-8 center"><IconTruck size={18} /><b className="t-label">Breakdown · KCD-104</b></span><span className="mono-s">12:31</span></span>
          <span className="t-small">Kamiti Rd · 5 shops, 105 cases left. Best fit: split across KDC-407 and KCB-552.</span>
          <span className="row gap-8"><button type="button" onClick={() => open('breakdown', 'decisions', { split: false, reroute: true, topup: true })}>Open</button>
            <button type="button" className="go" onClick={() => open('breakdown', 'today', { split: true, reroute: true, topup: true })}>Split stops</button></span></div>
        <div className="ios-home-gap" /><Widgets at="12:33" drops="134 of 212" pct="63%" cases="2,290" onTime="90%" need="1" line="KCD-104 broke down on Kamiti Rd" /></>}
      {(kind === 'home' || kind === 'island') && <div className="ios-dock"><i /><i /><i /><i /></div>}
    </div>
  );
}
