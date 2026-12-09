// Tiny per-app store in localStorage + hash routing, so flows survive reloads and frame switches.
import { useEffect, useSyncExternalStore } from 'react';

type Listener = () => void;

export function createStore<T extends object>(key: string, initial: T) {
  const storageKey = 'route.store.' + key;
  let state: T = load();
  const listeners = new Set<Listener>();

  function load(): T {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) return { ...initial, ...JSON.parse(raw) };
    } catch { /* storage can be unavailable; fall back to memory */ }
    return { ...initial };
  }
  function save() { try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch { /* memory only */ } }
  function emit() { listeners.forEach(l => l()); }

  return {
    get: () => state,
    set(patch: Partial<T> | ((s: T) => Partial<T>)) {
      const p = typeof patch === 'function' ? patch(state) : patch;
      state = { ...state, ...p }; save(); emit();
    },
    reset() { state = { ...initial }; save(); emit(); },
    subscribe(l: Listener) { listeners.add(l); return () => listeners.delete(l); },
    use(): T { return useSyncExternalStore(this.subscribe, this.get, this.get); },
  };
}

// ---- hash routing: #/screen ----
const hashListeners = new Set<Listener>();
const readHash = () => (location.hash.replace(/^#\/?/, '') || '');
let currentHash = readHash();
const syncHash = () => { const h = readHash(); if (h !== currentHash) { currentHash = h; hashListeners.forEach(l => l()); } };
window.addEventListener('hashchange', syncHash);
window.addEventListener('popstate', syncHash);

export function useRoute(fallback: string): string {
  const h = useSyncExternalStore(l => { hashListeners.add(l); return () => hashListeners.delete(l); }, () => currentHash, () => currentHash);
  return h || fallback;
}
export function go(screen: string, replace = false) {
  const url = location.pathname + location.search + '#/' + screen;
  if (replace) history.replaceState(null, '', url); else history.pushState(null, '', url);
  currentHash = readHash(); hashListeners.forEach(l => l());
}
export function back(fallback: string) {
  if (history.length > 1 && currentHash) history.back(); else go(fallback, true);
}

// ---- theme: the project's modes (Light, Dark) plus System ----
export type ThemePref = 'light' | 'dark' | 'system';
const themeListeners = new Set<Listener>();
let themePref: ThemePref = (() => { try { return (localStorage.getItem('route.theme') as ThemePref) || 'system'; } catch { return 'system'; } })();
const mq = matchMedia('(prefers-color-scheme: dark)');
function applyTheme() {
  const dark = themePref === 'dark' || (themePref === 'system' && mq.matches);
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
}
mq.addEventListener('change', applyTheme);
export function setTheme(p: ThemePref) { themePref = p; try { localStorage.setItem('route.theme', p); } catch { /* ignore */ } applyTheme(); themeListeners.forEach(l => l()); }
export function useTheme(): ThemePref {
  return useSyncExternalStore(l => { themeListeners.add(l); return () => themeListeners.delete(l); }, () => themePref, () => themePref);
}

// ---- small helpers ----
export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export function haptic(ms = 8) { try { if (!reducedMotion()) navigator.vibrate?.(ms); } catch { /* not supported */ } }

export function useTimeout(fn: () => void, ms: number | null, deps: unknown[] = []) {
  useEffect(() => {
    if (ms == null) return;
    const t = setTimeout(fn, ms);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ms, ...deps]);
}
