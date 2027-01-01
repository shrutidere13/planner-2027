// Getting Things Done: a private digital planner.
// Data lives in Firestore under planners/{uid}/pages/{key}: every person has their own planner.
// Invite-only: the admin (adminEmails in firebase-config.js) adds people's emails on the People page
// (Firestore collection "access"). Firestore rules make sure nobody can read anyone else's planner.

import {
  C, wavyPath, scallopCircle, monthArt, MONTH_THEMES,
  EMOJI_STICKERS, WORD_STICKERS, NOTE_COLORS,
} from './art.js?v=6';
import * as cfg from './firebase-config.js?v=7';

// Simple line icons (drawn for this planner), used instead of emojis in the interface.
const ICON = {
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
  pen: '<path d="M4 20l4-1L19 8l-3-3L5 16z"/><path d="M14 7l3 3"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  mail: '<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3.5 7l8.5 6 8.5-6"/>',
  loop: '<path d="M20 11a8 8 0 0 0-14.3-4.3L4 8.5"/><path d="M4 4v4.5h4.5"/><path d="M4 13a8 8 0 0 0 14.3 4.3L20 15.5"/><path d="M20 20v-4.5h-4.5"/>',
  heart: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.2 4.2 0 0 1 12 7.3a4.2 4.2 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z"/>',
  sparkle: '<path d="M12 3.5c.6 4.3 2.2 5.9 6.5 6.5-4.3.6-5.9 2.2-6.5 6.5-.6-4.3-2.2-5.9-6.5-6.5 4.3-.6 5.9-2.2 6.5-6.5z"/><path d="M18.5 16v4M16.5 18h4"/>',
  star: '<path d="M12 3.6l2.5 5.2 5.7.8-4.1 4 1 5.7L12 16.6l-5.1 2.7 1-5.7-4.1-4 5.7-.8z"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
  reset: '<path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1L3.5 8.5"/><path d="M3.5 3.5v5h5"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.6"/><path d="M21 15.5l-5-5L5 20"/>',
  list: '<path d="M9 6.5h11M9 12h11M9 17.5h11"/><circle cx="4.6" cy="6.5" r=".6"/><circle cx="4.6" cy="12" r=".6"/><circle cx="4.6" cy="17.5" r=".6"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  flag: '<path d="M5 21V4"/><path d="M5 4.5h12l-2.5 4 2.5 4H5"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5.5a2.5 2.5 0 0 0 2.7 3.9M16 6h2.5a2.5 2.5 0 0 1-2.7 3.9M12 13v4M8.5 20.5h7"/>',
  grid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
  note: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/>',
  gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  sticker: '<path d="M12 3.2l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.6l-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  up: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  down: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  trash: '<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/>',
  camera: '<path d="M4 8h3.2l1.8-2.8h6l1.8 2.8H20v11H4z"/><circle cx="12" cy="13.2" r="3.4"/>',
  download: '<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/>',
  shuffle: '<path d="M4 7h2.5c5 0 5.5 10 11 10H20M4 17h2.5c2 0 3.2-1.4 4.2-3M13.4 10c1-1.6 2.2-3 4.1-3H20"/><path d="M17.5 4.5L20 7l-2.5 2.5M17.5 14.5L20 17l-2.5 2.5"/>',
  book: '<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z"/><path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19"/>',
  leaf: '<path d="M5 19C5 10 11 5 20 5c0 9-5.5 14.5-14.5 14.5"/><path d="M5 19l7-7"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  wallet: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 9.5h18M16 14h2"/>',
  smile: '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 14a4 4 0 0 0 7 0"/><path d="M9.2 9.6h.01M14.8 9.6h.01"/>',
  frame: '<rect x="4" y="4" width="16" height="16" rx="1.5"/><rect x="7.5" y="7.5" width="9" height="9"/>',
  eraser: '<path d="M4.5 15.5l8-8 6 6-5.5 5.5H8.5z"/><path d="M13 19h7"/>',
  back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  drop: '<path d="M12 3.5c3.5 4.2 6 7.5 6 10.5a6 6 0 0 1-12 0c0-3 2.5-6.3 6-10.5z"/>',
  bed: '<path d="M3 18V7M3 14h18v4M21 14v-2.5A2.5 2.5 0 0 0 18.5 9H11v5"/><circle cx="7" cy="11" r="1.8"/>',
  steps: '<path d="M8 3.5c1.7 0 2.7 2 2.5 4.5l-.4 4.5H6.4L6 8c-.2-2.5.3-4.5 2-4.5zM6.5 15h3.6v1.3a1.8 1.8 0 0 1-3.6 0zM16 7c1.7 0 2.2 2 2 4.5l-.4 4.5h-3.7l-.4-4.5C13.3 9 14.3 7 16 7zM14.4 18.5H18v.7a1.8 1.8 0 0 1-3.6 0z"/>',
  dumbbell: '<path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/>',
  monitor: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M9 20h6M12 16v4"/>',
  story: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><circle cx="12" cy="12" r="3"/><path d="M9 5.5h6"/>',
  square: '<rect x="4.5" y="4.5" width="15" height="15" rx="2"/>',
  phone: '<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 17.5h2"/>',
  cup: '<path d="M4 9h13v4a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6z"/><path d="M17 10.5h1.5a2.5 2.5 0 0 1 0 5h-2M8 3.5c0 1.5 1.5 1.5 1.5 3M12 3.5c0 1.5 1.5 1.5 1.5 3"/>',
  bowl: '<path d="M3.5 11h17a8.5 8.5 0 0 1-17 0z"/><path d="M9 20.5h6M8 7.5c2-3 6-3 8 0M12 4v3.5"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V4.5h6V7M3 12.5h18"/>',
  grip: '<path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" stroke-width="3"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  bag: '<path d="M5 8h14l-1.2 12.5H6.2z"/><path d="M9 10V6.5a3 3 0 016 0V10"/>',
  flame: '<path d="M12 21c-3.9 0-6.5-2.6-6.5-6.2 0-3.4 2.4-5.4 3.6-8.3.5 2 1.6 3 2.6 3.4C12.4 7 13 4.6 14.6 3c.2 3.1 3.9 5.6 3.9 11.2 0 3.9-2.6 6.8-6.5 6.8z"/><path d="M12 21c-1.6 0-2.8-1.1-2.8-2.7 0-1.9 1.6-2.6 2.2-4.3 1 .9 3.4 2 3.4 4.3 0 1.6-1.2 2.7-2.8 2.7z"/>',
  gift: '<rect x="3.5" y="9" width="17" height="11.5" rx="1.5"/><path d="M3.5 13h17M12 9v11.5M12 9C9 9 7 4 9.5 4S12 9 12 9zM12 9c3 0 5-5 2.5-5S12 9 12 9z"/>',
  people: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3 19.5a6 6 0 0 1 12 0"/><circle cx="17" cy="9.5" r="2.5"/><path d="M15.5 14.2a5 5 0 0 1 5.5 5.3"/>',
  pin: '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>',
  dice: '<rect x="4" y="4" width="16" height="16" rx="3.5"/><circle cx="8.5" cy="8.5" r=".9"/><circle cx="15.5" cy="15.5" r=".9"/><circle cx="12" cy="12" r=".9"/><circle cx="15.5" cy="8.5" r=".9"/><circle cx="8.5" cy="15.5" r=".9"/>',
  home: '<path d="M4 11.5L12 5l8 6.5V20H4z"/><path d="M10 20v-5h4v5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  envelope: '<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3.5 7l8.5 6.5L20.5 7"/>',
  play: '<circle cx="12" cy="12" r="9"/><path d="M10 8.5v7l6-3.5z" fill="currentColor"/>',
};
const ic = (name, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICON[name]}</svg>`;

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const newId = () => crypto.randomUUID().slice(0, 8);
const pad = (n) => String(n).padStart(2, '0');

const { firebaseConfig } = cfg;
const ADMINS = (cfg.adminEmails || []).map((e) => String(e).trim().toLowerCase()).filter((e) => e.includes('@'));
let isAdmin = false;
const CONFIGURED = !String(firebaseConfig.apiKey).startsWith('PASTE');
const LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname);
// Demo mode (this computer only): add ?demo to the address. Saves to this browser, not Firebase.
const DEMO = LOCAL && new URLSearchParams(location.search).has('demo');
// Demo only: ?demo&today=2027-03-01 shows the planner as it would look on that day.
if (DEMO && new URLSearchParams(location.search).has('today')) {
  const Real = Date, shift = new Real(`${new URLSearchParams(location.search).get('today')}T20:00:00`) - new Real();
  globalThis.Date = class extends Real { constructor(...x) { if (x.length) super(...x); else super(Real.now() + shift); } static now() { return Real.now() + shift; } };
}
const FB = 'https://www.gstatic.com/firebasejs/12.19.0';

const MONTHS = ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'];
const MON_SHORT = ['जन', 'फ़र', 'मार्च', 'अप्रै', 'मई', 'जून', 'जुला', 'अग', 'सितं', 'अक्टू', 'नवं', 'दिसं'];
const MON_TINY = ['ज', 'फ़', 'मा', 'अ', 'म', 'जू', 'जु', 'अ', 'सि', 'अ', 'न', 'दि'];
const MON_ROMAN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
// Weekdays in Hindi. Every name ends in वार, so the short form is the name without it.
const DAY_NAMES = ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'];
const DAY_SHORT = DAY_NAMES.map((n) => n.slice(0, -3));
const DAY_TINY = ['र', 'सो', 'मं', 'बु', 'गु', 'शु', 'श'];
const DAY_ROMAN = ['Ravivaar', 'Somvaar', 'Mangalvaar', 'Budhvaar', 'Guruvaar', 'Shukravaar', 'Shanivaar'];
const HOURS = Array.from({ length: 17 }, (_, i) => i + 6);
const fmtHour = (h) => `${((h + 11) % 12) + 1} ${h < 12 ? 'am' : 'pm'}`;
const MOODS = [
  { id: 'great', label: 'Great', e: '😄', c: '#D6246E' },
  { id: 'happy', label: 'Happy', e: '🙂', c: '#F07AAA' },
  { id: 'calm', label: 'Calm', e: '😌', c: '#7FAE96' },
  { id: 'meh', label: 'Meh', e: '😐', c: '#E8B84A' },
  { id: 'sad', label: 'Sad', e: '😢', c: '#7393C4' },
  { id: 'stressed', label: 'Stressed', e: '😫', c: '#1F3A33' },
];
const moodOf = (id) => MOODS.find((x) => x.id === id);
const CATS = [
  { id: 'food', label: 'Food & groceries', c: '#E2742F' }, { id: 'bills', label: 'Rent & bills', c: '#2346A0' },
  { id: 'shop', label: 'Shopping', c: '#D6246E' }, { id: 'travel', label: 'Travel & transport', c: '#1C7C7D' },
  { id: 'health', label: 'Health & beauty', c: '#7FAE96' }, { id: 'fun', label: 'Fun & eating out', c: '#8E2A6E' },
  { id: 'gifts', label: 'Gifts', c: '#E8B84A' }, { id: 'other', label: 'Other', c: '#8A6F77' },
];
const GOAL_AREAS = [['personal', 'Personal', '', '#E85D75'], ['professional', 'Professional', '', '#2E8B57'], ['health', 'Health', '', '#2E8B57'], ['financial', 'Financial', '', '#E85D75']];
const BUCKET_LISTS = [['movies', 'Movies & shows to watch'], ['books', 'Books to read'], ['places', 'Places to explore']];

// Month pages (one tab row inside every month)
const MTABS = [['start', 'Start of the month', 'sun'], ['end', 'End of the month', 'moon']];
// Old links (#/m/3/money etc.) open the right half of the month and scroll to that section.
const MTAB_OF = { overview: 'start', plan: 'start', trackers: 'end', money: 'end', review: 'end' };
// The planner is organised by WHEN you use each page. Every page appears exactly once.
const CHAPTERS = [
  { n: '01', id: 'before', name: 'Naya Saal', hi: 'नया साल', en: 'Before the year starts', color: '#D6246E', pat: 'stripes', quote: 'New year, same heart, braver plans.',
    pages: [['hello', 'Hello, 2027!', 'sparkle'], ['letter', 'Letter to future me', 'envelope'], ['leave', 'Leave behind, let in', 'loop'], ['about', 'All about me', 'smile'], ['rules', 'My life rules', 'heart'], ['mindset', 'Affirmations & gratitude', 'bulb'],
      ['vision', 'Vision board', 'image'], ['goals', 'Yearly goals', 'target'], ['things', '27 things for 2027', 'list'], ['bucket', 'Bucket lists', 'list'],
      ['career', 'Career plans', 'briefcase'], ['year', 'Year calendar & dates', 'calendar'], ['holidays', 'Holidays', 'flag']] },
  { n: '02', id: 'daily', name: 'Roz', hi: 'रोज़', en: 'Daily', color: '#B3243B', pat: 'gingham', quote: 'Small days make a big life.',
    pages: [['day', 'Start of the day', 'sun'], ['eve', 'End of the day', 'moon'], ['dump', 'Brain dump', 'bulb'], ['cafes', 'Cafe hopping', 'cup'], ['moments', 'Moments', 'sparkle']] },
  { n: '03', id: 'weekly', name: 'Hafta', hi: 'हफ़्ता', en: 'Weekly', color: '#2E7D4F', pat: 'greenstripe', quote: 'Plan the week, then live it.',
    pages: [['week', 'Start of the week', 'pen'], ['weekrev', 'End of the week', 'moon'], ['compass', 'Am I on track?', 'compass'], ['season', '12-week goals', 'target'], ['meals', 'Meal planner', 'bowl']] },
  { n: '04', id: 'monthly', name: 'Mahina', hi: 'महीना', en: 'Monthly', color: '#E8891C', pat: 'swirl', quote: 'One chapter at a time.', months: true,
    pages: [['challenges', 'Monthly challenges', 'flag'], ['photos', 'Photo of the month', 'camera'], ['cycle', 'Period tracker', 'drop'], ['wishlist', 'Wishlist', 'gift'], ['bingo', '2027 bingo', 'grid'], ['puzzle', 'Word search', 'search']] },
  { n: '05', id: 'end', name: 'Saal', hi: 'साल', en: 'At the end of 2027', color: '#8E2A6E', pat: 'stars', quote: 'Look what you did this year.',
    pages: [['wrapped', 'My year, wrapped', 'gift'], ['highlights', 'Highlights', 'trophy'], ['pixels', 'Year in pixels', 'grid'], ['awards', 'My 2027 awards', 'sticker'], ['health', 'Health & trackers', 'leaf'], ['finances', 'Finances', 'wallet'],
      ['people', 'People & places', 'people'], ['letters', 'Thank-you letters', 'mail'], ['capsule', '2028 time capsule', 'lock']] },
];
const hindi = (id, cls = '') => `<span class="hi ${cls}" lang="hi">${CHAPTERS.find((c) => c.id === id).hi}</span>`;
const FOOT = [['contents', 'Contents', 'book'], ['notes', 'Notes', 'note'], ['settings', 'Settings', 'gear']];
const PAGE = Object.fromEntries([...CHAPTERS.flatMap((c) => (c.pages || []).map(([id, label, e]) => [id, { label, e, ch: c }])), ...FOOT.map(([id, label, e]) => [id, { label, e }])]);
const chapterOf = (route) => (route.startsWith('m-') ? CHAPTERS.find((c) => c.months) : PAGE[route]?.ch || null);
// Body & mind trackers, logged on the daily page and summarised per month and per year.
const METRICS = [
  ['water', 'Water', 'drop', 'glasses', '#4A90C8'], ['sleep', 'Sleep', 'bed', 'h', '#7B61C9'], ['steps', 'Steps', 'steps', '', '#E2742F'],
  ['workout', 'Workout', 'dumbbell', 'min', '#2E7D4F'], ['screen', 'Screen time', 'phone', 'h', '#8A6F77'], ['pages', 'Reading', 'book', 'pages', '#D6246E'],
];

// Your own daily goals from Settings (S.myGoals) plus the built-in ones you haven't hidden.
// Each is [id, label, icon, unit, colour, goal, kind]; kind is 'number' or 'tick'.
const GOAL_COLS = ['#D6246E', '#2E7D4F', '#E8891C', '#2346A0', '#8E5BB5', '#1C7C7D', '#B3243B', '#C2562F'];
const dailyGoals = () => {
  const G = { ...DEFAULT_SETTINGS.goals, ...(S.goals || {}) };
  const hidden = S.hideMetrics || [];
  return [
    ...METRICS.filter(([id]) => !hidden.includes(id)).map(([id, label, icon, unit, col]) => [id, label, icon, unit, col, Number(G[id]) || 1, 'number']),
    ...(S.myGoals || []).filter((g) => String(g.name || '').trim()).map((g, i) => [g.id, g.name, g.kind === 'tick' ? 'check' : 'target', g.kind === 'tick' ? '' : (g.unit || ''), GOAL_COLS[i % GOAL_COLS.length], g.kind === 'tick' ? 1 : Number(g.goal) || 1, g.kind === 'tick' ? 'tick' : 'number']),
  ];
};

// Public holidays & festivals (dates change every year, so they're listed per year).
const HOLIDAYS_BY_YEAR = {
  2027: {
    '01-01': "New Year's Day", '01-15': 'Makar Sankranti', '01-23': 'Netaji Jayanti', '01-26': 'Republic Day',
    '02-11': 'Vasant Panchami', '03-06': 'Maha Shivratri', '03-10': 'Eid-ul-Fitr', '03-22': 'Holi', '03-26': 'Good Friday',
    '03-28': 'Easter', '04-14': 'Ambedkar Jayanti', '04-15': 'Ram Navami', '05-01': 'May Day', '05-17': 'Eid-al-Adha',
    '06-16': 'Muharram', '08-15': 'Independence Day', '08-17': 'Raksha Bandhan', '08-25': 'Janmashtami',
    '09-04': 'Ganesh Chaturthi', '09-29': 'Mahalaya', '10-02': 'Gandhi Jayanti', '10-07': 'Maha Ashtami',
    '10-08': 'Maha Navami', '10-09': 'Dussehra', '10-29': 'Diwali', '10-31': 'Bhai Dooj', '11-14': 'Guru Nanak Jayanti',
    '12-25': 'Christmas',
  },
};
const FIXED_HOLIDAYS = { '01-01': "New Year's Day", '01-26': 'Republic Day', '05-01': 'May Day', '08-15': 'Independence Day', '10-02': 'Gandhi Jayanti', '12-25': 'Christmas' };
const OBSERVANCES = { '02-14': "Valentine's Day", '03-08': "Women's Day", '04-22': 'Earth Day', '06-21': 'Yoga Day', '10-31': 'Halloween', '12-31': "New Year's Eve" };
const holidaysFor = (y) => HOLIDAYS_BY_YEAR[y] || FIXED_HOLIDAYS;
const holidayOf = (y, m, d) => { const k = `${pad(m + 1)}-${pad(d)}`; return holidaysFor(y)[k] || OBSERVANCES[k]; };

const DEFAULT_SETTINGS = {
  owner: '', contact: '', title: 'Getting Things Done', year: 2027, weekStart: 1, currency: '₹',
  goals: { water: 8, sleep: 8, steps: 8000, workout: 30, screen: 3, pages: 20 },
};
const slots = (n) => Array.from({ length: n }, () => ({ t: '', done: false }));
const monthDefaults = () => ({
  daily: {}, weeks: {}, mood: {}, moodNote: '',
  track: { water: {}, sleep: {}, steps: {}, workout: {}, wtype: {}, screen: {}, pages: {} },
  plan: { main: '', goals: slots(3), forward: '', newthings: '', brain: '' },
  budget: { opening: '', income: '', savings: '', invested: '', met: '', goal: '', for: '', limits: {}, items: [] },
  review: { rating: 0, word: '', grateful: '', wins: '', challenges: '', start: '', stop: '', excited: '', selfnotes: '' },
});
const goalSlot = () => ({ title: '', why: '', by: '', steps: [] });
const yearDefaults = () => ({
  goals: Object.fromEntries(GOAL_AREAS.map(([id]) => [id, goalSlot()])),
  bucket: [], lists: { cafes: [], movies: [], books: [], places: [] },
  keyDates: [], best: '', proud: '',
});
const meDefaults = () => ({
  back: { right: '', moments: '', lessons: '' }, ahead: { wish: '', changes: '', commit: '' },
  affirm: Array(8).fill(''), grateful: Array(6).fill(''),
  me: { mantra: '', me: '', happy: '', mood: '' }, found: [],
});

// ---------- tiny helpers ----------
const getPath = (o, p) => p.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
function setPath(o, p, v) {
  const ks = p.split('.');
  let a = o;
  ks.slice(0, -1).forEach((k) => { if (a[k] == null || typeof a[k] !== 'object') a[k] = {}; a = a[k]; });
  a[ks.at(-1)] = v;
}
const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
function merge(def, data) {
  if (!isObj(data)) return data ?? def;
  const out = { ...def };
  for (const [k, v] of Object.entries(data)) out[k] = isObj(def?.[k]) && isObj(v) ? merge(def[k], v) : v;
  return out;
}
function rng(seed) {
  let s = seed * 9301 + 49297;
  return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
}
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromIso = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const daysIn = (y, m) => new Date(y, m + 1, 0).getDate();
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const sameDay = (a, b) => iso(a) === iso(b);
const short = (d) => `${d.getDate()} ${MON_SHORT[d.getMonth()]}`;
const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const weekStartOf = (d) => addDays(d, -((d.getDay() - S.weekStart + 7) % 7));
const weekdayOrder = () => Array.from({ length: 7 }, (_, i) => (i + S.weekStart) % 7);
function weeksOfMonth(y, m) {
  const out = [];
  for (let d = weekStartOf(new Date(y, m, 1)); d <= new Date(y, m + 1, 0); d = addDays(d, 7)) out.push(d);
  return out;
}
const seg = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
function iconOf(name) {
  const first = [...seg.segment(String(name).trim())][0]?.segment || '•';
  return /[\p{L}\p{N}]/u.test(first) ? first.toUpperCase() : first;
}
const money = (n) => `${S.currency}${Number(n || 0).toLocaleString(S.currency === '₹' ? 'en-IN' : 'en-US', { maximumFractionDigits: 2 })}`;
const catLabel = (it) => (it.cat === 'other' && it.catName ? it.catName : (CATS.find((x) => x.id === it.cat) || CATS.at(-1)).label);
const otherList = (M) => `<datalist id="otherCats">${[...new Set(M.budget.items.map((it) => it.catName).filter(Boolean))].map((n) => `<option value="${esc(n)}">`).join('')}</datalist>`;
const otherInput = (cls) => `<input ${cls} placeholder="Which category? e.g. Donation" list="otherCats" data-enter="add-expense" aria-label="Other category" hidden>`;
const monthFromHash = () => Number(location.hash.split('/')[2]) - 1;
// The day the planner treats as "today": today itself, or the nearest day inside the planner's year.
const plannerToday = () => {
  const t = new Date();
  if (t.getFullYear() === S.year) return t;
  return t.getFullYear() < S.year ? new Date(S.year, 0, 1) : new Date(S.year, 11, 31);
};

// ---------- storage ----------
let fb = null;
let user = null;
let S = null; // settings
let authError = '';
let authReady = false; // false until Firebase has said whether someone is still signed in
const cache = new Map();
const timers = new Map();

async function initFirebase() {
  const [{ initializeApp }, fs, au] = await Promise.all([
    import(`${FB}/firebase-app.js`), import(`${FB}/firebase-firestore.js`), import(`${FB}/firebase-auth.js`),
  ]);
  const app = initializeApp(firebaseConfig);
  fb = { fs, au, db: fs.getFirestore(app), auth: au.getAuth(app) };
}
const pageDoc = (key) => fb.fs.doc(fb.db, 'planners', user.uid, 'pages', key);
const DEMO_PREFIX = 'planner4:';
// Who may sign in. One document per invited email, readable only by the admin and by that person.
const ACCESS_DEMO = 'planner4-access';
const normEmail = (e) => String(e || '').trim().toLowerCase();
const access = {
  async list() {
    if (DEMO) return JSON.parse(localStorage.getItem(ACCESS_DEMO) || '[]');
    const snap = await fb.fs.getDocs(fb.fs.collection(fb.db, 'access'));
    return snap.docs.map((d) => ({ ...d.data(), email: d.id }));
  },
  async add(email, name) {
    const row = { email: normEmail(email), name: String(name || '').trim(), addedAt: Date.now() };
    if (DEMO) { const all = (await access.list()).filter((x) => x.email !== row.email); localStorage.setItem(ACCESS_DEMO, JSON.stringify([...all, row])); return; }
    await fb.fs.setDoc(fb.fs.doc(fb.db, 'access', row.email), row);
  },
  async remove(email) {
    if (DEMO) { localStorage.setItem(ACCESS_DEMO, JSON.stringify((await access.list()).filter((x) => x.email !== email))); return; }
    await fb.fs.deleteDoc(fb.fs.doc(fb.db, 'access', email));
  },
  // Is this signed-in person invited? Also notes when they last opened the planner (shown to the admin).
  async check(u) {
    const ref = fb.fs.doc(fb.db, 'access', normEmail(u.email));
    const snap = await fb.fs.getDoc(ref);
    if (!snap.exists()) return false;
    fb.fs.updateDoc(ref, { lastSeen: Date.now(), name: snap.data().name || u.displayName || '' }).catch(console.error);
    return true;
  },
};
const ACT_EXTRA = {};
// ---------- encryption: each planner is locked with a key only its owner holds ----------
// A random key locks every page before it is saved. That key is stored in the database only in
// locked form: once with the person's passphrase and once with their recovery code. Nobody else,
// the admin included, can open it. Each device remembers the unlocked key until sign-out.
const VAULT_DEMO = 'planner4-vault:';
const KDF_ROUNDS = 600000;
let dk = null; // this session's unlocked key
const te = new TextEncoder();
const td = new TextDecoder();
const rand = (n) => crypto.getRandomValues(new Uint8Array(n));
const toB64 = (u8) => { let t = ''; for (let i = 0; i < u8.length; i += 0x8000) t += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(t); };
const fromB64 = (b) => Uint8Array.from(atob(b), (c) => c.charCodeAt(0));
const packBytes = (u8) => (DEMO ? toB64(u8) : fb.fs.Bytes.fromUint8Array(u8));
const unpackBytes = (x) => (typeof x === 'string' ? fromB64(x) : x.toUint8Array());
const docTag = (key) => te.encode(`${user.uid}/${key}`); // ties each locked page to its owner and its name
async function sealDoc(key, data) {
  const iv = rand(12);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: docTag(key) }, dk, te.encode(JSON.stringify(data))));
  return { enc: 1, iv: packBytes(iv), ct: packBytes(ct) };
}
async function openDoc(key, doc) {
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unpackBytes(doc.iv), additionalData: docTag(key) }, dk, unpackBytes(doc.ct));
  return JSON.parse(td.decode(pt));
}
async function kek(secret, salt, rounds) {
  const base = await crypto.subtle.importKey('raw', te.encode(secret), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: rounds, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function lockKey(raw, secret) {
  const salt = rand(16), iv = rand(12);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await kek(secret, salt, KDF_ROUNDS), raw));
  return { salt: packBytes(salt), iv: packBytes(iv), ct: packBytes(ct), rounds: KDF_ROUNDS };
}
async function unlockKey(box, secret) { // throws if the secret is wrong
  const k = await kek(secret, unpackBytes(box.salt), box.rounds);
  return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unpackBytes(box.iv) }, k, unpackBytes(box.ct)));
}
const useKey = (raw) => crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
const CODE_ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newRecoveryCode = () => [...rand(20)].map((x) => CODE_ABC[x % 32]).join('').match(/.{4}/g).join('-');
const normCode = (c) => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const vaultRef = () => fb.fs.doc(fb.db, 'planners', user.uid, 'vault', 'key');
const vault = {
  async get() {
    if (DEMO) return JSON.parse(localStorage.getItem(VAULT_DEMO + user.uid) || 'null');
    const snap = await fb.fs.getDoc(vaultRef());
    return snap.exists() ? snap.data() : null;
  },
  async set(v) {
    if (DEMO) { localStorage.setItem(VAULT_DEMO + user.uid, JSON.stringify(v)); return; }
    await fb.fs.setDoc(vaultRef(), v);
  },
};
// This device's memory of the unlocked key (kept as a key that can't be copied out).
const devKeys = {
  db: null,
  open() {
    this.db ||= new Promise((res, rej) => {
      const r = indexedDB.open('planner-keys', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('keys');
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    return this.db;
  },
  async run(mode, fn) {
    const db = await this.open();
    return new Promise((res, rej) => {
      const t = db.transaction('keys', mode);
      const q = fn(t.objectStore('keys'));
      t.oncomplete = () => res(q?.result);
      t.onerror = () => rej(t.error);
    });
  },
  get(uid) { return this.run('readonly', (st) => st.get(uid)).catch(() => null); },
  put(uid, k) { return this.run('readwrite', (st) => st.put(k, uid)).catch(console.error); },
  del(uid) { return uid ? this.run('readwrite', (st) => st.delete(uid)).catch(console.error) : null; },
};
let vaultState = null;
// Ready to read and write? If not, shows the passphrase screen and returns false.
async function ensureKey() {
  if (dk) return true;
  const saved = await devKeys.get(user.uid);
  if (saved) { dk = saved; return true; }
  const box = await vault.get();
  vaultState = { mode: box ? 'unlock' : 'setup', box };
  showVault();
  return false;
}
async function rawPages() {
  if (DEMO) {
    return Object.keys(localStorage).filter((k) => k.startsWith(DEMO_PREFIX))
      .map((k) => [k.slice(DEMO_PREFIX.length), JSON.parse(localStorage.getItem(k))]);
  }
  const snap = await fb.fs.getDocs(fb.fs.collection(fb.db, 'planners', user.uid, 'pages'));
  return snap.docs.map((d) => [d.id, d.data()]);
}
// Lock every page that was saved before encryption existed.
async function lockOldPages() {
  for (const [key, doc] of await rawPages()) {
    // (a page that is already open gets locked when it loads or saves; never write an older copy over it)
    if (doc && doc.enc !== 1 && !cache.has(key)) await store.set(key, doc);
  }
}
function showVault() {
  const V = vaultState;
  document.body.classList.add('on-cover');
  $('#drawer').hidden = true;
  const pw = (id, ph, enter, ac) => `<input class="vault-in" id="${id}" type="password" autocomplete="${ac}" placeholder="${ph}" ${enter ? `data-enter="${enter}"` : ''} ${V.busy ? 'disabled' : ''}>`;
  const go = (act, label) => `<button class="btn primary big" data-act="${act}" ${V.busy ? 'disabled' : ''}>${V.busy ? 'One moment…' : label}</button>`;
  let title, body;
  if (V.mode === 'setup') {
    title = 'Lock your planner';
    body = `<p class="signin-text">Pick a passphrase only you know. Everything you write is locked with it before it leaves this device, so nobody else can read your planner, not even the admin.</p>
      ${pw('vp1', 'Passphrase (at least 8 characters)', '', 'new-password')}${pw('vp2', 'Type it again', 'vault-setup', 'new-password')}
      ${go('vault-setup', 'Lock my planner')}
      <p class="signin-small">You type it once on each phone or laptop. Next you'll get a recovery code, the only way back in if you forget it.</p>`;
  } else if (V.mode === 'unlock') {
    title = 'Unlock your planner';
    body = `<p class="signin-text">Type your passphrase. This device will remember it until you sign out.</p>
      ${pw('vp1', 'Passphrase', 'vault-unlock', 'current-password')}
      ${go('vault-unlock', 'Unlock')}
      <button class="linkish" data-act="vault-recover-mode">Forgot it? Use your recovery code</button>`;
  } else if (V.mode === 'recover') {
    title = 'Use your recovery code';
    body = `<p class="signin-text">Type the recovery code you saved when you set up your passphrase.</p>
      <input class="vault-in vault-code-in" id="vcode" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX-XXXX" data-enter="vault-recover" ${V.busy ? 'disabled' : ''}>
      ${go('vault-recover', 'Continue')}
      <button class="linkish" data-act="vault-back">Back to passphrase</button>`;
  } else if (V.mode === 'newpass') {
    title = 'Pick a new passphrase';
    body = `<p class="signin-text">Your planner is open again. Choose a new passphrase for it.</p>
      ${pw('vp1', 'New passphrase (at least 8 characters)', '', 'new-password')}${pw('vp2', 'Type it again', 'vault-newpass', 'new-password')}
      ${go('vault-newpass', 'Save new passphrase')}`;
  } else {
    title = 'Your recovery code';
    body = `<p class="signin-text">Write this down and keep it somewhere safe. If you ever forget your passphrase, it's the only way back in. Nobody else has a copy, not even the admin.</p>
      <p class="vault-code">${esc(V.code)}</p>
      <button class="btn ghost small" data-act="vault-copy">Copy code</button>
      <label class="vault-ok"><input type="checkbox" id="vok"> I've saved my recovery code</label>
      ${go('vault-done', 'Open my planner')}`;
  }
  view.innerHTML = `<section class="signin">
    <div class="signin-book">${miniCover(DEFAULT_SETTINGS.title, DEFAULT_SETTINGS.year)}<span class="ribbons" aria-hidden="true"><i></i><i></i></span></div>
    <div class="signin-card vault-card">
      <span class="lock">${ic('lock')}</span>
      <p class="eyebrow">${esc(user?.email || '')}</p>
      <h1>${title}</h1>
      ${V.err ? `<p class="signin-error" role="alert">${esc(V.err)}</p>` : ''}
      ${body}
      <button class="linkish small" data-act="signout">Not you? Sign out</button>
    </div>
  </section>`;
  if (!V.busy) $('#vp1, #vcode', view)?.focus();
}
async function vaultBusy(fn) {
  vaultState.busy = true;
  vaultState.err = '';
  showVault();
  try { await fn(); } catch (err) {
    console.error(err);
    vaultState.busy = false;
    vaultState.err = vaultState.err || 'Something went wrong. Check your connection and try again.';
    showVault();
  }
}
function newPassphrase() {
  const a = $('#vp1').value, b = $('#vp2').value;
  if (a.length < 8) { vaultState.err = 'Use at least 8 characters.'; showVault(); return null; }
  if (a !== b) { vaultState.err = "The two passphrases don't match."; showVault(); return null; }
  return a;
}
// Save the key locked with a new passphrase and a fresh recovery code, then show that code.
async function storeKey(raw, pass) {
  const code = newRecoveryCode();
  const box = { v: 1, pass: await lockKey(raw, pass), rec: await lockKey(raw, normCode(code)), updated: Date.now() };
  await vault.set(box);
  dk = await useKey(raw);
  await devKeys.put(user.uid, dk);
  vaultState = { mode: 'code', code };
  showVault();
}
Object.assign(ACT_EXTRA, {
  'vault-setup'() {
    const pass = newPassphrase();
    if (!pass) return;
    vaultBusy(async () => { await storeKey(rand(32), pass); lockOldPages().catch(console.error); });
  },
  'vault-unlock'() {
    const pass = $('#vp1').value;
    if (!pass) return;
    vaultBusy(async () => {
      let raw;
      try { raw = await unlockKey(vaultState.box.pass, pass); } catch { vaultState.err = "That passphrase doesn't match."; throw new Error('wrong passphrase'); }
      dk = await useKey(raw);
      await devKeys.put(user.uid, dk);
      vaultState = null;
      afterSignIn();
    });
  },
  'vault-recover-mode'() { vaultState = { ...vaultState, mode: 'recover', err: '' }; showVault(); },
  'vault-back'() { vaultState = { ...vaultState, mode: 'unlock', err: '' }; showVault(); },
  'vault-recover'() {
    const code = normCode($('#vcode').value);
    if (!code) return;
    vaultBusy(async () => {
      let raw;
      try { raw = await unlockKey(vaultState.box.rec, code); } catch { vaultState.err = "That recovery code doesn't match."; throw new Error('wrong code'); }
      vaultState = { ...vaultState, mode: 'newpass', raw, busy: false, err: '' };
      showVault();
    });
  },
  'vault-newpass'() {
    const pass = newPassphrase();
    if (!pass) return;
    const { raw } = vaultState;
    vaultBusy(() => storeKey(raw, pass));
  },
  'vault-copy'() { navigator.clipboard?.writeText(vaultState.code).then(() => toast('Recovery code copied.'), () => toast('Could not copy. Write it down instead.')); },
  'vault-done'() {
    if (!$('#vok').checked) { vaultState.err = 'Tick the box once you have saved your recovery code.'; showVault(); return; }
    vaultState = null;
    afterSignIn();
  },
});

