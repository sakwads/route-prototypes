// RouTe Driver app (Android, Material 3 Expressive on Pixel 11). Journey from the 05 Drive App file:
// Start of Day → On Route → At the Shop → Problems → End of Route. Wording follows the Figma screens.
import { useState, type ReactNode } from 'react';
import {
  IconRoute, IconBuildingStore, IconCash, IconBell, IconDots, IconArrowLeft, IconPhone, IconDotsVertical, IconCompass, IconMapPin,
  IconTruck, IconCheck, IconMinus, IconPlus, IconAlertTriangle, IconPhoto, IconMicrophone, IconTool, IconRoad, IconCarCrash,
  IconMessage, IconWifiOff, IconGasStation, IconParking, IconChevronRight, IconHelp, IconUser,
} from '@tabler/icons-react';
import { createStore, go, back, useRoute, useTimeout, haptic } from '../lib/store';
import { Badge, Button, Card, Chip, EmptyState, IconButton, KV, Loader, Meter, Row, SectionLabel, Segmented, Snackbar, StopNum, AiNote, cx, useScrolled } from '../lib/ui';
import { RouteMap, MapAttribution } from '../lib/RouteMap';
import { useClock } from '../shell/Frame';
import { driverStore, driverRoutes, driverJumps, kes, useOrder, Screen, homeRoute, remember, BottomSheet, Cargo, CargoTop, LOAD_PLAN, LOAD_RETURNS, type Zone } from './driverShell';
import { extraScreens } from './driverExtra';
export { driverStore, driverJumps, driverRoutes };

function VehicleCard({ done }: { done: boolean }) {
  return (
    <Card>
      <div className="row gap-16 center">
        <span className="icon-chip"><IconTruck size={22} /></span>
        <div className="grow"><b className="mono-strong">KCD-104</b><p className="t-small t-secondary">Isuzu FRR · Medium truck</p></div>
        <b className="t-kpi-s">92%</b>
      </div>
      <Meter value={92} label="Load" />
      <div className="stat-3"><div><span>Cases</span><b>220</b></div><div><span>Fuel</span><b>78%</b></div><div><span>Stacks</span><b>18</b></div></div>
      <div className="row between center"><span className="t-small">{done ? 'Pre-trip check done' : 'Pre-trip check not done yet'}</span><Badge tone={done ? 'success' : 'pending'}>{done ? 'Done' : 'To do'}</Badge></div>
    </Card>
  );
}

const STOPS = [
  [1, 'Ruaraka Corner Shop', 'Small · 6 cases', '07:20'], [2, 'Kasarani Mini Mart', '06:00–08:00 window · 10 cases', '07:45'], [3, 'Kahawa Sukari Duka', 'Small · 6 cases', '08:10'],
  [4, 'Zimmerman Supplies', 'Medium · 12 cases', '08:35'], [5, 'Mwiki Stores', 'Medium · 8 cases', '09:05'], [6, 'Roysambu Kiosk', 'Small · 14 cases', '09:25'],
  [7, 'Githurai 45 Traders', 'Large · 10 cases', '09:40'], [8, 'Kamiti Road Mart', 'Medium · 6 cases', '10:10'], [9, 'Zimmerman Mini Mart', 'Small · 6 cases', '10:34'],
] as const;
const UP_NEXT = [
  [14, 'Kahawa Wendani Shop', 'Medium · 18 cases', '12:20'], [15, 'Kenyatta Road Store', 'Small · 12 cases', '12:45'],
  [16, 'Githurai Wholesale', 'Move requested · drop a pin at the new place', '13:30'], [17, 'Kiwanja Stores', '14:00–16:00 window · 15 cases', '14:05'], [18, 'Kamakis Depot', 'Large · 26 cases', '14:40'],
] as const;
const StopRow = ({ s }: { s: readonly [number, string, string, string] }) =>
  <Row tall lead={<StopNum n={s[0]} />} title={s[1]} sub={s[2]} trail={<span className="mono t-secondary">{s[3]}</span>} />;

// ---------- Screens ----------
function Today() {
  const s = driverStore.use();
  const done = s.checks.every(Boolean);
  return (
    <Screen time="5:21" title="Today" subtitle="Wed 9 Dec · Weekday" large
      bottom={<Button variant="primary" size="lg" block onClick={() => go(done ? 'load' : 'pretrip')}>Start pre-trip check</Button>}>
      <Card>
        <div className="row between center"><b className="t-h3">Route R-01</b><Badge tone="success">Published</Badge></div>
        <p className="mono">KCD-104 · Medium truck</p>
        <p className="t-body">07:00 from Ruaraka WH</p><p className="t-body">18 shops · 220 cases</p>
        <p className="t-cap t-secondary">Published 05:12 · ready for 07:00 departure</p>
      </Card>
      <SectionLabel>Today’s vehicle</SectionLabel>
      <VehicleCard done={done} />
      <SectionLabel>2 changes from your usual route</SectionLabel>
      <div className="list">
        <Row tall lead={<span className="icon-chip soft"><IconRoute size={20} /></span>} title="Kasarani Mini Mart is now stop 2" sub="06:00–08:00 window · was stop 9" />
        <Row tall lead={<span className="icon-chip soft"><IconMapPin size={20} /></span>} title="Githurai Wholesale: move requested" sub="Stop 16 · drop a pin at the new place" />
      </div>
    </Screen>
  );
}

function Stops() {
  return (
    <Screen time="5:30" title="Today’s plan" tab="Stops" large>
      <p className="t-label pad-x">18 stops · 220 cases · depart 07:00</p>
      <div className="list">{STOPS.map(s => <StopRow key={s[0]} s={s} />)}</div>
    </Screen>
  );
}

const CHECKS = [
  ['Tyres and wheel nuts', 'No cuts or low pressure'], ['Lights and indicators', 'Front, rear and hazard'], ['Brakes', 'Firm pedal, no pull'],
  ['Fuel above a quarter', 'Gauge shows 78%'], ['Cargo doors lock', 'Rear and side doors'],
];
function Pretrip() {
  const s = driverStore.use();
  const n = s.checks.filter(Boolean).length;
  return (
    <Screen time="6:35" title="Pre-trip check" onBack={() => back('today')}
      bottom={<Button variant="primary" size="lg" block disabled={n < 5} onClick={() => go('load')}>Next: check the load</Button>}>
      <SectionLabel>Today’s vehicle</SectionLabel>
      <VehicleCard done={n === 5} />
      <SectionLabel>Vehicle check · {n} of 5 done</SectionLabel>
      <div className="list">
        {CHECKS.map(([t, sub], i) => (
          <label key={t} className="list-row tall check-row">
            <input type="checkbox" checked={s.checks[i]} onChange={() => { haptic(); driverStore.set({ checks: s.checks.map((c, j) => (j === i ? !c : c)) }); }} />
            <span className="m3-check" aria-hidden><IconCheck size={16} stroke={3} /></span>
            <span className="row-text"><span className="row-title">{t}</span><span className="row-sub">{sub}</span></span>
          </label>
        ))}
      </div>
    </Screen>
  );
}

