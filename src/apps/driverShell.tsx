// Shared shell of the RouTe Driver app (Android, Material 3 Expressive on Pixel 11). Journey from the 05 Drive App file:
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

const initial = {
  checks: [true, true, true, false, false],
  soap: 6,
  pay: 'M-Pesa',
  paid: false,
  ticks: [false, false, false, false],
  zone: '',
  stopDone: false,
  view: 'List',
  arrived: false,
  what: '',
  sheet: '' as '' | 'problem' | 'menu' | 'checks' | 'voice' | 'voicecheck',
  note: '',
  loadDiff: false,
  rv: '' as '' | 'suggest' | 'applied' | 'lead' | 'offline' | 'online' | 'delayed' | 'shared',
  pick: {} as Record<string, string>,
  photo: false,
  undelivered: '',
  hopick: [false, false, false],
};
export const driverStore = createStore('driver', initial);

export const driverRoutes = ['waiting', 'today', 'stops', 'pretrip', 'load', 'route', 'shop', 'review', 'pay', 'deliver', 'zone', 'breakdown', 'sent', 'paused', 'rescue', 'help',
  'closed', 'complete', 'returns', 'fuel', 'vehicle', 'cash', 'package', 'pkgsent', 'arrived', 'counting', 'result', 'dayclosed', 'payments', 'alerts', 'more',
  'offday', 'changed', 'payfail', 'notconfirmed', 'codesent', 'returning', 'long', 'longsent', 'comeback', 'comewait', 'comeok', 'comeno', 'damaged', 'wants', 'shortlogged', 'fault', 'faultshared', 'blocked', 'reroute', 'accident', 'accidentsent', 'hoplan', 'howait', 'hodiffers', 'hodone', 'hoall', 'toreq', 'tocount', 'toplace', 'toroute', 'mvpick', 'mvchoose', 'mvplace', 'mvconfirm', 'mvlost', 'mvwait', 'mvok', 'cutoff', 'cutoffok', 'lock', 'blocker', 'safe', 'calling', 'camera', 'photoreview', 'undelivered', 'hopick'];

// [label, route, state to set first]
type J = readonly [string, string, object?];
const fresh = { stopDone: false, arrived: false, view: 'List', sheet: '', rv: '', loadDiff: false, pick: {}, photo: false, undelivered: '' };
const after13 = { ...fresh, stopDone: true };
export const driverJumps: Array<{ group: string; items: J[] }> = [
  { group: 'Start of Day', items: [['Waiting for the plan · 05:08', 'waiting'], ['Lock screen notification', 'lock'], ['Plan ready · 05:21', 'today'], ['Plan changed · 06:13', 'changed'], ['Off-day', 'offday'],
    ['Pre-trip check', 'pretrip'], ['Load check', 'load', { loadDiff: false, sheet: '', checks: [true, true, true, true, true] }], ['Load difference', 'load', { loadDiff: true, sheet: '', checks: [true, true, true, true, true] }],
    ['Checks not done', 'load', { loadDiff: false, sheet: 'checks', checks: [true, true, true, false, false] }], ['Moving blocker', 'blocker']] },
  { group: 'On Route', items: [['Route home · 11:40', 'route', fresh], ['Suggestion · 12:05', 'route', { ...fresh, rv: 'suggest' }], ['Changed by lead · 11:31', 'route', { ...fresh, rv: 'lead' }],
    ['Offline · 11:58', 'route', { ...fresh, rv: 'offline' }], ['Back online · 12:02', 'route', { ...fresh, rv: 'online' }], ['Today’s stops', 'stops']] },
  { group: 'At the Shop', items: [['Checked in', 'shop', { sheet: '' }], ['Review and pay', 'review', { paid: false, pay: 'M-Pesa' }], ['Payment failed', 'payfail'], ['M-Pesa not confirmed', 'notconfirmed'],
    ['Confirm delivery', 'deliver'], ['Damaged on delivery', 'damaged'], ['Zone check', 'zone', { zone: '', stopDone: false }], ['Mark undelivered', 'undelivered', { pick: {}, photo: false, sheet: '', note: '' }],
    ['Running long', 'long', { pick: {} }], ['Come back later', 'comeback', { pick: {} }], ['Lead declined', 'comeno'], ['Owner wants more', 'wants', { pick: {} }]] },
  { group: 'Problems', items: [['Problem types', 'route', { ...after13, sheet: 'problem' }], ['Breakdown', 'breakdown', after13], ['Rescue plan', 'rescue'], ['Flat tyre', 'fault', { ...after13, pick: {} }],
    ['Road blocked', 'blocked', { ...after13, pick: {} }], ['Accident · are you safe', 'safe'], ['Accident report', 'accident', { pick: {} }]] },
  { group: 'Load and Hand-offs', items: [['Hand over · plan', 'hoplan', { hopick: [false, false, false] }], ['Hand over · count differs', 'hodiffers'], ['Take over · request (KDC-407)', 'toreq'],
    ['Move goods · van (KDA-207)', 'mvpick', { pick: { veh: 'KDB-115 · Van · Moses A.' } }]] },
  { group: 'End of Route', items: [['Route complete', 'complete'], ['Day package', 'fuel'], ['Count result', 'result'], ['Day closed', 'dayclosed'], ['Cutoff warning (R-02)', 'cutoff']] },
];

