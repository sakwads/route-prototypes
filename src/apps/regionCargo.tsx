// iPad Cargo view, drawn to the tablet Cargo Views screens: the drawing card (view tabs, the cargo view card with
// freshness, title, capacity, the drawn vehicle in its bay and the caption, then the legend), the load meter, the
// placement card and the zones in unload order. Every zone is a button: it opens a popover with the orders it holds.
// The vehicle bodies (box truck, van, motorbike, box trailer) are the screens' own geometry, coloured with the tokens.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import {
  IconAlertCircle, IconAlertTriangle, IconArrowRight, IconChevronDown, IconTruck, IconArrowsExchange, IconBuildingWarehouse, IconCheck, IconCircleCheck, IconEye,
} from '@tabler/icons-react';
import { haptic } from '../lib/store';
import { Badge, Button, Freshness, cx, type Tone } from '../lib/ui';
import { leadStore } from './leadParts';
import { viewStore } from './regionShared';
import { SHOPS } from './regionPages';
import GEO_JSON from './cargoGeo.json';

// ---------- geometry ----------
type Part = ['P', string, number[], string | 0, string | 0, number, string | 0] | ['R', number, number, number, number, string] | ['W', number, number];
type Slot = { n: string; x: number; y: number; w: number; h: number; size?: 'Large' | 'Small' | 'Mini' };
type Geo = { w: number; h: number; parts: Part[]; zones: Slot[]; texts: Array<[string, number, number, number, string, string, string?]> };
const GEO = GEO_JSON as unknown as Record<string, Geo>;
const TOK: Record<string, string> = { sd: 'surface-default', sh: 'surface-high', sl: 'surface-low', bs: 'border-strong', bd: 'border-default', ap: 'action-primary-default', ts: 'text-secondary', tp: 'text-primary' };
const tok = (k: string | 0) => (k ? `var(--route-${TOK[k] ?? k})` : 'none');

function Body({ parts }: { parts: Part[] }) {
  return <>{parts.map((p, i) => {
    if (p[0] === 'R') return <rect key={i} x={p[1]} y={p[2]} width={p[3]} height={p[4]} rx={1.5} fill={tok(p[5])} />;
    if (p[0] === 'W') return (
      <g key={i} transform={`translate(${p[1]} ${p[2]})`} fill="none" stroke={tok('bs')} strokeLinecap="round">
        <circle cx={31} cy={31} r={31} fill={tok('sh')} strokeWidth={4} /><circle cx={31} cy={31} r={12} strokeWidth={2} /><circle cx={31} cy={31} r={4} strokeWidth={1.5} />
      </g>);
    const [, d, t, f, s, sw, dash] = p;
    const transform = t.length === 2 ? `translate(${t[0]} ${t[1]})` : `matrix(${t.join(' ')})`;
    return <path key={i} d={d} transform={transform} fill={tok(f)} stroke={s ? tok(s) : undefined} strokeWidth={s ? sw : undefined}
      strokeDasharray={dash || undefined} strokeLinecap={dash ? 'butt' : 'round'} strokeLinejoin="round" />;
  })}</>;
}

// ---------- data ----------
type Order = [string, string, string]; // stop, shop, units
type ZState = 'heavy' | 'ooo' | 'diff';
type ZD = { name: string; stops: string; pct: number; state?: ZState; orders: Order[]; status: [string, Tone]; source: string; room?: string };
type View = 'Top' | 'Left side' | 'Back' | 'Right side';
type ListRow = { id: string; empty?: string; flag?: boolean };
type VehDef = {
  geo: 'truck' | 'van' | 'bike' | 'large'; title: string; at: string; load: string; loadNote: string; over?: string;
  weight: [string, number]; volume: [string, number]; status: [string, 'success' | 'warning' | 'error'];
  dims: string; sub: Record<View, string>; page: Record<View, string>;
  zones: Record<string, ZD>; listNote?: string; list?: ListRow[];
};
const R01 = (n: number): Order => { const s = SHOPS.find(x => x.route === 'R-01' && x.stop === n)!; return ['S' + n, s.name, s.cases + ' cases']; };
const scan = 'Scanned at load-out · 05:32 · J. Otieno';
const reader = 'Cargo reader · checked 2 min ago';
const TRUCK_SUB: Record<View, string> = { Top: 'Plan view · box body, two split rear doors', 'Left side': 'Lane A · cab on the left', Back: 'Looking in from the rear doors', 'Right side': 'Lane B · mirrored, cab on the right' };
const z = (name: string, stops: string, pct: number, orders: Order[], status: [string, Tone], source: string, state?: ZState, room?: string): ZD => ({ name, stops, pct, orders, status, source, state, room });
const LOADED: [string, Tone] = ['Loaded', 'info'];
const ONBOARD: [string, Tone] = ['On board', 'info'];

