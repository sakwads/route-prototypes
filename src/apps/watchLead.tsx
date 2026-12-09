// RouTe lead app on Apple Watch (07 iPhone and Apple Watch). The watch shares the lead store with the
// iPhone and the iPad: approve a reroute on the wrist and both show it approved.
// Always dark, as watchOS is. Wording from Figma; story fixes from the story check (B, K, F, conflict V).
import { useEffect, useState, type ReactNode } from 'react';
import {
  IconTruck, IconBuildingStore, IconCheck, IconSparkles, IconCloudRain, IconWifiOff, IconAlertTriangle, IconClipboardCheck,
  IconPackage, IconChartPie, IconClock, IconPhoneCall, IconDeviceMobile,
} from '@tabler/icons-react';
import { createStore, go, useRoute, haptic } from '../lib/store';
import { useClock, useHardware } from '../shell/Frame';
import { cx } from '../lib/ui';
import { leadStore, decisions, type LeadState } from './leadParts';

export const watchRoutes = ['w-face', 'w-app', 'w-stack', 'w-note'];

// ---------- the RouTe app icon (circular on watchOS) ----------
export function WatchIcon({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 96 96" fill="none" aria-hidden className="w-icon">
      <circle cx="48" cy="48" r="48" fill="#114C5A" />
      <path d="M34 62V30H52C61 30 66 35 66 42C66 48 61 53 52 53H34M50 53L60 64" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" stroke="white" />
      <circle cx="34" cy="66" r="5.5" fill="#114C5A" strokeWidth="4" stroke="white" /><circle cx="64" cy="67" r="5.5" fill="#DBE64C" />
    </svg>
  );
}

// ---------- notifications: Short Look (glance) and Long Look (raise the wrist longer, or tap) ----------
type Action = [label: string, run: () => void, primary?: boolean];
type Note = { short?: [string, string]; time: string; title: string; body: string; actions: Action[] };
const toast = (text: string) => window.dispatchEvent(new CustomEvent('route:watch-toast', { detail: text }));
const done = (patch: Partial<LeadState>, route = 'w-app') => () => { leadStore.set(patch); haptic(20); go(route, true); };
const onPhone = (patch: Partial<LeadState> = {}) => () => { leadStore.set(patch); haptic(); go('w-app', true); setTimeout(() => toast('Opened on your iPhone'), 50); };
const dismiss = () => { go('w-face', true); };
const later = (mins: number) => () => { go('w-face', true); setTimeout(() => toast(`Reminder in ${mins} min`), 50); };
const call = (who: string) => () => { setTimeout(() => toast(`Calling ${who}`), 50); };

