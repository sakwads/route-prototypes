// Frame renderer: draws the device from its registry entry (body, buttons, cutout, system UI)
// and scales it to fit the window. On a real phone or tablet the frame drops away.
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { IconWifi, IconBattery3 } from '@tabler/icons-react';
import { radiusCss, type Device } from '../devices';
import { DeviceCtx, cx } from '../lib/ui';

// Story time shown in the status bar. Screens set it with useClock('11:40').
let clock = '9:41';
const clockListeners = new Set<() => void>();
export function useClock(time: string) {
  useEffect(() => { clock = time; clockListeners.forEach(l => l()); }, [time]);
}
const useClockValue = () => useSyncExternalStore(l => { clockListeners.add(l); return () => clockListeners.delete(l); }, () => clock, () => clock);

export function isRealDevice(d: Device) {
  if (d.layout === 'watch') return false; // a watch is always shown in its case
  const coarse = matchMedia('(pointer: coarse)').matches;
  if (d.layout === 'phone') return window.innerWidth < 560;
  return coarse && window.innerWidth <= 1400;
}

function useStageScale(ref: React.RefObject<HTMLDivElement>, w: number, h: number, max = 1) {
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const el = ref.current; if (!el) return;
    const fit = () => {
      const pad = 48;
      setScale(Math.min(max, (el.clientWidth - pad) / w, (el.clientHeight - pad) / h));
    };
    fit();
    const ro = new ResizeObserver(fit); ro.observe(el);
    return () => ro.disconnect();
  }, [ref, w, h, max]);
  return Math.max(0.2, scale);
}

// ---------- system UI (platform font and shapes; colours from the active RouTe theme) ----------
function IosGlyphs() {
  return (
    <svg width="78" height="14" viewBox="0 0 78 14" fill="currentColor" aria-hidden>
      <rect x="0" y="9" width="3.2" height="4.5" rx="1" /><rect x="5" y="6.5" width="3.2" height="7" rx="1" />
      <rect x="10" y="3.5" width="3.2" height="10" rx="1" /><rect x="15" y="0.5" width="3.2" height="13" rx="1" />
      <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <path d="M26.5 5.2a10 10 0 0 1 14 0" /><path d="M29.4 8.3a5.8 5.8 0 0 1 8.2 0" />
      </g>
      <circle cx="33.5" cy="11.6" r="1.5" />
      <rect x="48.5" y="1" width="24" height="12" rx="3.8" fill="none" stroke="currentColor" strokeOpacity=".4" />
      <rect x="50" y="2.5" width="21" height="9" rx="2.5" /><path d="M74 5v4c.8-.3 1.5-1.1 1.5-2S74.8 5.3 74 5Z" opacity=".45" />
    </svg>
  );
}

function StatusBar({ d }: { d: Device }) {
  const time = useClockValue();
  if (d.layout === 'watch') return null; // watchOS and Wear OS draw the time inside the app
  if (d.statusBar.axis === 'vertical') {
    // iPhone Duo: vertical status bar in the trailing Vertical Bar, under the camera on the outer display.
    const top = d.display === 'outer' ? 74 : 24;
    return (
      <div className="sys duo-status" style={{ top, right: 24 }} aria-hidden>
        <span className="duo-time">{time}</span>
        <span className="duo-ring"><IconWifi size={20} stroke={2.6} /></span>
        <span className="duo-dots"><i /><i /><i /><i /></span>
      </div>
    );
  }
  if (d.platform === 'android') {
    return (
      <div className="sys status-android" style={{ height: d.statusBar.height }} aria-hidden>
        <span className="roboto">{time}</span>
        <span className="row gap-4"><IconWifi size={20} stroke={2} /><IconBattery3 size={20} stroke={2} /></span>
      </div>
    );
  }
  if (d.layout === 'tablet') {
    // iPadOS status bar, full screen (kit "Status bar and Menu bar - iPad"): transparent over the sidebar and content.
    // Leading: time and date at 16, 8. The menu bar is on and collapsed, showing the app name. Trailing: Wi-Fi, 100%, battery.
    return (
      <div className="sys status-ipad" style={{ height: d.statusBar.height }} aria-hidden>
        <span className="ipad-lead"><span>{time}</span><span>Wed 9 Dec</span></span>
        <span className="ipad-menubar"><b>RouTe</b></span>
        <span className="ipad-trail">
          <svg width="17" height="12" viewBox="0 0 17 12" fill="currentColor"><path d="M8.5 2.3c2.3 0 4.4.9 6 2.4l1.2-1.2A10.2 10.2 0 0 0 8.5.6C5.7.6 3.2 1.7 1.3 3.5l1.2 1.2c1.6-1.5 3.7-2.4 6-2.4Z" /><path d="M8.5 5.6c1.4 0 2.6.5 3.6 1.4l1.2-1.2a6.9 6.9 0 0 0-9.6 0l1.2 1.2c1-.9 2.2-1.4 3.6-1.4Z" /><path d="M8.5 8.9c.5 0 1 .2 1.3.5L8.5 10.8 7.2 9.4c.3-.3.8-.5 1.3-.5Z" /></svg>
          <span>100%</span>
          <svg width="27" height="13" viewBox="0 0 27 13" fill="currentColor"><rect x=".5" y=".5" width="23" height="12" rx="3.6" fill="none" stroke="currentColor" strokeOpacity=".4" /><rect x="2" y="2" width="20" height="9" rx="2.2" /><path d="M25 4.5v4c.8-.3 1.4-1.1 1.4-2s-.6-1.7-1.4-2Z" opacity=".45" /></svg>
        </span>
      </div>
    );
  }
  return (
    <div className="sys status-ios" style={{ height: d.statusBar.height }} aria-hidden>
      <span className="status-zone sf status-time">{time}</span>
      <span className="status-zone status-glyphs"><IosGlyphs /></span>
    </div>
  );
}

