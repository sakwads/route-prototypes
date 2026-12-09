// RouTe driver app on Wear OS (05 Drive App, Wear OS screens). The watch is a companion: it follows the phone's
// moment (same hash route, same driver store), so switching between Android and Wear OS keeps the moment.
// Round 225 × 225 display, Material 3 for Wear OS patterns: Time Text, Title Card, Edge Button, Tile, Dialog,
// Confirmation, Progress Ring, Voice Input. Always dark, as Wear OS is.
import { useEffect, useState, type ReactNode } from 'react';
import {
  IconRoute, IconCheck, IconX, IconAlertTriangle, IconDeviceMobile, IconWifiOff, IconMicrophone, IconCash, IconTruck, IconBuildingStore,
  IconPackage, IconClock, IconTool, IconRoad, IconCarCrash, IconSparkles, IconMapPin, IconCreditCard, IconCamera, IconBuildingWarehouse, IconPhone,
} from '@tabler/icons-react';
import { go, useRoute, haptic } from '../lib/store';
import { useClock, useHardware } from '../shell/Frame';
import { cx } from '../lib/ui';
import { RouteMap } from '../lib/RouteMap';
import { driverStore, driverRoutes, homeRoute } from './driverShell';

type S = ReturnType<typeof driverStore.get>;
type Btn = [label: string, run: () => void];
type Spec =
  | { k: 'card'; time: string; cat: string; icon?: ReactNode; title: string; body: string; btn?: Btn; unread?: boolean }
  | { k: 'tile'; app: string; title: string; meta: string; btn?: Btn }
  | { k: 'state'; time?: string; icon?: ReactNode; spinner?: boolean; title?: string; body: string }
  | { k: 'dialog'; icon: ReactNode; title: string; body: string; yes: () => void; no: () => void }
  | { k: 'confirm'; msg: string; phone?: boolean; next?: () => void }
  | { k: 'ring'; value: number; title: string; body: string }
  | { k: 'voice'; title: string; transcript: string; next?: () => void }
  | { k: 'map'; time: string; btn: Btn };

const to = (route: string, patch: Partial<S> = {}) => () => { driverStore.set(patch); haptic(); go(route); };
const set = (patch: Partial<S>) => () => { driverStore.set(patch); haptic(); };
const done13: Partial<S> = { stopDone: true, arrived: false, sheet: '' };
const ic = { route: <IconRoute size={20} />, cash: <IconCash size={20} />, truck: <IconTruck size={20} />, shop: <IconBuildingStore size={20} />, box: <IconPackage size={20} />,
  clock: <IconClock size={20} />, tool: <IconTool size={20} />, road: <IconRoad size={20} />, crash: <IconCarCrash size={20} />, ai: <IconSparkles size={20} />, pin: <IconMapPin size={20} />,
  card: <IconCreditCard size={20} />, cam: <IconCamera size={20} />, wh: <IconBuildingWarehouse size={20} />, warn: <IconAlertTriangle size={20} />, phone: <IconPhone size={20} />, off: <IconWifiOff size={20} /> };

export const wearExtraRoutes = ['w-pkgwait'];