export const NOTES: Record<string, Note> = {
  // 01 Dispatch
  ready: { short: ['Plan ready', '14 routes · approve by 05:20'], time: '05:03', title: 'Plan ready · 3 to review', body: '14 routes cover 212 of 220 shops. Review and approve on iPhone before 05:20.',
    actions: [['Open on iPhone', onPhone({ sheet: 'changes' }), true], ['Remind in 5 min', later(5)], ['Dismiss', dismiss]] },
  escalated: { time: '05:15', title: 'Approval overdue', body: 'Escalated to Grace Otieno at 05:15. Auto-approves at 05:20 if every hard rule passes.', actions: [['Open on iPhone', onPhone(), true], ['Dismiss', dismiss]] },
  auto: { short: ['Plan auto-approved', '05:20 · every hard rule passed'], time: '05:20', title: 'Plan auto-approved', body: 'Every hard rule passed. Sent to 14 drivers.', actions: [['Dismiss', dismiss]] },
  reassign: { time: '05:04', title: 'R-03 needs a driver', body: 'David Njoroge called in sick at 05:02. John Kamau fits best.', actions: [['Open on iPhone', onPhone({ sheet: 'reassign' }), true], ['Dismiss', dismiss]] },
  heldback: { time: '05:06', title: '8 shops held back', body: 'Kahawa Wholesale would miss its 06:00–08:00 window. Fix on iPhone.', actions: [['Open on iPhone', onPhone({ sheet: 'fixshop' }), true], ['Dismiss', dismiss]] },
  aioff: { time: '05:01', title: 'AI plan not ready', body: 'A baseline plan is ready. Review it on iPhone before 05:20.', actions: [['Open on iPhone', onPhone(), true], ['Dismiss', dismiss]] },
  // 05 Cargo Views (load-out)
  overcap: { time: '06:24', title: 'Over capacity · KDC-407', body: '1.2 t over. Kahawa Wholesale’s 96 cases belong on R-03. Leaves 07:00.', actions: [['Open on iPhone', onPhone({ sheet: 'overcap' }), true], ['Dismiss', dismiss]] },
  unplaced: { short: ['3 units not placed', 'KCD-104 · scan before 07:00'], time: '06:24', title: '3 units not placed', body: 'KCD-104 · scan before 07:00.', actions: [['Open on iPhone', onPhone({ sheet: 'unplaced' }), true], ['Dismiss', dismiss]] },
  // 02 Live Operations
  reroute: { time: '10:35', title: 'KCD-104 18 min late', body: 'Jam on Thika Rd. Best fit: via Outer Ring Rd, ETA 10:41, window met.',
    actions: [['Approve reroute', done({ reroute: true }), true], ['Call driver', call('Peter Mwangi')], ['Dismiss', dismiss]] },
  stockout: { time: '10:34', title: 'Stock-out · Kasarani Duka', body: '12 cases short. Best fit: top up from Ruaraka at 11:15.', actions: [['Open on iPhone', onPhone({ sheet: 'stockout' }), true], ['Dismiss', dismiss]] },
  breakdown: { time: '12:33', title: 'Breakdown · KCD-104', body: 'Kamiti Rd, driver safe. Best fit: split across KDC-407 and KCB-552, windows 5 of 5.',
    actions: [['Split stops', done({ split: true }), true], ['Call driver', call('Peter Mwangi')], ['Dismiss', dismiss]] },
  rain: { short: ['Heavy rain', '4 routes slowed · Kasarani'], time: '13:13', title: 'Heavy rain · 4 routes', body: 'Best fit: re-sequence R-04 and R-01, 0 windows at risk. Review on iPhone.',
    actions: [['Open on iPhone', onPhone({ sheet: 'rain' }), true], ['Dismiss', dismiss]] },
  // 03 Data Freshness
  nosignal: { time: '16:17', title: 'No signal · KBZ-330', body: '15 min since 16:02 on Ngong Rd. R-05, Mercy Achieng.',
    actions: [['Call driver', call('Mercy Achieng'), true], ['Remind in 10 min', later(10)], ['Dismiss', dismiss]] },
  // 04 Reconciliation
  signoff: { short: ['Ready for sign-off', '11 balanced · 2 need you'], time: '18:32', title: 'Ready for sign-off', body: '11 balanced · 2 need you. Sign off on iPhone or iPad.', actions: [['Open on iPhone', onPhone(), true], ['Dismiss', dismiss]] },
  r04: { time: '18:32', title: 'Gap · R-04', body: '12 cases and KES 1,800 short. Resolve on iPad or the web.', actions: [['Open on iPhone', onPhone({ sheet: 'r04' }), true], ['Dismiss', dismiss]] },
  closed: { short: ['Day closed', '13 of 14 signed off · R-02 waits'], time: '18:47', title: 'Day closed', body: '13 of 14 signed off · R-02 waits for the warehouse count.', actions: [['Dismiss', dismiss]] },
};
// Which notification a moment of the day raises. The Short Look comes first when Figma has one.
export const watchStore = createStore('watch', { note: '', long: false });
export const openNote = (key: string, long = false) => { watchStore.set({ note: key, long: long || !NOTES[key].short }); go('w-note'); };

function ShortLook({ n, onMore }: { n: Note; onMore: () => void }) {
  return (
    <button type="button" className="w-short" onClick={onMore} aria-label={`${n.short![0]}. ${n.short![1]}. Tap for more.`}>
      <WatchIcon size={120} />
      <b>{n.short![0]}</b><span>{n.short![1]}</span>
    </button>
  );
}
function LongLook({ n }: { n: Note }) {
  return (
    <section className="w-long" role="dialog" aria-label={n.title}>
      <header><WatchIcon /><span className="w-time">{n.time}</span></header>
      <div className="w-glass w-long-body"><b>{n.title}</b><p>{n.body}</p></div>
      <div className="w-actions">{n.actions.map(([label, run, primary]) => (
        <button key={label} type="button" className={cx('w-btn', primary ? 'primary' : 'w-glass')} onClick={() => { haptic(); run(); }}>{label}</button>
      ))}</div>
    </section>
  );
}

