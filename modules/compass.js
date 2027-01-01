// The compass: reads goals, daily writing, finished tasks, habits and moods together and says, gently, how it is going.
// Everything happens in the browser with word rules and simple sums. Nothing you write is sent anywhere.
export default function compass(ctx) {
  const { ROUTES, ACT, $, $$, esc, ic, newId, load, save, loadMonth, loadYear, mKey, yKey, iso, fromIso, addDays, short,
    plannerToday, startOfDay, dailyGoals, pageHead, toast, rerender, moodOf } = ctx;
  const AREAS = [['personal', 'Personal', '#D6246E'], ['professional', 'Professional', '#2E7D4F'], ['health', 'Health', '#C2562F'], ['financial', 'Financial', '#8E2A6E']];
  const TONES = ['#C4122F', '#D6246E', '#8E2A6E', '#2E7D4F', '#C2562F'];
  const txt = (s) => String(s ?? '').trim();
  const num = (x) => Number(x || 0).toLocaleString(undefined, { maximumFractionDigits: 1 });
  const round = (n) => (n >= 100 ? Math.ceil(n / 10) * 10 : n);
  // ₹ goes in front, everything else after: "₹4,000 saved", "12 books".
  const amt = (n, unit) => { const m = /^([₹$€£])\s*(.*)$/.exec(unit || ''); return m ? `${m[1]}${num(n)}${m[2] ? ` ${esc(m[2])}` : ''}` : `${num(n)} ${esc(unit || '')}`.trim(); };
  const gapDays = (a, b) => Math.round((startOfDay(b) - startOfDay(a)) / 864e5);
  const todayIso = () => iso(plannerToday());
  const sKey = () => `season-${ctx.S.year}`;

  // ---------- understanding words ----------
  const STOP = new Set(('the and for with from this that have has had more most less every each all any our your their his her its into out off over about than then just very really was were are been being will would should could can did does done not but you she they them get got make made take took want wants need needs day days daily week weeks weekly month months monthly year years time times hour hours minute minutes min hrs goal goals new good better best great nice well much many lot lots thing things people life live myself self trip long short quiet start started starting finish finished try trying keep keeping learn learning become becoming improve first last next once twice one two three four five ' +
    'healthy happy happier fit strong confident productive consistent regular regularly focus focused balance grow growth rich work works working habit habits per kar karna raha rahi hai hain the tha thi aur mein main').split(' '));
  function stem(w) {
    let s = w.replace(/(ies)$/, 'y').replace(/(ing|ers|ed|er|es|s)$/, (m, _, at) => (at >= 3 ? '' : m));
    s = s.replace(/([^aeiouls])\1$/, '$1').replace(/e$/, '');
    return s;
  }
  const wordsOf = (s) => String(s || '').toLowerCase().replace(/[’']/g, '').match(/[\p{L}\p{M}\p{N}]+/gu) || [];
  const stemsOf = (s) => wordsOf(s).map(stem);
  const keyWords = (s) => [...new Set(wordsOf(s).filter((w) => w.length > 2 && !STOP.has(w) && !/^\d+$/.test(w)).map(stem))];
  // Words that mean the same kind of effort: "went to the gym" counts for "get fit".
  const FAMILIES = {
    fitness: ['fit fitness gym weight strength exercise workout marathon health healthy stamina abs', 'gym workout exercise run ran running jog yoga pilates zumba cardio swim swam cycling cycled strength stretched walk walked pushups squats kasrat'],
    dance: ['dance dancing kathak bharatanatyam ghungroo', 'dance danced dancing kathak rehearsal riyaz ghungroo choreography tatkar'],
    money: ['save saving savings money invest investment emergency fund debt loan sip finance financial', 'saved saving savings invested sip deposit deposited budget budgeted repaid emi'],
    reading: ['read reading book books novel', 'read reading book books novel chapter kindle'],
    calm: ['meditate meditation mindful mindfulness calm anxiety stress mental peace', 'meditate meditated meditation pranayam breathing therapy journaled'],
    career: ['promotion job career switch interview portfolio resume', 'interview resume cv portfolio applied application appraisal certification recruiter linkedin networking'],
    food: ['diet nutrition eat eating cook cooking sugar junk protein', 'cooked cooking homemade salad protein vegetables sabzi'],
    sleep: ['sleep sleeping', 'slept sleep'],
    writing: ['write writing blog journal', 'wrote writing blog draft journaled'],
    art: ['paint painting draw drawing sketch art craft pottery', 'painted painting drew drawing sketch sketched crafted pottery'],
  };
  const FAM = Object.entries(FAMILIES).map(([id, [ask, clue]]) => ({ id, ask: new Set(stemsOf(ask)), clue: stemsOf(clue) }));
  const familiesOf = (s) => { const w = new Set(stemsOf(s)); return FAM.filter((f) => [...f.ask].some((x) => w.has(x))); };
  const cluesFor = (g) => {
    const base = `${g.title} ${g.unit}`;
    return new Set([...keyWords(base), ...familiesOf(base).flatMap((f) => f.clue), ...String(g.raw.words || '').split(',').flatMap(stemsOf)].filter((w) => w.length > 1));
  };
  const sentences = (s) => String(s || '').split(/[\n.!?;।]+|\bbut\b|\blekin\b|\bpar\b/i).map(txt).filter(Boolean);
  const NOT = /\b(didnt|dont|couldnt|cant|cannot|wasnt|havent|hadnt|not|no|never|skipped|skip|missed|miss|without|forgot|nothing|none|hardly|barely|instead of|nahi|nahin|nhi)\b|नहीं|नही/i;
  const LATER = /\b(tomorrow|will|should|want to|wanted to|need to|have to|hope to|plan to|planning to|going to|next week|wish|kal|someday)\b/i;
  // What a day's writing says about a goal: 'yes' (did it), 'no' (skipped it) or nothing.
  function readText(text, clues) {
    let skipped = null;
    for (const s of sentences(text)) {
      if (!stemsOf(s).some((w) => clues.has(w))) continue;
      const plain = s.replace(/[’']/g, '');
      if (NOT.test(plain)) { skipped ??= s; continue; }
      if (LATER.test(plain)) continue;
      return { did: true, s };
    }
    return skipped ? { did: false, s: skipped } : null;
  }

  // ---------- the goals, from both goal pages ----------
  async function goals() {
    const Y = await loadYear(), W = await load(sKey(), { goals: [] });
    const today = todayIso();
    const out = [];
    let sy = false, sw = false;
    AREAS.forEach(([id, label, c]) => {
      const raw = Y.goals[id]; if (!txt(raw.title)) return;
      if (!raw.from) { raw.from = today; sy = true; }
      out.push({ id: `y-${id}`, kind: 'year', label: `${label} goal`, c, raw, title: txt(raw.title), from: raw.from, end: raw.by || `${ctx.S.year}-12-31`, steps: raw.steps || [], href: '#/goals', saveKey: yKey() });
    });
    W.goals.forEach((raw, i) => {
      if (!txt(raw.name)) return;
      if (!raw.from) { raw.from = raw.start > today ? raw.start : today; sw = true; }
      out.push({ id: `s-${raw.id}`, kind: 'season', label: '12-week goal', c: TONES[i % TONES.length], raw, title: txt(raw.name), from: raw.from, end: iso(addDays(fromIso(raw.start), 83)), steps: raw.tasks || [], href: `#/season/${raw.id}`, saveKey: sKey() });
    });
    out.forEach((g) => {
      g.unit = txt(g.raw.unit); g.target = Number(g.raw.target) || 0; g.now = Number(g.raw.now) || 0; g.rhythm = Number(g.raw.rhythm) || 0;
      g.next = g.steps.find((s) => !s.done && txt(s.t));
      g.clues = cluesFor(g);
      g.missing = missing(g);
      // The clock starts the day the plan is complete, so nobody begins behind.
      if (!g.missing.length && !g.raw.planned) { g.raw.planned = today; g.raw.from = g.from = today; if (g.kind === 'year') sy = true; else sw = true; }
    });
    if (sy) save(yKey());
    if (sw) save(sKey());
    return out;
  }
  const goalById = async (id) => (await goals()).find((g) => g.id === id);

  // A goal is practical once it has: something to count, a date, a weekly rhythm and a first step.
  function missing(g) {
    const m = [];
    if (!g.target && !g.raw.uncounted) m.push('count');
    if (g.kind === 'year' && (!g.raw.by || (g.raw.by < todayIso() && !(g.target && g.now >= g.target)))) m.push('by');
    if (!g.rhythm) m.push('rhythm');
    if (!g.steps.some((s) => txt(s.t))) m.push('step');
    return m;
  }
  const IDEAS = { fitness: [[100, 'workouts'], [200, 'km walked']], dance: [[80, 'classes'], [5, 'routines']], money: [[50000, '₹ saved'], [12, 'monthly SIPs']], reading: [[12, 'books'], [24, 'books']], calm: [[150, 'calm sessions']], career: [[10, 'applications'], [2, 'certificates']], food: [[150, 'home-cooked meals']], sleep: [[200, 'nights of 7 hours']], writing: [[50, 'pages written']], art: [[20, 'pieces finished']] };
  const ideasFor = (g) => familiesOf(g.title).flatMap((f) => IDEAS[f.id] || []).slice(0, 3);
  const FUZZY = /\b(better|more|healthy|healthier|fit|happy|happier|improve|good|productive|rich|confident|grow|focus|balance|organi[sz]ed|consistent|strong|stronger|best)\b/i;
  const weeksLeft = (g) => Math.max(1, gapDays(plannerToday(), fromIso(g.end)) / 7);
  const perWeek = (g) => (g.target && g.now < g.target ? round(Math.ceil(((g.target - g.now) / weeksLeft(g)) * 10) / 10) : 0);

  // One question at a time, never a wall of fields.
  function coach(g) {
    const total = g.kind === 'year' ? 4 : 3, done = total - g.missing.length;
    const dots = `<span class="co-dots" role="img" aria-label="${done} of ${total} answered">${Array.from({ length: total }, (_, i) => `<i class="${i < done ? 'on' : ''}"></i>`).join('')}</span>`;
    const at = `data-g="${g.id}"`;
    const q = g.missing[0];
    if (!q) {
      const pw = perWeek(g);
      return `<div class="coach ready" data-coach="${g.id}"><p class="co-plan">${ic('check')}<span>${g.target ? `<b>${amt(g.target, g.unit)}</b> ` : ''}by <b>${short(fromIso(g.end))}</b>, <b>${g.rhythm} ${g.rhythm === 1 ? 'day' : 'days'} a week</b>.${pw ? ` That is about ${amt(pw, g.unit)} a week from here.` : ''}</span></p>
        <button class="linkish small" data-act="co-redo" ${at}>Change the plan</button></div>`;
    }
    const ask = {
      count: `<h4>${FUZZY.test(g.title) ? `“${esc(g.title)}” is a lovely wish. How will you know it happened?` : 'How will you know it’s done?'}</h4>
        <div class="co-row"><input type="number" min="0" step="any" inputmode="decimal" class="co-n" value="${g.raw.target || g.raw.was || ''}" placeholder="100" aria-label="How many" data-enter="co-save" ${at}><input class="co-u" value="${esc(g.unit)}" placeholder="workouts, books, ₹…" aria-label="Of what" data-enter="co-save" ${at}><button class="btn primary small" data-act="co-save" ${at}>Next</button></div>
        ${ideasFor(g).length ? `<div class="co-chips">${ideasFor(g).map(([n, u]) => `<button data-act="co-idea" ${at} data-n="${n}" data-u="${esc(u)}">${amt(n, u)}</button>`).join('')}</div>` : ''}
        <button class="linkish small" data-act="co-nocount" ${at}>It can’t be counted</button>`,
      by: `<h4>${g.raw.by ? 'That date has passed, and that’s okay. What’s the new one?' : 'By when?'}</h4><div class="co-chips">${[['End of March', '03-31'], ['End of June', '06-30'], ['End of September', '09-30'], ['End of the year', '12-31']].map(([n, d]) => [n, `${ctx.S.year}-${d}`]).filter(([, d]) => d > todayIso()).map(([n, d]) => `<button data-act="co-by" ${at} data-v="${d}">${n}</button>`).join('')}</div>
        <label class="mini-label">or pick a date <input type="date" min="${todayIso()}" data-change="co-by" ${at} aria-label="By when"></label>`,
      rhythm: `<h4>How many days a week can you honestly give it?</h4><div class="co-chips nums">${[1, 2, 3, 4, 5, 6, 7].map((n) => `<button data-act="co-rhythm" ${at} data-v="${n}">${n}</button>`).join('')}</div>
        <p class="hint">${perWeek(g) ? `You’d need about ${amt(perWeek(g), g.unit)} a week. ` : ''}Pick a number you could keep on a bad week.</p>`,
      step: `<h4>What’s the first tiny step? Under 15 minutes.</h4><div class="co-row"><input class="co-s" placeholder="e.g. message the class about timings" aria-label="First step" data-enter="co-save" ${at}><button class="btn primary small" data-act="co-save" ${at}>Done</button></div>`,
    }[q];
    return `<div class="coach" data-coach="${g.id}"><div class="co-top"><span>${ic('bulb')}Make it real</span>${dots}</div>${ask}</div>`;
  }
  // Re-draws one goal's question without touching the rest of the page.
  async function answered(g, msg) {
    save(g.saveKey);
    const now = await goalById(g.id);
    await rerender();
    $(`[data-coach="${g.id}"] input:not([type=date]), [data-coach="${g.id}"] .co-chips button`)?.focus({ preventScroll: true });
    if (!now.missing.length) { ctx.confetti?.(40); toast('Now it’s a plan, not just a wish.'); } else if (msg) toast(msg);
  }
  Object.assign(ACT, {
    async 'co-save'(el) {
      const g = await goalById(el.dataset.g), box = el.closest('.coach'); if (!g) return;
      if (g.missing[0] === 'count') {
        const n = Number($('.co-n', box).value), u = txt($('.co-u', box).value);
        if (!(n > 0)) { toast('Add a number, even a rough one.'); $('.co-n', box).focus(); return; }
        if (!u) { toast('A number of what?'); $('.co-u', box).focus(); return; }
        g.raw.target = n; g.raw.unit = u; delete g.raw.uncounted; delete g.raw.was;
      } else {
        const t = txt($('.co-s', box).value); if (!t) { $('.co-s', box).focus(); return; }
        if (g.kind === 'year') g.raw.steps.push({ t, done: false }); else g.raw.tasks.push({ id: newId(), t, lane: 'week', done: false });
      }
      await answered(g);
    },
    async 'co-idea'(el) { const box = el.closest('.coach'); $('.co-n', box).value = el.dataset.n; $('.co-u', box).value = el.dataset.u; $('.co-n', box).focus(); },
    async 'co-nocount'(el) { const g = await goalById(el.dataset.g); g.raw.uncounted = true; await answered(g, 'That’s fine. Steps and days will show the way.'); },
    async 'co-by'(el) { const g = await goalById(el.dataset.g); const d = el.dataset.v || el.value; if (!d) return; if (d < todayIso()) { toast('Pick a day that is still to come.'); return; } g.raw.by = d; await answered(g); },
    async 'co-rhythm'(el) { const g = await goalById(el.dataset.g); g.raw.rhythm = Number(el.dataset.v); await answered(g); },
    async 'co-redo'(el) {
      const g = await goalById(el.dataset.g);
      if (g.kind === 'year') g.raw.by = '';
      // The old number stays filled in as a starting point.
      if (g.target) { g.raw.was = g.target; g.raw.target = ''; }
      delete g.raw.rhythm; delete g.raw.uncounted;
      save(g.saveKey); await rerender();
    },
  });
  ctx.goalCoach = async (id) => { const g = await goalById(id); return g ? coach(g) : ''; };

  // ---------- what each day says ----------
  async function days(fromDay, toDay = plannerToday()) {
    const y = ctx.S.year, out = [], a = fromDay.getFullYear() < y ? new Date(y, 0, 1) : startOfDay(fromDay), end = startOfDay(toDay);
    const M = {};
    for (let d = a; d <= end && d.getFullYear() === y; d = addDays(d, 1)) {
      const m = d.getMonth(); M[m] ??= await loadMonth(y, m);
      const day = M[m].daily[iso(d)] || {};
      out.push({ iso: iso(d), d, dn: d.getDate(), M: M[m], day, text: [day.note, day.grateful].filter(Boolean).join('\n'), mood: moodOf(M[m].mood[d.getDate()]) });
    }
    return out;
  }
  const AUTO_HABIT = { fitness: 'workout', dance: '', reading: 'pages' };
  function touch(g, x) {
    const own = x.day.moved?.[g.id];
    if (own !== undefined) return own === 0 ? null : { how: 'you', s: 'You marked it', n: own.n };
    const ids = new Set(g.kind === 'season' ? g.steps.map((t) => t.id) : []);
    const task = (x.day.todos || []).find((t) => t.done && !t.moved && !t.dropped && ((t.sid && ids.has(t.sid)) || t.goal === g.id || stemsOf(t.t).some((w) => g.clues.has(w))));
    if (task) return { how: 'task', s: task.t };
    const step = g.steps.find((s) => s.done && s.on === x.iso);
    if (step) return { how: 'task', s: step.t };
    const habit = g.raw.habit && dailyGoals().find((h) => h[0] === g.raw.habit);
    if (habit) {
      const [id, label, , , , goal, kind] = habit, val = Number(x.M.track[id]?.[x.dn] || 0);
      if (kind === 'tick' ? val : id === 'screen' ? val > 0 && val <= goal : val >= goal) return { how: 'habit', s: label };
    }
    for (const f of familiesOf(`${g.title} ${g.unit}`)) { const id = AUTO_HABIT[f.id]; if (id && Number(x.M.track[id]?.[x.dn] || 0) > 0) return { how: 'habit', s: id === 'workout' ? 'Workout logged' : 'Pages logged' }; }
    const r = readText(x.text, g.clues);
    return r?.did ? { how: 'wrote', s: r.s } : null;
  }

  // ---------- pace ----------
  const LOOK = {
    wish: ['Still a wish', '#A0606F'], resting: ['Resting', '#7A7F8C'], done: ['Done', '#2E7D4F'], fresh: ['Just planted', '#8E2A6E'],
    ahead: ['Ahead', '#2E7D4F'], ok: ['On your way', '#2E7D4F'], soft: ['A little behind', '#A85F00'], lag: ['Needs some love', '#C4122F'],
  };
  function assess(g, all) {
    const today = startOfDay(plannerToday()), from = fromIso(g.from), end = fromIso(g.end);
    const age = Math.max(1, gapDays(from, today) + 1), total = Math.max(1, gapDays(from, end) + 1);
    const win = all.filter((x) => x.iso >= g.from).slice(-28);
    const hits = new Map(win.map((x) => [x.iso, touch(g, x)]).filter(([, t]) => t));
    const last = [...hits.keys()].at(-1);
    const quiet = gapDays(last ? fromIso(last) : from, today);
    const wrote = win.slice(-7).some((x) => txt(x.text) || (x.day.todos || []).some((t) => t.done) || x.day.moved);
    const want = g.rhythm * (Math.min(28, age) / 7);
    const show = want ? hits.size / want : 0;
    const frac = g.target ? Math.min(1, g.now / g.target) : g.steps.length ? g.steps.filter((s) => s.done).length / g.steps.length : 0;
    const due = Math.min(1, age / total);
    let id;
    if (g.raw.paused) id = 'resting';
    else if (g.target && g.now >= g.target) id = 'done';
    else if (g.missing.length) id = 'wish';
    else if (age < 8) id = 'fresh';
    else if (g.target) { const r = frac / due; id = r >= 1.25 ? 'ahead' : r >= 0.85 ? 'ok' : r >= 0.5 || show >= 0.75 ? 'soft' : 'lag'; } else id = show >= 0.7 ? 'ok' : show >= 0.4 ? 'soft' : 'lag';
    const times = (n) => `${n} ${n === 1 ? 'day' : 'days'}`;
    const span = Math.min(28, age) >= 28 ? 'the last 4 weeks' : `${times(Math.min(28, age))} so far`;
    const soFar = `You showed up on ${times(hits.size)} in ${span}`;
    const line = {
      resting: 'Paused by you. It will wait.',
      done: 'You did it. Take a moment to be proud.',
      wish: 'It needs a little more shape before I can follow it.',
      fresh: `You set this ${age === 1 ? 'today' : `${times(age - 1)} ago`}. No judging yet, just begin.`,
      ahead: `${soFar}, and you’re ahead of the pace you set.`,
      ok: `${soFar}. That’s the pace you asked for.`,
      soft: g.target && show >= 0.75 ? `${soFar}, but the number hasn’t caught up. Did you forget to log some, or is the target a little big?` : `${soFar}. One or two more days a week would bring it back.`,
      lag: !wrote ? 'I can’t really tell: there’s nothing written in the last week. A line tonight would help.' : hits.size ? `${soFar}. It may need a smaller step.` : `Nothing about this in ${span}. Is it still something you want?`,
    }[id];
    return { g, id, hits, quiet, age, frac, due, line, wrote, show, win };
  }
  const reading = async () => {
    const gs = await goals();
    const all = await days(addDays(plannerToday(), -60));
    return { all, list: gs.map((g) => assess(g, all)) };
  };

  // ---------- what you wanted the year to feel like ----------
  function seen(all, phrase) {
    const keys = keyWords(phrase); if (!keys.length) return null;
    const need = Math.ceil(keys.length / 2), hits = [];
    all.forEach((x) => { const s = sentences(x.text).find((y) => { const w = new Set(stemsOf(y)); return keys.filter((k) => w.has(k)).length >= need; }); if (s) hits.push({ iso: x.iso, s }); });
    return hits;
  }
  const cut = (s, n = 90) => (s.length > n ? `${s.slice(0, n).replace(/\s+\S*$/, '')}…` : s);

  // ---------- setting up (Naya Saal) ----------
  async function setup(gs) {
    const B = await load(`begin-${ctx.S.year}`, { words: ['', '', ''], letter: { text: '' }, leave: [], welcome: [], rules: [] });
    const real = gs.filter((g) => !g.missing.length);
    const steps = [
      ['#/hello', 'Choose your words for the year', (B.words || []).some(txt), 'So I know the feeling you’re after.'],
      ['#/leave', 'Leave something behind, let something in', (B.leave || []).length > 0 && (B.welcome || []).length > 0, 'I’ll tell you when they show up in your days.'],
      ['#/goals', 'Write one yearly goal', gs.some((g) => g.kind === 'year'), 'One is enough to begin.'],
      ['#/goals', 'Make one goal real', real.length > 0, 'A number, a date, a rhythm and a first step.'],
      ['#/letter', 'Write to future you', !!txt(B.letter?.text) || !!B.letter?.sealed, 'You’ll read it in December.'],
    ];
    return { B, steps, left: steps.filter((s) => !s[2]) };
  }

  // ---------- the page ----------
  const needle = (deg) => `<svg class="cmp" viewBox="0 0 200 200" role="img" aria-label="Compass"><circle cx="100" cy="100" r="92" fill="#fff"/><circle cx="100" cy="100" r="92" fill="none" stroke="#D6246E" stroke-width="6"/><circle cx="100" cy="100" r="78" fill="none" stroke="#F3BFD1" stroke-width="2" stroke-dasharray="1 9" stroke-linecap="round"/>
      <path d="M100 30 A70 70 0 0 1 149 51" fill="none" stroke="#2E7D4F" stroke-width="9" stroke-linecap="round"/><path d="M51 51 A70 70 0 0 1 100 30" fill="none" stroke="#2E7D4F" stroke-width="9" stroke-linecap="round"/>
      <path d="M100 14l5 10h-10z" fill="#D6246E"/><text x="100" y="172" text-anchor="middle">2027</text>
      <g class="cmp-n" style="--to:${deg}deg"><path d="M100 34 L112 100 L88 100Z" fill="#C4122F"/><path d="M100 152 L112 100 L88 100Z" fill="#F3BFD1"/><circle cx="100" cy="100" r="7" fill="#fff" stroke="#8C0A20" stroke-width="3"/></g></svg>`;
  const dots = (r) => {
    const t = startOfDay(plannerToday());
    return `<div class="g-dots" role="img" aria-label="${r.hits.size} days in the last 4 weeks">${Array.from({ length: 28 }, (_, i) => { const d = iso(addDays(t, i - 27)), h = r.hits.get(d); return `<i class="${h ? 'on' : d < r.g.from ? 'pre' : ''}" title="${short(fromIso(d))}${h ? `: ${esc(cut(h.s, 60))}` : ''}"></i>`; }).join('')}</div>`;
  };
  const badge = (id) => `<span class="g-badge" style="--b:${LOOK[id][1]}">${LOOK[id][0]}</span>`;
  const bar = (r) => `<div class="g-bar" role="img" aria-label="${Math.round(r.frac * 100)}% done, ${Math.round(r.due * 100)}% of the time gone"><i style="width:${r.frac * 100}%"></i>${r.g.missing.length || r.id === 'done' ? '' : `<b style="left:${r.due * 100}%"><span>today</span></b>`}</div>`;
  const nudgeable = (r) => ['soft', 'lag', 'fresh', 'ok'].includes(r.id);
  let openEv = '';
  function goalCard(r) {
    const { g, id } = r, at = `data-g="${g.id}"`;
    const ev = [...r.hits].reverse().slice(0, 6);
    return `<article class="sheet g-card" style="--c:${g.c}">
      <div class="g-head"><small>${esc(g.label)}</small>${badge(id)}</div>
      <h3><a href="${g.href}">${esc(g.title)}</a></h3>
      <p class="g-line">${esc(r.line)}</p>
      ${id === 'wish' ? coach(g) : `
      ${g.target ? `<p class="g-num"><b>${amt(g.now, /^[₹$€£]/.test(g.unit) ? g.unit[0] : '')}</b> of ${amt(g.target, g.unit)}${perWeek(g) && id !== 'resting' ? ` <span>about ${amt(perWeek(g), /^[₹$€£]/.test(g.unit) ? g.unit[0] : '')} a week from here</span>` : ''}</p>` : ''}
      ${g.target || g.steps.length > 1 ? bar(r) : ''}${dots(r)}
      ${ev.length ? `<details ${openEv === g.id ? 'open' : ''} data-ev="${g.id}"><summary>Why I think so</summary><ul class="g-ev">${ev.map(([d, h]) => `<li><a href="#/eve/${d}">${short(fromIso(d))}</a><span>${esc(cut(h.s))}</span>${h.how === 'you' ? '' : `<button class="linkish small" data-act="g-not" ${at} data-d="${d}">Not this</button>`}</li>`).join('')}</ul></details>` : ''}
      <div class="g-acts">${id === 'resting' ? `<button class="btn primary small" data-act="g-pause" ${at}>Start again</button>` : id === 'done' ? '' : `
        ${g.next && nudgeable(r) ? `<button class="btn primary small" data-act="g-push" ${at}>Do one small step today</button>` : ''}
        ${['soft', 'lag'].includes(id) ? `${g.rhythm > 1 ? `<button class="btn ghost small" data-act="g-ease" ${at}>Make it ${g.rhythm - 1} ${g.rhythm === 2 ? 'day' : 'days'} a week</button>` : ''}${g.kind === 'year' && g.end < `${ctx.S.year}-12-31` ? `<button class="btn ghost small" data-act="g-later" ${at}>Move the date 2 weeks</button>` : ''}` : ''}
        <button class="linkish small" data-act="g-pause" ${at}>Let it rest</button>`}</div>
      <details class="g-tune"><summary>How I notice this goal</summary><label class="mini-label">Words that mean you worked on it<input value="${esc(g.raw.words || '')}" placeholder="e.g. riyaz, class, practice" data-change="g-words" ${at}></label>
        <label class="mini-label">Count a daily goal too<select data-change="g-habit" ${at}><option value="">None</option>${dailyGoals().map(([h, n]) => `<option value="${esc(h)}" ${g.raw.habit === h ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label></details>`}
    </article>`;
  }

  ROUTES.compass = async () => {
    const { all, list } = await reading();
    const su = await setup(list.map((r) => r.g));
    const live = list.filter((r) => ['ahead', 'ok', 'soft', 'lag'].includes(r.id));
    const good = live.filter((r) => ['ahead', 'ok'].includes(r.id)).length;
    const score = live.length ? live.reduce((a, r) => a + ({ ahead: 1, ok: 1, soft: 0.55, lag: 0.1 }[r.id]), 0) / live.length : null;
    const wroteDays = all.slice(-7).filter((x) => txt(x.text)).length;
    const fresh = list.filter((r) => r.id === 'fresh').length;
    const head = score === null
      ? (fresh ? ['Just getting going', 'Your goals are planted. Live a few days, write a line each night, and I’ll tell you which way you’re heading.'] : ['Still setting your direction', 'There’s no behind here. Each goal’s clock starts the day its plan is ready, not on 1 January.'])
      : score >= 0.8 ? ['Heading the right way', `${good} of ${live.length} ${live.length === 1 ? 'goal is' : 'goals are'} keeping the pace you chose.`]
        : score >= 0.45 ? ['Mostly on course', `${good ? `${good} of ${live.length} on pace. ` : ''}A small push would bring the rest along.`]
          : ['Drifting a little', wroteDays ? 'It happens. Pick just one goal below and do one small step.' : 'Or you’re just not writing much, so I can’t see it. A line tonight would help.'];
    const words = (su.B.words || []).filter(txt);
    const hopes = (su.B.welcome || []).map((w) => ({ t: w.t, h: seen(all, w.t) })).filter((w) => w.h);
    const old = (su.B.leave || []).map((w) => ({ t: w.t, h: seen(all, w.t) })).filter((w) => w.h?.length);
    hopes.sort((a, b) => b.h.length - a.h.length);
    // How you feel on the days you work on a goal. Only said when there are enough days to mean something.
    const up = new Set(['great', 'happy', 'calm']);
    const feel = list.map((r) => {
      const md = r.win.filter((x) => x.mood), on = md.filter((x) => r.hits.has(x.iso)), off = md.filter((x) => !r.hits.has(x.iso));
      if (on.length < 4 || off.length < 4) return null;
      const a = on.filter((x) => up.has(x.mood.id)).length / on.length, b = off.filter((x) => up.has(x.mood.id)).length / off.length;
      return Math.abs(a - b) < 0.2 ? null : { r, a, b };
    }).filter(Boolean);
    const order = { lag: 0, soft: 1, wish: 2, fresh: 3, ok: 4, ahead: 5, done: 6, resting: 7 };
    list.sort((a, b) => order[a.id] - order[b.id]);
    const setupCard = `${su.left.length ? `<div class="sheet cmp-setup"><h2>Finish setting up, <em>one at a time</em></h2><ol>${su.steps.map(([href, t, ok, why]) => `<li class="${ok ? 'ok' : su.left[0][1] === t ? 'next' : ''}"><i>${ok ? ic('check') : ''}</i><span><b>${t}</b><small>${why}</small></span>${ok ? '' : `<a class="btn ${su.left[0][1] === t ? 'primary' : 'ghost'} small" href="${href}">Open</a>`}</li>`).join('')}</ol></div>` : ''}`;
    return {
      html: `<section class="compass">${pageHead('no pressure, just a check-in', 'Am I on track?')}
      <div class="sheet cmp-hero">${needle(score === null ? 0 : Math.round((1 - score) * 130))}<div><h2>${head[0]}</h2><p>${head[1]}</p>
        ${words.length ? `<p class="cmp-words">${words.map((w) => `<span>${esc(w)}</span>`).join('')}</p>` : ''}
        <p class="hint">${ic('lock')}Worked out on your own device from what you write, tick and log. Nothing is sent to anyone. It reads words, not minds, so correct it when it’s wrong.</p></div></div>
      ${live.length ? '' : setupCard}
      ${list.length ? `<div class="g-grid">${list.map(goalCard).join('')}</div>` : ''}
      ${live.length ? setupCard : ''}
      ${hopes.length || old.length ? `<div class="sheet cmp-feel"><h2>What you wanted 2027 to <em>feel like</em></h2><div class="two-col">
        <div><h4 class="label-accent">Letting in</h4><ul class="hopes">${hopes.slice(0, 8).map((w) => `<li class="${w.h.length ? 'on' : ''}"><b>${esc(w.t)}</b><small>${w.h.length ? `On ${w.h.length} ${w.h.length === 1 ? 'day' : 'days'}. ${short(fromIso(w.h.at(-1).iso))}: “${esc(cut(w.h.at(-1).s, 70))}”` : 'Not in your writing yet'}</small></li>`).join('') || '<li class="empty">Add a wish on Leave behind, let in.</li>'}</ul></div>
        <div><h4 class="label-accent">Leaving behind</h4><ul class="hopes">${old.slice(0, 6).map((w) => `<li class="old"><b>${esc(w.t)}</b><small>Came up on ${w.h.length} ${w.h.length === 1 ? 'day' : 'days'}, last on ${short(fromIso(w.h.at(-1).iso))}. Noticing is the first step.</small></li>`).join('') || '<li class="empty">None of it has shown up in your writing.</li>'}</ul></div></div></div>` : ''}
      ${feel.length ? `<div class="sheet cmp-feel"><h2>What I <em>noticed</em></h2>${feel.slice(0, 3).map(({ r, a, b }) => `<p class="noticed">On days you worked on <b>${esc(r.g.title)}</b>, you felt good ${Math.round(a * 100)}% of the time. On other days, ${Math.round(b * 100)}%.</p>`).join('')}</div>` : ''}
      </section>`,
    };
  };

  async function addStep(g) {
    const d = plannerToday(), di = iso(d), M = await loadMonth(d.getFullYear(), d.getMonth());
    const day = (M.daily[di] ??= { todos: [], note: '' }); day.todos ??= [];
    const t = txt(g.next.t);
    if (day.todos.some((x) => txt(x.t) === t && !x.dropped && !x.moved)) { toast('It’s already on today’s list.'); return false; }
    day.todos.push({ t, done: false, goal: g.id, ...(g.kind === 'season' ? { sid: g.next.id } : {}) });
    if (g.kind === 'season') { g.next.sent = di; g.next.lane = 'week'; save(sKey()); }
    save(mKey(d.getFullYear(), d.getMonth()));
    return true;
  }
  const dayDoc = async (di) => { const d = fromIso(di), M = await loadMonth(d.getFullYear(), d.getMonth()); return { M, k: mKey(d.getFullYear(), d.getMonth()), day: (M.daily[di] ??= { todos: [], note: '' }) }; };
  Object.assign(ACT, {
    async 'g-push'(el) { const g = await goalById(el.dataset.g); if (g?.next && await addStep(g)) { (await dayDoc(todayIso())).day.hush = true; toast(`“${cut(txt(g.next.t), 40)}” is on today’s list.`); rerender(); } },
    async 'g-ease'(el) { const g = await goalById(el.dataset.g); g.raw.rhythm = Math.max(1, g.rhythm - 1); save(g.saveKey); toast('Smaller is still forward.'); rerender(); },
    async 'g-later'(el) { const g = await goalById(el.dataset.g); const last = `${ctx.S.year}-12-31`, d = iso(addDays(fromIso(g.end), 14)); g.raw.by = d > last ? last : d; save(g.saveKey); toast(`New date: ${short(fromIso(g.raw.by))}.`); rerender(); },
    async 'g-pause'(el) { const g = await goalById(el.dataset.g); if (g.raw.paused) { delete g.raw.paused; g.raw.from = todayIso(); g.raw.from0 ??= g.from; } else g.raw.paused = todayIso(); save(g.saveKey); rerender(); },
    async 'g-not'(el) { openEv = el.dataset.g; const { k, day } = await dayDoc(el.dataset.d); (day.moved ??= {})[el.dataset.g] = 0; save(k); rerender(); },
    async 'g-words'(el) { const g = await goalById(el.dataset.g); g.raw.words = txt(el.value); save(g.saveKey); toast('Got it. I’ll look for those.'); rerender(); },
    async 'g-habit'(el) { const g = await goalById(el.dataset.g); g.raw.habit = el.value; save(g.saveKey); rerender(); },
  });

  // ---------- evening: did today move you forward? ----------
  const moveRow = (g, x) => {
    const t = touch(g, x), r = t ? null : readText(x.text, g.clues), own = x.day.moved?.[g.id];
    const says = t ? (t.how === 'you' ? 'Counted for today' : t.how === 'wrote' ? `You wrote: “${esc(cut(t.s, 70))}”` : `From today: ${esc(cut(t.s, 60))}`) : own === 0 ? 'Not today' : r && !r.did ? 'Not today, and that’s okay' : 'Not yet';
    return `<li class="${t ? 'on' : ''}" style="--c:${g.c}" data-mg="${g.id}"><button class="mv-tick" data-act="mv" data-g="${g.id}" data-d="${x.iso}" aria-pressed="${!!t}" aria-label="I worked on ${esc(g.title)}">${t ? ic('check') : ''}</button>
      <span><b>${esc(g.title)}</b><small>${says}</small></span>${g.target && t ? `<label class="mv-n">+<input type="number" step="any" inputmode="decimal" value="${own?.n || ''}" placeholder="0" data-change="mv-n" data-g="${g.id}" data-d="${x.iso}" aria-label="How many ${esc(g.unit)} today"><em>${esc(g.unit)}</em></label>` : ''}</li>`;
  };
  const liveGoals = async (di) => (await goals()).filter((g) => !g.raw.paused && g.from <= di && !(g.target && g.now >= g.target && !g.raw.keep));
  const moveList = async (d) => { const [x] = await days(d, d); const gs = await liveGoals(iso(d)); return x ? gs.map((g) => moveRow(g, x)).join('') : ''; };
  ctx.moveCard = async (d) => {
    if (startOfDay(d) > startOfDay(plannerToday())) return '';
    const rows = await moveList(d);
    return rows ? `<div class="sheet home-card card-move"><h3>${ic('compass')}Did today move you forward?</h3><p class="hint">I read your note and tasks and tick what I find. Tap to fix it.</p><ul class="moves" id="moves" data-d="${iso(d)}">${rows}</ul></div>` : '';
  };
  let soon = 0;
  ctx.moveRefresh = (el) => {
    const box = $('#moves'); if (!box || !/\.(note|grateful|done)$/.test(el?.dataset?.p || '')) return;
    clearTimeout(soon);
    soon = setTimeout(async () => { const html = await moveList(fromIso(box.dataset.d)); if (box.isConnected && !box.contains(document.activeElement)) box.innerHTML = html; }, 500);
  };
  Object.assign(ACT, {
    async mv(el) {
      const di = el.dataset.d, { k, day } = await dayDoc(di), g = await goalById(el.dataset.g); day.moved ??= {};
      const on = el.getAttribute('aria-pressed') === 'true', had = Number(day.moved[g.id]?.n || 0);
      if (on && had) { g.raw.now = Math.round((g.now - had) * 100) / 100; save(g.saveKey); }
      day.moved[g.id] = on ? 0 : { n: 0 };
      save(k); $('#moves').innerHTML = await moveList(fromIso(di));
      (on ? $(`[data-mg="${g.id}"] .mv-tick`) : $(`[data-mg="${g.id}"] input`) || $(`[data-mg="${g.id}"] .mv-tick`))?.focus({ preventScroll: true });
    },
    async 'mv-n'(el) {
      const di = el.dataset.d, { k, day } = await dayDoc(di), g = await goalById(el.dataset.g); day.moved ??= {};
      const n = Number(el.value) || 0, had = Number(day.moved[g.id]?.n || 0);
      day.moved[g.id] = { n }; g.raw.now = Math.round((g.now + n - had) * 100) / 100;
      save(k); save(g.saveKey);
      const whole = g.target && g.raw.now >= g.target;
      if (whole) ctx.confetti?.(120);
      toast(whole ? `You did it: ${amt(g.raw.now, g.unit)}!` : `${num(g.raw.now)} of ${amt(g.target, g.unit)}.`);
    },
  });

  // ---------- morning: one small push, never more than one ----------
  ctx.pushCard = async (d) => {
    if (iso(d) !== todayIso()) return '';
    const { M, day } = await dayDoc(iso(d));
    if (day.hush || !M) return '';
    const { list } = await reading();
    const onList = (g) => (day.todos || []).some((t) => t.goal === g.id || (g.kind === 'season' && g.steps.some((s) => s.id === t.sid)));
    const pick = list.filter((r) => ['lag', 'soft'].includes(r.id) && r.g.next && !onList(r.g)).sort((a, b) => b.quiet - a.quiet)[0]
      || list.find((r) => r.id === 'wish') || list.find((r) => r.id === 'fresh' && r.g.next && !r.hits.size && !onList(r.g));
    const shell = (a, b, c) => `<div class="push-card">${ic('compass')}<p><b>${a}</b><small>${b}</small></p><div>${c}<button class="linkish small" data-act="push-hush">Not today</button></div></div>`;
    if (pick?.id === 'wish') return shell(`“${esc(pick.g.title)}” is still a wish`, 'Two minutes to give it a number, a date and a first step.', `<a class="btn primary small" href="${pick.g.href}">Make it real</a>`);
    if (pick) return shell(`One small push: ${esc(txt(pick.g.next.t))}`, pick.id === 'fresh' ? `Your first step for “${esc(pick.g.title)}”.` : `“${esc(pick.g.title)}” has been quiet for ${pick.quiet} ${pick.quiet === 1 ? 'day' : 'days'}.`, `<button class="btn primary small" data-act="g-push" data-g="${pick.g.id}">Add to today</button>`);
    if (!list.length) return shell('What do you want from 2027?', 'Write one goal and I’ll help you keep an eye on it.', '<a class="btn primary small" href="#/compass">Set my direction</a>');
    return '';
  };
  ACT['push-hush'] = async () => { const { k, day } = await dayDoc(todayIso()); day.hush = true; save(k); $('.push-card')?.remove(); };

  // ---------- weekly and monthly reviews ----------
  ctx.goalReview = async (a, b) => {
    const t = startOfDay(plannerToday()); const end = startOfDay(b) < t ? b : t;
    if (startOfDay(a) > t) return '';
    const gs = (await goals()).filter((g) => !g.missing.length && !g.raw.paused && g.from <= iso(end)); if (!gs.length) return '';
    const all = await days(a, end);
    return `<div class="card g-review"><h3 class="tape green">Your goals</h3>${gs.map((g) => {
      const mine = all.filter((x) => x.iso >= g.from), n = mine.filter((x) => touch(g, x)).length, want = Math.max(1, Math.round((g.rhythm * mine.length) / 7));
      return `<div class="gr" style="--c:${g.c}"><b>${esc(g.title)}</b><span>${n} of ${want} ${want === 1 ? 'day' : 'days'}</span><div class="bar thin"><i style="width:${Math.min(100, (n / want) * 100)}%"></i></div></div>`;
    }).join('')}<a class="card-link" href="#/compass">${ic('compass')}Am I on track?</a></div>`;
  };

  // Ticking a goal's step remembers the day, so it counts as a day you showed up.
  ctx.stampSteps = (list, key) => { let hit = false; list.forEach((s) => { if (s.done && !s.on) { s.on = todayIso(); hit = true; } else if (!s.done && s.on) { delete s.on; hit = true; } }); if (hit) save(key); };
}