// The Wear screen for the phone's moment. Wording from Figma; story fixes from the story check (I, F, batch 3 #1, C).
export function wearSpec(route: string, s: S): Spec {
  switch (route) {
    // ---- 01 Start of Day
    case 'waiting': return { k: 'state', time: '05:08', spinner: true, body: 'Arrives by 06:00' };
    case 'lock': return { k: 'card', time: '05:12', cat: 'RouTe', icon: ic.route, unread: true, title: 'Plan ready', body: 'R-01 · 18 stops · 07:00', btn: ['Open', to('today')] };
    case 'offday': return { k: 'state', time: '08:30', icon: <IconClock size={24} />, title: 'No route today', body: 'Next plan Mon 06:00' };
    case 'today': return { k: 'tile', app: 'Today', title: 'Route R-01 · KCD-104', meta: 'Depart 07:00 · 18 stops', btn: ['Pre-trip', to('pretrip')] };
    case 'stops': return { k: 'tile', app: 'First stop', title: 'Ruaraka Corner Shop', meta: 'ETA 07:20 · 4.1 km', btn: ['Open', to('pretrip')] };
    case 'changed': return { k: 'card', time: '06:12', cat: 'RouTe', icon: ic.route, unread: true, title: 'Plan changed', body: 'Roysambu Kiosk closed · stop 6 skipped', btn: ['Got it', to('today')] };
    case 'pretrip': {
      const n = s.checks.filter(Boolean).length;
      return n >= 5 ? { k: 'state', time: '06:52', icon: <IconCheck size={24} />, title: 'Ready to depart', body: 'Pre-trip done · 07:00' }
        : { k: 'card', time: '06:35', cat: 'Pre-trip', icon: ic.truck, title: 'Vehicle check', body: `${n} of 5 done · fuel and doors left`, btn: ['Open', phone] };
    }
    case 'load':
      if (s.sheet === 'checks') return { k: 'dialog', icon: <IconAlertTriangle size={24} />, title: '2 checks not done', body: 'Finish them before you drive.', yes: to('pretrip', { sheet: '' }), no: to('blocker', { sheet: '' }) };
      return s.loadDiff ? { k: 'card', time: '06:48', cat: 'Load', icon: ic.box, unread: true, title: '1 difference', body: 'Rear B · S4 · 2 cases short', btn: ['Open', phone] }
        : { k: 'state', time: '06:52', icon: <IconCheck size={24} />, title: 'Ready to depart', body: 'Pre-trip done · 07:00' };
    case 'blocker': return { k: 'state', time: '06:58', icon: <IconAlertTriangle size={24} />, title: 'Pull over', body: '2 checks not done · your lead was told' };
    // ---- 02 On Route
    case 'route': {
      if (s.sheet === 'problem') return { k: 'confirm', msg: 'Pick the problem on phone', phone: true };
      if (s.rv === 'suggest') return s.view === 'Map' ? { k: 'map', time: '12:05', btn: ['Apply', set({ rv: 'applied', view: 'List' })] }
        : { k: 'card', time: '12:05', cat: 'Suggestion', icon: ic.ai, unread: true, title: 'Swap 14 and 15', body: 'Kamiti Rd slow · saves 12 min', btn: ['Apply', set({ rv: 'applied' })] };
      if (s.rv === 'lead') return { k: 'card', time: '11:30', cat: 'RouTe', icon: ic.route, unread: true, title: 'Plan changed', body: 'Kiwanja Stores is now stop 15', btn: ['Got it', set({ rv: '' })] };
      if (s.rv === 'offline') return { k: 'state', icon: <IconWifiOff size={24} />, title: 'Offline', body: 'Showing your route from 11:52. Updates send when you are back online.' };
      if (s.rv === 'online') return { k: 'confirm', msg: 'Back online · 3 events sent', next: set({ rv: '' }) };
      if (s.rv === 'delayed') return { k: 'card', time: '13:08', cat: 'Next stop', icon: ic.pin, title: 'Kahawa Wendani Shop', body: 'ETA 13:20 · 3.1 km', btn: ['Navigate', phone] };
      if (s.view === 'Map') return { k: 'ring', value: s.stopDone ? 13 : 12, title: `${s.stopDone ? 13 : 12} of 18`, body: 'stops done' };
      if (s.stopDone) return { k: 'tile', app: 'Next stop', title: 'Kahawa Wendani Shop', meta: s.rv === 'applied' ? 'ETA 12:46 · 3.1 km' : 'ETA 12:40 · 3.1 km', btn: ['Navigate', phone] };
      return s.arrived ? { k: 'tile', app: 'You are here', title: 'Mwihoko Minimart', meta: 'Stop 13 · KES 9,850', btn: ['Check in', to('shop', { arrived: false })] }
        : { k: 'tile', app: 'Next stop', title: 'Mwihoko Minimart', meta: 'ETA 11:58 · 1.8 km', btn: ['Navigate', set({ arrived: true })] };
    }
    // ---- 03 At the Shop
    case 'shop':
      if (s.sheet === 'menu') return { k: 'card', time: '11:59', cat: 'Stop 13', icon: ic.shop, title: 'Mwihoko Minimart', body: 'Owner · 0712 345 482', btn: ['Call owner', phone] };
      return { k: 'card', time: '11:58', cat: 'Stop 13', icon: ic.shop, title: 'Checked in', body: 'Mwihoko Minimart · 22 cases', btn: ['Order on phone', to('review')] };
    case 'review': return { k: 'card', time: '12:03', cat: 'Order', icon: ic.box, title: 'KES 9,270', body: '21 cases · soap 5 of 6', btn: ['Open on phone', to('pay', { paid: false })] };
    case 'pay':
      if (s.pay === 'Cash') return { k: 'card', time: '12:07', cat: 'Cash', icon: ic.cash, title: 'Collect KES 9,270', body: 'Count it, then record on phone' };
      if (s.pay === 'Credit') return { k: 'card', time: '12:07', cat: 'Credit', icon: ic.card, title: 'KES 9,270 on credit', body: 'KES 18,430 left of 40,000' };
      return s.paid ? { k: 'confirm', msg: 'Paid · KES 9,270', next: to('deliver') }
        : { k: 'card', time: '12:04', cat: 'M-Pesa', icon: ic.cash, unread: true, title: 'Waiting for payment', body: 'KES 9,270 · asked 12:04' };
    case 'payfail': return { k: 'card', time: '12:06', cat: 'M-Pesa', icon: ic.cash, unread: true, title: 'Not paid', body: 'No PIN in 2 min · try again or cash', btn: ['Open on phone', phone] };
    case 'notconfirmed': return { k: 'card', time: '12:06', cat: 'M-Pesa', icon: ic.cash, unread: true, title: 'Not paid', body: 'No PIN in 2 min · try again or cash', btn: ['Open on phone', phone] };
    case 'deliver': return { k: 'card', time: '12:09', cat: 'Front B', icon: ic.box, title: 'Hand over 21 cases', body: 'Stack S13 · 4 products', btn: ['Delivered', to('zone', { zone: '', stopDone: false })] };
    case 'damaged': return { k: 'card', time: '12:09', cat: 'Front B', icon: ic.box, title: '1 case damaged', body: 'Photo added · KES 385 credit', btn: ['Delivered', to('zone', { zone: '', stopDone: false })] };
    case 'zone':
      if (s.zone === 'Unchanged') return { k: 'card', time: '12:10', cat: 'Zone check', icon: ic.warn, title: 'Front B unchanged?', body: 'Check the bay, answer on phone', btn: ['Open on phone', set({ zone: '' })] };
      if (s.stopDone) return { k: 'confirm', msg: 'Stop 13 delivered', next: to('route', done13) };
      return { k: 'dialog', icon: <IconBuildingStore size={24} />, title: 'Front B partly empty?', body: 'S14 and S18 stay aboard.', yes: set({ zone: 'Partly empty', stopDone: true }), no: set({ zone: 'Unchanged' }) };
    case 'undelivered':
      if (s.sheet === 'voice') return { k: 'voice', title: 'Speak now', transcript: 'Ordered from another…', next: set({ sheet: 'voicecheck' }) };
      if (s.sheet === 'voicecheck') return { k: 'voice', title: 'Send this note?', transcript: 'Ordered from another supplier.', next: set({ sheet: '' }) };
      if (s.what === 'Closed' && !s.photo) return { k: 'card', time: '12:01', cat: 'Photo needed', icon: ic.cam, unread: true, title: 'Shopfront photo', body: 'Required for Closed · take it on phone' };
      return { k: 'confirm', msg: 'Give the reason on phone', phone: true };
    case 'camera': return { k: 'confirm', msg: 'Camera open on phone', phone: true };
    case 'photoreview': return { k: 'card', time: '12:01', cat: 'Photo', icon: ic.cam, title: 'Photo taken', body: 'Check it on phone, then use it' };
    case 'returning':
      return s.photo ? { k: 'card', time: '12:02', cat: 'Stop 13', icon: ic.shop, title: 'Not delivered · Closed', body: 'Photo queued · uploads with signal', btn: ['Next stop', to('route', { ...done13, undelivered: 'Closed' })] }
        : { k: 'card', time: '12:03', cat: 'Stop 13', icon: ic.shop, title: 'Not delivered', body: 'S13 stays in Front B', btn: ['Next stop', to('route', done13)] };
    case 'long': return { k: 'card', time: '12:14', cat: 'Running long', icon: ic.clock, unread: true, title: '16 min here', body: 'Planned 12 · say why', btn: ['Give reason', to('longsent')] };
    case 'longsent': return { k: 'confirm', msg: 'Lead told', next: to('shop') };
    case 'comeback': return { k: 'confirm', msg: 'Pick the new slot on phone', phone: true };
    case 'comewait': return { k: 'card', time: '12:20', cat: 'Come back later', icon: ic.clock, title: 'Waiting for lead', body: 'Stop 13 after stop 14' };
    case 'comeok': return { k: 'card', time: '12:22', cat: 'Come back later', icon: ic.clock, unread: true, title: 'Approved', body: 'Stop 13 after 14 · S13 stays', btn: ['Next stop', to('route', done13)] };
    case 'comeno': return { k: 'card', time: '12:22', cat: 'Come back later', icon: ic.clock, unread: true, title: 'Stay at stop 13', body: 'Owner is 5 min away', btn: ['Got it', to('shop')] };
    case 'wants': return { k: 'card', time: '12:01', cat: 'Stock short', icon: ic.box, title: 'Table salt 500g', body: 'Wants 10 · 6 on board' };
    case 'shortlogged': return { k: 'confirm', msg: '4 short logged', next: to('shop') };
    // ---- 04 Problems
    case 'breakdown': return { k: 'card', time: '12:32', cat: 'Breakdown', icon: ic.truck, title: 'Photo needed', body: 'Take it on phone, then send' };
    case 'sent': return { k: 'confirm', msg: 'Lead told', next: to('paused') };
    case 'paused': return { k: 'card', time: '12:36', cat: 'Breakdown', icon: ic.truck, title: 'Lead on it', body: 'Stops 14 to 18 paused · shops told' };
    case 'rescue': return { k: 'card', time: '12:44', cat: 'Rescue plan', icon: ic.truck, unread: true, title: '2 trucks take your stops', body: 'KDC-407 13:05 · KCB-552 13:30', btn: ['Got it', to('hoplan')] };
    case 'help': return { k: 'card', time: '12:46', cat: 'Mechanic', icon: ic.tool, title: 'ETA 13:20', body: 'Stay with the truck, hazards on' };
    case 'closed': return { k: 'confirm', msg: 'Breakdown closed', next: to('complete') };
    case 'fault': return { k: 'card', time: '12:33', cat: 'Flat tyre', icon: ic.tool, title: 'How long to fix?', body: 'Shops get the new times', btn: ['40 min', to('faultshared')] };
    case 'faultshared': return { k: 'confirm', msg: 'Shops told · 40 min', next: to('route', { ...done13, rv: 'delayed' }) };
    case 'blocked': return { k: 'card', time: '12:31', cat: 'Road blocked', icon: ic.road, unread: true, title: 'Flooding ahead', body: 'Kamiti Rd bridge · 400 m', btn: ['Send', to('reroute')] };
    case 'reroute': return { k: 'card', time: '12:32', cat: 'Reroute', icon: ic.road, title: 'Northern Bypass', body: '+6 min · around the flood', btn: ['Take it', to('w-shared')] };
    case 'w-shared': return { k: 'confirm', msg: '3 trucks warned', next: to('route', { ...done13, rv: 'shared', view: 'List' }) };
    case 'safe': return { k: 'dialog', icon: <IconCarCrash size={24} />, title: 'Are you safe?', body: 'Tap the tick to call 999.', yes: to('calling'), no: to('accident') };
    case 'calling': return { k: 'confirm', msg: 'Calling 999' };
    case 'accident': return { k: 'confirm', msg: 'Fill the report on phone', phone: true };
    case 'accidentsent': return { k: 'confirm', msg: 'Report sent' };
    // ---- 05 Load and Hand-offs
    case 'hoplan': return { k: 'card', time: '12:58', cat: 'Handover', icon: ic.truck, title: 'KDC-407 at 13:05', body: 'Takes S14, S15, S17', btn: ['Start', to('hopick')] };
    case 'hopick': return { k: 'confirm', msg: 'Pick the stacks on phone', phone: true };
    case 'howait': return { k: 'card', time: '13:08', cat: 'Handover', icon: ic.truck, title: 'KDC-407 is counting', body: '45 cases stay on your load' };
    case 'hodiffers': return { k: 'card', time: '13:11', cat: 'Count differs', icon: ic.warn, unread: true, title: '44 of 45', body: 'S15 has 11, not 12', btn: ['Open on phone', phone] };
    case 'hodone': return { k: 'confirm', msg: '45 cases handed over' };
    case 'hoall': return { k: 'confirm', msg: '15 cases returning' };
    case 'toreq': return { k: 'dialog', icon: <IconTruck size={24} />, title: 'Take 3 stacks at 13:05?', body: 'KCD-104 · 2.4 km · lead approved', yes: to('tocount'), no: to('route') };
    case 'tocount': return { k: 'confirm', msg: 'Count the stacks on phone', phone: true };
    case 'toplace': return { k: 'card', time: '13:10', cat: 'Load KDC-407', icon: ic.box, title: '3 stacks', body: 'S14 Mid A · S15 Mid B · S17 Front A' };
    case 'toroute': return { k: 'card', time: '13:12', cat: 'Next stop', icon: ic.pin, title: 'Kahawa Sukari Kiosk', body: '13:20 · 3 stops added', btn: ['Navigate', phone] };
    case 'mvpick': return { k: 'confirm', msg: 'Pick the stacks on phone', phone: true };
    case 'mvchoose': return { k: 'card', time: '14:22', cat: 'AI suggests', icon: ic.ai, title: 'KDB-115 · Moses A.', body: 'Van · 1.1 km · 3 stacks free' };
    case 'mvplace': return { k: 'card', time: '14:24', cat: 'Place on KDB-115', icon: ic.box, title: '2 stacks', body: 'S3 Zone 1 B · S4 Zone 1 A' };
    case 'mvconfirm': return { k: 'card', time: '14:25', cat: 'Move goods', icon: ic.box, title: 'Send to Moses?', body: 'He counts before they leave you', btn: ['Send', to('mvwait')] };
    case 'mvlost': return { k: 'card', time: '14:26', cat: 'No signal', icon: ic.off, title: 'Move saved', body: 'Sends when the signal is back' };
    case 'mvwait': return { k: 'card', time: '14:29', cat: 'Move goods', icon: ic.box, title: 'Moses is counting', body: '300 kg stays on your van' };
    case 'mvok': return { k: 'confirm', msg: 'Moses accepted' };
    // ---- 06 End of Route
    case 'complete': return { k: 'confirm', msg: 'Route ended early', next: to('returns') };
    case 'returns': return { k: 'card', time: '13:36', cat: 'Returning', icon: ic.box, title: '15 cases', body: 'Rear B 14 · Front B 1' };
    case 'fuel': return { k: 'confirm', msg: 'Add receipts on phone', phone: true };
    case 'vehicle': return { k: 'confirm', msg: 'Vehicle check on phone', phone: true };
    case 'cash': return { k: 'card', time: '13:38', cat: 'Cash', icon: ic.cash, title: 'Count your cash', body: 'Expected KES 53,100', btn: ['Open on phone', phone] };
    case 'package': return { k: 'card', time: '13:39', cat: 'Day package', icon: ic.box, title: 'Ready to send', body: '6 parts · 1 cash gap noted', btn: ['Send', to('pkgsent')] };
    case 'w-pkgwait': return { k: 'card', time: '13:39', cat: 'No signal', icon: ic.off, title: 'Package saved', body: 'Sends when the signal is back' };
    case 'pkgsent': return { k: 'confirm', msg: 'Package sent', next: to('arrived') };
    case 'arrived': return { k: 'card', time: '14:25', cat: 'Ruaraka WH', icon: ic.wh, title: 'Bay 4', body: 'Hand in returns and cash' };
    case 'counting': return { k: 'card', time: '14:31', cat: 'Warehouse', icon: ic.wh, title: 'Counting', body: 'Returns and cash' };
    case 'result': return { k: 'card', time: '15:12', cat: 'Minor variance', icon: ic.warn, unread: true, title: '1 case missing', body: 'Cash matches your count', btn: ['Open on phone', phone] };
    case 'dayclosed': return { k: 'confirm', msg: 'Day closed' };
    case 'cutoff': return { k: 'card', time: '17:30', cat: 'Cutoff 18:00', icon: ic.clock, unread: true, title: '1 stop will miss it', body: 'Kamakis Depot ETA 18:10' };
    case 'cutoffok': return { k: 'card', time: '17:38', cat: 'Lead decided', icon: ic.clock, title: 'Deliver after cutoff', body: 'Kamakis Depot · 26 cases', btn: ['Navigate', phone] };
    default: return wearSpec(homeRoute() || 'today', s);
  }
}
// "Open on phone" from the watch: the phone already shows the moment, so the watch confirms the hand-off.
const phone = () => { haptic(); window.dispatchEvent(new CustomEvent('route:wear-phone')); };

