// Wishlist: things you want to buy. Tap "I bought it" and the purchase is added to that
// month's spending (Money / Finances), so you never log it twice.
export default function wishlist(ctx) {
  const { ROUTES, ACT, CATS, MONTHS, $, esc, ic, newId, load, save, toast, rerender, pageHead, loadMonth, mKey, iso, fromIso } = ctx;
  const KEY = 'wishlist';
  const loadW = () => load(KEY, { items: [] });
  const money = (n) => `${ctx.S.currency || '₹'}${Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
  const safeUrl = (u) => (/^https?:\/\//i.test(u || '') ? u : '');
  const catOf = (id) => CATS.find((c) => c.id === id) || CATS.at(-1);
  const fmt = (d) => (d ? fromIso(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '');
  const ui = { buying: '', want: 'want' };
  const WANTS = [['need', 'Need it'], ['want', 'Want it'], ['someday', 'Someday']];

  ROUTES.wishlist = async () => {
    const W = await loadW();
    const open = W.items.filter((x) => !x.bought);
    const bought = W.items.filter((x) => x.bought).sort((a, b) => (b.bought.date || '').localeCompare(a.bought.date || ''));
    const yr = String(ctx.S.year);
    const spentYear = bought.filter((x) => (x.bought.date || '').startsWith(yr)).reduce((s, x) => s + Number(x.bought.amt || 0), 0);
    const total = open.reduce((s, x) => s + Number(x.price || 0), 0);
    const today = iso(new Date());
    const card = (x) => {
      const c = catOf(x.cat);
      const i = W.items.indexOf(x);
      return `<li class="wish ${x.want || 'want'}" style="--c:${c.c}">
        <div class="wish-main">
          <span class="wish-tag">${esc(WANTS.find((w) => w[0] === (x.want || 'want'))[1])}</span>
          ${ctx.inp(KEY, W, `items.${i}.name`, 'class="wish-name" aria-label="Item"')}
          <p class="wish-meta"><i class="cat-dot" style="background:${c.c}"></i>${esc(c.label)}${safeUrl(x.link) ? ` · <a href="${esc(safeUrl(x.link))}" target="_blank" rel="noopener">${ic('arrow')}see it</a>` : ''}</p>
        </div>
        <b class="wish-price">${x.price ? money(x.price) : '<span class="muted">no price</span>'}</b>
        <div class="wish-act">
          ${ui.buying === x.id ? `<div class="wish-buy">
              <label>Bought on <input type="date" id="wbDate" value="${today}" min="${yr}-01-01" max="${yr}-12-31"></label>
              <label>Paid <input type="number" id="wbAmt" min="0" step="0.01" inputmode="decimal" value="${esc(x.price || '')}"></label>
              <button class="btn primary small" data-act="wish-confirm" data-id="${x.id}">${ic('check')}Add to spending</button>
              <button class="btn ghost small" data-act="wish-buy" data-id="">Cancel</button>
            </div>`
            : `<button class="btn primary small" data-act="wish-buy" data-id="${x.id}">${ic('check')}I bought it</button>
               <button class="x" data-act="wish-del" data-id="${x.id}" aria-label="Remove">×</button>`}
        </div>
      </li>`;
    };
    return {
      title: 'Wishlist',
      html: `${pageHead('things I want to buy', 'Wishlist')}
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
        <button class="btn primary" data-act="wish-add">${ic('plus')}Add</button>
      </div>
      <ul class="wish-list">${['need', 'want', 'someday'].flatMap((w) => open.filter((x) => (x.want || 'want') === w)).map(card).join('') || '<li class="empty">Nothing on the list yet. Add the next thing you have your eye on.</li>'}</ul>
      ${bought.length ? `<h3 class="m-sec-h">${ic('check')}Bought</h3>
      <ul class="wish-list bought">${bought.map((x) => `<li class="wish done" style="--c:${catOf(x.cat).c}">
        <div class="wish-main"><b class="wish-name">${esc(x.name)}</b><p class="wish-meta">${fmt(x.bought.date)} · added to ${MONTHS[fromIso(x.bought.date).getMonth()]}'s spending</p></div>
        <b class="wish-price">${money(x.bought.amt)}</b>
        <div class="wish-act"><button class="btn ghost small" data-act="wish-undo" data-id="${x.id}" title="Put it back on the list and remove the spending">Undo</button></div>
      </li>`).join('')}</ul>` : ''}`,
    };
  };

  ACT['wish-add'] = async () => {
    const name = $('#wName').value.trim();
    if (!name) { toast('What do you want to buy?'); $('#wName').focus(); return; }
    const W = await loadW();
    ui.want = $('#wWant').value;
    W.items.unshift({ id: newId(), name, price: Number($('#wPrice').value) || '', cat: $('#wCat').value, want: ui.want, link: $('#wLink').value.trim(), added: Date.now() });
    save(KEY);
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
