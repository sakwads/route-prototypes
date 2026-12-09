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
  const coarse = matchMedia('(pointer: coarse)').matches;
  if (d.layout === 'phone') return window.innerWidth < 560;
  return coarse && window.innerWidth <= 1400;
}

function useStageScale(ref: React.RefObject<HTMLDivElement>, w: number, h: number) {
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const el = ref.current; if (!el) return;
    const fit = () => {
      const pad = 48;
      setScale(Math.min(1, (el.clientWidth - pad) / w, (el.clientHeight - pad) / h));
    };
    fit();
    const ro = new ResizeObserver(fit); ro.observe(el);
    return () => ro.disconnect();
  }, [ref, w, h]);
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
  if (d.statusBar.axis === 'vertical') {
    // iPhone Duo: vertical status bar in the trailing Vertical Bar, under the camera on the outer display.
    const top = d.display === 'outer' ? 74 : 24;
    return (
      <div className="sys duo-status" style={{ top, right: 18 }} aria-hidden>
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
    return (
      <div className="sys status-ipad" style={{ height: d.statusBar.height }} aria-hidden>
        <span className="sf"><b>{time}</b>&ensp;Wed 9 Dec</span>
        <span className="status-glyphs"><IosGlyphs /></span>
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

function Hardware({ d }: { d: Device }) {
  const b = d.bezel;
  return <>
    {d.buttons.map((bt, i) => {
      const s = bt.side === 'top'
        ? { left: b + bt.offset, top: -3, width: bt.length, height: 4 }
        : { top: b + bt.offset, [bt.side]: -3, height: bt.length, width: 4 } as React.CSSProperties;
      return <span key={i} className={cx('hw-btn', 'hw-' + bt.side)} style={s} />;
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
  const scale = useStageScale(stage, bw + (d.spine ?? 0), bh);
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
            borderRadius: radiusCss(d.screen.radius, d.bezel), padding: d.bezel,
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