const store = {
  async get(key) {
    let doc;
    if (DEMO) { try { doc = JSON.parse(localStorage.getItem(DEMO_PREFIX + key) || 'null'); } catch { doc = null; } } else {
      const snap = await fb.fs.getDoc(pageDoc(key));
      doc = snap.exists() ? snap.data() : null;
    }
    if (doc?.enc === 1) return openDoc(key, doc);
    if (doc) store.set(key, doc).catch(console.error); // saved before encryption: lock it now
    return doc;
  },
  async set(key, data) {
    if (!dk) throw new Error('Planner is locked');
    const doc = await sealDoc(key, data);
    if (DEMO) { localStorage.setItem(DEMO_PREFIX + key, JSON.stringify(doc)); return; }
    await fb.fs.setDoc(pageDoc(key), doc);
  },
  async remove(key) {
    if (DEMO) { localStorage.removeItem(DEMO_PREFIX + key); return; }
    await fb.fs.deleteDoc(pageDoc(key));
  },
  async all() {
    const out = {};
    for (const [key, doc] of await rawPages()) out[key] = doc?.enc === 1 ? await openDoc(key, doc) : doc;
    return out;
  },
};

// Different pages may open the same data with different defaults (e.g. Wrapped only needs a few
// fields). Whoever opens it later still gets every field they expect, filled in from their defaults.
function fillMissing(target, defaults) {
  for (const [k, val] of Object.entries(defaults)) {
    if (target[k] === undefined || target[k] === null) target[k] = structuredClone(val);
    else if (isObj(target[k]) && isObj(val)) fillMissing(target[k], val);
  }
  return target;
}
async function load(key, defaults = {}) {
  if (!cache.has(key)) cache.set(key, merge(structuredClone(defaults), await store.get(key)));
  else fillMissing(cache.get(key), defaults);
  return cache.get(key);
}
function save(key) {
  setStatus('saving');
  clearTimeout(timers.get(key));
  timers.set(key, setTimeout(async () => {
    try {
      await store.set(key, JSON.parse(JSON.stringify(cache.get(key))));
      timers.delete(key);
      if (!timers.size) setStatus('saved');
    } catch (err) {
      console.error(err);
      timers.delete(key);
      setStatus('error');
    }
  }, 650));
}
window.addEventListener('beforeunload', (e) => { if (timers.size) e.preventDefault(); });

const mKey = (y, m) => `month-${y}-${pad(m + 1)}`;
async function loadMonth(y, m) {
  return load(mKey(y, m), monthDefaults());
}
const yKey = () => `year-${S.year}`;
const loadYear = () => load(yKey(), yearDefaults());
const meKey = () => `me-${S.year}`;
const loadMe = () => load(meKey(), meDefaults());
const vKey = () => `vision-${S.year}`;
const loadVision = () => load(vKey(), { shape: 'desktop', bg: 'cork', items: [] });
// Board sizes, so the finished board fits where you want to use it. [label, icon, ratio w, h, export px w, h]
const VB_SIZES = {
  desktop: ['Desktop', 'monitor', 16, 9, 2560, 1440],
  phone: ['Phone wallpaper', 'phone', 9, 19.5, 1290, 2796],
  story: ['Instagram story', 'story', 9, 16, 1080, 1920],
  post: ['Instagram post', 'square', 4, 5, 1080, 1350],
  square: ['Square', 'square', 1, 1, 1440, 1440],
};
const vbSize = (V) => VB_SIZES[{ landscape: 'desktop', portrait: 'post' }[V.shape] || V.shape] || VB_SIZES.desktop;
const vbSizeId = (V) => ({ landscape: 'desktop', portrait: 'post' }[V.shape] || (VB_SIZES[V.shape] ? V.shape : 'desktop'));
// Where the phone's clock / Instagram's buttons sit, so you can keep faces and words clear of them.
const VB_GUIDES = {
  phone: [['top', 0, 24, 'clock & widgets'], ['bottom', 88, 12, 'app dock']],
  story: [['top', 0, 13, 'profile & close'], ['bottom', 86, 14, 'reply bar']],
};

// ---------- chrome: menu, top bar, bottom bar ----------
const view = $('#view');
let statusTimer;
function setStatus(s) {
  const el = $('#saveStatus');
  clearTimeout(statusTimer);
  el.className = `save-status ${s}`;
  el.textContent = { saving: 'Saving…', saved: 'Saved', error: 'Not saved, check internet' }[s];
  if (s === 'saved') statusTimer = setTimeout(() => { el.textContent = ''; }, 1800);
}
let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2800);
}
function buildMenu() {
  const cur = plannerToday().getMonth();
  const link = ([id, label, e]) => `<a class="side-link" href="#/${id}" data-route="${id}">${ic(e)}${label}</a>`;
  $('#sidebar').innerHTML = `
    <a class="side-brand" href="#/contents" title="Contents"><span class="brand-book" aria-hidden="true"></span><span><b>${esc(S.title || 'Planner')}</b><i>${S.year} planner & journal</i></span></a>
    <nav class="side-chapters" aria-label="Chapters">${CHAPTERS.map((ch) => `<details class="side-ch" data-ch="${ch.id}" style="--ch:${ch.color}">
      <summary><span class="ch-n">${ch.n}</span><span class="ch-name">${ch.name} ${hindi(ch.id)}<small>${ch.en}</small></span>${ic('down', 'ch-caret')}</summary>
      <div class="ch-pages">${ch.months ? `<div class="side-months">${MONTHS.map((n, i) => `<a href="#/m/${i + 1}/start" data-route="m-${i + 1}" style="--accent:${MONTH_THEMES[i].accent}" class="${i === cur ? 'now' : ''}">${MON_SHORT[i]}</a>`).join('')}</div>
        ${MTABS.map(([id, label, e]) => `<a class="side-link" href="#/m/${cur + 1}/${id}" data-route="mpart-${id}" data-mpart="${id}">${ic(e)}${label}</a>`).join('')}` : ''}
        ${(ch.pages || []).map(link).join('')}</div>
    </details>`).join('')}</nav>
    <div class="side-foot">${[...FOOT, ...(isAdmin ? [['members', 'People', 'people']] : [])].map(link).join('')}</div>`;
  $('#bottomNav').innerHTML = `
    <a href="#/day" data-route="day">${ic('sun')}Roz</a>
    <a href="#/week" data-route="week">${ic('pen')}Hafta</a>
    <a href="#/m/${cur + 1}/start" data-route="m">${ic('moon')}Mahina</a>
    <a href="#/meals" data-route="meals">${ic('bowl')}Meals</a>
    <button data-act="menu">${ic('menu')}More</button>`;
  document.title = `${S.title || 'Planner'} ${S.year}`;
}
function markNav(route, title) {
  // On a month page: which half is open, and keep the month buttons on that half.
  const mh = route.startsWith('m-') ? location.hash.split('/') : null;
  const part = mh ? (mh[3] === 'end' || MTAB_OF[mh[3]] === 'end' ? 'end' : 'start') : '';
  const mNum = mh ? mh[2] : plannerToday().getMonth() + 1;
  $$('.side-months a').forEach((a, i) => { a.href = `#/m/${i + 1}/${part || 'start'}`; });
  $$('[data-mpart]').forEach((a) => { a.href = `#/m/${mNum}/${a.dataset.mpart}`; });
  $$('[data-route]').forEach((el) => {
    const r = el.dataset.route;
    el.classList.toggle('on', r === route || (r === 'm' && route.startsWith('m-')) || (!!part && r === `mpart-${part}`));
  });
  const ch = chapterOf(route);
  $$('.side-ch').forEach((d) => { d.open = d.dataset.ch === ch?.id; });
  document.body.dataset.ch = ch?.id || '';
  document.body.style.setProperty('--ch', ch?.color || '#D6246E');
  $('#crumbs').innerHTML = ch ? `<span class="ch-tag">${ch.n}</span><span class="crumb-ch">${ch.name}</span> ${hindi(ch.id)} <small>› ${title}</small>` : title;
  document.body.classList.remove('menu-open');
  $('#scrim').hidden = true;
}
const subtabs = (tabs, cur, href) => `<nav class="subtabs" aria-label="Pages">${tabs.map(([id, label, ico]) => `<a href="${href(id)}" class="${id === cur ? 'on' : ''}">${ic(ico)}${label}</a>`).join('')}</nav>`;
const pageHead = (eyebrow, title, ch) => `<header class="page-head"><div><p class="eyebrow">${ch ? hindi(ch, 'hi-mark') : ''}${eyebrow}</p><h1 class="month-title">${title}</h1></div></header>`;