const KCD_0540: VehDef = {
  geo: 'truck', title: 'KCD-104', at: '05:40', load: '5.6 t of 6.1 t', loadNote: '92% of weight · 92% of space', weight: ['5.6 of 6.1 t', 92], volume: ['25.8 of 28 m³', 92], status: ['Near full', 'warning'],
  dims: 'Cargo length 7.2 m · width 2.4 m · fill = share of zone in use', sub: TRUCK_SUB,
  page: { Top: 'Loaded at Ruaraka · 18 shops, one stack per stop, S1 at the rear doors · updated 05:40', 'Left side': 'Seen from the left · lane A, cab on the left · updated 05:40',
    Back: 'View from the rear doors · S1 sits nearest the doors · updated 05:40', 'Right side': 'Seen from the right · lane B, mirrored with the cab on the right · updated 05:40' },
  zones: {
    A1: z('Front A', 'S15 · S16 · S17', 90, [R01(15), R01(16), R01(17)], LOADED, scan),
    A2: z('Middle A', 'S9 · S10 · S11', 100, [R01(9), R01(10), R01(11)], LOADED, scan),
    A3: z('Rear A', 'S1 · S2 · S5', 100, [R01(1), R01(2), R01(5)], LOADED, scan),
    B1: z('Front B', 'S13 · S14 · S18', 100, [R01(13), R01(14), R01(18)], LOADED, scan),
    B2: z('Middle B', 'S7 · S8 · S12', 100, [R01(7), R01(8), R01(12)], LOADED, scan),
    B3: z('Rear B', 'S3 · S4 · S6', 100, [R01(3), R01(4), R01(6)], LOADED, scan),
  },
  listNote: 'One stack per stop, S1 to S18, loaded so the first stops sit at the rear doors. Read-only; changes go back to the loading crew.',
  list: [{ id: 'A3' }, { id: 'B3' }, { id: 'A2' }, { id: 'B2' }, { id: 'B1' }, { id: 'A1' }],
};
const KCD_1034: VehDef = {
  ...KCD_0540, at: '10:34', load: '4.1 t of 6.1 t', loadNote: '68% of weight · 65% of space', weight: ['4.1 of 6.1 t', 68], volume: ['18.2 of 28 m³', 65], status: ['Within capacity', 'success'],
  page: { Top: '8 of 18 shops done · 4.1 of 6.1 t left · updated 10:34', 'Left side': 'Seen from the left · lane A, cab on the left · updated 10:34',
    Back: 'View from the rear doors · Rear A emptied, S6 coming back · updated 10:34', 'Right side': 'Seen from the right · lane B, mirrored with the cab on the right · updated 10:34' },
  zones: {
    ...KCD_0540.zones,
    A1: { ...KCD_0540.zones.A1, status: ONBOARD, source: reader }, A2: { ...KCD_0540.zones.A2, status: ONBOARD, source: reader }, B1: { ...KCD_0540.zones.B1, status: ONBOARD, source: reader },
    A3: z('Rear A', 'Empty', 0, [], ['Delivered', 'success'], reader, undefined, 'room for about 24 cases'),
    B2: z('Middle B', 'S12', 35, [R01(12)], ONBOARD, reader),
    B3: z('Rear B', 'S6 · coming back', 45, [['S6', 'Roysambu Kiosk', '14 cases · shop closed']], ['Coming back', 'warning'], reader, 'diff'),
  },
  listNote: 'Peter Mwangi · 8 of 18 shops done. S1 to S5, S7 and S8 are delivered; S6 was closed and comes back.',
};
const KDC: VehDef = {
  geo: 'truck', title: 'KDC-407', at: '06:24', load: '14.7 t of 13.5 t', loadNote: '100% of space', over: 'Over by 1.2 t',
  weight: ['14.7 of 13.5 t', 100], volume: ['28 of 28 m³', 100], status: ['Over capacity', 'error'], dims: 'Cargo length 7.2 m · width 2.4 m · fill = share of zone in use', sub: TRUCK_SUB,
  page: { Top: 'Over by 1.2 t · unload Kahawa Wholesale’s 96 cases before 07:00 · updated 06:24', 'Left side': 'Seen from the left · lane A, cab on the left · updated 06:24',
    Back: 'View from the rear doors · Rear B holds Kahawa Wholesale’s 96 cases · updated 06:24', 'Right side': 'Seen from the right · lane B, mirrored with the cab on the right · updated 06:24' },
  zones: {
    A1: z('Front A', 'S3', 100, [['S3', 'Zimmerman Kiosk +3', '34 crates']], LOADED, 'Scanned at load-out · 06:20 · M. Achieng'),
    A2: z('Middle A', 'S2', 100, [['S2', 'Mwiki Fresh +3', '38 crates']], LOADED, 'Scanned at load-out · 06:20 · M. Achieng'),
    A3: z('Rear A', 'S1', 100, [['S1', 'Kasarani Duka +3', '40 crates']], LOADED, 'Scanned at load-out · 06:20 · M. Achieng'),
    B1: z('Front B', 'S4', 100, [['S4', 'Kahawa West Shop +3', '32 crates']], LOADED, 'Scanned at load-out · 06:20 · M. Achieng'),
    B2: z('Middle B', 'S2', 100, [['S2', 'Sunton Mini Mart +2', '36 crates']], LOADED, 'Scanned at load-out · 06:20 · M. Achieng'),
    B3: z('Rear B', 'S1 · R-03', 100, [['S1', 'Kahawa Wholesale', '96 cases · now on R-03']], ['Heavy · unload', 'warning'], 'Scanned at load-out · 06:20 · M. Achieng', 'heavy'),
  },
  listNote: 'Kahawa Wholesale’s 96 cases were loaded here at 06:20, but the 05:14 fix put them on R-03 (KDA-219). Rear B is heavy.',
  list: [{ id: 'A3' }, { id: 'B3', flag: true }, { id: 'A2' }, { id: 'B2' }, { id: 'A1' }, { id: 'B1' }],
};
const VAN: VehDef = {
  geo: 'van', title: 'KBX-118', at: '13:10', load: '800 kg of 1.6 t', loadNote: '50% of weight · 39% of space', weight: ['0.8 of 1.6 t', 50], volume: ['2.1 of 5.4 m³', 39], status: ['Within capacity', 'success'],
  dims: 'Cargo length 3.2 m · width 1.7 m · fill = share of zone in use',
  sub: { Top: 'Plan view · rear doors and side doors', 'Left side': 'Lane A · cab on the left', Back: 'Looking in from the rear doors', 'Right side': 'Lane B · mirrored, cab on the right' },
  page: { Top: 'R-06 · Daniel Otieno · 9 of 14 shops done · 0.8 of 1.6 t left · updated 13:10', 'Left side': 'Seen from the left · lane A, side door beside Front A · updated 13:10',
    Back: 'Seen from the rear doors · Rear A and Rear B · updated 13:10', 'Right side': 'Seen from the right · lane B, Front B empty · updated 13:10' },
  zones: {
    A1: z('Front A', 'S4', 100, [['S4', 'Eastleigh Mini Mart', '8 crates'], ['S4', 'California Stores', '7 crates'], ['S4', 'Juja Road Duka', '5 crates']], ONBOARD, reader),
    A2: z('Rear A', 'S3', 75, [['S3', 'Ngara Corner Store', '7 crates'], ['S3', 'Ngara Market Kiosk', '5 crates']], ONBOARD, reader),
    B1: z('Front B', 'Empty', 0, [], ['Free for top-ups', 'neutral'], reader, undefined, 'room for about 20 crates'),
    B2: z('Rear B', 'S3', 50, [['S3', 'Pangani Fresh', '8 crates']], ONBOARD, reader),
  },
  listNote: 'R-06 · Daniel Otieno · 9 of 14 shops done. Side doors open at the front zones.',
  list: [{ id: 'A2' }, { id: 'B2' }, { id: 'A1' }, { id: 'B1', empty: 'Empty' }],
};
const BIKE: VehDef = {
  geo: 'bike', title: 'KMF-318', at: '13:10', load: '90 kg of 120 kg', loadNote: '75% of weight · 67% of space', weight: ['90 of 120 kg', 75], volume: ['0.12 of 0.24 m³', 50], status: ['Within capacity', 'success'],
  dims: 'Box 2 crates · panniers 1 each · max 120 kg',
  sub: { Top: 'Plan view · box and panniers', 'Left side': 'Left side · box and near pannier', Back: 'Looking from behind', 'Right side': 'Right side · box and far pannier' },
  page: { Top: 'Brian Ouma · Kasarani top-ups · 3 drops left · 90 of 120 kg · updated 13:10', 'Left side': 'Seen from the left · box and Pannier A · updated 13:10',
    Back: 'Seen from behind · box above, panniers either side · updated 13:10', 'Right side': 'Seen from the right · box and Pannier B · updated 13:10' },
  zones: {
    Box: z('Box', 'S1', 100, [['S1', 'Kasarani Duka', '2 crates']], ONBOARD, reader),
    A: z('Pannier A', 'S2', 100, [['S2', 'Mwiki Kiosk', '1 crate']], ONBOARD, reader),
    B: z('Pannier B', 'Empty', 0, [], ['Free for a top-up', 'neutral'], reader, undefined, 'room for 1 crate'),
  },
  listNote: 'Small-shop top-ups around Kasarani · Brian Ouma · 3 drops left.',
  list: [{ id: 'Box' }, { id: 'A' }, { id: 'B', empty: 'Empty' }],
};
const band = (b: number, l: string): ZD => b <= 2
  ? z(`Band ${b} · ${l}`, 'S1', 100, [['S1', 'Pwani Wholesale, Mombasa', '3.4 t']], ['Leg 3 · Mombasa', 'info'], 'Mombasa region · cargo reader · 09:15')
  : z(`Band ${b} · ${l}`, 'Empty', 0, [], ['Delivered', 'success'], b === 3 ? 'Emptied at Voi · Mwanga Mart · Mon 14:20' : 'Emptied at Machakos · Kilele Cash & Carry · Mon 08:10', undefined, 'room for about 3.5 t');
