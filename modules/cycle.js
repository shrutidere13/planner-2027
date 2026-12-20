// Period tracker: log flow and symptoms day by day; the tracker works out your periods, average
// cycle and period length, and estimates the next periods, fertile window and ovulation.
// Data: one doc, "cycle", not tied to the planner year (cycles cross from December into January).
export default function cycle(ctx) {
  const { ROUTES, ACT, HOOKS, esc, ic, load, save, inp, iso, fromIso, addDays, short, DAY_NAMES, MONTHS, pageHead, rerender, toast, weekdayOrder } = ctx;
  const KEY = 'cycle';
  const FLOWS = [['spotting', 'Spotting'], ['light', 'Light'], ['medium', 'Medium'], ['heavy', 'Heavy']];
  const SYMPTOMS = [['cramps', 'Cramps'], ['headache', 'Headache'], ['bloating', 'Bloating'], ['backache', 'Back pain'], ['tender', 'Tender breasts'],
    ['acne', 'Acne'], ['tired', 'Tired'], ['cravings', 'Cravings'], ['moody', 'Mood swings'], ['nausea', 'Nausea'], ['sleep', 'Poor sleep'], ['energy', 'Full of energy']];
  const symLabel = Object.fromEntries(SYMPTOMS);
  const loadC = () => load(KEY, { days: {}, typical: { cycle: 28, period: 5 } });
  const gap = (a, b) => Math.round((fromIso(b) - fromIso(a)) / 864e5); // days from a to b
  const todayIso = () => iso(new Date());
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  let sel = null; // selected day on the tracker page
  let month = null; // { y, m } shown on the tracker page

  // ---------- the maths ----------
  function analyse(D) {
    // Periods = runs of flow days (spotting alone doesn't start one); a 1-day gap still counts as the same period.
    const flowDays = Object.keys(D.days).filter((k) => D.days[k]?.flow && D.days[k].flow !== 'spotting').sort();
    const periods = [];
    for (const k of flowDays) {
      const last = periods.at(-1);
      if (last && gap(last.end, k) <= 2) last.end = k;
      else periods.push({ start: k, end: k });
    }
    periods.forEach((p) => { p.len = gap(p.start, p.end) + 1; });
    const cycles = [];
    for (let i = 1; i < periods.length; i++) {
      const len = gap(periods[i - 1].start, periods[i].start);
      if (len >= 15 && len <= 60) cycles.push({ start: periods[i - 1].start, len, period: periods[i - 1].len });
    }
    const recent = cycles.slice(-6);
    const avgCycle = recent.length ? Math.round(recent.reduce((s, c) => s + c.len, 0) / recent.length) : Number(D.typical.cycle) || 28;
    const recentP = periods.slice(-6);
    const avgPeriod = recentP.length ? Math.max(2, Math.round(recentP.reduce((s, p) => s + p.len, 0) / recentP.length)) : Number(D.typical.period) || 5;
    const last = periods.at(-1) || null;
    // Predicted periods and fertile windows from the last start onwards.
    const pred = new Map(); // iso -> 'period' | 'fertile' | 'ov'
    const mark = (d, t) => { const k = iso(d); if (!pred.has(k) || t === 'ov' || (t === 'period')) pred.set(k, t); };
    let next = null;
    if (last) {
      const s0 = fromIso(last.start);
      // the rest of the current period, if it's still going
      for (let i = last.len; i < avgPeriod; i++) { const d = addDays(s0, i); if (iso(d) >= todayIso()) mark(d, 'period'); }
      for (let k = 1; k <= 14; k++) {
        const start = addDays(s0, avgCycle * k);
        if (!next && iso(start) > last.end) next = start;
        const ov = addDays(start, -14);
        for (let i = -5; i <= 1; i++) mark(addDays(ov, i), i === 0 ? 'ov' : 'fertile');
        for (let i = 0; i < avgPeriod; i++) mark(addDays(start, i), 'period');
      }
      // never predict over days you've already logged
      for (const k of Object.keys(D.days)) if (D.days[k]?.flow) pred.delete(k);
    }
    return { periods, cycles, avgCycle, avgPeriod, last, next, pred, logged: cycles.length };
  }

  // Where you are in your cycle on a given day.
  function status(A, dayIso, D) {
    if (!A.last || dayIso < A.last.start) return null;
    const cd = gap(A.last.start, dayIso) + 1;
    const ovDay = A.avgCycle - 13; // cycle day of ovulation: 14 days before the next period starts
    const flow = D.days[dayIso]?.flow;
    let phase, tone;
    if ((flow && flow !== 'spotting') || cd <= Math.max(A.last.len, 1) || (cd <= A.avgPeriod && dayIso >= todayIso() && A.pred.get(dayIso) === 'period')) { phase = 'Period'; tone = 'period'; }
    else if (cd === ovDay) { phase = 'Ovulation (estimated)'; tone = 'ov'; }
    else if (cd >= ovDay - 5 && cd <= ovDay + 1) { phase = 'Fertile window (estimated)'; tone = 'fertile'; }
    else if (cd < ovDay) { phase = 'Follicular phase'; tone = 'follicular'; }
    else { phase = 'Luteal phase'; tone = 'luteal'; }
    const next = addDays(fromIso(A.last.start), A.avgCycle * Math.max(1, Math.ceil(cd / A.avgCycle)));
    const late = cd > A.avgCycle ? cd - A.avgCycle : 0;
    const inDays = gap(dayIso, iso(next));
    return { cd, phase, tone, next, inDays, late };
  }

  // ---------- the cycle ring ----------
  function ring(A, st, size = 'big') {
    const N = Math.min(45, Math.max(21, A.avgCycle));
    const r = 80, C = 2 * Math.PI * r, seg = C / N;
    const ovDay = A.avgCycle - 13; // cycle day of ovulation: 14 days before the next period starts
    const kind = (day) => (day <= A.avgPeriod ? 'period' : day === ovDay ? 'ov' : day >= ovDay - 5 && day <= ovDay + 1 ? 'fertile' : day < ovDay ? 'follicular' : 'luteal');
    const segs = Array.from({ length: N }, (_, i) => `<circle class="rs rs-${kind(i + 1)} ${st && st.cd === i + 1 ? 'rs-now' : ''}" r="${r}" cx="100" cy="100" stroke-dasharray="${(seg - 2.2).toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="${(-i * seg).toFixed(2)}"/>`).join('');
    const at = st ? Math.min(st.cd, N) : 0;
    const ang = ((at - 0.5) / N) * 2 * Math.PI - Math.PI / 2;
    const dot = st ? `<circle class="ring-dot" cx="${(100 + r * Math.cos(ang)).toFixed(1)}" cy="${(100 + r * Math.sin(ang)).toFixed(1)}" r="11"/>` : '';
    const mid = st
      ? `<text x="100" y="84" class="ring-small">cycle day</text><text x="100" y="124" class="ring-big">${st.cd}</text>`
      : `<text x="100" y="96" class="ring-small">log your</text><text x="100" y="116" class="ring-small">first period</text>`;
    return `<svg class="cycle-ring ${size}" viewBox="0 0 200 200" role="img" aria-label="${st ? `Cycle day ${st.cd}. ${st.phase}` : 'No period logged yet'}"><g transform="rotate(-90 100 100)">${segs}</g>${dot}${mid}</svg>`;
  }

  const nextLine = (st) => (!st ? '' : st.late ? `Period is <b>${plural(st.late, 'day')} late</b>` : st.inDays === 0 ? 'Period expected <b>today</b>' : `Next period in <b>${plural(st.inDays, 'day')}</b> · ${short(st.next)}`);

  // ---------- page ----------
  ROUTES.cycle = async () => {
    const D = await loadC();
    const A = analyse(D);
    const t = todayIso();
    const st = status(A, t, D);
    sel ??= t;
    if (!month) { const n = new Date(); month = { y: n.getFullYear(), m: n.getMonth() }; }
    const { y, m } = month;
    const first = new Date(y, m, 1);
    const order = weekdayOrder();
    const lead = order.indexOf(first.getDay());
    const days = new Date(y, m + 1, 0).getDate();
    const cell = (i) => {
      const d = new Date(y, m, i), k = iso(d), day = D.days[k] || {};
      const p = A.pred.get(k);
      const cls = [day.flow ? `fl fl-${day.flow}` : '', !day.flow && p ? `pr pr-${p}` : '', k === t ? 'today' : '', k === sel ? 'sel' : '', k > t ? 'future' : ''].join(' ');
      const marks = `${day.sym?.length ? '<i class="m-sym"></i>' : ''}${day.note ? '<i class="m-note"></i>' : ''}`;
      return `<button class="cy-day ${cls}" data-act="cy-sel" data-d="${k}" aria-label="${short(d)}${day.flow ? `, ${day.flow} flow` : p ? `, predicted ${p === 'ov' ? 'ovulation' : p}` : ''}"><span>${i}</span>${marks}</button>`;
    };
    const sd = D.days[sel] || {};
    const sDate = fromIso(sel);
    const sSt = status(A, sel, D);
    // Symptoms in the last 3 months
    const since = iso(addDays(new Date(), -92));
    const counts = {};
    Object.entries(D.days).filter(([k]) => k >= since).forEach(([, v]) => (v.sym || []).forEach((s) => { counts[s] = (counts[s] || 0) + 1; }));
    const top = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 6);
    const topMax = top[0]?.[1] || 1;
    const hist = A.cycles.slice(-8).reverse();
    const current = A.last ? { start: A.last.start, period: A.last.len, len: gap(A.last.start, t) + 1, now: true } : null;
    return {
      decor: null,
      html: `${pageHead('your cycle', 'Period tracker')}
      <div class="cycle-page">
        <section class="sheet cy-hero tone-${st?.tone || 'none'}">
          ${ring(A, st)}
          <div class="cy-now">
            <p class="eyebrow">today · ${short(new Date())}</p>
            <h2>${st ? esc(st.phase) : 'Start tracking'}</h2>
            <p class="cy-next">${st ? nextLine(st) : 'Tap the day your last period started on the calendar, then choose the flow. The tracker learns your cycle from there.'}</p>
            <div class="cy-actions">
              ${D.days[t]?.flow && D.days[t].flow !== 'spotting'
    ? `<button class="btn" data-act="cy-flow" data-d="${t}" data-f="">${ic('x')}Not on my period today</button>`
    : `<button class="btn primary" data-act="cy-flow" data-d="${t}" data-f="medium">${ic('drop')}My period started today</button>`}
            </div>
          </div>
          <dl class="cy-stats">
            <div><dt>Average cycle</dt><dd>${A.avgCycle}<small>days</small></dd></div>
            <div><dt>Average period</dt><dd>${A.avgPeriod}<small>days</small></dd></div>
            <div><dt>Last period</dt><dd class="sm">${A.last ? short(fromIso(A.last.start)) : '–'}</dd></div>
            <div><dt>Next period</dt><dd class="sm">${A.next ? short(A.next) : '–'}</dd></div>
          </dl>
        </section>

        <div class="cy-grid">
          <section class="sheet cy-cal">
            <header class="cy-cal-head">
              <button class="mh-arrow" data-act="cy-month" data-dir="-1" aria-label="Previous month">‹</button>
              <h3>${MONTHS[m]} <span>${y}</span></h3>
              <button class="mh-arrow" data-act="cy-month" data-dir="1" aria-label="Next month">›</button>
            </header>
            <div class="cy-week">${order.map((w) => `<span>${DAY_NAMES[w].slice(0, 2)}</span>`).join('')}</div>
            <div class="cy-days">${'<span></span>'.repeat(lead)}${Array.from({ length: days }, (_, i) => cell(i + 1)).join('')}</div>
            <ul class="cy-legend">
              <li><i class="lg-flow"></i>Period</li><li><i class="lg-pred"></i>Expected period</li>
              <li><i class="lg-fertile"></i>Fertile window</li><li><i class="lg-ov"></i>Ovulation</li><li><i class="lg-sym"></i>Symptoms</li>
            </ul>
          </section>

          <section class="sheet cy-edit">
            <p class="eyebrow">${sel === t ? 'today' : DAY_NAMES[sDate.getDay()]}${sSt ? ` · cycle day ${sSt.cd}` : ''}</p>
            <h3>${sDate.getDate()} ${MONTHS[sDate.getMonth()]} ${sDate.getFullYear()}</h3>
            <h4>Flow</h4>
            <div class="cy-flows" role="radiogroup" aria-label="Flow">
              <button class="cy-flow none ${sd.flow ? '' : 'on'}" data-act="cy-flow" data-d="${sel}" data-f="" role="radio" aria-checked="${!sd.flow}">None</button>
              ${FLOWS.map(([f, l]) => `<button class="cy-flow f-${f} ${sd.flow === f ? 'on' : ''}" data-act="cy-flow" data-d="${sel}" data-f="${f}" role="radio" aria-checked="${sd.flow === f}"><i></i>${l}</button>`).join('')}
            </div>
            <h4>How I feel</h4>
            <div class="cy-syms">${SYMPTOMS.map(([s, l]) => `<button class="cy-sym ${(sd.sym || []).includes(s) ? 'on' : ''}" data-act="cy-sym" data-d="${sel}" data-s="${s}" aria-pressed="${(sd.sym || []).includes(s)}">${l}</button>`).join('')}</div>
            <h4>Note</h4>
            ${inp(KEY, D, `days.${sel}.note`, 'class="cy-note" placeholder="Anything worth remembering…" aria-label="Note for this day"')}
          </section>
        </div>

        <div class="cy-grid">
          <section class="sheet cy-history">
            <h3>${ic('loop')}Cycle history</h3>
            ${current || hist.length ? `<ul>${[current, ...hist].filter(Boolean).map((c) => `<li class="${c.now ? 'now' : ''}">
              <span class="ch-date">${short(fromIso(c.start))}${c.now ? '<em>now</em>' : ''}</span>
              <span class="ch-bar" style="--w:${Math.min(100, (c.len / 40) * 100)}%"><i class="ch-p" style="--pw:${Math.min(100, (Math.min(c.period, c.len) / 40) * 100)}%"></i></span>
              <span class="ch-len"><b>${c.len}</b> ${c.now ? 'days so far' : 'days'}</span></li>`).join('')}</ul>
              <p class="hint">The pink part is the period, the bar is the whole cycle.</p>`
    : '<p class="empty">Your cycles will appear here once you log a period.</p>'}
          </section>
          <section class="sheet cy-insights">
            <h3>${ic('sparkle')}Last 3 months</h3>
            ${top.length ? `<ul class="cy-top">${top.map(([s, n]) => `<li><span>${esc(symLabel[s] || s)}</span><i style="--w:${(n / topMax) * 100}%"></i><b>${n}</b></li>`).join('')}</ul>`
    : '<p class="empty">Tap how you feel on any day and your most common symptoms show up here.</p>'}
            <h4>If you don't have much history yet</h4>
            <p class="hint">Predictions use these until you've logged two periods.</p>
            <div class="cy-typical">
              <label>Usual cycle <input type="number" min="15" max="60" inputmode="numeric" ${ctx.bind(KEY, 'typical.cycle')} value="${esc(D.typical.cycle)}" data-change="cy-redraw"> days</label>
              <label>Usual period <input type="number" min="1" max="12" inputmode="numeric" ${ctx.bind(KEY, 'typical.period')} value="${esc(D.typical.period)}" data-change="cy-redraw"> days</label>
            </div>
          </section>
        </div>
        <p class="hint cy-disclaimer">${ic('bulb')}Predictions are estimates from your own history. They're great for planning, but don't rely on them for birth control, and talk to a doctor if anything feels off.</p>
      </div>`,
    };
  };

  // ---------- actions ----------
  const tidy = (D, k) => { const d = D.days[k]; if (d && !d.flow && !d.sym?.length && !d.note) delete D.days[k]; };
  ACT['cy-sel'] = (el) => { sel = el.dataset.d; rerender(); };
  ACT['cy-month'] = (el) => {
    const d = new Date(month.y, month.m + Number(el.dataset.dir), 1);
    month = { y: d.getFullYear(), m: d.getMonth() };
    rerender();
  };
  ACT['cy-flow'] = async (el) => {
    const D = await loadC();
    const k = el.dataset.d;
    const f = el.dataset.f;
    D.days[k] ??= {};
    if (f) D.days[k].flow = f; else delete D.days[k].flow;
    tidy(D, k);
    save(KEY);
    if (f && el.closest('.cy-hero, .card-cycle')) toast('Logged. You can change the flow on the calendar.');
    rerender();
  };
  ACT['cy-sym'] = async (el) => {
    const D = await loadC();
    const k = el.dataset.d, s = el.dataset.s;
    D.days[k] ??= {};
    const list = new Set(D.days[k].sym || []);
    list.has(s) ? list.delete(s) : list.add(s);
    D.days[k].sym = [...list];
    tidy(D, k);
    save(KEY);
    el.classList.toggle('on', list.has(s));
    el.setAttribute('aria-pressed', list.has(s));
    if (el.closest('.cy-edit')) rerender();
  };
  ACT['cy-redraw'] = () => setTimeout(() => rerender(), 700);

  // ---------- card on Today ----------
  HOOKS.day.push(async (d) => {
    const D = await loadC();
    const A = analyse(D);
    const k = iso(d);
    const st = status(A, k, D);
    const day = D.days[k] || {};
    return `<div class="sheet home-card card-cycle tone-${st?.tone || 'none'}">
      <h3>${ic('drop')}Cycle</h3>
      <div class="cc-row">${ring(A, st, 'small')}
        <div><b class="cc-phase">${st ? esc(st.phase) : 'Not tracking yet'}</b>
          <p class="cc-next">${st ? nextLine(st) : 'Log your period to see where you are in your cycle.'}</p></div></div>
      <div class="cy-flows compact" role="radiogroup" aria-label="Flow on this day">
        <button class="cy-flow none ${day.flow ? '' : 'on'}" data-act="cy-flow" data-d="${k}" data-f="" role="radio" aria-checked="${!day.flow}">None</button>
        ${FLOWS.map(([f, l]) => `<button class="cy-flow f-${f} ${day.flow === f ? 'on' : ''}" data-act="cy-flow" data-d="${k}" data-f="${f}" role="radio" aria-checked="${day.flow === f}"><i></i>${l}</button>`).join('')}
      </div>
      <a class="card-link" href="#/cycle" data-act="cy-open" data-d="${k}">${ic('calendar')}Symptoms & calendar</a>
    </div>`;
  });
  ACT['cy-open'] = (el) => { sel = el.dataset.d; const d = fromIso(sel); month = { y: d.getFullYear(), m: d.getMonth() }; location.hash = '#/cycle'; };
}