export const kes = (n: number) => 'KES ' + n.toLocaleString('en-US');
export const PRODUCTS = [
  { name: 'Glucose biscuits', unit: 'case of 24', price: 520, qty: 6, noun: 'cases' },
  { name: 'Bar soap 800g', unit: 'case of 20', price: 580, qty: 6, noun: 'cases' },
  { name: 'Table salt 500g', unit: 'case of 24', price: 385, qty: 6, noun: 'cases' },
  { name: 'Matches', unit: 'carton of 10', price: 235, qty: 4, noun: 'cartons' },
];
export function useOrder() {
  const s = driverStore.use();
  const lines = PRODUCTS.map((p, i) => ({ ...p, q: i === 1 ? s.soap : p.qty }));
  return { lines, total: lines.reduce((t, l) => t + l.q * l.price, 0), cases: lines.reduce((t, l) => t + l.q, 0), s };
}

// ---------- Android shell: top app bar, content, navigation bar ----------
const TABS = [
  ['Route', IconRoute, 'route'], ['Stops', IconBuildingStore, 'stops'], ['Payments', IconCash, 'payments'], ['Alerts', IconBell, 'alerts'], ['More', IconDots, 'more'],
] as const;

export function Screen({ time, title, subtitle, onBack, actions, tab = 'Route', bottom, children, overlay, plain, large }: {
  time: string; title: string; subtitle?: string; onBack?: () => void; actions?: ReactNode; tab?: string; bottom?: ReactNode;
  children: ReactNode; overlay?: ReactNode; plain?: boolean; large?: boolean;
}) {
  useClock(time);
  const { ref, scrolled } = useScrolled<HTMLDivElement>();
  return (
    <div className="a-screen">
      <header className={cx('m3-top', scrolled && 'scrolled', large && 'large')}>
        {onBack && <IconButton icon={<IconArrowLeft size={24} />} label="Back" onClick={onBack} />}
        <div className="m3-top-text"><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>
        <div className="m3-top-actions">{actions}</div>
      </header>
      <div className={cx('a-content', plain && 'plain')} ref={ref}>{children}</div>
      {bottom && <div className="a-bottom">{bottom}</div>}
      <nav className="m3-nav" aria-label="Main">
        {TABS.map(([label, Icon, route]) => {
          const on = label === tab;
          return (
            <button key={label} type="button" className={cx('m3-nav-item', on && 'on')} aria-current={on ? 'page' : undefined}
              onClick={() => { haptic(); go(route === 'route' ? homeRoute() : route); }}>
              <span className="m3-pill"><Icon size={24} stroke={on ? 2.4 : 2} />{label === 'Alerts' && <i className="m3-dot" />}</span>
              <span>{label}</span>
            </button>
          );
        })}
      </nav>
      {overlay}
    </div>
  );
}
// "Route" returns to wherever the day currently is.
let lastRouteScreen = 'today';
export const homeRoute = () => lastRouteScreen;
export const remember = (r: string) => { if (!['stops', 'payments', 'alerts', 'more'].includes(r)) lastRouteScreen = r; };