// Field builders: data-k is the page key, data-p the path inside it.
const bind = (k, p) => `data-k="${k}" data-p="${p}"`;
const v = (o, p) => esc(getPath(o, p) ?? '');
const inp = (k, o, p, a = '') => `<input ${bind(k, p)} value="${v(o, p)}" ${a}>`;
const area = (k, o, p, a = '') => `<textarea ${bind(k, p)} ${a}>${v(o, p)}</textarea>`;
const chk = (k, o, p, a = '') => `<input type="checkbox" ${bind(k, p)} ${getPath(o, p) ? 'checked' : ''} ${a}>`;
const lined = (k, o, p, rows = 3, ph = '') => area(k, o, p, `class="lined" rows="${rows}" placeholder="${esc(ph)}"`);
const checkRows = (k, o, base, list, ph = () => '') => `<ul class="checklist">${list.map((it, i) => `<li class="${it.done ? 'done' : ''}">${chk(k, o, `${base}.${i}.done`)}${inp(k, o, `${base}.${i}.t`, `placeholder="${ph(i)}"`)}</li>`).join('')}</ul>`;
// Tasks. A task can be starred into the day's Top 3, or moved to a later day (it then shows as "moved").
const todoList = (k, D, di) => {
  const todos = D.daily[di]?.todos || [];
  const ref = (i) => `data-k="${k}" data-iso="${di}" data-i="${i}"`;
  return `<ul class="checklist todos">${todos.map((t, i) => (t.moved || t.dropped
    ? `<li class="moved"><span class="moved-t">${esc(t.t)}</span><small>${t.moved ? `moved to ${short(fromIso(t.moved))}` : 'let go'}</small><button class="x" data-act="del-todo" ${ref(i)} aria-label="Remove task">×</button></li>`
    : `<li class="${t.done ? 'done' : ''} ${t.star ? 'starred' : ''}" data-task ${ref(i)}>${ctx.taskGrip(k, di, i, t)}${chk(k, D, `daily.${di}.todos.${i}.done`)}${inp(k, D, `daily.${di}.todos.${i}.t`, 'aria-label="Task"')}${t.at ? `<small class="at-tag">${fmtHour(Number(t.at))}</small>` : ''}${t.from ? `<small class="from-tag" title="Carried over from ${short(fromIso(t.from))}">${ic('loop')}${short(fromIso(t.from))}</small>` : ''}<button class="star-btn ${t.star ? 'on' : ''}" data-act="star-todo" ${ref(i)} aria-pressed="${!!t.star}" title="${t.star ? 'Remove from Top 3' : 'Add to Top 3'}">${ic('star')}</button><button class="x" data-act="del-todo" ${ref(i)} aria-label="Remove task">×</button></li>`)).join('')}</ul>
    <input class="add-line" id="add-${di}" placeholder="+ add a task" data-enter="add-todo" data-k="${k}" data-iso="${di}" aria-label="Add a task">`;
};

// A day's Top 3. Finished tasks stay visible there, but give up their spot when a new one is starred.
const inTop = (t) => t.star && !t.moved && !t.dropped && String(t.t || '').trim();
function starTask(list, task) {
  const starred = list.filter(inTop);
  if (starred.filter((x) => !x.done).length >= 3) { toast('Your Top 3 is full. Finish or unstar one first.'); return false; }
  const done = starred.filter((x) => x.done).sort((a, b) => a.star - b.star);
  for (let n = starred.length; n >= 3; n--) delete done.shift().star;
  task.star = Date.now();
  return true;
}

// Move an unfinished task to another day: the copy goes there, the original is marked "moved".
async function carryTask({ k, iso: from, i }, to) {
  const task = cache.get(k)?.daily[from]?.todos?.[i];
  if (!task || task.moved || task.done) return null;
  const td = fromIso(to);
  const tk = mKey(td.getFullYear(), td.getMonth());
  const T = await loadMonth(td.getFullYear(), td.getMonth());
  const day = (T.daily[to] ??= { todos: [], note: '' });
  day.todos ??= [];
  const copy = { t: task.t, done: false, from: task.from || from, ...(task.sid ? { sid: task.sid } : {}) };
  day.todos.push(copy);
  task.moved = to;
  delete task.star;
  save(k);
  if (tk !== k) save(tk);
  return { list: day.todos, copy, tk };
}

// ---------- router ----------
let current = {};
let renderSeq = 0;
let lastHash = '';
let navDir = '';
const STAGGER = '.page-head, .month-head, .home-hero, .home-card, .spread, .sheet, .mini-month, .goal, .next-holiday, .vb-board, .ending-banner, .nb-list, .week-chips';
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const ROUTES = {};
const HOOKS = { day: [], paint: [] };

async function render() {
  const seq = ++renderSeq;
  const [a, b, c, d] = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  if (!user || !S) return showSignin();
  if (!a) return showCover();
  document.body.classList.remove('on-cover');
  if (!view.querySelector('.sheet-wrap')) view.innerHTML = '<p class="loading">Turning pages…</p>';
  let out, route = a;
  try {
    if (a === 'm' && Number(b) >= 1 && Number(b) <= 12) {
      route = `m-${b}`;
      out = await vMonth(Number(b) - 1, c);
      out.title = out.title.replace(/^.*?<\/i>/, '');
    } else if (ROUTES[a]) {
      out = await ROUTES[a](b);
      out.title ??= PAGE[a].label;
    } else { location.hash = '#/day'; return; }
  } catch (err) {
    console.error(err);
    out = { title: '', decor: null, html: `<div class="sheet"><p class="empty">${err.code === 'permission-denied' ? 'This account does not have access to this planner.' : 'Could not load this page. Check your internet connection and try again.'}</p></div>` };
  }
  if (seq !== renderSeq) return;
  view.innerHTML = `<div class="sheet-wrap">${out.html}<div class="decor" id="decor"></div></div>`;
  current = out;
  markNav(route, out.title);
  if (location.hash !== lastHash && !calm.matches) animateIn(view.firstElementChild);
  lastHash = location.hash;
  navDir = '';
  await out.after?.();
  fillImages(view);
  HOOKS.paint.forEach((f) => f(view));
  if (out.decor !== null) await renderDecor(out.decor || `${S.year}-${location.hash.slice(2).replace(/\//g, '-')}`);
}
// Page transitions: a new page rises in (or slides sideways when you use the arrows),
// one block after another. Re-drawing the same page (e.g. after adding a task) doesn't animate.
function animateIn(wrap) {
  wrap.classList.add(navDir ? `from-${navDir}` : 'from-below');
  $$(STAGGER, wrap).filter((el) => !el.parentElement.closest('.ani')).forEach((el, i) => {
    el.style.setProperty('--i', Math.min(i, 9));
    el.classList.add('ani');
    el.addEventListener('animationend', () => el.classList.toggle('ani', false), { once: true });
  });
  $('#crumbs').animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 280, easing: 'ease-out' });
}
document.addEventListener('click', (e) => {
  const arrow = e.target.closest('.mh-arrow');
  if (arrow) navDir = /^Prev/.test(arrow.getAttribute('aria-label')) ? 'left' : 'right';
}, true);
async function rerender(focusSel) {
  const y = scrollY;
  await render();
  scrollTo(0, y);
  if (focusSel) $(focusSel)?.focus();
}
window.addEventListener('hashchange', () => { render(); scrollTo(0, 0); });

// ---------- sign-in (the first page) ----------
function miniCover(title, year, full = false) {
  return `<div class="mini-cover${full ? ' full' : ''}" aria-hidden="true">
    <div class="cover-label">
      <svg viewBox="0 0 240 300" preserveAspectRatio="none"><path d="${wavyPath(240, 300, { amp: 6, wave: 26, r: 34, inset: 4 })}" fill="${C.green}" stroke="${C.cream}" stroke-width="6"/></svg>
      <div class="cover-text"><h1>${esc(title)}</h1><b>${year}</b></div>
    </div><span class="elastic"></span></div>`;
}
function showSignin() {
  document.body.classList.add('on-cover');
  $('#drawer').hidden = true;
  let body;
  if (!CONFIGURED && !DEMO) {
    body = `<p class="signin-text">This planner isn't connected to Firebase yet. Paste your project's settings into <code>firebase-config.js</code>.</p>${LOCAL ? '<a class="btn primary big" href="?demo#/">Try the demo</a>' : ''}`;
  } else if ((user && !S) || (!DEMO && !authReady && !authError)) {
    // On a fresh start, wait for the saved sign-in before offering the button, so nobody signs in twice.
    body = '<p class="signin-text">Opening your planner…</p>';
  } else {
    body = `<p class="signin-text">Sign in with your Google account to open your planner.</p>
      <button class="btn google big" data-act="signin">
        <svg viewBox="0 0 48 48" width="22" height="22" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
        ${DEMO ? 'Open the demo' : 'Sign in with Google'}</button>`;
  }
  view.innerHTML = `<section class="signin">
    <div class="signin-book">${miniCover(DEFAULT_SETTINGS.title, DEFAULT_SETTINGS.year)}<span class="ribbons" aria-hidden="true"><i></i><i></i></span></div>
    <div class="signin-card">
      <span class="lock">${ic('lock')}</span>
      <p class="eyebrow">a private planner</p>
      <h1>Welcome back</h1>
      ${authError ? `<p class="signin-error" role="alert">${esc(authError)}</p>` : ''}
      ${body}
      <p class="signin-small">Invite-only. Sign in with the Google account you were invited with. Everyone sees only their own planner.</p>
    </div>
  </section>`;
}

// ---------- cover (after sign-in) ----------
function showCover() {
  document.body.classList.add('on-cover');
  view.innerHTML = `<section class="cover-scene">
    <div class="book3d" id="book">
      <div class="page-first">
        <svg class="badge-svg" viewBox="0 0 200 200" aria-hidden="true">
          <path d="${scallopCircle(100, 100, 84, 22, 5)}" fill="#1d1a1a"/>
          <circle cx="100" cy="100" r="66" fill="none" stroke="${C.cream}" stroke-width="1.5" stroke-dasharray="1 6" stroke-linecap="round"/>
          <text x="100" y="86" text-anchor="middle" fill="${C.cream}" font-family="Inter" font-weight="700" font-size="15" letter-spacing="3">MY ${S.year}</text>
          <text x="100" y="118" text-anchor="middle" fill="${C.pinkSoft}" font-family="Fraunces" font-style="italic" font-size="28">planner</text>
        </svg>
        <p class="belongs">This planner belongs to</p>
        ${inp('settings', S, 'owner', 'class="hand-line" placeholder="Your name" aria-label="Your name"')}
        ${inp('settings', S, 'contact', 'class="hand-line small" placeholder="If found, please contact…" aria-label="Contact if found"')}
        <a class="btn primary" href="#/day">Open my planner ${ic('arrow')}</a>
      </div>
      <div class="cover" data-act="open-book" role="button" tabindex="0" aria-label="Open the planner">
        <div class="cover-front">${miniCover(S.title || DEFAULT_SETTINGS.title, S.year, true)}</div>
        <div class="cover-back" aria-hidden="true"></div>
      </div>
      <span class="ribbons" aria-hidden="true"><i></i><i></i></span>
    </div>
    <div class="cover-cta"><p class="cover-msg" id="coverMsg">Tap the cover to open it</p></div>
  </section>`;
}