// Hardware buttons. A button with `press` is a real button: it tells the running app (the watch apps listen).
export const pressHardware = (press: string) => window.dispatchEvent(new CustomEvent('route:hardware', { detail: press }));
export function useHardware(fn: (press: string) => void) {
  useEffect(() => { const on = (e: Event) => fn((e as CustomEvent).detail); window.addEventListener('route:hardware', on); return () => window.removeEventListener('route:hardware', on); });
}
function Hardware({ d }: { d: Device }) {
  const b = d.bezel;
  return <>
    {d.buttons.map((bt, i) => {
      const t = bt.t ?? 4;
      const s = (bt.side === 'top'
        ? { left: b + bt.offset, top: -(t - 1), width: bt.length, height: t }
        : { top: b + bt.offset, [bt.side]: -(t - 1), height: bt.length, width: t }) as React.CSSProperties;
      if (bt.color) { s.background = bt.color; s.filter = 'none'; }
      if (bt.round) s.borderRadius = bt.round;
      return bt.press
        ? <button key={i} type="button" className={cx('hw-btn press', 'hw-' + bt.side)} style={s} aria-label={bt.label} title={bt.label} onClick={() => pressHardware(bt.press!)} />
        : <span key={i} className={cx('hw-btn', 'hw-' + bt.side)} style={s} />;
    })}
    {d.spine && <span className="hw-spine" style={{ width: d.spine + 6, left: -d.spine }} />}
  </>;
}

function Cutout({ d }: { d: Device }) {
  if (d.cutout === 'island') return <span className="sys cutout island" aria-hidden />;
  if (d.cutout === 'punch-hole') return <span className="sys cutout punch" aria-hidden />;
  if (d.cutout === 'lens') return <span className="sys cutout lens" aria-hidden><i /></span>;
  return null;
}

function BottomZone({ d }: { d: Device }) {
  if (d.bottomZone === 'home-indicator') return <span className={cx('sys home-indicator', d.layout === 'tablet' && 'ipad')} aria-hidden />;
  if (d.bottomZone === 'gesture-bar') return <span className="sys gesture-bar" aria-hidden />;
  return null;
}

export function Frame({ device: d, children }: { device: Device; children: ReactNode }) {
  const stage = useRef<HTMLDivElement>(null);
  const [real, setReal] = useState(() => isRealDevice(d));
  useEffect(() => {
    const on = () => setReal(isRealDevice(d));
    on(); window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, [d]);

  const bw = d.screen.w + d.bezel * 2, bh = d.screen.h + d.bezel * 2;
  const scale = useStageScale(stage, bw + (d.spine ?? 0) + (d.layout === 'watch' ? 40 : 0), bh, d.layout === 'watch' ? 2.4 : 1);
  const safe = d.safeArea;
  const appClass = cx('app', 'p-' + d.platform, 'l-' + d.layout, 'a-' + d.app, d.display && 'd-' + d.display);

  if (real) {
    return (
      <DeviceCtx.Provider value={{ device: d, framed: false }}>
        <div className={cx('screen real', appClass)} style={{
          ['--sat' as string]: 'env(safe-area-inset-top, 0px)', ['--sab' as string]: 'env(safe-area-inset-bottom, 0px)',
          ['--sar' as string]: safe.right ? safe.right + 'px' : '0px',
        }}>{children}</div>
      </DeviceCtx.Provider>
    );
  }

  return (
    <DeviceCtx.Provider value={{ device: d, framed: true }}>
      <div className="stage" ref={stage}>
        <div className="device-fit" style={{ width: bw * scale, height: bh * scale }}>
          <div className="device" style={{
            width: bw, height: bh, transform: `scale(${scale})`, background: d.body,
            borderRadius: d.bodyRadius ? d.bodyRadius + 'px' : radiusCss(d.screen.radius, d.bezel), padding: d.bezel,
          }}>
            <Hardware d={d} />
            <div className={cx('screen', appClass)} style={{
              width: d.screen.w, height: d.screen.h, borderRadius: radiusCss(d.screen.radius),
              ['--sat' as string]: safe.top + 'px', ['--sab' as string]: safe.bottom + 'px', ['--sar' as string]: safe.right + 'px',
            }}>
              <div className="app-fade" key={d.app + d.layout}>{children}</div>
              <StatusBar d={d} />
              <Cutout d={d} />
              <BottomZone d={d} />
            </div>
          </div>
        </div>
      </div>
    </DeviceCtx.Provider>
  );
}
