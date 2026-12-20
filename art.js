// Original artwork for the planner: wavy labels, 12 month covers, stickers.
// Everything is drawn here as SVG; nothing is copied from another planner.

export const C = {
  pink: '#D6246E', pink2: '#EE4C8F', pinkSoft: '#F7A8C4', blush: '#FBE3EC',
  cream: '#F7EBDD', green: '#1F3A33', green2: '#2E5248', sage: '#8DB3A0', rust: '#B8432F',
};

// A rounded rectangle whose edge ripples like the cover label.
export function wavyPath(w, h, { amp = 4, wave = 26, r = 18, inset = 2, x = 0, y = 0 } = {}) {
  const x0 = x + inset + amp, y0 = y + inset + amp, x1 = x + w - inset - amp, y1 = y + h - inset - amp;
  r = Math.min(r, (x1 - x0) / 2, (y1 - y0) / 2);
  const W = x1 - x0 - 2 * r, H = y1 - y0 - 2 * r, arc = (Math.PI * r) / 2;
  const P = 2 * W + 2 * H + 4 * arc;
  const corner = (cx, cy, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a), Math.cos(a), Math.sin(a)];
  const at = (s) => {
    if (s < W) return [x0 + r + s, y0, 0, -1]; s -= W;
    if (s < arc) return corner(x1 - r, y0 + r, -Math.PI / 2 + s / r); s -= arc;
    if (s < H) return [x1, y0 + r + s, 1, 0]; s -= H;
    if (s < arc) return corner(x1 - r, y1 - r, s / r); s -= arc;
    if (s < W) return [x1 - r - s, y1, 0, 1]; s -= W;
    if (s < arc) return corner(x0 + r, y1 - r, Math.PI / 2 + s / r); s -= arc;
    if (s < H) return [x0, y1 - r - s, -1, 0]; s -= H;
    return corner(x0 + r, y0 + r, Math.PI + Math.min(s, arc) / r);
  };
  const n = Math.max(4, Math.round(P / wave));
  const steps = n * 10;
  let d = '';
  for (let i = 0; i < steps; i++) {
    const s = (i * P) / steps;
    const [px, py, nx, ny] = at(s);
    const o = amp * Math.sin((2 * Math.PI * n * s) / P);
    d += `${i ? 'L' : 'M'}${(px + nx * o).toFixed(1)} ${(py + ny * o).toFixed(1)}`;
  }
  return `${d}Z`;
}

// A scalloped circle (badges, the November card).
export function scallopCircle(cx, cy, r, bumps = 18, amp = 5) {
  let d = '';
  const steps = bumps * 12;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const rr = r + amp * Math.cos(a * bumps);
    d += `${i ? 'L' : 'M'}${(cx + rr * Math.cos(a)).toFixed(1)} ${(cy + rr * Math.sin(a)).toFixed(1)}`;
  }
  return `${d}Z`;
}