// ---------- Daily: one day per page (today by default) ----------
const inYearRange = (d) => d.getFullYear() === S.year;
const parseDay = (s) => (s && /^\d{4}-\d\d-\d\d$/.test(s) && inYearRange(fromIso(s)) ? fromIso(s) : null);
const DTABS = [['day', 'Start of the day', 'sun'], ['eve', 'End of the day', 'moon']];
const dayPage = async (dayIso, part) => {
  const y = S.year;
  const t = new Date();
  const d = parseDay(dayIso) || plannerToday();
  const isToday = sameDay(d, t);
  const base = part === 'end' ? 'eve' : 'day';
  const m = d.getMonth();
  const k = mKey(y, m);
  const M = await loadMonth(y, m);
  const Y = await loadYear();
  const di = iso(d);
  // Tasks for this day. Old free-text Top 3 entries become starred tasks (one time).
  const D0 = (M.daily[di] ??= { todos: [], note: '' });
  D0.todos ??= [];
  // (saved as a list or as {0: …, 1: …, 2: …} depending on how it was typed)
  const oldTop = (Array.isArray(D0.top) ? D0.top : Object.keys(D0.top || {}).sort().map((key) => D0.top[key])).filter((s) => s && String(s).trim());
  if (D0.top) {
    D0.todos = [...oldTop.map((s, n) => ({ t: String(s).trim(), done: false, star: n + 1 })), ...D0.todos];
    delete D0.top;
    save(k);
  }
  const top = D0.todos.map((task, i) => ({ task, i })).filter((x) => inTop(x.task)).sort((a, b) => a.task.star - b.task.star).slice(0, 3);
  // Unfinished tasks from earlier days of the year (shown on today and later days).
  const pending = [];
  if (startOfDay(d) >= startOfDay(plannerToday())) {
    for (let mm = 0; mm <= m; mm++) {
      const MD = mm === m ? M : await loadMonth(y, mm);
      for (const [dIso, day] of Object.entries(MD.daily || {})) {
        if (dIso >= di) continue;
        (day.todos || []).forEach((task, i) => { if (!task.done && !task.moved && !task.dropped && String(task.t || '').trim()) pending.push({ k: mKey(y, mm), iso: dIso, i, task }); });
      }
    }
    pending.sort((a, b) => a.iso.localeCompare(b.iso));
  }
  const pref = (p) => `data-k="${p.k}" data-iso="${p.iso}" data-i="${p.i}" data-to="${di}"`;
  const Me = await loadMe();
  const affs = (Me.affirm || []).filter((a) => a && a.trim());
  const aff = affs.length ? affs[(d.getDate() + m * 31) % affs.length] : '';
  const hour = t.getHours();
  const hello = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const daysTo = Math.ceil((new Date(y, 0, 1) - startOfDay(t)) / 864e5);
  const prev = addDays(d, -1), next = addDays(d, 1);
  // This day's expenses live in the month's money log, so they count towards the month's totals.
  const dayItems = M.budget.items.map((it, i) => ({ ...it, i })).filter((it) => Number(it.d) === d.getDate());
  const tags = [holidayOf(y, m, d.getDate()), ...Y.keyDates.filter((kd) => kd.date === `${pad(m + 1)}-${pad(d.getDate())}`).map((kd) => kd.label)].filter(Boolean);
  // What's coming up in the next 6 weeks: holidays + your own key dates.
  const soon = [];
  for (let i = 1; i < 45; i++) {
    const x = addDays(d, i);
    if (x.getFullYear() !== y) break;
    const md = `${pad(x.getMonth() + 1)}-${pad(x.getDate())}`;
    const hol = holidayOf(y, x.getMonth(), x.getDate());
    if (hol) soon.push([x, hol, 'Holiday']);
    Y.keyDates.filter((kd) => kd.date === md).forEach((kd) => soon.push([x, kd.label, 'Yours']));
  }
  const eyebrow = isToday ? 'today' : t.getFullYear() < y && !dayIso ? `${daysTo} days until ${y} begins` : String(y);
  const dn = d.getDate();
  const T = M.track;
  const G = { ...DEFAULT_SETTINGS.goals, ...(S.goals || {}) };
  const water = Number(T.water[dn] || 0);
  const nowH = isToday ? t.getHours() : -1;
  const rail = await ctx.seasonRail();
  const extra = part === 'end' ? (await Promise.all(HOOKS.day.map((f) => f(d)))).join('') : '';
  const moveCard = part === 'end' ? await ctx.moveCard(d) : '';
  const pushCard = part === 'end' ? '' : await ctx.pushCard(d);
  const num = (metric, label, ph) => `<input type="number" min="0" inputmode="numeric" ${bind(k, `track.${metric}.${dn}`)} value="${v(T, `${metric}.${dn}`)}" placeholder="${ph}" aria-label="${label}" data-bar="#bar-${metric}" data-max="${G[metric]}">`;
  const bar = (metric) => `<div class="bar thin"><i id="bar-${metric}" style="width:${Math.min(100, (Number(T[metric][dn] || 0) / G[metric]) * 100)}%"></i></div>`;
  const hiddenM = S.hideMetrics || [];
  const show = (id) => !hiddenM.includes(id);
  const mine = (S.myGoals || []).filter((g) => String(g.name || '').trim()).map((g) => (g.kind === 'tick'
    ? `<div class="trk trk-tick"><h4>${ic('check')}${esc(g.name)}</h4><button class="tick-btn ${T[g.id]?.[dn] ? 'on' : ''}" data-act="goal-tick" data-m="${m}" data-d="${dn}" data-id="${g.id}" aria-pressed="${!!T[g.id]?.[dn]}">${ic('check')}<span>${T[g.id]?.[dn] ? 'Done' : 'Not yet'}</span></button></div>`
    : `<div class="trk"><h4>${ic('target')}${esc(g.name)}</h4><input type="number" min="0" step="any" inputmode="decimal" ${bind(k, `track.${g.id}.${dn}`)} value="${v(T, `${g.id}.${dn}`)}" placeholder="${esc(g.unit || '0')}" aria-label="${esc(g.name)}" data-bar="#bar-${g.id}" data-max="${Number(g.goal) || 1}"><div class="bar thin"><i id="bar-${g.id}" style="width:${Math.min(100, (Number(T[g.id]?.[dn] || 0) / (Number(g.goal) || 1)) * 100)}%"></i></div><small>goal ${esc(g.goal || '–')} ${esc(g.unit || '')}</small></div>`)).join('');
  const slider = (metric, label) => `<input type="range" min="0" max="12" step="0.5" ${bind(k, `track.${metric}.${dn}`)} value="${T[metric][dn] ?? 0}" data-num="true" data-out="#out-${metric}" aria-label="${label}">`;
  const toGo = () => { const left = D0.todos.filter((x) => !x.done && !x.moved && !x.dropped && String(x.t || '').trim()).length; return left ? `${['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][left] || left} to go` : D0.todos.some((x) => x.done) ? 'all done' : 'a clean page'; };
  // Start of the day: plan it. End of the day: how it went.
  const boardStart = () => `
        ${pushCard}
        ${pending.length ? `<div class="sheet home-card card-pending">
          <div class="carry-h"><h3>${ic('clock')}Pending tasks <em>${pending.length}</em></h3>
            <button class="btn primary small" data-act="carry-all" data-to="${di}">Move all ${isToday ? 'to today' : 'here'}</button></div>
          <p class="hint">Not finished on earlier days. Star one to put it in your Top 3.</p>
          <ul class="carry">${pending.map((p) => `<li><span class="carry-t">${esc(p.task.t)}<small>${DAY_SHORT[fromIso(p.iso).getDay()]} ${short(fromIso(p.iso))}</small></span>
            <button class="star-btn" data-act="carry-star" ${pref(p)} title="Move here and add to Top 3" aria-label="Add to Top 3">${ic('star')}</button>
            <button class="btn ghost small" data-act="carry" ${pref(p)}>${isToday ? 'Today' : 'Move here'}</button>
            <button class="carry-ok" data-act="carry-done" ${pref(p)} title="It's done" aria-label="Mark done">${ic('check')}</button>
            <button class="x" data-act="carry-drop" ${pref(p)} title="Let it go" aria-label="Let it go">×</button></li>`).join('')}</ul>
        </div>` : ''}
        <div class="sheet home-card day-sheet">
          <div class="ds-left">
            <div class="ds-head"><h2>${isToday ? 'Today' : DAY_NAMES[d.getDay()]}, <em id="toGo">${toGo()}</em></h2>
              <button class="btn ghost small" data-act="pick-one">${ic('shuffle')}Pick one for me</button></div>
            <h3>Top 3</h3>
            <ol class="top3 strips">${[0, 1, 2].map((n) => {
    const x = top[n];
    return x
      ? `<li class="${x.task.done ? 'done' : ''}" data-task data-k="${k}" data-iso="${di}" data-i="${x.i}">${ctx.taskGrip(k, di, x.i, x.task)}${chk(k, M, `daily.${di}.todos.${x.i}.done`, `aria-label="Done: ${esc(x.task.t)}"`)}${inp(k, M, `daily.${di}.todos.${x.i}.t`, 'class="top3-t" aria-label="Top 3 task"')}${x.task.at ? `<small class="at-tag">${fmtHour(Number(x.task.at))}</small>` : ''}<button class="star-btn on" data-act="star-todo" data-k="${k}" data-iso="${di}" data-i="${x.i}" title="Remove from Top 3" aria-label="Remove from Top 3">${ic('star')}</button></li>`
      : `<li class="slot-empty"><em>${['The one that matters most', 'Next up', 'If there is time'][n]}</em></li>`;
  }).join('')}</ol>
            ${top.length < 3 ? `<p class="hint top3-hint">${ic('star')}Star ${top.length ? 'more tasks' : 'up to 3 tasks'} below to fill your Top 3.</p>` : ''}
            <h3 class="mt">Tasks</h3>
            ${todoList(k, M, di)}
            <a class="card-link" href="#/dump">${ic('bulb')}Head too full? Brain dump it</a>
            <h3 class="mt">Habits</h3>
            ${ctx.habitGrid(M, d)}
          </div>
          <div class="ds-right schedule">${HOURS.map((h) => `<div class="slot ${h === nowH ? 'now' : ''}" data-hour="${pad(h)}"><span>${fmtHour(h)}</span><div class="slot-in">${ctx.slotTasks(k, di, D0.todos, pad(h))}${inp(k, M, `daily.${di}.plan.${pad(h)}`, `placeholder=" " aria-label="${fmtHour(h)}"`)}</div></div>`).join('')}</div>
        </div>
        <div class="sheet home-card">
          <h3>${ic('calendar')}Coming up</h3>
          <ul class="soon">${soon.slice(0, 5).map(([x, label, e]) => `<li><span class="badge">${x.getDate()}</span><span class="soon-m">${MON_SHORT[x.getMonth()]}</span><b>${esc(label)}</b><span class="soon-tag ${e === 'Holiday' ? 'hol' : ''}">${e}</span></li>`).join('') || '<li class="empty">Nothing in the next few weeks.</li>'}</ul>
        </div>
`;
  const boardEnd = () => `
        <div class="sheet home-card">
          <h3>${ic('smile')}How are you feeling?</h3>
          <div class="brushes">${MOODS.map((md) => `<button class="brush ${M.mood[dn] === md.id ? 'on' : ''}" style="--c:${md.c}" data-act="day-mood" data-m="${m}" data-d="${dn}" data-id="${md.id}"><span>${md.e}</span>${md.label}</button>`).join('')}</div>
          <h3 class="mt">${ic('heart')}Grateful for</h3>
          ${inp(k, M, `daily.${di}.grateful`, 'class="hand-big" placeholder="one small, good thing…" aria-label="Grateful for"')}
        </div>
        <div class="sheet home-card card-notes">
          <h3>${ic('note')}How did today go?</h3>
          ${area(k, M, `daily.${di}.note`, 'class="lined" rows="5" placeholder="What happened, what you felt, little moments…"')}
        </div>
        ${moveCard}
        <div class="sheet home-card card-body">
          <h3>${ic('target')}Daily goals<a class="card-edit" href="#/settings" title="Change your daily goals">${ic('pen')}</a></h3>
          <div class="trackers">
            ${show('water') ? `<div class="trk trk-water"><h4>${ic('drop')}Water</h4>
              <div class="glasses">${Array.from({ length: G.water }, (_, i) => `<button class="glass ${i < water ? 'full' : ''}" data-act="water" data-m="${m}" data-d="${dn}" data-n="${i + 1}" aria-label="${i + 1} glasses"></button>`).join('')}</div>
              <small><b id="waterN">${water}</b> of ${G.water} glasses</small></div>` : ''}
            ${show('sleep') ? `<div class="trk"><h4>${ic('bed')}Sleep</h4>${slider('sleep', 'Hours of sleep')}<small><b id="out-sleep">${T.sleep[dn] ?? '–'}</b> h · goal ${G.sleep} h</small></div>` : ''}
            ${show('steps') ? `<div class="trk"><h4>${ic('steps')}Steps</h4>${num('steps', 'Steps', '0')}${bar('steps')}<small>goal ${Number(G.steps).toLocaleString()}</small></div>` : ''}
            ${show('workout') ? `<div class="trk"><h4>${ic('dumbbell')}Workout</h4><div class="two-inp">${num('workout', 'Workout minutes', 'min')}${inp(k, M, `track.wtype.${dn}`, 'placeholder="yoga, run, dance…" aria-label="Workout type"')}</div>${bar('workout')}<small>goal ${G.workout} min</small></div>` : ''}
            ${show('screen') ? `<div class="trk"><h4>${ic('phone')}Screen time</h4>${slider('screen', 'Hours of screen time')}<small><b id="out-screen">${T.screen[dn] ?? '–'}</b> h · try to stay under ${G.screen} h</small></div>` : ''}
            ${show('pages') ? `<div class="trk"><h4>${ic('book')}Reading</h4>${num('pages', 'Pages read', 'pages')}${bar('pages')}<small>goal ${G.pages} pages</small></div>` : ''}
            ${mine}
          </div>
        </div>
        ${extra}
        <div class="sheet home-card">
          <h3 class="spend-h">Spending <span class="day-total">${money(dayItems.reduce((s, it) => s + Number(it.amt || 0), 0))}</span></h3>
          <ul class="expenses compact">${dayItems.map((it) => { const c = CATS.find((x) => x.id === it.cat) || CATS.at(-1); return `<li><span class="ex-item"><i class="cat-dot" style="background:${c.c}"></i>${esc(it.item)}<small>${esc(catLabel(it))}</small></span><b>${money(it.amt)}</b><button class="x" data-act="del-expense" data-m="${m}" data-i="${it.i}" aria-label="Remove expense">×</button></li>`; }).join('') || '<li class="empty">Nothing spent yet.</li>'}</ul>
          <div class="day-spend" data-m="${m}" data-d="${d.getDate()}">
            <input class="dsx-item" placeholder="Spent on…" data-enter="add-expense" aria-label="Spent on">
            <select class="dsx-cat" aria-label="Category" data-change="cat-other">${CATS.map((c) => `<option value="${c.id}">${c.label}</option>`).join('')}</select>
            <input class="dsx-amt" type="number" min="0" step="0.01" inputmode="decimal" placeholder="Amount" data-enter="add-expense" aria-label="Amount">
            <button class="btn primary" data-act="add-expense">Add</button>
            ${otherInput('class="dsx-other"')}${otherList(M)}
          </div>
          <a class="card-link" href="#/m/${m + 1}/money">${ic('wallet')}See money for ${MONTHS[m]}</a>
        </div>
`;
  return {
    title: `${isToday ? '' : `${DAY_SHORT[d.getDay()]} ${short(d)} · `}${DTABS.find((x) => x[0] === base)[1]}`,
    decor: `day-${di}`,
    update(src) { const el = $('#toGo'); if (el) el.textContent = toGo(); ctx.syncChips(); ctx.moveRefresh(src); },
    html: `<section class="home" style="--accent:${MONTH_THEMES[m].accent}">
      <div class="home-hero pop-hero">
        <div class="pop-text">
          <div class="mh-row">
            <a class="mh-arrow ${inYearRange(prev) ? '' : 'off'}" href="#/${base}/${iso(prev)}" aria-label="Previous day">‹</a>
            <p class="eyebrow">${hindi('daily', 'hi-mark')}${isToday || !dayIso ? (part === 'end' ? `How was today${S.owner ? `, ${esc(S.owner.split(' ')[0])}` : ''}?` : `${hello}${S.owner ? `, ${esc(S.owner.split(' ')[0])}` : ''}!`) : eyebrow}</p>
            <a class="mh-arrow ${inYearRange(next) ? '' : 'off'}" href="#/${base}/${iso(next)}" aria-label="Next day">›</a>
          </div>
          <h1 class="pop-day" style="--n:3" lang="hi" aria-label="${DAY_NAMES[d.getDay()]}"><span aria-hidden="true">${DAY_NAMES[d.getDay()].slice(0, -3)}</span><em aria-hidden="true">वार</em></h1>
          <p class="pop-date">${d.getDate()} ${MONTHS[m]} <small>${DAY_ROMAN[d.getDay()]}</small></p>
          ${!isToday && !dayIso && t.getFullYear() < y ? `<p class="home-word">${daysTo} days until ${y} begins</p>` : ''}
          ${tags.length ? `<p class="day-tags">${tags.map((x) => `<span>${esc(x)}</span>`).join('')}</p>` : ''}
          ${aff && part !== 'end' ? `<p class="home-aff">${ic('bulb')}<span>${esc(aff)}</span></p>` : ''}
          ${rail}
          ${dayIso && !sameDay(d, plannerToday()) ? `<a class="card-link" href="#/${base}">${ic('back')} Back to today</a>` : ''}
        </div>
        <div class="pop-art"><canvas class="halftone" ${S.heroPic ? `data-pic="${esc(S.heroPic)}"` : `data-src="${ctx.flowerFor(d.getDate() + m * 3)}"`} role="img" aria-label="Cutout of the day"></canvas>
          <div class="pop-pick"><label title="Use my own picture">${ic('camera')}<span>My picture</span><input type="file" accept="image/*" data-change="hero-photo" hidden></label>${S.heroPic ? '<button data-act="hero-flower">Flowers</button>' : ''}</div></div>
        <div class="hero-switch">${subtabs(DTABS, base, (id) => `#/${id}${dayIso ? `/${di}` : ''}`)}</div>
      </div>
      <div class="day-board">
        ${part === 'end' ? boardEnd() : boardStart()}
      </div>
      <p class="jump-links"><a href="#/week/${iso(weekStartOf(d))}">${ic('pen')}See this week</a><a href="#/m/${m + 1}/start">${ic('moon')}See ${MONTHS[m]}</a></p>
    </section>`,
  };
};

ROUTES.day = (x) => dayPage(x, 'start');
ROUTES.eve = (x) => dayPage(x, 'end');

// ---------- Weekly: the whole week on one spread ----------
const WTABS = [['week', 'Start of the week', 'sun'], ['weekrev', 'End of the week', 'moon']];
ROUTES.week = async (wIso) => {
  const y = S.year;
  const today = new Date();
  const ws = weekStartOf(parseDay(wIso) || plannerToday());
  const days = Array.from({ length: 7 }, (_, i) => addDays(ws, i));
  const prevW = addDays(ws, -7), nextW = addDays(ws, 7);
  const docs = {};
  for (const d of days) {
    const k = mKey(d.getFullYear(), d.getMonth());
    if (!docs[k]) docs[k] = d.getFullYear() === y ? await loadMonth(y, d.getMonth()) : await load(k, monthDefaults());
  }
  const wk = mKey(ws.getFullYear(), ws.getMonth());
  const W = docs[wk];
  const wp = `weeks.${iso(ws)}`;
  const m = (inYearRange(ws) ? ws : days[6]).getMonth();
  const dayCard = (d) => {
    const k = mKey(d.getFullYear(), d.getMonth());
    const D = docs[k];
    const di = iso(d);
    const hol = holidayOf(d.getFullYear(), d.getMonth(), d.getDate());
    return `<article class="day-card ${!inYearRange(d) ? 'outside' : ''} ${sameDay(d, today) ? 'today' : ''}">
      <header><span class="badge big">${d.getDate()}</span><div><b><a href="#/day/${di}">${DAY_NAMES[d.getDay()]}</a></b><small>${DAY_ROMAN[d.getDay()]} · ${MON_SHORT[d.getMonth()]}${hol ? ` · <em>${hol}</em>` : ''}</small></div></header>
      ${todoList(k, D, di)}
      ${area(k, D, `daily.${di}.note`, 'class="lined" rows="2" placeholder="Notes"')}
    </article>`;
  };
  const okPrev = prevW.getFullYear() === y || addDays(prevW, 6).getFullYear() === y;
  const okNext = nextW.getFullYear() === y;
  return {
    title: `${short(ws)} – ${short(addDays(ws, 6))}`,
    decor: `week-${iso(ws)}`,
    html: `<section class="month" style="--accent:${MONTH_THEMES[m].accent}">
      <header class="month-head"><div class="mh-row">
        <a class="mh-arrow ${okPrev ? '' : 'off'}" href="#/week/${iso(prevW)}" aria-label="Previous week">‹</a>
        <div class="mh-title"><p class="eyebrow">${hindi('weekly', 'hi-mark')}week of</p><h1 class="month-title">${short(ws)} – ${short(addDays(ws, 6))}</h1></div>
        <a class="mh-arrow ${okNext ? '' : 'off'}" href="#/week/${iso(nextW)}" aria-label="Next week">›</a>
      </div>${subtabs(WTABS, 'week', (id) => `#/${id}/${iso(ws)}`)}${sameDay(weekStartOf(plannerToday()), ws) ? '' : `<a class="btn ghost" href="#/week">${ic('back')} This week</a>`}</header>
      <div class="spread week">
        <div class="page days">${days.slice(0, 4).map(dayCard).join('')}</div>
        <div class="page days">${days.slice(4).map(dayCard).join('')}
          <article class="day-card focus-card">
            <header><span class="badge big pink">${ic('sparkle')}</span><div><b>This week</b><small>${short(ws)} – ${short(addDays(ws, 6))}</small></div></header>
            <label class="mini-label">Top 3 this week</label>${area(wk, W, `${wp}.focus`, 'class="lined" rows="3" placeholder="1.  2.  3."')}
            <label class="mini-label">Don't forget</label>${area(wk, W, `${wp}.remember`, 'class="lined" rows="3" placeholder="Calls, errands, reminders"')}
          </article>
        </div>
      </div>
    </section>`,
  };
};

// End of the week: how it went, in numbers and in words.
ROUTES.weekrev = async (wIso) => {
  const y = S.year;
  const ws = weekStartOf(parseDay(wIso) || plannerToday());
  const days = Array.from({ length: 7 }, (_, i) => addDays(ws, i));
  const prevW = addDays(ws, -7), nextW = addDays(ws, 7);
  const docs = {};
  for (const d of days) {
    const k = mKey(d.getFullYear(), d.getMonth());
    if (!docs[k]) docs[k] = d.getFullYear() === y ? await loadMonth(y, d.getMonth()) : await load(k, monthDefaults());
  }
  const wk = mKey(ws.getFullYear(), ws.getMonth());
  const W = docs[wk];
  const wp = `weeks.${iso(ws)}`;
  const m = (inYearRange(ws) ? ws : days[6]).getMonth();
  const per = days.map((d) => { const M = docs[mKey(d.getFullYear(), d.getMonth())]; const dn = d.getDate(); return { d, M, dn, day: M.daily[iso(d)] || {}, mood: moodOf(M.mood[dn]) }; });
  const todos = per.flatMap((x) => (x.day.todos || []).filter((t) => !t.moved && !t.dropped && String(t.t || '').trim()));
  const spent = per.reduce((sm, x) => sm + x.M.budget.items.filter((it) => Number(it.d) === x.dn).reduce((a, it) => a + Number(it.amt || 0), 0), 0);
  const vals = (id) => per.map((x) => Number(x.M.track?.[id]?.[x.dn] || 0)).filter((n) => n > 0);
  const total = (a) => a.reduce((a2, b) => a2 + b, 0);
  const sleep = vals('sleep');
  const moods = MOODS.map((md) => ({ ...md, n: per.filter((x) => x.mood?.id === md.id).length })).sort((a, b) => b.n - a.n);
  const focus = getPath(W, `${wp}.focus`) || '';
  const goalRev = await ctx.goalReview(days[0], days[6]);
  const okPrev = prevW.getFullYear() === y || addDays(prevW, 6).getFullYear() === y;
  const okNext = nextW.getFullYear() === y;
  const stat = (icon, big, small) => `<div class="stat"><span>${ic(icon)}</span><p><b>${big}</b>${small}</p></div>`;
  return {
    title: `${short(ws)} – ${short(addDays(ws, 6))}`,
    decor: `weekrev-${iso(ws)}`,
    html: `<section class="month" style="--accent:${MONTH_THEMES[m].accent}">
      <header class="month-head"><div class="mh-row">
        <a class="mh-arrow ${okPrev ? '' : 'off'}" href="#/weekrev/${iso(prevW)}" aria-label="Previous week">‹</a>
        <div class="mh-title"><p class="eyebrow">${hindi('weekly', 'hi-mark')}looking back on</p><h1 class="month-title">${short(ws)} – ${short(addDays(ws, 6))}</h1></div>
        <a class="mh-arrow ${okNext ? '' : 'off'}" href="#/weekrev/${iso(nextW)}" aria-label="Next week">›</a>
      </div>${subtabs(WTABS, 'weekrev', (id) => `#/${id}/${iso(ws)}`)}</header>
      <div class="spread">
        <div class="page">
          <div class="card stats">
            <h3 class="tape green">The week in numbers</h3>
            ${stat('check', `${todos.filter((t) => t.done).length} of ${todos.length}`, 'tasks done')}
            ${stat('smile', moods[0].n ? moods[0].label : 'No moods yet', 'most common mood')}
            ${stat('wallet', money(spent), 'spent')}
            ${stat('bed', sleep.length ? `${+(total(sleep) / sleep.length).toFixed(1)} h` : '–', 'average sleep')}
            ${stat('drop', total(vals('water')), 'glasses of water')}
            ${stat('dumbbell', `${total(vals('workout'))} min`, 'of movement')}
          </div>
          <div class="wk-moods">${per.map((x) => `<a href="#/eve/${iso(x.d)}" style="--c:${x.mood?.c || '#F3E6EA'}" title="${DAY_NAMES[x.d.getDay()]}${x.mood ? `: ${x.mood.label}` : ''}"><i></i><span>${DAY_SHORT[x.d.getDay()]}</span></a>`).join('')}</div>
          ${goalRev}
          ${focus.trim() ? `<div class="soft-box"><h4>At the start of the week I wanted to</h4><p class="wk-focus">${esc(focus)}</p></div>` : ''}
        </div>
        <div class="page">
          <h4 class="label-accent">Best bits of the week</h4>${lined(wk, W, `${wp}.wins`, 3)}
          <h4 class="label-accent">What was hard</h4>${lined(wk, W, `${wp}.hard`, 3)}
          <h4 class="label-accent">What I learned</h4>${lined(wk, W, `${wp}.learned`, 3)}
          <h4 class="label-accent">Next week I want to…</h4>${lined(wk, W, `${wp}.next`, 3)}
        </div>
      </div>
    </section>`,
  };
};

// ---------- month ----------
async function vMonth(m, want) {
  const y = S.year;
  const key = mKey(y, m);
  const M = await loadMonth(y, m);
  const tab = want === 'end' || MTAB_OF[want] === 'end' ? 'end' : 'start';
  const jump = MTAB_OF[want] && want !== 'overview' ? want : '';
  const body = await (tab === 'end' ? monthEnd : monthStart)(m, M, key);
  const label = MTABS.find((t) => t[0] === tab)[1];
  const head = `<header class="month-head pop-month">
      <div class="mh-row">
        <a class="mh-arrow ${m === 0 ? 'off' : ''}" href="#/m/${Math.max(1, m)}/${tab}" aria-label="Previous month">‹</a>
        <div class="mh-title"><p class="eyebrow">${hindi('monthly', 'hi-mark')}${MON_ROMAN[m]} ${y}</p><h1 class="month-title" style="--n:${MONTHS[m].length}">${MONTHS[m]}</h1><em class="pop-script" aria-hidden="true">${MONTH_THEMES[m].word.toLowerCase()}</em></div>
        <canvas class="halftone" data-src="${ctx.flowerFor(m)}" aria-hidden="true"></canvas>
        <a class="mh-arrow ${m === 11 ? 'off' : ''}" href="#/m/${Math.min(12, m + 2)}/${tab}" aria-label="Next month">›</a>
      </div>
      ${subtabs(MTABS, tab, (id) => `#/m/${m + 1}/${id}`)}
    </header>`;
  return {
    title: `<i class="crumb-dot" style="background:${MONTH_THEMES[m].accent}"></i>${MONTHS[m]} <small>› ${label}</small>`,
    html: `<section class="month" style="--accent:${MONTH_THEMES[m].accent}">${head}${body.html}</section>`,
    update: body.update,
    async after() {
      await body.after?.();
      if (jump) $(`#sec-${jump}`)?.scrollIntoView({ block: 'start' });
    },
    decor: `m-${y}-${pad(m + 1)}-${tab}`,
  };
}

// Start of the month: the calendar and the plan. End of the month: mood & body, money, review.
const secHead = (id, icon, label) => `<h2 class="m-sec-h" id="sec-${id}">${ic(icon)}${label}</h2>`;
async function monthStart(m, M, key) {
  const cal = await tOverview(m, M);
  const plan = await tPlan(m, M, key);
  return { html: `${cal.html}${secHead('plan', 'target', 'Plan the month')}${plan.html}` };
}
async function monthEnd(m, M, key) {
  const parts = [
    ['trackers', 'smile', 'Mood & body', await tTrackers(m, M, key)],
    ['money', 'wallet', 'Money', await tMoney(m, M, key)],
    ['review', 'sparkle', 'Look back', await tReview(m, M, key)],
  ];
  return {
    html: parts.map(([id, icon, label, p]) => `${secHead(id, icon, label)}${p.html}`).join(''),
    after() { parts.forEach(([, , , p]) => p.after?.call(p)); },
    update(el) { parts.forEach(([, , , p]) => p.update?.call(p, el)); },
  };
}

async function tOverview(m, M) {
  const y = S.year;
  const Y = await loadYear();
  const lead = (new Date(y, m, 1).getDay() - S.weekStart + 7) % 7;
  const today = new Date();
  let cells = '<div class="cal-cell blank"></div>'.repeat(lead);
  for (let d = 1; d <= daysIn(y, m); d++) {
    const date = new Date(y, m, d);
    const day = M.daily[iso(date)] || {};
    const tags = [holidayOf(y, m, d), ...Y.keyDates.filter((k) => k.date === `${pad(m + 1)}-${pad(d)}`).map((k) => k.label)].filter(Boolean);
    const md = moodOf(M.mood[d]);
    const todos = day.todos || [];
    cells += `<a class="cal-cell ${sameDay(date, today) ? 'today' : ''} ${[0, 6].includes(date.getDay()) ? 'wknd' : ''}" href="#/day/${iso(date)}" aria-label="${d} ${MONTHS[m]}">
      <span class="cal-top"><span class="badge">${d}</span>${md ? `<span class="cal-mood" title="${md.label}">${md.e}</span>` : ''}</span>
      ${tags.map((t) => `<span class="cal-tag">${esc(t)}</span>`).join('')}
      ${day.note ? `<span class="cal-note">${esc(day.note)}</span>` : ''}
      ${todos.length ? `<span class="cal-todos">${todos.filter((t) => t.done).length}/${todos.length} done</span>` : ''}
    </a>`;
  }
  return {
    html: `<div class="spread cover-spread">
      <div class="page"><figure class="art-card portrait">${monthArt(m)}</figure></div>
      <div class="page">
        <div class="cal">${weekdayOrder().map((i) => `<div class="cal-dow">${DAY_SHORT[i]}</div>`).join('')}${cells}</div>
        <p class="hint">Tap a date to open that day. Birthdays and key dates come from the Year calendar.</p>
      </div>
    </div>`,
  };
}

