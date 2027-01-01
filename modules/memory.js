// Memory pages: photo of the month, moments, people & places, thank-you letters.
export default function memory(ctx) {
  const { ROUTES, ACT, MONTHS, $, $$, esc, ic, newId, load, save, store, cache, inp, area, pageHead, toast, rerender, saveImage, plannerToday } = ctx;
  const key = () => `memory-${ctx.S.year}`;
  const loadM = () => load(key(), { photos: {}, moments: [], people: [], places: [], letters: [] });
  const PALETTE = ['#D6246E', '#E8891C', '#2E7D4F', '#2346A0', '#8E5BB5', '#B3243B'];
  const dropImg = (id) => { if (id) { cache.delete(`img-${id}`); store.remove(`img-${id}`).catch(console.error); } };

  // ---------- photo of the month: polaroids on a string ----------
  ROUTES.photos = async () => {
    const k = key();
    const M = await loadM();
    const cur = plannerToday().getMonth();
    return {
      html: `${pageHead('one favourite moment, every month', 'Photo of the month')}
      <div class="string-gallery">
        <svg class="string" viewBox="0 0 1000 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 10 Q250 55 500 20 T1000 15" fill="none" stroke="#8a6f77" stroke-width="2"/></svg>
        ${MONTHS.map((n, m) => { const p = M.photos[m] || {}; return `<figure class="polaroid ${p.img ? 'has' : ''} ${m === cur ? 'now' : ''}" style="--r:${((m * 37) % 11) - 5}deg;--d:${m * 50}ms">
          <span class="peg" aria-hidden="true"></span>
          <label class="pol-img">${p.img ? `<img data-img="${p.img}" alt="${esc(p.caption || n)}">` : `<span>${ic('camera')}add a photo for ${n}</span>`}
            <input type="file" accept="image/*" hidden data-change="photo-month" data-m="${m}"></label>
          <figcaption><b>${n}</b>${inp(k, M, `photos.${m}.caption`, 'placeholder="what was happening…" aria-label="Caption"')}</figcaption>
          ${p.img ? `<button class="x" data-act="photo-month-del" data-m="${m}" aria-label="Remove photo">×</button>` : ''}
        </figure>`; }).join('')}
      </div>`,
    };
  };
  ACT['photo-month'] = async (el) => {
    const f = el.files[0]; if (!f) return;
    const M = await loadM();
    const m = el.dataset.m;
    const { id } = await saveImage(f, 900);
    dropImg(M.photos[m]?.img);
    M.photos[m] = { ...(M.photos[m] || {}), img: id };
    save(key());
    await rerender();
    $$('.polaroid')[m]?.animate([{ transform: 'translateY(-60px) rotate(20deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 600, easing: 'cubic-bezier(.2,.8,.3,1.2)' });
  };
  ACT['photo-month-del'] = async (el) => { const M = await loadM(); dropImg(M.photos[el.dataset.m]?.img); M.photos[el.dataset.m].img = null; save(key()); rerender(); };

  // ---------- moments: a timeline of little memories ----------
  ROUTES.moments = async () => {
    const M = await loadM();
    const sorted = [...M.moments].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    return {
      html: `${pageHead('so you never forget the good bits', 'Moments')}
      <div class="sheet moment-new">
        <h3 class="section-h">Save a moment</h3>
        <div class="mn-row"><input type="date" id="mDate" value="${new Date().toISOString().slice(0, 10)}" aria-label="Date">
          <input id="mText" placeholder="Laughed so hard at dinner that…" data-enter="moment-add" aria-label="What happened">
          <label class="btn ghost">${ic('camera')}<span id="mPhotoLbl">Photo</span><input type="file" accept="image/*" hidden id="mPhoto" data-change="moment-photo"></label>
          <button class="btn primary" data-act="moment-add">Save</button></div>
      </div>
      <ol class="timeline">${sorted.map((x, i) => `<li style="--c:${PALETTE[i % PALETTE.length]};--i:${i}">
        <span class="tl-dot"></span>
        <div class="tl-card ${x.img ? 'with-img' : ''}">${x.img ? `<img data-img="${x.img}" alt="">` : ''}
          <div><time>${x.date ? new Date(`${x.date}T00:00`).toLocaleDateString('hi-IN-u-nu-latn', { day: 'numeric', month: 'long' }) : ''}</time><p>${esc(x.t)}</p></div>
          <button class="x" data-act="moment-del" data-id="${x.id}" aria-label="Remove">×</button></div></li>`).join('') || '<li class="empty">Your timeline starts with the first moment you save.</li>'}</ol>`,
    };
  };
  let momentPhoto = null;
  ACT['moment-photo'] = async (el) => { const f = el.files[0]; if (!f) return; momentPhoto = (await saveImage(f, 900)).id; $('#mPhotoLbl').textContent = 'Photo added'; };
  ACT['moment-add'] = async () => {
    const t = $('#mText').value.trim();
    if (!t) { toast('Write what happened first.'); $('#mText').focus(); return; }
    const M = await loadM();
    M.moments.push({ id: newId(), date: $('#mDate').value, t, img: momentPhoto });
    momentPhoto = null;
    save(key());
    await rerender('#mText');
    $('.timeline li')?.animate([{ transform: 'translateX(-30px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 400);
  };
  ACT['moment-del'] = async (el) => {
    if (!confirm('Remove this moment?')) return;
    const M = await loadM(); const x = M.moments.find((m) => m.id === el.dataset.id); dropImg(x?.img);
    M.moments = M.moments.filter((m) => m.id !== el.dataset.id); save(key()); rerender();
  };

  // ---------- people & places ----------
  ROUTES.people = async () => {
    const k = key();
    const M = await loadM();
    return {
      html: `${pageHead('who and where made this year', 'People & places')}
      <div class="spread">
        <div class="page"><h3 class="section-h">${ic('people')}People who made my year</h3>
          <div class="people-grid">${M.people.map((p, i) => `<div class="person" style="--c:${PALETTE[i % PALETTE.length]}">
            <span class="avatar">${esc((p.name || '?').trim()[0] || '?').toUpperCase()}</span>
            ${inp(k, M, `people.${i}.name`, 'class="p-name" aria-label="Name"')}
            ${inp(k, M, `people.${i}.why`, 'class="p-why" placeholder="because…" aria-label="Why"')}
            <button class="x" data-act="person-del" data-i="${i}" aria-label="Remove">×</button></div>`).join('')}</div>
          <input class="add-line" id="addPerson" placeholder="+ add a person" data-enter="person-add" aria-label="Add a person"></div>
        <div class="page"><h3 class="section-h">${ic('pin')}Places I went</h3>
          <ul class="place-list">${M.places.map((p, i) => `<li style="--c:${PALETTE[(i + 2) % PALETTE.length]}">${ic('pin')}<div>${inp(k, M, `places.${i}.name`, 'class="p-name" aria-label="Place"')}${inp(k, M, `places.${i}.note`, 'class="p-why" placeholder="what I loved there…" aria-label="Note"')}</div><button class="x" data-act="place-del" data-i="${i}" aria-label="Remove">×</button></li>`).join('')}</ul>
          <input class="add-line" id="addPlace" placeholder="+ add a place" data-enter="place-add" aria-label="Add a place"></div>
      </div>`,
    };
  };
  ACT['person-add'] = async (el) => { const t = el.value.trim(); if (!t) return; const M = await loadM(); M.people.push({ id: newId(), name: t, why: '' }); save(key()); rerender('#addPerson'); };
  ACT['person-del'] = async (el) => { const M = await loadM(); M.people.splice(el.dataset.i, 1); save(key()); rerender(); };
  ACT['place-add'] = async (el) => { const t = el.value.trim(); if (!t) return; const M = await loadM(); M.places.push({ id: newId(), name: t, note: '' }); save(key()); rerender('#addPlace'); };
  ACT['place-del'] = async (el) => { const M = await loadM(); M.places.splice(el.dataset.i, 1); save(key()); rerender(); };

  // ---------- thank-you letters ----------
  ROUTES.letters = async () => {
    const k = key();
    const M = await loadM();
    return {
      html: `${pageHead('to the people who deserve to hear it', 'Thank-you letters')}
      <div class="letters-grid">${M.letters.map((l, i) => `<div class="mini-letter" style="--c:${PALETTE[i % PALETTE.length]};--r:${((i * 5) % 7) - 3}deg">
        <div class="ml-head">Dear ${inp(k, M, `letters.${i}.to`, 'class="ml-to" placeholder="name" aria-label="To"')}</div>
        ${area(k, M, `letters.${i}.text`, 'class="lined" rows="6" placeholder="Thank you for…" aria-label="Letter"')}
        <div class="ml-foot"><label class="sent">${ctx.chk(k, M, `letters.${i}.sent`)}<span>sent it</span></label><button class="x" data-act="letter-del" data-i="${i}" aria-label="Remove">×</button></div>
      </div>`).join('')}
        <button class="mini-letter new" data-act="letter-add">${ic('envelope')}<span>Write a new letter</span></button></div>`,
    };
  };
  ACT['letter-add'] = async () => { const M = await loadM(); M.letters.push({ id: newId(), to: '', text: '', sent: false }); save(key()); await rerender(); $$('.ml-to').at(-1)?.focus(); };
  ACT['letter-del'] = async (el) => { if (!confirm('Delete this letter?')) return; const M = await loadM(); M.letters.splice(el.dataset.i, 1); save(key()); rerender(); };
}