function Load() {
  const s = driverStore.use();
  const [view, setView] = useState('Top');
  const [flagged, setFlagged] = useState(false);
  const diff = s.loadDiff, open = CHECKS.filter((_, i) => !s.checks[i]).map(c => c[0]);
  const rb: Zone = diff ? { name: 'Rear B', stacks: 'S3 · S4 (−2) · S6', pct: 97, state: 'difference' } : LOAD_PLAN[5];
  const w = '5.6 t of 6.1 t';
  const cargo = view === 'Top' ? <Cargo key="top" title="KCD-104 · Top" sub="Plan view · box body, two split rear doors · 92% of space" weight={w} zones={[...LOAD_PLAN.slice(0, 5), rb]} />
    : view === 'Left' ? <Cargo key="left" view="side" title="KCD-104 · Left" sub="Lane A · cab on the left · 92% of space" weight={w} zones={LOAD_PLAN.slice(0, 3)} />
    : view === 'Right' ? <Cargo key="right" view="side" cab="right" title="KCD-104 · Right" sub="Lane B · cab on the right · 92% of space" weight={w} zones={[rb, LOAD_PLAN[4], LOAD_PLAN[3]]} foot={['◂ Rear doors', 'Front ▸']} />
    : <Cargo key="back" view="back" cols={2} title="KCD-104 · Back" sub="Looking in from the rear doors · 92% of space" weight={w} zones={[LOAD_PLAN[2], rb]} foot={['A · left', 'B · right']} />;
  const start = () => (open.length ? driverStore.set({ sheet: 'checks' }) : go('route'));
  const names = open.length > 1 ? `${open.slice(0, -1).join(', ')} and ${open[open.length - 1].toLowerCase()} are` : `${open[0]} is`;
  return (
    <Screen time={s.sheet === 'checks' ? '6:44' : diff ? (view === 'Right' ? '6:49' : view === 'Back' ? '6:50' : '6:48') : '6:42'} title="Pre-trip check" onBack={() => back('pretrip')}
      bottom={diff
        ? <div className="col gap-8"><Button variant="primary" size="lg" block disabled={flagged} onClick={() => setFlagged(true)}>Flag to warehouse</Button><Button size="lg" block onClick={start}>Start route anyway</Button></div>
        : <Button variant="primary" size="lg" block onClick={start}>Start route</Button>}
      overlay={<>
        {flagged && <Snackbar>Flagged to the warehouse</Snackbar>}
        {s.sheet === 'checks' && (
          <div className="scrim centre">
            <div className="m3-dialog" role="alertdialog" aria-modal="true" aria-labelledby="chk-t">
              <h2 id="chk-t">{open.length} {open.length === 1 ? 'check' : 'checks'} not done</h2>
              <p>{names} not ticked. Finish them before you start the route.</p>
              <div className="row gap-8 end"><Button variant="tertiary" onClick={() => { driverStore.set({ sheet: '' }); go('blocker'); }}>Not now</Button>
                <Button variant="tertiary" onClick={() => { driverStore.set({ sheet: '' }); go('pretrip'); }}>Finish checks</Button></div>
            </div>
          </div>
        )}
      </>}>
      <div className="row between center pad-x"><b className="t-h3">Load check</b>{diff ? <Badge tone="warning">1 difference</Badge> : <Badge tone="success">As planned</Badge>}</div>
      <Segmented label="Cargo view" options={['Top', 'Left', 'Back', 'Right']} value={view} onChange={setView} />
      {cargo}
      <p className="t-cap t-secondary pad-x">{view === 'Back' ? 'What you see with the rear doors open.' : 'Opens at the rear doors. Swipe for the cab end.'}</p>
      {diff ? <>
        <p className="t-body pad-x">Rear B, Zimmerman Supplies (S4): 2 cases short against the plan. Flag it to the warehouse before 07:00.</p>
        <SectionLabel>What you can do</SectionLabel>
        <div className="list">
          <Row tall title="Flag it to the warehouse" sub="They fix it before 07:00 or note it for tonight" />
          <Row tall title="Start anyway" sub="Zimmerman Supplies gets 10 of 12 cases" />
        </div>
      </> : <p className="t-body pad-x">Warehouse check at 05:40 matches the plan: all 18 stacks are in their zones.</p>}
    </Screen>
  );
}