const LARGE: VehDef = {
  geo: 'large', title: 'KDK-512', at: '09:15', load: '13.5 t of 28 t', loadNote: '48% of weight · 50% of space', weight: ['13.5 of 28 t', 48], volume: ['43 of 86 m³', 50], status: ['Within capacity', 'success'],
  dims: 'Trailer length 12.2 m · width 2.5 m · fill = share of zone in use',
  sub: { Top: 'Plan view · box trailer, two split rear doors', 'Left side': 'Lane A · tractor on the left', Back: 'From the rear doors · nearest load 6.1 m in', 'Right side': 'Lane B · mirrored, tractor on the right' },
  page: { Top: 'Front half loaded for Mombasa, rear half empty · read-only here · updated 09:15', 'Left side': 'Seen from the left · bands 1–2 full on all three tiers · read-only here · updated 09:15',
    Back: 'Large-order trip, day 3 of 5 · with Mombasa region until Thu 14:00 · updated 09:15', 'Right side': 'Seen from the right · bands 1–2 full on all three tiers · read-only here · updated 09:15' },
  zones: Object.fromEntries([1, 2, 3, 4].flatMap(b => [['A' + b, band(b, 'A')], ['B' + b, band(b, 'B')]])),
};

// A drawn slot to the zone it shows: large-trailer tiers (A1t3) and the back tiers (T3 · A) use their band's data.
function slotZone(v: VehDef, id: string): [string, ZD | undefined, string] {
  if (v.geo === 'large') {
    const t = id.match(/^([AB]\d)t(\d)$/); if (t) { const zd = v.zones[t[1]]; return [t[1], zd, `${zd.name} · tier ${t[2]}`]; }
    const b = id.match(/^T(\d) · ([AB])$/); if (b) { const zd = v.zones[b[2] + '2']; return [b[2] + '2', zd, id]; }
  }
  const zd = v.zones[id]; return [id, zd, zd?.name ?? id];
}

