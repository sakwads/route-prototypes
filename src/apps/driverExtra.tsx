// The rest of the 05 Drive App screens. Most are described as data (SPECS) and drawn by one renderer;
// takeovers and the screens with their own logic (lock screen, moving blocker, camera, emergency,
// undelivered, pick stacks) are written out. Wording follows the Figma screens.
import { useState, type ReactNode } from 'react';
import {
  IconTruck, IconMapPin, IconTool, IconRoute, IconPhone, IconBuildingStore, IconCheck, IconPhoto, IconMicrophone, IconWifiOff, IconSparkles, IconCompass,
  IconAlertTriangle, IconChevronDown, IconX, IconBolt, IconClock, IconCurrentLocation, IconPhoneCall, IconCamera, IconPlayerStop,
} from '@tabler/icons-react';
import { go, back, useTimeout, haptic } from '../lib/store';
import { AiNote, Badge, Button, Card, Chip, EmptyState, IconButton, KV, Loader, Row, SectionLabel, Snackbar, StopNum, cx, type Tone } from '../lib/ui';
import { useClock } from '../shell/Frame';
import { driverStore, Screen, Cargo, LOAD_RETURNS, type Zone } from './driverShell';

type S = ReturnType<typeof driverStore.get>;
type B = [Tone, string];
type RowSpec = { n?: number; icon?: keyof typeof ICONS; title: string; sub?: string; trail?: string; badge?: B; check?: boolean };
type Block =
  | { t: 'card'; badge?: B; eyebrow?: string; head?: [string, string]; title?: string; lines?: string[]; body?: string; cap?: string; kv?: Array<[string, string, string?]>; loader?: string; pop?: boolean }
  | { t: 'shop'; badge: B }
  | { t: 'section'; text: string }
  | { t: 'heading'; text: string; body?: string }
  | { t: 'text'; text: string; small?: boolean }
  | { t: 'list'; rows: RowSpec[] }
  | { t: 'choices'; key: string; options: Array<string | [string, string, string?]>; rows?: boolean; label: string }
  | { t: 'field'; label: string; value?: string; help?: string; mic?: boolean; mono?: boolean }
  | { t: 'photo'; badge?: B; caption?: string; add?: 'Required' | 'Optional' }
  | { t: 'cargo'; title: string; sub: string; zones: Zone[]; at: string; weight?: string; cols?: number; foot?: [string, string] }
  | { t: 'banner'; kind: 'offline' | 'ok'; text: string }
  | { t: 'ai'; eyebrow: string; sub: string; title: string; body: string; chips?: string[]; rows?: Array<[string, string]>; note: string }
  | { t: 'loader'; text: string }
  | { t: 'empty'; title: string; body: string };
type Btn = { label: string; to?: string | ((s: S) => string); variant?: 'primary' | 'secondary' | 'tertiary'; need?: string; icon?: 'phone' | 'nav'; set?: Partial<S> };
type Spec = { time: string; title: string; subtitle?: string; back?: string; tab?: string; large?: boolean; blocks: Block[]; buttons?: Btn[]; snackbar?: string; auto?: [string, number] };

const ICONS = { truck: IconTruck, pin: IconMapPin, tool: IconTool, route: IconRoute, phone: IconPhone, store: IconBuildingStore, clock: IconClock };
const fill = (t: string, s: S) => t.replace(/\{(\w+)\}/g, (_, k) => s.pick[k] ?? '');
const pick = (key: string, v: string) => { const s = driverStore.get(); driverStore.set({ pick: { ...s.pick, [key]: v } }); };

const Z = (name: string, stacks: string, pct: number, state?: Zone['state']): Zone => ({ name, stacks, pct, state });
const E = (name: string) => Z(name, 'Empty', 0);
const HO1 = [Z('Front A', 'S15 · S16 · S17', 75), E('Middle A'), E('Rear A'), Z('Front B', 'S14 · S18', 50), E('Middle B'), Z('Rear B', 'S6 · 14 cases returning', 75, 'returning')];
const HO2 = [Z('Front A', 'S16', 25), E('Middle A'), E('Rear A'), Z('Front B', 'S18', 25), E('Middle B'), Z('Rear B', 'S6 · 14 cases returning', 75, 'returning')];
const UND = [Z('Front A', 'S15 · S16 · S17', 75), E('Middle A'), E('Rear A'), Z('Front B', 'S13 returning · S14 · S18', 100, 'returning'), E('Middle B'), E('Rear B')];
const KDC = [Z('Front A', 'S17 goes here', 0, 'target'), Z('Middle A', 'S14 goes here', 0, 'target'), Z('Rear A', 'S10 · S11', 50), E('Front B'), Z('Middle B', 'S15 goes here', 0, 'target'), Z('Rear B', 'S12', 25)];
const VAN1 = [Z('Zone 1 A', 'S6', 25), Z('Zone 2 A', 'S4 picked', 50, 'picked'), Z('Zone 1 B', 'S5', 25), Z('Zone 2 B', 'S3 picked', 25, 'picked')];
const VAN2 = [Z('Zone 1 A', 'S4 goes here', 0, 'target'), Z('Zone 2 A', 'S1 · S2', 75), Z('Zone 1 B', 'S3 goes here', 0, 'target'), Z('Zone 2 B', 'S7', 50)];
const VAN_FOOT: [string, string] = ['◂ Front', 'Rear doors ▸'];

const SHOP = { title: 'Stop 13 of 18', subtitle: 'Mwihoko Minimart' };
const BD = { subtitle: 'KCD-104 · Kamiti Rd' };
const HO = { title: 'Handover', ...BD };
const TO = { title: 'Handover request', subtitle: 'KDC-407 · R-04' };
const MV = { title: 'Move goods', subtitle: 'KDA-207 · Van' };
const R01_LINES = ['KCD-104 · Medium truck', '07:00 from Ruaraka WH', '18 shops · 220 cases'];
const HO_ROWS: RowSpec[] = [{ title: 'S14 · Kahawa Wendani Shop', sub: 'Front B', trail: '18 cases' }, { title: 'S15 · Kenyatta Road Store', sub: 'Front A', trail: '12 cases' }, { title: 'S17 · Kiwanja Stores', sub: 'Front A', trail: '15 cases' }];
const MV_ROWS: RowSpec[] = [{ title: 'S3 · Zimmerman Supplies', sub: 'To Zone 1 B', trail: '100 kg' }, { title: 'S4 · Kasarani Mini Mart', sub: 'To Zone 1 A', trail: '200 kg' }];
const BALANCE = (v: string, before: string, after: string): Block => ({ t: 'card', badge: ['success', 'Within limit'], title: `${v} axle balance`, kv: [['Before', before], ['After', after]] });
const done13: Partial<S> = { stopDone: true, arrived: false, sheet: '' };

