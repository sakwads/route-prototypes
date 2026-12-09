// Stylised map in RouTe map tokens. Routes are coloured by role (dashboard) or as one blue
// navigation line (driver app). The basemap is a drawing, not live map data.
import { IconTruck, IconBuildingWarehouse, IconCheck } from '@tabler/icons-react';
import { cx } from './ui';

export type MapMode = 'dispatch' | 'approved' | 'live' | 'rerouted' | 'breakdown' | 'recovered' | 'driver' | 'driver-suggest';

const minor: string[] = [];
for (let i = -6; i < 16; i++) minor.push(`M${i * 62 - 80} 700 L${i * 62 + 190} -60`);
for (let i = -4; i < 14; i++) minor.push(`M-60 ${i * 58 + 20} L880 ${i * 58 - 270}`);

const R01 = 'M150 522 L196 468 Q206 454 224 448 L404 380 Q424 372 426 352 L432 212';
const R01_ALT = 'M150 522 L196 468 Q206 454 224 448 L262 434 Q282 424 286 404 L300 300 Q304 280 324 276 L410 262 Q428 258 430 240 L432 212';
const R02 = 'M150 522 L318 506 Q340 504 350 486 L372 452 Q382 436 402 440 L520 470 Q540 476 556 466 L610 440';
const R04 = 'M150 522 L196 468 Q206 454 224 448 L404 380 Q424 372 444 378 L528 404 Q548 410 556 392 L590 300 Q596 282 616 280 L690 262';
const R03 = 'M150 522 L170 600 Q176 620 196 616 L420 574 Q440 570 456 582 L520 630';