function RouteHome() {
  const { total, s } = useOrder();
  const rv = s.rv, after = s.stopDone, got = !s.undelivered;
  const tally = after ? `${got ? 12 : 11} delivered · ${got ? 1 : 2} skipped` : '11 delivered · 1 skipped';
  const money = kes(186400 + (after && got ? total : 0));
  const sug = rv === 'suggest', late = rv === 'delayed', off = rv === 'offline';
  const next = after
    ? { n: 14, name: 'Kahawa Wendani Shop', sub: 'Kahawa Wendani · Medium shop', eta: late ? 'ETA 13:20' : rv === 'shared' ? 'ETA 12:46' : 'ETA 12:40', km: '3.1 km', amt: 'KES 6,120' }
    : { n: 13, name: 'Mwihoko Minimart', sub: s.arrived ? 'Arrived 11:57 · you are at the shop' : 'Mwihoko · Medium shop · 22 cases', eta: 'ETA 11:58', km: '1.8 km', amt: 'KES 9,850' };
  const time = late ? '13:08' : rv === 'shared' ? '12:33' : sug || rv === 'applied' ? '12:05' : rv === 'lead' ? '11:31' : off ? '11:58' : rv === 'online' ? '12:02' : after ? '12:31' : s.arrived ? '11:57' : s.view === 'Map' ? '11:41' : '11:40';
  const nextCard = (
    <div className="next-card">
      <div className="row gap-8 center"><StopNum n={next.n} filled /><b className="t-h3 grow">{next.name}</b><Badge tone="info">Next</Badge></div>
      <p className="t-body">{next.sub}</p>
      <p className="mono row gap-16"><span>{next.eta}</span><span>{next.km}</span><span>{next.amt}</span></p>
      <div className="row gap-8">
        <Button block icon={<IconCompass size={20} />} onClick={() => { if (!after) driverStore.set({ arrived: true, view: 'List' }); }}>Navigate</Button>
        <Button block variant="primary" icon={<IconMapPin size={20} />} onClick={() => { if (!after) go('shop'); }}>Check in</Button>
      </div>
    </div>
  );
  const suggestion = (
    <div className="ai-card">
      <Badge tone="info">Your call</Badge>
      <p className="mono-s t-secondary">Suggestion · within your route</p>
      <b className="t-h3">Swap stops 14 and 15</b>
      <p className="t-body">Kamiti Rd is slow until about 12:30. Going to Kenyatta Road Store first and Kahawa Wendani Shop after saves 12 min. Both delivery windows still hold.</p>
      <div className="row gap-8 wrap"><Chip>Saves 12 min</Chip><Chip>+0.4 km</Chip><Chip>Windows OK</Chip></div>
      <div className="row gap-8"><Button block onClick={() => driverStore.set({ rv: '' })}>Keep order</Button><Button block variant="primary" onClick={() => driverStore.set({ rv: 'applied', view: 'List' })}>Apply</Button></div>
      <AiNote>AI can make mistakes. Check the road before you turn.</AiNote>
    </div>
  );
  const upNext = UP_NEXT.slice(after ? 1 : 0);
  const ordered = rv === 'applied' ? [upNext[1], upNext[0], ...upNext.slice(2)] : upNext;
  return (
    <Screen time={time} title="Route R-01" subtitle={after ? '13 of 18 stops' : undefined} large plain={s.view === 'Map'}
      overlay={<>
        {s.arrived && !after && <Snackbar action="Check in" onAction={() => go('shop')}>You are at Mwihoko Minimart. Check in to start the visit.</Snackbar>}
        {late && <Snackbar>Problem closed at 13:08 · ETAs updated</Snackbar>}
        {rv === 'shared' && <Snackbar>Thanks · 3 trucks near Kamiti Rd were warned</Snackbar>}
        {s.sheet === 'problem' && <ProblemSheet />}
      </>}>
      {off && <div className="sync-banner"><IconWifiOff size={18} /><span>Offline · 3 events queued, sending when back</span></div>}
      {rv === 'online' && <div className="sync-banner ok"><IconCheck size={18} /><span>Back online · 3 events sent at 12:02</span></div>}
      {rv === 'lead' && <Card className="pop"><Badge tone="info">New from your lead · 11:30</Badge><b className="t-h3">Kiwanja Stores is now stop 15</b><p className="t-small t-secondary">The shop asked for an earlier drop · ETA 12:50</p></Card>}
      <Segmented label="Route view" options={['List', 'Map']} value={s.view} onChange={v => driverStore.set({ view: v })} />
      {s.view === 'Map' ? (
        <div className="driver-map"><RouteMap mode={sug ? 'driver-suggest' : 'driver'} view="170 60 520 560" /><MapAttribution />
          {sug && <span className="map-saved"><Chip>12 min faster</Chip></span>}
          <div className="driver-map-card">{sug ? suggestion : nextCard}</div></div>
      ) : <>
        {sug && suggestion}
        <Card>
          {off ? <Badge tone="neutral" icon={<IconWifiOff size={14} />}>Offline</Badge> : sug ? <Badge tone="warning">Delayed · traffic</Badge> : late ? <Badge tone="warning">Delayed 40 min</Badge> : <Badge tone="success">On time</Badge>}
          <b className="t-h3">{after ? '13 of 18 stops' : '12 of 18 stops'}</b>
          <Meter value={after ? 72 : 66} label="Stops done" />
          <div className="row between"><span className="t-small t-secondary">{tally}</span><span className="mono">{money}</span></div>
          <p className="t-body">{off ? 'Back by 17:20 when last synced' : sug ? 'Back by 17:45 · 25 min later than usual for this hour' : late ? 'Back at Ruaraka WH by 18:00' : s.arrived && !after ? 'On site' : 'Back at Ruaraka WH by 17:20'}</p>
          <p className="t-cap t-secondary">{off ? 'As of 11:52 · 3 events waiting to send' : `Live · updated ${late ? '13:08' : sug ? '12:05' : after ? '12:31' : '11:40'}`}</p>
        </Card>
        {!sug && nextCard}
        <SectionLabel>Up next</SectionLabel>
        <div className="list">{ordered.map(u => <StopRow key={u[0]} s={u} />)}</div>
      </>}
    </Screen>
  );
}

function ShopBar({ time, children, bottom, overlay }: { time: string; children: ReactNode; bottom?: ReactNode; overlay?: ReactNode }) {
  const s = driverStore.use();
  const [toast, setToast] = useState('');
  useTimeout(() => setToast(''), toast ? 2600 : null, [toast]);
  const menu = ['Message owner', 'Call your lead', 'Shop details and past visits', 'Ask to come back later', 'Mark undelivered', 'Report a problem'];
  return (
    <Screen time={time} title="Stop 13 of 18" subtitle="Mwihoko Minimart" onBack={() => back('route')} bottom={bottom}
      actions={<><IconButton icon={<IconPhone size={24} />} label="Call owner" onClick={() => setToast('Calling the owner is not wired in this prototype')} />
        <IconButton icon={<IconDotsVertical size={24} />} label="More" onClick={() => driverStore.set({ sheet: 'menu' })} /></>}
      overlay={<>
        {overlay}
        {s.sheet === 'menu' && (
          <div className="scrim clear" onClick={() => driverStore.set({ sheet: '' })}>
            <div className="m3-menu" role="menu" onClick={e => e.stopPropagation()}>
              {menu.map((m, i) => (
                <button key={m} role="menuitem" type="button" className={cx(i === 4 && 'divided')} onClick={() => {
                  if (m === 'Report a problem') { driverStore.set({ sheet: 'problem' }); go('route'); } else if (m === 'Mark undelivered') { driverStore.set({ sheet: '', photo: false }); go('undelivered'); } else if (m === 'Ask to come back later') { driverStore.set({ sheet: '' }); go('comeback'); } else { driverStore.set({ sheet: '' }); setToast(`“${m}” is not wired in this prototype`); }
                }}>{m}</button>
              ))}
            </div>
          </div>
        )}
        {toast && <Snackbar>{toast}</Snackbar>}
      </>}>
      {children}
    </Screen>
  );
}

function ShopHeader() {
  return (
    <Card>
      <Badge tone="success">Checked in 11:58</Badge>
      <div className="row gap-8 center"><StopNum n={13} filled /><b className="t-h3">Mwihoko Minimart</b></div>
      <p className="t-small t-secondary">Mwihoko · Medium shop · Mapped location</p>
      <div className="row between"><span className="t-body">Credit available</span><span className="mono">KES 27,700 of 40,000</span></div>
    </Card>
  );
}