async function tPlan(m, M, key) {
  return {
    html: `<div class="spread">
      <div class="page">
        <div class="glance-band"><h2>Month at a glance</h2></div>
        <h4 class="label-accent">Main focus</h4>${inp(key, M, 'plan.main', 'class="big-line" placeholder="The one thing that matters most"')}
        <h4 class="label-accent">Top 3 goals</h4>${checkRows(key, M, 'plan.goals', M.plan.goals, (i) => `Goal ${i + 1}`)}
        <div class="soft-box"><h4>Looking forward to</h4>${area(key, M, 'plan.forward', 'rows="3"')}</div>
        <div class="soft-box"><h4>New things to try</h4>${area(key, M, 'plan.newthings', 'rows="3"')}</div>
      </div>
      <div class="page">
        <h4 class="label-accent">Brain dump & notes</h4>${lined(key, M, 'plan.brain', 18, 'Everything on your mind, so it stops living in your head…')}
      </div>
    </div>`,
  };
}

function ring(pct, label, color = C.pink) {
  const r = 26, cLen = 2 * Math.PI * r;
  return `<svg viewBox="0 0 64 64" class="ring" aria-hidden="true"><circle cx="32" cy="32" r="${r}" fill="none" stroke="#F3E3E8" stroke-width="7"/>
    <circle cx="32" cy="32" r="${r}" fill="none" stroke="${color}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${(cLen * pct).toFixed(1)} ${cLen.toFixed(1)}" transform="rotate(-90 32 32)"/>
    <text x="32" y="38" text-anchor="middle" font-size="18">${esc(label)}</text></svg>`;
}
function elapsedDays(y, m) {
  const t = new Date();
  if (t.getFullYear() === y && t.getMonth() === m) return t.getDate();
  return daysIn(y, m);
}

let brush = 'great';
async function tTrackers(m, M, key) {
  const y = S.year;
  const n = daysIn(y, m);
  const accent = MONTH_THEMES[m].accent;
  const step = 360 / n;
  const petals = Array.from({ length: n }, (_, i) => {
    const md = moodOf(M.mood[i + 1]);
    const a = i * step;
    const rad = ((a - 90) * Math.PI) / 180;
    return `<g class="petal" data-act="paint" data-d="${i + 1}" role="button" aria-label="Day ${i + 1}${md ? `: ${md.label}` : ''}">
      <ellipse cx="150" cy="78" rx="${Math.min(9, 210 / n)}" ry="34" fill="${md ? md.c : '#F6E7EC'}" transform="rotate(${a} 150 150)"/>
      <text x="${(150 + 128 * Math.cos(rad)).toFixed(1)}" y="${(153 + 128 * Math.sin(rad)).toFixed(1)}" text-anchor="middle" font-size="9" fill="#8a6a72">${i + 1}</text></g>`;
  }).join('');
  const counts = MOODS.map((md) => ({ ...md, n: Object.values(M.mood).filter((x) => x === md.id).length }));
  const max = Math.max(1, ...counts.map((c) => c.n));
  return {
    html: `${bodyMindHeat(m, M)}
    <div class="spread">
      <div class="page center">
        <h3 class="section-h">Mood bloom</h3>
        <svg viewBox="0 0 300 300" class="bloom">${petals}
          <circle cx="150" cy="150" r="42" fill="${accent}"/>
          <text x="150" y="146" text-anchor="middle" fill="#fff" font-family="Fraunces" font-style="italic" font-size="20">${MON_SHORT[m]}</text>
          <text x="150" y="166" text-anchor="middle" fill="#fff" opacity=".8" font-size="11">${Object.keys(M.mood).length}/${n} days</text>
        </svg>
        <p class="hint">Pick a mood, then tap a petal for that day.</p>
        <div class="brushes" role="radiogroup" aria-label="Mood to paint">
          ${MOODS.map((md) => `<button class="brush ${brush === md.id ? 'on' : ''}" data-act="brush" data-id="${md.id}" style="--c:${md.c}" role="radio" aria-checked="${brush === md.id}"><span>${md.e}</span>${md.label}</button>`).join('')}
          <button class="brush ${brush === '' ? 'on' : ''}" data-act="brush" data-id="" style="--c:#ccc" role="radio" aria-checked="${brush === ''}"><span>${ic('eraser')}</span>Erase</button>
        </div>
      </div>
      <div class="page">
        <h3 class="tape green">This month felt…</h3>
        ${counts.map((c) => `<div class="bar-row"><span>${c.e} ${c.label}</span><div class="bar"><i style="width:${(c.n / max) * 100}%;background:${c.c}"></i></div><b>${c.n}</b></div>`).join('')}
        <h4 class="label-accent">What lifted me up, what pulled me down</h4>
        ${lined(key, M, 'moodNote', 6)}
      </div>
    </div>`,
  };
}

// Body & mind for a whole month: one coloured square per day, darker = closer to your goal.
function bodyMindHeat(m, M) {
  const y = S.year, n = daysIn(y, m);
  const rows = dailyGoals().map(([id, label, icon, unit, col, goal]) => {
    const vals = Array.from({ length: n }, (_, i) => Number(M.track?.[id]?.[i + 1] || 0));
    const logged = vals.filter((x) => x > 0);
    const avg = logged.length ? logged.reduce((a, b) => a + b, 0) / logged.length : 0;
    return `<tr><th class="hname">${ic(icon)}${esc(label)}</th>${vals.map((x, i) => `<td><a class="heat" href="#/day/${iso(new Date(y, m, i + 1))}" style="--c:${col};--a:${x ? Math.min(1, 0.18 + (x / goal) * 0.82).toFixed(2) : 0}" title="${i + 1} ${MONTHS[m]}: ${x || '–'} ${unit}">${x ? '' : ''}</a></td>`).join('')}
      <td class="htotal">${logged.length ? (id === 'steps' ? Math.round(avg).toLocaleString() : +avg.toFixed(1)) : '–'}</td></tr>`;
  }).join('');
  return `<div class="sheet habits-sheet"><h3 class="section-h">Daily goals</h3>
    <p class="hint">Log these on each day's page. Darker squares are closer to your goal; the last column is your daily average.</p>
    <div class="habit-scroll"><table class="habits heatmap"><thead><tr><th class="hname"></th>${Array.from({ length: n }, (_, i) => `<th>${i + 1}</th>`).join('')}<th>Avg</th></tr></thead><tbody>${rows}</tbody></table></div></div>`;
}

function jarSvg(pct) {
  const h = 150 * Math.min(1, Math.max(0, pct));
  return `<svg viewBox="0 0 140 200" class="jar" aria-hidden="true">
    <defs><clipPath id="jarClip"><path d="M30 40 h80 v10 q18 10 18 34 v84 q0 22 -22 22 h-72 q-22 0 -22 -22 v-84 q0 -24 18 -34Z"/></clipPath></defs>
    <rect x="34" y="20" width="72" height="20" rx="6" fill="${C.green}"/>
    <g clip-path="url(#jarClip)"><rect x="0" y="0" width="140" height="200" fill="#fff"/>
      <rect x="0" y="${190 - h}" width="140" height="${h}" fill="${C.pinkSoft}"/>
      ${Array.from({ length: 8 }, (_, i) => `<circle cx="${30 + (i * 37) % 80}" cy="${180 - (i * 23) % Math.max(10, h)}" r="7" fill="${C.pink}" opacity="${h > 10 ? 0.7 : 0}"/>`).join('')}
    </g>
    <path d="M30 40 h80 v10 q18 10 18 34 v84 q0 22 -22 22 h-72 q-22 0 -22 -22 v-84 q0 -24 18 -34Z" fill="none" stroke="${C.green}" stroke-width="4"/>
  </svg>`;
}
async function tMoney(m, M, key) {
  const B = M.budget;
  const n = daysIn(S.year, m);
  const num = (x) => Number(x || 0);
  const calc = () => {
    const spent = B.items.reduce((s, it) => s + num(it.amt), 0);
    const by = Object.fromEntries(CATS.map((c) => [c.id, B.items.filter((it) => it.cat === c.id).reduce((s, it) => s + num(it.amt), 0)]));
    const spendDays = new Set(B.items.map((it) => Number(it.d)));
    const noSpend = Array.from({ length: elapsedDays(S.year, m) }, (_, i) => i + 1).filter((d) => !spendDays.has(d)).length;
    return { spent, by, closing: num(B.opening) + num(B.income) - spent, noSpend };
  };
  const r = calc();
  const items = [...B.items].map((it, i) => ({ ...it, i })).sort((a, b) => a.d - b.d);
  const numIn = (p, label, ph = '0') => `<input type="number" min="0" step="0.01" inputmode="decimal" ${bind(key, `budget.${p}`)} value="${v(B, p)}" placeholder="${ph}" aria-label="${label}">`;
  const catRow = (c) => {
    const lim = num(B.limits[c.id]);
    const pct = lim ? Math.min(100, (r.by[c.id] / lim) * 100) : 0;
    return `<div class="cat-row"><span class="cat-name"><i class="cat-dot" style="background:${c.c}"></i>${c.label}</span>
      <div class="bar"><i id="cbar-${c.id}" class="${lim && r.by[c.id] > lim ? 'over' : ''}" style="width:${pct}%"></i></div>
      <span class="cat-nums"><b>${money(r.by[c.id])}</b> / ${numIn(`limits.${c.id}`, `${c.label} limit`, 'limit')}</span></div>`;
  };
  return {
    html: `<div class="spread">
      <div class="page">
        <div class="summary-grid">
          <label><span>Opening balance</span>${numIn('opening', 'Opening balance')}</label>
          <label><span>Income</span>${numIn('income', 'Income')}</label>
          <div><span>Spent</span><b id="bSpent">${money(r.spent)}</b></div>
          <div class="hl"><span>Closing balance</span><b id="bClosing">${money(r.closing)}</b></div>
        </div>
        <div class="card">
          <h3 class="tape">Add an expense</h3>
          <div class="expense-form">
            <select id="exDay" aria-label="Day">${Array.from({ length: n }, (_, i) => `<option value="${i + 1}" ${new Date().getDate() === i + 1 && new Date().getMonth() === m ? 'selected' : ''}>${i + 1} ${MON_SHORT[m]}</option>`).join('')}</select>
            <input id="exItem" placeholder="Spent on…" data-enter="add-expense" aria-label="Spent on">
            <select id="exCat" aria-label="Category" data-change="cat-other">${CATS.map((c) => `<option value="${c.id}">${c.label}</option>`).join('')}</select>
            ${otherInput('id="exOther"')}${otherList(M)}
            <input id="exAmt" type="number" min="0" step="0.01" inputmode="decimal" placeholder="Amount" data-enter="add-expense" aria-label="Amount">
            <button class="btn primary" data-act="add-expense">Add</button>
          </div>
        </div>
        <ul class="expenses">${items.map((it) => { const c = CATS.find((x) => x.id === it.cat) || CATS.at(-1); return `<li><span class="badge">${it.d}</span><span class="ex-item"><i class="cat-dot" style="background:${c.c}"></i>${esc(it.item)}<small>${esc(catLabel(it))}</small></span><b>${money(it.amt)}</b><button class="x" data-act="del-expense" data-i="${it.i}" aria-label="Remove expense">×</button></li>`; }).join('') || '<li class="empty">No expenses yet.</li>'}</ul>
        <p class="nospend">${ic('leaf')}<span><b>${r.noSpend}</b> no-spend days so far</span></p>
      </div>
      <div class="page">
        <div class="card jar-card">
          <div id="jarWrap">${jarSvg(num(B.savings) / num(B.goal || 1))}</div>
          <div><h3 class="tape">Savings</h3>
            <label class="mini-label">Saved this month</label>${numIn('savings', 'Saved this month')}
            <label class="mini-label">Saving for</label>${inp(key, M, 'budget.for', 'placeholder="A trip, a laptop…"')}
            <label class="mini-label">Goal</label>${numIn('goal', 'Savings goal')}
            <p class="jar-pct" id="jarPct"></p></div>
        </div>
        <div class="summary-grid two">
          <label><span>Invested</span>${numIn('invested', 'Invested')}</label>
          <div><span>Money goals met?</span><div class="yesno" role="radiogroup">${['yes', 'no'].map((x) => `<button class="${B.met === x ? 'on' : ''}" data-act="met" data-v="${x}" role="radio" aria-checked="${B.met === x}">${x.toUpperCase()}</button>`).join('')}</div></div>
        </div>
        <div class="card"><h3 class="tape green">Spending by category</h3>${CATS.map(catRow).join('')}</div>
      </div>
    </div>`,
    after() { this.update(); },
    update() {
      const x = calc();
      const set = (id, t) => { const el = $(`#${id}`); if (el) el.textContent = t; };
      set('bSpent', money(x.spent));
      set('bClosing', money(x.closing));
      CATS.forEach((c) => {
        const lim = num(B.limits[c.id]);
        const bar = $(`#cbar-${c.id}`);
        if (bar) { bar.style.width = `${lim ? Math.min(100, (x.by[c.id] / lim) * 100) : 0}%`; bar.classList.toggle('over', !!lim && x.by[c.id] > lim); }
      });
      const goal = num(B.goal), saved = num(B.savings);
      const jw = $('#jarWrap');
      if (jw) jw.innerHTML = jarSvg(goal ? saved / goal : 0);
      set('jarPct', goal ? `${Math.round((saved / goal) * 100)}% of your goal${saved >= goal ? ', goal reached!' : ''}` : 'Set a goal to fill the jar');
    },
  };
}

async function tReview(m, M, key) {
  const y = S.year;
  const n = daysIn(y, m);
  const R = M.review;
  const moodCounts = MOODS.map((md) => ({ ...md, n: Object.values(M.mood).filter((x) => x === md.id).length })).sort((a, b) => b.n - a.n);
  const moved = Object.values(M.track?.workout || {}).reduce((sm, x) => sm + Number(x || 0), 0);
  const todos = Object.values(M.daily).flatMap((d) => d.todos || []);
  const spent = M.budget.items.reduce((s, it) => s + Number(it.amt || 0), 0);
  const goalRev = await ctx.goalReview(new Date(y, m, 1), new Date(y, m, n));
  return {
    html: `<div class="spread">
      <div class="page">
        <div class="review-badge"><span>Monthly review</span></div>
        <div class="rate-row"><b>Rate your month</b><div class="stars" role="radiogroup" aria-label="Month rating">${[1, 2, 3, 4, 5].map((i) => `<button data-act="rate" data-v="${i}" class="${i <= R.rating ? 'on' : ''}" role="radio" aria-checked="${i === R.rating}" aria-label="${i} of 5">★</button>`).join('')}</div></div>
        <div class="soft-box"><h4>This month, I was grateful for</h4>${area(key, M, 'review.grateful', 'rows="2"')}</div>
        <div class="two-col">
          <div><h4 class="label-accent">Wins & happy moments</h4>${lined(key, M, 'review.wins', 4)}</div>
          <div><h4 class="label-accent">Challenges & lessons</h4>${lined(key, M, 'review.challenges', 4)}</div>
          <div><h4 class="label-accent">Start doing</h4>${lined(key, M, 'review.start', 3)}</div>
          <div><h4 class="label-accent">Stop doing</h4>${lined(key, M, 'review.stop', 3)}</div>
          <div><h4 class="label-accent">Next month, I'm excited about</h4>${lined(key, M, 'review.excited', 3)}</div>
          <div><h4 class="label-accent">Notes for self</h4>${lined(key, M, 'review.selfnotes', 3)}</div>
        </div>
      </div>
      <div class="page">
        <div class="card center"><label class="mini-label">My word for ${MONTHS[m]}</label>${inp(key, M, 'review.word', `class="word-input" placeholder="${MONTH_THEMES[m].word.toLowerCase()}"`)}</div>
        <div class="card stats">
          <h3 class="tape green">${MONTHS[m]} in numbers</h3>
          <div class="stat"><span>${ic('smile')}</span><p><b>${moodCounts[0].n ? moodCounts[0].label : 'No moods yet'}</b>most common mood</p></div>
          <div class="stat"><span>${ic('dumbbell')}</span><p><b>${moved} min</b>of movement</p></div>
          <div class="stat"><span>${ic('check')}</span><p><b>${todos.filter((t) => t.done).length} of ${todos.length}</b>daily tasks done</p></div>
          <div class="stat"><span>${ic('wallet')}</span><p><b>${money(spent)}</b>spent</p></div>
        </div>
        ${goalRev}
        <p class="hint">Your wins here also appear on the year's Highlights page.</p>
      </div>
    </div>`,
  };
}

// ---------- the year ----------
const loadAllMonths = () => Promise.all(MONTHS.map((_, m) => load(mKey(S.year, m), monthDefaults())));

ROUTES.year = async () => {
  const y = S.year;
  const Y = await loadYear();
  const Ms = await loadAllMonths();
  const today = new Date();
  const kds = [...Y.keyDates].map((k, i) => ({ ...k, i })).sort((a, b) => a.date.localeCompare(b.date));
  return {
    html: `${pageHead('the whole year', `${y} at a glance`, 'end')}
    <div class="year-grid">${MONTHS.map((name, m) => {
      const lead = (new Date(y, m, 1).getDay() - S.weekStart + 7) % 7;
      let cells = '<span></span>'.repeat(lead);
      for (let d = 1; d <= daysIn(y, m); d++) {
        const date = new Date(y, m, d);
        const day = Ms[m].daily[iso(date)];
        const has = day?.note || day?.todos?.length;
        const md = moodOf(Ms[m].mood[d]);
        const kd = holidaysFor(y)[`${pad(m + 1)}-${pad(d)}`] || Y.keyDates.some((k) => k.date === `${pad(m + 1)}-${pad(d)}`);
        cells += `<a href="#/day/${iso(date)}" class="${sameDay(date, today) ? 'today' : ''} ${has ? 'has' : ''} ${kd ? 'kd' : ''}" style="${md ? `--mc:${md.c}` : ''}">${d}</a>`;
      }
      return `<div class="mini-month" style="--accent:${MONTH_THEMES[m].accent}"><a class="mini-title" href="#/m/${m + 1}/start">${name}</a>
        <div class="mini-grid">${weekdayOrder().map((i) => `<b>${DAY_TINY[i]}</b>`).join('')}${cells}</div></div>`;
    }).join('')}</div>
    <div class="sheet keydates">
      <h3 class="tape">Birthdays & key dates</h3>
      <p class="hint">Add them once here. They show on every month calendar and on your Today page.</p>
      <div class="kd-form"><input type="date" id="kdDate" min="${y}-01-01" max="${y}-12-31" aria-label="Date"><input id="kdLabel" placeholder="Mom's birthday, rent due…" data-enter="add-keydate" aria-label="What is it"><button class="btn primary" data-act="add-keydate">Add</button></div>
      <ul class="kd-list">${kds.map((k) => { const [mm, dd] = k.date.split('-').map(Number); return `<li><span class="badge">${dd}</span><span>${MON_SHORT[mm - 1]}</span><b>${esc(k.label)}</b><button class="x" data-act="del-keydate" data-i="${k.i}" aria-label="Remove">×</button></li>`; }).join('') || '<li class="empty">Nothing added yet.</li>'}</ul>
    </div>`,
  };
};

ROUTES.holidays = async () => {
  const y = S.year;
  const today = startOfDay(new Date());
  const list = Object.entries(holidaysFor(y)).sort(([a], [b]) => a.localeCompare(b)).map(([md, name]) => ({ date: new Date(y, Number(md.slice(0, 2)) - 1, Number(md.slice(3))), name }));
  const next = list.find((h) => h.date >= today);
  const daysTo = next ? Math.round((next.date - today) / 864e5) : null;
  return {
    html: `${pageHead('the whole year', `Holidays ${y}`)}
    ${next ? `<div class="next-holiday"><span>${daysTo === 0 ? 'Today!' : `in ${daysTo} days`}</span><b>${next.name}</b><small>${DAY_NAMES[next.date.getDay()]}, ${short(next.date)}</small></div>` : ''}
    <div class="sheet holidays-sheet">
      <table class="hol-table">${list.map((h) => `<tr class="${h.date < today ? 'past' : ''}"><td style="color:${MONTH_THEMES[h.date.getMonth()].accent}">${MON_SHORT[h.date.getMonth()].toUpperCase()} ${pad(h.date.getDate())}</td><td>${DAY_SHORT[h.date.getDay()].toUpperCase()}</td><td>${h.name}</td></tr>`).join('')}</table>
      <p class="hint">${HOLIDAYS_BY_YEAR[y] ? 'Festival dates follow the Indian calendar and can shift by a day in some states.' : 'Only fixed-date holidays are listed for this year.'}</p>
    </div>`,
  };
};

