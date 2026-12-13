import '@fontsource-variable/figtree';
import '@fontsource/dm-mono/latin-400.css';
import '@fontsource/dm-mono/latin-500.css';
import '@fontsource/roboto/latin-500.css';
import './tokens/tokens.css';
import './styles.css';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { IconDeviceMobile, IconDeviceTablet, IconBrandAndroid, IconBrandApple, IconBook2, IconDeviceWatch, IconLink, IconRefresh, IconSun, IconMoon, IconDeviceDesktop, IconArrowRight, IconArrowDown, IconCheck, IconExternalLink } from '@tabler/icons-react';
import { devices, deviceFromLocation, type Device } from './devices';
import { Frame, isRealDevice } from './shell/Frame';
import { go, setTheme, useTheme, type ThemePref } from './lib/store';
import { cx } from './lib/ui';
import { installNotWired } from './lib/notWired';
import { DriverApp, driverStore, driverRoutes, driverJumps } from './apps/driver';
import { LeadApp, leadRoutes } from './apps/lead';
import { RegionApp, regionRoutes } from './apps/region';
import { leadStore, leadJumps } from './apps/leadParts';
import { CommandApp, commandStore, commandRoutes } from './apps/command';
import { WatchLeadApp, watchRoutes, watchJumps, runWatchJump, watchStore } from './apps/watchLead';
import { WearApp, wearRoutes, wearJumps } from './apps/wear';

const routesFor = (d: Device) => d.layout === 'watch' ? (d.app === 'driver' ? wearRoutes : watchRoutes) : d.app === 'driver' ? driverRoutes : d.app === 'command' ? commandRoutes : d.layout === 'tablet' ? regionRoutes : leadRoutes;
const AppFor = ({ d }: { d: Device }) => d.layout === 'watch' ? (d.app === 'driver' ? <WearApp /> : <WatchLeadApp />) : d.app === 'driver' ? <DriverApp /> : d.app === 'command' ? <CommandApp /> : d.layout === 'tablet' ? <RegionApp /> : <LeadApp />;

type Jump = { group: string; items: Array<{ label: string; run: () => void }> };
function jumpsFor(d: Device): Jump[] {
  if (d.layout === 'watch' && d.app === 'lead') return watchJumps.map(g => ({ group: g.group, items: g.items.map(j => ({ label: j[0], run: () => runWatchJump(j) })) }));
  if (d.app === 'driver') {
    return [...(d.id === 'wearos' ? wearJumps : []), ...driverJumps].map(g => ({ group: g.group, items: g.items.map(([label, route, patch]) => ({ label, run: () => { if (patch) driverStore.set(patch as never); go(route); } })) }));
  }
  if (d.app === 'lead') {
    const tab = d.layout === 'tablet';
    return leadJumps.map(g => ({ group: g.group, items: g.items.filter(i => (tab ? i[3] : i[2])).map(([label, patch, phone, pad]) => ({ label, run: () => { leadStore.set(patch as never); go(tab ? pad : phone); } })) })).filter(g => g.items.length);
  }
  const c = (label: string, route: string, patch: object = {}) => ({ label, run: () => { commandStore.set({ sheet: '', region: '', between: false, ...patch } as never); go(route); } });
  return [{ group: 'Central Command · Wed 18:50', items: [c('Overview', 'overview'), c('Regions', 'regions'), c('Held truck KDK-512', 'regions', { region: 'Mombasa', sheet: 'held' }), c('Nairobi read-only', 'regions', { region: 'Nairobi' }), c('Between regions', 'regions', { between: true }),
    c('Fleet use by hour', 'fleet', { fleet: 'By hour' }), c('Fleet timeline', 'fleet', { fleet: 'Timeline' }), c('Truck day KBT-221', 'fleet', { fleet: 'Timeline', sheet: 'truck' }), c('Costs · fuel', 'costs', { costs: 'Fuel' }), c('Costs · route margin', 'costs', { costs: 'Route margin' }), c('Stock · low at Ruaraka', 'stock', { transfer: false }),
    c('Stock · approve transfer', 'stock', { transfer: false, sheet: 'transfer' })] }];
}
function resetFor(d: Device) {
  if (d.layout === 'watch' && d.app === 'lead') watchStore.reset();
  (d.app === 'driver' ? driverStore : d.app === 'command' ? commandStore : leadStore).reset();
  go(routesFor(d)[0]);
}

const deviceIcon = (d: Device) => d.layout === 'watch' ? IconDeviceWatch : d.id === 'android' ? IconBrandAndroid : d.layout === 'tablet' ? IconDeviceTablet : d.app === 'command' ? IconBook2 : IconBrandApple;