const SPECS: Record<string, Spec> = {
  // ---- 01 Start of Day ----
  waiting: { time: '5:08', title: 'Today', subtitle: 'Wed 9 Dec · Weekday', large: true, auto: ['lock', 4200], blocks: [
    { t: 'card', badge: ['pending', 'Waiting'], title: 'Route R-01', lines: R01_LINES, cap: 'Being approved by your lead · arrives by 06:00' },
    { t: 'section', text: 'What happens next' },
    { t: 'list', rows: [{ n: 1, title: 'Your lead approves the plan', sub: '05:00 to 05:20 · auto-approves at 05:20' }, { n: 2, title: 'The plan arrives on this phone', sub: 'By 06:00 · you get a notification' }, { n: 3, title: 'Pre-trip check, then depart', sub: 'Vehicle and load checks before 07:00' }] }] },
  offday: { time: '8:30', title: 'Today', large: true, blocks: [{ t: 'empty', title: 'Sunday · no routes today', body: 'The depot is closed on Sundays, so there is nothing to sync. Your next plan arrives Mon 8 Dec by 06:00.' }] },
  changed: { time: '6:13', title: 'Today’s plan', subtitle: 'Wed 9 Dec · Weekday', tab: 'Stops', large: true, buttons: [{ label: 'Got it', to: 'stops' }], blocks: [
    { t: 'card', badge: ['warning', 'Changed'], title: 'Route R-01', lines: R01_LINES, cap: 'Changed 06:12 · 1 new change from your lead' },
    { t: 'section', text: 'New since 06:12' },
    { t: 'list', rows: [{ icon: 'store', title: 'Roysambu Kiosk closed today', sub: 'Stop 6 skipped · its goods stay aboard and return' }] },
    { t: 'section', text: 'Earlier changes' },
    { t: 'list', rows: [{ icon: 'route', title: 'Kasarani Mini Mart is now stop 2', sub: '06:00–08:00 window · was stop 9' }, { icon: 'pin', title: 'Githurai Wholesale: move requested', sub: 'Stop 16 · drop a pin at the new place' }] }] },

  // ---- 03 At the Shop: payment ----
  payfail: { time: '12:06', ...SHOP, back: 'review', buttons: [{ label: 'Resend request', to: 'pay', set: { paid: false, pay: 'M-Pesa' } }, { label: 'Take cash instead', to: 'review', set: { pay: 'Cash' }, variant: 'secondary' }], blocks: [
    { t: 'card', badge: ['error', 'Not paid'], head: ['M-Pesa', 'KES 9,270'], body: 'No PIN entered within 2 minutes (12:06). Nothing was taken from the customer.', cap: 'You can resend the request or take cash.' },
    { t: 'section', text: 'What you can do' },
    { t: 'list', rows: [{ title: 'Resend the request', sub: 'Check the number with the customer first' }, { title: 'Take cash instead', sub: 'KES 9,270, counted at the warehouse tonight' }] }] },
  notconfirmed: { time: '12:09', ...SHOP, back: 'review', buttons: [{ label: 'Enter M-Pesa code', to: 'codesent' }, { label: 'Take cash instead', to: 'review', set: { pay: 'Cash' }, variant: 'tertiary' }], blocks: [
    { t: 'card', badge: ['warning', 'Not confirmed yet'], head: ['M-Pesa', 'KES 9,270'], body: 'M-Pesa has not confirmed after 3 checks (12:09). If the shop says it has paid, enter the code from the M-Pesa SMS it received.', cap: 'Not marked paid until the code matches M-Pesa.' },
    { t: 'section', text: 'If the shop says it paid' },
    { t: 'list', rows: [{ title: 'Ask for the M-Pesa code', sub: 'A 10-character code, for example SLK3H7Q2PX' }, { title: 'Order', sub: '4 products · 21 cases', trail: 'KES 9,270' }] }] },
  codesent: { time: '12:10', ...SHOP, back: 'notconfirmed', buttons: [{ label: 'Confirm delivery', to: 'deliver' }, { label: 'Take cash instead', to: 'review', set: { pay: 'Cash' }, variant: 'tertiary' }], blocks: [
    { t: 'card', badge: ['info', 'Unverified'], head: ['M-Pesa', 'KES 9,270'], body: 'Code SLK3H7Q2PX saved at 12:10. We are matching it with M-Pesa now. If it does not match, your lead is asked to review.', cap: 'Counts as unverified until M-Pesa matches it.' },
    { t: 'section', text: 'Keep going' },
    { t: 'list', rows: [{ title: 'You can confirm the delivery', sub: 'Matched in the background; you are told when it clears' }, { title: 'Order', sub: '4 products · 21 cases', trail: 'KES 9,270' }] }] },

  // ---- 03 At the Shop: undelivered, running long, damaged, stock short ----
  returning: { time: '12:03', ...SHOP, buttons: [{ label: 'Next stop: Kahawa Wendani Shop', to: 'route', set: done13 }], blocks: [
    { t: 'cargo', title: 'KCD-104 · Top', sub: 'Front B keeps S13 for the return · S13 returning', zones: UND, at: '12:03', weight: '2.3 t of 6.1 t' },
    { t: 'text', small: true, text: 'Opens at the cab end, where Front B is. Swipe for the rear doors.' },
    { t: 'section', text: 'Logged' },
    { t: 'list', rows: [{ icon: 'store', title: 'Stop 13 · {und}', sub: 'Goods stay aboard and go back to Ruaraka WH tonight' }] }] },
  long: { time: '12:14', ...SHOP, back: 'shop', buttons: [{ label: 'Tell the lead', to: 'longsent', need: 'long' }], blocks: [
    { t: 'shop', badge: ['warning', 'Running long'] },
    { t: 'card', eyebrow: 'Stop 13 · Running long', title: '16 min here, planned 12', body: 'What is holding you? Your lead and the next shops get new times.' },
    { t: 'choices', key: 'long', rows: true, label: 'What is holding you?', options: ['Waiting for owner', 'Waiting for payment', 'Checking stock with the shop', 'Queue at the shop', 'Other'] }] },
  longsent: { time: '12:15', ...SHOP, back: 'shop', snackbar: 'Lead told · new times sent to stops 14 to 18', buttons: [{ label: 'Ask to come back later', to: 'comeback', variant: 'secondary' }], blocks: [
    { t: 'shop', badge: ['warning', 'Running long'] },
    { t: 'card', pop: true, badge: ['info', 'Lead told 12:15'], eyebrow: 'Stop 13 · Running long', title: '{long}', body: 'Stops 14 to 18 now arrive about 10 min later. The shops were sent the new times.', kv: [['Next: Kahawa Wendani Shop', '12:34 (was 12:24)']] }] },
  comeback: { time: '12:20', ...SHOP, back: 'shop', buttons: [{ label: 'Send to lead', to: 'comewait', need: 'come' }], blocks: [
    { t: 'heading', text: 'Come back to stop 13 later?', body: 'Pick where stop 13 goes in your route. Your lead approves the move.' },
    { t: 'choices', key: 'come', rows: true, label: 'Where stop 13 goes', options: [['After stop 14 · Kahawa Wendani Shop', 'Back at Mwihoko about 12:50'], ['After stop 16 · Githurai Wholesale', 'Back at Mwihoko about 13:40']] },
    { t: 'field', label: 'Note for the lead (optional)', value: 'Staff say the owner went to the bank', help: 'Your lead sees this with the request', mic: true },
    { t: 'list', rows: [{ icon: 'truck', title: 'Goods stay aboard', sub: 'S13 stays in Front B until you come back' }] }] },
  comewait: { time: '12:20', ...SHOP, back: 'shop', auto: ['comeok', 5200], buttons: [{ label: 'Cancel request', to: 'shop', variant: 'secondary' }], blocks: [
    { t: 'shop', badge: ['warning', 'Running long'] },
    { t: 'card', badge: ['pending', 'Waiting for lead'], eyebrow: 'Come back later · stop 13', title: 'Move stop 13 after stop 14', body: 'Sent to your lead at 12:20. Goods stay in Front B. Keep serving the shop while you wait.', cap: 'If the owner comes back, cancel the request.', loader: 'Waiting for your lead' }] },
  comeok: { time: '12:22', ...SHOP, buttons: [{ label: 'Next stop: Kahawa Wendani Shop', to: 'route', set: done13 }], blocks: [
    { t: 'card', pop: true, badge: ['success', 'Approved 12:22'], eyebrow: 'Come back later · stop 13', title: 'Stop 13 moves after stop 14', body: 'Come back at about 12:50. S13 stays in Front B and the shop was told.' },
    { t: 'list', rows: [{ n: 14, title: 'Up next: 14 · Kahawa Wendani Shop', sub: '3.1 km · about 9 min' }, { n: 13, title: 'Then: 13 · Mwihoko Minimart', sub: 'Back at about 12:50' }] }] },
  comeno: { time: '12:22', ...SHOP, back: 'shop', buttons: [{ label: 'Start the order', to: 'shop' }], blocks: [
    { t: 'shop', badge: ['warning', 'Running long'] },
    { t: 'card', pop: true, badge: ['error', 'Declined 12:22'], eyebrow: 'Come back later · stop 13', title: 'Stay at stop 13', body: 'Lead: the owner is 5 min away, she called the shop. Your later stops keep the new times.' }] },
  damaged: { time: '12:09', ...SHOP, back: 'pay', buttons: [{ label: 'Confirm delivery', to: 'zone' }], blocks: [
    { t: 'text', text: 'Hand over and tick each line' },
    { t: 'list', rows: [{ check: true, title: 'Glucose biscuits', sub: '6 cases' }, { check: true, title: 'Bar soap 800g', sub: '5 cases (planned 6)' }, { check: true, title: 'Table salt 500g', sub: '5 good · 1 case damaged', badge: ['warning', 'Damaged'] }, { check: true, title: 'Matches', sub: '4 cartons' }] },
    { t: 'card', title: 'Damaged: table salt, 1 case', body: 'Photo required. The case goes back on the truck and the shop gets a credit note for KES 385.' },
    { t: 'photo', badge: ['success', 'Uploaded 12:02'] }] },
  wants: { time: '12:01', ...SHOP, back: 'shop', buttons: [{ label: 'Continue', need: 'short', to: s => (s.pick.short?.startsWith('Deliver') ? 'shortlogged' : 'mvpick') }], blocks: [
    { t: 'card', title: 'Owner wants 10 cases of Table salt 500g', body: '6 cases are on board for this shop. Nothing spare elsewhere on KCD-104.' },
    { t: 'choices', key: 'short', rows: true, label: 'What to do', options: [['Deliver 6, log 4 short for the next visit', 'Added to Mwihoko’s next order'], ['Ask a nearby truck for 4 cases', 'Opens Move goods; the other driver confirms']] }] },
  shortlogged: { time: '12:02', ...SHOP, back: 'shop', snackbar: '4 cases short logged · lead and sales told', buttons: [{ label: 'Review order', to: 'review', set: { soap: 5 } }], blocks: [
    { t: 'section', text: 'Order · 4 products · 21 cases' },
    { t: 'list', rows: [{ title: 'Table salt 500g', sub: '6 delivered · 4 short logged', trail: '6 cases' }, { title: 'Glucose biscuits', sub: 'Case of 24', trail: '6 cases' }, { title: 'Bar soap 800g', sub: 'Case of 20 · planned 6', trail: '5 cases' }, { title: 'Matches', sub: 'Carton of 10', trail: '4 cartons' }] },
    { t: 'section', text: 'Logged for the next visit' },
    { t: 'list', rows: [{ icon: 'store', title: 'Table salt 500g · 4 cases', sub: 'Mwihoko Minimart · next visit Thu 10 Dec' }] }] },

  // ---- 04 Problems: small fault, road blocked, accident ----
  fault: { time: '12:33', title: 'Flat tyre', ...BD, back: 'route', buttons: [{ label: 'Tell lead and shops', to: 'faultshared', need: 'fix' }], blocks: [
    { t: 'text', small: true, text: 'Flat tyre · 12:31' },
    { t: 'section', text: 'How long to fix?' },
    { t: 'choices', key: 'fix', label: 'How long to fix?', options: ['20 min', '40 min', '1 hour'] },
    { t: 'text', small: true, text: 'Stops 14 to 18 move later by this much and the shops are told. You can change it.' },
    { t: 'list', rows: [{ icon: 'pin', title: 'Kamiti Rd, Kahawa Sukari', sub: '1.2 km after stop 13 · from GPS' }] }] },
  faultshared: { time: '12:34', title: 'Flat tyre', ...BD, back: 'fault', snackbar: 'Lead and 5 shops told · new times sent', buttons: [{ label: 'Fixed · back on the road', to: 'route', set: { ...done13, rv: 'delayed', view: 'List' } }], blocks: [
    { t: 'card', pop: true, badge: ['info', 'Shops told'], eyebrow: 'Flat tyre · 12:31', title: 'Back on the road about 13:10', body: 'Stops 14 to 18 now arrive about 40 min later.', kv: [['Next', 'Kahawa Wendani Shop · 13:20']] }] },
  blocked: { time: '12:31', title: 'Road blocked', ...BD, back: 'route', buttons: [{ label: 'Send', to: 'reroute', need: 'block' }], blocks: [
    { t: 'section', text: 'What is blocking the road?' },
    { t: 'choices', key: 'block', label: 'What is blocking the road?', options: ['Flooding', 'Crash ahead', 'Police or closure', 'Other'] },
    { t: 'list', rows: [{ icon: 'pin', title: 'Kamiti Rd bridge', sub: '400 m ahead of you · from GPS' }] },
    { t: 'section', text: 'Photo' },
    { t: 'text', small: true, text: 'Optional. It helps other drivers trust the report.' },
    { t: 'photo', add: 'Optional' }] },
  reroute: { time: '12:32', title: 'Road blocked', ...BD, back: 'blocked', buttons: [{ label: 'Take the bypass', to: 'route', set: { ...done13, rv: 'shared', view: 'List' } }, { label: 'Keep my route', to: 'route', set: { ...done13, rv: 'shared', view: 'List' }, variant: 'secondary' }], blocks: [
    { t: 'ai', eyebrow: 'Your call', sub: 'Reroute · around the flood', title: 'Go by the Northern Bypass', body: 'Kamiti Rd is flooded at the bridge (your report, 12:31). The bypass adds a little time but reaches Kahawa Wendani.', chips: ['+6 min', '+2.1 km', 'Windows OK'], note: 'AI can make mistakes. Check the road before you turn.' }] },
  accident: { time: '12:40', title: 'Accident', ...BD, back: 'route', buttons: [{ label: 'Send report', to: 'accidentsent', need: 'hurt' }], blocks: [
    { t: 'section', text: 'Is anyone hurt?' },
    { t: 'choices', key: 'hurt', label: 'Is anyone hurt?', options: ['No one', 'Minor', 'Serious'] },
    { t: 'field', label: 'Other vehicle number plate', value: 'KDA 512X', mono: true },
    { t: 'section', text: 'Photos' },
    { t: 'text', small: true, text: 'Required: both vehicles and the scene.' },
    { t: 'photo', badge: ['success', 'Uploaded 12:40'] }, { t: 'photo', badge: ['info', 'Uploading'] }, { t: 'photo', add: 'Required' },
    { t: 'field', label: 'Police OB number', help: 'Add it later from Alerts when you have it' }] },
  accidentsent: { time: '12:41', title: 'Accident', ...BD, buttons: [{ label: 'Call your lead', variant: 'secondary', icon: 'phone' }], blocks: [
    { t: 'card', pop: true, badge: ['info', 'Sent 12:32'], eyebrow: 'Accident · 12:31', title: 'Accident reported', body: 'Photos, plate and location went to your lead. Your lead calls you next.', kv: [['Location', 'Kamiti Rd, Kahawa Sukari']] },
    { t: 'section', text: 'Still to do' },
    { t: 'list', rows: [{ title: 'Add the police OB number', sub: 'From Alerts, when the station gives it' }, { title: 'Your lead starts the insurance claim', sub: 'Nothing for you to send now' }] }] },

  // ---- 05 Load and Hand-offs: hand over (KCD-104, maker) ----
  hoplan: { time: '12:58', ...HO, back: 'rescue', buttons: [{ label: 'Start handover to KDC-407', to: 'hopick' }], blocks: [
    { t: 'card', badge: ['success', 'Approved'], eyebrow: 'Rescue plan · approved 12:44', title: 'Hand over 5 stacks to 2 trucks',
      kv: [['KDC-407 · 13:05', '45 cases', 'S14, S15, S17 · from Front A and Front B'], ['KCB-552 · 13:30', '60 cases', 'S16, S18 · from Front A and Front B']],
      cap: 'Maker-checker: you pick and send, the other driver counts and confirms. Stock leaves your load only after they confirm.' },
    { t: 'cargo', title: 'KCD-104 · Top', sub: '5 stacks left · stops 14 to 18 · 120 cases', zones: HO1, at: '12:58', weight: '1.5 t of 6.1 t' },
    { t: 'text', small: true, text: 'Opens at the cab end, where Front A and Front B are.' }] },
  howait: { time: '13:08', ...HO, auto: ['hodone', 4800], buttons: [{ label: 'Call KDC-407', variant: 'secondary', icon: 'phone' }], blocks: [
    { t: 'card', badge: ['pending', 'Waiting'], eyebrow: 'Handover 1 · KDC-407', title: 'KDC-407 is counting', body: 'Sent 13:08. S14, S15 and S17 stay on your load until KDC-407 confirms 45 cases.' },
    { t: 'section', text: 'Sent for counting' }, { t: 'list', rows: HO_ROWS }, { t: 'loader', text: 'Waiting for KDC-407 to confirm' }] },
  hodiffers: { time: '13:11', ...HO, buttons: [{ label: 'Recount together', to: 'howait' }, { label: 'Send to lead', to: 'hodone', variant: 'secondary' }], blocks: [
    { t: 'card', pop: true, badge: ['warning', 'Count differs'], eyebrow: 'Handover 1 · KDC-407', title: 'KDC-407 counted 44 of 45', body: 'S15 has 11 cases, not 12. Recount together, or send it to your lead to settle at tonight’s reconciliation.' },
    { t: 'section', text: 'KDC-407 counted' },
    { t: 'list', rows: [{ title: 'S14 · Kahawa Wendani Shop', sub: 'Matches', trail: '18 of 18' }, { title: 'S15 · Kenyatta Road Store', sub: '1 case short', trail: '11 of 12', badge: ['warning', 'Short'] }, { title: 'S17 · Kiwanja Stores', sub: 'Matches', trail: '15 of 15' }] }] },
  hodone: { time: '13:12', ...HO, buttons: [{ label: 'Next: KCB-552 at 13:30', to: 'hoall' }], blocks: [
    { t: 'card', pop: true, badge: ['success', 'Confirmed 13:12'], eyebrow: 'Handover 1 · KDC-407', title: '45 cases handed over', body: 'KDC-407 counted S14, S15 and S17. They are on its load now and your lead was told.' },
    { t: 'cargo', title: 'KCD-104 · Top', sub: '2 stacks left · for KCB-552 · 75 cases', zones: HO2, at: '13:12', weight: '0.9 t of 6.1 t' },
    { t: 'text', small: true, text: 'Opens at the cab end, where Front A and Front B are.' }] },
  hoall: { time: '13:34', ...HO, buttons: [{ label: 'Wait for the mechanic', to: 'help' }], blocks: [
    { t: 'cargo', title: 'KCD-104 · Top', sub: 'Returning to Ruaraka WH · 15 cases returning', zones: LOAD_RETURNS, at: '13:34', weight: '0.2 t of 6.1 t' },
    { t: 'section', text: 'All 5 stacks handed over' },
    { t: 'list', rows: [{ icon: 'truck', title: 'KDC-407 · S14, S15, S17', sub: 'Counted and confirmed 13:12', trail: '45 cases' }, { icon: 'truck', title: 'KCB-552 · S16, S18', sub: 'Counted and confirmed 13:34', trail: '60 cases' }] }] },

  // ---- 05: take over (the KDC-407 driver, checker) ----
  toreq: { time: '12:46', ...TO, buttons: [{ label: 'Accept and go', to: 'tocount' }, { label: 'Call KCD-104', variant: 'secondary', icon: 'phone' }], blocks: [
    { t: 'card', badge: ['success', 'Lead approved'], eyebrow: 'Handover request · from KCD-104', title: 'Take 3 stacks at 13:05', body: 'KCD-104 broke down on Kamiti Rd, 2.4 km from you. Take S14, S15 and S17 (45 cases) and add their stops to your route.' },
    { t: 'section', text: 'You take' },
    { t: 'list', rows: [{ title: 'S14 · Kahawa Wendani Shop', sub: 'Stop 14 of R-01', trail: '18 cases' }, { title: 'S15 · Kenyatta Road Store', sub: 'Stop 15 of R-01', trail: '12 cases' }, { title: 'S17 · Kiwanja Stores', sub: 'Stop 17 of R-01', trail: '15 cases' }] }] },
  tocount: { time: '13:06', ...TO, back: 'toreq', buttons: [{ label: 'Confirm 45 cases', to: 'toplace' }], blocks: [
    { t: 'heading', text: 'Count each stack before it moves', body: 'You are the checker. Stock leaves KCD-104’s load only when you confirm.' },
    { t: 'list', rows: [{ check: true, title: 'S14 · Kahawa Wendani Shop', sub: '18 expected', trail: '18' }, { check: true, title: 'S15 · Kenyatta Road Store', sub: '12 expected', trail: '12' }, { check: true, title: 'S17 · Kiwanja Stores', sub: '15 expected', trail: '15' }] },
    { t: 'section', text: 'Photo of the stacks' }, { t: 'text', small: true, text: 'Optional. Helps if a count is questioned tonight.' }, { t: 'photo', add: 'Optional' },
    { t: 'text', text: '3 stacks · 45 cases counted' }] },
  toplace: { time: '13:10', ...TO, back: 'tocount', buttons: [{ label: 'Use suggestion', to: 'toroute' }, { label: 'Place myself', to: 'toroute', variant: 'secondary' }], blocks: [
    { t: 'cargo', title: 'KDC-407 · Top', sub: 'R-04 · 3 stacks on board · 38 cases', zones: KDC, at: '13:10', weight: '1.9 t of 13.5 t' },
    { t: 'text', small: true, text: 'Opens at the cab end. Your own stops are by the rear doors.' },
    { t: 'ai', eyebrow: 'Your call', sub: 'AI suggestion', title: 'Place on KDC-407', body: 'Your own next stops stay by the rear doors. The R-01 stops go in Middle and Front in drop order, and left and right stay even.',
      rows: [['S14 · Kahawa Wendani Shop', '→ Middle A'], ['S15 · Kenyatta Road Store', '→ Middle B'], ['S17 · Kiwanja Stores', '→ Front A']], note: 'AI can make mistakes. Check the stacks fit before you load.' },
    BALANCE('KDC-407', 'Front 70% · Rear 30%', 'Front 52% · Rear 48%')] },
  toroute: { time: '13:12', title: 'Route R-04', subtitle: '11 of 18 stops', snackbar: '3 stops added · your lead was told', buttons: [{ label: 'Navigate to Kahawa Sukari Kiosk', icon: 'nav' }], blocks: [
    { t: 'section', text: 'Your route now' },
    { t: 'list', rows: [{ n: 12, title: 'Kahawa Sukari Kiosk', sub: 'Your stop · 13:20' }, { n: 13, title: 'Kahawa Wendani Shop', sub: 'New from R-01 · 13:38 · 18 cases' }, { n: 14, title: 'Kenyatta Road Store', sub: 'New from R-01 · 13:58 · 12 cases' },
      { n: 15, title: 'Ruiru Bypass Store', sub: 'Your stop · 14:25' }, { n: 16, title: 'Kiwanja Stores', sub: 'New from R-01 · 14:45 · 15 cases' }] }] },

  // ---- 05: move goods (van KDA-207) ----
  mvpick: { time: '14:20', ...MV, buttons: [{ label: 'Next · choose who takes them', to: 'mvchoose' }], blocks: [
    { t: 'cargo', title: 'KDA-207 · Top', sub: 'Tap a stack to pick it · 4 stacks', zones: VAN1, at: '05:12', weight: '500 kg of 1.6 t', cols: 2, foot: VAN_FOOT },
    { t: 'text', small: true, text: 'Rear doors open onto Zone 2.' },
    { t: 'section', text: 'Move to another vehicle' },
    { t: 'list', rows: [{ check: true, title: 'S3 · Zimmerman Supplies', sub: 'Zone 2 B · 1 crate · 100 kg' }, { check: true, title: 'S4 · Kasarani Mini Mart', sub: 'Zone 2 A · 2 crates · 200 kg' }, { check: false, title: 'S5 · Mwiki Stores', sub: 'Zone 1 B · 1 crate · 100 kg' }, { check: false, title: 'S6 · Ruiru Depot', sub: 'Zone 1 A · 1 crate · 100 kg' }] },
    { t: 'text', text: '2 stacks · 300 kg' }] },
  mvchoose: { time: '14:22', ...MV, back: 'mvpick', buttons: [{ label: 'Next · place on KDB-115', to: 'mvplace' }], blocks: [
    { t: 'heading', text: 'Who takes 2 stacks?', body: 'Nearby vehicles with room for 300 kg. You can pick any; the other driver gets a request and confirms. Your lead is told.' },
    { t: 'choices', key: 'veh', rows: true, label: 'Vehicle', options: [['KDB-115 · Van · Moses A.', '1.1 km away · 3 stacks free · passes both shops', 'AI suggests'], ['KDC-407 · Truck · Grace W.', '3.4 km away · 5 stacks free'], ['KMG-412 · Motorbike · Peter K.', '450 m away · room for 60 kg only']] }] },
  mvplace: { time: '14:24', ...MV, back: 'mvchoose', buttons: [{ label: 'Use suggestion', to: 'mvconfirm' }, { label: 'Place myself', to: 'mvconfirm', variant: 'secondary' }], blocks: [
    { t: 'cargo', title: 'KDB-115 · Top', sub: 'Moses A. · 3 stacks free · 36% free', zones: VAN2, at: '05:12', weight: '600 kg of 1.6 t', cols: 2, foot: VAN_FOOT },
    { t: 'text', small: true, text: 'Rear doors open onto Zone 2.' },
    { t: 'ai', eyebrow: 'Your call', sub: 'AI suggestion', title: 'Place on KDB-115', body: 'S4 (200 kg) goes in Zone 1 A by the aisle, S3 on the other lane. Left and right stay even.',
      rows: [['S3 · Zimmerman Supplies', '→ Zone 1 B'], ['S4 · Kasarani Mini Mart', '→ Zone 1 A']], note: 'AI can make mistakes. Check the stacks fit before you load.' },
    BALANCE('KDB-115', 'Front 34% · Rear 66%', 'Front 38% · Rear 62%')] },
  mvconfirm: { time: '14:25', ...MV, back: 'mvplace', buttons: [{ label: 'Send to Moses', to: 'mvlost' }], blocks: [
    { t: 'heading', text: 'KDA-207 → KDB-115' },
    { t: 'list', rows: [{ title: 'S3 · Zimmerman Supplies', sub: '1 crate · Zone 2 B → Zone 1 B', trail: '100 kg' }, { title: 'S4 · Kasarani Mini Mart', sub: '2 crates · Zone 2 A → Zone 1 A', trail: '200 kg' }] },
    BALANCE('KDB-115', 'Front 34% · Rear 66%', 'Front 38% · Rear 62%'),
    { t: 'text', small: true, text: 'Moses counts and accepts before the stacks leave your load' }] },
  mvlost: { time: '14:26', ...MV, auto: ['mvwait', 4200], buttons: [{ label: 'Call Moses', variant: 'secondary', icon: 'phone' }], blocks: [
    { t: 'banner', kind: 'offline', text: 'Offline · your move is saved on this phone' },
    { t: 'card', badge: ['neutral', 'Not sent'], eyebrow: 'Move goods · KDB-115', title: 'Waiting for signal', body: 'Saved at 14:26. It sends by itself when the signal is back. S3 and S4 stay on your load until Moses accepts.' },
    { t: 'section', text: 'Waiting to send' }, { t: 'list', rows: MV_ROWS }, { t: 'text', small: true, text: 'Calls still work: you can phone Moses' }] },
  mvwait: { time: '14:29', ...MV, auto: ['mvok', 4800], buttons: [{ label: 'Call Moses', variant: 'secondary', icon: 'phone' }], blocks: [
    { t: 'banner', kind: 'ok', text: 'Back online · move sent 14:29' },
    { t: 'card', badge: ['pending', 'Waiting'], eyebrow: 'Move goods · KDB-115', title: 'Moses is counting', body: 'Sent 14:29. S3 and S4 stay on KDA-207’s load until Moses accepts 300 kg.' },
    { t: 'section', text: 'Sent for counting' }, { t: 'list', rows: MV_ROWS }, { t: 'loader', text: 'Waiting for Moses to accept' }] },
  mvok: { time: '14:31', ...MV, buttons: [{ label: 'Next stop: Mwiki Stores' }], blocks: [
    { t: 'card', pop: true, badge: ['success', 'Accepted 14:31'], eyebrow: 'Move goods · KDB-115', title: 'Moses accepted 2 stacks', body: 'He counted S3 and S4 and loaded them. Zimmerman Supplies and Kasarani Mini Mart are now on KDB-115; your lead was told.' }] },

  // ---- 06 End of Route: cutoff (another version of the day, route R-02) ----
  cutoff: { time: '17:30', title: 'Route R-02', subtitle: '17 of 18 stops', auto: ['cutoffok', 5200], buttons: [{ label: 'Call your lead', variant: 'secondary', icon: 'phone' }], blocks: [
    { t: 'card', badge: ['pending', 'Lead asked'], eyebrow: 'Cutoff 18:00 · 30 min left', title: '1 stop will miss the cutoff', body: 'Kamakis Depot ETA 18:10. Your lead decides: deliver after the cutoff or bring the goods back.' },
    { t: 'section', text: 'Still to go' }, { t: 'list', rows: [{ n: 18, title: 'Kamakis Depot', sub: 'ETA 18:10 · 26 cases' }] }] },
  cutoffok: { time: '17:38', title: 'Route R-02', subtitle: '17 of 18 stops', buttons: [{ label: 'Navigate to Kamakis Depot', icon: 'nav' }], blocks: [
    { t: 'card', pop: true, badge: ['success', 'Approved'], eyebrow: 'Cutoff 18:00 · lead decided 17:38', title: 'Deliver after the cutoff', body: 'The shop is waiting. Ruaraka WH expects you at 18:40; your day package sends after this stop.' },
    { t: 'list', rows: [{ n: 18, title: 'Kamakis Depot', sub: 'ETA 18:10 · 26 cases' }] }] },
};