function Shop() {
  const { lines, total, cases, s } = useOrder();
  return (
    <ShopBar time={s.soap === 6 ? '11:58' : '12:01'} bottom={<Button variant="primary" size="lg" block onClick={() => go('review')}>Review order</Button>}>
      <ShopHeader />
      <SectionLabel>Order · 4 products · {cases} cases</SectionLabel>
      <div className="list">
        {lines.map((l, i) => (
          <div key={l.name} className="list-row tall">
            <span className="row-text"><span className="row-title">{l.name}</span>
              <span className="row-sub">{kes(l.price)} · {l.unit}{i === 1 && l.q !== 6 ? ' · planned 6' : ''}</span></span>
            {i === 1 ? (
              <span className="stepper">
                <IconButton icon={<IconMinus size={18} />} label="One less bar soap" onClick={() => driverStore.set({ soap: Math.max(0, s.soap - 1) })} />
                <b className="mono-strong" aria-live="polite">{l.q}</b>
                <IconButton icon={<IconPlus size={18} />} label="One more bar soap" onClick={() => driverStore.set({ soap: Math.min(6, s.soap + 1) })} />
              </span>
            ) : <b className="mono-strong qty">{l.q}</b>}
          </div>
        ))}
        <div className="list-row"><span className="row-text"><b>Total</b></span><b className="mono-strong">{kes(total)}</b></div>
      </div>
    </ShopBar>
  );
}

function Review() {
  const { total, cases, s } = useOrder();
  const cta = s.pay === 'M-Pesa' ? 'Send M-Pesa request' : s.pay === 'Cash' ? 'Record cash' : 'Put on credit';
  const next = () => { if (s.pay === 'M-Pesa') { driverStore.set({ paid: false }); go('pay'); } else { driverStore.set({ paid: true }); go('deliver'); } };
  return (
    <ShopBar time={s.pay === 'M-Pesa' ? '12:03' : '12:07'} bottom={<Button variant="primary" size="lg" block onClick={next}>{cta}</Button>}>
      <p className="t-label pad-x">Review · Mwihoko Minimart</p>
      <div className="list">
        <Row tall title={`4 products · ${cases} cases`} sub={s.soap !== 6 ? `Bar soap 6 → ${s.soap}, the shop asked for less` : undefined} trail={<span className="mono">{kes(total)}</span>} />
        <Row tall title="Credit available" sub="KES 27,700 of 40,000" />
      </div>
      <SectionLabel>Payment</SectionLabel>
      <Segmented label="Payment method" options={['M-Pesa', 'Cash', 'Credit']} value={s.pay} onChange={v => driverStore.set({ pay: v })} />
      {s.pay === 'M-Pesa' && (
        <label className="m3-field"><span>Customer phone</span><input inputMode="tel" defaultValue="0712 345 482" />
          <small>The customer gets a PIN prompt on this number</small></label>
      )}
      {s.pay === 'Cash' && <>
        <label className="m3-field"><span>Cash received</span><div className="m3-field-row"><b className="mono">KES</b><input className="mono" inputMode="numeric" defaultValue={total.toLocaleString('en-US')} key={total} /></div>
          <small>Matches the order total</small></label>
        <div className="list"><Row tall lead={<span className="icon-chip soft"><IconCash size={20} /></span>} title="Cash at the warehouse" sub="Hand it in at Ruaraka WH; matched at 6 PM" trail={<Chip>Counted tonight</Chip>} /></div>
      </>}
      {s.pay === 'Credit' && <Card>
        <b className="t-h3">Credit check</b>
        <div className="kv-list"><KV k={<>Available now<small>Limit KES 40,000</small></>} v="KES 27,700" /><KV k={<>After this order<small>Within the limit</small></>} v={kes(27700 - total)} /></div>
      </Card>}
    </ShopBar>
  );
}

function Pay() {
  const { total, cases, s } = useOrder();
  useTimeout(() => { driverStore.set({ paid: true }); haptic(20); }, s.paid ? null : 3600, [s.paid]);
  if (!s.paid) {
    return (
      <ShopBar time="12:04" bottom={<div className="col gap-8"><Button variant="primary" size="lg" block onClick={() => go('deliver')}>Confirm delivery</Button>
        <Button variant="tertiary" block onClick={() => { driverStore.set({ pay: 'Cash' }); go('review'); }}>Switch to cash</Button></div>}>
        <Card>
          <Badge tone="pending">Waiting for M-Pesa</Badge>
          <div className="row between"><b className="t-h3">M-Pesa</b><b className="mono-strong">{kes(total)}</b></div>
          <p className="t-body">Request sent to 07•• ••• 482 at 12:04. The customer confirms with their PIN; this usually takes under a minute.</p>
          <Loader caption="Not marked paid until M-Pesa confirms." />
        </Card>
        <SectionLabel>While you wait</SectionLabel>
        <div className="list">
          <Row tall title="You can hand over the goods" sub="Payment confirms in the background; you are told if it fails" />
          <Row tall title="Order" sub={`4 products · ${cases} cases`} trail={<span className="mono">{kes(total)}</span>} />
        </div>
      </ShopBar>
    );
  }
  return (
    <ShopBar time="12:05" bottom={<Button variant="primary" size="lg" block onClick={() => go('deliver')}>Confirm delivery</Button>}>
      <Card className="pop">
        <Badge tone="success">Paid</Badge>
        <div className="row between"><b className="t-h3">M-Pesa</b><b className="mono-strong">{kes(total)}</b></div>
        <p className="t-body">M-Pesa ref SLK3H7Q2PX · confirmed 12:05. A receipt went to the customer by SMS.</p>
        <p className="t-cap t-secondary">Synced to the lead at 12:05.</p>
      </Card>
      <SectionLabel>Next</SectionLabel>
      <div className="list"><Row tall title="Confirm the delivery" sub="Then a one-tap check of zone Front B" /></div>
    </ShopBar>
  );
}

function Deliver() {
  const { lines, cases, s } = useOrder();
  const all = s.ticks.every(Boolean);
  return (
    <ShopBar time="12:09" bottom={<Button variant="primary" size="lg" block disabled={!all} onClick={() => go('zone')}>Confirm delivery</Button>}>
      <p className="t-label pad-x">Hand over and tick each line</p>
      <div className="list">
        {lines.map((l, i) => (
          <label key={l.name} className="list-row tall check-row">
            <input type="checkbox" checked={s.ticks[i]} onChange={() => { haptic(); driverStore.set({ ticks: s.ticks.map((c, j) => (j === i ? !c : c)) }); }} />
            <span className="m3-check" aria-hidden><IconCheck size={16} stroke={3} /></span>
            <span className="row-text"><span className="row-title">{l.name}</span><span className="row-sub">{l.q} {l.noun}{i === 1 && l.q !== 6 ? ' (planned 6)' : ''}</span></span>
          </label>
        ))}
      </div>
      <SectionLabel>From zone Front B</SectionLabel>
      <div className="list"><Row tall lead={<span className="icon-chip soft"><IconTruck size={20} /></span>} title={`Stack S13 · ${cases} cases`} sub="S14 and S18 stay in Front B" /></div>
    </ShopBar>
  );
}

