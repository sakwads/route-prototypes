// Shared RouTe building blocks. Tokens only (see tokens.css); platform differences come
// from the .p-ios / .p-android and .l-phone / .l-tablet / .l-fold classes on the app root.
import { createContext, useContext, useEffect, useRef, useState, type ReactNode, type CSSProperties } from 'react';
import {
  IconCircleCheck, IconAlertTriangle, IconAlertCircle, IconInfoCircle, IconClock, IconCircleX, IconWifi, IconEdit,
  IconSparkles, IconChevronRight, IconMinus,
} from '@tabler/icons-react';
import type { Device } from '../devices';
import { haptic } from './store';

export const DeviceCtx = createContext<{ device: Device; framed: boolean }>(null as never);
export const useDevice = () => useContext(DeviceCtx);

export const cx = (...a: Array<string | false | null | undefined>) => a.filter(Boolean).join(' ');

// ---------- Status badge: always an icon and a word, never colour alone ----------
export type Tone = 'success' | 'warning' | 'error' | 'info' | 'pending' | 'draft' | 'neutral';
const toneIcon: Record<Tone, typeof IconCircleCheck> = {
  success: IconCircleCheck, warning: IconAlertTriangle, error: IconCircleX, info: IconInfoCircle,
  pending: IconClock, draft: IconEdit, neutral: IconMinus,
};
export function Badge({ tone = 'neutral', children, icon, live }: { tone?: Tone; children: ReactNode; icon?: ReactNode; live?: boolean }) {
  const I = live ? IconWifi : toneIcon[tone];
  return <span className={cx('badge', 'tone-' + tone)}>{icon ?? <I size={14} stroke={2} aria-hidden />}<span>{children}</span></span>;
}
export const Chip = ({ children, tone, icon }: { children: ReactNode; tone?: Tone; icon?: ReactNode }) =>
  <span className={cx('chip', tone && 'tone-' + tone)}>{icon}{children}</span>;

export function Freshness({ at, state = 'Live' }: { at: string; state?: 'Live' | 'Stale' | 'Cached, syncing' }) {
  const tone: Tone = state === 'Live' ? 'success' : state === 'Stale' ? 'warning' : 'info';
  return <span className="row gap-8 center"><Badge tone={tone} live={state === 'Live'}>{state}</Badge><span className="mono-s t-secondary">as of {at}</span></span>;
}

// ---------- Buttons ----------
type BtnProps = {
  children?: ReactNode; variant?: 'primary' | 'secondary' | 'tertiary' | 'danger' | 'link'; size?: 'sm' | 'md' | 'lg';
  icon?: ReactNode; onClick?: () => void; disabled?: boolean; block?: boolean; label?: string; className?: string;
};
export function Button({ children, variant = 'secondary', size = 'md', icon, onClick, disabled, block, label, className }: BtnProps) {
  return (
    <button type="button" className={cx('btn', 'btn-' + variant, 'btn-' + size, block && 'btn-block', className)} disabled={disabled}
      aria-label={label} onClick={() => { haptic(); onClick?.(); }}>
      {icon}{children && <span>{children}</span>}
    </button>
  );
}
export function IconButton({ icon, label, onClick, className }: { icon: ReactNode; label: string; onClick?: () => void; className?: string }) {
  return <button type="button" className={cx('icon-btn', className)} aria-label={label} title={label} onClick={() => { haptic(); onClick?.(); }}>{icon}</button>;
}

// ---------- Layout bits ----------
export const Card = ({ children, className, style, onClick }: { children: ReactNode; className?: string; style?: CSSProperties; onClick?: () => void }) =>
  onClick
    ? <button type="button" className={cx('card card-btn', className)} style={style} onClick={() => { haptic(); onClick(); }}>{children}</button>
    : <div className={cx('card', className)} style={style}>{children}</div>;

export const SectionLabel = ({ children, aside }: { children: ReactNode; aside?: ReactNode }) =>
  <div className="section-label"><h3>{children}</h3>{aside && <span className="t-cap t-secondary">{aside}</span>}</div>;