// ---------- zone ----------
const STATE_ICON: Record<ZState, typeof IconAlertTriangle> = { heavy: IconAlertTriangle, ooo: IconArrowsExchange, diff: IconAlertCircle };
function ZoneBox({ slot, zd, label, sel, onPick }: { slot: Slot; zd: ZD; label: string; sel: boolean; onPick: () => void }) {
  const size = slot.size ?? 'Large';
  const Icon = sel ? IconCheck : zd.state ? STATE_ICON[zd.state] : null;
  const fillH = zd.pct <= 0 ? 0 : Math.max(6, Math.round(slot.h * Math.min(zd.pct, 100) / 100));
  const style: CSSProperties = { left: slot.x, top: slot.y, width: slot.w, height: slot.h };
  const pct = <span className="cz-pct">{zd.pct}%</span>;
  return (
    <button type="button" className={cx('cz', 'cz-' + size.toLowerCase(), zd.state && 'cz-' + zd.state, sel && 'on', zd.pct <= 0 && 'cz-empty')} style={style}
      aria-pressed={sel} aria-label={`${label} · ${zd.pct}% · ${zd.stops}${zd.state === 'heavy' ? ' · heavy' : zd.state === 'diff' ? ' · difference' : ''}`} onClick={onPick}>
      <span className="cz-fill" style={{ height: fillH }} />
      <svg className="cz-edge" aria-hidden><rect x="0.5" y="0.5" width={slot.w - 1} height={slot.h - 1} rx="5.5" /></svg>
      {size === 'Large' && <><span className="cz-name">{label}</span><span className="cz-stops">{zd.stops}</span>{pct}{Icon && <Icon className="cz-icon" size={14} stroke={2} aria-hidden />}</>}
      {size === 'Small' && <span className="cz-mid">{pct}<span className="cz-stops">{zd.stops}{Icon && <Icon size={14} stroke={2} aria-hidden />}</span></span>}
      {size === 'Mini' && <span className="cz-mini">{pct}{Icon && <Icon size={14} stroke={2} aria-hidden />}</span>}
    </button>
  );
}

