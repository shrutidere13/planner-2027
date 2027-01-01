// Challenges (monthly) and the 2027 bingo card. Also provides ctx.confetti for celebrations.
export default function fun(ctx) {
  const { ROUTES, ACT, MONTHS, $, $$, esc, ic, newId, load, save, inp, chk, pageHead, toast, rerender, daysIn, iso } = ctx;
  const key = () => `fun-${ctx.S.year}`;
  const BINGO = ['Watch a sunrise', 'Try a new cuisine', 'Take a solo trip', 'Finish a book in a day', 'Cook a new recipe', 'A no-phone day', 'Visit a museum', 'Call an old friend',
    'Picnic in a park', 'Try a new workout class', 'Go stargazing', 'Write a letter by hand', 'Thrift something lovely', 'Volunteer', 'Dance in the rain', 'Take a pottery class'];
  const defaults = () => ({ firsts: [], solo: {}, kindness: {}, books: {}, bingo: { cells: [...BINGO], done: {} } });
  const loadF = () => load(key(), defaults());
  let editBingo = false;

  // ---------- confetti, shared with other pages ----------
  ctx.confetti = (n = 120) => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cols = ['#D6246E', '#F7A8C4', '#E8891C', '#F5C451', '#2E7D4F', '#2346A0', '#8E5BB5'];
    const box = document.createElement('div');
    box.className = 'confetti';
    for (let i = 0; i < n; i++) {
      const p = document.createElement('i');
      p.style.cssText = `left:${Math.random() * 100}%;background:${cols[i % cols.length]};--x:${(Math.random() - 0.5) * 300}px;--r:${Math.random() * 900}deg;animation-delay:${Math.random() * 0.4}s;width:${6 + Math.random() * 6}px;height:${8 + Math.random() * 10}px`;
      box.appendChild(p);
    }
    document.body.appendChild(box);
    setTimeout(() => box.remove(), 3200);
  };

  // ---------- monthly challenges ----------
  const nowMonth = () => { const t = new Date(); return t.getFullYear() === ctx.S.year ? t.getMonth() : t.getFullYear() < ctx.S.year ? -1 : 11; };
  function monthRow(F, id, label, color, icon, prompt) {
    const k = key();
    const done = MONTHS.filter((_, m) => F[id]?.[m]?.done).length;
    return `<div class="sheet challenge" style="--c:${color}">
      <div class="ch-top"><span class="ch-icon">${ic(icon)}</span><div><h3>${label}</h3><p>${prompt}</p></div><div class="ch-score"><b>${done}</b>/12</div></div>
      <div class="month-dots">${MONTHS.map((n, m) => `<button class="mdot ${F[id]?.[m]?.done ? 'on' : ''} ${m === nowMonth() ? 'now' : ''}" data-act="ch-toggle" data-c="${id}" data-m="${m}" aria-pressed="${!!F[id]?.[m]?.done}" title="${n}">${ctx.MON_SHORT[m]}</button>`).join('')}</div>
      <details class="ch-notes"><summary>Notes for each month</summary>
        <div class="ch-note-grid">${MONTHS.map((n, m) => `<label><span>${ctx.MON_SHORT[m]}</span>${inp(k, F, `${id}.${m}.note`, `placeholder="what I did…" aria-label="${label} ${n}"`)}</label>`).join('')}</div></details>
    </div>`;
  }
  const shelf = (F) => MONTHS.map((n, m) => {
    const b = F.books[m] || {};
    const cols = ['#D6246E', '#2346A0', '#E8891C', '#2E7D4F', '#8E5BB5', '#B3243B', '#E8B84A', '#1C7C7D', '#F07AAA', '#5B4A4F', '#C2562F', '#7393C4'];
    return `<div class="spine ${b.title ? 'filled' : ''} ${b.done ? 'read' : ''}" style="--c:${cols[m]};--h:${78 + ((m * 13) % 22)}%" title="${n}"><span>${esc(b.title || n)}</span></div>`;
  }).join('');

  ROUTES.challenges = async () => {
    const k = key();
    const F = await loadF();
    const y = ctx.S.year;
    const Ms = await Promise.all(MONTHS.map((_, m) => ctx.loadMonth(y, m)));
    const today = new Date();
    let total = 0, run = 0, best = 0;
    const grid = MONTHS.map((n, m) => {
      const spendDays = new Set(Ms[m].budget.items.map((it) => Number(it.d)));
      return `<div class="ns-row"><span>${n[0]}</span>${Array.from({ length: daysIn(y, m) }, (_, i) => {
        const d = new Date(y, m, i + 1);
        if (d > today) { run = run; return '<i class="future"></i>'; }
        const free = !spendDays.has(i + 1);
        if (free) { total++; run++; best = Math.max(best, run); } else run = 0;
        return `<i class="${free ? 'free' : 'spent'}" title="${i + 1} ${n}"></i>`;
      }).join('')}</div>`;
    }).join('');
    return {
      html: `${pageHead('one small adventure a month', 'Monthly challenges')}
      <div class="ch-grid2">
        <div class="sheet challenge firsts" style="--c:#E8891C">
          <div class="ch-top"><span class="ch-icon">${ic('sparkle')}</span><div><h3>First-time experiences</h3><p>Everything you try for the very first time.</p></div><div class="ch-score"><b>${F.firsts.length}</b>firsts</div></div>
          <ul class="firsts-list">${F.firsts.map((f, i) => `<li style="--i:${i}"><span class="f-date">${esc(f.date)}</span>${esc(f.t)}<button class="x" data-act="first-del" data-i="${i}" aria-label="Remove">×</button></li>`).join('') || '<li class="empty">First sushi, first solo trip, first 10K…</li>'}</ul>
          <input class="add-line" id="addFirst" placeholder="+ my first…" data-enter="first-add" aria-label="Add a first">
        </div>
        <div class="sheet challenge ns-card" style="--c:#2E7D4F">
          <div class="ch-top"><span class="ch-icon">${ic('wallet')}</span><div><h3>The no-spend challenge</h3><p>Days with no spending, counted from what you log on the daily pages.</p></div><div class="ch-score"><b>${total}</b>days</div></div>
          <div class="ns-grid">${grid}</div>
          <p class="ns-foot">Best streak: <b>${best}</b> days in a row</p>
        </div>
      </div>
      ${monthRow(F, 'solo', 'Solo date', '#D6246E', 'heart', 'One date with yourself every month. Tap a month when you’ve done it.')}
      <div class="sheet challenge books" style="--c:#2346A0">
        <div class="ch-top"><span class="ch-icon">${ic('book')}</span><div><h3>Read 12 books</h3><p>One book a month. Fill the shelf.</p></div><div class="ch-score"><b>${MONTHS.filter((_, m) => F.books[m]?.done).length}</b>/12</div></div>
        <div class="shelf" id="shelf">${shelf(F)}</div>
        <details class="ch-notes" open><summary>My books</summary>
          <div class="book-rows">${MONTHS.map((n, m) => `<div class="book-row"><span>${ctx.MON_SHORT[m]}</span>${inp(k, F, `books.${m}.title`, `placeholder="Title" aria-label="${n} book title" data-shelf`)}${inp(k, F, `books.${m}.author`, 'placeholder="Author" aria-label="Author"')}<label class="read-tick">${chk(k, F, `books.${m}.done`, 'data-shelf')}<span>read</span></label></div>`).join('')}</div></details>
      </div>
      ${monthRow(F, 'kindness', 'Random acts of kindness', '#8E5BB5', 'gift', 'One thoughtful thing for someone else, every month.')}
      <a class="sheet challenge photo-link" href="#/photos" style="--c:#E8891C"><span class="ch-icon">${ic('camera')}</span><div><h3>Photo of the month</h3><p>Capture one favourite moment each month. Open the gallery.</p></div>${ic('arrow')}</a>`,
      update(el) {
        if (el?.hasAttribute('data-shelf')) $('#shelf').innerHTML = shelf(F);
      },
    };
  };
  ACT['ch-toggle'] = async (el) => {
    const F = await loadF();
    const { c, m } = el.dataset;
    F[c][m] ??= {};
    F[c][m].done = !F[c][m].done;
    save(key());
    el.classList.toggle('on', F[c][m].done);
    el.setAttribute('aria-pressed', F[c][m].done);
    if (F[c][m].done) el.animate([{ transform: 'scale(1.4) rotate(-10deg)' }, { transform: 'none' }], { duration: 350, easing: 'cubic-bezier(.2,.8,.3,1)' });
    const score = el.closest('.challenge').querySelector('.ch-score b');
    score.textContent = MONTHS.filter((_, i) => F[c][i]?.done).length;
    if (score.textContent === '12') { ctx.confetti(); toast('All 12 months. Legend.'); }
  };
  ACT['first-add'] = async (el) => {
    const t = el.value.trim(); if (!t) return;
    const F = await loadF();
    F.firsts.unshift({ id: newId(), t, date: new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) });
    save(key());
    await rerender('#addFirst');
    ctx.confetti(40);
  };
  ACT['first-del'] = async (el) => { const F = await loadF(); F.firsts.splice(el.dataset.i, 1); save(key()); rerender(); };

  // ---------- 2027 bingo ----------
  const LINES = [...[0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((c) => r * 4 + c)), ...[0, 1, 2, 3].map((c) => [0, 1, 2, 3].map((r) => r * 4 + c)), [0, 5, 10, 15], [3, 6, 9, 12]];
  const bingos = (B) => LINES.filter((l) => l.every((i) => B.done[i])).length;
  ROUTES.bingo = async () => {
    const k = key();
    const F = await loadF();
    const B = F.bingo;
    const count = Object.values(B.done).filter(Boolean).length;
    return {
      html: `${pageHead('a year full of little adventures', `My ${ctx.S.year} bingo`)}
      <div class="bingo-wrap">
        <div class="bingo-card pat-gingham">
          <div class="bingo-title"><b>BINGO</b><span>${ctx.S.year}</span></div>
          <div class="bingo-grid ${editBingo ? 'editing' : ''}">${B.cells.map((t, i) => editBingo
    ? `<label class="b-cell">${inp(k, F, `bingo.cells.${i}`, `aria-label="Square ${i + 1}"`)}</label>`
    : `<button class="b-cell ${B.done[i] ? 'on' : ''}" data-act="bingo-tap" data-i="${i}" aria-pressed="${!!B.done[i]}"><span>${esc(t)}</span><i class="stamp" aria-hidden="true">${ic('heart')}</i></button>`).join('')}</div>
        </div>
        <div class="sheet bingo-side">
          <div class="big-count"><b id="bingoCount">${count}</b><span>of 16 done</span></div>
          <div class="big-count"><b id="bingoLines">${bingos(B)}</b><span>bingos</span></div>
          <p class="hint">Tap a square when you've done it. Complete a row, column or diagonal for a bingo.</p>
          <button class="btn ${editBingo ? 'primary' : 'ghost'}" data-act="bingo-edit">${ic('pen')}${editBingo ? 'Done editing' : 'Write my own squares'}</button>
          ${editBingo ? '' : `<button class="btn ghost" data-act="bingo-shuffle">${ic('shuffle')}Shuffle squares</button>`}
        </div>
      </div>`,
    };
  };
  ACT['bingo-tap'] = async (el) => {
    const F = await loadF();
    const B = F.bingo;
    const i = el.dataset.i;
    const before = bingos(B);
    B.done[i] = !B.done[i];
    save(key());
    el.classList.toggle('on', B.done[i]);
    el.setAttribute('aria-pressed', B.done[i]);
    if (B.done[i]) $('.stamp', el).animate([{ transform: 'scale(3) rotate(-30deg)', opacity: 0 }, { transform: 'scale(.9) rotate(-12deg)', opacity: 1, offset: 0.7 }, { transform: 'rotate(-12deg)' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.3,1)' });
    $('#bingoCount').textContent = Object.values(B.done).filter(Boolean).length;
    const after = bingos(B);
    $('#bingoLines').textContent = after;
    if (after > before) { ctx.confetti(); toast('BINGO!'); }
  };
  ACT['bingo-edit'] = () => { editBingo = !editBingo; rerender(); };
  ACT['bingo-shuffle'] = async () => {
    const F = await loadF();
    const pairs = F.bingo.cells.map((t, i) => [t, !!F.bingo.done[i]]).sort(() => Math.random() - 0.5);
    F.bingo.cells = pairs.map((p) => p[0]);
    F.bingo.done = Object.fromEntries(pairs.map((p, i) => [i, p[1]]));
    save(key());
    await rerender();
    $$('.b-cell').forEach((c, i) => c.animate([{ transform: 'rotateY(180deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 400, delay: i * 30, fill: 'backwards' }));
  };
}