// ---------- renderer ----------
function PhotoTile({ b }: { b: Extract<Block, { t: 'photo' }> }) {
  if (b.add) return <button type="button" className="photo-add"><IconCamera size={22} /><span><b>Add photo</b><small>{b.add}</small></span></button>;
  return <div className="photo-tile"><span className="photo-thumb"><IconPhoto size={22} /></span><div>{b.badge && <Badge tone={b.badge[0]}>{b.badge[1]}</Badge>}{b.caption && <p className="t-small">{b.caption}</p>}</div></div>;
}
export function ChoiceList({ k, options, rows, label }: { k: string; options: Array<string | [string, string, string?]>; rows?: boolean; label: string }) {
  const s = driverStore.use();
  return (
    <div className={rows ? 'choice-rows' : 'chip-group'} role="radiogroup" aria-label={label}>
      {options.map(o => {
        const [t, sub, tag] = typeof o === 'string' ? [o] : o; const on = s.pick[k] === t;
        return rows ? (
          <button key={t} type="button" role="radio" aria-checked={on} className={cx('choice-row', on && 'on')} onClick={() => { haptic(); pick(k, t); }}>
            <span className="m3-radio" aria-hidden><i /></span><span className="row-text"><span className="row-title">{t}</span>{sub && <span className="row-sub">{sub}</span>}</span>{tag && <Badge tone="info" icon={<IconSparkles size={14} />}>{tag}</Badge>}
          </button>
        ) : (
          <button key={t} type="button" role="radio" aria-checked={on} className={cx('m3-chip', on && 'on')} onClick={() => { haptic(); pick(k, t); }}>{on && <IconCheck size={16} stroke={2.6} />}{t}</button>
        );
      })}
    </div>
  );
}
function BlockView({ b, s }: { b: Block; s: S }) {
  switch (b.t) {
    case 'card': return (
      <Card className={b.pop ? 'pop' : undefined}>
        {b.badge && <Badge tone={b.badge[0]}>{b.badge[1]}</Badge>}
        {b.eyebrow && <p className="mono-s t-secondary">{b.eyebrow}</p>}
        {b.head && <div className="row between"><b className="t-h3">{b.head[0]}</b><b className="mono-strong">{b.head[1]}</b></div>}
        {b.title && <b className="t-h3">{fill(b.title, s)}</b>}
        {b.lines?.map((l, i) => <p key={l} className={i === 0 ? 'mono' : 't-body'}>{l}</p>)}
        {b.body && <p className="t-body">{b.body}</p>}
        {b.kv && <div className="kv-list">{b.kv.map(([k, v, sub]) => <KV key={k} k={sub ? <>{k}<small>{sub}</small></> : k} v={v} />)}</div>}
        {b.loader && <Loader caption={b.loader} />}
        {b.cap && <p className="t-cap t-secondary">{b.cap}</p>}
      </Card>
    );
    case 'shop': return (
      <Card><Badge tone={b.badge[0]}>{b.badge[1]}</Badge>
        <div className="row gap-8 center"><StopNum n={13} filled /><b className="t-h3">Mwihoko Minimart</b></div>
        <p className="t-small t-secondary">Mwihoko · Medium shop · Mapped location</p>
        <div className="kv-list"><KV k="Credit available" v="KES 27,700 of 40,000" /><KV k="Time here" v="16 min · planned 12" tone="warning" /></div></Card>
    );
    case 'section': return <SectionLabel>{b.text}</SectionLabel>;
    case 'heading': return <div className="pad-x col gap-4"><h2 className="t-h3">{b.text}</h2>{b.body && <p className="t-body t-secondary">{b.body}</p>}</div>;
    case 'text': return <p className={cx(b.small ? 't-small t-secondary' : 't-label', 'pad-x')}>{b.text}</p>;
    case 'list': return (
      <div className="list">{b.rows.map(r => {
        const Icon = r.icon && ICONS[r.icon];
        const lead = r.check !== undefined ? <span className={cx('m3-check', r.check && 'static')} aria-label={r.check ? 'Ticked' : 'Not ticked'}><IconCheck size={16} stroke={3} /></span>
          : r.n ? <StopNum n={r.n} /> : Icon ? <span className="icon-chip soft"><Icon size={20} /></span> : undefined;
        return <Row key={r.title} tall lead={lead} title={fill(r.title, s)} sub={r.sub} trail={<>{r.badge && <Badge tone={r.badge[0]}>{r.badge[1]}</Badge>}{r.trail && <span className="mono">{r.trail}</span>}</>} />;
      })}</div>
    );
    case 'choices': return <ChoiceList k={b.key} options={b.options} rows={b.rows} label={b.label} />;
    case 'field': return (
      <label className="m3-field"><span>{b.label}</span>
        <div className="m3-field-row"><input defaultValue={b.value} className={b.mono ? 'mono' : undefined} />{b.mic && <IconMicrophone size={20} aria-label="Voice note" />}</div>
        {b.help && <small>{b.help}</small>}</label>
    );
    case 'photo': return <PhotoTile b={b} />;
    case 'cargo': return <Cargo title={b.title} sub={b.sub} zones={b.zones} at={b.at} weight={b.weight} cols={b.cols} foot={b.foot} open="cab" />;
    case 'banner': return <div className={cx('sync-banner', b.kind === 'ok' && 'ok')}>{b.kind === 'ok' ? <IconCheck size={18} /> : <IconWifiOff size={18} />}<span>{b.text}</span></div>;
    case 'ai': return (
      <div className="ai-card">
        <Badge tone="info">{b.eyebrow}</Badge>
        <p className="mono-s t-secondary">{b.sub}</p>
        <div className="ai-card-title"><IconSparkles size={18} /><span>{b.title}</span></div>
        <p className="t-body">{b.body}</p>
        {b.chips && <div className="row gap-8 wrap">{b.chips.map(c => <Chip key={c}>{c}</Chip>)}</div>}
        {b.rows && <div className="kv-list">{b.rows.map(([k, v]) => <KV key={k} k={k} v={v} />)}</div>}
        <AiNote>{b.note}</AiNote>
      </div>
    );
    case 'loader': return <Loader caption={b.text} />;
    case 'empty': return <EmptyState icon={<IconClock size={24} />} title={b.title} body={b.body} />;
  }
}
function SpecScreen({ id }: { id: string }) {
  const spec = SPECS[id];
  const s = driverStore.use();
  useTimeout(() => go(spec.auto![0], true), spec.auto ? spec.auto[1] : null, [id]);
  const bottom = spec.buttons && (
    <div className="col gap-8">{spec.buttons.map((b, i) => (
      <Button key={b.label} size="lg" block variant={b.variant ?? (i === 0 ? 'primary' : 'secondary')} disabled={!!b.need && !s.pick[b.need]}
        icon={b.icon === 'phone' ? <IconPhone size={20} /> : b.icon === 'nav' ? <IconCompass size={20} /> : undefined}
        onClick={() => { if (b.set) driverStore.set(b.set); if (b.to) go(typeof b.to === 'function' ? b.to(driverStore.get()) : b.to); }}>{b.label}</Button>
    ))}</div>
  );
  return (
    <Screen time={spec.time} title={spec.title} subtitle={spec.subtitle} tab={spec.tab} large={spec.large} onBack={spec.back ? () => back(spec.back!) : undefined}
      bottom={bottom} overlay={spec.snackbar ? <Snackbar>{spec.snackbar}</Snackbar> : undefined}>
      {spec.blocks.map((b, i) => <BlockView key={i} b={b} s={s} />)}
    </Screen>
  );
}