const OrderChip = ({ o, onOpen, picked }: { o: Order; onOpen?: () => void; picked?: boolean }) => {
  const inner = <>{picked && <IconCheck size={14} stroke={2} aria-hidden />}<span className={picked ? 'oc-stop picked' : 'oc-stop'}>{o[0]}</span><b>{o[1]}</b><span>{o[2]}</span></>;
  return onOpen ? <button type="button" className={cx('ochip', picked && 'on')} onClick={onOpen}>{inner}</button> : <span className={cx('ochip', picked && 'on')}>{inner}</span>;
};
const shopIndex = (name: string) => SHOPS.findIndex(s => s.name === name);
const openShop = (name: string) => { const i = shopIndex(name); if (i >= 0) { haptic(); leadStore.set({ sheet: 'shop-' + i }); } };

function ZonePop({ slot, zd, label, v, geo, onClose }: { slot: Slot; zd: ZD; label: string; v: VehDef; geo: Geo; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    const down = (e: PointerEvent) => { const t = e.target as HTMLElement; if (ref.current && !ref.current.contains(t) && !t.closest('.cz, .zl-row')) onClose(); };
    window.addEventListener('keydown', key); window.addEventListener('pointerdown', down);
    return () => { window.removeEventListener('keydown', key); window.removeEventListener('pointerdown', down); };
  }, [onClose]);
  const left = Math.max(-16, Math.min(slot.x - 16, geo.w - 320));
  const top = slot.y + slot.h + 2;
  const first = zd.orders.find(o => shopIndex(o[1]) >= 0);
  const summary = zd.pct <= 0 ? `Empty · ${zd.room ?? 'free space'}` : `${zd.pct}% full · ${zd.orders.length} ${zd.orders.length === 1 ? 'order' : 'orders'}`;
  return (
    <div ref={ref} className="zpop" role="dialog" aria-label={`${label} · ${v.title}`} style={{ left, top }}>
      <span className="zpop-tail" style={{ left: slot.x - left + 16 }} aria-hidden />
      <div className="zpop-win">
        <div className="col gap-2"><b className="zpop-title">{label} · {v.title}</b><span className="zpop-sum">{summary}</span></div>
        {zd.orders.length > 0 && <div className="col gap-4">{zd.orders.map(o => <OrderChip key={o[0] + o[1]} o={o} onOpen={shopIndex(o[1]) >= 0 ? () => openShop(o[1]) : undefined} />)}</div>}
        <span className="zpop-src">{zd.source}</span>
        <Badge tone={zd.status[1]}>{zd.status[0]}</Badge>
        {first && <button type="button" className="zpop-link" onClick={() => openShop(first[1])}>View orders<IconArrowRight size={14} stroke={2} aria-hidden /></button>}
      </div>
    </div>
  );
}

// ---------- drawing ----------
function Drawing({ v, view, sel, onSel }: { v: VehDef; view: View; sel: string; onSel: (id: string) => void }) {
  const geo = GEO[`${v.geo}-${view}`];
  const fill = (t: string) => t.replace(/\{(\w+)\}/g, (_, id: string) => {
    const zd = v.zones[id]; if (!zd) return id;
    return v.geo === 'bike' ? `${zd.name} · ${zd.pct <= 0 ? 'empty' : zd.stops}` : zd.stops;
  });
  const picked = geo.zones.find(s => s.n.replace(/^Zone /, '') === sel);
  const pz = picked ? slotZone(v, sel) : null;
  return (
    <div className="cg-draw" style={{ width: geo.w, height: geo.h }}>
      <svg className="cg-body" width={geo.w} height={geo.h} viewBox={`0 0 ${geo.w} ${geo.h}`} aria-hidden overflow="visible"><Body parts={geo.parts} /></svg>
      {geo.texts.map(([t, x, y, w, style, , align], i) => (
        <span key={i} className={cx('cg-lbl', style === 'Medium' && 'med')} style={align === 'c' ? { left: x, top: y, width: w, textAlign: 'center' } : { left: x, top: y }}>{fill(t)}</span>
      ))}
      {geo.zones.map(slot => {
        const id = slot.n.replace(/^Zone /, '');
        const [, zd, label] = slotZone(v, id); if (!zd) return null;
        return <ZoneBox key={id} slot={slot} zd={zd} label={label} sel={sel === id} onPick={() => { haptic(); onSel(sel === id ? '' : id); }} />;
      })}
      {picked && pz?.[1] && <ZonePop slot={picked} zd={pz[1]} label={pz[2]} v={v} geo={geo} onClose={() => onSel('')} />}
    </div>
  );
}

