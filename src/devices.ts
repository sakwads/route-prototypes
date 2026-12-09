// Device registry. Every frame is one entry; the switcher, the frame renderer and the
// system UI all read from here. To add a device, add one entry (see README "Adding a frame").
// Sizes come from the RouTe Figma frames (03.1 Mobile & Tablet), which follow Apple's
// iOS and iPadOS 27 kit and the Pixel 11 template.

export type Platform = 'ios' | 'android';
export type Layout = 'phone' | 'tablet' | 'fold' | 'watch';
export type AppId = 'driver' | 'lead' | 'command';

export type Device = {
  id: string;
  label: string;            // shown in the switcher
  device: string;           // hardware name
  role: string;             // who uses it (the journey)
  path: string;             // shareable path
  aliases?: string[];
  platform: Platform;
  layout: Layout;           // drives the responsive layout class
  app: AppId;               // which RouTe app runs in this frame (stories differ per platform)
  screen: { w: number; h: number; radius: number | [number, number, number, number] }; // [tl, tr, br, bl]
  bezel: number;            // body thickness around the display
  spine?: number;           // hinge spine on the left (iPhone Duo outer)
  body: string;             // hardware colour (not a brand token)
  // t: how far the button stands out (default 4); color: its own finish; press: what pressing it does in the prototype
  buttons: Array<{ side: 'left' | 'right' | 'top'; offset: number; length: number; t?: number; color?: string; round?: number; press?: 'crown' | 'side' | 'action'; label?: string }>;
  bodyRadius?: number;      // case corner when it is not the display corner plus the bezel (watches)
  cutout: 'island' | 'punch-hole' | 'lens' | 'none';
  statusBar: { height: number; axis?: 'horizontal' | 'vertical' };
  bottomZone: 'home-indicator' | 'gesture-bar' | 'none';
  safeArea: { top: number; bottom: number; left: number; right: number };
  systemFont: 'SF Pro' | 'Roboto';
  pair?: string;            // the other display of the same device (fold / unfold)
  display?: 'outer' | 'inner';
};