// ---------- takeovers and screens with their own logic ----------
function Takeover({ time, className, children }: { time: string; className?: string; children: ReactNode }) {
  useClock(time);
  return <div className={cx('takeover', className, (className === 'lock' || className === 'camera') && 'force-dark')}>{children}</div>;
}

function Lock() {
  const [later, setLater] = useState(false);
  return (
    <Takeover time="5:12" className="lock">
      <div className="lock-clock"><b>5:12</b><span>Wed 9 Dec</span></div>
      {!later && (
        <div className="notif pop" role="alert">
          <div className="row between center"><span className="row gap-8 center t-cap"><i className="notif-app">R</i>RouTe · now</span><IconChevronDown size={18} /></div>
          <b className="t-h3">Plan ready for 07:00</b>
          <p className="t-body">Route R-01 · KCD-104 · 18 stops. Open it to start the pre-trip check.</p>
          <div className="row gap-16"><button type="button" onClick={() => go('today')}>Open plan</button><button type="button" onClick={() => setLater(true)}>Later</button></div>
        </div>
      )}
      <button type="button" className="lock-unlock" onClick={() => go('today')}>Swipe up to unlock</button>
    </Takeover>
  );
}

function Blocker() {
  const [stopped, setStopped] = useState(false);
  useTimeout(() => setStopped(true), 5200);
  return (
    <Takeover time="6:58" className="danger">
      <span className="takeover-icon"><IconAlertTriangle size={36} /></span>
      <Badge tone={stopped ? 'success' : 'error'}>{stopped ? 'Stopped' : 'Moving · 18 km/h'}</Badge>
      <h1>Pull over to finish the vehicle check</h1>
      <p>KCD-104 started moving at 06:58 with 2 checks not done. Your lead has been told. RouTe stays on this screen until the truck stops.</p>
      <div className="takeover-list">
        <div><b>Fuel above a quarter</b><span>Not ticked yet</span></div><div><b>Cargo doors lock</b><span>Not ticked yet</span></div>
      </div>
      <div className="takeover-bottom">
        <Button variant="danger" size="lg" block disabled={!stopped} onClick={() => go('pretrip')}>Finish checks</Button>
        {!stopped && <p className="t-cap">Available when the truck stops</p>}
      </div>
    </Takeover>
  );
}

