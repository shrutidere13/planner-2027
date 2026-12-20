// 05 The Life Department: health & trackers (year view), finances (year view), career.
export default function life(ctx) {
  const { ROUTES, ACT, METRICS, MONTHS, CATS, MOODS, $, esc, ic, newId, load, save, mKey, inp, lined, pageHead, money, rerender, toast } = ctx;
  const key = () => `life-${ctx.S.year}`;
  const loadL = () => load(key(), { career: { focus: '', wins: [], learn: [], ideas: '', mentors: '' } });
  const allMonths = () => Promise.all(MONTHS.map((_, m) => ctx.loadMonth(ctx.S.year, m)));
  const goals = () => ({ ...ctx.DEFAULT_SETTINGS.goals, ...(ctx.S.goals || {}) });
  const avgOf = (obj) => { const v = Object.values(obj || {}).map(Number).filter((x) => x > 0); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0; };
  const fmt = (id, x) => (id === 'steps' ? Math.round(x).toLocaleString() : +x.toFixed(1));

  // Little bar chart: 12 months, one bar each, with the goal as a dashed line.
  function barChart(values, goal, col, unit) {
    const max = Math.max(goal * 1.2, ...values, 1);
    const w = 300, h = 120, bw = w / 12;
    return `<svg viewBox="0 0 ${w} ${h + 18}" class="mini-chart" role="img" aria-label="Monthly averages">
      <line x1="0" x2="${w}" y1="${h - (goal / max) * h}" y2="${h - (goal / max) * h}" stroke="${col}" stroke-dasharray="4 4" opacity=".6"/>
      ${values.map((x, i) => `<rect class="grow-bar" style="--d:${i * 40}ms" x="${i * bw + 4}" y="${h - (x / max) * h}" width="${bw - 8}" height="${(x / max) * h}" rx="4" fill="${col}" opacity="${x ? 1 : 0.15}"><title>${MONTHS[i]}: ${x ? +x.toFixed(1) : 'no data'} ${unit}</title></rect>
        <text x="${i * bw + bw / 2}" y="${h + 14}" text-anchor="middle" font-size="9" fill="#8a6f77">${MONTHS[i][0]}</text>`).join('')}
    </svg>`;
  }

  ROUTES.health = async () => {
    const Ms = await allMonths();
    const G = goals();
    const cards = METRICS.map(([id, label, icon, unit, col]) => {
      const vals = Ms.map((M) => avgOf(M.track?.[id]));
      const logged = vals.filter(Boolean);
      const yearAvg = logged.length ? logged.reduce((a, b) => a + b, 0) / logged.length : 0;
      const hitDays = Ms.reduce((s, M) => s + Object.values(M.track?.[id] || {}).filter((x) => (id === 'screen' ? Number(x) > 0 && Number(x) <= G[id] : Number(x) >= G[id])).length, 0);
      return `<div class="sheet metric-card" style="--c:${col}">
        <div class="mc-head"><span class="mc-icon">${ic(icon)}</span><div><h3>${label}</h3><small>daily goal ${fmt(id, G[id])} ${unit}</small></div>
          <div class="mc-big"><b>${logged.length ? fmt(id, yearAvg) : '–'}</b><small>avg ${unit}</small></div></div>
        ${barChart(vals, G[id], col, unit)}
        <p class="mc-foot"><b>${hitDays}</b> ${id === 'screen' ? 'days under your limit' : 'days you hit your goal'}</p>
      </div>`;
    }).join('');
    const moods = MOODS.map((md) => ({ ...md, n: Ms.reduce((s, M) => s + Object.values(M.mood).filter((x) => x === md.id).length, 0) }));
    const totalMoods = moods.reduce((s, x) => s + x.n, 0);
    return {
      html: `${pageHead('your body keeps the score, so keep score kindly', 'Health & trackers')}
      <div class="health-banner">
        <div class="hb-art" aria-hidden="true"><img src="img/stickers/broccoli.png" alt="" class="hb-sticker a"><img src="img/stickers/strawberries.png" alt="" class="hb-sticker b"><img src="img/stickers/cucumber.png" alt="" class="hb-sticker c"></div>
        <div><h2>Eat the rainbow, drink the water, go to bed.</h2><p>Log water, sleep, steps, workouts, screen time and reading on each day's page. This is the whole year at once.</p>
        <div class="welcome-links left"><a class="btn primary" href="#/day">${ic('sun')}Log today</a><a class="btn" href="#/meals">${ic('bowl')}Plan meals</a></div></div>
      </div>
      <div class="metric-grid">${cards}</div>
      <div class="sheet"><h3 class="section-h">Mood across the year</h3>
        ${totalMoods ? `<div class="mood-strip">${moods.filter((x) => x.n).map((x) => `<span style="flex:${x.n};background:${x.c}" title="${x.label}: ${x.n} days">${x.e}</span>`).join('')}</div>
        <div class="legend">${moods.map((x) => `<span><i style="background:${x.c}"></i>${x.label} ${x.n}</span>`).join('')}</div>` : '<p class="empty">Log your mood on the daily pages and it shows up here.</p>'}
        <a class="card-link" href="#/pixels">${ic('grid')}See the year in pixels</a></div>`,
    };
  };

  ROUTES.finances = async () => {
    const Ms = await allMonths();
    const rows = Ms.map((M, m) => {
      const B = M.budget;
      const spent = B.items.reduce((s, it) => s + Number(it.amt || 0), 0);
      return { m, income: Number(B.income || 0), spent, saved: Number(B.savings || 0), invested: Number(B.invested || 0), items: B.items, met: B.met };
    });
    const tot = (f) => rows.reduce((s, r) => s + r[f], 0);
    const max = Math.max(1, ...rows.map((r) => Math.max(r.income, r.spent)));
    const byCat = CATS.map((c) => ({ ...c, v: rows.reduce((s, r) => s + r.items.filter((it) => it.cat === c.id).reduce((a, it) => a + Number(it.amt || 0), 0), 0) })).sort((a, b) => b.v - a.v);
    const catMax = Math.max(1, byCat[0]?.v || 0);
    const metCount = rows.filter((r) => r.met === 'yes').length;
    return {
      html: `${pageHead('where the money went, and where it grew', `Finances ${ctx.S.year}`)}
      <div class="money-tiles">
        <div class="mt-tile" style="--c:#2E7D4F"><span>Earned</span><b>${money(tot('income'))}</b></div>
        <div class="mt-tile" style="--c:#D6246E"><span>Spent</span><b>${money(tot('spent'))}</b></div>
        <div class="mt-tile" style="--c:#E8891C"><span>Saved</span><b>${money(tot('saved'))}</b></div>
        <div class="mt-tile" style="--c:#2346A0"><span>Invested</span><b>${money(tot('invested'))}</b></div>
      </div>
      <div class="spread">
        <div class="page"><h3 class="section-h">Month by month</h3>
          <div class="legend left"><span><i style="background:#2E7D4F"></i>Income</span><span><i style="background:#D6246E"></i>Spent</span></div>
          <div class="pair-bars">${rows.map((r) => `<a class="pb-row" href="#/m/${r.m + 1}/money"><span>${MONTHS[r.m].slice(0, 3)}</span>
            <div><i class="in" style="width:${(r.income / max) * 100}%"></i><i class="out" style="width:${(r.spent / max) * 100}%"></i></div>
            <b>${r.income || r.spent ? money(r.income - r.spent) : '–'}</b></a>`).join('')}</div>
          <p class="hint">Tap a month to open its Money page. The last column is income minus spending.</p></div>
        <div class="page"><h3 class="section-h">What I spent on</h3>
          ${byCat.map((c) => `<div class="cat-row"><span class="cat-name"><i class="cat-dot" style="background:${c.c}"></i>${c.label}</span><div class="bar"><i style="width:${(c.v / catMax) * 100}%;background:${c.c}"></i></div><span class="cat-nums"><b>${money(c.v)}</b></span></div>`).join('')}
          <div class="met-count"><b>${metCount}</b><span>months you met your money goals</span></div></div>
      </div>`,
    };
  };

  ROUTES.career = async () => {
    const k = key();
    const L = await loadL();
    const C = L.career;
    return {
      html: `${pageHead('work that feels like mine', 'Career')}
      <div class="sheet career-focus"><h3 class="section-h">My career focus this year</h3>
        ${inp(k, L, 'career.focus', 'class="big-line" placeholder="Get promoted, switch fields, start the side project…" aria-label="Career focus"')}</div>
      <div class="spread">
        <div class="page"><h3 class="section-h">${ic('trophy')}Wins, big and small</h3>
          <ul class="win-list">${C.wins.map((w, i) => `<li><span class="win-date">${esc(w.date)}</span>${esc(w.t)}<button class="x" data-act="win-del" data-i="${i}" aria-label="Remove">×</button></li>`).join('') || '<li class="empty">Shipped a thing? Got a thank-you? Write it down. Future-you will want this list at review time.</li>'}</ul>
          <input class="add-line" id="addWin" placeholder="+ add a win" data-enter="win-add" aria-label="Add a win">
          <h3 class="section-h mt">${ic('bulb')}Skills to learn</h3>
          <ul class="checklist">${C.learn.map((s, i) => `<li class="${s.done ? 'done' : ''}">${ctx.chk(k, L, `career.learn.${i}.done`)}${inp(k, L, `career.learn.${i}.t`)}<button class="x" data-act="learn-del" data-i="${i}" aria-label="Remove">×</button></li>`).join('')}</ul>
          <input class="add-line" id="addLearn" placeholder="+ add a skill" data-enter="learn-add" aria-label="Add a skill"></div>
        <div class="page"><h3 class="section-h">Ideas & projects</h3>${lined(k, L, 'career.ideas', 8, 'Side projects, things to pitch, courses…')}
          <h3 class="section-h mt">People I want to learn from</h3>${lined(k, L, 'career.mentors', 5)}</div>
      </div>`,
    };
  };
  ACT['win-add'] = async (el) => {
    const t = el.value.trim(); if (!t) return;
    const L = await loadL();
    L.career.wins.unshift({ t, date: new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) });
    save(key()); await rerender('#addWin'); toast('Win logged. Proud of you.');
  };
  ACT['win-del'] = async (el) => { const L = await loadL(); L.career.wins.splice(el.dataset.i, 1); save(key()); rerender(); };
  ACT['learn-add'] = async (el) => { const t = el.value.trim(); if (!t) return; const L = await loadL(); L.career.learn.push({ t, done: false }); save(key()); rerender('#addLearn'); };
  ACT['learn-del'] = async (el) => { const L = await loadL(); L.career.learn.splice(el.dataset.i, 1); save(key()); rerender(); };
}