export function BottomSheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="scrim" onClick={onClose}>
      <div className="m3-sheet" role="dialog" aria-modal="true" aria-label={title} onClick={e => e.stopPropagation()}>
        <span className="m3-grabber" aria-hidden /><h2>{title}</h2>{children}
      </div>
    </div>
  );
}

// ---------- Cargo View (Top), simplified from the 03 component ----------
export type Zone = { name: string; stacks: string; pct: number; state?: 'returning' | 'difference' | 'target' | 'picked' };
// Cargo View, simplified from the 03 component. view: top (lanes A and B), side (one lane) or back (rear doors open).
export function Cargo({ title, sub, zones, view = 'top', cols = 3, cab = 'left', at = '05:40', foot, weight, open = 'rear' }: {
  title: string; sub: string; zones: Zone[]; view?: 'top' | 'side' | 'back'; cols?: number; cab?: 'left' | 'right'; at?: string; foot?: [string, string]; weight?: string; open?: 'rear' | 'cab';
}) {
  const end = cab === 'left';
  const cabEl = view !== 'back' && <div className="cargo-cab"><span>Cab</span></div>;
  return (
    <Card className="cargo">
      <div className="row gap-8 center"><Badge tone="success" live>Live</Badge><span className="mono-s t-secondary">as of {at}</span></div>
      <div className="row between gap-8"><b className="mono-strong">{title}</b>{weight && <span className="mono-s">{weight}</span>}</div>
      <p className="t-small t-secondary">{sub}</p>
      <div className="cargo-scroll" ref={el => { if (el) el.scrollLeft = open === 'rear' && end && view !== 'back' ? el.scrollWidth : 0; }}>
        <div className={cx('cargo-truck', 'v-' + view, !end && 'cab-right')} style={{ width: view === 'back' ? '100%' : cols * 150 + 70 }} role="img" aria-label={title}>
          {end && cabEl}
          <div className="cargo-body">
            <div className="cargo-bay" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
              {zones.map(z => (
                <div key={z.name} className={cx('cargo-zone', z.pct === 0 && !z.state && 'empty', z.state && 'is-' + z.state)} style={{ ['--fill' as string]: z.pct + '%' }}>
                  <b>{z.name}</b><span className="mono-s">{z.stacks}</span><span className="mono-s cargo-pct">{z.pct}%</span>
                  {z.state === 'difference' && <IconAlertTriangle size={14} className="cargo-flag" aria-label="Difference" />}
                </div>
              ))}
            </div>
            {view === 'side' && <div className="cargo-wheels" aria-hidden><i /><i /></div>}
          </div>
          {!end && cabEl}
          {view === 'top' && <div className="cargo-doors" aria-hidden />}
        </div>
      </div>
      <div className="row between t-cap t-secondary"><span>{foot ? foot[0] : '◂ Front'}</span><span>{foot ? foot[1] : 'Rear doors ▸'}</span></div>
    </Card>
  );
}
export const CargoTop = ({ title, sub, zones, open, at }: { title: string; sub: string; zones: Zone[]; open?: 'rear' | 'cab'; at?: string }) => <Cargo title={title} sub={sub} zones={zones} open={open} at={at} />;
export const LOAD_PLAN: Zone[] = [
  { name: 'Front A', stacks: 'S15 · S16 · S17', pct: 90 }, { name: 'Middle A', stacks: 'S9 · S10 · S11', pct: 100 }, { name: 'Rear A', stacks: 'S1 · S2 · S5', pct: 100 },
  { name: 'Front B', stacks: 'S13 · S14 · S18', pct: 100 }, { name: 'Middle B', stacks: 'S7 · S8 · S12', pct: 100 }, { name: 'Rear B', stacks: 'S3 · S4 · S6', pct: 100 },
];
export const LOAD_RETURNS: Zone[] = [
  { name: 'Front A', stacks: 'Empty', pct: 0 }, { name: 'Middle A', stacks: 'Empty', pct: 0 }, { name: 'Rear A', stacks: 'Empty', pct: 0 },
  { name: 'Front B', stacks: 'S13 · 1 case returning', pct: 25, state: 'returning' }, { name: 'Middle B', stacks: 'Empty', pct: 0 },
  { name: 'Rear B', stacks: 'S6 · 14 cases returning', pct: 75, state: 'returning' },
];