function ZoneCheck() {
  const { total, s } = useOrder();
  const matched = s.zone === 'Partly empty', answered = !!s.zone && s.stopDone;
  const finish = () => { driverStore.set({ stopDone: true, arrived: false, undelivered: '' }); haptic(24); };
  return (
    <ShopBar time="12:10"
      bottom={answered && matched
        ? <Button variant="primary" size="lg" block onClick={() => go('route')}>Next stop: Kahawa Wendani Shop</Button>
        : answered
          ? <div className="col gap-8"><Button variant="primary" size="lg" block onClick={() => go('route')}>Continue, lead checks</Button>
            <Button size="lg" block onClick={() => driverStore.set({ stopDone: false, zone: '' })}>Change my answer</Button></div>
          : <Button variant="primary" size="lg" block disabled={!s.zone} onClick={finish}>Done</Button>}
      overlay={answered && matched ? <Snackbar>Stop 13 delivered · {kes(total)} paid</Snackbar> : undefined}>
      <Card>
        {answered && <Badge tone={matched ? 'success' : 'warning'}>{matched ? 'Matched' : 'Check'}</Badge>}
        <div className="row between center"><b className="t-h3">Zone check · Front B</b><b className="mono-strong">{answered && matched ? '70%' : '100%'}</b></div>
        <p className="mono">{answered && matched ? 'S14 · S18' : 'S13 · S14 · S18'}</p>
        <Meter value={answered && matched ? 70 : 100} label="Front B fill" />
        <p className="t-body">After handing over the goods, Front B is now…</p>
        <Segmented label="Front B is now" options={['Empty', 'Partly empty', 'Unchanged']} value={s.zone} onChange={v => driverStore.set({ zone: v, stopDone: false })} />
        <p className="t-small t-secondary">{answered
          ? matched ? 'Matched: S13 delivered, S14 and S18 still aboard.' : s.zone === 'Unchanged' ? 'Check: you marked S13 delivered but Front B looks unchanged. Wrong zone or partial drop? Your lead sees a flag.' : 'Check: you marked Front B empty but S14 and S18 should still be aboard. Your lead sees a flag.'
          : 'S13 goes out of Front B; S14 and S18 stay aboard.'}</p>
      </Card>
    </ShopBar>
  );
}

// ---------- Problems ----------
const PROBLEMS = [
  [IconTruck, 'Breakdown', 'The truck will not move or is unsafe to drive'], [IconTool, 'Flat tyre or small fault', 'You can fix it and carry on'],
  [IconRoad, 'Road blocked', 'Flooding, crash or closure ahead'], [IconCarCrash, 'Accident', 'Any crash, even a small one'],
  [IconMessage, 'Something else', 'Tell your lead in your own words'],
] as const;
const PROBLEM_ROUTES: Record<string, string> = { Breakdown: 'breakdown', 'Flat tyre or small fault': 'fault', 'Road blocked': 'blocked', Accident: 'safe' };
function ProblemSheet() {
  const close = () => driverStore.set({ sheet: '' });
  return (
    <BottomSheet title="Report a problem" onClose={close}>
      <div className="list flush">
        {PROBLEMS.map(([Icon, t, sub]) => (
          <Row key={t} tall chevron lead={<span className="icon-chip soft"><Icon size={20} /></span>} title={t} sub={sub}
            onClick={() => { close(); const to = PROBLEM_ROUTES[t]; if (to) go(to); }} />
        ))}
      </div>
      <Button variant="danger" size="lg" block icon={<IconPhone size={20} />} onClick={() => { close(); go('calling'); }}>Emergency · call 999</Button>
    </BottomSheet>
  );
}