function Mark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 96 96" fill="none" aria-hidden>
      <rect width="96" height="96" rx="24" fill="#114C5A" />
      <path d="M32 62V28H52C62 28 68 34 68 41C68 48 62 54 52 54H32M50 54L62 66" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" stroke="white" />
      <circle cx="32" cy="68" r="6" fill="#114C5A" strokeWidth="4" stroke="white" /><circle cx="66" cy="70" r="6" fill="#DBE64C" />
    </svg>
  );
}

function ThemeSwitch() {
  const pref = useTheme();
  const opts: Array<[ThemePref, string, typeof IconSun]> = [['light', 'Light', IconSun], ['dark', 'Dark', IconMoon], ['system', 'System', IconDeviceDesktop]];
  return (
    <div className="panel-seg" role="radiogroup" aria-label="Theme">
      {opts.map(([v, label, Icon]) => (
        <button key={v} type="button" role="radio" aria-checked={pref === v} className={cx(pref === v && 'on')} onClick={() => setTheme(v)}><Icon size={16} />{label}</button>
      ))}
    </div>
  );
}

// Desktop-only switcher and demo panel, outside the device.
function Panel({ device, onPick }: { device: Device; onPick: (d: Device) => void }) {
  const [copied, setCopied] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const onKey = (e: React.KeyboardEvent) => {
    const i = devices.findIndex(d => d.id === device.id);
    const next = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? devices[(i + 1) % devices.length] : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? devices[(i - 1 + devices.length) % devices.length] : null;
    if (next) { e.preventDefault(); onPick(next); requestAnimationFrame(() => list.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus()); }
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(location.origin + device.path + location.hash); setCopied(true); setTimeout(() => setCopied(false), 1600); } catch { /* clipboard blocked */ }
  };
  return (
    <aside className="panel" aria-label="Prototype controls">
      <a className="panel-brand" href="/" onClick={e => { e.preventDefault(); history.pushState(null, '', '/'); window.dispatchEvent(new PopStateEvent('popstate')); }}>
        <Mark size={28} /><span><b>RouTe</b><small>Device prototypes</small></span>
      </a>
      <h2>Frame</h2>
      <div className="panel-frames" role="radiogroup" aria-label="Device frame" ref={list} onKeyDown={onKey}>
        {devices.map(d => {
          const Icon = deviceIcon(d), on = d.id === device.id;
          return (
            <button key={d.id} type="button" role="radio" aria-checked={on} tabIndex={on ? 0 : -1} className={cx(on && 'on')} onClick={() => onPick(d)}>
              <Icon size={20} /><span><b>{d.label}</b><small>{d.role} · {d.device}</small></span>{on && <IconCheck size={16} className="tick" />}
            </button>
          );
        })}
      </div>
      <h2>Theme</h2>
      <ThemeSwitch />
      <h2>Jump to</h2>
      <div className="panel-jumps">
        {jumpsFor(device).map(g => (
          <div key={g.group}><h3>{g.group}</h3>{g.items.map(i => <button key={i.label} type="button" onClick={i.run}>{i.label}</button>)}</div>
        ))}
      </div>
      <div className="panel-actions">
        <button type="button" onClick={() => resetFor(device)}><IconRefresh size={16} />Reset this journey</button>
        <button type="button" onClick={copy}><IconLink size={16} />{copied ? 'Link copied' : 'Copy link to this frame'}</button>
      </div>
    </aside>
  );
}

