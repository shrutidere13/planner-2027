// Brain dump, 12-week goals with the "untangle" board, black-and-white halftone cutouts and foil stickers.
// The sorting happens in the browser with simple word rules: nothing you type is sent anywhere.
export default function focus(ctx) {
  const { ROUTES, ACT, HOOKS, MONTHS, $, $$, esc, ic, newId, load, save, cache, store, loadMonth, mKey, iso, fromIso, addDays, short,
    startOfDay, weekStartOf, plannerToday, inp, bind, v, pageHead, toast, rerender, render, dailyGoals } = ctx;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const DAY = 864e5;

  // ---------- halftone cutouts ----------
  const FLOWERS = ['sunflower', 'pink-tulip', 'orange-lily', 'cosmos', 'pink-lily', 'red-tulip', 'crocus', 'purple-tulips', 'hyacinth', 'lavender'];
  ctx.flowerFor = (n) => `img/flowers/${FLOWERS[n % FLOWERS.length]}.png`;
  const loadPic = (src) => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src; });
  async function halftone(cv) {
    const src = cv.dataset.pic ? (await load(`img-${cv.dataset.pic}`, {})).data : cv.dataset.src;
    if (!src) return;
    const im = await loadPic(src);
    const H = 900, W = Math.round(H * (im.width / im.height)), cell = cv.dataset.pic ? 5 : 7;
    // A small copy to read brightness from, one pixel per dot.
    const cw = Math.ceil(W / cell), ch = Math.ceil(H / cell);
    const s = document.createElement('canvas'); s.width = cw; s.height = ch;
    const sg = s.getContext('2d', { willReadFrequently: true });
    sg.drawImage(im, 0, 0, cw, ch);
    const px = sg.getImageData(0, 0, cw, ch).data;
    const lum = (i) => (px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11) / 255;
    let lo = 1, hi = 0;
    for (let i = 0; i < px.length; i += 4) if (px[i + 3] > 200) { const l = lum(i); lo = Math.min(lo, l); hi = Math.max(hi, l); }
    cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    g.drawImage(im, 0, 0, W, H);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = '#1d1418';
    g.beginPath();
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
      const i = (y * cw + x) * 4;
      if (px[i + 3] < 60) continue;
      const l = Math.min(1, Math.max(0, (lum(i) - lo) / Math.max(0.05, hi - lo)));
      const r = cell * 0.74 * Math.sqrt(1 - l);
      if (r < 0.6) continue;
      const cx = x * cell + (y % 2 ? cell / 2 : 0), cy = y * cell + cell / 2;
      g.moveTo(cx + r, cy); g.arc(cx, cy, r, 0, 7);
    }
    g.fill();
    cv.classList.add('ready');
  }
  HOOKS.paint.push((root) => $$('canvas.halftone', root).forEach((cv) => halftone(cv).catch((e) => console.error(e))));

  // Your own cutout for the day header. Transparent pictures stay transparent.
  ACT['hero-photo'] = async (el) => {
    const file = el.files?.[0]; if (!file) return;
    try {
      const bmp = await createImageBitmap(file);
      const k = Math.min(1, 800 / Math.max(bmp.width, bmp.height));
      const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      let q = 0.86, data;
      do { data = c.toDataURL('image/webp', q); q -= 0.12; } while (data.length > 700000 && q > 0.2);
      if (data.length > 900000) { toast('That picture is too big. Try a smaller one.'); return; }
      const id = newId();
      cache.set(`img-${id}`, { data });
      await store.set(`img-${id}`, { data });
      ctx.S.heroPic = id; save('settings');
      rerender();
    } catch (err) { console.error(err); toast('That picture could not be opened.'); }
  };
  ACT['hero-flower'] = () => { ctx.S.heroPic = ''; save('settings'); rerender(); };

  // ---------- 12-week goals ----------
  const sKey = () => `season-${ctx.S.year}`;
  const loadSeason = () => load(sKey(), { goals: [] });
  const weekOf = (g) => Math.min(12, Math.max(1, Math.floor(Math.round((startOfDay(plannerToday()) - fromIso(g.start)) / DAY) / 7) + 1));
  const endOf = (g) => addDays(fromIso(g.start), 83);
  const num = (x) => Number(x || 0).toLocaleString(undefined, { maximumFractionDigits: 1 });
  const named = (S) => S.goals.filter((g) => String(g.name || '').trim());
  ctx.seasonRail = async () => {
    const S = await loadSeason();
    const goals = named(S).slice(0, 3);
    if (!goals.length) return `<a class="rail-empty" href="#/season">${ic('target')}<span>Set a 12-week goal and its number shows up here.</span></a>`;
    return `<a class="goal-rail" href="#/season" aria-label="Open 12-week goals">${goals.map((g) => `<span><b>${num(g.now)}</b><small>of ${num(g.target) || '–'}<br>${esc(g.unit || g.name)}</small></span>`).join('')}</a>`;
  };
  const GOAL_TONES = ['#C4122F', '#D6246E', '#8E2A6E', '#2E7D4F', '#E07A1F'];
  const LANES = [['week', 'This week'], ['next', 'Next'], ['later', 'Later']];
  let openGoal = '';

  // A task sent to a day is ticked here too once it is done there.
  async function syncDone(S) {
    const waiting = S.goals.flatMap((g) => g.tasks.filter((t) => t.sent && !t.done));
    if (!waiting.length) return;
    const first = waiting.map((t) => t.sent).sort()[0];
    const done = new Set();
    for (let m = fromIso(first).getMonth(); m < 12; m++) {
      const M = await loadMonth(ctx.S.year, m);
      Object.values(M.daily || {}).forEach((d) => (d.todos || []).forEach((t) => { if (t.sid && t.done) done.add(t.sid); }));
    }
    const hit = waiting.filter((t) => done.has(t.id));
    hit.forEach((t) => { t.done = true; });
    if (hit.length) save(sKey());
  }

  // Loose threads behind the tangled tasks. Same scribble every time for the same goal.
  function threads(seed) {
    let s = [...seed].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
    const r = () => { s = (s * 1103515245 + 12345) >>> 0; return (s >>> 8) % 1000 / 1000; };
    const p = () => `${Math.round(r() * 1000)} ${Math.round(r() * 500)}`;
    return `<svg class="threads" viewBox="0 0 1000 500" preserveAspectRatio="none" aria-hidden="true">${Array.from({ length: 7 }, (_, i) => `<path pathLength="1" style="--i:${i}" d="M${p()} C${p()} ${p()} ${p()} S${p()} ${p()} S${p()} ${p()} S${p()} ${p()}"/>`).join('')}</svg>`;
  }
  // Scatter spots that keep clear of the button in the middle.
  const SPOTS = [[17, 14, -6], [50, 10, 3], [82, 16, 5], [14, 45, 4], [85, 47, -5], [20, 78, 6], [51, 88, -3], [81, 80, 4], [33, 29, 5], [67, 30, -4], [34, 66, -5], [68, 66, 6]];
  const PAGE_SIZE = SPOTS.length;

  ROUTES.season = async (id) => {
    const S = await loadSeason();
    await syncDone(S);
    const k = sKey();
    const gi = Math.max(0, S.goals.findIndex((g) => g.id === (id || openGoal)));
    const g = S.goals[gi];
    openGoal = g?.id || '';
    const tone = (i) => GOAL_TONES[i % GOAL_TONES.length];
    const head = pageHead('twelve weeks, one thing at a time', '12-week goals');
    const tabs = `<div class="season-tabs">${S.goals.map((x, i) => `<a href="#/season/${x.id}" class="${x === g ? 'on' : ''}" style="--c:${tone(i)}"><b>${num(x.now)}</b><span>${esc(x.name || 'New goal')}</span></a>`).join('')}
      <button data-act="season-add">+ New goal</button></div>`;
    if (!g) {
      return { html: `${head}<div class="sheet season-empty"><h2>What do you want to finish in the next 12 weeks?</h2>
        <p class="hint">Pick something you can count: money saved, lessons done, kilometres run. Then empty every step out of your head and untangle it.</p>
        <button class="btn primary big" data-act="season-add">${ic('target')}Start my first goal</button></div>` };
    }
    const p = (f) => `goals.${gi}.${f}`;
    const loose = g.tasks.filter((t) => !t.lane && !t.done);
    const wk = weekOf(g);
    const pct = Number(g.target) ? Math.min(100, Math.max(0, (Number(g.now || 0) / Number(g.target)) * 100)) : 0;
    const today = iso(plannerToday());
    const card = (t) => `<li class="lane-card ${t.done ? 'done' : ''}" data-tid="${t.id}"><button class="lc-tick" data-act="st-done" data-id="${t.id}" aria-label="${t.done ? 'Not done yet' : 'Done'}: ${esc(t.t)}">${t.done ? ic('check') : ''}</button><span>${esc(t.t)}${t.sent && !t.done ? `<small>on ${short(fromIso(t.sent))}</small>` : ''}</span>
      ${t.done ? '' : `<select data-change="st-lane" data-id="${t.id}" aria-label="Move ${esc(t.t)}">${LANES.map(([l, n]) => `<option value="${l}" ${t.lane === l ? 'selected' : ''}>${n}</option>`).join('')}</select>${t.sent ? '' : `<button class="lc-day" data-act="st-today" data-id="${t.id}">Today</button>`}`}
      <button class="x" data-act="st-del" data-id="${t.id}" aria-label="Remove ${esc(t.t)}">×</button></li>`;
    const board = loose.length ? `<div class="tangle" id="tangle">${threads(g.id)}
        ${loose.slice(0, PAGE_SIZE).map((t, i) => { const [x, y, r] = SPOTS[i]; return `<span class="tangle-card tc${i % 3}" data-tid="${t.id}" style="left:${x}%;top:${y}%;--r:${r}deg;--i:${i}">${esc(t.t)}</span>`; }).join('')}
        <div class="tangle-mid"><p>${loose.length} ${loose.length === 1 ? 'thing' : 'things'}, no order yet</p><button class="untangle" data-act="untangle">Untangle</button></div></div>` : '';
    const sorted = g.tasks.some((t) => t.lane || t.done);
    const lanes = `<div class="lanes">${LANES.map(([l, n]) => { const list = g.tasks.filter((t) => t.lane === l && !t.done); return `<section class="lane lane-${l}"><h3>${n}<em>${list.length}</em></h3><ul>${list.map(card).join('') || '<li class="empty">Nothing here.</li>'}</ul></section>`; }).join('')}
      <section class="lane lane-done"><h3>Done<em>${g.tasks.filter((t) => t.done).length}</em></h3><ul>${g.tasks.filter((t) => t.done).map(card).join('') || '<li class="empty">Soon.</li>'}</ul></section></div>`;
    return {
      decor: `season-${g.id}`,
      html: `<section class="season" style="--c:${tone(gi)}">${head}${tabs}
        <div class="sheet season-top">
          <div class="st-num"><input type="number" step="any" inputmode="decimal" ${bind(k, p('now'))} value="${v(S, p('now'))}" placeholder="0" aria-label="Where I am now"><span>of</span>
            <input type="number" step="any" min="0" inputmode="decimal" ${bind(k, p('target'))} value="${v(S, p('target'))}" placeholder="100" aria-label="Target">${inp(k, S, p('unit'), 'class="st-unit" placeholder="km, lessons, ₹…" aria-label="Counted in"')}</div>
          <div class="st-info">${inp(k, S, p('name'), `class="st-name" id="seasonName" placeholder="Name your goal…" aria-label="Goal" data-change="season-named"`)}
            <div class="weeks12" role="img" aria-label="Week ${wk} of 12">${Array.from({ length: 12 }, (_, i) => `<i class="${i + 1 < wk ? 'past' : i + 1 === wk ? 'now' : ''}"></i>`).join('')}</div>
            <p class="hint">Week ${wk} of 12 · ${short(fromIso(g.start))} to ${short(endOf(g))} <button class="linkish small inline" data-act="season-del">Remove goal</button></p></div>
          <div class="bar"><i id="seasonBar" style="width:${pct}%"></i></div>
        </div>
        ${await ctx.goalCoach(`s-${g.id}`)}
        ${board}
        <input class="add-line season-step" id="seasonStep" placeholder="+ empty your head: one step, idea or worry at a time" data-enter="st-add" aria-label="Add a step">
        ${sorted ? lanes : ''}</section>`,
      update() { const b = $('#seasonBar'); if (b) b.style.width = `${Number(g.target) ? Math.min(100, Math.max(0, (Number(g.now || 0) / Number(g.target)) * 100)) : 0}%`; },
      today,
    };
  };
  const goalNow = async () => { const S = await loadSeason(); return S.goals.find((g) => g.id === openGoal); };
  const taskNow = async (el) => (await goalNow())?.tasks.find((t) => t.id === el.dataset.id);
  Object.assign(ACT, {
    async 'season-add'() {
      const S = await loadSeason();
      const g = { id: newId(), name: '', now: '', target: '', unit: '', start: iso(ctx.inYear(weekStartOf(plannerToday()))), tasks: [] };
      S.goals.push(g); save(sKey());
      openGoal = g.id;
      if (location.hash === `#/season/${g.id}`) await rerender(); else { history.replaceState(null, '', `#/season/${g.id}`); await render(); }
      $('#seasonName')?.focus();
    },
    'season-named'() { rerender(); },
    async 'season-del'() {
      const S = await loadSeason(); const g = await goalNow();
      if (!g || !confirm(`Remove "${g.name || 'this goal'}" and its ${g.tasks.length} step${g.tasks.length === 1 ? '' : 's'}? This can't be undone.`)) return;
      S.goals = S.goals.filter((x) => x !== g); save(sKey());
      openGoal = ''; history.replaceState(null, '', '#/season'); render();
    },
    async 'st-add'(el) {
      const t = el.value.trim(); const g = await goalNow(); if (!t || !g) return;
      g.tasks.push({ id: newId(), t, lane: '', done: false }); save(sKey());
      rerender('#seasonStep');
    },
    async 'st-done'(el) {
      const t = await taskNow(el); if (!t) return;
      t.done = !t.done; if (t.done) t.on = iso(plannerToday()); else { delete t.sent; delete t.on; t.lane ||= 'week'; }
      save(sKey()); rerender();
    },
    async 'st-lane'(el) { const t = await taskNow(el); if (t) { t.lane = el.value; save(sKey()); rerender(); } },
    async 'st-del'(el) { const g = await goalNow(); g.tasks = g.tasks.filter((t) => t.id !== el.dataset.id); save(sKey()); rerender(); },
    async 'st-today'(el) {
      const t = await taskNow(el); if (!t) return;
      await addToday(t.t, t.id);
      t.sent = iso(plannerToday()); t.lane = 'week'; save(sKey());
      toast("Added to today's tasks."); rerender();
    },
    // The threads pull away, then every task glides to its column.
    async untangle(el) {
      el.disabled = true;
      const g = await goalNow();
      const loose = g.tasks.filter((t) => !t.lane && !t.done);
      const from = new Map($$('.tangle-card').map((c) => [c.dataset.tid, c.getBoundingClientRect()]));
      if (!calm.matches) { $('#tangle').classList.add('pulling'); await wait(750); }
      const room = { week: 3, next: 3 };
      g.tasks.forEach((t) => { if (!t.done && room[t.lane]) room[t.lane]--; });
      loose.forEach((t) => { t.lane = room.week > 0 ? (room.week--, 'week') : room.next > 0 ? (room.next--, 'next') : 'later'; });
      save(sKey());
      await rerender();
      fly(from);
      toast('Three for this week, three next, the rest can wait.');
    },
  });
  function fly(from) {
    if (calm.matches) return;
    $$('[data-tid]').forEach((c, i) => {
      const a = from.get(c.dataset.tid); if (!a) return;
      const b = c.getBoundingClientRect();
      c.animate([{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px) rotate(${(i % 2 ? 7 : -7)}deg)`, zIndex: 5 }, { transform: 'none', zIndex: 5 }],
        { duration: 700, delay: i * 45, easing: 'cubic-bezier(.2, .9, .25, 1.08)', fill: 'backwards' });
    });
  }
  async function addToday(t, sid) {
    const d = plannerToday(), di = iso(d);
    const M = await loadMonth(d.getFullYear(), d.getMonth());
    const day = (M.daily[di] ??= { todos: [], note: '' });
    (day.todos ??= []).push({ t, done: false, ...(sid ? { sid } : {}) });
    save(mKey(d.getFullYear(), d.getMonth()));
  }

  // ---------- brain dump ----------
  const dKey = () => `dump-${ctx.S.year}`;
  const loadDump = () => load(dKey(), { text: '', cards: [], someday: [] });
  const SMALL = new Set(['with', 'from', 'this', 'that', 'have', 'more', 'every', 'for', 'and', 'the', 'my', 'goal', 'first', 'make', 'get', 'finish', 'learn', 'save', 'week', 'weeks', 'new']);
  const stems = (s) => (String(s).toLowerCase().match(/[\p{L}\p{N}]+/gu) || []).filter((w) => w.length > 2 && !SMALL.has(w)).map((w) => w.replace(/(ing|ers|er|es|s|ed)$/, '')).filter((w) => w.length > 1);
  function splitDump(text) {
    let parts = text.split(/\n+|;|(?<=[^\d\s][.!?])\s+/);
    if (parts.length === 1 && (text.match(/,/g) || []).length >= 2) parts = text.split(',');
    return parts.map((s) => s.replace(/^\s*(?:[-*•]+\s*|\d+[.)]\s+)/, '').replace(/^and\s+/i, '').replace(/[.,]+$/, '').trim()).filter(Boolean);
  }
  function placeFor(t, goals) {
    if (/\b(every ?day|daily|every (morning|night|evening|week)|each (day|morning|night))\b/i.test(t)) return 'habit';
    if (/\b(someday|some day|one day|maybe|eventually|would love|dream of)\b/i.test(t)) return 'someday';
    if (/^(notes?|idea|remember)\b|\bwhat if\b|\?$/i.test(t)) return 'note';
    const words = new Set(stems(t));
    const g = goals.find((x) => [...stems(x.name), ...stems(x.unit)].some((w) => words.has(w)));
    return g ? `g:${g.id}` : 'task';
  }
  const places = (goals) => [['task', "Today's tasks"], ...goals.map((g) => [`g:${g.id}`, g.name]), ['habit', 'Daily goals'], ['note', 'Notes'], ['someday', 'Someday']];

  ROUTES.dump = async () => {
    const D = await loadDump();
    const goals = named(await loadSeason());
    const P = places(goals);
    const ok = new Set(P.map(([id]) => id));
    D.cards.forEach((c) => { if (!ok.has(c.to)) c.to = 'task'; });
    const sorting = D.cards.length > 0;
    return {
      html: `${pageHead('get it out of your head', 'Brain dump')}
      <div class="sheet dump-pad ${sorting ? 'small' : ''}">
        <textarea id="dumpText" ${bind(dKey(), 'text')} rows="${sorting ? 2 : 8}" placeholder="${sorting ? 'Anything else?' : 'Type everything, one thought per line. Call the bank. Walk every day. What if I sold the scarves? Visit Japan someday…'}" aria-label="Everything on your mind">${esc(D.text)}</textarea>
        <div class="dump-foot"><p class="hint">Sorted on your own device. Nothing you write is sent to anyone.</p>
          <button class="btn primary big" data-act="dump-sort">${ic('sparkle')}Sort it for me</button></div>
      </div>
      ${sorting ? `<div class="dump-head"><h2>Sorted, <em>have a look</em></h2><button class="btn primary" data-act="dump-save">Put ${D.cards.length === 1 ? 'it' : `all ${D.cards.length}`} away</button></div>
      <div class="dump-cols">${P.map(([id, label], i) => { const list = D.cards.filter((c) => c.to === id); return `<section class="dump-col dc${i % 5} ${list.length ? '' : 'none'}"><h3>${esc(label)}<em>${list.length || ''}</em></h3>
        <ul>${list.map((c) => `<li data-tid="${c.id}"><span>${esc(c.t)}</span><select data-change="dump-move" data-id="${c.id}" aria-label="Where should ${esc(c.t)} go?">${P.map(([x, n]) => `<option value="${esc(x)}" ${x === c.to ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select><button class="x" data-act="dump-del" data-id="${c.id}" aria-label="Remove ${esc(c.t)}">×</button></li>`).join('')}</ul></section>`; }).join('')}</div>` : ''}
      ${D.someday.length ? `<div class="sheet dump-someday"><h3>${ic('moon')}Someday</h3><ul>${D.someday.map((s) => `<li><span>${esc(s.t)}</span><button class="btn ghost small" data-act="someday-today" data-id="${s.id}">Do it today</button><button class="x" data-act="someday-del" data-id="${s.id}" aria-label="Remove ${esc(s.t)}">×</button></li>`).join('')}</ul></div>` : ''}`,
    };
  };
  Object.assign(ACT, {
    async 'dump-sort'() {
      const D = await loadDump();
      const list = splitDump($('#dumpText').value);
      if (!list.length) { toast('Write something first.'); $('#dumpText').focus(); return; }
      const goals = named(await loadSeason());
      const box = $('#dumpText').getBoundingClientRect();
      const from = new Map();
      list.forEach((t, i) => { const c = { id: newId(), t, to: placeFor(t, goals) }; D.cards.push(c); from.set(c.id, { left: box.left + 20 + (i % 3) * 30, top: box.top + 14 + i * 24 }); });
      D.text = ''; save(dKey());
      await rerender();
      fly(from);
    },
    async 'dump-move'(el) {
      const D = await loadDump(); const c = D.cards.find((x) => x.id === el.dataset.id); if (!c) return;
      const li = el.closest('li').getBoundingClientRect();
      c.to = el.value; save(dKey()); await rerender(); fly(new Map([[c.id, li]]));
    },
    async 'dump-del'(el) { const D = await loadDump(); D.cards = D.cards.filter((c) => c.id !== el.dataset.id); save(dKey()); rerender(); },
    async 'dump-save'() {
      const D = await loadDump(); const S = await loadSeason();
      const notes = [];
      for (const c of D.cards) {
        if (c.to === 'habit') { (ctx.S.myGoals ??= []).push({ id: `g-${newId()}`, name: c.t, kind: 'tick', goal: '', unit: '' }); save('settings'); }
        else if (c.to === 'note') notes.push(c.t.replace(/^(notes?|idea)\s*[:-]\s*/i, ''));
        else if (c.to === 'someday') D.someday.push({ id: c.id, t: c.t });
        else {
          const g = c.to.startsWith('g:') && S.goals.find((x) => x.id === c.to.slice(2));
          if (g) { g.tasks.push({ id: c.id, t: c.t, lane: '', done: false }); save(sKey()); } else await addToday(c.t);
        }
      }
      if (notes.length) {
        const N = await load('notebook', { pages: [] });
        let page = N.pages.find((x) => x.id === 'braindump');
        if (!page) N.pages.push(page = { id: 'braindump', title: 'Brain dump notes', body: '', style: 'lined' });
        page.body = [page.body, ...notes.map((n) => `• ${n}`)].filter(Boolean).join('\n'); save('notebook');
      }
      const n = D.cards.length;
      D.cards = []; save(dKey());
      ctx.confetti?.(50);
      toast(`${n} thing${n === 1 ? '' : 's'} put away. Your head is empty now.`);
      rerender();
    },
    async 'someday-today'(el) { const D = await loadDump(); const s = D.someday.find((x) => x.id === el.dataset.id); if (!s) return; await addToday(s.t); D.someday = D.someday.filter((x) => x !== s); save(dKey()); toast("Added to today's tasks."); rerender(); },
    async 'someday-del'(el) { const D = await loadDump(); D.someday = D.someday.filter((x) => x.id !== el.dataset.id); save(dKey()); rerender(); },
  });

  // ---------- small habit grids on the day page ----------
  ctx.habitGrid = (M, d) => {
    const m = d.getMonth(), dn = d.getDate(), last = new Date(d.getFullYear(), m + 1, 0).getDate();
    const hit = ([id, , , , , goal, kind], n) => { const x = Number(M.track[id]?.[n] || 0); return kind === 'tick' ? !!M.track[id]?.[n] : id === 'screen' ? x > 0 && x <= goal : x >= goal; };
    // Your own goals come first, then the built-in ones.
    const all = dailyGoals().sort((a, b) => String(b[0]).startsWith('g-') - String(a[0]).startsWith('g-')).slice(0, 6);
    return `<div class="habits">${all.map((g) => {
      const [id, label, , , , , kind] = g; const on = hit(g, dn);
      const box = kind === 'tick' ? `<button class="hb-box ${on ? 'on' : ''}" data-act="habit-tick" data-id="${id}" data-m="${m}" data-d="${dn}" aria-pressed="${on}" aria-label="${esc(label)}">${on ? ic('check') : ''}</button>`
        : `<a class="hb-box ${on ? 'on' : ''}" href="#/eve/${iso(d)}" aria-label="Log ${esc(label)}">${on ? ic('check') : ''}</a>`;
      return `<div class="habit">${box}<div><b>${esc(label)}</b><div class="hb-dots" aria-hidden="true">${Array.from({ length: last }, (_, i) => `<i class="${hit(g, i + 1) ? 'on' : ''} ${i + 1 === dn ? 'now' : ''}"></i>`).join('')}</div></div></div>`;
    }).join('')}</div><input class="add-line" id="addGoal" placeholder="+ add a habit" data-enter="goal-add" aria-label="Add a habit">`;
  };
  ACT['habit-tick'] = async (el) => {
    const { id, d } = el.dataset, m = Number(el.dataset.m);
    const M = await loadMonth(ctx.S.year, m);
    M.track[id] ??= {};
    if (M.track[id][d]) delete M.track[id][d]; else M.track[id][d] = 1;
    save(mKey(ctx.S.year, m)); rerender();
  };
  // "Pick one for me": shuffles through what is left and lands on one.
  ACT['pick-one'] = async (el) => {
    const rows = $$('.day-sheet .top3 li:not(.slot-empty):not(.done), .day-sheet .todos li:not(.done):not(.moved):not(.starred)');
    if (!rows.length) { toast('Nothing left to do. Enjoy it.'); return; }
    el.disabled = true;
    const pick = Math.floor(Math.random() * rows.length);
    const steps = calm.matches || rows.length === 1 ? 0 : 9;
    for (let i = 0; i < steps; i++) { const r = rows[i % rows.length]; r.classList.add('picked'); await wait(60 + i * 18); r.classList.remove('picked'); }
    rows[pick].classList.add('picked');
    rows[pick].scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' });
    toast(`Do this one: ${rows[pick].querySelector('input:not([type=checkbox])')?.value || ''}`);
    setTimeout(() => rows[pick].classList.remove('picked'), 4000);
    el.disabled = false;
  };

  // ---------- foil & animal-print stickers ----------
  const defs = document.createElement('div');
  defs.innerHTML = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    <linearGradient id="foilA" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F8B8D4"/><stop offset=".22" stop-color="#FFF0C2"/><stop offset=".42" stop-color="#B5F0DC"/><stop offset=".6" stop-color="#B9D3FF"/><stop offset=".8" stop-color="#E3BEFF"/><stop offset="1" stop-color="#FFC6DA"/></linearGradient>
    <linearGradient id="foilB" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D9DDE6"/><stop offset=".3" stop-color="#FFFFFF"/><stop offset=".48" stop-color="#A9B0C2"/><stop offset=".65" stop-color="#F4E6FF"/><stop offset="1" stop-color="#BFC8D8"/></linearGradient>
    ${[['leoPink', '#F06AA6'], ['leoFoil', 'url(#foilA)'], ['leoLime', '#D3E34B']].map(([id, c]) => `<pattern id="${id}" width="26" height="24" patternUnits="userSpaceOnUse"><rect width="26" height="24" fill="${c}"/><g fill="none" stroke="#1d1418" stroke-width="3" stroke-linecap="round"><path d="M4 7q0-4 4-4M11 5q2 3-1 5M17 15q3-4 6 0M22 20q-4 2-6-1M3 18q3-2 5 1"/></g><g fill="#1d1418"><circle cx="20" cy="5" r="1.8"/><circle cx="12" cy="18" r="1.6"/></g></pattern>`).join('')}
    <pattern id="zebra" width="22" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(-18)"><rect width="22" height="16" fill="#FFF7FA"/><path d="M0 4q6-5 11 0t11 0v4q-6 4-11 0t-11 0z" fill="#1d1418"/></pattern>
    <pattern id="mirror" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="#6F7890"/><rect x="1" y="1" width="10" height="10" fill="url(#foilA)"/></pattern></defs></svg>`;
  document.body.append(defs.firstElementChild);
  const burst = (n, R, r, cx = 75, cy = 50, sy = 0.72) => `M${Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2, q = i % 2 ? r : R; return `${(cx + Math.cos(a) * q).toFixed(1)} ${(cy + Math.sin(a) * q * sy).toFixed(1)}`; }).join('L')}Z`;
  const words = (lines, size, y, extra = '') => lines.map((l, i) => `<text x="75" y="${y + i * size * 0.92}" text-anchor="middle" font-size="${size}" class="fs-t" ${extra}>${l}</text>`).join('');
  const HEART = 'M50 88C18 64 6 46 8 29 10 12 34 6 50 26 66 6 90 12 92 29 94 46 82 64 50 88Z';
  const FOILS = {
    finished: ['0 0 150 100', `<ellipse cx="75" cy="50" rx="70" ry="38" fill="url(#foilA)"/>${words(['FINISHED'], 25, 59)}`],
    bigday: ['0 0 150 100', `<path d="${burst(18, 72, 60)}" fill="url(#foilB)"/>${words(['BIG', 'DAY'], 29, 48)}`],
    nope: ['0 0 150 100', `<ellipse cx="75" cy="50" rx="62" ry="42" fill="url(#foilB)"/>${words(['NOPE,', 'NOT NOW'], 24, 47)}`],
    paid: ['0 0 150 100', `<path d="${burst(14, 72, 62)}" fill="url(#foilA)"/>${words(['ALL PAID'], 25, 59)}`],
    proud: ['0 0 150 100', `<rect x="10" y="16" width="130" height="68" rx="16" fill="#D3E34B"/>${words(['SO PROUD', 'OF YOU'], 24, 46)}`],
    chai: ['0 0 150 100', `<path d="M8 26h134v14a10 10 0 0 0 0 20v14H8V60a10 10 0 0 0 0-20z" fill="url(#foilA)"/>${words(['CHAI DATE'], 23, 58)}`],
    rest: ['0 0 150 100', `<path d="M8 26h134v14a10 10 0 0 0 0 20v14H8V60a10 10 0 0 0 0-20z" fill="url(#foilB)"/>${words(['REST DAY'], 25, 59)}`],
    atlast: ['0 0 150 100', `<text x="75" y="64" text-anchor="middle" font-size="46" class="fs-s">at last</text>`],
    glow: ['0 0 150 100', `<text x="75" y="64" text-anchor="middle" font-size="40" class="fs-s pink">glowing</text>`],
    yes: ['0 0 100 100', `<path d="${burst(9, 48, 27, 50, 50, 1)}" fill="url(#foilB)"/><text x="50" y="59" text-anchor="middle" font-size="26" class="fs-t">YES</text>`],
    heartpink: ['0 0 100 96', `<path d="${HEART}" fill="url(#leoPink)"/>`],
    heartfoil: ['0 0 100 96', `<path d="${HEART}" fill="url(#leoFoil)"/>`],
    heartzebra: ['0 0 100 96', `<path d="${HEART}" fill="url(#zebra)" stroke="#1d1418" stroke-width="3"/>`],
    starlime: ['0 0 100 100', `<path d="${burst(5, 48, 23, 50, 53, 1)}" fill="url(#leoLime)" stroke-linejoin="round"/>`],
    starpink: ['0 0 100 100', `<path d="${burst(5, 48, 23, 50, 53, 1)}" fill="url(#leoPink)" stroke-linejoin="round"/>`],
    bow: ['0 0 130 90', '<g fill="url(#foilA)" stroke="#1d1418" stroke-width="1.5" stroke-linejoin="round"><path d="M58 46L36 84l14-2 8 6 12-34zM72 46l22 38-14-2-8 6-12-34z"/><path d="M62 36C40 8 12 6 8 20c-4 16 2 38 14 40 14 2 30-10 40-18zM68 36c22-28 50-30 54-16 4 16-2 38-14 40-14 2-30-10-40-18z"/><rect x="55" y="27" width="20" height="24" rx="8"/></g>'],
    disco: ['0 0 100 110', '<path d="M50 2v14" stroke="#1d1418" stroke-width="2"/><circle cx="50" cy="60" r="44" fill="url(#mirror)"/><ellipse cx="36" cy="42" rx="14" ry="9" fill="#fff" opacity=".65" transform="rotate(-35 36 42)"/>'],
    cherry: ['0 0 100 100', '<path d="M36 62C40 36 54 20 74 12M66 66C68 44 70 26 74 12" fill="none" stroke="#1d1418" stroke-width="4" stroke-linecap="round"/><circle cx="32" cy="72" r="20" fill="url(#leoPink)"/><circle cx="68" cy="76" r="18" fill="url(#foilA)"/>'],
  };
  const TABS = [['Words', ['finished', 'bigday', 'nope', 'paid', 'proud', 'chai', 'rest', 'atlast', 'glow', 'yes']], ['Prints & shapes', ['heartpink', 'heartfoil', 'heartzebra', 'starlime', 'starpink', 'bow', 'disco', 'cherry']]];
  ctx.foilSvg = (id) => { const f = FOILS[id]; return f ? `<svg class="foil" viewBox="${f[0]}" role="img" aria-label="${id} sticker">${f[1]}</svg>` : ''; };
  ctx.foilDrawer = () => TABS.map(([n, ids]) => `<h4 class="foil-h">${n}</h4><div class="foil-grid">${ids.map((id) => `<button data-act="add-foil" data-v="${id}" aria-label="Add ${id} sticker">${ctx.foilSvg(id)}</button>`).join('')}</div>`).join('');
}
