// Cafe hopping: the cafe journal, now living inside the planner.
// Can import the old Cafe Hopping app's "Export backup" file (cafes.json).
export default function cafes(ctx) {
  const { ROUTES, ACT, $, $$, esc, ic, newId, load, save, store, cache, toast, rerender, saveImage, fillImages, pageHead } = ctx;
  const KEY = 'cafes';
  const PRESET_TAGS = ['Work-friendly', 'Good WiFi', 'Pet-friendly', 'Date spot', 'Rooftop', 'Outdoor seating', 'Brunch', 'Desserts'];
  const BREAKDOWN = [['food', 'Food'], ['ambience', 'Ambience'], ['service', 'Service'], ['value', 'Value']];
  const PRICES = ['₹', '₹₹', '₹₹₹', '₹₹₹₹'];
  const loadC = () => load(KEY, { items: [] });
  const ui = { status: 'all', q: '', sort: 'recent', min: 0, price: '', tag: '' };
  const stars = (n) => `<span class="c-stars" aria-label="${n || 0} out of 5">${'★'.repeat(n || 0)}<span>${'★'.repeat(5 - (n || 0))}</span></span>`;
  const areaOf = (c) => (c.location || '').split(',')[0].trim();
  const mostCommon = (vals) => { const n = {}; vals.filter(Boolean).forEach((x) => { n[x] = (n[x] || 0) + 1; }); return Object.entries(n).sort((a, b) => b[1] - a[1])[0]?.[0] || ''; };
  const safeUrl = (u) => (/^https?:\/\//i.test(u || '') ? u : '');
  const fmtDate = (d) => (d ? new Date(`${d}T00:00:00`).toLocaleDateString('hi-IN-u-nu-latn', { day: 'numeric', month: 'short', year: 'numeric' }) : '');

  // ---------- banner art: the coffee machine drives in, grinds the beans, pours her a cup ----------
  // Drawn in the picture's own pixel coordinates (the machine image is the 620×780 crop at 60,270).
  const BREW_ART = `<button class="cb-brew" data-act="cafe-brew" aria-label="Brew another cup">
    <svg viewBox="40 250 660 820" aria-hidden="true">
      <defs>
        <clipPath id="brewBowl"><polygon points="184,305 377,305 373,340 359,395 204,395 189,340"/></clipPath>
        <linearGradient id="brewPour" x1="0" x2="1"><stop offset="0" stop-color="#4f2810"/><stop offset=".45" stop-color="#94592a"/><stop offset="1" stop-color="#4f2810"/></linearGradient>
        <radialGradient id="brewCrema"><stop offset=".55" stop-color="#5e3418"/><stop offset="1" stop-color="#b9824d"/></radialGradient>
      </defs>
      <ellipse class="brew-shadow" cx="370" cy="1036" rx="270" ry="16" fill="rgba(0,0,0,.28)"/>
      <g class="brew-car">
        <g class="brew-lines" stroke="#F7D3DB" stroke-width="7" stroke-linecap="round" opacity="0">
          <line x1="-60" y1="470" x2="30" y2="470"/><line x1="-110" y1="660" x2="40" y2="660"/><line x1="-50" y1="860" x2="50" y2="860"/>
        </g>
        <g class="brew-body">
          <image href="img/cafe-machine.webp" x="60" y="270" width="620" height="780"/>
          <g clip-path="url(#brewBowl)"><image class="brew-beans" href="img/cafe-beans.webp" x="180" y="300" width="202" height="100"/></g>
          <rect class="brew-stream" x="350.3" y="630" width="6" height="54" rx="3" fill="url(#brewPour)"/>
          <line class="brew-flow" x1="353.3" y1="632" x2="353.3" y2="682" stroke="rgba(255,226,190,.55)" stroke-width="1.4" stroke-dasharray="4 8"/>
          <ellipse class="brew-fill" cx="353" cy="685.5" rx="14" ry="3.2" fill="url(#brewCrema)"/>
          <circle class="brew-drip" cx="353.3" cy="636" r="2.6" fill="#5e3418" opacity="0"/>
          <g class="brew-steam" fill="none" stroke="rgba(255,250,240,.85)" stroke-width="2.4" stroke-linecap="round">
            <path d="M343 676 q-6 -9 0 -18 q6 -9 0 -18"/><path d="M362 674 q6 -9 0 -18 q-6 -9 0 -18"/>
          </g>
        </g>
      </g>
      <g class="brew-dust" fill="rgba(247,211,219,.5)"></g>
    </svg>
  </button>`;
  const rnd = (a, b) => a + Math.random() * (b - a);
  let brewRun = 0;
  function brew(drive) {
    const btn = $('.cb-brew');
    if (!btn) return;
    const run = ++brewRun;
    const q = (c) => btn.querySelector(c);
    const car = q('.brew-car'), body = q('.brew-body'), beans = q('.brew-beans'), stream = q('.brew-stream'), flow = q('.brew-flow');
    const fill = q('.brew-fill'), drip = q('.brew-drip'), steam = q('.brew-steam'), lines = q('.brew-lines'), dust = q('.brew-dust'), shadow = q('.brew-shadow');
    btn.getAnimations({ subtree: true }).forEach((a) => a.cancel());
    dust.innerHTML = '';
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still) { stream.style.opacity = 0; flow.style.opacity = 0; return; }
    const at = (el, frames, delay, duration, extra = {}) => el.animate(frames, { delay, duration, fill: 'both', ...extra });
    let t = 0;
    if (drive) {
      // drives in from the far left of the banner, bumping along, brakes with a lean and settles
      const banner = btn.closest('.cafe-banner');
      const box = btn.getBoundingClientRect(), bb = banner.getBoundingClientRect();
      const dist = (box.left - bb.left + box.width) / box.width * 660; // in picture units
      const D = 1700;
      at(car, [
        { transform: `translate(${-dist}px, 0)`, easing: 'cubic-bezier(.25,.6,.35,1)' },
        { offset: 0.72, transform: 'translate(26px, 0) rotate(2.5deg)', easing: 'ease-in-out' },
        { offset: 0.86, transform: 'translate(-8px, 0) rotate(-1deg)', easing: 'ease-in-out' },
        { transform: 'none' },
      ], 0, D);
      at(shadow, [{ transform: `translate(${-dist}px, 0)`, easing: 'cubic-bezier(.25,.6,.35,1)' }, { offset: 0.72, transform: 'translate(26px, 0)', easing: 'ease-in-out' }, { offset: 0.86, transform: 'translate(-8px, 0)' }, { transform: 'none' }], 0, D);
      // bumpy road: the body hops on its feet
      const hops = [];
      for (let i = 0; i <= 12; i++) hops.push({ offset: i / 12, transform: i % 2 ? `translate(0, ${-rnd(8, 16)}px) rotate(${rnd(-1.4, 1.4)}deg)` : 'none' });
      at(body, hops, 0, D * 0.72, { fill: 'none' });
      at(lines, [{ opacity: 0.9 }, { opacity: 0.9, offset: 0.7 }, { opacity: 0 }], 0, D * 0.72);
      // dust puffs kicked up behind the back foot
      for (let i = 0; i < 9; i++) {
        setTimeout(() => {
          if (run !== brewRun) return;
          const m = new DOMMatrix(getComputedStyle(car).transform);
          const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
          c.setAttribute('cx', 130 + m.e); c.setAttribute('cy', 1030); c.setAttribute('r', rnd(10, 18));
          dust.append(c);
          c.animate([{ transform: 'translate(0,0) scale(.4)', opacity: 0.9 }, { transform: `translate(${-rnd(40, 90)}px, ${-rnd(20, 50)}px) scale(1.4)`, opacity: 0 }], { duration: 700, easing: 'ease-out', fill: 'forwards' }).onfinish = () => c.remove();
        }, 80 + i * 120);
      }
      t = D + 150;
    } else {
      at(fill, [{ transform: 'scale(0)' }], 0, 1); // empty the cup for another brew
    }
    const fresh = [{ transform: 'none' }];
    // grind: the beans churn and sink into the grinder while the machine hums
    const G = 2000;
    const churn = [];
    for (let i = 0; i <= 24; i++) churn.push({ offset: i / 24, transform: `translate(${rnd(-3, 3)}px, ${(i / 24) * 30 + rnd(-2, 2)}px) rotate(${rnd(-4, 4)}deg)` });
    churn[0] = { offset: 0, transform: 'none' };
    at(beans, churn, t, G);
    const hum = [];
    for (let i = 0; i <= 30; i++) hum.push({ offset: i / 30, transform: i % 2 ? `translate(${rnd(-1.2, 1.2)}px, ${rnd(-0.8, 0.8)}px)` : 'none' });
    at(body, hum, t, G, { fill: 'none' });
    // pour: the stream runs down into her cup, the coffee rises, then it stops and drips twice
    const P = t + G + 300, POUR = 2600;
    at(stream, [{ transform: 'scaleY(0)', opacity: 1 }, { transform: 'scaleY(1)', opacity: 1 }], P, 320, { easing: 'ease-in' });
    at(flow, [{ strokeDashoffset: 0, opacity: 0 }, { strokeDashoffset: 0, opacity: 1, offset: 0.08 }, { strokeDashoffset: -96, opacity: 1, offset: 0.95 }, { strokeDashoffset: -100, opacity: 0 }], P, POUR);
    at(fill, [{ transform: 'scale(.2, .3)', opacity: 0 }, { transform: 'scale(.35, .5)', opacity: 1, offset: 0.1 }, { transform: 'none', opacity: 1 }], P + 200, POUR, { easing: 'ease-out' });
    stream.style.transformOrigin = 'center top';
    setTimeout(() => {
      if (run !== brewRun) return;
      stream.style.transformOrigin = 'center bottom';
      at(stream, [{ transform: 'scaleY(1)', opacity: 1 }, { transform: 'scaleY(0)', opacity: 1 }], 0, 300, { easing: 'ease-in' });
      at(drip, [{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(46px)', opacity: 1, offset: 0.9 }, { transform: 'translateY(48px)', opacity: 0 }], 380, 420, { easing: 'ease-in', iterations: 2, endDelay: 260 });
    }, P + POUR);
    // steam keeps curling up from the fresh cup
    at(steam, [{ opacity: 0 }, { opacity: 1 }], P + POUR - 400, 800);
    steam.querySelectorAll('path').forEach((el, i) => el.animate([
      { transform: 'translateY(0)', opacity: 0 }, { transform: 'translateY(-8px)', opacity: 1, offset: 0.4 }, { transform: 'translateY(-22px)', opacity: 0 },
    ], { duration: 2200, delay: i * 1100, iterations: Infinity, easing: 'ease-out' }));
  }
  ACT['cafe-brew'] = () => brew(false);

  ROUTES.cafes = async () => {
    const C = await loadC();
    const all = C.items;
    const visited = all.filter((c) => c.status === 'visited');
    const rated = visited.filter((c) => c.rating);
    const avg = rated.length ? (rated.reduce((s, c) => s + c.rating, 0) / rated.length).toFixed(1) : '–';
    const top = [...rated].sort((a, b) => b.rating - a.rating || (b.visited || '').localeCompare(a.visited || '')).slice(0, 5);
    const tags = [...new Set(all.flatMap((c) => c.tags || []))].sort();
    const q = ui.q.toLowerCase();
    const sorters = {
      recent: (a, b) => (b.visited || '').localeCompare(a.visited || '') || (b.created || 0) - (a.created || 0),
      rating: (a, b) => (b.rating || 0) - (a.rating || 0) || a.name.localeCompare(b.name),
      name: (a, b) => a.name.localeCompare(b.name),
    };
    const list = all
      .filter((c) => ui.status === 'all' || c.status === ui.status)
      .filter((c) => !ui.min || (c.rating || 0) >= ui.min)
      .filter((c) => !ui.price || c.price === ui.price)
      .filter((c) => !ui.tag || (c.tags || []).includes(ui.tag))
      .filter((c) => !q || [c.name, c.location, c.specialty, c.mustTry, c.favourite, c.notes, c.with, ...(c.tags || [])].some((f) => (f || '').toLowerCase().includes(q)))
      .sort(sorters[ui.sort]);
    const card = (c, i) => `<article class="cafe-card ${c.status}" style="--i:${i % 8}">
      <button class="cc-photo" data-act="cafe-view" data-id="${c.id}" aria-label="Open ${esc(c.name)}">
        ${c.photos?.length ? `<img data-img="${c.photos[0]}" alt="">` : `<span class="cc-noimg">${ic('cup')}</span>`}
        <span class="cc-status">${c.status === 'visited' ? 'Visited' : 'Wishlist'}</span>
        ${c.photos?.length > 1 ? `<span class="cc-count">${c.photos.length} photos</span>` : ''}
      </button>
      <div class="cc-body">
        <h3>${esc(c.name)}</h3>
        <p class="cc-loc">${ic('pin')}${esc(c.location || '')}${c.price ? ` · <b>${c.price}</b>` : ''}</p>
        ${c.status === 'visited' && c.rating ? stars(c.rating) : ''}
        ${c.mustTry ? `<p class="cc-try"><span>Must try</span>${esc(c.mustTry)}</p>` : ''}
        ${c.favourite ? `<p class="cc-try fav"><span>My favourite</span>${esc(c.favourite)}</p>` : ''}
        ${(c.tags || []).length ? `<p class="cc-tags">${c.tags.map((t) => `<i>${esc(t)}</i>`).join('')}</p>` : ''}
        <div class="cc-actions">
          ${safeUrl(c.mapUrl) ? `<a class="btn ghost small" href="${esc(safeUrl(c.mapUrl))}" target="_blank" rel="noopener">${ic('pin')}Map</a>` : ''}
          ${c.status === 'wishlist' ? `<button class="btn small primary" data-act="cafe-edit" data-id="${c.id}" data-visit="1">${ic('check')}I went!</button>` : ''}
          <button class="btn ghost small" data-act="cafe-edit" data-id="${c.id}">${ic('pen')}Edit</button>
        </div>
      </div>
    </article>`;
    return {
      html: `<section class="cafes">
        <div class="cafe-banner">
          <div><p class="eyebrow">every cup, every crumb, every corner table</p><h1 class="poster-title">Cafe<br>hopping</h1></div>
          <div class="cafe-stats">
            <div><b>${visited.length}</b><span>visited</span></div>
            <div><b>${all.length - visited.length}</b><span>on the wishlist</span></div>
            <div><b>${avg}</b><span>average rating</span></div>
            ${mostCommon(visited.map(areaOf)) ? `<div><b>${esc(mostCommon(visited.map(areaOf)))}</b><span>top area</span></div>` : ''}
          </div>
          ${BREW_ART}
        </div>
        ${top.length ? `<div class="sheet fame"><h3 class="section-h">${ic('trophy')}Hall of fame</h3><ol>${top.map((c) => `<li><button data-act="cafe-view" data-id="${c.id}">${esc(c.name)}</button><small>${c.rating}★ · ${esc(areaOf(c))}</small></li>`).join('')}</ol></div>` : ''}
        <div class="cafe-tools sheet">
          <div class="seg" role="tablist">${[['all', 'All'], ['visited', 'Visited'], ['wishlist', 'Wishlist']].map(([id, l]) => `<button class="${ui.status === id ? 'on' : ''}" data-act="cafe-filter" data-k="status" data-v="${id}">${l}</button>`).join('')}</div>
          <input type="search" id="cafeSearch" placeholder="Search name, area, dish…" value="${esc(ui.q)}" data-cafe-search aria-label="Search cafes">
          <select data-change="cafe-select" data-k="sort" aria-label="Sort"><option value="recent">Newest first</option><option value="rating" ${ui.sort === 'rating' ? 'selected' : ''}>Highest rated</option><option value="name" ${ui.sort === 'name' ? 'selected' : ''}>Name A–Z</option></select>
          <select data-change="cafe-select" data-k="min" aria-label="Minimum rating"><option value="0">Any rating</option><option value="4" ${ui.min == 4 ? 'selected' : ''}>4★ and up</option><option value="3" ${ui.min == 3 ? 'selected' : ''}>3★ and up</option></select>
          <select data-change="cafe-select" data-k="price" aria-label="Price"><option value="">Any price</option>${PRICES.map((p) => `<option ${ui.price === p ? 'selected' : ''}>${p}</option>`).join('')}</select>
          ${tags.length ? `<select data-change="cafe-select" data-k="tag" aria-label="Tag"><option value="">Any tag</option>${tags.map((t) => `<option ${ui.tag === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>` : ''}
          <span class="spacer"></span>
          <button class="btn" data-act="cafe-random">${ic('dice')}Pick for me</button>
          <button class="btn primary" data-act="cafe-edit">${ic('plus')}Add a cafe</button>
        </div>
        <div class="cafe-grid">${list.map(card).join('') || `<div class="sheet empty-cafes"><img src="img/stickers/cup.png" alt=""><p>${all.length ? 'No cafes match these filters.' : 'No cafes yet. Add the first one, or import your old Cafe Hopping backup.'}</p></div>`}</div>
        <div class="board-actions center">
          ${ctx.isAdmin && ctx.cafeProject ? `<button class="btn" data-act="cafe-sync">${ic('cup')}Bring in my Cafe Hopping journal</button>` : ''}
          <label class="btn ghost">${ic('download')}Import Cafe Hopping backup<input type="file" accept="application/json" hidden data-change="cafe-import"></label>
          <button class="btn ghost" data-act="cafe-export">${ic('download')}Export cafes</button>
        </div>
      </section>`,
      after() { fillImages($('#view')); brew(true); },
    };
  };

  // live search without losing focus
  let searchTimer;
  document.addEventListener('input', (e) => {
    if (!e.target.matches('[data-cafe-search]')) return;
    ui.q = e.target.value;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(async () => { const pos = e.target.selectionStart; await rerender('#cafeSearch'); const s = $('#cafeSearch'); s?.setSelectionRange(pos, pos); }, 220);
  });
  ACT['cafe-filter'] = (el) => { ui[el.dataset.k] = el.dataset.v; rerender(); };
  ACT['cafe-select'] = (el) => { ui[el.dataset.k] = el.dataset.k === 'min' ? Number(el.value) : el.value; rerender(); };

  // ---------- pick for me (a little slot machine) ----------
  ACT['cafe-random'] = async () => {
    const C = await loadC();
    const pool = C.items.filter((c) => c.status === 'wishlist').length ? C.items.filter((c) => c.status === 'wishlist') : C.items;
    if (!pool.length) { toast('Add a few cafes first.'); return; }
    const pick = pool[Math.floor(Math.random() * pool.length)];
    const dlg = $('#dlg');
    dlg.innerHTML = `<div class="dlg-body picker"><h2>${ic('dice')}Today, go to…</h2><div class="reel"><span id="reel">…</span></div><p id="reelInfo" class="hint"></p>
      <footer><button class="btn ghost" data-act="cafe-random">${ic('dice')}Spin again</button><button class="btn primary" data-act="dlg-close">Done</button></footer></div>`;
    if (!dlg.open) dlg.showModal();
    const reel = $('#reel');
    const names = pool.map((c) => c.name);
    for (let i = 0; i < 16; i++) { reel.textContent = names[i % names.length]; reel.animate([{ transform: 'translateY(-60%)', opacity: 0.3 }, { transform: 'none', opacity: 1 }], 60 + i * 12); await new Promise((r) => setTimeout(r, 60 + i * 12)); }
    reel.textContent = pick.name;
    reel.animate([{ transform: 'scale(1.3)' }, { transform: 'scale(1)' }], { duration: 400, easing: 'cubic-bezier(.2,.8,.3,1)' });
    $('#reelInfo').textContent = [pick.location, pick.mustTry && `Try: ${pick.mustTry}`].filter(Boolean).join(' · ');
  };

  // ---------- detail view ----------
  ACT['cafe-view'] = async (el) => {
    const C = await loadC();
    const c = C.items.find((x) => x.id === el.dataset.id);
    if (!c) return;
    const dlg = $('#dlg');
    dlg.innerHTML = `<div class="dlg-body cafe-view">
      <header><div><h2>${esc(c.name)}</h2><p class="cc-loc">${ic('pin')}${esc(c.location || '')}${c.price ? ` · ${c.price}` : ''}</p></div><button class="x big" data-act="dlg-close" aria-label="Close">${ic('x')}</button></header>
      ${c.photos?.length ? `<div class="cv-photos">${c.photos.map((p) => `<img data-img="${p}" alt="">`).join('')}</div>` : ''}
      ${c.status === 'visited' ? `<div class="cv-rating">${stars(c.rating)}${c.visited ? `<span>Visited ${fmtDate(c.visited)}${c.with ? ` with ${esc(c.with)}` : ''}</span>` : ''}</div>
        <div class="cv-break">${BREAKDOWN.map(([k, l]) => `<div><span>${l}</span><div class="bar"><i style="width:${((c.ratings?.[k] || 0) / 5) * 100}%"></i></div><b>${c.ratings?.[k] || '–'}</b></div>`).join('')}</div>` : ''}
      <dl class="cv-facts">
        ${[['Their speciality', c.specialty], ['Must try', c.mustTry], ['My favourite dish', c.favourite], ['Would I go again?', c.goAgain === 'yes' ? 'Yes!' : c.goAgain === 'no' ? 'Probably not' : ''], ['Notes', c.notes]].filter(([, x]) => x).map(([l, x]) => `<div><dt>${l}</dt><dd>${esc(x)}</dd></div>`).join('')}
      </dl>
      <footer>${safeUrl(c.mapUrl) ? `<a class="btn ghost" href="${esc(safeUrl(c.mapUrl))}" target="_blank" rel="noopener">${ic('pin')}Open in Maps</a>` : '<span></span>'}<button class="btn primary" data-act="cafe-edit" data-id="${c.id}">${ic('pen')}Edit</button></footer>
    </div>`;
    fillImages(dlg);
    if (!dlg.open) dlg.showModal();
  };

  // ---------- add / edit ----------
  let draftPhotos = [];
  ACT['cafe-edit'] = async (el) => {
    const C = await loadC();
    const c = el?.dataset?.id ? C.items.find((x) => x.id === el.dataset.id) : null;
    const x = c ? { ...c } : { status: 'visited', tags: [], ratings: {}, photos: [] };
    if (el?.dataset?.visit) { x.status = 'visited'; x.visited ||= new Date().toISOString().slice(0, 10); }
    draftPhotos = [...(x.photos || [])];
    const starPick = (name, val) => `<div class="star-pick" data-name="${name}">${[1, 2, 3, 4, 5].map((i) => `<button type="button" class="${i <= (val || 0) ? 'on' : ''}" data-act="star-set" data-v="${i}" aria-label="${i} stars">★</button>`).join('')}<input type="hidden" name="${name}" value="${val || 0}"></div>`;
    const dlg = $('#dlg');
    dlg.innerHTML = `<form class="dlg-body cafe-form" method="dialog" data-id="${c?.id || ''}">
      <header><h2>${c ? 'Edit cafe' : 'Add a cafe'}</h2><button class="x big" type="button" data-act="dlg-close" aria-label="Close">${ic('x')}</button></header>
      <div class="seg status-pick">${[['visited', 'Visited'], ['wishlist', 'Wishlist']].map(([v, l]) => `<label><input type="radio" name="status" value="${v}" ${x.status === v ? 'checked' : ''} data-change="cafe-status"><span>${l}</span></label>`).join('')}</div>
      <label class="mini-label">Cafe name</label><input name="name" value="${esc(x.name || '')}" required maxlength="80">
      <label class="mini-label">Location</label><input name="location" value="${esc(x.location || '')}" placeholder="Area, city (e.g. Bandra, Mumbai)" maxlength="120">
      <div class="two-col"><div><label class="mini-label">Price</label><select name="price"><option value="">–</option>${PRICES.map((p) => `<option ${x.price === p ? 'selected' : ''}>${p}</option>`).join('')}</select></div>
        <div><label class="mini-label">Google Maps link</label><input name="mapUrl" type="url" value="${esc(x.mapUrl || '')}" placeholder="https://maps.app.goo.gl/…"></div></div>
      <label class="mini-label">Their speciality</label><input name="specialty" value="${esc(x.specialty || '')}" placeholder="Pour-over coffee, sourdough">
      <label class="mini-label">Must try here</label><input name="mustTry" value="${esc(x.mustTry || '')}">
      <label class="mini-label">Tags</label>
      <div class="tag-pick">${[...new Set([...PRESET_TAGS, ...(x.tags || [])])].map((t) => `<label><input type="checkbox" name="tags" value="${esc(t)}" ${(x.tags || []).includes(t) ? 'checked' : ''}><span>${esc(t)}</span></label>`).join('')}</div>
      <input name="customTags" placeholder="Other tags, comma separated">
      <div class="visited-fields" ${x.status === 'visited' ? '' : 'hidden'}>
        <div class="two-col"><div><label class="mini-label">Visited on</label><input type="date" name="visited" value="${x.visited || ''}"></div>
          <div><label class="mini-label">Visited with</label><input name="with" value="${esc(x.with || '')}" placeholder="Friends, family, solo…"></div></div>
        <label class="mini-label">My favourite dish</label><input name="favourite" value="${esc(x.favourite || '')}">
        <label class="mini-label">Overall</label>${starPick('rating', x.rating)}
        <div class="break-pick">${BREAKDOWN.map(([k, l]) => `<div><span>${l}</span>${starPick(`r_${k}`, x.ratings?.[k])}</div>`).join('')}</div>
        <label class="mini-label">Would I go again?</label>
        <div class="seg">${[['yes', 'Yes'], ['no', 'No']].map(([v, l]) => `<label><input type="radio" name="goAgain" value="${v}" ${x.goAgain === v ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>
      </div>
      <label class="mini-label">Photos <small>(up to 6)</small></label>
      <div class="photo-row" id="cafePhotos"></div>
      <label class="mini-label">Notes</label><textarea name="notes" rows="3" placeholder="Vibe, seating, wifi…">${esc(x.notes || '')}</textarea>
      <footer>${c ? `<button class="btn ghost danger" type="button" data-act="cafe-del" data-id="${c.id}">${ic('trash')}Delete</button>` : '<span></span>'}<button class="btn primary" type="button" data-act="cafe-save">Save</button></footer>
    </form>`;
    drawPhotos();
    if (!dlg.open) dlg.showModal();
  };
  function drawPhotos() {
    const box = $('#cafePhotos');
    if (!box) return;
    box.innerHTML = `${draftPhotos.map((p, i) => `<div class="ph"><img data-img="${p}" alt=""><button type="button" class="x" data-act="cafe-photo-del" data-i="${i}" aria-label="Remove photo">×</button></div>`).join('')}
      ${draftPhotos.length < 6 ? `<label class="ph add">${ic('camera')}<input type="file" accept="image/*" multiple hidden data-change="cafe-photos"></label>` : ''}`;
    fillImages(box);
  }
  ACT['cafe-status'] = (el) => { $('.visited-fields').hidden = el.value !== 'visited'; };
  ACT['star-set'] = (el) => {
    const wrap = el.closest('.star-pick');
    const inpEl = $('input', wrap);
    const val = Number(el.dataset.v) === Number(inpEl.value) ? 0 : Number(el.dataset.v);
    inpEl.value = val;
    $$('button', wrap).forEach((b, i) => b.classList.toggle('on', i < val));
    el.animate([{ transform: 'scale(1.5) rotate(15deg)' }, { transform: 'none' }], 250);
  };
  ACT['cafe-photos'] = async (el) => {
    for (const f of [...el.files].slice(0, 6 - draftPhotos.length)) {
      try { const { id } = await saveImage(f, 900); draftPhotos.push(id); } catch (err) { console.error(err); toast(`Couldn't add ${f.name}.`); }
    }
    drawPhotos();
  };
  ACT['cafe-photo-del'] = (el) => { draftPhotos.splice(el.dataset.i, 1); drawPhotos(); };
  ACT['cafe-save'] = async () => {
    const form = $('.cafe-form');
    const fd = new FormData(form);
    const name = String(fd.get('name') || '').trim();
    if (!name) { toast('Give the cafe a name.'); form.name.focus(); return; }
    const C = await loadC();
    const id = form.dataset.id;
    const custom = String(fd.get('customTags') || '').split(',').map((t) => t.trim()).filter(Boolean);
    const status = fd.get('status') || 'visited';
    const data = {
      name, status, location: String(fd.get('location') || '').trim(), price: fd.get('price') || '', mapUrl: String(fd.get('mapUrl') || '').trim(),
      specialty: String(fd.get('specialty') || '').trim(), mustTry: String(fd.get('mustTry') || '').trim(),
      tags: [...new Set([...fd.getAll('tags'), ...custom])], photos: draftPhotos, notes: String(fd.get('notes') || '').trim(),
      ...(status === 'visited' ? {
        visited: fd.get('visited') || '', with: String(fd.get('with') || '').trim(), favourite: String(fd.get('favourite') || '').trim(),
        rating: Number(fd.get('rating')) || 0, ratings: Object.fromEntries(BREAKDOWN.map(([k]) => [k, Number(fd.get(`r_${k}`)) || 0])), goAgain: fd.get('goAgain') || '',
      } : {}),
    };
    if (id) Object.assign(C.items.find((x) => x.id === id), data);
    else C.items.unshift({ id: newId(), created: Date.now(), ...data });
    save(KEY);
    $('#dlg').close();
    toast(id ? 'Cafe updated.' : 'Cafe added.');
    rerender();
  };
  ACT['cafe-del'] = async (el) => {
    if (!confirm('Delete this cafe and its photos?')) return;
    const C = await loadC();
    const c = C.items.find((x) => x.id === el.dataset.id);
    (c.photos || []).forEach((p) => { cache.delete(`img-${p}`); store.remove(`img-${p}`).catch(console.error); });
    C.items = C.items.filter((x) => x.id !== c.id);
    save(KEY);
    $('#dlg').close();
    rerender();
  };

  // ---------- import / export ----------
  ACT['cafe-import'] = async (el) => {
    const f = el.files[0];
    if (!f) return;
    let list;
    try { list = JSON.parse(await f.text()); } catch { toast("That file doesn't look like a cafe backup."); return; }
    if (!Array.isArray(list)) list = list.items || list.cafes || [];
    if (!list.length) { toast('No cafes found in that file.'); return; }
    if (!confirm(`Import ${list.length} cafes? They'll be added to the ones already here.`)) return;
    toast('Importing… photos can take a moment.');
    const n = await importList(list);
    toast(`Imported ${n} cafes.`);
    rerender();
  };
  // Copy the cafes from the Cafe Hopping app (its Firestore can be read without signing in).
  // Cafes brought in before are skipped, so this is safe to press again after adding new ones there.
  const fromFs = (x) => {
    if (!x) return null;
    if ('stringValue' in x) return x.stringValue;
    if ('integerValue' in x) return Number(x.integerValue);
    if ('doubleValue' in x) return x.doubleValue;
    if ('booleanValue' in x) return x.booleanValue;
    if ('timestampValue' in x) return x.timestampValue;
    if ('arrayValue' in x) return (x.arrayValue.values || []).map(fromFs);
    if ('mapValue' in x) return Object.fromEntries(Object.entries(x.mapValue.fields || {}).map(([k, y]) => [k, fromFs(y)]));
    return null;
  };
  ACT['cafe-sync'] = async (el) => {
    el.disabled = true;
    try {
      const list = [];
      let page = '';
      do {
        const r = await fetch(`https://firestore.googleapis.com/v1/projects/${ctx.cafeProject}/databases/(default)/documents/cafes?pageSize=100${page ? `&pageToken=${page}` : ''}`);
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const j = await r.json();
        (j.documents || []).forEach((d) => list.push({ ...fromFs({ mapValue: { fields: d.fields } }), id: d.name.split('/').pop() }));
        page = j.nextPageToken || '';
      } while (page);
      const C = await loadC();
      const have = new Set(C.items.map((c) => c.src).filter(Boolean));
      const fresh = list.filter((c) => !have.has(c.id));
      if (!fresh.length) { toast(list.length ? `All ${list.length} cafes are already here.` : 'No cafes found in the Cafe Hopping journal.'); return; }
      toast(`Bringing in ${fresh.length} cafes…`);
      const n = await importList(fresh);
      toast(`Added ${n} cafes from Cafe Hopping.`);
      rerender();
    } catch (err) {
      console.error(err);
      toast('Could not reach the Cafe Hopping journal. Check your connection.');
    } finally { el.disabled = false; }
  };
  async function importList(list) {
    const C = await loadC();
    for (const raw of list) {
      const photos = [];
      for (const ph of [raw.photo, ...(raw.photos || [])].filter(Boolean)) {
        const src = typeof ph === 'string' ? ph : ph.src;
        if (!src?.startsWith('data:image')) continue;
        const pid = newId();
        cache.set(`img-${pid}`, { data: src });
        await store.set(`img-${pid}`, { data: src });
        photos.push(pid);
      }
      C.items.push({
        id: newId(), created: raw.created || Date.now(), status: raw.status || 'visited', name: raw.name || 'Untitled cafe', location: raw.location || '',
        price: raw.price || '', mapUrl: raw.mapUrl || '', specialty: raw.specialty || '', mustTry: raw.mustTry || '', tags: raw.tags || [],
        visited: raw.visited || '', with: raw.with || '', favourite: raw.favourite || '', rating: Number(raw.rating) || 0, ratings: raw.ratings || {},
        goAgain: raw.goAgain || '', notes: raw.notes || '', photos, ...(raw.id ? { src: raw.id } : {}),
      });
    }
    save(KEY);
    return list.length;
  }
  ACT['cafe-export'] = async () => {
    const C = await loadC();
    const out = [];
    for (const c of C.items) {
      const photos = [];
      for (const p of c.photos || []) { const d = await load(`img-${p}`, {}); if (d.data) photos.push({ src: d.data, x: 50, y: 50, zoom: 1 }); }
      out.push({ ...c, photos });
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(out, null, 1)], { type: 'application/json' }));
    a.download = 'cafes.json';
    a.click();
    URL.revokeObjectURL(a.href);
  };
}