// ---------- the app: one list that follows the lead's day ----------
type Item = { icon: ReactNode; title: string; sub: string; unread?: boolean; done?: boolean; dim?: boolean; note?: string };
type Home = { time: string; title: 'Today' | 'Decisions'; state?: string; items: Item[] };
const I = { truck: <IconTruck size={22} />, shop: <IconBuildingStore size={22} />, check: <IconCheck size={22} />, ai: <IconSparkles size={22} />, rain: <IconCloudRain size={22} />,
  off: <IconWifiOff size={22} />, warn: <IconAlertTriangle size={22} />, recon: <IconClipboardCheck size={22} />, box: <IconPackage size={22} />, chart: <IconChartPie size={22} />, clock: <IconClock size={22} /> };

export function watchHome(s: LeadState): Home {
  switch (s.phase) {
    case 'dispatch':
      if (!s.planApproved) {
        const items: Item[] = s.variant === 'aioff' ? [{ icon: I.ai, title: 'AI plan not ready', sub: 'Baseline plan · approve by 05:20', unread: true, note: 'aioff' }]
          : s.variant === 'escalated' ? [{ icon: I.clock, title: 'Approval overdue', sub: 'Escalated to Grace Otieno', unread: true, note: 'escalated' }]
          : [{ icon: I.ai, title: 'Plan ready', sub: '3 to review · by 05:20', unread: true, note: 'ready' }];
        if (!s.driverAssigned) items.push({ icon: I.truck, title: 'R-03 needs a driver', sub: 'John Kamau fits best', unread: true, note: 'reassign' });
        if (!s.shopFixed) items.push({ icon: I.shop, title: '8 shops held back', sub: 'Fix on iPhone', note: 'heldback' });
        return { time: s.variant === 'escalated' ? '05:15' : s.variant === 'aioff' ? '05:01' : '05:03', title: 'Today', items };
      }
      return { time: s.variant === 'auto' ? '05:20' : s.driverAssigned && s.shopFixed ? '05:30' : '05:12', title: 'Today', items: [
        s.variant === 'auto' ? { icon: I.check, title: 'Plan auto-approved', sub: '05:20 · every hard rule passed', done: true } : { icon: I.check, title: 'Plan approved', sub: '05:12 · Jane Wanjiku', done: true },
        { icon: I.truck, title: 'Sent to 14 drivers', sub: '11 opened · 3 not yet' },
        { icon: I.shop, title: `${s.shopFixed ? 7 : 8} shops held back`, sub: 'Fix on iPhone', note: s.shopFixed ? undefined : 'heldback' }] };
    case 'loadout':
      return { time: s.overOk && s.placedOk ? '06:52' : '06:24', title: 'Decisions', items: [
        s.overOk ? { icon: I.check, title: 'KDC-407 fixed', sub: '96 cases off · 06:51', done: true } : { icon: I.warn, title: 'KDC-407 over capacity', sub: '1.2 t over · leaves 07:00', unread: true, note: 'overcap' },
        s.placedOk ? { icon: I.check, title: 'KCD-104 placed', sub: '3 units scanned · 06:49', done: true } : { icon: I.box, title: '3 units not placed', sub: 'KCD-104 · scan before 07:00', unread: true, note: 'unplaced' }] };
    case 'live':
      return { time: s.reroute ? '10:36' : '10:34', title: s.reroute ? 'Decisions' : 'Today', items: [
        s.reroute ? { icon: I.check, title: 'Reroute approved', sub: 'KCD-104 · ETA 10:41', done: true } : { icon: I.truck, title: 'KCD-104 late', sub: '18 min · Thika Rd', unread: true, note: 'reroute' },
        s.topup ? { icon: I.check, title: 'Kasarani Duka topped up', sub: 'From Ruaraka · 12 of 12 cases', done: true } : { icon: I.shop, title: 'Kasarani Duka', sub: '12 cases short', unread: true, note: 'stockout' }] };
    case 'breakdown':
      return s.split ? { time: '12:44', title: 'Today', items: [{ icon: I.check, title: 'Recovery approved', sub: '12:44 · 2 trucks', done: true }, { icon: I.chart, title: '10 of 14 on time', sub: 'KES 1.76M of 2.10M' }] }
        : { time: '12:33', title: 'Today', items: [{ icon: I.warn, title: 'KCD-104 broke down', sub: 'Kamiti Rd · driver safe', unread: true, note: 'breakdown' }, { icon: I.chart, title: '10 of 14 on time', sub: 'KES 1.74M of 2.10M' }] };
    case 'rain':
      return s.rainOk ? { time: '13:15', title: 'Today', items: [{ icon: I.check, title: 'Rain plan approved', sub: 'R-04 and R-01 re-sequenced', done: true }, { icon: I.chart, title: '10 of 14 on time', sub: 'KES 1.92M of 2.10M' }] }
        : { time: '13:13', title: 'Today', items: [{ icon: I.rain, title: 'Heavy rain · 4 routes', sub: 'Kasarani · review on iPhone', unread: true, note: 'rain' }, { icon: I.chart, title: '10 of 14 on time', sub: 'KES 1.92M of 2.10M' }] };
    case 'fresh':
      if (s.variant === 'reconnecting' || s.variant === 'stale2') return { time: s.variant === 'stale2' ? '15:37' : '15:31', title: 'Today', state: s.variant === 'stale2' ? 'Stale · showing 15:30' : 'Offline · showing 15:30',
        items: [{ icon: I.chart, title: '11 of 14 on time', sub: 'KES 2.09M of 2.10M' }, { icon: I.clock, title: '0 open', sub: 'Last alert 13:12', dim: true }] };
      if (s.variant === 'nosignal') return { time: '16:17', title: 'Today', items: [{ icon: I.off, title: 'No signal · KBZ-330', sub: '15 min · Ngong Rd', unread: true, note: 'nosignal' }, { icon: I.chart, title: '11 of 14 on time', sub: 'KES 2.21M of 2.10M' }] };
      return { time: s.variant === 'syncing' ? '15:24' : '15:20', title: 'Today', items: [
        s.variant === 'syncing' ? { icon: I.truck, title: 'KDA-219 back online', sub: 'Sending 4 of 6 events' } : { icon: I.off, title: 'KDA-219 no signal', sub: 'R-03 · since 15:13', dim: true },
        { icon: I.chart, title: '11 of 14 on time', sub: s.variant === 'syncing' ? 'KES 2.06M of 2.10M' : 'KES 2.04M of 2.10M' }] };
    case 'recon':
      if (s.variant === 'counting') return { time: '18:10', title: 'Today', items: [{ icon: I.recon, title: '9 of 14 counted', sub: 'Cutoff was 18:00' }, { icon: I.check, title: '8 balanced', sub: 'KES 2.31M sales today' }] };
      if (s.signed) return { time: '18:47', title: 'Today', items: [{ icon: I.check, title: 'Day closed', sub: '13 of 14 signed off · R-02 waits', done: true }, { icon: I.chart, title: 'KES 2.31M', sub: 'Sales today' }] };
      return { time: '18:32', title: 'Today', items: [
        { icon: I.recon, title: 'Ready for sign-off', sub: '11 balanced · 2 need you', unread: true, note: 'signoff' },
        s.r04Resolved ? { icon: I.check, title: 'R-04 resolved', sub: '18:38 · signed off', done: true } : { icon: I.warn, title: 'Gap · R-04', sub: '12 cases and KES 1,800 short', unread: true, note: 'r04' }] };
  }
}
// The note a moment raises when you jump to it, for the Jump to list.
const noteFor = (s: LeadState) => watchHome(s).items.find(i => i.unread && i.note)?.note;