function BdBar({ time, children, bottom }: { time: string; children: ReactNode; bottom?: ReactNode }) {
  return <Screen time={time} title="Breakdown" subtitle="KCD-104 · Kamiti Rd" onBack={() => back('route')} bottom={bottom}>{children}</Screen>;
}
function Breakdown() {
  const s = driverStore.use();
  return (
    <BdBar time="12:32" bottom={<Button variant="primary" size="lg" block disabled={!s.what} onClick={() => go('sent')}>Send to lead</Button>}>
      <SectionLabel>What happened?</SectionLabel>
      <div className="chip-group" role="radiogroup" aria-label="What happened?">
        {['Will not start', 'Overheating', 'Brakes or steering', 'Other'].map(o => (
          <button key={o} type="button" role="radio" aria-checked={s.what === o} className={cx('m3-chip', s.what === o && 'on')} onClick={() => { haptic(); driverStore.set({ what: o }); }}>
            {s.what === o && <IconCheck size={16} stroke={2.6} />}{o}</button>
        ))}
      </div>
      <div className="list"><Row tall lead={<span className="icon-chip soft"><IconMapPin size={20} /></span>} title="Kamiti Rd, Kahawa Sukari" sub="1.2 km after stop 13 · from GPS" /></div>
      <SectionLabel>Photo</SectionLabel>
      <p className="t-small t-secondary pad-x">Required for a breakdown: the dashboard or the fault.</p>
      <div className="photo-tile"><span className="photo-thumb"><IconPhoto size={22} /></span><div><Badge tone="success">Uploaded 12:32</Badge><p className="t-small">Steam from the bonnet, gauge in the red</p></div></div>
      <label className="m3-field"><span>Note (optional)</span>
        <div className="m3-field-row"><input value={s.note} onChange={e => driverStore.set({ note: e.target.value })} /><IconMicrophone size={20} aria-label="Voice note" /></div>
        <small>Your lead sees this note</small></label>
    </BdBar>
  );
}
function Sent() {
  useTimeout(() => go('paused', true), 4500);
  return (
    <BdBar time="12:32" bottom={<Button size="lg" block icon={<IconPhone size={20} />}>Call your lead</Button>}>
      <Card className="pop"><Badge tone="info">Sent 12:32</Badge><p className="mono-s t-secondary">Breakdown · 12:31</p><b className="t-h3">Breakdown reported</b>
        <p className="t-body">Location, photo and note went to your lead. Stay with the truck; your lead will call you.</p>
        <div className="row between"><span className="t-small t-secondary">Location</span><span className="t-small">Kamiti Rd · 1.2 km after stop 13</span></div></Card>
      <SectionLabel>What happens next</SectionLabel>
      <div className="list">
        <Row tall lead={<StopNum n={1} />} title="Your lead calls you" sub="Usually within 5 minutes" />
        <Row tall lead={<StopNum n={2} />} title="Shops are told" sub="Stops 14 to 18 hear their delivery is late" />
        <Row tall lead={<StopNum n={3} />} title="A plan comes back here" sub="Who takes your stops, and where to wait" />
      </div>
    </BdBar>
  );
}
const PAUSED = [[14, 'Kahawa Wendani Shop', 18], [15, 'Kenyatta Road Store', 12], [16, 'Githurai Wholesale', 34], [17, 'Kiwanja Stores', 15], [18, 'Kamakis Depot', 26]] as const;
function Paused() {
  useTimeout(() => go('rescue', true), 5200);
  return (
    <BdBar time="12:36" bottom={<Button size="lg" block icon={<IconPhone size={20} />}>Call your lead</Button>}>
      <Card><Badge tone="pending">Lead on it</Badge><p className="mono-s t-secondary">Breakdown · 12:31</p><b className="t-h3">Stops 14 to 18 paused</b>
        <p className="t-body">Your lead is planning who takes your stops. The 5 shops were told their delivery is late.</p>
        <div className="row between"><span className="t-small t-secondary">Paused</span><span className="mono">5 stops · 105 cases</span></div></Card>
      <SectionLabel>Paused stops</SectionLabel>
      <div className="list">{PAUSED.map(p => <Row key={p[0]} tall lead={<StopNum n={p[0]} />} title={p[1]} sub={`${p[2]} cases · shop told`} />)}</div>
    </BdBar>
  );
}
function Rescue() {
  return (
    <BdBar time="12:44" bottom={<Button variant="primary" size="lg" block onClick={() => go('hoplan')}>Prepare the handover</Button>}>
      <Card className="pop"><Badge tone="success">Approved</Badge><p className="mono-s t-secondary">Rescue plan · approved 12:44</p><b className="t-h3">Your stops move to 2 trucks</b>
        <p className="t-body">KDC-407 is 2.4 km away and finishes near Githurai. KCB-552 has the most room and already passes Kamakis.</p></Card>
      <div className="list">
        <Row tall lead={<span className="icon-chip soft"><IconTruck size={20} /></span>} title={<span className="mono-strong">KDC-407 · R-04</span>} sub="Stops 14, 15, 17" trail={<span className="mono-s">45 cases · 60 spare</span>} />
        <Row tall lead={<span className="icon-chip soft"><IconTruck size={20} /></span>} title={<span className="mono-strong">KCB-552 · R-02</span>} sub="Stops 16, 18" trail={<span className="mono-s">60 cases · 70 spare</span>} />
        <Row tall lead={<span className="icon-chip soft"><IconMapPin size={20} /></span>} title="Handover at your truck" sub="KDC-407 13:05 · KCB-552 13:30" />
      </div>
    </BdBar>
  );
}
function HelpOnWay() {
  // Time passes: the mechanic arrives and the handovers happen (05. Load and Hand-offs), then the breakdown closes.
  useTimeout(() => go('closed', true), 6500);
  return (
    <BdBar time="12:46" bottom={<Button size="lg" block icon={<IconPhone size={20} />}>Call vehicle department</Button>}>
      <Card><div className="row between center"><Badge tone="info">On the way, ETA 13:20</Badge><span className="mono">6.8 km</span></div><b className="t-h3">Fleet mechanic</b>
        <p className="t-body">Stay with the truck at your pin with hazards on. Keep the stock locked until KDC-407 arrives at 13:05.</p></Card>
      <SectionLabel>Handover</SectionLabel>
      <div className="list">
        <Row tall title="KDC-407 arrives 13:05" sub="Takes stops 14, 15 and 17 · 45 cases" />
        <Row tall title="KCB-552 arrives 13:30" sub="Takes stops 16 and 18 · 60 cases" />
      </div>
    </BdBar>
  );
}
function BdClosed() {
  return (
    <BdBar time="13:40" bottom={<Button variant="primary" size="lg" block onClick={() => go('complete')}>Start route back</Button>}>
      <Card className="pop"><Badge tone="success">Resolved 13:34</Badge><p className="mono-s t-secondary">Breakdown · 12:31</p><b className="t-h3">Breakdown closed</b>
        <p className="t-body">The truck was fixed and the stops went to KDC-407 and KCB-552. The report is kept for tonight’s reconciliation.</p></Card>
      <SectionLabel>With you</SectionLabel>
      <div className="list">
        <Row tall lead={<span className="icon-chip soft"><IconTool size={20} /></span>} title="Fleet mechanic" sub="Hand the keys over only after the mechanic shows their RouTe card." trail={<Badge tone="success">Arrived 13:18</Badge>} />
        <Row tall lead={<span className="icon-chip soft"><IconRoute size={20} /></span>} title="Drive back to Ruaraka WH" sub="Mechanic says the truck is safe at low speed" />
      </div>
    </BdBar>
  );
}