// ---------- Wear OS components ----------
function TimeText({ time }: { time: string }) { return <div className="wo-time" aria-label={`Time ${time}`}>{time}</div>; }
function EdgeButton({ btn }: { btn: Btn }) {
  return <button type="button" className="wo-edge" onClick={() => { haptic(); btn[1](); }}><span>{btn[0]}</span></button>;
}
function Card({ sp }: { sp: Extract<Spec, { k: 'card' }> }) {
  return <>
    <TimeText time={sp.time} />
    <div className="wo-scroll">
      <article className="wo-card">
        <header><span className="wo-cat-icon">{sp.icon}</span><span className="wo-cat">{sp.cat}</span>{sp.unread && <i className="wo-dot" aria-label="New" />}<span className="wo-cat">{sp.time}</span></header>
        <b>{sp.title}</b><p>{sp.body}</p>
      </article>
    </div>
    {sp.btn && <EdgeButton btn={sp.btn} />}
  </>;
}
function Screen({ sp }: { sp: Spec }) {
  switch (sp.k) {
    case 'card': return <Card sp={sp} />;
    case 'tile': return <div className="wo-tile"><span className="wo-app">{sp.app}</span><div className="wo-main"><b>{sp.title}</b><p>{sp.meta}</p></div>{sp.btn && <EdgeButton btn={sp.btn} />}</div>;
    case 'state': return <>{sp.time && <TimeText time={sp.time} />}<div className="wo-state">{sp.spinner ? <span className="wo-spinner" role="progressbar" aria-label="Waiting" /> : <span className="wo-state-icon">{sp.icon}</span>}{sp.title && <b>{sp.title}</b>}<p>{sp.body}</p></div></>;
    case 'dialog': return (
      <div className="wo-dialog" role="alertdialog" aria-label={sp.title}>
        <span className="wo-state-icon">{sp.icon}</span><b>{sp.title}</b><p>{sp.body}</p>
        <div className="wo-dialog-actions">
          <button type="button" className="wo-round" aria-label="No" onClick={() => { haptic(); sp.no(); }}><IconX size={24} /></button>
          <button type="button" className="wo-round yes" aria-label="Yes" onClick={() => { haptic(20); sp.yes(); }}><IconCheck size={24} /></button>
        </div>
      </div>);
    case 'confirm': return <Confirm sp={sp} />;
    case 'ring': return (
      <div className="wo-ring" style={{ ['--p' as string]: (sp.value / 18) * 100 + '%' }} role="img" aria-label={`${sp.title} ${sp.body}`}>
        <div><b>{sp.title}</b><p>{sp.body}</p></div>
      </div>);
    case 'voice': return (
      <button type="button" className="wo-voice" onClick={() => { haptic(); sp.next?.(); }}>
        <span className="wo-mic"><IconMicrophone size={32} /></span><b>{sp.title}</b><p>{sp.transcript}</p>
      </button>);
    case 'map': return <>
      <TimeText time={sp.time} />
      <div className="wo-map" aria-label="Map: swap stops 14 and 15, 12 min faster"><RouteMap mode="driver-suggest" /><span className="wo-map-pill">12 min faster</span></div>
      <EdgeButton btn={sp.btn} />
    </>;
  }
}
function Confirm({ sp }: { sp: Extract<Spec, { k: 'confirm' }> }) {
  // Wear OS confirmations dismiss themselves; tap to move on sooner.
  useEffect(() => { if (!sp.next) return; const t = setTimeout(sp.next, 2200); return () => clearTimeout(t); }, [sp]);
  return (
    <button type="button" className="wo-confirm" onClick={() => sp.next?.()} aria-label={sp.msg}>
      <span className={cx('wo-shape', sp.phone && 'phone')}>{sp.phone ? <IconDeviceMobile size={48} /> : <IconCheck size={48} />}</span>
      <b>{sp.msg}</b>
    </button>
  );
}