function NavBar({ time, title }: { time: string; title: string }) {
  return <header className="w-nav"><span className="w-time">{time}</span><b>{title}</b></header>;
}

function AppHome() {
  const s = leadStore.use();
  const h = watchHome(s);
  useClock(h.time);
  return (
    <div className="w-screen">
      <NavBar time={h.time} title={h.title} />
      <main className="w-content" tabIndex={0} aria-label={h.title}>
        {h.state && <div className="w-glass w-state" role="status"><IconWifiOff size={16} />{h.state}</div>}
        {h.items.map(it => {
          const body = <>
            <span className={cx('w-lead', it.done && 'ok')}>{it.icon}</span>
            <span className="w-text"><span className="w-title-row">{it.unread && <i className="w-dot" aria-label="New" />}<b className={cx(!it.unread && 'reg', it.dim && 'dim')}>{it.title}</b></span><small>{it.sub}</small></span>
          </>;
          return it.note
            ? <button key={it.title} type="button" className="w-glass w-item" onClick={() => { haptic(); openNote(it.note!, true); }}>{body}</button>
            : <div key={it.title} className="w-glass w-item">{body}</div>;
        })}
        {s.phase === 'dispatch' && !s.planApproved && <p className="w-foot"><IconDeviceMobile size={14} />Approve on iPhone</p>}
      </main>
    </div>
  );
}