// ---------- End of Route ----------
function Complete() {
  return (
    <Screen time="13:35" title="Route R-01" subtitle="13 of 18 stops"
      bottom={<Button variant="primary" size="lg" block onClick={() => go('returns')}>Start day package</Button>}
      overlay={<Snackbar>5 stops handed over · route ended early</Snackbar>}>
      <Card>
        <div className="row between center"><Badge tone="warning">Route ended early</Badge><span className="mono t-secondary">13:35</span></div>
        <p className="mono">R-01 · KCD-104 · Wed 9 Dec</p>
        <div className="sum-grid">
          <div><span>Stops</span><b>12 of 13</b><small>1 closed: Roysambu Kiosk · 5 handed over</small></div>
          <div><span>Cases</span><b>100 delivered · 105 handed over</b><small>15 returning: 14 Roysambu Kiosk, 1 soap from Mwihoko</small></div>
          <div><span>Collected</span><b>KES 195,670</b><small>M-Pesa KES 142,570 · Cash KES 53,100</small></div>
          <div><span>Driving</span><b>61 km</b><small>12 of 13 stops on time</small></div>
        </div>
      </Card>
    </Screen>
  );
}
function Returns() {
  return (
    <Screen time="13:36" title="Route R-01" subtitle="13 of 18 stops" onBack={() => back('complete')}
      bottom={<Button variant="primary" size="lg" block onClick={() => go('fuel')}>Start day package</Button>}>
      <CargoTop title="KCD-104 · Top" sub="Returning to Ruaraka WH · 0.2 t of 6.1 t · 15 cases returning" zones={LOAD_RETURNS} open="cab" at="13:36" />
      <SectionLabel>Going back to Ruaraka WH</SectionLabel>
      <div className="list">
        <Row tall title="S6 · Roysambu Kiosk" sub="Rear B · shop closed (06:12)" trail={<span className="mono">14 cases</span>} />
        <Row tall title="S13 · Mwihoko Minimart" sub="Front B · bar soap, shop took 5 of 6" trail={<span className="mono">1 case</span>} />
      </div>
    </Screen>
  );
}
function PkgBar({ time, children, bottom, onBack }: { time: string; children: ReactNode; bottom?: ReactNode; onBack: string }) {
  return <Screen time={time} title="Day package" subtitle="R-01 · KCD-104" onBack={() => back(onBack)} bottom={bottom}>{children}</Screen>;
}
function Fuel() {
  return (
    <PkgBar time="13:37" onBack="returns" bottom={<Button variant="primary" size="lg" block onClick={() => go('vehicle')}>Next · vehicle</Button>}>
      <SectionLabel>Fuel and expenses</SectionLabel>
      <div className="list">
        <Row tall lead={<span className="icon-chip soft"><IconGasStation size={20} /></span>} title="Fuel · Shell Thika Rd, 08:10" sub={<>48.6 L · receipt required<br /><Badge tone="success">Uploaded 08:12</Badge></>} trail={<span className="mono">KES 6,800</span>} />
        <Row tall lead={<span className="icon-chip soft"><IconParking size={20} /></span>} title="Parking · Githurai market" sub="Receipt optional" trail={<span className="mono">KES 200</span>} />
        <div className="list-row"><span className="row-text"><b>2 expenses</b></span><b className="mono-strong">KES 7,000</b></div>
      </div>
    </PkgBar>
  );
}
function Vehicle() {
  const [tyres, setTyres] = useState(false);
  return (
    <PkgBar time="13:38" onBack="fuel" bottom={<Button variant="primary" size="lg" block onClick={() => go('cash')}>Next · count cash</Button>}>
      <SectionLabel>Vehicle at the end of the day</SectionLabel>
      <label className="m3-field"><span>Odometer (km)</span><input inputMode="numeric" defaultValue="48,263" className="mono" /></label>
      <div className="list">
        <label className="list-row tall check-row"><input type="checkbox" defaultChecked /><span className="m3-check" aria-hidden><IconCheck size={16} stroke={3} /></span>
          <span className="row-text"><span className="row-title">No warning lights now</span><span className="row-sub">Dashboard checked</span></span></label>
        <label className="list-row tall check-row"><input type="checkbox" checked={tyres} onChange={() => setTyres(!tyres)} /><span className="m3-check" aria-hidden><IconCheck size={16} stroke={3} /></span>
          <span className="row-text"><span className="row-title">Tyres look fine</span><span className="row-sub">Untick if one needs a look</span></span></label>
      </div>
      <SectionLabel>Photo</SectionLabel>
      <p className="t-small t-secondary pad-x">Optional. Helps the workshop see it before tomorrow.</p>
      <div className="photo-tile"><span className="photo-thumb"><IconPhoto size={22} /></span><div><Badge tone="success">Uploaded 13:37</Badge></div></div>
      <label className="m3-field"><span>Note for the workshop</span>
        <div className="m3-field-row"><input defaultValue="Rear left tyre worn on the edge" /><IconMicrophone size={20} aria-label="Voice note" /></div>
        <small>Your lead and the workshop see this</small></label>
    </PkgBar>
  );
}
function Cash() {
  const [v, setV] = useState('52,700');
  const n = Number(v.replace(/[^\d]/g, '')) || 0, gap = 53100 - n;
  return (
    <PkgBar time="13:38" onBack="vehicle" bottom={<Button variant="primary" size="lg" block onClick={() => go('package')}>Next · review</Button>}>
      <Card>
        {gap !== 0 ? <Badge tone="warning">{kes(Math.abs(gap))} {gap > 0 ? 'short' : 'over'}</Badge> : <Badge tone="success">Matches</Badge>}
        <p className="t-cap t-secondary">Cash to hand in</p><b className="t-h3">Count your cash</b>
        <div className="row between"><span className="t-body">Expected from 7 cash sales</span><span className="mono">KES 53,100</span></div>
        <label className="m3-field flush"><span>Cash counted</span><div className="m3-field-row"><b className="mono">KES</b><input className="mono" inputMode="numeric" value={v} onChange={e => setV(e.target.value)} /></div>
          {gap !== 0 && <small>{kes(Math.abs(gap))} {gap > 0 ? 'less' : 'more'} than expected</small>}</label>
      </Card>
      {gap !== 0 && <label className="m3-field"><span>Why is it different?</span><input defaultValue="Gave KES 400 change at Zimmerman Mini Mart" /><small>The cashier and your lead see this</small></label>}
    </PkgBar>
  );
}
function Package() {
  const [sending, setSending] = useState(false);
  useTimeout(() => go('pkgsent', true), sending ? 2600 : null, [sending]);
  if (sending) {
    return (
      <PkgBar time="13:39" onBack="cash">
        <div className="sync-banner"><IconWifiOff size={18} /><span>Offline · day package saved on this phone</span></div>
        <Card><b className="t-h3">Day package saved</b><p className="t-body">It sends by itself when there is signal. You can start driving; nothing is lost.</p>
          <div className="row between"><span className="t-small t-secondary">Saved at 13:39</span><span className="t-small">6 parts · cash KES 52,700 declared</span></div></Card>
      </PkgBar>
    );
  }
  return (
    <PkgBar time="13:39" onBack="cash" bottom={<Button variant="primary" size="lg" block onClick={() => setSending(true)}>Send to Ruaraka WH</Button>}>
      <SectionLabel>Day package</SectionLabel>
      <div className="list">
        {[['Day summary', '13 of 18 stops · KES 195,670'], ['Returns', '15 cases in Rear B and Front B'], ['Payments', 'M-Pesa KES 142,570 · Cash KES 53,100'],
          ['Cash declared', 'KES 52,700 · KES 400 short, reason given'], ['Fuel and expenses', 'KES 7,000 · 1 receipt'], ['Vehicle', '48,263 km · 1 note for the workshop']].map(([t, sub], i) =>
          <Row key={t} tall lead={<span className={cx('m3-check static', i === 3 && 'warn')}>{i === 3 ? <IconAlertTriangle size={14} stroke={2.6} /> : <IconCheck size={16} stroke={3} />}</span>} title={t} sub={sub} />)}
      </div>
      <p className="t-cap t-secondary pad-x">The warehouse sees this before you arrive</p>
    </PkgBar>
  );
}
function PkgSent() {
  return (
    <Screen time="13:40" title="Route R-01" subtitle="Heading to Ruaraka WH"
      bottom={<Button variant="primary" size="lg" block icon={<IconCompass size={20} />} onClick={() => go('arrived')}>Navigate to Ruaraka WH</Button>}>
      <div className="sync-banner ok"><IconCheck size={18} /><span>Day package sent · 13:40</span></div>
      <Card className="pop"><b className="t-h3">Head to the warehouse</b><p className="t-body">Ruaraka WH · bay 4</p><p className="mono">18.4 km · ETA 14:25</p>
        <div className="row between"><span className="t-small t-secondary">Hand in</span><span className="t-small">Returns (15 cases), cash KES 52,700, keys</span></div></Card>
    </Screen>
  );
}
function WhBar({ time, children, bottom }: { time: string; children: ReactNode; bottom?: ReactNode }) {
  return <Screen time={time} title="Ruaraka WH" subtitle="Bay 4" bottom={bottom}>{children}</Screen>;
}
function Arrived() {
  return (
    <WhBar time="14:25" bottom={<Button variant="primary" size="lg" block onClick={() => go('counting')}>Returns and cash handed in</Button>}>
      <CargoTop title="KCD-104 · Top" sub="Returning to Ruaraka WH · 0.2 t of 6.1 t · 15 cases returning" zones={LOAD_RETURNS} open="cab" at="13:36" />
      <SectionLabel>At Ruaraka WH · bay 4</SectionLabel>
      <div className="list">
        <Row tall title="Unload returns" sub="S6 from Rear B (14 cases), S13 from Front B (1 case)" />
        <Row tall title="Hand in cash at the cashier" sub="KES 52,700 in the bag" />
      </div>
    </WhBar>
  );
}
function Counting() {
  useTimeout(() => go('result', true), 4200);
  return (
    <WhBar time="14:31" bottom={<Button size="lg" block icon={<IconPhone size={20} />}>Call the warehouse</Button>}>
      <Card><Badge tone="pending">Counting</Badge><p className="mono-s t-secondary">Ruaraka WH · bay 4</p><b className="t-h3">Warehouse is counting</b>
        <p className="t-body">Returns and cash handed in at 14:31. Your day package is with the warehouse.</p></Card>
      <Loader caption="Waiting for the warehouse count" />
    </WhBar>
  );
}
function Result() {
  return (
    <WhBar time="15:12" bottom={<Button variant="primary" size="lg" block onClick={() => go('dayclosed')}>Done for today</Button>}>
      <Card className="pop"><Badge tone="warning">Minor variance</Badge><p className="mono-s t-secondary">Ruaraka WH · counted 15:12</p><b className="t-h3">1 case missing</b>
        <div className="sum-grid">
          <div><span>Returns</span><b>14 of 15</b><small>Bar soap 800g from Mwihoko Minimart (S13, Front B) not found</small></div>
          <div><span>Cash</span><b>KES 52,700</b><small>Matches your count · KES 400 short of sales, your reason is noted</small></div>
        </div>
        <p className="t-small t-secondary">Your lead reviews it tonight. You can add a note.</p></Card>
      <label className="m3-field"><span>Note for your lead</span><div className="m3-field-row"><input /><IconMicrophone size={20} aria-label="Voice note" /></div></label>
    </WhBar>
  );
}
function DayClosed() {
  return (
    <Screen time="15:15" title="Today" subtitle="Wed 9 Dec · off duty" large>
      <Card className="pop"><Badge tone="success">Day closed</Badge><p className="t-body-l">Thanks, Peter. 12 shops served, 5 handed over and the day package is in.</p></Card>
      <SectionLabel>Tomorrow · Thu 10 Dec</SectionLabel>
      <div className="list">
        <Row tall lead={<span className="icon-chip soft"><IconRoute size={20} /></span>} title="Plan arrives by 06:00" sub="Depart 07:00 from Ruaraka WH" />
        <Row tall lead={<span className="icon-chip soft"><IconTool size={20} /></span>} title="Workshop checks the cooling hose and the rear left tyre" sub="06:30 at Ruaraka WH, before you leave" />
      </div>
    </Screen>
  );
}