export const devices: Device[] = [
  {
    id: 'android', label: 'Android', device: 'Google Pixel 11', role: 'Driver app', path: '/android',
    platform: 'android', layout: 'phone', app: 'driver',
    screen: { w: 412, h: 923, radius: 36 }, bezel: 8, body: '#5a5d6b',
    buttons: [{ side: 'right', offset: 196, length: 64 }, { side: 'right', offset: 300, length: 112 }],
    cutout: 'punch-hole', statusBar: { height: 52 }, bottomZone: 'gesture-bar',
    safeArea: { top: 52, bottom: 24, left: 0, right: 0 }, systemFont: 'Roboto',
  },
  {
    id: 'iphone', label: 'iPhone', device: 'iPhone 18 Pro', role: 'Lead app', path: '/iphone', aliases: ['/ios'],
    platform: 'ios', layout: 'phone', app: 'lead',
    screen: { w: 402, h: 874, radius: 60 }, bezel: 17, body: '#2c2c30',
    buttons: [
      { side: 'left', offset: 170, length: 42 }, { side: 'left', offset: 243, length: 67 }, { side: 'left', offset: 328, length: 68 },
      { side: 'right', offset: 266, length: 107 },
    ],
    cutout: 'island', statusBar: { height: 62 }, bottomZone: 'home-indicator',
    safeArea: { top: 62, bottom: 34, left: 0, right: 0 }, systemFont: 'SF Pro',
  },
  {
    id: 'tablet', label: 'Tablet', device: 'iPad Pro 13″', role: 'Region dashboard', path: '/tablet', aliases: ['/ipad'],
    platform: 'ios', layout: 'tablet', app: 'lead',
    screen: { w: 1376, h: 1032, radius: 30 }, bezel: 44, body: '#2c2c30',
    buttons: [{ side: 'top', offset: 96, length: 86 }, { side: 'left', offset: 110, length: 60 }, { side: 'left', offset: 184, length: 60 }],
    cutout: 'none', statusBar: { height: 32 }, bottomZone: 'home-indicator',
    safeArea: { top: 32, bottom: 20, left: 0, right: 0 }, systemFont: 'SF Pro',
  },
  {
    id: 'duo', label: 'Duo · closed', device: 'iPhone Duo, outer display', role: 'Central Command', path: '/duo',
    platform: 'ios', layout: 'phone', app: 'command', display: 'outer', pair: 'duo-open',
    screen: { w: 466, h: 678, radius: [8, 56, 56, 8] }, bezel: 16, spine: 10, body: '#1b2231',
    buttons: [{ side: 'top', offset: 209, length: 66 }, { side: 'top', offset: 290, length: 66 }, { side: 'right', offset: 186, length: 113 }],
    cutout: 'lens', statusBar: { height: 83, axis: 'vertical' }, bottomZone: 'none',
    safeArea: { top: 0, bottom: 0, left: 0, right: 84 }, systemFont: 'SF Pro',
  },
  {
    id: 'duo-open', label: 'Duo · open', device: 'iPhone Duo, inner display', role: 'Central Command', path: '/duo-open',
    platform: 'ios', layout: 'fold', app: 'command', display: 'inner', pair: 'duo',
    screen: { w: 951, h: 669, radius: 52 }, bezel: 21, body: '#1b2231',
    buttons: [{ side: 'top', offset: 699, length: 66 }, { side: 'top', offset: 780, length: 66 }, { side: 'right', offset: 182, length: 112 }],
    cutout: 'none', statusBar: { height: 83, axis: 'vertical' }, bottomZone: 'none',
    safeArea: { top: 0, bottom: 0, left: 0, right: 84 }, systemFont: 'SF Pro',
  },
  {
    // Apple Watch Ultra 3, as drawn in 07 iPhone and Apple Watch: 211 × 257 display, radius 54, titanium case 20 around it.
    // The Digital Crown and side button work: press the Crown for the watch face or the app, the side button for the Smart Stack.
    id: 'applewatch', label: 'Apple Watch', device: 'Apple Watch Ultra 3', role: 'Lead app on the wrist', path: '/applewatch', aliases: ['/watch', '/watchos'],
    platform: 'ios', layout: 'watch', app: 'lead',
    screen: { w: 211, h: 257, radius: 54 }, bezel: 20, bodyRadius: 66, body: '#8c8780',
    buttons: [
      { side: 'right', offset: 50, length: 70, t: 9, color: '#807a73', round: 4 },
      { side: 'right', offset: 66, length: 38, t: 16, color: '#9e9991', round: 4, press: 'crown', label: 'Digital Crown' },
      { side: 'right', offset: 140, length: 52, t: 7, color: '#8c8780', round: 3, press: 'side', label: 'Side button' },
      { side: 'left', offset: 60, length: 44, t: 7, color: '#f26b1c', round: 3, press: 'action', label: 'Action button' },
    ],
    cutout: 'none', statusBar: { height: 0 }, bottomZone: 'none',
    safeArea: { top: 0, bottom: 0, left: 0, right: 0 }, systemFont: 'SF Pro',
  },
  {
    // Wear OS watch, as drawn in 05 Drive App: round 225 × 225 display, a 20 glass bezel and an 8 satin case.
    // The crown and side button work: both take you back to the route at hand.
    id: 'wearos', label: 'Wear OS', device: 'Wear OS watch, 45 mm', role: 'Driver app on the wrist', path: '/wearos', aliases: ['/wear'],
    platform: 'android', layout: 'watch', app: 'driver',
    screen: { w: 225, h: 225, radius: 112.5 }, bezel: 28, body: '#9e9484',
    buttons: [
      { side: 'right', offset: 66, length: 36, t: 9, color: '#b8b0a2', round: 4, press: 'crown', label: 'Crown' },
      { side: 'right', offset: 120, length: 30, t: 8, color: '#8c8374', round: 3, press: 'side', label: 'Side button' },
    ],
    cutout: 'none', statusBar: { height: 0 }, bottomZone: 'none',
    safeArea: { top: 0, bottom: 0, left: 0, right: 0 }, systemFont: 'Roboto',
  },
];

export const deviceById = (id: string) => devices.find(d => d.id === id);

export function deviceFromLocation(loc: Location): Device | undefined {
  const q = new URLSearchParams(loc.search).get('frame');
  if (q) { const d = devices.find(x => x.id === q || x.path === '/' + q || x.aliases?.includes('/' + q)); if (d) return d; }
  const p = loc.pathname.replace(/\/+$/, '') || '/';
  return devices.find(d => d.path === p || d.aliases?.includes(p));
}

export const radiusCss = (r: Device['screen']['radius'], add = 0) =>
  typeof r === 'number' ? `${r + add}px` : r.map(v => `${v + add}px`).join(' ');