// ---------- watch face and Smart Stack (06 System Surfaces) ----------
function useGlance(s: LeadState) {
  const open = decisions(s).open.length + (s.phase === 'recon' && !s.signed ? 2 : 0);
  const map: Record<string, [string, number, string]> = {
    dispatch: ['0%', 0, '0 of 212 drops · trucks leave 07:00'], loadout: ['0%', 0, '0 of 212 drops · trucks leave 07:00'],
    live: ['45%', 45, '96 of 212 drops · 1,610 cases'], breakdown: ['63%', 63, '134 of 212 drops · 2,290 cases'], rain: ['70%', 70, '148 of 212 drops · 2,520 cases'],
    fresh: ['83%', 83, '176 of 212 drops · 2,990 cases'], recon: ['99%', 99, '209 of 212 drops · 3,560 cases'],
  };
  return { open, drops: map[s.phase] };
}
function Gauge({ pct, children }: { pct: number; children?: ReactNode }) {
  return <span className="w-gauge" style={{ ['--p' as string]: pct + '%' }} aria-hidden><span>{children}</span></span>;
}
function DropsWidget({ s }: { s: LeadState }) {
  const g = useGlance(s);
  return (
    <button type="button" className="w-glass w-widget" onClick={() => go('w-app')} aria-label={`RouTe: ${g.drops[0]} of drops done, ${g.drops[2]}`}>
      <span className="w-text"><span className="w-app-name"><WatchIcon size={16} />RouTe</span><b className="w-value">{g.drops[0]}</b><small>{g.drops[2]}</small></span>
      <Gauge pct={g.drops[1]} />
    </button>
  );
}
function Face() {
  const s = leadStore.use();
  const h = watchHome(s), g = useGlance(s);
  useClock(h.time);
  return (
    <div className="w-screen w-face">
      <div className="w-face-top">
        <b className="w-face-time">{h.time}</b>
        <button type="button" className="w-complication" onClick={() => go('w-app')} aria-label={`RouTe: ${g.open} alerts`}>
          <Gauge pct={Math.min(100, g.open * 34)}><b>{g.open}</b><small>alerts</small></Gauge>
        </button>
      </div>
      <DropsWidget s={s} />
    </div>
  );
}
function Stack() {
  const s = leadStore.use();
  const h = watchHome(s), g = useGlance(s);
  const open = h.items.filter(i => i.unread);
  useClock(h.time);
  return (
    <div className="w-screen">
      <NavBar time={h.time} title="RouTe" />
      <main className="w-content stack">
        <button type="button" className="w-glass w-widget" onClick={() => go('w-app')}>
          <span className="w-text"><span className="w-app-name"><WatchIcon size={16} />RouTe</span><b className="w-value">{g.open} open</b>
            <small>{s.phase === 'live' && !s.reroute && !s.topup ? '1 delay · 1 stock-out' : open.map(i => i.title).join(' · ') || 'Nothing needs you'}</small></span>
        </button>
        <DropsWidget s={s} />
      </main>
    </div>
  );
}

function Notification() {
  const s = leadStore.use(), w = watchStore.use();
  const n = NOTES[w.note] ?? NOTES[noteFor(s) ?? 'ready'];
  useClock(n.time);
  return (
    <div className="w-note-wrap">
      <Face />
      <div className={cx('w-note', w.long ? 'long' : 'short')} key={w.note + w.long}>
        {w.long || !n.short ? <LongLook n={n} /> : <ShortLook n={n} onMore={() => { haptic(); watchStore.set({ long: true }); }} />}
      </div>
    </div>
  );
}

function Toast() {
  // Small system-style banner for actions that leave the watch (Open on iPhone, Call driver, reminders).
  const [text, setText] = useStateToast();
  useEffect(() => { if (!text) return; const t = setTimeout(() => setText(''), 2400); return () => clearTimeout(t); }, [text]);
  return text ? <div className="w-toast" role="status"><IconPhoneCall size={14} />{text}</div> : null;
}
function useStateToast(): [string, (t: string) => void] {
  const [t, set] = useState('');
  useEffect(() => { const on = (e: Event) => set((e as CustomEvent).detail); window.addEventListener('route:watch-toast', on); return () => window.removeEventListener('route:watch-toast', on); }, []);
  return [t, set];
}