const LEGEND: Array<[string, string]> = [['in', 'In use'], ['free', 'Free space'], ['sel', 'Selected'], ['heavy', 'Heavy'], ['ooo', 'Out of order'], ['diff', 'Difference'], ['door', 'Doors and curtains']];
const LegendIcon = { sel: IconCheck, heavy: IconAlertTriangle, ooo: IconArrowsExchange, diff: IconAlertCircle } as Record<string, typeof IconCheck>;
const Legend = () => (
  <div className="cg-legend">{LEGEND.map(([k, l]) => { const I = LegendIcon[k]; return <span key={k}><i className={'sw sw-' + k} aria-hidden>{I && <I size={12} stroke={2} />}</i>{l}</span>; })}</div>
);

// ---------- zone marker (mini position map) ----------
function Marker({ v, id, mirror }: { v: VehDef; id: string; mirror: boolean }) {
  if (v.geo === 'bike') return (
    <span className="zmark bike" aria-hidden><span className="col"><i className={cx(id === 'A' && 'on')} /><i className={cx(id === 'B' && 'on')} /></span><i className={cx('tall', id === 'Box' && 'on')} /></span>
  );
  const cols = v.geo === 'van' ? 2 : 3;
  const lane = id[0] === 'A' ? 0 : 1, c = Number(id[1]) - 1, col = mirror ? cols - 1 - c : c;
  return <span className={cx('zmark', 'c' + cols)} aria-hidden>{[0, 1].flatMap(r => Array.from({ length: cols }, (_, k) => <i key={r + '-' + k} className={cx(r === lane && k === col && 'on')} style={{ gridRow: r + 1, gridColumn: k + 1 }} />))}</span>;
}

// ---------- cards ----------
function LoadCard({ v, children }: { v: VehDef; children?: ReactNode }) {
  const tone = v.status[1];
  const bar = (label: string, [val, pct]: [string, number]) => (
    <div className="lm-row"><div className="row between"><span className="lm-label">{label}</span><span className="lm-val">{val}</span></div>
      <div className="lm-bar" role="meter" aria-label={label} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><i className={'lb-' + tone} style={{ width: Math.min(pct, 100) + '%' }} /></div></div>
  );
  return (
    <section className="cg-card lm">
      <div className="row between center gap-8"><div className="col gap-2"><b className="cg-h">Load · {v.title}</b><Badge tone={tone}>{v.status[0]}</Badge></div><Freshness at={v.at} /></div>
      {bar('Weight', v.weight)}{bar('Volume', v.volume)}
      {children}
    </section>
  );
}

function TripCard() {
  const legs: Array<[string, string, string, Tone, 'done' | 'now' | 'next']> = [
    ['Leg 1 · Machakos · Kilele Cash & Carry', 'Nairobi region · Mon 06:00 → 08:10', 'Delivered', 'success', 'done'],
    ['Leg 2 · Voi · Mwanga Mart', 'Handed to Mombasa region · Mon 08:30 → 14:20', 'Delivered', 'success', 'done'],
    ['Leg 3 · Mombasa · Pwani Wholesale', 'Mombasa region · Wed 06:00 → 10:30', 'In progress', 'info', 'now'],
    ['Return · Nairobi warehouse', 'Mombasa to Nairobi region · Thu 14:00 → Fri 16:00', 'Planned', 'neutral', 'next'],
  ];
  return (
    <section className="cg-card trip">
      <div className="row between gap-12"><div className="col gap-2"><b className="cg-h m">KDK-512 · Large order trip</b><span className="t-small t-secondary">Day 3 of 5 · back Fri</span></div><Badge tone="info">On trip</Badge></div>
      <span className="custody"><IconBuildingWarehouse size={16} stroke={2} aria-hidden />With Mombasa region until Thu 14:00</span>
      <ol className="legs">{legs.map(([t, d, b, tone, st], i) => (
        <li key={t} className={'leg ' + st}><span className="rail" aria-hidden><i />{i < legs.length - 1 && <em />}</span>
          <span className="col gap-2 grow"><b>{t}</b><small>{d}</small></span><Badge tone={tone}>{b}</Badge></li>))}</ol>
      <p className="t-cap t-secondary">Can dispatch: the holding region’s lead or deputy, or the national lead or deputy.</p>
    </section>
  );
}