function Safe() {
  return (
    <Takeover time="12:31" className="danger">
      <span className="takeover-icon"><IconAlertTriangle size={36} /></span>
      <h1>Are you safe?</h1>
      <p>If anyone is hurt or in danger, call 999 now. Your location goes to your lead either way.</p>
      <div className="takeover-pill"><IconCurrentLocation size={18} />Kamiti Rd, Kahawa Sukari · shared with your lead 12:31</div>
      <div className="takeover-bottom">
        <Button variant="danger" size="lg" block icon={<IconPhoneCall size={20} />} onClick={() => go('calling')}>Call 999</Button>
        <Button size="lg" block onClick={() => go('accident')}>I am safe · report the accident</Button>
      </div>
    </Takeover>
  );
}
function Calling() {
  return (
    <Takeover time="12:32" className="danger">
      <span className="takeover-icon pulse"><IconPhoneCall size={36} /></span>
      <h1>Calling 999</h1>
      <p>Stay on the line and tell them where you are. Your lead has your live location and has been told.</p>
      <div className="takeover-pill"><IconCurrentLocation size={18} />Live location shared · 12:32</div>
      <p className="t-cap">999 is the Kenya emergency number for police, ambulance and fire.</p>
      <div className="takeover-bottom"><Button size="lg" block onClick={() => go('accident')}>Call ended · report the accident</Button></div>
    </Takeover>
  );
}

