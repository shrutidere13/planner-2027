// 01 The Beginning: hello page, letter to future me, leave behind / let in, life rules.
export default function beginning(ctx) {
  const { ROUTES, ACT, $, $$, esc, ic, newId, load, save, inp, area, lined, pageHead, toast, rerender, helloArt } = ctx;
  const key = () => `begin-${ctx.S.year}`;
  const defaults = () => ({
    theme: '', words: ['', '', ''], letter: { text: '', sealed: false, sealedOn: '' },
    leave: [], welcome: [], rules: [], beautiful: '', beautyWords: [],
  });
  const loadB = () => load(key(), defaults());
  const WORD_COLORS = ['#D6246E', '#E8891C', '#2E7D4F'];

  // ---------- Hello, 2027! ----------
  ROUTES.hello = async () => {
    const k = key();
    const B = await loadB();
    const y = ctx.S.year;
    return {
      html: `<section class="hello">
        <div class="poster pat-stripes hello-poster">
          <img class="float-sticker s1" src="img/stickers/star-red.png" alt="" aria-hidden="true">
          <img class="float-sticker s3" src="img/stickers/star-gold.png" alt="" aria-hidden="true">
          <p class="poster-kicker">hello,</p>
          <h1 class="poster-title big">${y}!</h1>
          <p class="poster-sub">My theme for the year</p>
          <div class="theme-word" id="themeWord">${esc(B.theme) || 'your word here'}</div>
          ${inp(k, B, 'theme', 'class="theme-input" placeholder="Type your theme… e.g. Bloom" aria-label="Theme for the year" maxlength="24"')}
        </div>
        <div class="sheet three-words">
          <h3 class="section-h">My ${y} in three words</h3>
          <div class="word-cards">${B.words.map((_, i) => `<label class="word-card" style="--c:${WORD_COLORS[i]};--r:${[-4, 2, -2][i]}deg">
            <span class="wc-n">${i + 1}</span>${inp(k, B, `words.${i}`, `placeholder="${['brave', 'healthy', 'free'][i]}" maxlength="18" aria-label="Word ${i + 1}"`)}</label>`).join('')}</div>
        </div>
        <div class="spread">
          <div class="page center">${helloArt(y)}</div>
          <div class="page"><div class="letter">
            <h2>Dear ${esc(ctx.S.owner || 'me')},</h2>
            <p>This journal is a soft place to land. Plan the big dreams and the tiny to-dos here.</p>
            <p>Some weeks will be full and bright. Some will be quiet. Both count.</p>
            <p>Write messy. Stick stickers everywhere. Change your mind. Come back on the hard days and read how far you've come.</p>
            <p class="sign">Here's to a year that feels like yours.</p>
          </div>
          <div class="welcome-links"><a class="btn primary" href="#/letter">Write to future me ${ic('arrow')}</a><a class="btn" href="#/contents">See all chapters</a></div></div>
        </div>
      </section>`,
      update(el) {
        if (el?.classList.contains('theme-input')) {
          const w = $('#themeWord');
          w.textContent = el.value || 'your word here';
          w.animate([{ transform: 'scale(1.06) rotate(-1deg)' }, { transform: 'none' }], 300);
        }
      },
    };
  };

  // ---------- Letter to my December self ----------
  // Opening (like a sealed card arriving): a pink envelope with a wax seal pops in, the flap
  // lifts open, a card rises out of it, then flies forward and becomes the letter paper on the
  // page while the envelope falls away. Drawn in the page's own pinks and cream.
  let letterShown = false;
  addEventListener('hashchange', () => { if (!location.hash.startsWith('#/letter')) letterShown = false; });
  function letterIntro() {
    const paper = $('.letter-paper');
    if (!paper || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const W = Math.round(Math.min(innerWidth * 0.86, 440)), H = Math.round(W * 0.66);
    const y = ctx.S.year;
    const stage = document.createElement('div');
    stage.className = 'letter-intro';
    stage.innerHTML = `<div class="li-env" style="width:${W}px;height:${H}px;left:${(innerWidth - W) / 2}px;top:${innerHeight * 0.56 - H / 2}px">
      <div class="li-back"></div>
      <div class="li-card"><div class="li-card-in"><small>a time capsule for ${y}</small><b>Dear December-me,</b><span>a letter from January, to open in December</span></div></div>
      <div class="li-front"></div>
      <div class="li-flap"><i class="out"></i><i class="in"></i></div>
      <div class="li-seal">${ic('heart')}</div>
    </div>`;
    document.body.append(stage);
    const env = stage.firstElementChild;
    const card = $('.li-card', env), flap = $('.li-flap', env), seal = $('.li-seal', env), text = $('.li-card-in', env);
    paper.style.opacity = '0';
    const T = 3600;
    const at = (el, frames, from, to, easing = 'ease-in-out') => el.animate(frames, { delay: T * from, duration: T * (to - from), fill: 'both', easing });
    // the sealed envelope pops in
    at(env, [
      { transform: 'translateY(40px) scale(.82) rotate(-6deg)', opacity: 0 },
      { transform: 'translateY(-6px) scale(1.03) rotate(1deg)', opacity: 1, offset: 0.7 },
      { transform: 'none', opacity: 1 },
    ], 0, 0.14, 'cubic-bezier(.2,.8,.3,1.2)');
    // a little press on the seal, then the flap lifts open (and tucks behind the card)
    at(seal, [{ transform: 'translate(-50%, -50%)' }, { transform: 'translate(-50%, -50%) scale(1.14) rotate(-8deg)', offset: 0.5 }, { transform: 'translate(-50%, -50%)' }], 0.15, 0.25);
    at(flap, [{ transform: 'perspective(900px) rotateX(0deg)' }, { transform: 'perspective(900px) rotateX(180deg)' }], 0.26, 0.42, 'cubic-bezier(.45,0,.3,1)');
    setTimeout(() => { flap.style.zIndex = 1; }, T * 0.34);
    // the card rises out of the envelope
    at(card, [{ transform: 'none' }, { transform: `translateY(${-H * 0.66}px)` }], 0.42, 0.66, 'cubic-bezier(.3,.1,.2,1)');
    // then it flies forward to where the letter paper sits, and the envelope falls away
    setTimeout(() => {
      if (!stage.isConnected) return;
      const r = paper.getBoundingClientRect();
      const tw = r.width, ty = Math.max(r.top, 8), th = Math.min(r.height, innerHeight - ty - 12), tx = r.left;
      const now = card.getBoundingClientRect();
      card.getAnimations().forEach((x) => x.cancel());
      stage.append(card);
      Object.assign(card.style, { position: 'fixed', zIndex: 5, left: `${now.left}px`, top: `${now.top}px`, width: `${now.width}px`, height: `${now.height}px` });
      card.animate([
        { left: `${now.left}px`, top: `${now.top}px`, width: `${now.width}px`, height: `${now.height}px`, transform: 'none' },
        { left: `${now.left + (tx - now.left) * 0.5}px`, top: `${Math.min(now.top, ty) - 24}px`, width: `${now.width + (tw - now.width) * 0.6}px`, height: `${now.height + (th - now.height) * 0.6}px`, transform: 'rotate(2deg)', offset: 0.55 },
        { left: `${tx}px`, top: `${ty}px`, width: `${tw}px`, height: `${th}px`, transform: 'none' },
      ], { duration: T * 0.24, easing: 'cubic-bezier(.45,0,.25,1)', fill: 'forwards' });
      text.animate([{ opacity: 1 }, { opacity: 0 }], { duration: T * 0.1, fill: 'forwards' });
      env.animate([{ transform: 'none', opacity: 1 }, { transform: `translateY(${innerHeight * 0.55}px) rotate(10deg)`, opacity: 0 }], { duration: T * 0.22, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' });
      setTimeout(() => {
        paper.style.opacity = '';
        paper.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: 'ease-out' });
        card.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing: 'ease-in', fill: 'forwards' }).onfinish = () => stage.remove();
      }, T * 0.24);
    }, T * 0.72);
  }
  ROUTES.letter = async () => {
    const k = key();
    const B = await loadB();
    const y = ctx.S.year;
    const openOn = new Date(y, 11, 1);
    const today = new Date();
    const ready = today >= openOn;
    const days = Math.max(0, Math.ceil((openOn - today) / 864e5));
    const L = B.letter;
    let body;
    if (L.sealed && !L.peek) {
      body = `<div class="envelope-scene">
        <div class="envelope sealed ${ready ? 'ready' : ''}">
          <div class="env-back"></div><div class="env-flap"></div><div class="env-front"></div>
          <button class="wax" data-act="letter-open" aria-label="${ready ? 'Open the letter' : 'Open early'}">${ic('heart')}</button>
        </div>
        <p class="env-note">${ready ? 'It is December. Your letter is ready to open.' : `Sealed${L.sealedOn ? ` on ${new Date(L.sealedOn).toLocaleDateString('hi-IN-u-nu-latn', { day: 'numeric', month: 'long' })}` : ''}. Opens on 1 December ${y}.`}</p>
        ${ready ? '' : `<div class="countdown"><b>${days}</b><span>days to go</span></div>`}
        <button class="btn ${ready ? 'primary' : 'ghost'}" data-act="letter-open">${ready ? 'Open my letter' : 'Peek early'}</button>
      </div>`;
    } else {
      body = `<div class="letter-paper ${L.sealed ? 'opened' : ''}">
        <p class="lp-date">${L.sealed ? 'Written' : 'Writing'} in ${y - 1 === today.getFullYear() ? 'late ' + (y - 1) : y}, to be read in December ${y}</p>
        <h2>Dear December-me,</h2>
        ${area(k, B, 'letter.text', 'class="lined letter-text" rows="14" placeholder="What do you hope has happened? What are you scared of? What do you want to remember?" aria-label="Letter"')}
        <p class="lp-sign">Love, ${esc(ctx.S.owner || 'me')} (January)</p>
        <div class="welcome-links">${L.sealed
    ? `<button class="btn" data-act="letter-reseal">${ic('lock')}Seal it again</button>`
    : `<button class="btn primary" data-act="letter-seal">${ic('envelope')}Seal it until December</button>`}</div>
      </div>`;
    }
    return {
      html: `${pageHead('a time capsule for this year', 'Letter to future me')}${body}`,
      after() { if (!letterShown && $('.letter-paper')) { letterShown = true; letterIntro(); } },
    };
  };
  ACT['letter-seal'] = async () => {
    const B = await loadB();
    if (!B.letter.text.trim()) { toast('Write a few lines first.'); return; }
    const paper = $('.letter-paper');
    if (paper && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      await paper.animate([{ transform: 'none', opacity: 1 }, { transform: 'scale(.5) translateY(120px) rotateX(70deg)', opacity: 0 }], { duration: 650, easing: 'cubic-bezier(.5,0,.75,0)' }).finished;
    }
    B.letter.sealed = true;
    B.letter.peek = false;
    B.letter.sealedOn = new Date().toISOString();
    save(key());
    rerender();
    toast('Sealed. See you in December.');
  };
  ACT['letter-reseal'] = async () => { const B = await loadB(); B.letter.peek = false; save(key()); rerender(); };
  ACT['letter-open'] = async () => {
    const B = await loadB();
    const ready = new Date() >= new Date(ctx.S.year, 11, 1);
    if (!ready && !confirm('Open your letter before December?')) return;
    const env = $('.envelope');
    if (env) { env.classList.add('opening'); await new Promise((r) => setTimeout(r, 700)); }
    B.letter.peek = true;
    save(key());
    rerender();
  };

  // ---------- Leave behind / let in ----------
  // Painted flowers (img/flowers). Each wish keeps its own flower.
  const FLOWERS = [
    { file: 'pink-tulip', name: 'Pink tulip', c: '#E0558E' },
    { file: 'sunflower', name: 'Sunflower', c: '#E8A317' },
    { file: 'hyacinth', name: 'Hyacinth', c: '#5B7FD6' },
    { file: 'orange-lily', name: 'Orange lily', c: '#EE8A3C' },
    { file: 'purple-tulips', name: 'Purple tulips', c: '#7B3A8C' },
    { file: 'cosmos', name: 'Cosmos', c: '#C46BC9' },
    { file: 'red-tulip', name: 'Red tulip', c: '#8E1B2E' },
    { file: 'lavender', name: 'Lavender', c: '#6A4FB0' },
    { file: 'pink-lily', name: 'Pink lily', c: '#E86FA0' },
    { file: 'crocus', name: 'Crocus', c: '#8A55C8' },
  ];
  const flowerOf = (it) => (Number.isInteger(it.f) ? it.f : [...it.id].reduce((a, ch) => a + ch.charCodeAt(0), 0)) % FLOWERS.length;
  const nextFlower = (list) => {
    const used = list.map(flowerOf);
    const counts = FLOWERS.map((_, i) => used.filter((u) => u === i).length);
    const least = Math.min(...counts);
    const options = counts.map((c, i) => (c === least ? i : -1)).filter((i) => i >= 0 && i !== used.at(-1));
    return options.length ? options[(list.length * 3) % options.length] : counts.indexOf(least);
  };

  // The bouquet: stems meet at the ribbon (200, 372) and the heads fan out in rows, the back row tallest.
  // More wishes add rows and make each flower a little smaller, so it fills out instead of crowding.
  const bouquetSpots = (n) => {
    const rows = n <= 3 ? 1 : n <= 7 ? 2 : n <= 13 ? 3 : n <= 21 ? 4 : n <= 32 ? 5 : 6;
    const caps = Array.from({ length: rows }, (_, r) => 3 + r);
    const sum = caps.reduce((a, c) => a + c, 0);
    const count = caps.map((c) => Math.floor((n * c) / sum));
    for (let left = n - count.reduce((a, c) => a + c, 0), r = rows - 1; left > 0; left--, r = (r - 1 + rows) % rows) count[r]++;
    const size = [235, 205, 182, 164, 148, 134][rows - 1];
    const spots = [];
    count.forEach((c, r) => {
      const reach = rows === 1 ? 0.8 : 0.4 + 0.6 * (r / (rows - 1));
      const wide = rows === 1 ? 17 * (c - 1) : 52 + 14 * (r / (rows - 1)) + (c > 4 ? 6 : 0);
      for (let s = 0; s < c; s++) {
        const a = ((c === 1 ? 0 : -wide + (2 * wide * s) / (c - 1)) * Math.PI) / 180;
        const wob = (((s * 37 + r * 53) % 13) - 6) / 6;
        const x = 200 + 158 * reach * Math.sin(a), y = 262 - 212 * reach * Math.cos(a) + wob * 7;
        spots.push({ x, y, z: 20 - r * 3 + (s % 2), size: size * (1 + wob * 0.05), turn: (Math.atan2(x - 200, 372 - y) * 180) / Math.PI });
      }
    });
    return spots;
  };
  // Give each flower a place away from others of its kind.
  const arrange = (list) => {
    const free = bouquetSpots(list.length), placed = [];
    return list.map((it) => {
      const kind = flowerOf(it);
      const gap = (p) => Math.min(999, ...placed.filter((q) => q.kind === kind).map((q) => Math.hypot(q.x - p.x, q.y - p.y)));
      let k = free.findIndex((p) => gap(p) > 120);
      if (k < 0) k = free.reduce((b, p, i) => (gap(p) > gap(free[b]) ? i : b), 0);
      const [spot] = free.splice(k, 1);
      placed.push({ ...spot, kind });
      return spot;
    });
  };
  // Little white filler sprigs, so even a small bouquet looks full.
  const sprigs = [-58, -38, -19, 2, 21, 40, 59].map((a, i) => {
    const t = (a * Math.PI) / 180, len = 196 + (i % 3) * 20;
    const ex = 200 + Math.sin(t) * len * 0.86, ey = 352 - Math.cos(t) * len;
    const dots = Array.from({ length: 9 }, (_, d) => { const g = d * 2.4, r = 5 + d * 2.7; return `<circle cx="${(ex + Math.cos(g) * r).toFixed(1)}" cy="${(ey + Math.sin(g) * r).toFixed(1)}" r="${2.6 + (d % 3) * 0.7}"/>`; }).join('');
    return `<path d="M200 352 Q${(200 + (ex - 200) * 0.35).toFixed(1)} ${(352 + (ey - 352) * 0.6).toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}" stroke="#8DB48A" stroke-width="1.6" fill="none"/><g fill="#fff" stroke="#E9C9D5" stroke-width=".6">${dots}</g>`;
  }).join('');
  let fresh = '';   // the wish just added: only its flower drops in
  let heldWish = ''; // the wish whose flower is lifted
  const bouquet = (list) => {
    const n = list.length, spots = arrange(list);
    const held = list.find((x) => x.id === heldWish);
    const still = fresh && list.some((x) => x.id === fresh);
    const html = `<div class="bouquet ${n ? '' : 'empty'} ${still ? 'settled' : ''}" ${n ? 'data-act="bouquet-tap"' : ''}>
            <div class="bq-stage">
              <svg class="bq-back" viewBox="0 0 400 460" aria-hidden="true"><path d="M178 374 L34 214 Q70 206 88 160 Q138 196 200 150 Q262 196 312 160 Q330 206 366 214 L222 374Z" fill="#FFF6EC"/><path d="M178 374 L58 238 Q104 222 122 190 Q160 216 200 184 Q240 216 278 190 Q296 222 342 238 L222 374Z" fill="#FBDCE6"/>${sprigs}</svg>
              <div class="bq-flowers" aria-hidden="true">${list.map((it, i) => {
    const p = spots[i], f = FLOWERS[flowerOf(it)];
    return `<img src="img/flowers/${f.file}.png" alt="" draggable="false" data-wish="${it.id}" data-x="${(p.x / 4).toFixed(2)}" data-y="${((p.y + p.size * 0.13) / 4.6).toFixed(2)}" class="${it.id === fresh ? 'fresh' : ''} ${it.id === heldWish ? 'held' : ''}" style="left:${(p.x / 4).toFixed(2)}%;top:${(p.y / 4.6).toFixed(2)}%;height:${(p.size / 4.6).toFixed(2)}%;--a:${p.turn.toFixed(1)}deg;--d:${Math.min(1.4, i * 0.07).toFixed(2)}s;--sw:${(3.8 + (i % 4) * 0.5).toFixed(1)}s;z-index:${p.z}">`;
  }).join('')}</div>
              <svg class="bq-front" viewBox="0 0 400 460" aria-hidden="true"><defs><pattern id="bqDots" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(20)"><circle cx="6" cy="6" r="3" fill="#fff" opacity=".5"/></pattern></defs>
                <path d="M181 372 L136 440 Q152 450 168 441 Q184 452 200 442 Q216 452 232 441 Q248 450 264 440 L219 372Z" fill="#DB4A80"/><path d="M200 372 L190 444 M192 372 L160 444 M208 372 L240 444" stroke="#B72C63" stroke-width="2" opacity=".5"/>
                <path d="M338 230 Q300 262 196 306 L168 372 L224 374Z" fill="#E4588C"/><path d="M338 230 Q300 262 196 306 L168 372 L224 374Z" fill="url(#bqDots)"/>
                <path d="M62 230 Q104 268 236 318 L230 374 L176 374Z" fill="#F07BA6"/><path d="M62 230 Q104 268 236 318 L230 374 L176 374Z" fill="url(#bqDots)"/><path d="M62 230 Q104 268 236 318" fill="none" stroke="#FFD5E3" stroke-width="3"/>
                <g fill="#C4122F"><path d="M196 380 Q170 412 158 436 L172 431 L178 444 Q194 410 204 382Z"/><path d="M204 380 Q230 412 246 430 L232 430 L228 444 Q208 410 198 382Z"/><path d="M200 374 C176 344 136 340 134 364 C132 392 176 392 200 378Z"/><path d="M200 374 C224 344 264 340 266 364 C268 392 224 392 200 378Z"/></g>
                <path d="M196 374 C178 358 154 352 148 362 M204 374 C222 358 246 352 252 362" stroke="#8C0A20" stroke-width="2.4" fill="none" stroke-linecap="round"/><rect x="188" y="362" width="24" height="24" rx="8" fill="#A50D26"/><path d="M194 366 V382" stroke="#E8546A" stroke-width="2.5" stroke-linecap="round"/></svg>
            </div>
            <p class="bq-tag" aria-live="polite">${held ? esc(held.t) : n ? `${n} ${n === 1 ? 'wish' : 'wishes'}, tied with love` : 'Your bouquet is waiting. Add a wish below.'}</p>
          </div>`;
    fresh = '';
    return html;
  };
  // Flowers overlap, so the tap goes to the flower head nearest the finger.
  ACT['bouquet-tap'] = async (el, e) => {
    const box = $('.bq-stage', el).getBoundingClientRect();
    const px = e?.clientX ?? 0, py = e?.clientY ?? 0;
    let best = null, near = 70;
    el.querySelectorAll('.bq-flowers img').forEach((im) => {
      const d = Math.hypot(box.left + (im.dataset.x / 100) * box.width - px, box.top + (im.dataset.y / 100) * box.height - py);
      if (d < near) { near = d; best = im; }
    });
    const list = (await loadB()).welcome;
    heldWish = best && best.dataset.wish !== heldWish ? best.dataset.wish : '';
    el.querySelectorAll('.held').forEach((x) => x.classList.remove('held'));
    if (heldWish) best.classList.add('held');
    const it = list.find((x) => x.id === heldWish);
    $('.bq-tag', el).textContent = it ? it.t : `${list.length} ${list.length === 1 ? 'wish' : 'wishes'}, tied with love`;
  };

  ROUTES.leave = async () => {
    const B = await loadB();
    const y = ctx.S.year;
    const gone = B.leave.filter((x) => x.gone).length;
    return {
      html: `${pageHead('make room', 'Leave behind, let in')}
      <div class="spread leave-spread">
        <div class="page leave-page">
          <h3 class="section-h">Leaving behind in ${y - 1}</h3>
          <p class="hint">Write it down, then let it go. Watch it land in the bin.</p>
          <ul class="crumple-list">${B.leave.map((it) => `<li class="crumple ${it.gone ? 'gone' : ''}" data-id="${it.id}">
            <span>${esc(it.t)}</span>${it.gone ? '<em>let go</em>' : `<button class="btn ghost small" data-act="let-go" data-id="${it.id}">Let it go</button>`}
            <button class="x" data-act="leave-del" data-id="${it.id}" aria-label="Remove">×</button></li>`).join('') || '<li class="empty">Old habits, worries, people-pleasing…</li>'}</ul>
          <input class="add-line" id="addLeave" placeholder="+ something I'm done carrying" data-enter="leave-add" aria-label="Something to leave behind">
          <div class="bin" id="bin">${ic('trash')}<b>${gone}</b><small>let go</small></div>
        </div>
        <div class="page welcome-page">
          <h3 class="section-h">Welcoming into my life</h3>
          <p class="hint">Every wish you add slips a flower into your bouquet. Tap a flower to read its wish.</p>
          ${bouquet(B.welcome)}
          <input class="add-line" id="addWelcome" placeholder="+ something I want more of" data-enter="welcome-add" aria-label="Something to welcome">
          <ul class="welcome-list">${B.welcome.map((it) => {
    const f = FLOWERS[flowerOf(it)];
    return `<li style="--c:${f.c}"><img src="img/flowers/${f.file}.png" alt="${f.name}" title="${f.name}">${esc(it.t)}<button class="x" data-act="welcome-del" data-id="${it.id}" aria-label="Remove">×</button></li>`;
  }).join('')}</ul>
        </div>
      </div>`,
    };
  };
  ACT['leave-add'] = async (el) => { const t = el.value.trim(); if (!t) return; const B = await loadB(); B.leave.push({ id: newId(), t, gone: false }); save(key()); rerender('#addLeave'); };
  ACT['welcome-add'] = async (el) => { const t = el.value.trim(); if (!t) return; const B = await loadB(); fresh = newId(); heldWish = ''; B.welcome.push({ id: fresh, t, f: nextFlower(B.welcome) }); save(key()); rerender('#addWelcome'); };
  ACT['leave-del'] = async (el) => { const B = await loadB(); B.leave = B.leave.filter((x) => x.id !== el.dataset.id); save(key()); rerender(); };
  ACT['welcome-del'] = async (el) => { const B = await loadB(); B.welcome = B.welcome.filter((x) => x.id !== el.dataset.id); save(key()); rerender(); };
  ACT['let-go'] = async (el) => {
    const B = await loadB();
    const it = B.leave.find((x) => x.id === el.dataset.id);
    const li = el.closest('li');
    const bin = $('#bin');
    if (li && bin && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const a = li.getBoundingClientRect(), b = bin.getBoundingClientRect();
      const ghost = li.cloneNode(true);
      Object.assign(ghost.style, { position: 'fixed', left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, margin: 0, zIndex: 80, pointerEvents: 'none' });
      document.body.appendChild(ghost);
      li.style.visibility = 'hidden';
      await ghost.animate([
        { transform: 'none', borderRadius: '10px' },
        { transform: `translate(${(b.left - a.left) * 0.5}px, ${b.top - a.top - 120}px) scale(.55) rotate(-25deg)`, borderRadius: '40%', offset: 0.55 },
        { transform: `translate(${b.left - a.left + b.width / 2 - a.width / 2}px, ${b.top - a.top}px) scale(.08) rotate(220deg)`, borderRadius: '50%', opacity: 0.3 },
      ], { duration: 900, easing: 'cubic-bezier(.4,0,.6,1)' }).finished;
      ghost.remove();
      bin.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.25) rotate(-8deg)' }, { transform: 'scale(1)' }], 350);
    }
    it.gone = true;
    save(key());
    rerender();
  };

  // ---------- My life rules ----------
  ROUTES.rules = async () => {
    const k = key();
    const B = await loadB();
    const stampCols = ['#D6246E', '#2346A0', '#2E7D4F', '#E8891C', '#B3243B', '#8E5BB5'];
    return {
      html: `${pageHead('the things I will not trade', 'My life rules')}
      <div class="sheet rules-sheet pat-soft-gingham">
        <h3 class="section-h">My personal non-negotiables</h3>
        <div class="stamps">${B.rules.map((r, i) => `<span class="rule-stamp" style="--c:${stampCols[i % stampCols.length]};--r:${((i * 7) % 9) - 4}deg">${esc(r)}<button class="x" data-act="rule-del" data-i="${i}" aria-label="Remove">×</button></span>`).join('') || '<p class="empty">8 hours of sleep. Sunday mornings off. Calling Mum…</p>'}</div>
        <input class="add-line" id="addRule" placeholder="+ add a non-negotiable, press Enter to stamp it" data-enter="rule-add" aria-label="Add a non-negotiable">
      </div>
      <div class="spread">
        <div class="page"><h3 class="section-h">What does a beautiful life look like to me?</h3>
          ${lined(k, B, 'beautiful', 12, 'Slow mornings, a full fridge, people who make me laugh…')}</div>
        <div class="page"><h3 class="section-h">In pictures and words</h3>
          <p class="hint">Little things that make up that life. Tap one to remove it.</p>
          <div class="word-cloud">${B.beautyWords.map((w, i) => `<button class="cloud-word" data-act="beauty-del" data-i="${i}" style="--s:${1 + ((i * 13) % 5) / 10};--c:${stampCols[i % stampCols.length]}">${esc(w)}</button>`).join('')}</div>
          <input class="add-line" id="addBeauty" placeholder="+ fresh flowers, long walks, matcha…" data-enter="beauty-add" aria-label="Add a word"></div>
      </div>`,
    };
  };
  ACT['rule-add'] = async (el) => {
    const t = el.value.trim();
    if (!t) return;
    const B = await loadB();
    B.rules.push(t);
    save(key());
    await rerender('#addRule');
    const last = $$('.rule-stamp').at(-1);
    last?.animate([{ transform: 'scale(2.2) rotate(-12deg)', opacity: 0 }, { transform: 'scale(.92)', opacity: 1, offset: 0.7 }, { transform: 'scale(1)' }], { duration: 450, easing: 'cubic-bezier(.2,.8,.3,1)' });
  };
  ACT['rule-del'] = async (el) => { const B = await loadB(); B.rules.splice(el.dataset.i, 1); save(key()); rerender(); };
  ACT['beauty-add'] = async (el) => { const t = el.value.trim(); if (!t) return; const B = await loadB(); B.beautyWords.push(t); save(key()); rerender('#addBeauty'); };
  ACT['beauty-del'] = async (el) => { const B = await loadB(); B.beautyWords.splice(el.dataset.i, 1); save(key()); rerender(); };
}