export const wearRoutes = [...driverRoutes, 'w-shared', ...wearExtraRoutes];

export function WearApp() {
  const route = useRoute('waiting');
  const s = driverStore.use();
  const sp = wearSpec(route, s);
  useClock('time' in sp && sp.time ? sp.time : '12:00');
  // M-Pesa confirms after about 4 s, as on the phone.
  useEffect(() => { if (route !== 'pay' || s.pay !== 'M-Pesa' || s.paid) return; const t = setTimeout(() => driverStore.set({ paid: true }), 4000); return () => clearTimeout(t); }, [route, s.pay, s.paid]);
  // Crown and side button: back to the route at hand.
  useHardware(() => { haptic(); driverStore.set({ sheet: '' }); go(homeRoute() || 'today'); });
  const [handoff, setHandoff] = useHandoff();
  return (
    <div className="wo-root force-dark" key={route + sp.k}>
      <Screen sp={sp} />
      {handoff && <div className="wo-handoff" onClick={() => setHandoff(false)}><span className="wo-shape phone"><IconDeviceMobile size={40} /></span><b>Opened on your phone</b></div>}
    </div>
  );
}
function useHandoff(): [boolean, (v: boolean) => void] {
  const [on, set] = useState(false);
  useEffect(() => { const f = () => set(true); window.addEventListener('route:wear-phone', f); return () => window.removeEventListener('route:wear-phone', f); }, []);
  useEffect(() => { if (!on) return; const t = setTimeout(() => set(false), 1800); return () => clearTimeout(t); }, [on]);
  return [on, set];
}