ROUTES.pixels = async () => {
  const y = S.year;
  const Ms = await loadAllMonths();
  return {
    html: `${pageHead('one square per day, coloured by mood', `${y} in pixels`)}
    <div class="sheet"><div class="pixels-wrap"><table class="pixels"><thead><tr><th></th>${MON_TINY.map((n) => `<th>${n}</th>`).join('')}</tr></thead><tbody>
      ${Array.from({ length: 31 }, (_, d) => `<tr><th>${d + 1}</th>${MONTHS.map((_, m) => {
    if (d + 1 > daysIn(y, m)) return '<td class="nope"></td>';
    const md = moodOf(Ms[m].mood[d + 1]);
    return `<td><a href="#/m/${m + 1}/trackers" style="${md ? `background:${md.c}` : ''}" title="${d + 1} ${MONTHS[m]}${md ? `: ${md.label}` : ''}"></a></td>`;
  }).join('')}</tr>`).join('')}
    </tbody></table>
    <div class="legend">${MOODS.map((md) => `<span><i style="background:${md.c}"></i>${md.e} ${md.label}</span>`).join('')}</div></div></div>`,
  };
};

ROUTES.highlights = async () => {
  const y = S.year;
  const k = yKey();
  const Y = await loadYear();
  const Ms = await loadAllMonths();
  return {
    html: `<div class="ending-banner"><p>That's a wrap on ${y}</p><h2>Look how far you've come</h2></div>
      <div class="sheet"><h3 class="tape">Wins, month by month</h3>
        <p class="hint">These come from each month's Review page. Tap a month to write its wins.</p>
        <div class="hl-grid">${MONTHS.map((n, i) => `<a class="hl-month" href="#/m/${i + 1}/review" style="--accent:${MONTH_THEMES[i].accent}"><b>${n}</b><p>${Ms[i].review.wins ? esc(Ms[i].review.wins) : '<span class="muted">Not written yet</span>'}</p></a>`).join('')}</div>
        <div class="two-col"><div><h4 class="label-accent">Best moments of the year</h4>${lined(k, Y, 'best', 6)}</div>
        <div><h4 class="label-accent">I'm proud of myself for</h4>${lined(k, Y, 'proud', 6)}</div></div></div>`,
  };
};

// ---------- goals & dreams ----------
ROUTES.goals = async () => {
  const k = yKey();
  const Y = await loadYear();
  const coaches = Object.fromEntries(await Promise.all(GOAL_AREAS.map(async ([id]) => [id, await ctx.goalCoach(`y-${id}`)])));
  const prog = (g) => (Number(g.target) ? Math.min(1, Number(g.now || 0) / Number(g.target)) : g.steps.length ? g.steps.filter((s) => s.done).length / g.steps.length : 0);
  return {
    html: `${pageHead('one big goal for each part of life', `Goals for ${S.year}`)}
    <div class="goals-grid">${GOAL_AREAS.map(([id, label, e, c]) => {
      const g = Y.goals[id];
      return `<div class="goal" style="--c:${c}">
        <span class="goal-num">${label.toUpperCase()}</span>
        ${inp(k, Y, `goals.${id}.title`, `class="goal-title" placeholder="My ${label.toLowerCase()} goal…" aria-label="${label} goal" data-change="goal-named"`)}
        ${inp(k, Y, `goals.${id}.why`, 'class="goal-why" placeholder="Why it matters to me"')}
        <label class="mini-label">By <input type="date" ${bind(k, `goals.${id}.by`)} value="${v(Y, `goals.${id}.by`)}"></label>
        ${coaches[id]}
        ${Number(g.target) ? `<label class="mini-label goal-now"><input type="number" min="0" step="any" inputmode="decimal" ${bind(k, `goals.${id}.now`)} value="${v(Y, `goals.${id}.now`)}" placeholder="0" aria-label="Where I am now"> of ${Number(g.target).toLocaleString()} ${esc(g.unit || '')}</label>` : ''}
        <ul class="checklist">${g.steps.map((s, si) => `<li class="${s.done ? 'done' : ''}">${chk(k, Y, `goals.${id}.steps.${si}.done`)}${inp(k, Y, `goals.${id}.steps.${si}.t`)}<button class="x" data-act="del-step" data-g="${id}" data-i="${si}" aria-label="Remove step">×</button></li>`).join('')}</ul>
        <input class="add-line" id="step-${id}" placeholder="+ add an action step" data-enter="add-step" data-g="${id}">
        <div class="bar"><i data-goal="${id}" style="width:${prog(g) * 100}%"></i></div></div>`;
    }).join('')}</div>
    <a class="btn primary big goals-link" href="#/compass">${ic('compass')}Am I on track?</a>`,
    update() { GOAL_AREAS.forEach(([id]) => ctx.stampSteps(Y.goals[id].steps, k)); GOAL_AREAS.forEach(([id]) => { const b = $(`[data-goal="${id}"]`); if (b) b.style.width = `${prog(Y.goals[id]) * 100}%`; }); },
  };
};

ROUTES.things = async () => {
  const k = yKey();
  const Y = await loadYear();
  const yy = S.year % 100;
  while (Y.bucket.length < yy) Y.bucket.push({ t: '', done: false });
  const done = Y.bucket.slice(0, yy).filter((b) => b.done).length;
  return {
    html: `${pageHead('little adventures, big year', `${yy} things for ${S.year}`)}
    <div class="sheet things-sheet">
      <div class="things-head"><div class="big-count"><b id="thingsDone">${done}</b><span>of ${yy} done</span></div>
        <div class="bar fat"><i id="thingsBar" style="width:${(done / yy) * 100}%"></i></div></div>
      <ol class="things">${Y.bucket.slice(0, yy).map((b, i) => `<li class="${b.done ? 'done' : ''}"><span class="num">${pad(i + 1)}</span>${chk(k, Y, `bucket.${i}.done`, 'class="stamp-check"')}${inp(k, Y, `bucket.${i}.t`, `placeholder="${['Learn to swim', 'See the mountains', 'Try pottery', 'Watch a sunrise', 'Cook a three-course dinner'][i] || ''}" aria-label="Thing ${i + 1}"`)}</li>`).join('')}</ol>
    </div>`,
    update() {
      const dn = Y.bucket.slice(0, yy).filter((b) => b.done).length;
      const el = $('#thingsDone'); if (el) el.textContent = dn;
      const bar = $('#thingsBar'); if (bar) bar.style.width = `${(dn / yy) * 100}%`;
      if (dn === yy) toast(`All ${yy} done. What a year!`);
    },
  };
};

ROUTES.bucket = async () => {
  const k = yKey();
  const Y = await loadYear();
  return {
    html: `${pageHead('things to watch, read and explore', 'Bucket lists')}
    <div class="lists-grid three">${BUCKET_LISTS.map(([id, label]) => `<div class="sheet list-card">
        <h4>${label}</h4>
        <ul class="checklist">${(Y.lists[id] || []).map((it, i) => `<li class="${it.done ? 'done' : ''}">${chk(k, Y, `lists.${id}.${i}.done`)}${inp(k, Y, `lists.${id}.${i}.t`)}<button class="x" data-act="del-list" data-l="${id}" data-i="${i}" aria-label="Remove">×</button></li>`).join('')}</ul>
        <input class="add-line" id="add-${id}" placeholder="+ add" data-enter="add-list" data-l="${id}" aria-label="Add to ${label}">
      </div>`).join('')}</div>
    <p class="hint">Cafes you want to try live in Cafe hopping.</p>`,
  };
};