// ---------- page ----------
export const VEH_LABELS: Array<[string, string]> = [['kcd', 'Box truck'], ['van', 'Van'], ['bike', 'Motorbike'], ['large', 'Large-order trip']];
export function useCargo() {
  const s = leadStore.use(), vs = viewStore.use();
  const [sel, setSel] = useState('');
  const pre = s.phase === 'dispatch' || s.phase === 'loadout';
  const v: VehDef = s.veh === 'kdc' ? KDC : s.veh === 'van' ? VAN : s.veh === 'bike' ? BIKE : s.veh === 'large' ? LARGE : pre ? KCD_0540 : KCD_1034;
  const view = (['Top', 'Left side', 'Back', 'Right side'].includes(vs.cargoView) ? vs.cargoView : 'Top') as View;
  const zd = sel ? slotZone(v, sel)[1] : undefined;
  const subtitle = s.veh === 'kcd' && s.phase === 'loadout' && !s.placedOk && !zd ? '3 units have no zone yet · scan before 07:00 · updated 06:40'
    : zd ? (zd.pct <= 0 ? `${slotZone(v, sel)[2]} is empty · ${zd.room ?? 'free space'} · read-only · updated ${v.at}`
      : `${slotZone(v, sel)[2]} holds ${zd.orders.length} ${zd.orders.length === 1 ? 'order' : 'orders'} for ${zd.stops.replace(' · coming back', '')} · read-only · updated ${v.at}`)
    : v.page[view];
  return { s, v, view, sel, setSel, subtitle };
}

export function CargoBody({ c }: { c: ReturnType<typeof useCargo> }) {
  const { s, v, view, sel, setSel } = c;
  const unplaced = s.veh === 'kcd' && s.phase === 'loadout' && !s.placedOk;
  const over = s.veh === 'kdc' && !s.overOk;
  const large = v.geo === 'large';
  const setView = (t: View) => { haptic(); setSel(''); viewStore.set({ cargoView: t }); };
  // Picking a zone in the list shows it in a view where it is drawn.
  const pickFromList = (id: string) => {
    haptic();
    if (sel === id) { setSel(''); return; }
    const drawn = (vw: View) => GEO[`${v.geo}-${vw}`].zones.some(sl => sl.n.replace(/^Zone /, '') === id);
    if (!drawn(view)) viewStore.set({ cargoView: 'Top' });
    setSel(id);
  };
  const custody = large && <span className="custody"><IconEye size={16} stroke={2} aria-hidden />Mombasa region dispatches this truck</span>;
  const capacity = (
    <div className="cv-cap">
      <span className="cv-load">{v.load}</span>
      {v.over && !s.overOk && <Badge tone="error">{v.over}</Badge>}
      <span className={cx('cv-note', v.over && 'pri')}>{s.veh === 'kdc' && s.overOk ? '13.5 t of 13.5 t · 96 cases off at 06:51' : v.loadNote}</span>
    </div>
  );
  const stage = (
    <section className={cx('cg-stage', large && view === 'Back' && 'narrow')}>
      <div className="cg-top">
        <div className="cg-tabs" role="tablist" aria-label="View">{(['Top', 'Left side', 'Back', 'Right side'] as View[]).map(t =>
          <button key={t} type="button" role="tab" aria-selected={view === t} className={cx(view === t && 'on')} onClick={() => setView(t)}>{t}</button>)}</div>
        {!(large && view === 'Back') && custody}
      </div>
      <div className="cv">
        <Freshness at={v.at} />
        <div className="cv-head"><div className="col gap-2"><b className="cv-title">{v.title} · {view === 'Left side' ? 'Left' : view === 'Right side' ? 'Right' : view}</b><span className="cv-sub">{v.sub[view]}</span></div>{capacity}</div>
        <div className="cv-bay"><Drawing v={v} view={view} sel={sel} onSel={setSel} /></div>
        <span className="cv-cap-line">{v.dims}</span>
      </div>
      <Legend />
    </section>
  );
  if (large) return view === 'Back'
    ? <div className="cg-split">{stage}<div className="col gap-16 cg-side">{custody}<LoadCard v={v} /><TripCard /></div></div>
    : <div className="cg-page">{stage}<LoadCard v={v} /></div>;

  const rows = v.list ?? [];
  return (
    <div className="cg-page">
      {stage}
      <div className="cg-panel">
        <div className="col gap-12 cg-loadcol">
          <LoadCard v={v}>
            {over && <div className="over-note"><IconAlertCircle size={16} stroke={2} aria-hidden /><span>Over by 1.2 t. Unload Kahawa Wholesale’s 96 cases; they moved to R-03 at 05:14.</span></div>}
            {over && <Button variant="primary" onClick={() => leadStore.set({ overOk: true })}>Ask crew to unload 96 cases</Button>}
            {s.veh === 'kdc' && s.overOk && <Badge tone="success">Crew unloaded 96 cases · 06:51</Badge>}
          </LoadCard>
          {unplaced ? (
            <section className="cg-card place warn">
              <div className="row gap-8"><IconAlertTriangle size={16} stroke={2} className="ic-warn" aria-hidden /><div className="col gap-2"><b className="cg-h m">Unplaced · 3 units</b><span className="t-cap t-secondary">Loaded at 05:31 but not scanned to a zone. Scan them before the truck leaves at 07:00.</span></div></div>
              <div className="row gap-4 wrap"><OrderChip o={['S11', 'Githurai Corner Shop', '2 crates']} onOpen={() => openShop('Githurai Corner Shop')} /><OrderChip o={['S12', 'Kahawa West Duka', '1 crate']} onOpen={() => openShop('Kahawa West Duka')} /></div>
              <Button size="sm" onClick={() => { haptic(); leadStore.set({ placedOk: true }); }}>Assign zone</Button>
            </section>
          ) : (
            <section className="cg-card place">
              <div className="row gap-8"><IconCircleCheck size={16} stroke={2} className="ic-ok" aria-hidden /><div className="col gap-2"><b className="cg-h m">All units placed</b><span className="t-cap t-secondary">Every unit on {v.title} has a zone.</span></div></div>
            </section>
          )}
        </div>
        <section className="cg-card zl">
          <b className="cg-h">Zones in unload order</b>
          {v.listNote && <p className="t-cap t-secondary">{v.listNote}</p>}
          <div className="col">{rows.map(r => {
            const zd = v.zones[r.id]; const on = sel === r.id; const empty = zd.pct <= 0;
            const o: Order = zd.orders.length === 1 ? zd.orders[0] : [zd.stops.replace(/ · /g, ', '), `${zd.orders[0]?.[1] ?? ''} +${zd.orders.length - 1}`, `${zd.orders.reduce((n, x) => n + (parseInt(x[2]) || 0), 0)} ${zd.orders[0]?.[2].replace(/^[\d.]+ /, '').replace(/ ·.*/, '') ?? ''}`];
            return (
              <button key={r.id} type="button" className={cx('zl-row', on && 'on')} aria-pressed={on} onClick={() => pickFromList(r.id)}>
                <Marker v={v} id={r.id} mirror={view === 'Right side'} />
                <span className="zl-name">{zd.name}</span>
                {empty ? <span className="zl-empty">{r.empty ?? (zd.status[0] === 'Delivered' ? 'Empty · delivered' : 'Empty')}</span>
                  : <span className={cx('ochip', on && 'on', r.flag && 'flag')}>{on ? <IconCheck size={14} stroke={2} aria-hidden /> : r.flag ? <IconAlertTriangle size={14} stroke={2} aria-hidden /> : null}<span className={on ? 'oc-stop picked' : 'oc-stop'}>{o[0]}</span><b>{o[1]}</b><span>{o[2]}</span></span>}
              </button>
            );
          })}</div>
        </section>
      </div>
    </div>
  );
}

