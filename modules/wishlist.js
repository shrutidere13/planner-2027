// Wishlist: things you want to buy, each one printed as a receipt (with its photo) that feeds
// out of a slot. Tap "I bought it" and the purchase is added to that month's spending
// (Money / Finances), so you never log it twice; its receipt then gets a PAID stamp.
export default function wishlist(ctx) {
  const { ROUTES, ACT, CATS, MONTHS, $, $$, esc, ic, newId, load, save, toast, rerender, pageHead, loadMonth, mKey, iso, fromIso, saveImage, fillImages } = ctx;
  const KEY = 'wishlist';
  const loadW = () => load(KEY, { items: [] });
  const money = (n) => `${ctx.S.currency || '₹'}${Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
  const safeUrl = (u) => (/^https?:\/\//i.test(u || '') ? u : '');
  const catOf = (id) => CATS.find((c) => c.id === id) || CATS.at(-1);
  const fmt = (d) => (d ? fromIso(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '');
  const ui = { buying: '', want: 'want', printed: false, fresh: '' };
  // a barcode that is always the same for the same item
  const barcode = (seed) => {
    let h = 0;
    for (const ch of String(seed)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    let x = 0, bars = '';
    while (x < 196) {
      h = (h * 1103515245 + 12345) >>> 0;
      const w = 1 + (h % 3), gap = 1 + ((h >> 8) % 3);
      bars += `<rect x="${x}" width="${w}" height="40"/>`;
      x += w + gap;
    }
    return `<svg class="rc-bar" viewBox="0 0 200 40" preserveAspectRatio="none" aria-hidden="true">${bars}</svg>`;
  };
  const dateShort = (ms) => (ms ? new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) : '');
  const WANTS = [['need', 'Need it'], ['want', 'Want it'], ['someday', 'Someday']];

  ROUTES.wishlist = async () => {
    const W = await loadW();
    const open = W.items.filter((x) => !x.bought);
    const bought = W.items.filter((x) => x.bought).sort((a, b) => (b.bought.date || '').localeCompare(a.bought.date || ''));
    const yr = String(ctx.S.year);
    const spentYear = bought.filter((x) => (x.bought.date || '').startsWith(yr)).reduce((s, x) => s + Number(x.bought.amt || 0), 0);
    const total = open.reduce((s, x) => s + Number(x.price || 0), 0);
    const today = iso(new Date());
    // one receipt: slot it prints from, then the paper (photo, lines, total, barcode, torn edge)
    const receipt = (x, i, done) => {
      const c = catOf(x.cat);
      const idx = W.items.indexOf(x);
      const want = WANTS.find((w) => w[0] === (x.want || 'want'))[1];
      const photo = x.photo
        ? `<img data-img="${x.photo}" alt="">`
        : `<span class="rc-nophoto" style="--c:${c.c}">${ic('camera')}<small>add a photo</small></span>`;
      return `<li class="rc ${done ? 'done' : ''} ${x.id === ui.fresh ? 'fresh' : ''}" style="--i:${i};--c:${c.c}">
        <div class="rc-slot" aria-hidden="true"></div>
        <div class="rc-feed"><article class="rc-paper">
          ${done ? `<b class="rc-title">${esc(x.name)}</b>` : ctx.inp(KEY, W, `items.${idx}.name`, 'class="rc-title" aria-label="Item"')}
          <label class="rc-photo" title="${x.photo ? 'Change photo' : 'Add a photo'}">${photo}${done ? '' : `<input type="file" accept="image/*" hidden data-change="wish-photo" data-id="${x.id}">`}</label>
          <dl class="rc-lines">
            <div><dt>item</dt><dd>${esc(c.label)}</dd></div>
            <div><dt>${done ? 'bought' : 'how much'}</dt><dd>${done ? esc(fmt(x.bought.date)) : esc(want)}</dd></div>
            ${!done && x.added ? `<div class="since"><dt>on the list since</dt><dd>${dateShort(x.added)}</dd></div>` : ''}
            ${safeUrl(x.link) ? `<div><dt>shop</dt><dd><a href="${esc(safeUrl(x.link))}" target="_blank" rel="noopener">see it ${ic('arrow')}</a></dd></div>` : ''}
          </dl>
          <p class="rc-total"><span>total</span><b>${done ? money(x.bought.amt) : (x.price ? money(x.price) : 'PRICELESS')}</b></p>
          ${barcode(x.id)}
          <p class="rc-foot">${done ? 'keep this copy as remembrance' : 'saving up for this one'}</p>
          ${done ? `<span class="rc-stamp">bagged it</span>` : ''}
        </article></div>
        <div class="rc-act">${done
    ? `<button class="btn ghost small" data-act="wish-undo" data-id="${x.id}" title="Put it back on the list and remove the spending">Undo</button>`
    : ui.buying === x.id ? `<div class="wish-buy">
              <label>Bought on <input type="date" id="wbDate" value="${today}" min="${yr}-01-01" max="${yr}-12-31"></label>
              <label>Paid <input type="number" id="wbAmt" min="0" step="0.01" inputmode="decimal" value="${esc(x.price || '')}"></label>
              <button class="btn primary small" data-act="wish-confirm" data-id="${x.id}">${ic('check')}Add to spending</button>
              <button class="btn ghost small" data-act="wish-buy" data-id="">Cancel</button>
            </div>`
      : `<button class="btn primary small" data-act="wish-buy" data-id="${x.id}">${ic('check')}I bought it</button>
               <button class="x" data-act="wish-del" data-id="${x.id}" aria-label="Remove">×</button>`}</div>
      </li>`;
    };
    const ordered = ['need', 'want', 'someday'].flatMap((w) => open.filter((x) => (x.want || 'want') === w));
    const play = !ui.printed;
    ui.printed = true;
    return {
      title: 'Wishlist',
      html: `${pageHead('things I want to buy', 'Wishlist')}
      <section class="wish-hero">
        <div class="wh-text">
          <p class="wh-kick">treat yourself, ${yr}</p>
          <h2><span>spotted it.</span> <span>loved it.</span> <span>saving for it.</span> <em>bagged it.</em></h2>
          <p class="wh-sub">Every wish prints its own receipt. The day it's yours, it gets stamped.</p>
        </div>
        <img class="wish-girl" src="img/wish-girl.webp" alt="" width="592" height="772">
      </section>
      <div class="wish-stats">
        <div><b>${open.length}</b><span>on the list</span></div>
        <div><b>${money(total)}</b><span>if I bought it all</span></div>
        <div><b>${money(spentYear)}</b><span>bought in ${yr}</span></div>
      </div>
      <div class="sheet wish-add">
        <input id="wName" placeholder="What do you want? e.g. White sneakers" data-enter="wish-add" aria-label="Item">
        <input id="wPrice" type="number" min="0" step="0.01" inputmode="decimal" placeholder="Price" data-enter="wish-add" aria-label="Price">
        <select id="wCat" aria-label="Category">${CATS.map((c) => `<option value="${c.id}" ${c.id === 'shop' ? 'selected' : ''}>${c.label}</option>`).join('')}</select>
        <select id="wWant" aria-label="How much">${WANTS.map(([id, l]) => `<option value="${id}" ${id === ui.want ? 'selected' : ''}>${l}</option>`).join('')}</select>
        <input id="wLink" type="url" placeholder="Link (optional)" data-enter="wish-add" aria-label="Link">
        <label class="btn ghost wish-photo-pick" title="Add a photo">${ic('camera')}<span id="wPhotoName">Photo</span><input id="wPhoto" type="file" accept="image/*" hidden data-change="wish-photo-pick"></label>
        <button class="btn primary" data-act="wish-add">${ic('plus')}Add</button>
      </div>
      <section class="rc-counter ${play ? 'play' : ''}">
        <ul class="rc-grid">${ordered.map((x, i) => receipt(x, i, false)).join('') || '<li class="empty">Nothing on the list yet. Add the next thing you have your eye on, and it prints here.</li>'}</ul>
      </section>
      ${bought.length ? `<h3 class="m-sec-h">${ic('check')}Bought</h3>
      <section class="rc-counter bought"><ul class="rc-grid">${bought.map((x, i) => receipt(x, i, true)).join('')}</ul></section>` : ''}`,
      after() { fillImages($('#view')); ui.fresh = ''; if (!ui.intro) { ui.intro = true; printIntro(ordered); } },
    };
  };
  addEventListener('hashchange', () => { if (!location.hash.startsWith('#/wishlist')) { ui.printed = false; ui.intro = false; } });

  // Opening: a receipt printer at the top of the screen prints the whole wishlist on one long
  // receipt (items, total, barcode), it gets torn off and drops away, and the page appears.
  // Then the little receipts on the page print out of their own slots.
  function printIntro(items) {
    const page = $('#view');
    if (!page || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const counter = $('.rc-counter');
    counter?.classList.remove('play');
    const list = items.slice(0, 5);
    const more = items.length - list.length;
    const total = items.reduce((t, x) => t + Number(x.price || 0), 0);
    const W = Math.round(Math.min(innerWidth * 0.84, 430));
    const now = new Date();
    const stage = document.createElement('div');
    stage.className = 'wish-open';
    stage.innerHTML = `<div class="wo-printer" style="width:${W + 44}px"><i></i></div>
      <div class="wo-feed" style="width:${W}px"><article class="wo-paper">
        <p class="wo-shop">WISHLIST</p>
        <p class="wo-sub">things I want to buy · ${ctx.S.year}</p>
        <p class="wo-row"><span>${now.toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' })}</span><span>${now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}</span></p>
        <ul class="wo-items">${list.map((x) => `<li><span>${esc(x.name)}</span><b>${x.price ? money(x.price) : '—'}</b></li>`).join('') || '<li><span>a little something</span><b>—</b></li>'}
        ${more > 0 ? `<li class="muted"><span>+ ${more} more</span><b></b></li>` : ''}</ul>
        <p class="wo-total"><span>TOTAL</span><b>${total ? money(total) : 'PRICELESS'}</b></p>
        ${barcode('wishlist' + ctx.S.year)}
        <p class="wo-foot">keep this copy as remembrance</p>
      </article></div>`;
    const girl = new Image();
    girl.src = 'img/wish-girl.webp';
    girl.className = 'wo-girl';
    girl.alt = '';
    stage.append(girl);
    document.body.append(stage);
    page.style.opacity = '0';
    const printer = stage.firstElementChild, feed = stage.children[1], paper = feed.firstElementChild;
    girl.animate([
      { transform: 'translateY(105%) rotate(8deg)' },
      { transform: 'translateY(-4%) rotate(-3deg)', offset: 0.7 },
      { transform: 'translateY(0) rotate(-1deg)' },
    ], { delay: 700, duration: 700, easing: 'cubic-bezier(.2,.8,.3,1.1)', fill: 'both' });
    // a little cheers
    girl.animate([{ rotate: '0deg' }, { rotate: '-4deg' }, { rotate: '1deg' }, { rotate: '0deg' }], { delay: 1600, duration: 700, easing: 'ease-in-out' });
    const top = Math.max(18, innerHeight * 0.08);
    printer.style.top = `${top}px`;
    feed.style.top = `${top + 22}px`;
    // printer slides down
    printer.animate([{ transform: 'translate(-50%, -140%)' }, { transform: 'translate(-50%, 0)' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.3,1.2)', fill: 'both' });
    // the paper feeds out in jolts, with the printer humming
    const P = 1900;
    paper.animate([{ transform: 'translateY(-100%)' }, { transform: 'none' }], { delay: 450, duration: P, easing: 'steps(22, end)', fill: 'both' });
    printer.animate([{ transform: 'translate(-50%, 0)' }, { transform: 'translate(calc(-50% + 1.5px), 1px)' }, { transform: 'translate(calc(-50% - 1.5px), 0)' }], { delay: 450, duration: 90, iterations: Math.round(P / 90), direction: 'alternate' });
    // a tug, a tear, and it drops away; the printer leaves
    const T = 450 + P + 250;
    feed.animate([{ transform: 'none' }, { transform: 'translateY(10px) rotate(-1.5deg)' }, { transform: 'translateY(4px) rotate(1deg)' }], { delay: T, duration: 260, easing: 'ease-in-out', fill: 'forwards' });
    setTimeout(() => {
      if (!stage.isConnected) return;
      stage.classList.add('torn');
      feed.animate([{ transform: 'translateY(4px) rotate(1deg)' }, { transform: `translateY(${innerHeight}px) rotate(9deg)` }], { duration: 650, easing: 'cubic-bezier(.5,0,.8,.2)', fill: 'forwards' });
      printer.animate([{ transform: 'translate(-50%, 0)' }, { transform: 'translate(-50%, -160%)' }], { delay: 200, duration: 380, easing: 'ease-in', fill: 'forwards' });
      girl.animate([{ transform: 'translateY(0) rotate(-1deg)' }, { transform: 'translateY(110%) rotate(6deg)' }], { delay: 120, duration: 450, easing: 'cubic-bezier(.5,0,.8,.3)', fill: 'forwards' });
      stage.animate([{ backgroundColor: 'rgba(0,0,0,0)' }], { delay: 350, duration: 1, fill: 'forwards' });
      setTimeout(() => {
        page.style.opacity = '';
        page.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'ease-out' });
        if (counter) { void counter.offsetWidth; counter.classList.add('play'); }
        stage.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' }).onfinish = () => stage.remove();
      }, 420);
    }, T + 300);
  }

  ACT['wish-add'] = async () => {
    const name = $('#wName').value.trim();
    if (!name) { toast('What do you want to buy?'); $('#wName').focus(); return; }
    const W = await loadW();
    ui.want = $('#wWant').value;
    const file = $('#wPhoto').files[0];
    const photo = file ? (await saveImage(file, 700)).id : '';
    const id = newId();
    W.items.unshift({ id, name, price: Number($('#wPrice').value) || '', cat: $('#wCat').value, want: ui.want, link: $('#wLink').value.trim(), photo, added: Date.now() });
    save(KEY);
    ui.fresh = id; // only the new receipt prints
    rerender('#wName');
  };
  ACT['wish-del'] = async (el) => {
    const W = await loadW();
    const x = W.items.find((it) => it.id === el.dataset.id);
    if (!x || !confirm(`Remove "${x.name}" from your wishlist?`)) return;
    W.items = W.items.filter((it) => it !== x);
    save(KEY);
    rerender();
  };
  ACT['wish-photo-pick'] = (el) => { $('#wPhotoName').textContent = el.files[0] ? 'Photo added' : 'Photo'; };
  ACT['wish-photo'] = async (el) => {
    const file = el.files[0];
    if (!file) return;
    const W = await loadW();
    const x = W.items.find((it) => it.id === el.dataset.id);
    if (!x) return;
    x.photo = (await saveImage(file, 700)).id;
    save(KEY);
    rerender();
  };
  ACT['wish-buy'] = (el) => { ui.buying = el.dataset.id; rerender(ui.buying ? '#wbAmt' : undefined); };
  // Bought: log it as spending on that date, in its category, then move it to "Bought".
  ACT['wish-confirm'] = async (el) => {
    const W = await loadW();
    const x = W.items.find((it) => it.id === el.dataset.id);
    const date = $('#wbDate').value;
    const amt = Number($('#wbAmt').value);
    if (!date) { toast('Pick the day you bought it.'); return; }
    if (!(amt > 0)) { toast('How much did you pay?'); $('#wbAmt').focus(); return; }
    const d = fromIso(date);
    const M = await loadMonth(d.getFullYear(), d.getMonth());
    const exId = newId();
    M.budget.items.push({ id: exId, d: d.getDate(), item: x.name, cat: x.cat || 'other', amt, wish: x.id });
    save(mKey(d.getFullYear(), d.getMonth()));
    x.bought = { date, amt, exId };
    save(KEY);
    ui.buying = '';
    toast(`Added ${money(amt)} to ${MONTHS[d.getMonth()]}'s spending.`);
    ctx.confetti?.(40);
    rerender();
  };
  ACT['wish-undo'] = async (el) => {
    const W = await loadW();
    const x = W.items.find((it) => it.id === el.dataset.id);
    if (!x?.bought) return;
    if (!confirm(`Put "${x.name}" back on the list? Its ${money(x.bought.amt)} will be taken out of your spending.`)) return;
    const d = fromIso(x.bought.date);
    const M = await loadMonth(d.getFullYear(), d.getMonth());
    M.budget.items = M.budget.items.filter((it) => it.id !== x.bought.exId);
    save(mKey(d.getFullYear(), d.getMonth()));
    delete x.bought;
    save(KEY);
    rerender();
  };
}