// Contents: an editorial bento. Kinetic title, a marquee ribbon, a live "today" tile and the five chapters.
const kinetic = (text, cls = '') => `<span class="kin ${cls}" aria-label="${esc(text)}">${[...text].map((ch, i) => `<span class="kin-ch" aria-hidden="true" style="--i:${i}">${ch === ' ' ? '&nbsp;' : esc(ch)}</span>`).join('')}</span>`;
const marquee = (words, cls = '') => {
  const row = words.map((w) => `<span>${esc(w)}</span>${ic('star', 'mq-star')}`).join('');
  return `<div class="marquee ${cls}" aria-hidden="true"><div class="mq-track">${row}${row}${row}${row}</div></div>`;
};
ROUTES.contents = async () => {
  const y = S.year;
  const now = new Date();
  const pt = plannerToday();
  const before = now < new Date(y, 0, 1);
  const dayN = Math.floor((startOfDay(pt) - new Date(y, 0, 1)) / 864e5) + 1;
  const total = daysIn(y, 1) === 29 ? 366 : 365;
  const daysTo = Math.ceil((new Date(y, 0, 1) - startOfDay(now)) / 864e5);
  const pct = before ? 0 : Math.round((dayN / total) * 100);
  const m = pt.getMonth();
  const href = (ch) => (ch.months ? `#/m/${m + 1}/start` : `#/${ch.pages[0][0]}`);
  return {
    title: 'Contents',
    html: `<section class="contents bento-page">
    <header class="contents-head">
      <p class="eyebrow">${esc(S.owner ? `${S.owner}'s` : 'my')} planner & journal</p>
      <h1 class="poster-title mega">${kinetic(String(y), 'kin-year')}${kinetic('contents', 'kin-word')}</h1>
    </header>
    ${marquee(['plan it', 'live it', 'write it down', 'small days', 'big life', `hello ${y}`])}
    <div class="bento">
      <a class="tile tile-today" href="#/day" style="--accent:${MONTH_THEMES[m].accent}">
        <span class="eyebrow">${before ? 'the countdown' : 'today'}</span>
        <span class="tt-big">${before ? daysTo : pt.getDate()}</span>
        <span class="tt-sub">${before ? `day${daysTo === 1 ? '' : 's'} until ${y}` : `${DAY_NAMES[pt.getDay()]}, ${MONTHS[m]}`}</span>
        <span class="tt-bar"><i style="width:${pct}%"></i></span>
        <span class="tt-foot">${before ? 'Your year starts soon' : `Day ${dayN} of ${total} · ${pct}% of ${y}`}</span>
        <span class="tile-go">${ic('arrow')}</span>
      </a>
      <a class="tile tile-month" href="#/m/${m + 1}/start" aria-label="Open ${MONTHS[m]}">${monthArt(m).replace('<svg', '<svg preserveAspectRatio="xMidYMid slice"')}<span class="tm-label">${MONTHS[m]}<small>“${MONTH_THEMES[m].word}”</small></span></a>
      ${CHAPTERS.map((ch) => `<a class="tile ch-card pat-${ch.pat} tile-${ch.id}" style="--ch:${ch.color}" href="${href(ch)}">
        <span class="ch-card-n hi" lang="hi">${ch.hi}</span>
        <span class="ch-card-name">${ch.name}<small>${ch.en}</small></span>
        <span class="ch-card-quote">${ch.quote}</span>
        <span class="ch-card-pages">${[ch.months ? `${MONTHS[0]} – ${MONTHS[11]}` : '', ...ch.pages.map((p) => p[1])].filter(Boolean).join(' · ')}</span>
        <span class="tile-go">${ic('arrow')}</span>
      </a>`).join('')}
    </div>
    ${marquee(CHAPTERS.map((c) => c.hi), 'mq-reverse mq-outline')}
  </section>`,
  };
};

// Vision board: a free-form photo collage.
let vbSel = null;
const VB_BGS = [['cork', 'Cork'], ['stripes', 'Pink stripes'], ['blush', 'Blush dots'], ['green', 'Forest'], ['cream', 'Paper'], ['night', 'Midnight']];
const VB_FRAMES = ['polaroid', 'tape', 'plain', 'round'];
ROUTES.vision = async () => {
  const V = await loadVision();
  const item = (it) => `<div class="vb-item frame-${it.frame} ${vbSel === it.id ? 'sel' : ''}" data-vb="${it.id}" style="left:${it.x}%;top:${it.y}%;width:${it.w}%;z-index:${it.z};--r:${it.r}deg">
      <div class="vb-photo"><img data-img="${it.id}" alt="" draggable="false" style="aspect-ratio:${it.frame === 'round' ? 1 : (1 / (it.ar || 1)).toFixed(4)}"></div>
      <span class="vb-h vb-resize" data-h="resize" aria-hidden="true"></span>
      <span class="vb-h vb-rotate" data-h="rotate" aria-hidden="true">${ic('loop')}</span>
      <div class="vb-tools">
        <button data-act="vb-frame" title="Change frame" aria-label="Change frame">${ic('frame')}</button><button data-act="vb-front" title="Bring to front" aria-label="Bring to front">${ic('up')}</button>
        <button data-act="vb-back" title="Send to back" aria-label="Send to back">${ic('down')}</button><button data-act="vb-del" title="Remove photo" aria-label="Remove photo">${ic('trash')}</button>
      </div>
    </div>`;
  return {
    decor: null,
    html: `${pageHead('dream it, see it, live it', `Vision board ${S.year}`)}
      <div class="vb-toolbar sheet">
        <label class="btn primary">${ic('camera')}Add photos<input type="file" accept="image/*" multiple hidden data-change="add-photos"></label>
        <div class="vb-bgs" role="radiogroup" aria-label="Board background">${VB_BGS.map(([id, label]) => `<button class="vb-swatch bg-${id} ${V.bg === id ? 'on' : ''}" data-act="vb-bg" data-v="${id}" title="${label}" aria-label="${label}" role="radio" aria-checked="${V.bg === id}"></button>`).join('')}</div>
        <button class="btn" data-act="vb-export">${ic('download')}Save as image</button>
        <div class="vb-sizes" role="radiogroup" aria-label="Board size">${Object.entries(VB_SIZES).map(([id, [label, icon, w, h]]) => `<button data-act="vb-shape" data-v="${id}" class="${vbSizeId(V) === id ? 'on' : ''}" role="radio" aria-checked="${vbSizeId(V) === id}">${ic(icon)}<span>${label}<small>${w}:${h}</small></span></button>`).join('')}</div>
      </div>
      <div class="vb-stage"><div class="vb-board bg-${V.bg} size-${vbSizeId(V)}" id="vb" style="--ar:${vbSize(V)[2]} / ${vbSize(V)[3]};--arn:${(vbSize(V)[2] / vbSize(V)[3]).toFixed(4)}">
        ${(VB_GUIDES[vbSizeId(V)] || []).map(([pos, top, h, label]) => `<div class="vb-guide ${pos}" style="top:${top}%;height:${h}%"><span>${label}</span></div>`).join('')}
        ${V.items.map(item).join('')}
        ${V.items.length ? '' : `<div class="vb-empty">${ic('camera')}<p>Add photos from your phone or computer, then drag them anywhere to make your board.</p></div>`}
      </div></div>
      <p class="hint">Drag a photo to move it. Tap it to change the frame, bring it forward or remove it. Drag the pink corner to resize and the green handle to rotate.</p>`,
    async after() {
      for (const img of $$('#vb img[data-img]')) {
        const d = await load(`img-${img.dataset.img}`, {});
        if (d.data) img.src = d.data;
      }
    },
  };
};

async function saveImage(file, max = 1100) {
  const { data, ar } = await shrinkImage(file, max);
  const id = newId();
  cache.set(`img-${id}`, { data });
  await store.set(`img-${id}`, { data });
  return { id, ar };
}
async function fillImages(root = document) {
  for (const img of $$('img[data-img]', root)) {
    if (img.getAttribute('src')) continue;
    const d = await load(`img-${img.dataset.img}`, {});
    if (d.data) img.src = d.data;
  }
}
async function shrinkImage(file, max = 1100) {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const cv = document.createElement('canvas');
  cv.width = Math.round(bmp.width * scale);
  cv.height = Math.round(bmp.height * scale);
  cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
  let q = 0.85, url;
  do { url = cv.toDataURL('image/jpeg', q); q -= 0.1; } while (url.length > 700000 && q > 0.3);
  return { data: url, ar: cv.height / cv.width };
}

let vbDrag = null;
document.addEventListener('pointerdown', (e) => {
  const board = e.target.closest('#vb');
  if (!board) return;
  const itemEl = e.target.closest('.vb-item');
  if (!itemEl) { vbSelect(null); return; }
  if (e.target.closest('.vb-tools')) return;
  e.preventDefault();
  const V = cache.get(vKey());
  const it = V.items.find((x) => x.id === itemEl.dataset.vb);
  const rect = board.getBoundingClientRect();
  const cx = rect.left + (it.x / 100) * rect.width, cy = rect.top + (it.y / 100) * rect.height;
  const mode = e.target.closest('[data-h]')?.dataset.h || 'move';
  vbDrag = { it, el: itemEl, rect, mode, sx: e.clientX, sy: e.clientY, cx, cy, o: { ...it }, moved: false,
    d0: Math.hypot(e.clientX - cx, e.clientY - cy) || 1, a0: Math.atan2(e.clientY - cy, e.clientX - cx) };
  itemEl.setPointerCapture(e.pointerId);
  if (vbSel !== it.id) vbSelect(it.id);
});
document.addEventListener('pointermove', (e) => {
  if (!vbDrag) return;
  const { it, el, rect, mode, o } = vbDrag;
  if (Math.abs(e.clientX - vbDrag.sx) + Math.abs(e.clientY - vbDrag.sy) > 3) vbDrag.moved = true;
  if (mode === 'move') {
    it.x = +Math.min(100, Math.max(0, o.x + ((e.clientX - vbDrag.sx) / rect.width) * 100)).toFixed(2);
    it.y = +Math.min(100, Math.max(0, o.y + ((e.clientY - vbDrag.sy) / rect.height) * 100)).toFixed(2);
    el.style.left = `${it.x}%`; el.style.top = `${it.y}%`;
  } else if (mode === 'resize') {
    const d = Math.hypot(e.clientX - vbDrag.cx, e.clientY - vbDrag.cy);
    it.w = +Math.min(95, Math.max(6, (o.w * d) / vbDrag.d0)).toFixed(2);
    el.style.width = `${it.w}%`;
  } else {
    const a = Math.atan2(e.clientY - vbDrag.cy, e.clientX - vbDrag.cx);
    it.r = Math.round(o.r + ((a - vbDrag.a0) * 180) / Math.PI);
    el.style.setProperty('--r', `${it.r}deg`);
  }
});
document.addEventListener('pointerup', () => {
  if (!vbDrag) return;
  if (vbDrag.moved) save(vKey());
  vbDrag = null;
});
function vbSelect(id) {
  vbSel = id;
  $$('#vb .vb-item').forEach((el) => el.classList.toggle('sel', el.dataset.vb === id));
}
async function exportBoard() {
  const V = cache.get(vKey());
  const [, , , , W, H] = vbSize(V);
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  const bgs = { cork: '#C89B6D', stripes: C.pink, blush: C.blush, green: C.green, cream: '#FFFDF9', night: '#16233F' };
  g.fillStyle = bgs[V.bg] || '#fff';
  g.fillRect(0, 0, W, H);
  if (V.bg === 'stripes') { g.fillStyle = C.pink2; for (let x = 0; x < W; x += 80) g.fillRect(x + 40, 0, 40, H); }
  if (V.bg === 'blush' || V.bg === 'night' || V.bg === 'cork') {
    g.fillStyle = V.bg === 'blush' ? C.pinkSoft : V.bg === 'night' ? 'rgba(245,196,81,.6)' : 'rgba(120,80,40,.25)';
    for (let x = 20; x < W; x += 48) for (let y = 20; y < H; y += 48) { g.beginPath(); g.arc(x + ((y / 48) % 2) * 24, y, V.bg === 'cork' ? 3 : 4, 0, 7); g.fill(); }
  }
  for (const it of [...V.items].sort((a, b) => a.z - b.z)) {
    const img = $(`#vb img[data-img="${it.id}"]`);
    if (!img?.complete || !img.naturalWidth) continue;
    const w = (it.w / 100) * W, cx = (it.x / 100) * W, cy = (it.y / 100) * H;
    const round = it.frame === 'round';
    const h = round ? w : w * (it.ar || 1);
    g.save();
    g.translate(cx, cy);
    g.rotate((it.r * Math.PI) / 180);
    g.shadowColor = 'rgba(40,10,20,.35)'; g.shadowBlur = 18; g.shadowOffsetY = 8;
    const p = w * 0.05;
    if (it.frame === 'polaroid') { g.fillStyle = '#fff'; g.fillRect(-w / 2 - p, -h / 2 - p, w + 2 * p, h + p * 4.5); }
    if (it.frame === 'tape') { g.fillStyle = '#fff'; g.fillRect(-w / 2 - p * 0.6, -h / 2 - p * 0.6, w + p * 1.2, h + p * 1.2); }
    g.shadowColor = 'transparent';
    if (round) { g.beginPath(); g.arc(0, 0, w / 2, 0, 7); g.clip(); }
    const sAr = img.naturalHeight / img.naturalWidth;
    if (round) { const s = Math.max(w / img.naturalWidth, h / img.naturalHeight); g.drawImage(img, (-img.naturalWidth * s) / 2, (-img.naturalHeight * s) / 2, img.naturalWidth * s, img.naturalHeight * s); } else g.drawImage(img, -w / 2, (-w * sAr) / 2, w, w * sAr);
    if (it.frame === 'tape') { g.fillStyle = 'rgba(247,168,196,.8)'; g.rotate(-0.05); g.fillRect(-w * 0.18, -h / 2 - p * 1.6, w * 0.36, p * 2.2); }
    g.restore();
  }
  const name = `vision-board-${S.year}-${vbSizeId(V)}.jpg`;
  const blob = await new Promise((r) => cv.toBlob(r, 'image/jpeg', 0.92));
  // On a phone, open the share sheet: Save image / Instagram / set as wallpaper. Elsewhere, download it.
  const file = new File([blob], name, { type: 'image/jpeg' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: `Vision board ${S.year}` }); return; } catch (err) { if (err.name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast(`Saved ${W} × ${H} image.`);
}

// ---------- all about me ----------
function helloArt(y) {
  const yy = String(y);
  const balloon = (cx, cy, c, t, r) => `<g transform="rotate(${r} ${cx} ${cy})"><path d="M${cx} ${cy + 72} q-6 10 0 12 q6 -2 0 -12" fill="${c}"/><ellipse cx="${cx}" cy="${cy}" rx="60" ry="72" fill="${c}"/>
    <ellipse cx="${cx - 24}" cy="${cy - 32}" rx="10" ry="18" fill="#fff" opacity=".3" transform="rotate(20 ${cx - 24} ${cy - 32})"/>
    <text x="${cx}" y="${cy + 18}" text-anchor="middle" font-family="Inter" font-weight="800" font-size="52" fill="#fff">${t}</text></g>`;
  return `<svg viewBox="0 0 300 400" class="hello-art" role="img" aria-label="Hello ${y}">
    <rect width="300" height="400" fill="${C.cream}"/>
    ${Array.from({ length: 10 }, (_, i) => `<rect x="${i * 30}" width="15" height="400" fill="#F9DCE6"/>`).join('')}
    <path d="M92 228 C100 270 130 290 150 318 M210 214 C200 260 170 290 150 318" stroke="${C.green}" stroke-width="2.5" fill="none"/>
    ${balloon(92, 150, C.pink, yy.slice(0, 2), -8)}${balloon(210, 136, C.green, yy.slice(2), 8)}
    <path d="M150 318 c-18 -12 -24 4 0 0 c18 -12 24 4 0 0" fill="none" stroke="${C.pink}" stroke-width="5" stroke-linecap="round"/>
    <text x="150" y="372" text-anchor="middle" font-family="Fraunces, serif" font-style="italic" font-size="30" fill="${C.green}">hello, ${y}!</text>
  </svg>`;
}

ROUTES.mindset = async () => {
  const k = meKey();
  const Me = await loadMe();
  const list = Me.affirm.filter((a) => a.trim());
  const pick = list.length ? list[Math.floor(Date.now() / 864e5) % list.length] : 'I am allowed to take up space.';
  return {
    html: `${pageHead('affirmations & gratitude', 'Personal growth')}
    <div class="spread">
      <div class="page center affirm-hero"><p class="eyebrow">today's affirmation</p><blockquote id="affPick">${esc(pick)}</blockquote>
        <button class="btn ghost" data-act="shuffle-aff">${ic('shuffle')}Show me another</button></div>
      <div class="page"><h3 class="tape">My affirmations</h3>
        <ol class="aff-list">${Me.affirm.map((_, i) => `<li>${inp(k, Me, `affirm.${i}`, `placeholder="${['I am enough, just as I am.', 'I choose progress over perfection.', 'Good things are coming to me.'][i] || ''}" aria-label="Affirmation ${i + 1}"`)}</li>`).join('')}</ol></div>
    </div>
    <div class="sheet grateful-sheet"><h3 class="tape green">This year I'm grateful for</h3>
      <div class="grateful-grid">${Me.grateful.map((_, i) => `<div class="g-bubble"><svg viewBox="0 0 200 200" aria-hidden="true"><path d="${scallopCircle(100, 100, 88, 16, 7)}" fill="#fff"/></svg>
        <label>grateful for</label>${area(k, Me, `grateful.${i}`, 'rows="3" aria-label="Grateful for"')}</div>`).join('')}</div></div>`,
  };
};

ROUTES.about = async () => {
  const k = meKey();
  const Me = await loadMe();
  const prompts = [['mantra', `My ${S.year} mantra`], ['me', 'This is me'], ['happy', "I'm happy when"], ['mood', 'Forever mood']];
  return {
    html: `${pageHead('a little about you', 'All about me')}
    <div class="sheet me-sheet">
      ${prompts.map(([id, label], i) => `<div class="me-row ${i % 2 ? 'flip' : ''}">
        <div class="me-blob"><svg viewBox="0 0 120 120" aria-hidden="true"><path d="${scallopCircle(60, 60, 46, 6, 10)}" fill="${C.pink}"/></svg><span>${label}</span></div>
        ${lined(k, Me, `me.${id}`, 3)}</div>`).join('')}
    </div>`,
  };
};

ROUTES.puzzle = async () => {
  const Me = await loadMe();
  const y = S.year;
  const P = wordSearch(y);
  const found = new Set(Me.found);
  const lit = new Set([...found].flatMap((w) => P.pos[w] || []));
  const total = Object.keys(P.pos).length;
  return {
    html: `${pageHead('a little brain break', 'Word search')}
    <div class="spread">
      <div class="page center"><div class="ws-frame"><h3 class="ws-title">WORD SEARCH</h3>
        <div class="ws-grid" style="--n:${P.N}">${P.g.flat().map((ch, i) => `<button class="ws-cell ${lit.has(i) ? 'lit' : ''}" data-act="ws" data-i="${i}">${ch}</button>`).join('')}</div></div>
        <p class="hint">Tap the first letter of a word, then its last letter.</p></div>
      <div class="page"><h3 class="tape">Find these ${total} words</h3>
        <ul class="ws-words">${Object.keys(P.pos).map((w) => `<li class="${found.has(w) ? 'found' : ''}">${w}</li>`).join('')}</ul>
        <p class="ws-score">${found.size === total ? 'You found them all!' : `${found.size} of ${total} found`}</p>
        <button class="btn ghost" data-act="ws-reset">Start over</button></div>
    </div>`,
  };
};

const WS_WORDS = ['BALANCE', 'BLOOM', 'BRAVE', 'DREAM', 'FOCUS', 'HAPPY', 'PEACE', 'SMILE', 'SHINE', 'TRUST', 'GROW', 'HOPE', 'CALM', 'KIND', 'LOVE', 'JOY'];
const wsCache = {};
function wordSearch(seed) {
  if (wsCache[seed]) return wsCache[seed];
  const N = 12, g = Array.from({ length: N }, () => Array(N).fill('')), r = rng(seed), pos = {};
  const dirs = [[0, 1], [1, 0], [1, 1], [-1, 1]];
  for (const w of WS_WORDS) {
    for (let t = 0; t < 600; t++) {
      const [dr, dc] = dirs[Math.floor(r() * dirs.length)];
      const word = r() < 0.25 ? [...w].reverse().join('') : w;
      const r0 = Math.floor(r() * N), c0 = Math.floor(r() * N);
      const r1 = r0 + dr * (w.length - 1), c1 = c0 + dc * (w.length - 1);
      if (r1 < 0 || r1 >= N || c1 >= N) continue;
      let ok = true;
      for (let i = 0; i < w.length; i++) { const ch = g[r0 + dr * i][c0 + dc * i]; if (ch && ch !== word[i]) { ok = false; break; } }
      if (!ok) continue;
      pos[w] = [];
      for (let i = 0; i < w.length; i++) { g[r0 + dr * i][c0 + dc * i] = word[i]; pos[w].push((r0 + dr * i) * N + c0 + dc * i); }
      break;
    }
  }
  const AZ = 'ABCDEFGHIKLMNOPRSTUVWY';
  g.forEach((row) => row.forEach((ch, j) => { if (!ch) row[j] = AZ[Math.floor(r() * AZ.length)]; }));
  wsCache[seed] = { g, pos, N };
  return wsCache[seed];
}

// ---------- notebook ----------
ROUTES.notes = async (id) => {
  const k = 'notebook';
  const N = await load(k, { pages: [] });
  if (!N.pages.length) { N.pages.push({ id: newId(), title: 'My first page', body: '', style: 'lined' }); save(k); }
  let i = N.pages.findIndex((p) => p.id === id);
  if (i < 0) i = 0;
  const p = N.pages[i];
  return {
    decor: `notes-${p.id}`,
    html: `<div class="nb">
        <nav class="nb-list" aria-label="Note pages">${N.pages.map((x, j) => `<a href="#/notes/${x.id}" class="${j === i ? 'on' : ''}" data-note="${x.id}">${esc(x.title || 'Untitled')}</a>`).join('')}
          <button class="btn ghost" data-act="add-page">+ New page</button></nav>
        <div class="sheet nb-page">
          <div class="nb-tools">${inp(k, N, `pages.${i}.title`, 'class="nb-title" placeholder="Title" aria-label="Page title"')}
            <div class="paper-pick" role="radiogroup" aria-label="Paper">${['lined', 'dotted', 'grid', 'blank'].map((s) => `<button data-act="paper" data-i="${i}" data-s="${s}" class="${p.style === s ? 'on' : ''}" role="radio" aria-checked="${p.style === s}">${s}</button>`).join('')}</div>
            <button class="x big" data-act="del-page" data-i="${i}" aria-label="Delete page" title="Delete page">${ic('trash')}</button></div>
          ${area(k, N, `pages.${i}.body`, `class="paper-${p.style} big-notes" placeholder="Write anything…" aria-label="Page"`)}
        </div>
      </div>`,
    update(el) {
      if (el?.classList.contains('nb-title')) { const a = $(`[data-note="${p.id}"]`); if (a) a.textContent = el.value || 'Untitled'; }
    },
  };
};

// ---------- settings ----------
ROUTES.settings = async () => {
  const k = 'settings';
  const sel = (p, opts) => `<select ${bind(k, p)} data-num="${typeof opts[0][0] === 'number'}">${opts.map(([val, label]) => `<option value="${val}" ${S[p] == val ? 'selected' : ''}>${label}</option>`).join('')}</select>`;
  return {
    decor: null,
    html: `<section class="settings sheet">
      <div class="form-grid">
        <label>Cover title ${inp(k, S, 'title', 'placeholder="Getting Things Done"')}</label>
        <label>Planner year ${sel('year', [2026, 2027, 2028, 2029, 2030].map((y) => [y, y]))}</label>
        <label>This planner belongs to ${inp(k, S, 'owner')}</label>
        <label>If found, contact ${inp(k, S, 'contact')}</label>
        <label>Week starts on ${sel('weekStart', [[1, 'सोमवार (Monday)'], [0, 'रविवार (Sunday)']])}</label>
        <label>Currency ${sel('currency', [['₹', '₹ Rupee'], ['$', '$ Dollar'], ['€', '€ Euro'], ['£', '£ Pound']])}</label>
      </div>
      <h3 class="set-h" id="daily-goals">${ic('target')}My daily goals</h3>
      <p class="hint">These show on <b>End of the day</b> and in each month's heatmap. Untick any you don't want to track.</p>
      <ul class="goal-set">
        ${METRICS.map(([id, label, icon, unit]) => `<li class="${(S.hideMetrics || []).includes(id) ? 'off' : ''}">
          <label class="gs-show"><input type="checkbox" data-act="goal-show" data-id="${id}" ${(S.hideMetrics || []).includes(id) ? '' : 'checked'}>${ic(icon)}<b>${label}</b></label>
          <label class="gs-goal">goal <input type="number" min="0" ${bind(k, `goals.${id}`)} value="${v(S, `goals.${id}`) || DEFAULT_SETTINGS.goals[id]}" aria-label="${label} goal"> <span>${unit || 'a day'}</span></label></li>`).join('')}
        ${(S.myGoals || []).map((g, i) => `<li class="mine">
          <span class="gs-show">${ic(g.kind === 'tick' ? 'check' : 'target')}${inp(k, S, `myGoals.${i}.name`, 'placeholder="Goal name" aria-label="Goal name"')}</span>
          <select ${bind(k, `myGoals.${i}.kind`)} data-change="goal-kind" aria-label="Type"><option value="tick" ${g.kind === 'tick' ? 'selected' : ''}>Tick when done</option><option value="number" ${g.kind === 'number' ? 'selected' : ''}>Count towards a goal</option></select>
          ${g.kind === 'number' ? `<label class="gs-goal">goal <input type="number" min="0" step="any" ${bind(k, `myGoals.${i}.goal`)} value="${v(S, `myGoals.${i}.goal`)}" aria-label="Goal"> ${inp(k, S, `myGoals.${i}.unit`, 'class="gs-unit" placeholder="unit" aria-label="Unit"')}</label>` : ''}
          <button class="x" data-act="goal-del" data-i="${i}" aria-label="Remove goal">×</button></li>`).join('')}
      </ul>
      <input class="add-line" id="addGoal" placeholder="+ add a daily goal (skincare, journaling, 10 min meditation…)" data-enter="goal-add" aria-label="Add a daily goal">
      <div class="board-actions">
        <a class="btn" href="#/">${ic('book')}See the cover</a>
        <button class="btn" data-act="export">${ic('download')}Download a backup</button>
        <button class="btn ghost" data-act="signout">Sign out</button>
        ${DEMO ? '<span class="pill">Demo mode: saved in this browser only</span>' : `<span class="pill">Signed in as ${esc(user.email || '')}</span>`}
      </div>
    </section>`,
  };
};

// ---------- stickers & sticky notes ----------
async function renderDecor(key) {
  const D = await load(`decor-${key}`, { items: [] });
  const layer = $('#decor');
  if (!layer) return;
  current.decorKey = key;
  layer.innerHTML = D.items.map(decorHtml).join('');
  fillImages(layer);
}
function decorHtml(it) {
  const pos = `left:${it.x}%;top:${it.y}%;--r:${it.r}deg;--k:${it.k || 1}`;
  const x = `<button class="dec-x" data-act="dec-del" data-id="${it.id}" aria-label="Remove">×</button>`;
  if (it.kind === 'note') return `<div class="dec dec-note" data-id="${it.id}" style="${pos};--c:${it.c}"><span class="grip" aria-hidden="true"></span><textarea data-dec="${it.id}" placeholder="Note…" aria-label="Sticky note">${esc(it.v)}</textarea>${x}</div>`;
  if (it.kind === 'word') return `<div class="dec dec-word ${it.s}" data-id="${it.id}" style="${pos}">${esc(it.v)}${x}</div>`;
  if (it.kind === 'photo') return `<div class="dec dec-photo ${it.frame || 'polaroid'}" data-id="${it.id}" style="${pos};--w:${it.w || 150}px"><img data-img="${it.img}" alt="" draggable="false">${x}</div>`;
  if (it.kind === 'foil') return `<div class="dec dec-foil" data-id="${it.id}" style="${pos}">${ctx.foilSvg(it.v)}${x}</div>`;
  return `<div class="dec dec-emoji" data-id="${it.id}" style="${pos}">${it.v}${x}</div>`;
}
async function addDecor(item) {
  const layer = $('#decor');
  if (!layer || !current.decorKey) { toast('Stickers work on planner pages (not the vision board or settings).'); return; }
  const key = `decor-${current.decorKey}`;
  const D = await load(key, { items: [] });
  const rect = layer.getBoundingClientRect();
  const y = Math.min(92, Math.max(2, ((innerHeight * (0.35 + Math.random() * 0.3) - rect.top) / rect.height) * 100));
  const it = { id: newId(), x: +(15 + Math.random() * 65).toFixed(1), y: +y.toFixed(1), r: Math.round(Math.random() * 16 - 8), ...item };
  D.items.push(it);
  save(key);
  layer.insertAdjacentHTML('beforeend', decorHtml(it));
  if (!calm.matches) layer.lastElementChild.classList.add('stuck');
  fillImages(layer);
  if (matchMedia('(max-width: 999px)').matches) toggleDrawer(false);
}
function fillDrawer(tab) {
  $$('.drawer-tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
  const body = $('#drawerBody');
  if (tab === 'foil') body.innerHTML = ctx.foilDrawer();
  else if (tab === 'emoji') body.innerHTML = `<div class="sticker-grid">${EMOJI_STICKERS.map((e) => `<button data-act="add-emoji" data-v="${e}">${e}</button>`).join('')}</div>`;
  else if (tab === 'words') body.innerHTML = `<div class="word-grid">${WORD_STICKERS.map(([w, s]) => `<button class="dec-word ${s}" data-act="add-word" data-v="${esc(w)}" data-s="${s}">${esc(w)}</button>`).join('')}</div>`;
  else if (tab === 'photos') body.innerHTML = `<p class="photo-pick-h">Pick a frame, then choose a photo.</p>
    <div class="photo-frames">${[['polaroid', 'Polaroid'], ['round', 'Circle'], ['taped', 'Taped'], ['plain', 'Plain']].map(([f, l], i) => `<label class="pf ${f}"><input type="radio" name="pframe" value="${f}" ${i ? '' : 'checked'}><span><i></i></span>${l}</label>`).join('')}</div>
    <label class="btn primary photo-up">${ic('image')}Choose a photo<input type="file" accept="image/*" data-change="add-photo" hidden></label>`;
  else body.innerHTML = `<div class="note-grid">${NOTE_COLORS.map((c) => `<button class="note-swatch" style="--c:${c}" data-act="add-note" data-c="${c}" aria-label="Add sticky note"></button>`).join('')}</div>`;
}
function toggleDrawer(force) {
  const d = $('#drawer');
  const open = force ?? d.hidden;
  d.hidden = !open;
  if (open) fillDrawer($('.drawer-tabs .on')?.dataset.tab || 'foil');
}

// Smaller, bigger, turn, front, back, remove: a little toolbar under the sticker you tapped.
function decTools(dec) {
  $('.dec-tools')?.remove();
  if (!dec?.classList.contains('sel')) return;
  const layer = $('#decor');
  layer.insertAdjacentHTML('beforeend', `<div class="dec-tools" role="toolbar" aria-label="Sticker tools">${[['small', 'Smaller'], ['big', 'Bigger'], ['turn', 'Turn'], ['front', 'Front'], ['back', 'Back'], ['del', 'Remove']].map(([d, l]) => `<button data-act="dec-tool" data-do="${d}" data-id="${dec.dataset.id}">${l}</button>`).join('')}</div>`);
  const bar = layer.lastElementChild, L = layer.getBoundingClientRect(), r = dec.getBoundingClientRect();
  const half = bar.offsetWidth / 2;
  bar.style.left = `${Math.min(L.width - half - 4, Math.max(half + 4, r.left - L.left + r.width / 2))}px`;
  const below = r.bottom - L.top + 12;
  bar.style.top = `${below + bar.offsetHeight > L.height ? r.top - L.top - bar.offsetHeight - 12 : below}px`;
}
let drag = null;
document.addEventListener('pointerdown', (e) => { if (!e.target.closest('.dec, .dec-tools')) { $$('.dec.sel').forEach((d) => d.classList.remove('sel')); decTools(null); } });
document.addEventListener('pointerdown', (e) => {
  const dec = e.target.closest('.dec');
  if (!dec || e.target.closest('.dec-x') || e.target.tagName === 'TEXTAREA') return;
  const rect = $('#decor').getBoundingClientRect();
  drag = { dec, rect, sx: e.clientX, sy: e.clientY, ox: parseFloat(dec.style.left), oy: parseFloat(dec.style.top), moved: false };
  dec.setPointerCapture(e.pointerId);
  e.preventDefault();
});
document.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
  if (!drag.moved && Math.abs(dx) + Math.abs(dy) > 4) { drag.moved = true; $('.dec-tools')?.remove(); }
  drag.dec.style.left = `${Math.min(97, Math.max(0, drag.ox + (dx / drag.rect.width) * 100))}%`;
  drag.dec.style.top = `${Math.min(99, Math.max(0, drag.oy + (dy / drag.rect.height) * 100))}%`;
});
document.addEventListener('pointerup', async () => {
  if (!drag) return;
  const { dec, moved } = drag;
  drag = null;
  if (!moved) { $$('.dec.sel').forEach((d) => d !== dec && d.classList.remove('sel')); dec.classList.toggle('sel'); decTools(dec); return; }
  decTools(dec);
  const key = `decor-${current.decorKey}`;
  const D = await load(key, { items: [] });
  const it = D.items.find((x) => x.id === dec.dataset.id);
  if (it) { it.x = +parseFloat(dec.style.left).toFixed(1); it.y = +parseFloat(dec.style.top).toFixed(1); save(key); }
});

