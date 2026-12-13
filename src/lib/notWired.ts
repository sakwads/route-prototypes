// "Not wired yet" toast, for every prototype. When a control is tapped and nothing on the page changes (no screen
// update, no route change, no stored state) within a short moment, a toast at the top of the browser says that this
// control is not wired in the prototype yet. Links, form fields and already-selected tabs are left alone.
const CONTROLS = 'button, [role="button"], [role="tab"], [role="menuitem"], [role="menuitemradio"], [role="option"], [role="switch"], [role="checkbox"], [role="radio"]';
const WAIT = 450;

let toastEl: HTMLDivElement | null = null;
let hideTimer = 0;

function show(label: string) {
  if (!toastEl) {
    toastEl = document.createElement('div');
    toastEl.className = 'nw-toast';
    toastEl.setAttribute('role', 'status');
    toastEl.setAttribute('aria-live', 'polite');
    document.body.appendChild(toastEl);
  }
  toastEl.innerHTML = '';
  const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  icon.setAttribute('viewBox', '0 0 24 24'); icon.setAttribute('width', '18'); icon.setAttribute('height', '18'); icon.setAttribute('aria-hidden', 'true');
  icon.innerHTML = '<path d="M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 9h.01M11 12h1v4h1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>';
  const text = document.createElement('span');
  const b = document.createElement('b'); b.textContent = 'Not wired yet';
  text.append(b, document.createTextNode(label ? ` · “${label}” has no screen behind it in this prototype.` : ' · this control has no screen behind it in this prototype.'));
  toastEl.append(icon, text);
  toastEl.classList.remove('on'); void toastEl.offsetWidth; toastEl.classList.add('on');
  window.clearTimeout(hideTimer);
  hideTimer = window.setTimeout(() => toastEl?.classList.remove('on'), 2800);
}

function labelOf(el: Element) {
  const raw = el.getAttribute('aria-label') || el.getAttribute('title') || (el as HTMLElement).innerText || '';
  const t = raw.replace(/\s+/g, ' ').trim();
  return t.length > 42 ? t.slice(0, 40) + '…' : t;
}

let muts = 0, writes = 0;

export function installNotWired() {
  const w = window as unknown as { __nw?: boolean };
  if (w.__nw) return;
  w.__nw = true;
  // Count every change to the page and to stored state; a tap that changes neither is not wired.
  new MutationObserver(list => { for (const m of list) if (!(toastEl && toastEl.contains(m.target))) { muts++; return; } })
    .observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true });
  const set = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k: string, v: string) { writes++; return set.call(this, k, v); };
  document.addEventListener('click', e => {
    const target = e.target as Element | null;
    if (!target || target.closest('.nw-toast, [data-wired]')) return;
    const el = target.closest(CONTROLS);
    if (!el || target.closest('a[href], input, select, textarea, label, summary')) return;
    if (el.matches(':disabled, [aria-disabled="true"], [aria-selected="true"], [aria-current="page"], [aria-current="true"]')) return;
    const hash = location.hash, path = location.pathname, m0 = muts, w0 = writes;
    const label = labelOf(el);
    window.setTimeout(() => {
      if (muts === m0 && writes === w0 && location.hash === hash && location.pathname === path) show(label);
    }, WAIT);
  }, true);
}
