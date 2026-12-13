// Pieces shared by the iPad dashboard files: the iPad Sheet, avatars and the iPad-only view state.
import { type ReactNode } from 'react';
import { IconX } from '@tabler/icons-react';
import { createStore } from '../lib/store';
import { cx } from '../lib/ui';
import { closeSheet } from './leadParts';

// iPad-only view state (not part of the shared story): the tab a sheet shows, the route picked on the map, the cargo view,
// and who was picked for R-03.
export const viewStore = createStore('region.view', { truckTab: 'Route', mapRoute: 'R-01', why: false, cargoView: 'Top', more: false, r03: 'John Kamau' });
export const r03Driver = () => viewStore.get().r03 || 'John Kamau';

// iPad Sheet (kit, landscape): 936 wide at 220,90 over a 20% scrim. Grabber, Close, centred title, a subtitle line,
// the content, and the actions in a footer.
export function IpadSheet({ title, sub, children, footer }: { title: string; sub?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="ipad-scrim" onClick={closeSheet}>
      <section className="glass-panel ipad-sheet" role="dialog" aria-modal="true" aria-label={title} onClick={e => e.stopPropagation()}>
        <span className="ipad-grabber" aria-hidden />
        <header><button type="button" className="glass ios-round" aria-label="Close" onClick={closeSheet}><IconX size={20} /></button><h2>{title}</h2><span className="ios-round-spacer" /></header>
        <div className="ipad-sheet-body">{sub && <p className="t-cap t-secondary">{sub}</p>}{children}</div>
        {footer && <footer className="ipad-sheet-foot">{footer}</footer>}
      </section>
    </div>
  );
}

export const Avatar = ({ n, on }: { n: string; on?: boolean }) => <span className={cx('avatar', on && 'on')} aria-hidden>{n.split(' ').map(w => w[0]).join('').slice(0, 2)}</span>;