function Camera({ review }: { review?: boolean }) {
  return (
    <Takeover time="12:01" className="camera">
      <div className="cam-top"><IconButton icon={<IconX size={24} />} label="Close camera" onClick={() => back('undelivered')} />
        <span className="cam-pill"><IconMapPin size={16} />Stop 13 · Shopfront</span><IconButton icon={<IconBolt size={24} />} label="Flash" /></div>
      <div className="cam-view" role="img" aria-label="Shopfront of Mwihoko Minimart with the shutter down">
        <span className="cam-sign">MWIHOKO MINIMART</span><span className="cam-shutter" />
        {!review && <><i className="cam-c tl" /><i className="cam-c tr" /><i className="cam-c bl" /><i className="cam-c br" /></>}
      </div>
      <div className="cam-info">{!review && <span className="cam-pill">Fit the shopfront and the shop name</span>}<span className="cam-pill"><IconClock size={16} />12:01 · GPS matches Mwihoko Minimart</span></div>
      {review ? (
        <div className="cam-bottom"><div className="row gap-8"><Button size="lg" block onClick={() => go('camera', true)}>Retake</Button>
          <Button variant="primary" size="lg" block onClick={() => { driverStore.set({ photo: true }); go('undelivered', true); }}>Use photo</Button></div>
          <p>Saved with time and location. Uploads when there is signal.</p></div>
      ) : (
        <div className="cam-bottom"><button type="button" className="cam-shoot" aria-label="Take photo" onClick={() => { haptic(30); go('photoreview', true); }} /><p>Live camera only. No gallery.</p></div>
      )}
    </Takeover>
  );
}