function Placeholder({ tab, title, icon }: { tab: string; title: string; icon: ReactNode }) {
  return (
    <Screen time="11:40" title={title} tab={tab} large>
      <EmptyState icon={icon} title={`${title} is not in this prototype`} body="This tab has no screen in the 05 Drive App file yet, so nothing is invented here." action={<Button onClick={() => go(homeRoute())}>Back to the route</Button>} />
    </Screen>
  );
}
function More() {
  return (
    <Screen time="12:31" title="More" tab="More" large>
      <div className="list">
        <Row tall chevron lead={<span className="icon-chip soft"><IconAlertTriangle size={20} /></span>} title="Report a problem" sub="Breakdown, road blocked, accident"
          onClick={() => { driverStore.set({ sheet: 'problem', stopDone: true }); go('route'); }} />
        <Row tall chevron lead={<span className="icon-chip soft"><IconPhone size={20} /></span>} title="Call your lead" />
        <Row tall chevron lead={<span className="icon-chip soft"><IconHelp size={20} /></span>} title="Help" />
        <Row tall chevron lead={<span className="icon-chip soft"><IconUser size={20} /></span>} title="Peter Mwangi" sub="Driver · KCD-104" />
      </div>
      <p className="t-cap t-secondary pad-x">This menu is a prototype shortcut to the Problems flow; it is not a Figma screen.</p>
    </Screen>
  );
}

export function DriverApp() {
  const route = useRoute('waiting');
  remember(route);
  const screens: Record<string, ReactNode> = {
    today: <Today />, stops: <Stops />, pretrip: <Pretrip />, load: <Load />, route: <RouteHome />, shop: <Shop />, review: <Review />, pay: <Pay />,
    deliver: <Deliver />, zone: <ZoneCheck />, breakdown: <Breakdown />, sent: <Sent />, paused: <Paused />, rescue: <Rescue />, help: <HelpOnWay />, closed: <BdClosed />,
    complete: <Complete />, returns: <Returns />, fuel: <Fuel />, vehicle: <Vehicle />, cash: <Cash />, package: <Package />, pkgsent: <PkgSent />, arrived: <Arrived />,
    counting: <Counting />, result: <Result />, dayclosed: <DayClosed />,
    payments: <Placeholder tab="Payments" title="Payments" icon={<IconCash size={24} />} />, alerts: <Placeholder tab="Alerts" title="Alerts" icon={<IconBell size={24} />} />, more: <More />,
  };
  return <div className="screen-anim" key={route}>{screens[route] ?? extraScreens(route) ?? <Today />}</div>;
}
export { IconChevronRight };
