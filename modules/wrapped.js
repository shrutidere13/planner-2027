// At the end of 2027: Wrapped (story slides built from your data), awards, 2028 time capsule.
export default function wrapped(ctx) {
  const { ROUTES, ACT, MONTHS, MOODS, $, $$, esc, ic, load, save, inp, area, lined, pageHead, toast, rerender, money } = ctx;
  const key = () => `wrapped-${ctx.S.year}`;
  const loadW = () => load(key(), { awards: {}, capsule: { text: '', predictions: '', keep: '', sealed: false, peek: false } });
  const AWARDS = [['day', 'Best day of the year'], ['meal', 'Best meal'], ['cafe', 'Best cafe'], ['book', 'Best book'], ['song', 'Song of the year'], ['person', 'Person of the year'],
    ['decision', 'Best decision'], ['lesson', 'Biggest lesson'], ['proud', 'Proudest moment'], ['purchase', 'Best money spent'], ['trip', 'Best trip'], ['habit', 'Favourite new habit']];

  async function stats() {
    const y = ctx.S.year;
    const Ms = await Promise.all(MONTHS.map((_, m) => ctx.loadMonth(y, m)));
    const sum = (f) => Ms.reduce((s, M) => s + f(M), 0);
    const vals = (id) => Ms.flatMap((M) => Object.values(M.track?.[id] || {}).map(Number).filter((x) => x > 0));
    const avg = (a) => (a.length ? a.reduce((x, z) => x + z, 0) / a.length : 0);
    const todos = Ms.flatMap((M) => Object.values(M.daily).flatMap((d) => d.todos || []));
    const moodCount = MOODS.map((md) => ({ ...md, n: sum((M) => Object.values(M.mood).filter((x) => x === md.id).length) })).sort((a, b) => b.n - a.n);
    // Days you logged anything in Body & mind
    const logDays = sum((M) => new Set(Object.values(M.track || {}).flatMap((o) => Object.keys(o || {}).filter((d) => o[d] !== '' && o[d] != null))).size);
    const F = await load(`fun-${y}`, { firsts: [], books: {}, bingo: { done: {} } });
    const Mem = await load(`memory-${y}`, { moments: [], photos: {} });
    const Cf = await load('cafes', { items: [] });
    const Y = await ctx.loadYear();
    const spent = sum((M) => M.budget.items.reduce((s, it) => s + Number(it.amt || 0), 0));
    const today = new Date();
    let noSpend = 0;
    Ms.forEach((M, m) => { const sd = new Set(M.budget.items.map((it) => Number(it.d))); for (let d = 1; d <= ctx.daysIn(y, m); d++) if (new Date(y, m, d) <= today && !sd.has(d)) noSpend++; });
    const cafes = Cf.items.filter((c) => c.status === 'visited' && (c.visited || '').startsWith(String(y)));
    const topCafe = [...cafes].sort((a, b) => (b.rating || 0) - (a.rating || 0))[0];
    return {
      tasks: todos.filter((t) => t.done).length, logDays,
      sleep: avg(vals('sleep')), steps: vals('steps').reduce((a, b) => a + b, 0), water: vals('water').reduce((a, b) => a + b, 0),
      workout: vals('workout').reduce((a, b) => a + b, 0), pages: vals('pages').reduce((a, b) => a + b, 0),
      books: MONTHS.filter((_, m) => F.books?.[m]?.done).length, firsts: F.firsts?.length || 0, bingo: Object.values(F.bingo?.done || {}).filter(Boolean).length,
      moments: Mem.moments?.length || 0, photos: Object.values(Mem.photos || {}).filter((p) => p?.img).length,
      cafes: cafes.length, topCafe, mood: moodCount[0]?.n ? moodCount[0] : null, spent, noSpend,
      things: (Y.bucket || []).filter((b) => b.done).length,
    };
  }

  // ---------- story slides ----------
  let slide = 0, timer = null;
  ROUTES.wrapped = async () => {
    const s = await stats();
    const y = ctx.S.year;
    const nice = (n) => Math.round(n).toLocaleString();
    const slides = [
      { bg: '#B3243B', pat: 'stars', kicker: 'your', big: `${y}`, small: 'wrapped', note: 'Tap to see your year.' },
      { bg: '#D6246E', pat: 'stripes', kicker: 'you ticked off', big: nice(s.tasks), small: 'tasks', note: s.tasks ? 'Look at you go.' : 'The list is waiting for you.' },
      { bg: '#2E7D4F', pat: 'greenstripe', kicker: 'you checked in on your body & mind on', big: nice(s.logDays), small: s.logDays === 1 ? 'day' : 'days', note: s.logDays ? 'Showing up for yourself counts.' : 'Start small. One glass of water at a time.' },
      { bg: '#2346A0', pat: 'checker', kicker: 'you walked', big: nice(s.steps), small: 'steps', note: `and drank ${nice(s.water)} glasses of water` },
      { bg: '#7B61C9', pat: 'stars', kicker: 'on an average night you slept', big: s.sleep ? s.sleep.toFixed(1) : '–', small: 'hours', note: `You moved for ${nice(s.workout)} minutes in total.` },
      { bg: '#E8891C', pat: 'swirl', kicker: 'you read', big: nice(s.books), small: s.books === 1 ? 'book' : 'books', note: `${nice(s.pages)} pages in all` },
      { bg: '#8E5BB5', pat: 'lilac', kicker: 'you tried', big: nice(s.firsts), small: s.firsts === 1 ? 'new thing' : 'new things', note: `and saved ${nice(s.moments)} moments, ${s.photos} photos of the month` },
      { bg: '#5B3A2E', pat: 'gingham', kicker: 'you hopped into', big: nice(s.cafes), small: s.cafes === 1 ? 'cafe' : 'cafes', note: s.topCafe ? `Top spot: ${esc(s.topCafe.name)}` : 'So many cafes, so little time.' },
      { bg: s.mood?.c || '#D6246E', pat: 'stripes', kicker: 'your most common mood was', big: s.mood ? s.mood.e : '?', small: s.mood ? s.mood.label : 'unwritten', note: s.mood ? `${s.mood.n} days of it` : 'Log moods on the daily pages.' },
      { bg: '#1F3A33', pat: 'greenstripe', kicker: 'you had', big: nice(s.noSpend), small: 'no-spend days', note: `and spent ${money(s.spent)} in total` },
      { bg: '#B3243B', pat: 'stars', kicker: 'from your 27 things, you did', big: nice(s.things), small: 'of them', note: `plus ${s.bingo} bingo squares stamped` },
      { bg: '#D6246E', pat: 'stripes', kicker: "that's a wrap on", big: `${y}`, small: 'well done, you', note: 'Now go write your awards and seal your 2028 time capsule.', last: true },
    ];
    slide = Math.min(slide, slides.length - 1);
    return {
      decor: null,
      html: `<section class="wrapped">
        <div class="story" id="story" data-n="${slides.length}">
          <div class="story-bars">${slides.map((_, i) => `<i class="${i < slide ? 'done' : ''} ${i === slide ? 'now' : ''}"><b></b></i>`).join('')}</div>
          ${slides.map((x, i) => `<div class="story-slide pat-${x.pat} ${i === slide ? 'on' : ''}" style="--bg:${x.bg}" aria-hidden="${i !== slide}">
            <p class="ss-kicker">${x.kicker}</p><p class="ss-big">${x.big}</p><p class="ss-small">${x.small}</p><p class="ss-note">${x.note}</p>
            ${x.last ? `<div class="ss-links"><a class="btn" href="#/awards">${ic('sticker')}My awards</a><a class="btn" href="#/capsule">${ic('lock')}Time capsule</a></div>` : ''}
          </div>`).join('')}
          <button class="story-nav prev" data-act="story" data-d="-1" aria-label="Previous">${ic('back')}</button>
          <button class="story-nav next" data-act="story" data-d="1" aria-label="Next">${ic('arrow')}</button>
        </div>
        <p class="hint center">Tap the sides or use the arrow keys. Numbers update as you fill in your planner.</p>
      </section>`,
      after() { autoplay(); },
    };
  };
  function show(i) {
    const st = $('#story'); if (!st) return;
    const n = Number(st.dataset.n);
    slide = Math.max(0, Math.min(n - 1, i));
    $$('.story-slide', st).forEach((s, j) => { s.classList.toggle('on', j === slide); s.setAttribute('aria-hidden', j !== slide); });
    $$('.story-bars i', st).forEach((b, j) => { b.className = j < slide ? 'done' : j === slide ? 'now' : ''; });
    if (slide === n - 1) ctx.confetti?.();
    autoplay();
  }
  function autoplay() {
    clearTimeout(timer);
    const st = $('#story'); if (!st || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (slide < Number(st.dataset.n) - 1) timer = setTimeout(() => { if ($('#story')) show(slide + 1); }, 5200);
  }
  ACT.story = (el) => show(slide + Number(el.dataset.d));
  document.addEventListener('keydown', (e) => {
    if (!$('#story') || e.target.closest('input, textarea')) return;
    if (e.key === 'ArrowRight') show(slide + 1);
    if (e.key === 'ArrowLeft') show(slide - 1);
  });
  window.addEventListener('hashchange', () => { clearTimeout(timer); if (!location.hash.startsWith('#/wrapped')) slide = 0; });

  // ---------- awards ----------
  ROUTES.awards = async () => {
    const k = key();
    const W = await loadW();
    const medal = ['#E8B84A', '#B9C2CC', '#C98A5B'];
    return {
      html: `${pageHead('and the award goes to…', `My ${ctx.S.year} awards`)}
      <div class="awards-grid">${AWARDS.map(([id, label], i) => `<div class="award" style="--m:${medal[i % 3]};--d:${i * 40}ms">
        <svg class="medal" viewBox="0 0 60 80" aria-hidden="true"><path d="M18 0h10l6 26h-10zM42 0H32l-6 26h10z" fill="#D6246E"/><circle cx="30" cy="50" r="22" fill="var(--m)"/><circle cx="30" cy="50" r="16" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2"/><path d="M30 39l3.4 7 7.6.9-5.6 5.2 1.5 7.5L30 56l-6.9 3.6 1.5-7.5-5.6-5.2 7.6-.9z" fill="#fff" fill-opacity=".85"/></svg>
        <h4>${label}</h4>${inp(k, W, `awards.${id}`, 'placeholder="the winner is…" aria-label="' + label + '"')}</div>`).join('')}</div>`,
    };
  };

  // ---------- 2028 time capsule ----------
  ROUTES.capsule = async () => {
    const k = key();
    const W = await loadW();
    const y = ctx.S.year;
    const openOn = new Date(y + 1, 0, 1);
    const ready = new Date() >= openOn;
    const days = Math.max(0, Math.ceil((openOn - new Date()) / 864e5));
    const Cp = W.capsule;
    if (Cp.sealed && !Cp.peek) {
      return {
        html: `${pageHead(`for whoever I am in ${y + 1}`, `${y + 1} time capsule`)}
        <div class="capsule-scene">
          <div class="capsule sealed"><div class="cap-lid"></div><div class="cap-body"><span>${y + 1}</span></div></div>
          <p class="env-note">${ready ? `Happy ${y + 1}! Your capsule is ready.` : `Sealed until 1 January ${y + 1}.`}</p>
          ${ready ? '' : `<div class="countdown"><b>${days}</b><span>days to go</span></div>`}
          <button class="btn ${ready ? 'primary' : 'ghost'}" data-act="capsule-open">${ready ? 'Open it' : 'Peek early'}</button>
        </div>`,
      };
    }
    return {
      html: `${pageHead(`for whoever I am in ${y + 1}`, `${y + 1} time capsule`)}
      <div class="spread capsule-open">
        <div class="page"><h3 class="section-h">A note to ${y + 1}-me</h3>${lined(k, W, 'capsule.text', 12, 'Here is what this year felt like…')}</div>
        <div class="page"><h3 class="section-h">My predictions for ${y + 1}</h3>${lined(k, W, 'capsule.predictions', 6, 'I bet that by next December…')}
          <h3 class="section-h mt">Things I hope stay the same</h3>${lined(k, W, 'capsule.keep', 5)}
          <div class="welcome-links">${Cp.sealed ? `<button class="btn" data-act="capsule-reseal">${ic('lock')}Seal it again</button>` : `<button class="btn primary" data-act="capsule-seal">${ic('lock')}Seal until ${y + 1}</button>`}</div></div>
      </div>`,
    };
  };
  ACT['capsule-seal'] = async () => {
    const W = await loadW();
    if (!W.capsule.text.trim() && !W.capsule.predictions.trim()) { toast('Write something first.'); return; }
    const sp = $('.capsule-open');
    if (sp && !matchMedia('(prefers-reduced-motion: reduce)').matches) await sp.animate([{ transform: 'none', opacity: 1 }, { transform: 'scale(.3) translateY(200px)', opacity: 0 }], { duration: 600, easing: 'cubic-bezier(.5,0,.75,0)' }).finished;
    W.capsule.sealed = true; W.capsule.peek = false; save(key()); rerender(); toast('Sealed. See you next year.');
  };
  ACT['capsule-reseal'] = async () => { const W = await loadW(); W.capsule.peek = false; save(key()); rerender(); };
  ACT['capsule-open'] = async () => {
    const W = await loadW();
    if (new Date() < new Date(ctx.S.year + 1, 0, 1) && !confirm('Open your time capsule early?')) return;
    $('.capsule')?.classList.add('opening');
    await new Promise((r) => setTimeout(r, 700));
    W.capsule.peek = true; save(key()); rerender();
  };
}