const REASONS = ['Closed', 'Refused', 'No access', 'Moved', 'Other'];
function Undelivered() {
  const s = driverStore.use();
  const reason = s.pick.und, needPhoto = reason === 'Closed' || reason === 'No access';
  useTimeout(() => driverStore.set({ sheet: 'voicecheck' }), s.sheet === 'voice' ? 2600 : null, [s.sheet]);
  return (
    <Screen time={s.photo ? '12:02' : '12:01'} title="Stop 13 of 18" subtitle="Mwihoko Minimart" onBack={() => back('shop')}
      bottom={<Button variant="primary" size="lg" block disabled={!reason || (needPhoto && !s.photo)} onClick={() => { driverStore.set({ undelivered: reason }); go('returning'); }}>Mark undelivered</Button>}
      overlay={(s.sheet === 'voice' || s.sheet === 'voicecheck') && (
        <div className="scrim" onClick={() => driverStore.set({ sheet: '' })}>
          <div className="m3-sheet voice" role="dialog" aria-modal="true" aria-label="Voice note" onClick={e => e.stopPropagation()}>
            <span className="m3-grabber" aria-hidden />
            {s.sheet === 'voice' ? <>
              <Badge tone="info" icon={<IconMicrophone size={14} />}>Listening</Badge>
              <p className="t-h3">Ordered from another…</p><div className="voice-wave" aria-hidden><i /><i /><i /><i /><i /><i /><i /></div>
              <p className="t-small t-secondary">Speak now. Tap Stop when you finish.</p>
              <div className="row gap-8"><Button size="lg" block onClick={() => driverStore.set({ sheet: '' })}>Cancel</Button><Button variant="primary" size="lg" block icon={<IconPlayerStop size={20} />} onClick={() => driverStore.set({ sheet: 'voicecheck' })}>Stop</Button></div>
            </> : <>
              <h2>Check the text</h2><p className="t-body-l">Ordered from another supplier.</p>
              <p className="t-small t-secondary">It goes into the field, where you can still edit it.</p>
              <div className="row gap-8"><Button size="lg" block onClick={() => driverStore.set({ sheet: 'voice' })}>Try again</Button><Button variant="primary" size="lg" block onClick={() => driverStore.set({ sheet: '', note: 'Ordered from another supplier' })}>Use text</Button></div>
            </>}
          </div>
        </div>
      )}>
      <SectionLabel>Why is stop 13 not delivered?</SectionLabel>
      <ChoiceList k="und" options={REASONS} label="Why is stop 13 not delivered?" />
      {needPhoto ? <>
        <SectionLabel>Shopfront photo</SectionLabel>
        {s.photo ? <>
          <p className="t-small t-secondary pad-x">Saved on the phone with time and location. It uploads when there is signal; you can carry on.</p>
          <div className="photo-tile"><span className="photo-thumb"><IconPhoto size={22} /></span><div><Badge tone="neutral" icon={<IconWifiOff size={14} />}>Queued · no signal</Badge><p className="t-small">Shutter down, closed today</p></div></div>
        </> : <>
          <p className="t-small t-secondary pad-x">Required for {reason}. It shows the shop was shut when you were there.</p>
          <button type="button" className="photo-add" onClick={() => go('camera')}><IconCamera size={22} /><span><b>Add photo</b><small>Required</small></span></button>
        </>}
      </> : <p className="t-small t-secondary pad-x">Closed and No access need a shopfront photo. A photo is optional for the others.</p>}
      <label className="m3-field"><span>Note (optional)</span>
        <div className="m3-field-row"><input value={s.note} onChange={e => driverStore.set({ note: e.target.value })} />
          <button type="button" className="mic-btn" aria-label="Voice note" onClick={() => driverStore.set({ sheet: 'voice' })}><IconMicrophone size={20} /></button></div>
        <small>Your lead sees this note</small></label>
    </Screen>
  );
}