export function Meter({ value, label, tone }: { value: number; label: string; tone?: 'warning' | 'error' }) {
  return (
    <div className="meter" role="img" aria-label={`${label}: ${Math.round(value)}%`}>
      <div className={cx('meter-fill', tone && 'meter-' + tone)} style={{ width: Math.min(100, value) + '%' }} />
    </div>
  );
}

export function Row({ lead, title, sub, trail, onClick, chevron, tall, selected }: {
  lead?: ReactNode; title: ReactNode; sub?: ReactNode; trail?: ReactNode; onClick?: () => void; chevron?: boolean; tall?: boolean; selected?: boolean;
}) {
  const inner = <>
    {lead && <span className="row-lead">{lead}</span>}
    <span className="row-text"><span className="row-title">{title}</span>{sub && <span className="row-sub">{sub}</span>}</span>
    {trail && <span className="row-trail">{trail}</span>}
    {chevron && <IconChevronRight size={18} className="row-chev" aria-hidden />}
  </>;
  return onClick
    ? <button type="button" className={cx('list-row', tall && 'tall', selected && 'on')} aria-current={selected || undefined} onClick={() => { haptic(); onClick(); }}>{inner}</button>
    : <div className={cx('list-row', tall && 'tall')}>{inner}</div>;
}

export const StopNum = ({ n, filled }: { n: number | string; filled?: boolean }) => <span className={cx('stop-num', filled && 'filled')}>{n}</span>;

export function KV({ k, v, tone }: { k: ReactNode; v: ReactNode; tone?: 'error' | 'warning' }) {
  return <div className="kv"><span>{k}</span><span className={cx('mono', tone && 'kv-' + tone)}>{v}</span></div>;
}

export function Segmented({ options, value, onChange, label }: { options: string[]; value: string; onChange: (v: string) => void; label: string }) {
  return (
    <div className="segmented" role="tablist" aria-label={label}>
      {options.map(o => (
        <button key={o} type="button" role="tab" aria-selected={o === value} className={cx('seg', o === value && 'on')} onClick={() => { haptic(); onChange(o); }}>{o}</button>
      ))}
    </div>
  );
}

export function AiNote({ children }: { children: ReactNode }) {
  return <p className="ai-note"><IconInfoCircle size={16} aria-hidden /><span>{children}</span></p>;
}
export function AiCard({ title, children }: { title: ReactNode; children: ReactNode }) {
  return <div className="ai-card"><div className="ai-card-title"><IconSparkles size={18} aria-hidden /><span>{title}</span></div>{children}</div>;
}

// Centred empty state (RouTe convention: never an alert or banner for empty or error sections).
export function EmptyState({ icon, title, body, action }: { icon: ReactNode; title: string; body: string; action?: ReactNode }) {
  return <div className="empty"><span className="empty-chip">{icon}</span><h3>{title}</h3><p>{body}</p>{action}</div>;
}

export function Loader({ caption }: { caption: string }) {
  return <div className="loader" role="status"><span className="spinner" aria-hidden /><span>{caption}</span></div>;
}

// ---------- Snackbar / toast ----------
export function Snackbar({ children, action, onAction }: { children: ReactNode; action?: string; onAction?: () => void }) {
  return <div className="snackbar" role="status"><span>{children}</span>{action && <button type="button" onClick={onAction}>{action}</button>}</div>;
}

// Collapsing header helper: reports whether a scroll container has scrolled.
export function useScrolled<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [scrolled, set] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const on = () => set(el.scrollTop > 4);
    on(); el.addEventListener('scroll', on, { passive: true });
    return () => el.removeEventListener('scroll', on);
  }, []);
  return { ref, scrolled };
}

// Live countdown for the approval clock (mm:ss), restarts from the given seconds on mount.
export function useCountdown(seconds: number, running = true) {
  const [left, setLeft] = useState(seconds);
  useEffect(() => { setLeft(seconds); }, [seconds]);
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setLeft(l => (l > 0 ? l - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, [running]);
  const mm = String(Math.floor(left / 60)).padStart(2, '0'), ss = String(left % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export { IconAlertCircle };