const CHOICES = [
  { id: 'duo', title: 'Duo', blurb: 'Central Command for the national lead. Closed for the glance, open for list and detail.' },
  { id: 'tablet', title: 'Tablet', blurb: 'The region lead’s dashboard: dispatch board, live map, decisions and reconciliation.' },
  { id: 'iphone', title: 'iPhone', blurb: 'The lead app: every decision of the dashboard, from the 05:00 approval to the 18:00 sign-off.' },
  { id: 'applewatch', title: 'Apple Watch', blurb: 'The lead app on the wrist: notifications to approve or hand to the iPhone, the day at a glance, watch face and Smart Stack.' },
  { id: 'android', title: 'Android', blurb: 'The driver app: pre-trip check, route, shop visit, breakdown and the day package.' },
  { id: 'wearos', title: 'Wear OS', blurb: 'The driver app on the wrist: next stop, payment, hand-offs and problems, following the phone moment by moment.' },
];
// The case study on Medium, one part per persona and surface.
const ARTICLES = [
  { part: 'Part I', title: 'Designing the morning before the trucks roll', about: 'The overview: the 05:00 plan, the stack and why these devices', href: 'https://medium.com/@sakwads/route-pt-i-designing-the-morning-before-the-trucks-roll-2d6ec8a88cf8' },
  { part: 'Part II', title: 'Twenty minutes at 5 AM', about: 'The region lead on the dashboard and the iPad', href: 'https://medium.com/@sakwads/route-pt-ii-twenty-minutes-at-5-am-011f43a59538' },
  { part: 'Part III', title: 'A driver’s day, one stop at a time', about: 'The driver app on Android and Wear OS', href: 'https://medium.com/@sakwads/route-pt-iii-a-drivers-day-one-stop-at-a-time-0a6603dab39f' },
  { part: 'Part IV', title: 'Command center: the whole country on one fold', about: 'Central Command for the national lead on the iPhone Duo', href: 'https://medium.com/@sakwads/route-pt-iii-command-center-the-whole-country-on-one-fold-0acbb68e42d7' },
];
function Chooser({ onPick }: { onPick: (d: Device) => void }) {
  return (
    <div className="chooser">
      <header><span className="row gap-8 center"><Mark size={36} /><b className="t-h2">RouTe</b></span><ThemeSwitch /></header>
      <main>
        <p className="eyebrow">Device prototypes</p>
        <h1>Four journeys, one prototype</h1>
        <p className="chooser-lead">Pick a device. Each opens the same prototype in a different frame, and you can switch frames at any point without losing where you are.</p>
        <a href="#case-study" className="chooser-jump" onClick={e => { e.preventDefault(); document.getElementById('case-study')?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); }}>Read the case study · 4 articles on Medium<IconArrowDown size={16} /></a>
        <div className="chooser-grid">
          {CHOICES.map(c => {
            const d = devices.find(x => x.id === c.id)!;
            const k = (d.layout === 'watch' ? 96 : 150) / Math.max(d.screen.w, d.screen.h);
            return (
              <a key={c.id} href={d.path} className="chooser-card" onClick={e => { e.preventDefault(); onPick(d); }}>
                <span className="chooser-device" aria-hidden><i style={{ width: d.screen.w * k, height: d.screen.h * k, borderRadius: (typeof d.screen.radius === 'number' ? d.screen.radius : 40) * k + 4 }} /></span>
                <span className="t-cap t-secondary">{d.role} · {d.device}</span>
                <b className="t-h2">{c.title}</b>
                <span className="t-body t-secondary">{c.blurb}</span>
                <span className="chooser-go">Open {d.path}<IconArrowRight size={16} /></span>
              </a>
            );
          })}
        </div>
        <section className="chooser-articles" id="case-study-section" aria-labelledby="case-study">
          <h2 id="case-study" className="t-h2">Read the case study</h2>
          <p className="chooser-lead">Four articles on Medium walk through the design behind these prototypes.</p>
          <div className="article-grid">
            {ARTICLES.map(a => (
              <a key={a.part} href={a.href} target="_blank" rel="noopener noreferrer" className="article-card">
                <span className="t-cap t-secondary">{a.part} · Medium</span>
                <b className="t-h3">{a.title}</b>
                <span className="t-small t-secondary">{a.about}</span>
                <span className="chooser-go">Read on Medium<IconExternalLink size={16} /><span className="sr-only"> (opens in a new tab)</span></span>
              </a>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

function Root() {
  const [device, setDevice] = useState<Device | undefined>(() => deviceFromLocation(location));
  useEffect(() => {
    const on = () => setDevice(deviceFromLocation(location));
    window.addEventListener('popstate', on);
    return () => window.removeEventListener('popstate', on);
  }, []);
  useEffect(() => { document.title = device ? `RouTe · ${device.role} · ${device.label}` : 'RouTe · device prototypes'; }, [device]);

  // Switching frame keeps the screen when the target frame has it; state lives in the app's store.
  const pick = (d: Device) => {
    const cur = location.hash.replace(/^#\/?/, '');
    const keep = cur && routesFor(d).includes(cur) && (!device || device.app === d.app);
    history.pushState(null, '', d.path + (keep ? '#/' + cur : ''));
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    setDevice(d);
  };

  if (!device) return <Chooser onPick={pick} />;
  const real = isRealDevice(device);
  let extra: ReactNode = null;
  if (device.pair && !real) {
    const other = devices.find(d => d.id === device.pair)!;
    extra = <button type="button" className="fold-btn" onClick={() => pick(other)}><IconDeviceMobile size={16} />{device.display === 'outer' ? 'Unfold' : 'Fold'}</button>;
  }
  return (
    <div className={cx('workspace', real && 'real')}>
      {!real && window.innerWidth >= 560 && <Panel device={device} onPick={pick} />}
      <div className="stage-wrap"><Frame device={device}><AppFor d={device} /></Frame>{extra}</div>
    </div>
  );
}

installNotWired();
createRoot(document.getElementById('root')!).render(<Root />);