// Jump to: the driver's moments come from the phone's list; these are the watch-only versions.
export const wearJumps: Array<{ group: string; items: Array<readonly [string, string, object?]> }> = [
  { group: 'Wear OS only', items: [['Route as a progress ring', 'route', { view: 'Map', rv: '', sheet: '', stopDone: false, arrived: false }], ['Arrived · check in', 'route', { view: 'List', rv: '', sheet: '', arrived: true, stopDone: false }],
    ['Suggestion on the map', 'route', { view: 'Map', rv: 'suggest', sheet: '' }], ['Back on the road · 13:08', 'route', { view: 'List', rv: 'delayed', sheet: '', stopDone: true }],
    ['M-Pesa pending', 'pay', { pay: 'M-Pesa', paid: false }], ['Cash', 'pay', { pay: 'Cash', paid: false }], ['Credit', 'pay', { pay: 'Credit', paid: false }],
    ['Shop menu · call owner', 'shop', { sheet: 'menu' }], ['Shopfront photo needed', 'undelivered', { what: 'Closed', photo: false, sheet: '' }],
    ['Voice note', 'undelivered', { sheet: 'voice' }], ['Voice note check', 'undelivered', { sheet: 'voicecheck' }], ['Closed photo added', 'returning', { photo: true }],
    ['Zone mismatch', 'zone', { zone: 'Unchanged', stopDone: false }], ['Package waiting for signal', 'w-pkgwait'], ['Breakdown closed', 'closed'], ['Help on the way', 'help'], ['Stops paused', 'paused']] },
];