function Truck({ x, y, id, tone, selected, onClick }: { x: number; y: number; id: string; tone?: 'warning' | 'error'; selected?: boolean; onClick?: () => void }) {
  return (
    <g className={cx('map-truck', tone && 'is-' + tone, selected && 'is-selected')} transform={`translate(${x} ${y})`}
      onClick={onClick} role={onClick ? 'button' : undefined} tabIndex={onClick ? 0 : undefined} aria-label={onClick ? `Truck ${id}` : undefined}
      onKeyDown={e => { if (onClick && (e.key === 'Enter' || e.key === ' ')) onClick(); }}>
      {onClick && <circle r="30" fill="transparent" />}
      <circle r="17" className="map-truck-ring" />
      <foreignObject x="-10" y="-10" width="20" height="20"><IconTruck size={20} stroke={2} /></foreignObject>
      <g transform="translate(0 32)"><rect x="-34" y="-11" width="68" height="22" rx="11" className="map-chip" /><text className="map-chip-text" textAnchor="middle" y="4">{id}</text></g>
    </g>
  );
}
function Pin({ x, y, n, done, filled }: { x: number; y: number; n?: number; done?: boolean; filled?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`} className={cx('map-pin', done && 'done', filled && 'filled')}>
      <path d="M0 0 C-9 -12 -14 -18 -14 -25 A14 14 0 1 1 14 -25 C14 -18 9 -12 0 0Z" />
      {done ? <foreignObject x="-8" y="-33" width="16" height="16"><IconCheck size={16} stroke={2.6} /></foreignObject>
        : <text textAnchor="middle" y="-20">{n}</text>}
    </g>
  );
}

export function RouteMap({ mode, selected, onSelect, className, view = '0 0 800 640' }: { mode: MapMode; selected?: string; onSelect?: (id: string) => void; className?: string; view?: string }) {
  const driver = mode === 'driver' || mode === 'driver-suggest';
  const planned = mode === 'dispatch';
  const rerouted = mode === 'rerouted' || mode === 'breakdown' || mode === 'recovered';
  const broken = mode === 'breakdown' || mode === 'recovered';
  return (
    <svg className={cx('route-map', className)} viewBox={view} preserveAspectRatio="xMidYMid slice" role="img"
      aria-label={driver ? 'Map of route R-01 with the next stops' : 'Map of Nairobi region routes'}>
      <rect width="800" height="640" className="map-land" />
      <rect x="560" y="430" width="170" height="120" rx="6" className="map-park" /><rect x="490" y="40" width="130" height="96" rx="6" className="map-park" />
      <rect x="40" y="70" width="130" height="96" rx="6" className="map-park" />
      <path d={minor.join(' ')} className="map-minor" />
      <path d="M210 -30 L470 680" className="map-river" />
      <path d="M-20 540 L820 222" className="map-major" strokeWidth="16" /><path d="M110 680 L540 -30" className="map-major" strokeWidth="11" />
      <path d="M430 -30 L820 400" className="map-major" strokeWidth="10" /><path d="M-20 300 L820 560" className="map-major" strokeWidth="9" />
      <g className="map-label">
        <text x="60" y="505" transform="rotate(-21 60 505)">Thika Rd</text><text x="620" y="232" transform="rotate(48 620 232)">Northern Bypass</text>
        <text x="610" y="505" transform="rotate(17 610 505)">Mombasa Rd</text><text x="325" y="250" transform="rotate(-59 325 250)">Outer Ring Rd</text>
        <text x="352" y="470" transform="rotate(69 352 470)" className="map-water">Nairobi River</text>
        <text x="505" y="330">Kasarani</text><text x="90" y="400">Ruaraka</text><text x="640" y="110">Githurai</text><text x="250" y="150">Roysambu</text>
      </g>

      {driver ? <>
        <path d="M150 522 L196 468 Q206 454 224 448 L300 420" className="map-casing" /><path d="M150 522 L196 468 Q206 454 224 448 L300 420" className="map-driven" />
        <path d="M300 420 L404 380 Q424 372 426 352 L432 212 Q434 194 452 190 L560 168 Q580 164 590 180 L640 262" className="map-casing" />
        <path d="M300 420 L404 380 Q424 372 426 352 L432 212 Q434 194 452 190 L560 168 Q580 164 590 180 L640 262" className="map-nav" />
        {mode === 'driver-suggest' && <><path d="M426 352 L432 250" className="map-jam" /><path d="M404 380 Q470 330 540 300 Q590 280 590 180" className="map-alt" /></>}
        <Pin x={432} y={212} n={13} filled /><Pin x={590} y={180} n={14} /><Pin x={640} y={262} n={15} />
        <g transform="translate(300 420)"><circle r="16" className="map-me-halo" /><circle r="8" className="map-me" /></g>
        <g transform="translate(300 452)"><rect x="-34" y="-11" width="68" height="22" rx="11" className="map-chip" /><text className="map-chip-text" textAnchor="middle" y="4">KCD-104</text></g>
      </> : <>
        {[R03, R02, R04].map((d, i) => <g key={i}><path d={d} className="map-casing" /><path d={d} className={cx('map-route', planned && 'planned')} /></g>)}
        <path d={rerouted ? R01_ALT : R01} className="map-casing" />
        <path d={rerouted ? R01_ALT : R01} className={cx('map-route', planned && 'planned', selected === 'KCD-104' && 'selected')} />
        {mode === 'live' && <><path d="M224 448 L290 423" className="map-slow" /><path d="M290 423 L352 400" className="map-jam" /></>}
        <Pin x={196} y={468} done={!planned} n={1} /><Pin x={432} y={212} n={9} filled={!planned} /><Pin x={690} y={262} n={12} /><Pin x={610} y={440} n={5} /><Pin x={520} y={630} n={14} />
        <g transform="translate(150 522)"><rect x="-17" y="-17" width="34" height="34" rx="8" className="map-wh" />
          <foreignObject x="-10" y="-10" width="20" height="20" className="map-wh-icon"><IconBuildingWarehouse size={20} stroke={2} /></foreignObject>
          <g transform="translate(0 36)"><rect x="-62" y="-11" width="124" height="22" rx="11" className="map-chip" /><text className="map-chip-text" textAnchor="middle" y="4">Ruaraka warehouse</text></g>
        </g>
        {!planned && <>
          <Truck x={rerouted ? (broken ? 430 : 292) : 300} y={rerouted ? (broken ? 240 : 360) : 420} id="KCD-104"
            tone={broken ? 'error' : mode === 'live' ? 'warning' : undefined} selected={selected === 'KCD-104'} onClick={onSelect && (() => onSelect('KCD-104'))} />
          <Truck x={452} y={452} id="KCB-552" onClick={onSelect && (() => onSelect('KCB-552'))} />
          <Truck x={556} y={392} id="KDC-407" onClick={onSelect && (() => onSelect('KDC-407'))} />
          <Truck x={420} y={574} id="KDA-219" onClick={onSelect && (() => onSelect('KDA-219'))} />
        </>}
        {planned && <g transform="translate(300 300)" className="map-flood"><rect x="-78" y="-13" width="156" height="26" rx="6" /><text textAnchor="middle" y="4">Flood risk · Thika Rd</text></g>}
      </>}
    </svg>
  );
}

export const MapAttribution = () => <span className="map-attr">Google · Map data ©2026 Google · Terms</span>;
