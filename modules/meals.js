// Meal planner: a recipe box (with nutrition) and a week board you drag recipes onto.
// Mouse: drag a recipe card onto a slot. Touch: drag by the grip, or tap a recipe then tap a slot.
export default function meals(ctx) {
  const { ROUTES, ACT, HOOKS, MONTHS, DAY_NAMES, $, $$, esc, ic, newId, load, save, store, cache, iso, fromIso, addDays, sameDay, short, weekStartOf, plannerToday, toast, rerender, saveImage, fillImages, loadMonth, mKey } = ctx;
  const KEY = 'meals';
  const SLOTS = [['breakfast', 'Breakfast'], ['lunch', 'Lunch'], ['snack', 'Snack'], ['dinner', 'Dinner']];
  const NUTR = [['cal', 'Calories', 'kcal'], ['protein', 'Protein', 'g'], ['carbs', 'Carbs', 'g'], ['fat', 'Fat', 'g'], ['fibre', 'Fibre', 'g'], ['sugar', 'Sugar', 'g']];
  const PRODUCE = ['avocado', 'lettuce', 'cucumber', 'broccoli', 'strawberries', 'cherries'];
  const SAMPLE = [
    { name: 'Avocado toast with a jammy egg', slots: ['breakfast'], theme: 'avocado', time: 10, cal: 390, protein: 16, carbs: 32, fat: 22, fibre: 9, sugar: 3,
      ingredients: '1 slice sourdough\n1/2 avocado\n1 egg\nChilli flakes, lemon, salt', steps: 'Boil the egg for 6.5 minutes.\nToast the bread and mash the avocado on top with lemon and salt.\nHalve the egg on top, finish with chilli flakes.' },
    { name: 'Crunchy lettuce & cucumber bowl', slots: ['lunch', 'dinner'], theme: 'lettuce', time: 15, cal: 420, protein: 24, carbs: 30, fat: 21, fibre: 8, sugar: 6,
      ingredients: '2 cups romaine lettuce\n1 cucumber\n100 g paneer or chickpeas\n2 tbsp hung-curd dressing\nToasted seeds', steps: 'Chop everything into big bites.\nToss with the dressing.\nTop with seeds.' },
    { name: 'Strawberry yoghurt pot', slots: ['snack', 'breakfast'], theme: 'strawberries', time: 5, cal: 210, protein: 14, carbs: 26, fat: 5, fibre: 4, sugar: 18,
      ingredients: '150 g Greek yoghurt\n6 strawberries\n1 tbsp granola\nHoney (optional)', steps: 'Layer yoghurt, strawberries and granola. Drizzle honey if you like.' },
    { name: 'Broccoli & tofu stir-fry', slots: ['dinner', 'lunch'], theme: 'broccoli', time: 20, cal: 460, protein: 28, carbs: 38, fat: 20, fibre: 10, sugar: 7,
      ingredients: '1 head broccoli\n150 g tofu\n1 cup cooked brown rice\nGarlic, ginger, soy sauce', steps: 'Crisp the tofu in a hot pan.\nAdd broccoli, garlic and ginger, stir-fry 4 minutes.\nSplash in soy sauce and serve over rice.' },
  ];
  const loadMeals = async () => {
    const D = await load(KEY, { recipes: null, foods: {}, plan: {}, shop: {}, out: {}, targets: { cal: 1800, protein: 70, carbs: 220, fat: 60, fibre: 28, sugar: 40, kg: '' } });
    D.out ??= {};
    // No built-in recipes: start empty, and clear the old samples you never edited.
    if (!D.recipes) D.recipes = [];
    if (D.recipes.some((r) => r.sample)) {
      const gone = new Set(D.recipes.filter((r) => r.sample).map((r) => r.id));
      D.recipes = D.recipes.filter((r) => !r.sample);
      Object.values(D.plan || {}).forEach((day) => Object.keys(day || {}).forEach((s) => { day[s] = (day[s] || []).filter((id) => !gone.has(id)); }));
      save(KEY);
    }
    return D;
  };
  const recipeOf = (D, id) => D.recipes.find((r) => r.id === id);
  // Recipe videos: YouTube plays inside the recipe; any other link (Instagram, a blog…) opens in a new tab.
  const safeUrl = (u) => (/^https?:\/\//i.test(u || '') ? u : '');
  const youtubeId = (u) => {
    const m = String(u || '').match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/i);
    return m ? m[1] : '';
  };
  const videoHost = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };

  // ---------- nutrition from ingredients (USDA FoodData Central + your own foods) ----------
  const FDC = 'https://api.nal.usda.gov/fdc/v1';
  const fdcKey = () => ctx.fdcKey || 'DEMO_KEY';
  // USDA nutrient numbers. Energy can come as kcal (208) or Atwater kcal (958/957); kJ (268) as a last resort.
  const NUM = { cal: ['208', '958', '957'], protein: ['203'], fat: ['204'], carbs: ['205'], fibre: ['291'], sugar: ['269', '2000'] };
  function per100From(list, num, val) {
    const map = {};
    list.forEach((n) => { const k = String(num(n)); if (map[k] === undefined) map[k] = Number(val(n)) || 0; });
    const out = {};
    const missing = [];
    for (const [k, nums] of Object.entries(NUM)) { const hit = nums.find((x) => map[x] !== undefined); out[k] = hit ? map[hit] : 0; if (!hit) missing.push(k); }
    if (!out.cal && map['268']) { out.cal = map['268'] / 4.184; missing.splice(missing.indexOf('cal'), 1); }
    Object.defineProperty(out, 'missing', { value: missing, enumerable: false });
    return out;
  }
  const TYPE = { Foundation: 'Generic', 'SR Legacy': 'Generic', 'Survey (FNDDS)': 'Dish', Branded: 'Brand' };
  const typeTag = (f) => (!f ? '' : f.src === 'mine' ? 'My food' : f.type === 'Branded' ? (f.brand ? f.brand.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()) : 'Brand') : TYPE[f.type] || 'USDA');
  const searchCache = new Map();
  async function searchFoods(q) {
    if (searchCache.has(q)) return searchCache.get(q);
    // USDA first; if it is down or out of lookups, fall back to Open Food Facts (free, no key).
    let r = null;
    try { r = await fetch(`${FDC}/foods/search?api_key=${fdcKey()}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query: q, pageSize: 25 }) }); } catch { r = null; }
    if (!r?.ok) {
      const list = await searchOFF(q);
      searchCache.set(q, list);
      return list;
    }
    const j = await r.json();
    const rank = { 'SR Legacy': 0, Foundation: 1, 'Survey (FNDDS)': 2, Branded: 3 };
    // "oats" should find "Oats, …" or "Cereals, oats…" before "Oil, oat": names that start with (or are mainly about) the word win.
    const word = q.toLowerCase().split(/\s+/)[0].replace(/(es|s)$/, '');
    const starts = (name) => { const n = name.toLowerCase(); return n.startsWith(word) ? 2 : new RegExp(`^[a-z ]+, ${word}`).test(n) ? 1 : 0; };
    const list = (j.foods || []).map((f) => ({
      fdcId: f.fdcId, name: f.description, type: f.dataType, brand: f.brandOwner || f.brandName || '',
      per100: per100From(f.foodNutrients || [], (n) => n.nutrientNumber, (n) => n.value),
      serving: f.servingSize && /^(g|grm|ml|mlt)$/i.test(f.servingSizeUnit || '') ? { label: `1 serving${f.householdServingFullText ? ` (${f.householdServingFullText.toLowerCase()})` : ''}`, g: Number(f.servingSize) } : null,
    })).map((f) => ({ ...f, missing: f.per100.missing }))
      .map((f, i) => ({ ...f, i }))
      .sort((a, b) => starts(b.name) - starts(a.name) || (a.missing.length > 0) - (b.missing.length > 0) || (rank[a.type] ?? 4) - (rank[b.type] ?? 4) || a.i - b.i);
    searchCache.set(q, list);
    return list;
  }
  async function searchOFF(q) {
    let r;
    try { r = await fetch(`https://search.openfoodfacts.org/search?q=${encodeURIComponent(q)}&page_size=25&fields=code,product_name,brands,nutriments,serving_quantity`); } catch { r = null; }
    if (!r?.ok) throw new Error('The food databases are not answering right now. Try again in a bit, or add it under My foods.');
    const j = await r.json();
    const KEYS = { cal: 'energy-kcal_100g', protein: 'proteins_100g', carbs: 'carbohydrates_100g', fat: 'fat_100g', fibre: 'fiber_100g', sugar: 'sugars_100g' };
    return (j.hits || []).filter((h) => h.product_name && h.nutriments).map((h) => {
      const n = h.nutriments, per100 = {}, missing = [];
      for (const [k, key] of Object.entries(KEYS)) { const val = Number(n[key]); if (Number.isFinite(val)) per100[k] = val; else { per100[k] = 0; missing.push(k); } }
      if (missing.includes('cal') && Number(n['energy-kj_100g'])) { per100.cal = Number(n['energy-kj_100g']) / 4.184; missing.splice(missing.indexOf('cal'), 1); }
      const brand = [].concat(h.brands || []).map((b) => String(b).replace(/^[a-z]{2}:/, '').replace(/-/g, ' ')).join(', ');
      return { fdcId: `off-${h.code}`, name: h.product_name, type: 'Branded', brand, per100, missing,
        serving: Number(h.serving_quantity) > 0 ? { label: `1 serving (${Number(h.serving_quantity)} g)`, g: Number(h.serving_quantity) } : null };
    }).sort((a, b) => a.missing.length - b.missing.length);
  }
  // Household measures (1 cup, 1 slice, 1 large…) with their gram weights.
  async function portionsFor(fdcId) {
    try {
      const d = await (await fetch(`${FDC}/food/${fdcId}?api_key=${fdcKey()}`)).json();
      const out = [];
      for (const p of d.foodPortions || []) {
        if (!p.gramWeight) continue;
        let label = p.portionDescription && !/not specified/i.test(p.portionDescription) ? p.portionDescription
          : [p.amount && p.amount !== 1 ? p.amount : '', p.measureUnit?.name && p.measureUnit.name !== 'undetermined' ? p.measureUnit.name : '', p.modifier && !/^\d+$/.test(p.modifier) ? p.modifier : ''].filter(Boolean).join(' ');
        label = String(label || '').replace(/\bRACC\b/, 'serving').trim();
        if (!label || /guideline|school|nlea|quantity not/i.test(label)) continue;
        if (!/^[\d½¼¾]/.test(label)) label = `1 ${label}`;
        out.push({ label, g: Math.round(p.gramWeight * 10) / 10 });
      }
      return [...new Map(out.map((x) => [x.label, x])).values()].slice(0, 10);
    } catch { return []; }
  }
  const NAMES = { cal: 'calories', protein: 'protein', carbs: 'carbs', fat: 'fat', fibre: 'fibre', sugar: 'sugar' };
  const gapTag = (f) => ((f.missing || []).length ? `<i class="tag gap">no ${f.missing.map((k) => NAMES[k]).join(' / ')} data</i>` : '');
  // Hide the database's odd measures ("1 Guideline amount per fl oz…", "1 individual school container").
  const ODD = /guideline|school|nlea|quantity not/i;
  const unitsOf = (f) => ['g', 'ml', ...(f?.portions || []).map((p) => p.label).filter((l) => !ODD.test(l))];
  const gramsOf = (D, row) => {
    const f = D.foods[row.fid];
    if (!f) return 0;
    const n = Number(row.amt) || 0;
    if (row.unit === 'g' || row.unit === 'ml') return n;
    const p = (f.portions || []).find((x) => x.label === row.unit);
    return p ? n * p.g : 0;
  };
  const totalsOf = (D, ing) => {
    const t = Object.fromEntries(NUTR.map(([k]) => [k, 0]));
    (ing || []).forEach((row) => { const f = D.foods[row.fid]; if (!f) return; const g = gramsOf(D, row); NUTR.forEach(([k]) => { t[k] += ((f.per100[k] || 0) * g) / 100; }); });
    return t;
  };
  const perServing = (t, servings) => Object.fromEntries(Object.entries(t).map(([k, x]) => [k, k === 'cal' ? Math.round(x / (servings || 1)) : Math.round((x / (servings || 1)) * 10) / 10]));
  const ingText = (D, ing) => ing.map((row) => {
    const f = D.foods[row.fid];
    if (!f) return '';
    const name = f.name.toLowerCase();
    if (row.unit === 'g' || row.unit === 'ml') return `${row.amt} ${row.unit} ${name}`;
    const measure = row.unit.replace(/\s*\(.*?\)/g, '').replace(/^1\s+/, '');
    return Number(row.amt) === 1 ? `1 ${measure} ${name}` : `${row.amt} × ${measure} ${name}`;
  }).filter(Boolean).join('\n');
  // Re-work out every recipe that uses a food (after you change one of your own foods).
  const recalcUsing = (D, fid) => D.recipes.forEach((r) => {
    if (!r.ing?.some((x) => x.fid === fid)) return;
    Object.assign(r, perServing(totalsOf(D, r.ing), r.servings), { ingredients: ingText(D, r.ing) });
  });
  const sumDay = (D, di) => {
    const t = Object.fromEntries(NUTR.map(([k]) => [k, 0]));
    const day = D.plan[di] || {};
    SLOTS.forEach(([s]) => (day[s] || []).forEach((rid) => { const r = recipeOf(D, rid); if (r) NUTR.forEach(([k]) => { t[k] += Number(r[k] || 0); }); }));
    (D.out[di] || []).forEach((o) => NUTR.forEach(([k]) => { t[k] += Number(o[k] || 0); }));
    NUTR.forEach(([k]) => { t[k] = k === 'cal' ? Math.round(t[k]) : Math.round(t[k] * 10) / 10; });
    return t;
  };
  const thumb = (r, cls = '') => (r.img
    ? `<img class="${cls}" data-img="${r.img}" alt="">`
    : `<img class="${cls}" src="img/${r.theme || 'lettuce'}.jpg" alt="">`);
  let picked = null; // tap-to-place: the recipe waiting for a slot
  let filter = 'all';

  // ---------- calories burned: steps + workouts you log on End of the day ----------
  // Estimates scaled to your weight (60 kg if you haven't set it). Steps ≈ 0.04 kcal each at 70 kg;
  // workouts use typical MET values for the type you wrote (yoga, run, dance…).
  const METS = [[/run|jog|sprint/, 9.8], [/hiit|crossfit|circuit|boxing|kickbox/, 8], [/cycl|bike|spin/, 7.5], [/swim/, 7], [/zumba|dance|aerobic/, 6.5], [/badminton|tennis|football|cricket|basket|sport/, 6], [/gym|weight|strength|lift/, 5], [/walk|hike|trek/, 3.8], [/pilates/, 3], [/yoga|stretch|mobility/, 2.5]];
  const metOf = (type) => (METS.find(([re]) => re.test(String(type || '').toLowerCase())) || [0, 5])[1];
  async function burnedOn(d, kg) {
    const M = await loadMonth(d.getFullYear(), d.getMonth());
    const n = d.getDate();
    const steps = Number(M.track?.steps?.[n] || 0), mins = Number(M.track?.workout?.[n] || 0), type = M.track?.wtype?.[n] || '';
    const fromSteps = steps * 0.04 * (kg / 70);
    const fromWork = mins * ((metOf(type) * 3.5 * kg) / 200);
    return { steps, mins, type, kcal: Math.round(fromSteps + fromWork), fromSteps: Math.round(fromSteps), fromWork: Math.round(fromWork) };
  }

  // ---------- the page ----------
  ROUTES.meals = async (wIso) => {
    const D = await loadMeals();
    const ws = weekStartOf(wIso && /^\d{4}-\d\d-\d\d$/.test(wIso) ? fromIso(wIso) : plannerToday());
    const days = Array.from({ length: 7 }, (_, i) => addDays(ws, i));
    const today = new Date();
    const T = D.targets;
    const weekTotals = days.map((d) => sumDay(D, iso(d)));
    const kg = Number(T.kg) || 60;
    const burned = await Promise.all(days.map((d) => burnedOn(d, kg)));
    const planned = weekTotals.filter((t) => t.cal > 0);
    const burnDays = burned.filter((b) => b.kcal > 0);
    const avgBurn = burnDays.length ? Math.round(burnDays.reduce((a, b) => a + b.kcal, 0) / burnDays.length) : 0;
    const avg = (k) => (planned.length ? Math.round(planned.reduce((s, t) => s + t[k], 0) / planned.length) : 0);
    const list = D.recipes.filter((r) => filter === 'all' || (filter === 'fav' ? r.fav : (r.slots || []).includes(filter)));
    // Shopping list = ingredients of every recipe planned this week (each recipe once).
    const weekRecipes = [...new Set(days.flatMap((d) => SLOTS.flatMap(([s]) => D.plan[iso(d)]?.[s] || [])))].map((id) => recipeOf(D, id)).filter(Boolean);
    const shopKey = iso(ws);
    const shopDone = D.shop[shopKey] || {};
    const shopLines = [...new Set(weekRecipes.flatMap((r) => (r.ingredients || '').split('\n').map((x) => x.trim()).filter(Boolean)))];
    return {
      title: `${short(ws)} – ${short(addDays(ws, 6))}`,
      html: `<section class="meals">
        <div class="meals-banner">
          <div class="mb-bowls" aria-hidden="true">${[['lettuce', 'b1'], ['strawberries', 'b2'], ['avocado', 'b3'], ['broccoli', 'b4'], ['cherries', 'b5']].map(([p, c]) => `<span class="bowl ${c}" style="--img:url('img/${p}.jpg')"></span>`).join('')}
            <img class="mb-lemon" src="img/stickers/lemon.png" alt=""><img class="mb-chilli" src="img/stickers/chilli.png" alt=""></div>
          <div class="mb-text">
            <p class="eyebrow">eat well, feel good</p>
            <h1 class="poster-title">Meal<br>planner</h1>
            <p>Build your recipe box once, then drag recipes into the week.</p>
          </div>
          <div class="mb-targets">
            <h4>Daily targets</h4>
            ${['cal', 'protein', 'fibre'].map((k) => { const n = NUTR.find((x) => x[0] === k); return `<label>${n[1]}<span><input type="number" min="0" ${ctx.bind(KEY, `targets.${k}`)} value="${T[k]}" aria-label="${n[1]} target">${n[2]}</span></label>`; }).join('')}
            <label title="Used to estimate calories burned">My weight<span><input type="number" min="20" max="250" ${ctx.bind(KEY, 'targets.kg')} value="${esc(T.kg || '')}" placeholder="60" aria-label="My weight" data-change="meals-kg">kg</span></label>
          </div>
        </div>

        <div class="meals-layout">
          <aside class="recipe-box sheet">
            <div class="rb-head"><h3 class="section-h">Recipe box <small>${D.recipes.length}</small></h3>
              <span class="rb-btns"><button class="btn ghost small" data-act="myfoods">${ic('leaf')}My foods</button><button class="btn primary small" data-act="recipe-new">${ic('plus')}New</button></span></div>
            <div class="rb-filters" role="tablist">${[['all', 'All'], ...SLOTS, ['fav', 'Favourites']].map(([id, label]) => `<button class="${filter === id ? 'on' : ''}" data-act="recipe-filter" data-f="${id}">${label}</button>`).join('')}</div>
            <div class="rb-list">${list.map((r) => `<article class="rc-card ${picked === r.id ? 'picked' : ''}" data-rid="${r.id}" tabindex="0" aria-label="${esc(r.name)}">
              <span class="rc-grip" aria-hidden="true" title="Drag me">${ic('menu')}</span>
              ${thumb(r, 'rc-img')}
              <div class="rc-body"><b>${r.video ? `<span class="rc-play" title="Has a video">${ic('play')}</span>` : ''}${esc(r.name)}</b>
                <span class="rc-pills"><i>${r.cal || 0} kcal</i><i>${r.protein || 0} g protein</i><i>${r.fibre || 0} g fibre</i></span></div>
              <button class="rc-fav ${r.fav ? 'on' : ''}" data-act="recipe-fav" data-rid="${r.id}" aria-label="Favourite">${ic('heart')}</button>
              <button class="rc-view" data-act="recipe-view" data-rid="${r.id}" aria-label="Open recipe">${ic('arrow')}</button>
            </article>`).join('') || '<p class="empty">No recipes here yet. Tap New to add your first one.</p>'}</div>
            <p class="hint">${matchMedia('(pointer: coarse)').matches ? 'Tap a recipe, then tap a meal slot. Or hold the grip and drag.' : 'Drag a recipe onto a meal slot. Or click it, then click a slot.'}</p>
          </aside>

          <div class="week-board">
            <header class="wb-head">
              <a class="mh-arrow" href="#/meals/${iso(addDays(ws, -7))}" aria-label="Previous week">‹</a>
              <div><p class="eyebrow">week of</p><h2>${short(ws)} – ${short(addDays(ws, 6))}</h2></div>
              <a class="mh-arrow" href="#/meals/${iso(addDays(ws, 7))}" aria-label="Next week">›</a>
              <div class="wb-avg"><span><b>${avg('cal')}</b> kcal eaten</span><span class="burn"><b>${avgBurn}</b> kcal burned</span><span><b>${avg('protein')}</b> g protein</span><span><b>${avg('fibre')}</b> g fibre</span><small>daily average</small></div>
            </header>
            <div class="wb-scroll"><div class="wb-grid">
              ${days.map((d, i) => {
    const di = iso(d);
    const tot = weekTotals[i];
    const pct = Math.min(1, tot.cal / (T.cal || 1));
    return `<div class="wb-day ${sameDay(d, today) ? 'today' : ''}">
                  <div class="wb-dayhead"><b>${DAY_NAMES[d.getDay()].slice(0, 3)}</b><span>${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}</span></div>
                  ${SLOTS.map(([s, label]) => `<div class="slot-drop" data-day="${di}" data-slot="${s}" ${picked ? 'data-act="slot-place"' : ''}>
                    <span class="sd-label">${label}</span>
                    ${(D.plan[di]?.[s] || []).map((rid, j) => { const r = recipeOf(D, rid); return r ? `<div class="meal-chip" data-day="${di}" data-slot="${s}" data-j="${j}" data-rid="${rid}" style="--bg:url('${r.img ? '' : `img/${r.theme || 'lettuce'}.jpg`}')">
                      <button class="mc-name" data-act="recipe-view" data-rid="${rid}">${esc(r.name)}</button><small>${r.cal || 0} kcal</small>
                      <button class="x" data-act="meal-remove" data-day="${di}" data-slot="${s}" data-j="${j}" aria-label="Remove">×</button></div>` : ''; }).join('')}
                    ${(D.out[di] || []).filter((o) => o.slot === s).map((o) => `<div class="meal-chip out" data-out="${o.id}">
                      <button class="mc-name" data-act="out-edit" data-day="${di}" data-id="${o.id}">${ic('bag')}${esc(o.name)}</button><small>${Math.round(o.cal || 0)} kcal${o.paid ? ` · ${ctx.S.currency || '₹'}${Number(o.paid).toLocaleString()}` : ''}</small>
                      <button class="x" data-act="out-del" data-day="${di}" data-id="${o.id}" aria-label="Remove">×</button></div>`).join('')}
                  </div>`).join('')}
                  <button class="ate-out" data-act="out-add" data-day="${di}">${ic('plus')}Ate out</button>
                  <div class="wb-total ${tot.cal > T.cal * 1.1 ? 'over' : tot.cal >= T.cal * 0.85 ? 'good' : ''}">
                    <div class="kcal-bar"><i style="width:${pct * 100}%"></i></div>
                    <span><b>${tot.cal}</b>/${T.cal} kcal eaten</span>
                    <span>P ${tot.protein} g · F ${tot.fibre} g</span>
                    ${burned[i].kcal ? `<a class="burn-line" href="#/eve/${di}" title="${[burned[i].steps ? `${burned[i].steps.toLocaleString()} steps ≈ ${burned[i].fromSteps} kcal` : '', burned[i].mins ? `${burned[i].mins} min ${esc(burned[i].type || 'workout')} ≈ ${burned[i].fromWork} kcal` : ''].filter(Boolean).join(' · ')}">${ic('flame')}<span>−${burned[i].kcal} burned</span></a>
                    <span class="net">Net <b>${tot.cal - burned[i].kcal}</b> kcal</span>` : `<a class="burn-line none" href="#/eve/${di}">${ic('flame')}<span>log steps / workout</span></a>`}
                  </div>
                </div>`;
  }).join('')}
            </div></div>
          </div>
        </div>

        <div class="sheet shop-list">
          <h3 class="section-h">${ic('list')}Shopping list for this week</h3>
          ${shopLines.length ? `<ul class="checklist shop">${shopLines.map((line) => `<li class="${shopDone[line] ? 'done' : ''}"><input type="checkbox" data-act="shop-tick" data-line="${esc(line)}" ${shopDone[line] ? 'checked' : ''}><span>${esc(line)}</span></li>`).join('')}</ul>`
    : '<p class="empty">Plan a few meals and their ingredients show up here.</p>'}
        </div>
      </section>`,
      decor: 'meals',
      after() { fillImages(view()); if (!opened) { opened = true; unCrumple(); } },
    };
  };
  const view = () => $('#view');

  // ---------- drag & drop (pointer events: mouse, pen, and touch via the grip) ----------
  let drag = null;
  document.addEventListener('pointerdown', (e) => {
    const card = e.target.closest('.rc-card');
    const chip = e.target.closest('.meal-chip');
    if (!card && !chip) return;
    if (e.target.closest('button:not(.mc-name)') && !e.target.closest('.rc-grip')) return;
    if (e.pointerType === 'touch' && !e.target.closest('.rc-grip')) return; // touch: tap-to-place unless using the grip
    drag = { el: card || chip, rid: (card || chip).dataset.rid, from: chip ? { ...chip.dataset } : null, sx: e.clientX, sy: e.clientY, ghost: null, id: e.pointerId };
  });
  document.addEventListener('pointermove', (e) => {
    if (!drag) return;
    if (!drag.ghost) {
      if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 6) return;
      const r = drag.el.getBoundingClientRect();
      drag.ghost = drag.el.cloneNode(true);
      drag.ghost.classList.add('drag-ghost');
      Object.assign(drag.ghost.style, { width: `${Math.min(260, r.width)}px`, left: '0px', top: '0px' });
      document.body.appendChild(drag.ghost);
      drag.dx = Math.min(e.clientX - r.left, 120); drag.dy = e.clientY - r.top;
      document.body.classList.add('is-dragging');
      drag.el.classList.add('drag-source');
    }
    e.preventDefault();
    drag.ghost.style.transform = `translate(${e.clientX - drag.dx}px, ${e.clientY - drag.dy}px) rotate(-3deg)`;
    $$('.slot-drop.hover').forEach((s) => s.classList.remove('hover'));
    const under = document.elementFromPoint(e.clientX, e.clientY)?.closest('.slot-drop');
    under?.classList.add('hover');
    // Auto-scroll the week board sideways near its edges.
    const sc = $('.wb-scroll');
    if (sc) { const b = sc.getBoundingClientRect(); if (e.clientX > b.right - 40) sc.scrollLeft += 12; else if (e.clientX < b.left + 40) sc.scrollLeft -= 12; }
  }, { passive: false });
  document.addEventListener('pointerup', async (e) => {
    if (!drag) return;
    const d = drag;
    drag = null;
    document.body.classList.remove('is-dragging');
    d.el.classList.remove('drag-source');
    if (!d.ghost) return; // it was a click, handled by 'click'
    const target = document.elementFromPoint(e.clientX, e.clientY)?.closest('.slot-drop');
    d.ghost.remove();
    $$('.slot-drop.hover').forEach((s) => s.classList.remove('hover'));
    if (!target) return;
    // swallow only the click that the browser may fire right after this drop
    suppressClick = true;
    setTimeout(() => { suppressClick = false; }, 0);
    const D = await loadMeals();
    if (d.from) { const arr = D.plan[d.from.day]?.[d.from.slot]; if (arr) arr.splice(Number(d.from.j), 1); }
    await place(D, d.rid, target.dataset.day, target.dataset.slot);
  });
  let suppressClick = false;
  document.addEventListener('click', (e) => { if (suppressClick) { suppressClick = false; e.stopPropagation(); e.preventDefault(); } }, true);

  async function place(D, rid, day, slot) {
    D.plan[day] ??= {};
    D.plan[day][slot] ??= [];
    D.plan[day][slot].push(rid);
    save(KEY);
    picked = null;
    await rerender();
    const chips = $$(`.meal-chip[data-day="${day}"][data-slot="${slot}"]`);
    chips.at(-1)?.animate([{ transform: 'scale(.4)', opacity: 0 }, { transform: 'scale(1.08)', opacity: 1, offset: 0.7 }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.8,.3,1)' });
  }

  // Tap / click a recipe card to pick it, then a slot to place it.
  document.addEventListener('click', (e) => {
    const card = e.target.closest('.rc-card');
    if (!card || e.target.closest('button')) return;
    picked = picked === card.dataset.rid ? null : card.dataset.rid;
    $$('.rc-card').forEach((c) => c.classList.toggle('picked', c.dataset.rid === picked));
    $$('.slot-drop').forEach((s) => { if (picked) s.dataset.act = 'slot-place'; else delete s.dataset.act; });
    document.body.classList.toggle('placing', !!picked);
    if (picked) toast('Now tap a meal slot to add it.');
  });
  ACT['slot-place'] = async (el) => { if (!picked) return; const D = await loadMeals(); document.body.classList.remove('placing'); await place(D, picked, el.dataset.day, el.dataset.slot); };
  ACT['meal-remove'] = async (el) => {
    const D = await loadMeals();
    D.plan[el.dataset.day]?.[el.dataset.slot]?.splice(Number(el.dataset.j), 1);
    save(KEY);
    const chip = el.closest('.meal-chip');
    if (chip) await chip.animate([{ transform: 'none', opacity: 1 }, { transform: 'scale(.6) rotate(6deg)', opacity: 0 }], 220).finished;
    rerender();
  };
  ACT['recipe-filter'] = (el) => { filter = el.dataset.f; rerender(); };
  ACT['recipe-fav'] = async (el) => { const D = await loadMeals(); const r = recipeOf(D, el.dataset.rid); r.fav = !r.fav; save(KEY); el.classList.toggle('on', r.fav); };
  ACT['shop-tick'] = async (el) => {
    const D = await loadMeals();
    const wk = location.hash.split('/')[2] || iso(weekStartOf(plannerToday()));
    const ws = iso(weekStartOf(fromIso(wk)));
    D.shop[ws] ??= {};
    D.shop[ws][el.dataset.line] = el.checked;
    save(KEY);
    el.closest('li').classList.toggle('done', el.checked);
  };

  // ---------- eaten out: a quick entry with calories (and what you paid, which goes to spending) ----------
  ACT['meals-kg'] = () => rerender();
  ACT['out-add'] = (el) => outForm(el.dataset.day, null);
  ACT['out-edit'] = async (el) => { const D = await loadMeals(); outForm(el.dataset.day, (D.out[el.dataset.day] || []).find((o) => o.id === el.dataset.id)); };
  function outForm(di, o) {
    const x = o || { name: '', slot: (() => { const h = new Date().getHours(); return h < 11 ? 'breakfast' : h < 15 ? 'lunch' : h < 18 ? 'snack' : 'dinner'; })(), cal: '', protein: '', fibre: '', paid: '' };
    const d = fromIso(di);
    dlg().innerHTML = `<div class="dlg-body out-form" data-day="${di}" data-id="${o?.id || ''}">
      <header><h2>${o ? 'Edit' : 'Ate out'} <small>${DAY_NAMES[d.getDay()]}, ${short(d)}</small></h2><button class="x big" type="button" data-act="dlg-close" aria-label="Close">${ic('x')}</button></header>
      <label class="mini-label">What did you have?</label><input id="oName" value="${esc(x.name)}" placeholder="Masala dosa at the cafe">
      <label class="mini-label">Meal</label>
      <div class="slot-pick">${SLOTS.map(([sl, label]) => `<label><input type="radio" name="oSlot" value="${sl}" ${x.slot === sl ? 'checked' : ''}><span>${label}</span></label>`).join('')}</div>
      <div class="out-nums">
        <label class="mini-label">Calories<input id="oCal" type="number" min="0" inputmode="numeric" value="${esc(x.cal)}" placeholder="kcal"></label>
        <label class="mini-label">Protein<input id="oPro" type="number" min="0" step="any" inputmode="decimal" value="${esc(x.protein)}" placeholder="g"></label>
        <label class="mini-label">Fibre<input id="oFib" type="number" min="0" step="any" inputmode="decimal" value="${esc(x.fibre)}" placeholder="g"></label>
        <label class="mini-label">Paid<input id="oPaid" type="number" min="0" step="any" inputmode="decimal" value="${esc(x.paid)}" placeholder="${ctx.S.currency || '₹'}"></label>
      </div>
      <p class="hint">Not sure of the calories? A rough guess is fine. Many restaurant apps show them. If you add what you paid, it goes into that day's spending as Food.</p>
      <footer><button class="btn primary" data-act="out-save">${ic('check')}Save</button></footer>
    </div>`;
    if (!dlg().open) dlg().showModal();
    $('#oName').focus();
  }
  async function setOutSpend(di, o, paid) {
    const d = fromIso(di);
    const M = await loadMonth(d.getFullYear(), d.getMonth());
    if (o.exId) M.budget.items = M.budget.items.filter((it) => it.id !== o.exId);
    delete o.exId;
    if (paid > 0) { o.exId = newId(); M.budget.items.push({ id: o.exId, d: d.getDate(), item: `${o.name} (ate out)`, cat: 'food', amt: paid }); }
    save(mKey(d.getFullYear(), d.getMonth()));
  }
  ACT['out-save'] = async () => {
    const box = $('.out-form');
    const name = $('#oName').value.trim();
    if (!name) { toast('What did you have?'); $('#oName').focus(); return; }
    const di = box.dataset.day;
    const D = await loadMeals();
    const list = (D.out[di] ??= []);
    let o = list.find((x) => x.id === box.dataset.id);
    if (!o) { o = { id: newId() }; list.push(o); }
    Object.assign(o, { name, slot: $('input[name=oSlot]:checked')?.value || 'lunch', cal: Number($('#oCal').value) || 0, protein: Number($('#oPro').value) || 0, fibre: Number($('#oFib').value) || 0 });
    const paid = Number($('#oPaid').value) || 0;
    if (paid !== Number(o.paid || 0) || (paid && !o.exId)) await setOutSpend(di, o, paid);
    o.paid = paid || '';
    save(KEY);
    dlg().close();
    rerender();
  };
  ACT['out-del'] = async (el) => {
    const D = await loadMeals();
    const list = D.out[el.dataset.day] || [];
    const o = list.find((x) => x.id === el.dataset.id);
    if (!o || !confirm(`Remove "${o.name}"?${o.exId ? ' Its spending will be removed too.' : ''}`)) return;
    if (o.exId) await setOutSpend(el.dataset.day, o, 0);
    D.out[el.dataset.day] = list.filter((x) => x !== o);
    save(KEY);
    rerender();
  };

  // ---------- opening: a crumpled lettuce leaf springs open into the page ----------
  let opened = false;
  addEventListener('hashchange', () => { if (!location.hash.startsWith('#/meals')) opened = false; });
  // The lettuce arrives folded in four, like a note (right side folded over the left, then the
  // bottom folded up). It opens the way paper does: the bottom drops down, then the right side
  // swings open. Then it spreads over the whole screen and dissolves into the page.
  function unCrumple() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const page = $('.meals');
    if (!page) return;
    const W = Math.round(Math.min(innerWidth * 0.7, innerHeight * 0.6, 460));
    const H = Math.round(W * (484 / 520));
    const stage = document.createElement('div');
    stage.className = 'lettuce-open';
    stage.style.setProperty('--w', `${W}px`);
    stage.style.setProperty('--h', `${H}px`);
    // each quarter shows its own part of the picture on the front, and the leaf's paler underside on the back
    const faces = (x, y) => { const pos = `background-position:${x ? -W / 2 : 0}px ${y ? -H / 2 : 0}px`; return `<i class="fr" style="${pos}"></i><i class="bk" style="${pos}"></i>`; };
    stage.innerHTML = `<div class="fold">
      <div class="f-col f-left"><div class="f-q tl">${faces(0, 0)}</div><div class="f-q bl flap-b">${faces(0, 1)}</div></div>
      <div class="f-col f-right flap-r"><div class="f-q tr">${faces(1, 0)}</div><div class="f-q br flap-b">${faces(1, 1)}</div></div>
    </div>`;
    document.body.append(stage);
    page.style.opacity = '0';
    const fold = $('.fold', stage), flapR = $('.flap-r', stage), flapsB = [...stage.querySelectorAll('.flap-b')];
    const T = 2500;
    const at = (from, to, opts) => ({ delay: T * from, duration: T * (to - from), fill: 'both', ...opts });
    const swing = 'cubic-bezier(.5,.05,.2,1)';
    const cover = (Math.hypot(innerWidth, innerHeight) / Math.min(W, H)) * 1.6;
    // Opened by hand, not by a machine: each flap gets tugged, catches halfway, overshoots and
    // flops back, slightly off its crease, while the whole package wobbles in 3D.
    fold.animate([
      { offset: 0, transform: 'translate(25%, 25%) scale(.7) rotate(-16deg)', opacity: 0, easing: 'cubic-bezier(.2,.9,.3,1.3)' },
      { offset: 0.1, transform: 'translate(25%, 25%) scale(1.02) rotate(-3deg) rotateX(10deg)', opacity: 1 },
      { offset: 0.16, transform: 'translate(24%, 24%) scale(1) rotate(-6deg) rotateY(-8deg)' },
      { offset: 0.3, transform: 'translate(26%, 12%) scale(1) rotate(1deg) rotateX(-7deg) rotateY(5deg)' },
      { offset: 0.42, transform: 'translate(25%, 1%) scale(1) rotate(-2deg) rotateX(3deg)' },
      { offset: 0.56, transform: 'translate(14%, -1%) scale(1) rotate(3deg) rotateY(9deg)' },
      { offset: 0.7, transform: 'translate(-2%, 1%) scale(1) rotate(-1.5deg) rotateY(-4deg)' },
      { offset: 0.8, transform: 'translate(0, 0) scale(1) rotate(0deg)', easing: 'cubic-bezier(.6,0,.4,1)' },
      { offset: 1, transform: `translate(0, 0) scale(${cover}) rotate(-6deg)` },
    ], { duration: T, fill: 'forwards' });
    // shade each moving flap as it turns (darkest when it stands on edge)
    const shade = (el, from, to) => el.querySelectorAll('i').forEach((f) => f.animate([{ filter: 'brightness(.85)' }, { filter: 'brightness(.6)', offset: 0.4 }, { filter: 'brightness(.95)', offset: 0.75 }, { filter: 'brightness(1)' }], at(from, to)));
    // the two bottom corners come down one after the other, each a little differently
    const drop = (tilt, over) => [
      { offset: 0, transform: 'rotateX(180deg)', easing: 'cubic-bezier(.4,0,.6,1)' },
      { offset: 0.28, transform: `rotate3d(1, ${tilt}, 0, 112deg)`, easing: 'cubic-bezier(.3,0,.7,1)' },
      { offset: 0.45, transform: `rotate3d(1, ${tilt * 1.4}, 0, 84deg)`, easing: 'cubic-bezier(.5,0,.3,1)' },
      { offset: 0.74, transform: `rotate3d(1, ${-tilt}, 0, ${-over}deg)`, easing: 'ease-in-out' },
      { offset: 0.88, transform: 'rotate3d(1, 0, 0, 5deg)', easing: 'ease-in-out' },
      { offset: 1, transform: 'rotateX(0deg)' },
    ];
    const [bl, br] = flapsB;
    bl.animate(drop(0.2, 16), at(0.12, 0.4)); shade(bl, 0.12, 0.4);
    br.animate(drop(-0.15, 24), at(0.2, 0.47)); shade(br, 0.2, 0.47);
    // the right side is tugged open, hesitates on its edge, swings past flat and settles
    flapR.animate([
      { offset: 0, transform: 'rotateY(-180deg)', easing: 'cubic-bezier(.3,0,.6,1)' },
      { offset: 0.3, transform: 'rotate3d(.14, 1, 0, -118deg)', easing: 'cubic-bezier(.3,0,.7,1)' },
      { offset: 0.46, transform: 'rotate3d(.2, 1, 0, -92deg)', easing: 'cubic-bezier(.5,0,.25,1)' },
      { offset: 0.76, transform: 'rotate3d(-.12, 1, 0, 18deg)', easing: 'ease-in-out' },
      { offset: 0.9, transform: 'rotate3d(0, 1, 0, -6deg)', easing: 'ease-in-out' },
      { offset: 1, transform: 'rotateY(0deg)' },
    ], at(0.43, 0.78));
    shade(flapR, 0.43, 0.78);
    setTimeout(() => {
      page.style.opacity = '';
      page.animate([{ opacity: 0, transform: 'scale(1.04)' }, { opacity: 1, transform: 'none' }], { duration: 480, easing: 'ease-out' });
      stage.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 480, easing: 'ease-in', fill: 'forwards' }).onfinish = () => stage.remove();
    }, T * 0.94);
  }

  // ---------- recipe view & edit (dialog) ----------
  const dlg = () => $('#dlg');
  ACT['recipe-view'] = async (el) => {
    const D = await loadMeals();
    const r = recipeOf(D, el.dataset.rid);
    if (!r) return;
    const T = D.targets;
    dlg().innerHTML = `<div class="dlg-body recipe-view">
      <div class="rv-photo">${thumb(r)}<button class="x big rv-close" data-act="dlg-close" aria-label="Close">${ic('x')}</button></div>
      <h2>${esc(r.name)}</h2>
      <p class="rv-meta">${(r.slots || []).map((s) => `<span>${s}</span>`).join('')}${r.time ? `<span>${ic('clock')}${r.time} min</span>` : ''}</p>
      <div class="nutri">${NUTR.map(([k, label, unit]) => `<div class="nu"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15" class="nu-bg"/><circle cx="18" cy="18" r="15" class="nu-fg" style="stroke-dasharray:${Math.min(94, (Number(r[k] || 0) / (T[k] || 1)) * 94)} 94"/></svg><b>${r[k] || 0}<small>${unit}</small></b><span>${label}</span></div>`).join('')}</div>
      <p class="hint">${r.ing?.length ? `Calculated from ${r.ing.length} ingredients${r.servings > 1 ? `, per serving (makes ${r.servings})` : ''}.` : 'Entered by hand.'} Rings show how much of your daily target one serving covers.</p>
      ${safeUrl(r.video) ? (youtubeId(r.video)
    ? `<div class="rv-video"><iframe src="https://www.youtube-nocookie.com/embed/${youtubeId(r.video)}" title="${esc(r.name)} video" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen></iframe></div>`
    : `<a class="rv-link" href="${esc(safeUrl(r.video))}" target="_blank" rel="noopener">${ic('play')}<span><b>Watch the recipe video</b><small>${esc(videoHost(r.video))}</small></span>${ic('arrow')}</a>`) : ''}
      <div class="two-col">
        <div><h4 class="label-accent">Ingredients</h4><ul class="ing">${(r.ingredients || '').split('\n').filter((x) => x.trim()).map((x) => `<li>${esc(x)}</li>`).join('') || '<li class="empty">None added</li>'}</ul></div>
        <div><h4 class="label-accent">Method</h4><ol class="method">${(r.steps || '').split('\n').filter((x) => x.trim()).map((x) => `<li>${esc(x)}</li>`).join('') || '<li class="empty">None added</li>'}</ol></div>
      </div>
      <footer><button class="btn ghost" data-act="recipe-edit" data-rid="${r.id}">${ic('pen')}Edit</button><button class="btn primary" data-act="recipe-today" data-rid="${r.id}">${ic('plus')}Add to today</button></footer>
    </div>`;
    fillImages(dlg());
    if (!dlg().open) dlg().showModal();
  };
  ACT['dlg-close'] = () => dlg().close();
  ACT['recipe-today'] = async (el) => {
    const D = await loadMeals();
    const r = recipeOf(D, el.dataset.rid);
    const h = new Date().getHours();
    const slot = (r.slots || [])[0] || (h < 11 ? 'breakfast' : h < 15 ? 'lunch' : h < 18 ? 'snack' : 'dinner');
    const di = iso(plannerToday());
    D.plan[di] ??= {}; D.plan[di][slot] ??= []; D.plan[di][slot].push(r.id);
    save(KEY);
    dlg().close();
    toast(`Added to ${slot} on ${short(plannerToday())}.`);
    rerender();
  };
  ACT['recipe-new'] = () => editRecipe(null);
  ACT['recipe-edit'] = async (el) => { const D = await loadMeals(); editRecipe(recipeOf(D, el.dataset.rid)); };
  let pendingImg = null;
  let draft = null; // { ing: [{fid, amt, unit}], servings }
  let lastResults = [];
  async function editRecipe(r) {
    const D = await loadMeals();
    const x = r || { name: '', slots: [], theme: 'lettuce', time: '', ingredients: '', steps: '', servings: 1 };
    pendingImg = x.img || null;
    draft = { ing: structuredClone(x.ing || []), servings: Number(x.servings) || 1 };
    const legacy = !draft.ing.length && x.ingredients;
    dlg().innerHTML = `<form class="dlg-body recipe-form" method="dialog" data-rid="${x.id || ''}">
      <header><h2>${r ? 'Edit recipe' : 'New recipe'}</h2><button class="x big" type="button" data-act="dlg-close" aria-label="Close">${ic('x')}</button></header>
      <label class="mini-label">Name</label><input name="name" value="${esc(x.name)}" placeholder="Berry overnight oats" required>
      <label class="mini-label">Good for</label>
      <div class="slot-pick">${SLOTS.map(([s, label]) => `<label><input type="checkbox" name="slots" value="${s}" ${(x.slots || []).includes(s) ? 'checked' : ''}><span>${label}</span></label>`).join('')}</div>
      <label class="mini-label">Picture</label>
      <div class="theme-pick">${PRODUCE.map((p) => `<label><input type="radio" name="theme" value="${p}" ${!pendingImg && x.theme === p ? 'checked' : ''}><img src="img/${p}.jpg" alt="${p}"></label>`).join('')}
        <label class="own-photo">${pendingImg ? `<img data-img="${pendingImg}" alt="">` : ic('camera')}<input type="file" accept="image/*" hidden data-change="recipe-photo"><span>Own photo</span></label></div>

      <div class="ing-head"><label class="mini-label">Ingredients</label>
        <label class="servings">Makes <input type="number" min="1" step="1" name="servings" value="${draft.servings}" data-ing-serv aria-label="Servings"> serving(s)</label></div>
      <div id="ingBox">${ingBox(D)}</div>
      <div class="ing-search">
        ${ic('search')}<input id="ingQ" placeholder="Add an ingredient: search oats, banana, paneer…" autocomplete="off" aria-label="Search for an ingredient">
        <div id="ingRes" class="ing-res" hidden></div>
      </div>
      <button type="button" class="btn ghost small" data-act="myfood-toggle">${ic('plus')}My own food (from a packet label)</button>
      <div id="myFoodForm" class="myfood-form" hidden>${myFoodFields()}</div>
      ${legacy ? `<label class="mini-label">Old ingredient notes (not counted)</label><textarea name="ingredients" rows="3">${esc(x.ingredients)}</textarea>` : ''}

      <div id="manualNutri" ${draft.ing.length ? 'hidden' : ''}>
        <label class="mini-label">Nutrition per serving <small>(only if you'd rather type it in than add ingredients)</small></label>
        <div class="nutri-inputs">${NUTR.map(([k, label, unit]) => `<label>${label}<span><input type="number" min="0" step="0.1" name="${k}" value="${x[k] ?? ''}" inputmode="decimal">${unit}</span></label>`).join('')}</div>
      </div>
      <div class="two-col">
        <div><label class="mini-label">Time</label><span class="inline-unit"><input type="number" min="0" name="time" value="${x.time ?? ''}" inputmode="numeric"> min</span></div>
        <div></div>
      </div>
      <label class="mini-label">Recipe video link <small>(YouTube plays inside the recipe; Instagram and other links open in a new tab)</small></label>
      <div class="video-field">${ic('play')}<input type="url" name="video" value="${esc(x.video || '')}" placeholder="https://www.youtube.com/watch?v=… or an Instagram reel link" inputmode="url"></div>
      <label class="mini-label">Method (one step per line)</label><textarea name="steps" rows="5">${esc(x.steps || '')}</textarea>
      <footer>${r ? `<button class="btn ghost danger" type="button" data-act="recipe-del" data-rid="${r.id}">${ic('trash')}Delete</button>` : '<span></span>'}
        <button class="btn primary" type="button" data-act="recipe-save">Save recipe</button></footer>
    </form>`;
    fillImages(dlg());
    if (!dlg().open) dlg().showModal();
  }
  const myFoodFields = () => `<p class="hint">Copy the "per 100 g" column from the label. Add a serving size if you usually count in pieces or scoops.</p>
    <input id="mfName" placeholder="Food name, e.g. Amul paneer" aria-label="Food name">
    <div class="nutri-inputs">${NUTR.map(([k, label, unit]) => `<label>${label}<span><input type="number" min="0" step="0.1" id="mf-${k}" inputmode="decimal">${unit}/100 g</span></label>`).join('')}
      <label>1 piece / scoop<span><input type="number" min="0" step="0.1" id="mf-serv" inputmode="decimal">g</span></label></div>
    <button type="button" class="btn primary small" data-act="myfood-save">Save to My foods</button>`;

  function ingBox(D) {
    const t = totalsOf(D, draft.ing);
    const ps = perServing(t, draft.servings);
    const rows = draft.ing.map((row, i) => {
      const f = D.foods[row.fid];
      const g = gramsOf(D, row);
      return `<div class="ing-row" data-row="${i}">
        <input type="number" min="0" step="any" value="${row.amt}" data-ing="${i}" data-f="amt" aria-label="Amount">
        <select data-ing="${i}" data-f="unit" aria-label="Unit">${unitsOf(f).map((u) => `<option ${u === row.unit ? 'selected' : ''}>${esc(u)}</option>`).join('')}</select>
        <span class="ing-name">${esc(f?.name || 'Unknown food')}<small>${esc(typeTag(f))} · <span class="ing-g">${Math.round(g)} g</span></small></span>
        <b class="ing-kcal">${Math.round(((f?.per100.cal || 0) * g) / 100)} kcal</b>
        <button type="button" class="x" data-act="ing-del" data-i="${i}" aria-label="Remove ingredient">×</button>
      </div>`;
    }).join('');
    return `${rows || '<p class="empty small-empty">Search below to add your first ingredient. Nutrition adds itself up.</p>'}
      ${draft.ing.length ? `<div class="ing-total">
        <div><span>Per serving</span><b>${ps.cal} kcal</b><small>P ${ps.protein} g · C ${ps.carbs} g · F ${ps.fat} g · Fibre ${ps.fibre} g · Sugar ${ps.sugar} g</small></div>
        ${draft.servings > 1 ? `<div class="whole"><span>Whole recipe</span><b>${Math.round(t.cal)} kcal</b></div>` : ''}
      </div>${gapNote(D)}` : ''}`;
  }
  function gapNote(D) {
    const gaps = draft.ing.map((row) => D.foods[row.fid]).filter((f) => f?.missing?.length);
    if (!gaps.length) return '';
    const what = [...new Set(gaps.flatMap((f) => f.missing))].map((k) => NAMES[k]).join(' and ');
    return `<p class="gap-note">${ic('bulb')}<span>The database has no ${what} figure for ${gaps.map((f) => `<b>${esc(f.name)}</b>`).join(', ')}, so the total may be a little low. Swap it for a similar food without the "no data" tag for a fuller count.</span></p>`;
  }
  async function redrawIng() {
    const D = await loadMeals();
    const box = $('#ingBox');
    if (box) box.innerHTML = ingBox(D);
    const man = $('#manualNutri');
    if (man) man.hidden = draft.ing.length > 0;
  }

  // Typing an amount or switching the unit updates the numbers straight away.
  document.addEventListener('input', async (e) => {
    const el = e.target;
    if (!draft || !el.closest?.('.recipe-form')) return;
    if (el.dataset.ing !== undefined) {
      draft.ing[el.dataset.ing][el.dataset.f] = el.dataset.f === 'amt' ? el.value : el.value;
      const D = await loadMeals();
      const row = draft.ing[el.dataset.ing];
      const g = gramsOf(D, row);
      const rowEl = el.closest('.ing-row');
      rowEl.querySelector('.ing-g').textContent = `${Math.round(g)} g`;
      rowEl.querySelector('.ing-kcal').textContent = `${Math.round(((D.foods[row.fid]?.per100.cal || 0) * g) / 100)} kcal`;
      const tot = $('.ing-total');
      if (tot) { const tmp = document.createElement('div'); tmp.innerHTML = ingBox(D); tot.replaceWith(tmp.querySelector('.ing-total')); }
    } else if (el.hasAttribute('data-ing-serv')) {
      draft.servings = Math.max(1, Number(el.value) || 1);
      redrawIng();
    } else if (el.id === 'ingQ') {
      clearTimeout(searchTimer);
      const q = el.value.trim();
      const res = $('#ingRes');
      if (q.length < 2) { res.hidden = true; return; }
      searchTimer = setTimeout(() => runSearch(q), 380);
    }
  });
  let searchTimer;
  async function runSearch(q) {
    const res = $('#ingRes');
    const D = await loadMeals();
    const mine = Object.values(D.foods).filter((f) => f.name.toLowerCase().includes(q.toLowerCase())).slice(0, 6);
    const line = (f, src, i) => `<button type="button" class="ing-opt" data-act="ing-pick" data-src="${src}" data-i="${i}">
      <b>${esc(f.name)}</b><small><i class="tag ${src === 'mine' ? 'mine' : (f.type || '').replace(/\W/g, '')}">${esc(typeTag(f))}</i>${Math.round(f.per100.cal)} kcal · P ${+f.per100.protein.toFixed(1)} g · Fibre ${(f.missing || []).includes('fibre') ? '?' : `${+f.per100.fibre.toFixed(1)} g`} <em>per 100 g</em>${gapTag(f)}</small></button>`;
    res.hidden = false;
    res.innerHTML = `${mine.length ? `<p class="res-h">My foods</p>${mine.map((f, i) => line(f, 'mine', i)).join('')}` : ''}<p class="res-h">Searching the food database…</p>`;
    lastResults = { mine, usda: [] };
    try {
      const list = await searchFoods(q);
      if ($('#ingQ')?.value.trim() !== q) return;
      lastResults.usda = list;
      res.innerHTML = `${mine.length ? `<p class="res-h">My foods</p>${mine.map((f, i) => line(f, 'mine', i)).join('')}` : ''}
        <p class="res-h">Food database <small>(generic foods first, then dishes, then brands)</small></p>
        ${list.map((f, i) => line(f, 'usda', i)).join('') || '<p class="empty">Nothing found. Try a simpler word, or add it as your own food.</p>'}`;
    } catch (err) {
      res.innerHTML += `<p class="empty">${esc(err.message)}</p>`;
    }
  }
  ACT['ing-pick'] = async (el) => {
    const D = await loadMeals();
    const src = el.dataset.src;
    const f = lastResults[src][Number(el.dataset.i)];
    let fid = f.id;
    if (src === 'usda') {
      fid = `usda-${f.fdcId}`;
      if (!D.foods[fid]) {
        el.classList.add('loading');
        const portions = f.type === 'Branded' ? [] : await portionsFor(f.fdcId);
        if (f.serving) portions.unshift(f.serving);
        D.foods[fid] = { id: fid, src: 'usda', fdcId: f.fdcId, name: f.name, type: f.type, brand: f.brand, per100: { ...f.per100 }, missing: f.missing || [], portions };
        save(KEY);
      }
    }
    draft.ing.push({ fid, amt: 100, unit: 'g' });
    $('#ingQ').value = '';
    $('#ingRes').hidden = true;
    await redrawIng();
    const rows = $$('.ing-row');
    rows.at(-1)?.animate([{ transform: 'translateY(-8px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 250);
    rows.at(-1)?.querySelector('input')?.select();
  };
  ACT['ing-del'] = (el) => { draft.ing.splice(Number(el.dataset.i), 1); redrawIng(); };
  ACT['myfood-toggle'] = () => { const f = $('#myFoodForm'); f.hidden = !f.hidden; if (!f.hidden) $('#mfName').focus(); };
  ACT['myfood-save'] = async () => {
    const name = $('#mfName').value.trim();
    if (!name) { toast('Give the food a name.'); $('#mfName').focus(); return; }
    const D = await loadMeals();
    const fid = `mine-${newId()}`;
    const per100 = Object.fromEntries(NUTR.map(([k]) => [k, Number($(`#mf-${k}`).value) || 0]));
    const serv = Number($('#mf-serv').value);
    D.foods[fid] = { id: fid, src: 'mine', name, per100, portions: serv ? [{ label: '1 piece', g: serv }, { label: '1 scoop', g: serv }] : [] };
    save(KEY);
    if (!draft) { toast(`${name} saved to My foods.`); ACT.myfoods(); return; }
    draft.ing.push({ fid, amt: serv ? 1 : 100, unit: serv ? '1 piece' : 'g' });
    await redrawIng();
    $('#myFoodForm').innerHTML = myFoodFields();
    $('#myFoodForm').hidden = true;
    toast(`${name} saved to My foods.`);
  };
  ACT['recipe-photo'] = async (el) => {
    const f = el.files[0];
    if (!f) return;
    const { id } = await saveImage(f, 900);
    pendingImg = id;
    const box = el.closest('.own-photo');
    box.innerHTML = `<img data-img="${id}" alt=""><input type="file" accept="image/*" hidden data-change="recipe-photo"><span>Own photo</span>`;
    $$('.theme-pick input[type=radio]').forEach((x) => { x.checked = false; });
    fillImages(box);
  };
  ACT['recipe-save'] = async () => {
    const form = $('.recipe-form');
    const fd = new FormData(form);
    const name = String(fd.get('name') || '').trim();
    if (!name) { toast('Give the recipe a name.'); form.name.focus(); return; }
    const videoIn = String(fd.get('video') || '').trim();
    if (videoIn && !safeUrl(videoIn)) { toast('The video link should start with https://'); form.video.focus(); return; }
    const D = await loadMeals();
    const rid = form.dataset.rid;
    const theme = fd.get('theme');
    const ing = draft.ing.filter((row) => D.foods[row.fid]);
    const servings = Math.max(1, Number(fd.get('servings')) || 1);
    const nutrition = ing.length ? perServing(totalsOf(D, ing), servings) : Object.fromEntries(NUTR.map(([k]) => [k, Number(fd.get(k)) || 0]));
    const data = {
      name, slots: fd.getAll('slots'), theme: theme || 'lettuce', img: theme ? null : pendingImg,
      time: Number(fd.get('time')) || '', steps: String(fd.get('steps') || ''), ing, servings,
      video: safeUrl(String(fd.get('video') || '').trim()),
      ingredients: ing.length ? ingText(D, ing) : String(fd.get('ingredients') || recipeOf(D, rid)?.ingredients || ''),
      ...nutrition,
    };
    if (rid) Object.assign(recipeOf(D, rid), data, { sample: false });
    else D.recipes.unshift({ id: newId(), ...data });
    save(KEY);
    draft = null;
    dlg().close();
    toast(rid ? 'Recipe updated.' : 'Recipe added to your box.');
    rerender();
  };

  // ---------- My foods: everything you've looked up or added ----------
  ACT.myfoods = async () => {
    const D = await loadMeals();
    const foods = Object.values(D.foods).sort((a, b) => a.name.localeCompare(b.name));
    draft = null;
    dlg().innerHTML = `<div class="dlg-body myfoods">
      <header><h2>My foods</h2><button class="x big" type="button" data-act="dlg-close" aria-label="Close">${ic('x')}</button></header>
      <p class="hint">Foods you've used in recipes, plus your own from packet labels. Values are per 100 g.</p>
      <div class="mf-list">${foods.map((f) => `<div class="mf-row"><div><b>${esc(f.name)}</b><small><i class="tag ${f.src === 'mine' ? 'mine' : (f.type || '').replace(/\W/g, '')}">${esc(typeTag(f))}</i>${gapTag(f)}</small></div>
        <span>${Math.round(f.per100.cal)} kcal · P ${+f.per100.protein.toFixed(1)} · C ${+f.per100.carbs.toFixed(1)} · F ${+f.per100.fat.toFixed(1)} · Fibre ${+f.per100.fibre.toFixed(1)}</span>
        <button class="x" data-act="myfood-del" data-fid="${f.id}" aria-label="Remove">×</button></div>`).join('') || '<p class="empty">Nothing yet. Add ingredients to a recipe, or add your own food below.</p>'}</div>
      <h4 class="label-accent">Add my own food</h4>
      <div id="myFoodForm" class="myfood-form">${myFoodFields()}</div>
    </div>`;
    if (!dlg().open) dlg().showModal();
  };
  ACT['myfood-del'] = async (el) => {
    const D = await loadMeals();
    const used = D.recipes.filter((r) => r.ing?.some((x) => x.fid === el.dataset.fid));
    if (used.length && !confirm(`${used.length} recipe(s) use this food. Remove it from them too?`)) return;
    used.forEach((r) => { r.ing = r.ing.filter((x) => x.fid !== el.dataset.fid); });
    delete D.foods[el.dataset.fid];
    used.forEach((r) => Object.assign(r, perServing(totalsOf(D, r.ing), r.servings), { ingredients: ingText(D, r.ing) }));
    save(KEY);
    ACT.myfoods();
    rerender();
  };
  ACT['recipe-del'] = async (el) => {
    if (!confirm('Delete this recipe? It will also be removed from your meal plan.')) return;
    const D = await loadMeals();
    const r = recipeOf(D, el.dataset.rid);
    D.recipes = D.recipes.filter((x) => x.id !== r.id);
    Object.values(D.plan).forEach((day) => SLOTS.forEach(([s]) => { if (day[s]) day[s] = day[s].filter((id) => id !== r.id); }));
    if (r.img) { cache.delete(`img-${r.img}`); store.remove(`img-${r.img}`).catch(console.error); }
    save(KEY);
    dlg().close();
    rerender();
  };

  // ---------- today's meals on the daily page ----------
  HOOKS.day.push(async (d) => {
    const D = await loadMeals();
    const di = iso(d);
    const tot = sumDay(D, di);
    const T = D.targets;
    return `<div class="sheet home-card card-meals">
      <h3>${ic('bowl')}Meals</h3>
      <ul class="meal-today">${SLOTS.map(([s, label]) => `<li><span>${label}</span>${(D.plan[di]?.[s] || []).map((rid) => recipeOf(D, rid)).filter(Boolean).map((r) => `<button class="mt-chip" data-act="recipe-view" data-rid="${r.id}">${thumb(r)}${esc(r.name)}</button>`).join('') || '<em>–</em>'}</li>`).join('')}</ul>
      <div class="meal-sum"><div class="kcal-bar"><i style="width:${Math.min(100, (tot.cal / (T.cal || 1)) * 100)}%"></i></div>
        <span><b>${tot.cal}</b>/${T.cal} kcal · ${tot.protein} g protein · ${tot.fibre} g fibre</span></div>
      <a class="card-link" href="#/meals/${iso(weekStartOf(d))}">${ic('bowl')}Plan meals</a>
    </div>`;
  });
}