// Which vehicle the page shows (a prototype control): a compact menu in the toolbar so the title and subtitle keep one line.
export const VehicleSwitch = ({ veh }: { veh: string }) => {
  const labels: Array<[string, string]> = [...VEH_LABELS, ...(veh === 'kdc' ? [['kdc', 'KDC-407 · over capacity'] as [string, string]] : [])];
  return (
    <label className="glass veh-pick"><IconTruck size={18} stroke={2} aria-hidden />
      <select aria-label="Vehicle" value={labels.some(l => l[0] === veh) ? veh : 'kcd'} onChange={e => { haptic(); leadStore.set({ veh: e.target.value }); }}>
        {labels.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
      </select><IconChevronDown size={16} stroke={2} aria-hidden /></label>
  );
};

// The cargo view card on its own (the truck sheet's Load tab): same drawing, zones clickable.
export function CargoViewCard({ veh, view = 'Top' }: { veh: 'kcd0540' | 'kcd'; view?: View }) {
  const [sel, setSel] = useState('');
  const v = veh === 'kcd0540' ? KCD_0540 : KCD_1034;
  return (
    <div className="col gap-12 center-x">
      <div className="cv">
        <Freshness at={v.at} />
        <div className="cv-head"><div className="col gap-2"><b className="cv-title">{v.title} · {view}</b><span className="cv-sub">{v.sub[view]}</span></div>
          <div className="cv-cap"><span className="cv-load">{v.load}</span><span className="cv-note">{v.loadNote}</span></div></div>
        <div className="cv-bay"><Drawing v={v} view={view} sel={sel} onSel={setSel} /></div>
        <span className="cv-cap-line">{v.dims}</span>
      </div>
      <Legend />
    </div>
  );
}