function rng(seed) {
  let s = seed * 9301 + 49297;
  return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
}
let uid = 0;
const nid = (p) => `${p}${(++uid).toString(36)}`;
const pattern = (id, w, h, body, rot = 0) => `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${w}" height="${h}"${rot ? ` patternTransform="rotate(${rot})"` : ''}>${body}</pattern>`;
const at = (x, y, s, r, body) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${body}</g>`;

// ---- motifs, drawn around (0,0) roughly 20 units wide ----
const star5 = (c) => {
  let p = '';
  for (let i = 0; i < 10; i++) { const r = i % 2 ? 4.2 : 10, a = (Math.PI / 5) * i - Math.PI / 2; p += `${(r * Math.cos(a)).toFixed(1)},${(r * Math.sin(a)).toFixed(1)} `; }
  return `<polygon points="${p}" fill="${c}"/>`;
};
const sparkle = (c) => `<path d="M0 -9 Q1 -1 9 0 Q1 1 0 9 Q-1 1 -9 0 Q-1 -1 0 -9Z" fill="${c}"/>`;
const snow = (c) => `<g stroke="${c}" stroke-width="1.8" stroke-linecap="round">${[0, 60, 120].map((a) => `<line x1="-9" x2="9" transform="rotate(${a})"/><line x1="5" y1="0" x2="8" y2="-3" transform="rotate(${a})"/><line x1="5" y1="0" x2="8" y2="3" transform="rotate(${a})"/>`).join('')}</g>`;
const flower = (petal, center, n = 5, len = 7) => `${Array.from({ length: n }, (_, i) => `<ellipse cy="${-len}" rx="${len * 0.62}" ry="${len}" fill="${petal}" transform="rotate(${(360 / n) * i})"/>`).join('')}<circle r="${len * 0.55}" fill="${center}"/>`;
const leaf = (c, v = 'rgba(255,255,255,.35)') => `<path d="M0 -12 C9 -5 9 5 0 12 C-9 5 -9 -5 0 -12Z" fill="${c}"/><path d="M0 -9 V12" stroke="${v}" stroke-width="1.1"/>`;
const heart = (c) => `<path d="M0 8 C-12 0 -10 -10 0 -4 C10 -10 12 0 0 8Z" fill="${c}"/>`;
const cloud = (c) => `<g fill="${c}"><circle cx="-8" cy="2" r="6"/><circle cx="0" cy="-3" r="8"/><circle cx="9" cy="2" r="6"/><rect x="-14" y="2" width="29" height="6" rx="3"/></g>`;
const drop = (c) => `<path d="M0 -9 C4 -3 6 0 6 3 A6 6 0 0 1 -6 3 C-6 0 -4 -3 0 -9Z" fill="${c}"/>`;
const mango = (c, l) => `<path d="M-2 -9 C8 -10 12 2 6 9 C1 13 -9 10 -9 2 C-9 -3 -6 -8 -2 -9Z" fill="${c}"/><path d="M-2 -9 C2 -16 9 -15 12 -12 C7 -10 2 -9 -2 -9Z" fill="${l}"/>`;
const shell = (c, l) => `<path d="M0 8 L-10 -2 A10 10 0 0 1 10 -2Z" fill="${c}"/>${[-6, -2, 2, 6].map((x) => `<line x1="0" y1="8" x2="${x}" y2="-9" stroke="${l}" stroke-width="1"/>`).join('')}`;
const starfish = (c) => { let p = ''; for (let i = 0; i < 10; i++) { const r = i % 2 ? 3.6 : 11, a = (Math.PI / 5) * i - Math.PI / 2; p += `${i ? 'L' : 'M'}${(r * Math.cos(a)).toFixed(1)} ${(r * Math.sin(a)).toFixed(1)}`; } return `<path d="${p}Z" fill="${c}" stroke="${c}" stroke-width="2.5" stroke-linejoin="round"/>`; };
const kite = (c1, c2) => `<path d="M0 -13 L9 -1 L0 13 L-9 -1Z" fill="${c1}"/><path d="M0 -13 L9 -1 L0 -1Z M0 13 L-9 -1 L0 -1Z" fill="${c2}"/><path d="M0 13 q5 6 0 10 q-5 4 0 9" fill="none" stroke="${c2}" stroke-width="1.2"/>`;
const diya = (bowl, flame) => `<path d="M-11 0 Q0 11 11 0Z" fill="${bowl}"/><path d="M-11 0 H11" stroke="${flame}" stroke-width="1.2"/><path d="M0 -1 C-4 -6 0 -12 0 -14 C2 -10 5 -6 0 -1Z" fill="${flame}"/>`;
const teacup = (c, s) => `<path d="M-9 -5 H7 V2 A8 8 0 0 1 -9 2Z" fill="${c}"/><path d="M7 -3 A4 4 0 0 1 7 4" fill="none" stroke="${c}" stroke-width="2"/><rect x="-12" y="9" width="22" height="2.5" rx="1.2" fill="${c}"/><path d="M-4 -8 q-2 -3 0 -6 M1 -8 q-2 -3 0 -6" stroke="${s}" stroke-width="1.2" fill="none"/>`;
const mushroom = (cap, stem) => `<path d="M-11 0 A11 10 0 0 1 11 0Z" fill="${cap}"/><rect x="-3.5" y="0" width="7" height="9" rx="2.5" fill="${stem}"/><circle cx="-4" cy="-5" r="1.8" fill="${stem}"/><circle cx="4" cy="-6" r="1.5" fill="${stem}"/>`;
const ornament = (c, cap) => `<line y1="-40" y2="-11" stroke="${cap}" stroke-width="1"/><rect x="-3" y="-13" width="6" height="4" rx="1" fill="${cap}"/><circle r="9" fill="${c}"/><path d="M-8 -2 Q0 3 8 -2" stroke="rgba(255,255,255,.6)" stroke-width="1.4" fill="none"/>`;
const burst = (c) => `<g stroke="${c}" stroke-width="1.6" stroke-linecap="round">${Array.from({ length: 10 }, (_, i) => `<line x1="0" y1="-5" x2="0" y2="-12" transform="rotate(${i * 36})"/>`).join('')}</g><circle r="2" fill="${c}"/>`;
const umbrella = (c, h) => `<path d="M-12 0 A12 11 0 0 1 12 0 Q9 -3 6 0 Q3 -3 0 0 Q-3 -3 -6 0 Q-9 -3 -12 0Z" fill="${c}"/><path d="M0 0 V10 a2.5 2.5 0 0 1 -5 0" fill="none" stroke="${h}" stroke-width="1.6"/>`;
const sun = (c) => `<circle r="7" fill="${c}"/><g stroke="${c}" stroke-width="2" stroke-linecap="round">${Array.from({ length: 8 }, (_, i) => `<line y1="-10" y2="-13" transform="rotate(${i * 45})"/>`).join('')}</g>`;
const butterfly = (c1, c2) => `<path d="M0 0 C-6 -12 -16 -10 -12 -2 C-14 4 -6 8 0 2Z M0 0 C6 -12 16 -10 12 -2 C14 4 6 8 0 2Z" fill="${c1}"/><circle cx="-8" cy="-4" r="1.8" fill="${c2}"/><circle cx="8" cy="-4" r="1.8" fill="${c2}"/><rect x="-1" y="-6" width="2" height="11" rx="1" fill="${c2}"/>`;

// Scatter motifs over the page while keeping the card area clear.
function scatter(seed, n, draw, { box = [70, 110, 230, 300], min = 0.7, max = 1.3, rot = 30 } = {}) {
  const r = rng(seed);
  let out = '';
  for (let i = 0, k = 0; i < n * 8 && k < n; i++) {
    const x = 8 + r() * 284, y = 8 + r() * 384;
    if (x > box[0] && x < box[2] && y > box[1] && y < box[3]) continue;
    out += at(x.toFixed(0), y.toFixed(0), (min + r() * (max - min)).toFixed(2), Math.round(r() * rot * 2 - rot), draw(k));
    k++;
  }
  return out;
}

// The words printed on each month's card.
function cardText(y, color, num, name, lines, word, wordColor = color, x = 150) {
  return `<g text-anchor="middle" fill="${color}">
    <text x="${x}" y="${y}" font-family="Inter, sans-serif" font-size="13" font-weight="700" letter-spacing="2">${num}</text>
    <text x="${x}" y="${y + 21}" font-family="Inter, sans-serif" font-size="${name.length > 8 ? 15 : name.length > 7 ? 17 : 20}" font-weight="800" letter-spacing="1">${name}</text>
    ${lines.map((l, i) => `<text x="${x}" y="${y + 42 + i * 13}" font-family="Inter, sans-serif" font-size="9.5" font-weight="500">${l}</text>`).join('')}
    ${word ? `<text x="${x}" y="${y + 50 + lines.length * 13 + 12}" font-family="Fraunces, Georgia, serif" font-style="italic" font-size="${word.length > 7 ? 14 : 18}" font-weight="600" fill="${wordColor}">“${word}”</text>` : ''}
  </g>`;
}

export const MONTH_THEMES = [
  { accent: '#D2416E', word: 'Fresh start', line: 'New pages. Same you, braver.' },
  { accent: '#E0245E', word: 'Love', line: 'Be gentle with yourself too.' },
  { accent: '#E26A2C', word: 'Grow', line: 'Small seeds, big colour.' },
  { accent: '#2346A0', word: 'Hope', line: 'Something good is on its way.' },
  { accent: '#C9572D', word: 'Joy', line: 'Make room for sweet things.' },
  { accent: '#1C7C7D', word: 'Flow', line: 'Go with it. Let it carry you.' },
  { accent: '#24513F', word: 'Slow down', line: 'Listen to the rain. Rest counts.' },
  { accent: '#E2742F', word: 'Freedom', line: 'Fly a little higher this month.' },
  { accent: '#C2562F', word: 'Reset', line: 'Clear the desk. Begin again.' },
  { accent: '#8E2A6E', word: 'Shine', line: 'Light the lamps, inside and out.' },
  { accent: '#2E5248', word: 'Gratitude', line: 'Count the small good things.' },
  { accent: '#B3243B', word: 'Celebrate', line: 'You made it. Be proud of you.' },
];

const NAMES = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];
const split = (s) => { const w = s.split(' '); const h = Math.ceil(w.length / 2); return [w.slice(0, h).join(' '), w.slice(h).join(' ')]; };

// Each month is its own composition: pattern, card shape, colours and motifs.
const ART = [
  // January: midnight sky, stars, snow and winter blooms
  (t) => {
    const blooms = (x, y, flip) => at(x, y, flip ? -1 : 1, 0, `
      ${at(-6, 20, 1.4, 40, leaf('#3F7D5A'))}${at(26, 10, 1.3, 70, leaf('#2F6B4C'))}${at(8, 36, 1.2, -10, leaf('#3F7D5A'))}
      ${at(0, 0, 1.6, 0, flower('#F07AAA', '#FCE38A', 6))}${at(24, -14, 1.1, 20, flower('#FFFFFF', '#F28B6B', 5))}
      ${at(-20, -6, 1, 10, flower('#F28B6B', '#FFF', 5))}${at(30, 26, 0.9, 0, flower('#F7A8C4', '#D6246E', 6))}`);
    return `<rect width="300" height="400" fill="#16233F"/>
      ${scatter(11, 16, (k) => (k % 3 ? star5('#F5C451') : snow('#E9EEF7')), { min: 0.5, max: 1 })}
      ${blooms(42, 52, false)}${blooms(258, 350, true)}
      <rect x="82" y="118" width="136" height="164" rx="6" fill="#EE4C8F"/>
      <rect x="82" y="248" width="136" height="34" fill="#FCEFC7"/>
      ${cardText(150, '#fff', '01', NAMES[0], split(t.line), '')}
      <text x="150" y="271" text-anchor="middle" font-family="Fraunces, serif" font-style="italic" font-weight="600" font-size="16" fill="#16233F">“${t.word}”</text>`;
  },
  // February: candy stripes, love letter in an envelope
  (t) => {
    const id = nid('st');
    return `<defs>${pattern(id, 36, 400, '<rect width="18" height="400" fill="#E0245E"/><rect x="18" width="18" height="400" fill="#F25C8F"/>')}</defs>
      <rect width="300" height="400" fill="url(#${id})"/>
      ${scatter(22, 12, () => heart('#FFD6E2'), { min: 0.5, max: 1.1 })}
      <rect x="92" y="96" width="116" height="124" rx="6" fill="#fff"/>
      ${at(108, 112, 0.6, 0, heart('#E0245E'))}
      ${cardText(132, '#2A2225', '02', NAMES[1], [], t.word, '#E0245E')}
      <path d="M70 196 H230 V292 H70Z" fill="#FCEFC7"/>
      <path d="M70 196 L150 246 L230 196" fill="#F6DFA8"/>
      <path d="M70 292 L132 240 M230 292 L168 240" stroke="#E9C985" stroke-width="2"/>
      ${at(150, 246, 1.3, 0, heart('#C2185B'))}
      <text x="150" y="282" text-anchor="middle" font-family="Fraunces, serif" font-style="italic" font-size="11" fill="#8a4a5a">${t.line}</text>`;
  },
  // March: Holi colours on an orange harlequin, a diamond card
  (t) => {
    const id = nid('hq');
    const splash = (x, y, c, s) => at(x, y, s, 0, `<g fill="${c}" opacity=".9"><circle r="16"/><circle cx="16" cy="-6" r="7"/><circle cx="-14" cy="10" r="6"/><circle cx="6" cy="18" r="4"/><circle cx="-18" cy="-12" r="3"/></g>`);
    return `<defs>${pattern(id, 40, 56, '<rect width="40" height="56" fill="#F58A3C"/><path d="M20 0 L40 28 L20 56 L0 28Z" fill="#F7A35C"/>')}</defs>
      <rect width="300" height="400" fill="url(#${id})"/>
      ${splash(40, 50, '#EC4D9A', 1.3)}${splash(262, 70, '#F9D648', 1.1)}${splash(36, 350, '#2FA37C', 1.2)}${splash(262, 342, '#4C7BE0', 1.2)}${splash(250, 210, '#EC4D9A', 0.6)}${splash(48, 200, '#4C7BE0', 0.5)}
      ${scatter(33, 9, (k) => leaf(k % 2 ? '#3F7D5A' : '#5E9E6E'), { min: 0.7, max: 1.1 })}
      <path d="M150 92 L246 200 L150 308 L54 200Z" fill="#C4502E" stroke="#FCEFC7" stroke-width="4"/>
      ${cardText(162, '#FCEFC7', '03', NAMES[2], split(t.line), t.word.toUpperCase(), '#FFE08A')}`;
  },
  // April: cobalt sky, rainbow and clouds behind a sun card
  (t) => {
    const rb = ['#F25C8F', '#F58A3C', '#F7D154', '#5CB88A', '#7EC3E6'];
    return `<rect width="300" height="400" fill="#2346A0"/>
      <g stroke="#3A5CB8" stroke-width="1.2">${Array.from({ length: 24 }, (_, i) => `<line x1="150" y1="200" x2="${150 + 400 * Math.cos((i * Math.PI) / 12)}" y2="${200 + 400 * Math.sin((i * Math.PI) / 12)}"/>`).join('')}</g>
      ${rb.map((c, i) => `<path d="M${30 + i * 12} 230 A${120 - i * 12} ${120 - i * 12} 0 0 1 ${270 - i * 12} 230" fill="none" stroke="${c}" stroke-width="12"/>`).join('')}
      ${at(55, 240, 2.2, 0, cloud('#fff'))}${at(250, 246, 2, 0, cloud('#fff'))}${at(70, 70, 1.4, 0, cloud('#DCE6FA'))}${at(236, 58, 1.1, 0, cloud('#DCE6FA'))}
      ${scatter(44, 14, () => drop('#9DB8F2'), { box: [20, 100, 280, 280], min: 0.5, max: 0.9, rot: 0 })}
      <circle cx="150" cy="210" r="70" fill="#F3C9A8"/>
      <circle cx="150" cy="210" r="62" fill="none" stroke="#E8A97F" stroke-dasharray="2 5" stroke-width="2"/>
      ${cardText(178, '#1B2F6E', '04', NAMES[3], split(t.line), t.word, '#C2185B')}`;
  },
  // May: lemon gingham, mangoes and daisies, coral arch card
  (t) => {
    const id = nid('gg');
    return `<defs>${pattern(id, 32, 32, '<rect width="32" height="32" fill="#FFFDF5"/><rect width="16" height="32" fill="#F7D154" opacity=".45"/><rect width="32" height="16" fill="#F7D154" opacity=".45"/>')}</defs>
      <rect width="300" height="400" fill="url(#${id})"/>
      ${scatter(55, 10, (k) => (k % 2 ? mango('#F5A623', '#3F8F4E') : flower('#fff', '#F5B700', 8, 6)), { min: 0.9, max: 1.5 })}
      <path d="M78 300 V170 A72 72 0 0 1 222 170 V300Z" fill="#F2785C" stroke="#fff" stroke-width="5"/>
      ${at(150, 128, 1.2, 0, sun('#FCE38A'))}
      ${cardText(168, '#FFF8EC', '05', NAMES[4], split(t.line), t.word.toUpperCase(), '#FCE38A')}
      ${at(60, 352, 1.8, -10, mango('#F5A623', '#3F8F4E'))}${at(246, 356, 1.6, 15, flower('#fff', '#F5B700', 8, 7))}`;
  },
  // June: teal sea, waves, shells and a sandy wavy card
  (t) => {
    const id = nid('wv');
    return `<defs>${pattern(id, 40, 22, '<rect width="40" height="22" fill="#1C7C7D"/><path d="M0 14 q10 -10 20 0 t20 0" fill="none" stroke="#3FA3A0" stroke-width="2.4"/>')}</defs>
      <rect width="300" height="400" fill="url(#${id})"/>
      ${at(252, 46, 2.2, 0, sun('#F7D154'))}
      ${scatter(66, 12, (k) => (k % 3 === 0 ? starfish('#F28B6B') : k % 3 === 1 ? shell('#F6E3C6', '#D6B98E') : sparkle('#BFEAE3')), { min: 0.7, max: 1.3 })}
      <path d="${wavyPath(170, 200, { amp: 5, wave: 22, r: 26, x: 65, y: 100 })}" fill="#F6E3C6" stroke="#fff" stroke-width="4"/>
      ${cardText(152, '#155E5F', '06', NAMES[5], split(t.line), t.word.toUpperCase(), '#E2553A')}`;
  },
  // July: monsoon green, rain and big leaves, mustard umbrella card
  (t) => {
    const id = nid('rn');
    return `<defs>${pattern(id, 18, 26, '<rect width="18" height="26" fill="#24513F"/><line x1="12" y1="4" x2="8" y2="14" stroke="#4E8A6E" stroke-width="1.6" stroke-linecap="round"/>')}</defs>
      <rect width="300" height="400" fill="url(#${id})"/>
      ${at(30, 40, 4, 140, leaf('#3F8F5E'))}${at(280, 60, 3.4, -130, leaf('#5EAE7A'))}${at(20, 370, 3.6, 30, leaf('#5EAE7A'))}${at(286, 360, 4, -30, leaf('#3F8F5E'))}${at(60, 330, 2.4, 70, leaf('#2F7A4C'))}
      <rect x="76" y="110" width="148" height="190" rx="74" fill="#F2B84B"/>
      ${at(150, 150, 1.6, 0, umbrella('#E2553A', '#24513F'))}
      ${cardText(186, '#24513F', '07', NAMES[6], split(t.line), t.word.toUpperCase(), '#C2185B')}
      ${scatter(77, 10, () => drop('#BFE3CF'), { min: 0.4, max: 0.7, rot: 0 })}`;
  },
  // August: peach sky full of kites, kite-shaped card
  (t) => {
    const cols = [['#F25C8F', '#C2185B'], ['#F7D154', '#E2742F'], ['#3FA3A0', '#1C7C7D'], ['#7EC3E6', '#2346A0'], ['#fff', '#E2742F']];
    return `<defs><linearGradient id="${t.g = nid('sky')}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE3CC"/><stop offset="1" stop-color="#FFB38A"/></linearGradient></defs>
      <rect width="300" height="400" fill="url(#${t.g})"/>
      ${at(60, 70, 1.8, 0, cloud('#fff'))}${at(244, 300, 2, 0, cloud('#FFF3E8'))}
      ${scatter(88, 9, (k) => kite(...cols[k % cols.length]), { min: 0.9, max: 1.5, rot: 25 })}
      <path d="M150 70 L242 200 L150 330 L58 200Z" fill="#fff" stroke="#E2742F" stroke-width="5"/>
      <path d="M150 70 V330 M58 200 H242" stroke="#FCE1CF" stroke-width="2"/>
      ${cardText(162, '#8A3A12', '08', NAMES[7], split(t.line), t.word.toUpperCase(), '#C2185B')}
      <path d="M150 330 q12 14 0 26 q-12 12 0 26" fill="none" stroke="#E2742F" stroke-width="2"/>`;
  },
  // September: mustard checks, falling leaves, postage-stamp card
  (t) => {
    const id = nid('ck');
    const leaves = ['#C2562F', '#E2742F', '#8C4A2F', '#D9A441'];
    let perf = '';
    for (let x = 84; x <= 216; x += 12) perf += `<circle cx="${x}" cy="106" r="4" fill="#FFF8EC"/><circle cx="${x}" cy="294" r="4" fill="#FFF8EC"/>`;
    for (let y = 118; y <= 282; y += 12) perf += `<circle cx="78" cy="${y}" r="4" fill="#FFF8EC"/><circle cx="222" cy="${y}" r="4" fill="#FFF8EC"/>`;
    return `<defs>${pattern(id, 40, 40, '<rect width="40" height="40" fill="#FFF8EC"/><rect width="20" height="20" fill="#E9B949"/><rect x="20" y="20" width="20" height="20" fill="#E9B949"/>')}</defs>
      <rect width="300" height="400" fill="url(#${id})"/>
      ${scatter(99, 16, (k) => leaf(leaves[k % 4]), { min: 0.8, max: 1.4, rot: 80 })}
      <rect x="78" y="106" width="144" height="188" fill="#E2553A"/>${perf}
      <rect x="90" y="118" width="120" height="164" fill="none" stroke="#FCE1CF" stroke-width="1.5" stroke-dasharray="4 3"/>
      ${cardText(166, '#FFF8EC', '09', NAMES[8], split(t.line), t.word.toUpperCase(), '#FCE38A')}`;
  },
  // October: plum night, rangoli corners, string lights and diyas
  (t) => {
    const rangoli = (x, y) => at(x, y, 1, 0, `${[0, 1, 2].map((i) => Array.from({ length: 8 + i * 4 }, (_, k) => `<ellipse cy="${-(12 + i * 14)}" rx="${5 + i}" ry="${8 + i * 2}" fill="${['#F25C8F', '#F7D154', '#3FA3A0'][i]}" transform="rotate(${(360 / (8 + i * 4)) * k})"/>`).join('')).reverse().join('')}<circle r="10" fill="#fff"/>`);
    let lights = '';
    for (let i = 0; i <= 12; i++) { const x = i * 25, y = 26 + 16 * Math.sin((i / 12) * Math.PI); lights += `<circle cx="${x}" cy="${y}" r="4.5" fill="${['#F7D154', '#F25C8F', '#FFF'][i % 3]}"/>`; }
    return `<rect width="300" height="400" fill="#4A1942"/>
      ${rangoli(0, 400)}${rangoli(300, 400)}${rangoli(300, 120)}${rangoli(0, 140)}
      <path d="M0 26 Q150 58 300 26" fill="none" stroke="#C9A2C2" stroke-width="1"/>${lights}
      <circle cx="150" cy="200" r="84" fill="#C2185B" stroke="#F7D154" stroke-width="4"/>
      <circle cx="150" cy="200" r="74" fill="none" stroke="#F7D154" stroke-width="1" stroke-dasharray="3 4"/>
      ${cardText(170, '#FFF1D6', '10', NAMES[9], split(t.line), t.word.toUpperCase(), '#F7D154')}
      ${[70, 110, 150, 190, 230].map((x) => at(x, 340, 1.3, 0, diya('#E2742F', '#F7D154'))).join('')}`;
  },
  // November: sage dots, cosy teacups and mushrooms, scalloped card
  (t) => {
    const id = nid('dt');
    return `<defs>${pattern(id, 26, 26, '<rect width="26" height="26" fill="#F4EEDC"/><circle cx="6" cy="6" r="3.2" fill="#BFD8CB"/><circle cx="19" cy="19" r="3.2" fill="#F7C1D2"/>')}</defs>
      <rect width="300" height="400" fill="url(#${id})"/>
      ${scatter(111, 12, (k) => [teacup('#C2185B', '#8a6a72'), mushroom('#E2553A', '#FFF3E0'), leaf('#C9572D'), butterfly('#F28B6B', '#5A3A2E')][k % 4], { min: 0.9, max: 1.4 })}
      <path d="${scallopCircle(150, 200, 92, 22, 6)}" fill="#2E5248"/>
      <circle cx="150" cy="200" r="78" fill="none" stroke="#F7C1D2" stroke-width="1.5" stroke-dasharray="1 5" stroke-linecap="round"/>
      ${cardText(166, '#F7EBDD', '11', NAMES[10], split(t.line), t.word.toUpperCase(), '#F7A8C4')}`;
  },
  // December: forest green, ornaments, fireworks and a gift-tag card
  (t) => {
    const r = rng(121);
    let conf = '';
    for (let i = 0; i < 60; i++) conf += `<rect x="${(r() * 300).toFixed(0)}" y="${(r() * 400).toFixed(0)}" width="4" height="9" rx="1" fill="${['#F7D154', '#F25C8F', '#fff', '#E2553A'][i % 4]}" transform="rotate(${Math.round(r() * 180)} ${(r() * 300).toFixed(0)} ${(r() * 400).toFixed(0)})" opacity=".85"/>`;
    return `<rect width="300" height="400" fill="#1F3A33"/>${conf}
      ${[[40, 52, '#E2553A'], [92, 40, '#F7D154'], [210, 46, '#F25C8F'], [262, 60, '#fff']].map(([x, y, c]) => at(x, y, 1.3, 0, ornament(c, '#C9A24B'))).join('')}
      ${at(54, 340, 2.4, 0, burst('#F7D154'))}${at(250, 330, 2, 0, burst('#F25C8F'))}${at(262, 200, 1.3, 0, burst('#fff'))}
      <path d="M100 100 H200 L230 130 V300 H70 V130Z" fill="#FFF8EC"/>
      <circle cx="150" cy="122" r="8" fill="#1F3A33"/><path d="M150 114 C130 80 160 70 168 40" fill="none" stroke="#C9A24B" stroke-width="2"/>
      ${cardText(160, '#B3243B', '12', NAMES[11], split(t.line), t.word.toUpperCase(), '#1F3A33')}`;
  },
];

// Cover artwork for a month (0-11), portrait like a planner page.
export function monthArt(m) {
  const t = { ...MONTH_THEMES[m] };
  return `<svg viewBox="0 0 300 400" class="month-art" role="img" aria-label="${NAMES[m]} cover: ${t.word}">${ART[m](t)}</svg>`;
}

// Sticker book
export const EMOJI_STICKERS = ['🌸', '💖', '⭐', '✨', '🎀', '🍓', '☕', '📚', '💪', '🧘‍♀️', '🎂', '✈️', '💡', '🌿', '🌙', '☀️', '🎉', '📌', '✅', '💰', '🏃‍♀️', '🍰', '🎵', '🌈', '🦋', '🐱', '🍕', '💌', '🔥', '🥳', '🌷', '🍵', '🛍️', '🎬', '🏖️', '💅', '🧁', '📝', '🎁', '💤'];
export const WORD_STICKERS = [
  ['YAY!', 'pill-pink'], ['You got this', 'wavy-green'], ['Focus', 'pill-green'], ['Self care', 'wavy-pink'],
  ['Payday', 'stamp'], ['Deadline', 'pill-rust'], ['Me time', 'pill-blush'], ['Done!', 'stamp'],
  ['Birthday', 'wavy-pink'], ['Trip!', 'pill-green'], ['Important', 'pill-rust'], ['Good vibes', 'wavy-green'],
  ['Date night', 'pill-pink'], ['Gym', 'pill-blush'], ['Rest day', 'wavy-green'], ['Proud of me', 'stamp'],
];
export const NOTE_COLORS = ['#F7A8C4', '#FBE3EC', '#CFE3D8', '#F7EBDD', '#F6D98B'];