// ---------- actions ----------
let wsFirst = null;
const ACT = {
  ...ACT_EXTRA,
  async signin() {
    authError = '';
    if (DEMO) { user = { uid: 'demo', email: 'demo' }; isAdmin = true; await afterSignIn(); return; }
    try { await fb.au.signInWithPopup(fb.auth, new fb.au.GoogleAuthProvider()); } catch (err) {
      if (!['auth/popup-closed-by-user', 'auth/cancelled-popup-request'].includes(err.code)) { console.error(err); toast('Sign-in failed. Please try again.'); }
    }
  },
  async signout() {
    if (timers.size) { toast('Still saving, try again in a second.'); return; }
    location.hash = '#/';
    await devKeys.del(user?.uid);
    dk = null;
    vaultState = null;
    if (DEMO) { user = null; S = null; cache.clear(); showSignin(); return; }
    await fb.au.signOut(fb.auth);
  },
  menu() {
    const open = !document.body.classList.contains('menu-open');
    document.body.classList.toggle('menu-open', open);
    $('#scrim').hidden = !open;
  },
  'open-book'() {
    const b = $('#book');
    b?.classList.toggle('open');
    const msg = $('#coverMsg');
    if (msg) msg.textContent = b?.classList.contains('open') ? 'Welcome back' : 'Tap the cover to open it';
  },
  stickers() { toggleDrawer(); },
  'drawer-tab'(el) { fillDrawer(el.dataset.tab); },
  'add-foil'(el) { addDecor({ kind: 'foil', v: el.dataset.v }); },
  async 'dec-tool'(el) {
    const dec = $(`.dec[data-id="${el.dataset.id}"]`);
    const key = `decor-${current.decorKey}`;
    const D = await load(key, { items: [] });
    const i = D.items.findIndex((x) => x.id === el.dataset.id);
    if (i < 0 || !dec) return;
    const it = D.items[i], what = el.dataset.do;
    if (what === 'del') { D.items.splice(i, 1); dec.remove(); decTools(null); save(key); return; }
    if (what === 'small' || what === 'big') it.k = +Math.min(3, Math.max(0.5, (it.k || 1) * (what === 'big' ? 1.2 : 1 / 1.2))).toFixed(2);
    if (what === 'turn') it.r = (it.r + 15) % 360;
    if (what === 'front') { D.items.splice(i, 1); D.items.push(it); $$('.dec').at(-1).after(dec); }
    if (what === 'back') { D.items.splice(i, 1); D.items.unshift(it); $('#decor').prepend(dec); }
    dec.style.setProperty('--k', it.k || 1); dec.style.setProperty('--r', `${it.r}deg`);
    save(key);
    decTools(dec);
  },
  'add-emoji'(el) { addDecor({ kind: 'emoji', v: el.dataset.v }); },
  'add-word'(el) { addDecor({ kind: 'word', v: el.dataset.v, s: el.dataset.s }); },
  'add-note'(el) { addDecor({ kind: 'note', v: '', c: el.dataset.c }); },
  async 'add-photo'(el) {
    const file = el.files?.[0]; if (!file) return;
    if (!current.decorKey) { toast('Photos work on planner pages (not the vision board or settings).'); return; }
    toast('Adding your photo…');
    const { id } = await saveImage(file, 600);
    await addDecor({ kind: 'photo', img: id, frame: $('input[name=pframe]:checked')?.value || 'polaroid', w: 150 });
    el.value = '';
  },
  async 'dec-del'(el) {
    const key = `decor-${current.decorKey}`;
    const D = await load(key, { items: [] });
    D.items = D.items.filter((x) => x.id !== el.dataset.id);
    save(key);
    el.closest('.dec').remove();
    decTools(null);
  },
  async water(el) {
    const m = Number(el.dataset.m), d = el.dataset.d, n = Number(el.dataset.n);
    const M = await loadMonth(S.year, m);
    const cur = Number(M.track.water[d] || 0);
    M.track.water[d] = cur === n ? n - 1 : n;
    save(mKey(S.year, m));
    $$('.glass').forEach((g, i) => g.classList.toggle('full', i < M.track.water[d]));
    const o = $('#waterN'); if (o) o.textContent = M.track.water[d];
    if (M.track.water[d] === Number((S.goals || {}).water || 8) && cur < M.track.water[d]) toast('Water goal reached. Nicely done!');
  },
  'goal-add'(el) {
    const name = el.value.trim(); if (!name) return;
    (S.myGoals ??= []).push({ id: `g-${newId()}`, name, kind: 'tick', goal: '', unit: '' });
    save('settings');
    rerender('#addGoal');
  },
  'goal-del'(el) {
    const g = S.myGoals[el.dataset.i];
    if (!confirm(`Remove "${g.name}"? What you've logged stays saved, but it won't show any more.`)) return;
    S.myGoals.splice(el.dataset.i, 1);
    save('settings');
    rerender();
  },
  'goal-kind'() { rerender(); },
  'goal-show'(el) {
    const set = new Set(S.hideMetrics || []);
    if (el.checked) set.delete(el.dataset.id); else set.add(el.dataset.id);
    S.hideMetrics = [...set];
    save('settings');
    el.closest('li').classList.toggle('off', !el.checked);
  },
  async 'goal-tick'(el) {
    const m = Number(el.dataset.m), { d, id } = el.dataset;
    const M = await loadMonth(S.year, m);
    M.track[id] ??= {};
    if (M.track[id][d]) delete M.track[id][d]; else M.track[id][d] = 1;
    save(mKey(S.year, m));
    const on = !!M.track[id][d];
    el.classList.toggle('on', on); el.setAttribute('aria-pressed', on);
    el.querySelector('span').textContent = on ? 'Done' : 'Not yet';
    if (on && !calm.matches) el.animate([{ transform: 'scale(1.15)' }, { transform: 'none' }], 250);
  },
  async 'day-mood'(el) {
    const M = await loadMonth(S.year, Number(el.dataset.m));
    const d = el.dataset.d;
    if (M.mood[d] === el.dataset.id) delete M.mood[d]; else M.mood[d] = el.dataset.id;
    save(mKey(S.year, Number(el.dataset.m)));
    $$('.brush', el.parentElement).forEach((b) => b.classList.toggle('on', M.mood[d] === b.dataset.id));
  },
  'add-todo'(el) {
    const t = el.value.trim();
    if (!t) return;
    const D = cache.get(el.dataset.k);
    D.daily[el.dataset.iso] ??= { todos: [], note: '' };
    D.daily[el.dataset.iso].todos ??= [];
    D.daily[el.dataset.iso].todos.push({ t, done: false });
    save(el.dataset.k);
    const box = el.closest('#dlgTasks');
    if (box) { box.innerHTML = todoList(el.dataset.k, D, el.dataset.iso); $(`#add-${el.dataset.iso}`, box).focus(); return; }
    rerender(`#add-${el.dataset.iso}`);
  },
  'star-todo'(el) {
    const D = cache.get(el.dataset.k);
    const list = D.daily[el.dataset.iso].todos;
    const task = list[el.dataset.i];
    if (!task) return;
    if (task.star) delete task.star;
    else if (!starTask(list, task)) return;
    save(el.dataset.k);
    const box = el.closest('#dlgTasks');
    if (box) { box.innerHTML = todoList(el.dataset.k, D, el.dataset.iso); return; }
    rerender();
  },
  // Starring a task left over from an earlier day brings it here and into the Top 3.
  async 'carry-star'(el) {
    const moved = await carryTask(el.dataset, el.dataset.to);
    if (moved && starTask(moved.list, moved.copy)) save(moved.tk);
    rerender();
  },
  async carry(el) { await carryTask(el.dataset, el.dataset.to); rerender(); },
  async 'carry-all'(el) {
    const btns = $$('[data-act="carry"]');
    for (const b of btns) await carryTask(b.dataset, el.dataset.to);
    toast(`${btns.length} task${btns.length === 1 ? '' : 's'} moved over.`);
    rerender();
  },
  'carry-done'(el) { const task = cache.get(el.dataset.k)?.daily[el.dataset.iso]?.todos[el.dataset.i]; if (task) { task.done = true; save(el.dataset.k); } rerender(); },
  'carry-drop'(el) { const task = cache.get(el.dataset.k)?.daily[el.dataset.iso]?.todos[el.dataset.i]; if (task) { task.dropped = true; delete task.star; save(el.dataset.k); } toast('Let go. It stays on its old day, crossed out.'); rerender(); },
  'del-todo'(el) {
    const D = cache.get(el.dataset.k);
    D.daily[el.dataset.iso].todos.splice(el.dataset.i, 1);
    save(el.dataset.k);
    const box = el.closest('#dlgTasks');
    if (box) { box.innerHTML = todoList(el.dataset.k, D, el.dataset.iso); return; }
    rerender();
  },
  brush(el) { brush = el.dataset.id; $$('.brush').forEach((b) => { b.classList.toggle('on', b === el); b.setAttribute('aria-checked', b === el); }); },
  async paint(el) {
    const m = monthFromHash();
    const M = await loadMonth(S.year, m);
    if (brush) M.mood[el.dataset.d] = brush; else delete M.mood[el.dataset.d];
    save(mKey(S.year, m));
    rerender();
  },
  'cat-other'(el) {
    const box = el.closest('.day-spend, .expense-form');
    const other = box && $('.dsx-other, #exOther', box);
    if (!other) return;
    other.hidden = el.value !== 'other';
    if (!other.hidden) other.focus();
  },
  // Works from the Money page (#exItem…) and from a day page (.day-spend box for that date).
  async 'add-expense'(el) {
    const box = el?.closest?.('.day-spend');
    const m = box ? Number(box.dataset.m) : monthFromHash();
    const M = await loadMonth(S.year, m);
    const itemEl = box ? $('.dsx-item', box) : $('#exItem');
    const amtEl = box ? $('.dsx-amt', box) : $('#exAmt');
    const item = itemEl.value.trim();
    const amt = Number(amtEl.value);
    if (!item || !(amt > 0)) { toast('Add what it was for and an amount.'); (itemEl.value ? amtEl : itemEl).focus(); return; }
    const day = box ? Number(box.dataset.d) : Number($('#exDay').value);
    const cat = box ? $('.dsx-cat', box).value : $('#exCat').value;
    const catName = cat === 'other' ? (box ? $('.dsx-other', box) : $('#exOther')).value.trim() : '';
    M.budget.items.push({ id: newId(), d: day, item, cat, ...(catName ? { catName } : {}), amt });
    save(mKey(S.year, m));
    await rerender(box ? '.day-spend .dsx-item' : '#exItem');
  },
  async 'del-expense'(el) {
    const m = el.dataset.m !== undefined ? Number(el.dataset.m) : monthFromHash();
    const M = await loadMonth(S.year, m);
    M.budget.items.splice(el.dataset.i, 1);
    save(mKey(S.year, m));
    rerender();
  },
  async met(el) {
    const m = monthFromHash();
    const M = await loadMonth(S.year, m);
    M.budget.met = M.budget.met === el.dataset.v ? '' : el.dataset.v;
    save(mKey(S.year, m));
    $$('.yesno button').forEach((b) => { b.classList.toggle('on', b.dataset.v === M.budget.met); b.setAttribute('aria-checked', b.dataset.v === M.budget.met); });
  },
  async rate(el) {
    const m = monthFromHash();
    const M = await loadMonth(S.year, m);
    M.review.rating = Number(el.dataset.v) === M.review.rating ? 0 : Number(el.dataset.v);
    save(mKey(S.year, m));
    $$('.stars button').forEach((b) => b.classList.toggle('on', Number(b.dataset.v) <= M.review.rating));
  },
  async 'add-keydate'() {
    const date = $('#kdDate').value, label = $('#kdLabel').value.trim();
    if (!date || !label) { toast('Pick a date and write what it is.'); return; }
    const Y = await loadYear();
    Y.keyDates.push({ date: date.slice(5), label });
    save(yKey());
    rerender('#kdLabel');
  },
  async 'del-keydate'(el) { const Y = await loadYear(); Y.keyDates.splice(el.dataset.i, 1); save(yKey()); rerender(); },
  async 'goal-named'(el) { const id = el.dataset.p.split('.')[1], Y = await loadYear(); if (!el.value.trim()) delete Y.goals[id].from; save(yKey()); rerender(); },
  async 'add-step'(el) {
    const t = el.value.trim();
    if (!t) return;
    const Y = await loadYear();
    Y.goals[el.dataset.g].steps.push({ t, done: false });
    save(yKey());
    rerender(`#step-${el.dataset.g}`);
  },
  async 'del-step'(el) { const Y = await loadYear(); Y.goals[el.dataset.g].steps.splice(el.dataset.i, 1); save(yKey()); rerender(); },
  async 'add-list'(el) {
    const t = el.value.trim();
    if (!t) return;
    const Y = await loadYear();
    Y.lists[el.dataset.l].push({ t, done: false });
    save(yKey());
    rerender(`#add-${el.dataset.l}`);
  },
  async 'del-list'(el) { const Y = await loadYear(); Y.lists[el.dataset.l].splice(el.dataset.i, 1); save(yKey()); rerender(); },
  async 'shuffle-aff'() {
    const Me = await loadMe();
    const list = Me.affirm.filter((a) => a.trim());
    const el = $('#affPick');
    if (!list.length) { toast('Write a few affirmations first.'); return; }
    const others = list.filter((a) => a !== el.textContent);
    el.textContent = (others.length ? others : list)[Math.floor(Math.random() * (others.length || list.length))];
  },
  async ws(el) {
    const i = Number(el.dataset.i);
    if (wsFirst === null) { wsFirst = i; el.classList.add('pick'); return; }
    const a = wsFirst;
    wsFirst = null;
    const P = wordSearch(S.year);
    const word = Object.keys(P.pos).find((w) => { const p = P.pos[w]; return (p[0] === a && p.at(-1) === i) || (p[0] === i && p.at(-1) === a); });
    const Me = await loadMe();
    if (word && !Me.found.includes(word)) {
      Me.found.push(word);
      save(meKey());
      toast(`You found ${word}!`);
      rerender();
    } else {
      $$('.ws-cell.pick').forEach((c) => c.classList.remove('pick'));
      if (!word) el.animate([{ transform: 'translateX(-3px)' }, { transform: 'translateX(3px)' }, { transform: 'none' }], 200);
    }
  },
  async 'ws-reset'() { const Me = await loadMe(); Me.found = []; save(meKey()); rerender(); },
  async 'add-photos'(el) {
    const V = await loadVision();
    const files = [...el.files];
    if (!files.length) return;
    toast(`Adding ${files.length} photo${files.length > 1 ? 's' : ''}…`);
    let z = Math.max(0, ...V.items.map((x) => x.z || 0));
    for (const file of files) {
      try {
        const { data, ar } = await shrinkImage(file);
        const id = newId();
        cache.set(`img-${id}`, { data });
        await store.set(`img-${id}`, { data });
        V.items.push({ id, ar: +ar.toFixed(4), x: +(25 + Math.random() * 50).toFixed(1), y: +(25 + Math.random() * 50).toFixed(1), w: ar > 1.2 ? 22 : 28, r: Math.round(Math.random() * 12 - 6), z: ++z, frame: 'polaroid' });
      } catch (err) { console.error(err); toast(`Couldn't add ${file.name}.`); }
    }
    save(vKey());
    rerender();
  },
  async 'vb-bg'(el) { const V = await loadVision(); V.bg = el.dataset.v; save(vKey()); rerender(); },
  async 'vb-shape'(el) { const V = await loadVision(); V.shape = el.dataset.v; save(vKey()); rerender(); },
  async 'vb-frame'(el) {
    const V = await loadVision();
    const it = V.items.find((x) => x.id === el.closest('.vb-item').dataset.vb);
    it.frame = VB_FRAMES[(VB_FRAMES.indexOf(it.frame) + 1) % VB_FRAMES.length];
    save(vKey());
    rerender();
  },
  async 'vb-front'(el) {
    const V = await loadVision();
    const it = V.items.find((x) => x.id === el.closest('.vb-item').dataset.vb);
    it.z = Math.max(...V.items.map((x) => x.z || 0)) + 1;
    el.closest('.vb-item').style.zIndex = it.z;
    save(vKey());
  },
  async 'vb-back'(el) {
    const V = await loadVision();
    const it = V.items.find((x) => x.id === el.closest('.vb-item').dataset.vb);
    V.items.forEach((x) => { x.z = (x.z || 0) + 1; });
    it.z = 0;
    $$('#vb .vb-item').forEach((n) => { n.style.zIndex = V.items.find((x) => x.id === n.dataset.vb).z; });
    save(vKey());
  },
  async 'vb-del'(el) {
    if (!confirm('Remove this photo from your vision board?')) return;
    const V = await loadVision();
    const id = el.closest('.vb-item').dataset.vb;
    V.items = V.items.filter((x) => x.id !== id);
    save(vKey());
    cache.delete(`img-${id}`);
    store.remove(`img-${id}`).catch(console.error);
    vbSel = null;
    rerender();
  },
  'vb-export'() { if (!cache.get(vKey())?.items.length) { toast('Add some photos first.'); return; } exportBoard(); },
  async 'add-page'() {
    const N = await load('notebook', { pages: [] });
    const p = { id: newId(), title: '', body: '', style: 'lined' };
    N.pages.push(p);
    save('notebook');
    location.hash = `#/notes/${p.id}`;
  },
  async 'del-page'(el) {
    const N = await load('notebook', { pages: [] });
    if (!confirm('Delete this notes page? This cannot be undone.')) return;
    N.pages.splice(el.dataset.i, 1);
    save('notebook');
    location.hash = '#/notes';
    render();
  },
  async paper(el) { const N = await load('notebook', { pages: [] }); N.pages[el.dataset.i].style = el.dataset.s; save('notebook'); rerender(); },
  async export() {
    const data = await store.all();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }));
    a.download = `planner-backup-${iso(new Date())}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  },
};

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el || !ACT[el.dataset.act]) return;
  e.preventDefault();
  ACT[el.dataset.act](el, e);
});
document.addEventListener('keydown', (e) => {
  const el = e.target;
  if (e.key === 'Enter' && el.dataset?.enter && !e.isComposing) { e.preventDefault(); ACT[el.dataset.enter](el); }
  if ((e.key === 'Enter' || e.key === ' ') && el.dataset?.act === 'open-book') { e.preventDefault(); ACT['open-book'](); }
  if (e.key === 'Escape') { if (!$('#drawer').hidden) toggleDrawer(false); if (document.body.classList.contains('menu-open')) ACT.menu(); }
});
document.addEventListener('change', (e) => { const el = e.target; if (el.dataset?.change) ACT[el.dataset.change](el); });
document.addEventListener('input', async (e) => {
  const el = e.target;
  if (el.dataset?.dec) {
    const key = `decor-${current.decorKey}`;
    const D = await load(key, { items: [] });
    const it = D.items.find((x) => x.id === el.dataset.dec);
    if (it) { it.v = el.value; save(key); }
    return;
  }
  if (!el.dataset?.p) return;
  const obj = cache.get(el.dataset.k);
  if (!obj) return;
  let val = el.type === 'checkbox' ? el.checked : el.value;
  if (el.type === 'number') val = el.value === '' ? '' : Number(el.value);
  if (el.dataset.num === 'true') val = Number(el.value);
  if (el.dataset.lines) val = el.value.split('\n').map((s) => s.trim()).filter(Boolean);
  setPath(obj, el.dataset.p, val);
  save(el.dataset.k);
  if (el.type === 'checkbox') el.closest('li')?.classList.toggle('done', el.checked);
  // Keep other fields bound to the same value in step (e.g. a task shown in both Top 3 and Tasks).
  $$(`[data-k="${el.dataset.k}"][data-p="${el.dataset.p}"]`).forEach((o) => {
    if (o === el) return;
    if (o.type === 'checkbox') { o.checked = el.checked; o.closest('li')?.classList.toggle('done', el.checked); }
    else if (['INPUT', 'TEXTAREA', 'SELECT'].includes(o.tagName)) { if (o.value !== el.value) o.value = el.value; }
    else if (o.tagName !== 'BUTTON') o.textContent = el.value;
  });
  if (el.dataset.out) { const o = $(el.dataset.out); if (o) o.textContent = el.value; }
  if (el.dataset.bar) { const b = $(el.dataset.bar); if (b) b.style.width = `${Math.min(100, (Number(el.value) / Number(el.dataset.max || 1)) * 100)}%`; }
  if (el.dataset.k === 'settings' && ['title', 'year'].includes(el.dataset.p)) {
    const crumbs = $('#crumbs').innerHTML;
    buildMenu();
    markNav(location.hash.split('/')[1] || '', crumbs);
    if (el.dataset.p === 'year') toast('Updated. Your pages now follow this setting.');
  }
  current.update?.(el);
});

// ---------- start ----------
async function afterSignIn() {
  showSignin();
  try {
    if (!(await ensureKey())) return;
    S = await load('settings', DEFAULT_SETTINGS);
    // A new person's planner greets them by their Google name.
    if (!S.owner && user.displayName) { S.owner = user.displayName; save('settings'); }
  } catch (err) {
    console.error(err);
    if (err.code === 'permission-denied') {
      authError = 'This Google account does not have access to this planner.';
      if (!DEMO) await fb.au.signOut(fb.auth);
      return;
    }
    // Only a connection problem: keep the person signed in and try again shortly.
    authError = 'Could not open your planner. Trying again...';
    const who = user;
    user = null;
    showSignin();
    if (!DEMO) retryTimer = setTimeout(() => { if (fb.auth.currentUser && fb.auth.currentUser.uid === who?.uid) onUser(fb.auth.currentUser); }, 4000);
    return;
  }
  buildMenu();
  render();
}

async function boot() {
  showSignin();
  if (DEMO || !CONFIGURED) return;
  try { await initFirebase(); } catch (err) { console.error(err); authReady = true; authError = 'Could not reach the planner. Check your internet connection.'; showSignin(); return; }
  fb.au.onAuthStateChanged(fb.auth, onUser);
  // If the invite check could not run (no connection yet), try again once the phone is back online.
  addEventListener('online', () => { if (!user && fb.auth.currentUser) onUser(fb.auth.currentUser); });
}
let retryTimer = 0;
async function onUser(u) {
  authReady = true;
  dk = null;
  vaultState = null;
  clearTimeout(retryTimer);
  S = null;
  cache.clear();
  isAdmin = !!u && ADMINS.includes(normEmail(u.email));
  if (u && !isAdmin) {
    let invited = false;
    try { invited = u.emailVerified && await access.check(u); } catch (err) {
      console.error(err);
      // A failed check is not the same as "not invited". An installed app often opens before the
      // phone is online, so stay signed in and try again instead of signing the person out.
      if (err?.code !== 'permission-denied') {
        user = null;
        authError = 'Could not reach your planner. Trying again...';
        showSignin();
        retryTimer = setTimeout(() => { if (fb.auth.currentUser?.uid === u.uid) onUser(fb.auth.currentUser); }, 4000);
        return;
      }
    }
    if (!invited) {
      user = null;
      authError = `${u.email} hasn't been invited to this planner. Ask the admin to add this email.`;
      await fb.au.signOut(fb.auth);
      return;
    }
  }
  user = u;
  if (u) { authError = ''; afterSignIn(); } else showSignin();
}
// ---------- modules: each chapter's newer pages live in ./modules ----------
const ctx = {
  ROUTES, ACT, HOOKS, PAGE, CHAPTERS, METRICS, MONTHS, MON_SHORT, MON_TINY, DAY_NAMES, DAY_SHORT, HOURS, fmtHour, MOODS, CATS, MONTH_THEMES, DEFAULT_SETTINGS, C,
  $, $$, esc, ic, newId, pad, wavyPath, scallopCircle, monthArt, helloArt,
  load, save, store, cache, timers, loadMonth, loadYear, loadMe, mKey, yKey,
  iso, fromIso, daysIn, addDays, sameDay, short, startOfDay, weekStartOf, weekdayOrder, plannerToday, money, moodOf, iconOf, elapsedDays, holidayOf,
  dailyGoals, bind, v, inp, area, chk, lined, checkRows, pageHead, subtabs, toast, render, rerender, saveImage, fillImages, catLabel,
  fdcKey: cfg.fdcApiKey || '', cafeProject: cfg.cafeHoppingProject || '',
  get S() { return S; }, get user() { return user; }, get current() { return current; }, get isAdmin() { return isAdmin; },
  access, normEmail, DEMO,
  inYear: (d) => (d.getFullYear() < S.year ? new Date(S.year, 0, 1) : d),
};
await Promise.all(['beginning', 'life', 'meals', 'cafes', 'fun', 'memory', 'wrapped', 'motion', 'cycle', 'admin', 'wishlist', 'focus', 'schedule', 'compass'].map((name) => import(`./modules/${name}.js?v=87`).then((mod) => mod.default(ctx))));
if (DEMO) globalThis.plannerCtx = ctx; // for testing on localhost
boot();