const PICKS = [['S14 · Kahawa Wendani Shop', 'Front B · 18 cases', 18], ['S15 · Kenyatta Road Store', 'Front A · 12 cases', 12], ['S17 · Kiwanja Stores', 'Front A · 15 cases', 15]] as const;
function HoPick() {
  const s = driverStore.use();
  const n = s.hopick.filter(Boolean).length, cases = PICKS.reduce((t, p, i) => t + (s.hopick[i] ? p[2] : 0), 0);
  const st = (i: number) => (s.hopick[i] ? ' picked' : '');
  const zones = [Z('Front A', `S15${st(1)} · S17${st(2)} · S16`, 75, s.hopick[1] || s.hopick[2] ? 'picked' : undefined), E('Middle A'), E('Rear A'),
    Z('Front B', `S14${st(0)} · S18`, 50, s.hopick[0] ? 'picked' : undefined), E('Middle B'), Z('Rear B', 'S6 · 14 cases returning', 75, 'returning')];
  return (
    <Screen time="13:05" title="Handover" subtitle="KCD-104 · Kamiti Rd" onBack={() => back('hoplan')}
      bottom={<Button variant="primary" size="lg" block disabled={n < 3} onClick={() => go('howait')}>Send to KDC-407 to count</Button>}>
      <Cargo title="KCD-104 · Top" sub="Tap a stack to pick it · 120 cases" zones={zones} at="13:05" weight="1.5 t of 6.1 t" open="cab" />
      <SectionLabel>For KDC-407</SectionLabel>
      <div className="list">
        {PICKS.map((p, i) => (
          <label key={p[0]} className="list-row tall check-row">
            <input type="checkbox" checked={s.hopick[i]} onChange={() => { haptic(); driverStore.set({ hopick: s.hopick.map((c, j) => (j === i ? !c : c)) }); }} />
            <span className="m3-check" aria-hidden><IconCheck size={16} stroke={3} /></span>
            <span className="row-text"><span className="row-title">{p[0]}</span><span className="row-sub">{p[1]}</span></span>
          </label>
        ))}
        <Row tall lead={<span className="m3-check off" aria-hidden />} title="S16 · Githurai Wholesale" sub="Front A · 34 cases · for KCB-552" />
        <Row tall lead={<span className="m3-check off" aria-hidden />} title="S18 · Kamakis Depot" sub="Front B · 26 cases · for KCB-552" />
      </div>
      <p className="t-label pad-x" aria-live="polite">{n} {n === 1 ? 'stack' : 'stacks'} · {cases} cases{n === 3 ? ' · matches the plan' : ''}</p>
    </Screen>
  );
}

export const extraRoutes = [...Object.keys(SPECS), 'lock', 'blocker', 'safe', 'calling', 'camera', 'photoreview', 'undelivered', 'hopick'];
export function extraScreens(route: string): ReactNode | null {
  if (SPECS[route]) return <SpecScreen id={route} key={route} />;
  switch (route) {
    case 'lock': return <Lock />; case 'blocker': return <Blocker />; case 'safe': return <Safe />; case 'calling': return <Calling />;
    case 'camera': return <Camera />; case 'photoreview': return <Camera review />; case 'undelivered': return <Undelivered />; case 'hopick': return <HoPick />;
    default: return null;
  }
}