export function WatchLeadApp() {
  const route = useRoute('w-face');
  // Digital Crown: watch face ↔ app. Side button: Smart Stack. Action button: the newest notification.
  useHardware(press => {
    haptic();
    if (press === 'crown') go(route === 'w-face' ? 'w-app' : 'w-face');
    else if (press === 'side') go(route === 'w-stack' ? 'w-face' : 'w-stack');
    else { const k = noteFor(leadStore.get()); if (k) openNote(k); }
  });
  const screen = route === 'w-app' ? <AppHome /> : route === 'w-stack' ? <Stack /> : route === 'w-note' ? <Notification /> : <Face />;
  return <div className="w-root force-dark" key={route}>{screen}<Toast /></div>;
}

// Jump to: [label, lead state, watch screen, notification key?]
const base = { sheet: '', variant: '' };
const am = { ...base, phase: 'dispatch', planApproved: false, driverAssigned: false, shopFixed: false };
const live = { ...base, phase: 'live', planApproved: true, driverAssigned: true, shopFixed: true, overOk: true, placedOk: true, reroute: false, topup: false, split: false, rainOk: false };
const pm = { ...live, reroute: true, topup: true, split: true, rainOk: true };
const eve = { ...pm, phase: 'recon', signed: false, r01Accepted: false, r04Resolved: false };
type WJ = [string, object, string, string?];
export const watchJumps: Array<{ group: string; items: WJ[] }> = [
  { group: 'Dispatch · 05:01', items: [['Plan ready · Short Look', am, 'w-note', 'ready'], ['Review changes · Long Look', am, 'w-note', 'ready!'], ['Reassign driver', am, 'w-note', 'reassign'],
    ['Fix held-back shop', am, 'w-note', 'heldback'], ['AI unavailable', { ...am, variant: 'aioff' }, 'w-note', 'aioff'], ['Escalated · 05:15', { ...am, variant: 'escalated' }, 'w-note', 'escalated'],
    ['Auto-approved · 05:20', { ...am, planApproved: true, variant: 'auto' }, 'w-note', 'auto'], ['Approved · 05:12', { ...am, planApproved: true }, 'w-app'], ['Plan delivery · 05:30', { ...am, planApproved: true, driverAssigned: true, shopFixed: true }, 'w-app']] },
  { group: 'Load-out · 06:24', items: [['Over capacity · KDC-407', { ...live, phase: 'loadout', overOk: false, placedOk: false }, 'w-note', 'overcap!'], ['Unplaced units', { ...live, phase: 'loadout', overOk: false, placedOk: false }, 'w-note', 'unplaced'],
    ['Load-out clear', { ...live, phase: 'loadout' }, 'w-app']] },
  { group: 'Live Operations', items: [['Live board · 10:34', live, 'w-app'], ['Review reroutes', live, 'w-note', 'reroute'], ['Rerouted · 10:36', { ...live, reroute: true }, 'w-app'],
    ['Stock-out fixes', live, 'w-note', 'stockout'], ['Breakdown · 12:33', { ...live, phase: 'breakdown', reroute: true, topup: true }, 'w-note', 'breakdown'],
    ['Recovery approved · 12:44', { ...live, phase: 'breakdown', reroute: true, topup: true, split: true }, 'w-app'], ['Heavy rain · Short Look', { ...pm, phase: 'rain', rainOk: false }, 'w-note', 'rain'],
    ['Heavy rain · review plans', { ...pm, phase: 'rain', rainOk: false }, 'w-note', 'rain!']] },
  { group: 'Data Freshness', items: [['Reconnecting · 15:31', { ...pm, phase: 'fresh', variant: 'reconnecting' }, 'w-app'], ['No signal for 15 min · 16:17', { ...pm, phase: 'fresh', variant: 'nosignal' }, 'w-note', 'nosignal']] },
  { group: 'Reconciliation', items: [['Counting · 18:10', { ...eve, variant: 'counting' }, 'w-app'], ['Ready for sign-off · 18:32', eve, 'w-note', 'signoff'], ['Discrepancy R-04', eve, 'w-note', 'r04'],
    ['Signed off · 18:47', { ...eve, signed: true, r01Accepted: true, r04Resolved: true }, 'w-note', 'closed']] },
  { group: 'System Surfaces', items: [['Watch face · 10:34', live, 'w-face'], ['Smart Stack · 10:36', live, 'w-stack'], ['Breakdown Live Activity', { ...live, phase: 'breakdown', reroute: true, topup: true }, 'w-note', 'breakdown']] },
];
export function runWatchJump([, patch, route, note]: WJ) {
  leadStore.set(patch as Partial<LeadState>);
  if (note) openNote(note.replace('!', ''), note.endsWith('!'));
  else go(route);
}
