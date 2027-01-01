// Drag a task onto an hour of the day's schedule. The task keeps its place in the list and remembers its hour (`at`),
// so ticking, renaming or removing it anywhere changes it everywhere.
export default (ctx) => {
  const { ACT, $, $$, esc, ic, save, cache, rerender, toast, fmtHour, HOURS } = ctx;
  const listOf = (d) => cache.get(d.k)?.daily?.[d.iso]?.todos || [];
  const ref = (k, di, i) => `data-k="${k}" data-iso="${di}" data-i="${i}"`;

  ctx.taskGrip = (k, di, i, t) => `<button class="task-grip" data-act="sched-pick" ${ref(k, di, i)} title="Drag to the schedule, or tap to pick an hour" aria-label="Put ${esc(t.t)} on the schedule">${ic('grip')}</button>`;
  ctx.slotTasks = (k, di, todos, hh) => todos.map((t, i) => (t.at === hh && !t.moved && !t.dropped && String(t.t || '').trim()
    ? `<div class="sched-chip ${t.done ? 'done' : ''}" data-task ${ref(k, di, i)}>${ctx.taskGrip(k, di, i, t)}<button class="sc-tick" data-act="sched-done" ${ref(k, di, i)} aria-label="Done: ${esc(t.t)}">${ic('check')}</button><b>${esc(t.t)}</b><button class="x" data-act="sched-off" ${ref(k, di, i)} aria-label="Take ${esc(t.t)} off the schedule">×</button></div>` : '')).join('');
  // Keep the schedule in step while a task is ticked or renamed in the list.
  ctx.syncChips = () => $$('.sched-chip').forEach((c) => {
    const t = listOf(c.dataset)[c.dataset.i];
    if (!t) return;
    c.classList.toggle('done', !!t.done);
    $('b', c).textContent = t.t;
  });

  const place = async (d, hh) => {
    const t = listOf(d)[d.i];
    if (!t || (t.at || '') === hh) return;
    if (hh) t.at = hh; else delete t.at;
    save(d.k);
    await rerender();
    toast(hh ? `Planned for ${fmtHour(Number(hh))}.` : 'Taken off the schedule.');
  };

  let dragged = false; // a drag just ended: ignore the click that follows it
  Object.assign(ACT, {
    'sched-pick'(el) {
      if (dragged) return;
      const t = listOf(el.dataset)[el.dataset.i];
      if (!t) return;
      const dlg = $('#dlg');
      dlg.innerHTML = `<div class="dlg-body"><header><h2>What time?</h2><button class="x big" type="button" data-act="dlg-close" aria-label="Close">${ic('x')}</button></header>
        <p class="sched-what">${esc(t.t)}</p>
        <div class="sched-hours">${HOURS.map((h) => { const hh = String(h).padStart(2, '0'); return `<button class="${t.at === hh ? 'on' : ''}" data-act="sched-set" data-hour="${hh}" ${ref(el.dataset.k, el.dataset.iso, el.dataset.i)}>${fmtHour(h)}</button>`; }).join('')}</div>
        ${t.at ? `<button class="btn ghost" data-act="sched-set" data-hour="" ${ref(el.dataset.k, el.dataset.iso, el.dataset.i)}>Take it off the schedule</button>` : ''}</div>`;
      if (!dlg.open) dlg.showModal();
    },
    'sched-set'(el) { $('#dlg').close(); return place(el.dataset, el.dataset.hour); },
    'sched-off'(el) { return place(el.dataset, ''); },
    async 'sched-done'(el) {
      const t = listOf(el.dataset)[el.dataset.i];
      if (!t) return;
      t.done = !t.done; save(el.dataset.k); await rerender();
    },
  });

  // ---------- dragging ----------
  let g = null; // { row, sx, sy, x, y, on, ghost, slot, raf }
  const end = () => {
    if (!g) return;
    cancelAnimationFrame(g.raf);
    g.ghost?.remove();
    g.row.classList.remove('sched-lift');
    g.slot?.classList.remove('over');
    document.body.classList.remove('sched-dragging');
    g = null;
  };
  const aim = () => {
    const at = document.elementFromPoint(g.x, g.y);
    const slot = at?.closest('.slot[data-hour]') || null;
    if (slot !== g.slot) { g.slot?.classList.remove('over'); slot?.classList.add('over'); g.slot = slot; }
    g.back = !slot && g.row.matches('.sched-chip') && !!at?.closest('.ds-left');
    g.ghost.style.transform = `translate(${g.x + 12}px, ${g.y - 18}px) rotate(-2deg)`;
  };
  // Scroll the page when the task is held near the top or bottom edge.
  const roll = () => {
    if (!g?.on) return;
    const low = innerHeight - 130, high = 120;
    const v = g.y > low ? (g.y - low) / 7 : g.y < high ? (g.y - high) / 7 : 0;
    if (v) { scrollBy({ top: Math.max(-16, Math.min(16, v)), behavior: 'instant' }); aim(); }
    g.raf = requestAnimationFrame(roll);
  };
  const lift = () => {
    const t = listOf(g.row.dataset)[g.row.dataset.i];
    if (!t || !String(t.t || '').trim()) { end(); return; }
    g.on = true;
    document.activeElement?.blur?.();
    getSelection()?.removeAllRanges();
    g.ghost = Object.assign(document.createElement('div'), { className: 'sched-ghost', textContent: t.t });
    document.body.append(g.ghost);
    document.body.classList.add('sched-dragging');
    g.row.classList.add('sched-lift');
    g.raf = requestAnimationFrame(roll);
  };
  document.addEventListener('pointerdown', (e) => {
    dragged = false;
    if (e.button || g) return;
    const row = e.target.closest('.day-sheet [data-task]');
    if (!row) return;
    const grip = e.target.closest('.task-grip');
    // With a mouse the whole row can be dragged, unless its text is being edited. With a finger, only the handle.
    if (!grip && (e.pointerType !== 'mouse' || e.target.closest('button, [type=checkbox]') || e.target === document.activeElement)) return;
    g = { row, id: e.pointerId, sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY };
  });
  document.addEventListener('pointermove', (e) => {
    if (!g || e.pointerId !== g.id) return;
    g.x = e.clientX; g.y = e.clientY;
    if (!g.on && Math.hypot(g.x - g.sx, g.y - g.sy) > 6) lift();
    if (g?.on) { e.preventDefault(); aim(); }
  });
  document.addEventListener('pointerup', (e) => {
    if (!g || e.pointerId !== g.id) return;
    const { on, slot, back, row } = g;
    const d = { ...row.dataset };
    end();
    if (!on) return;
    dragged = true;
    setTimeout(() => { dragged = false; }, 60);
    if (slot) place(d, slot.dataset.hour); else if (back) place(d, '');
  });
  document.addEventListener('pointercancel', end);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && g?.on) end(); });
  document.addEventListener('selectstart', (e) => { if (g?.on) e.preventDefault(); });
  document.addEventListener('dragstart', (e) => { if (g) e.preventDefault(); });
};
