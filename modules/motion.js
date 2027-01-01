// Motion layer: scroll reveals, a chapter "curtain" between sections, a reading-progress line,
// card tilt with a spotlight, a soft cursor follower and magnetic buttons.
// Everything decorative is skipped when the device asks for reduced motion, and the
// pointer effects only run on a real mouse (never on touch screens).
export default function motion(ctx) {
  const { $, $$, CHAPTERS } = ctx;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const mouse = matchMedia('(hover: hover) and (pointer: fine)');
  const view = $('#view');

  // ---------- reading progress line under the top bar ----------
  const bar = document.createElement('div');
  bar.className = 'scroll-line';
  bar.setAttribute('aria-hidden', 'true');
  $('.topbar')?.append(bar);
  let ticking = false;
  const progress = () => {
    ticking = false;
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 40 ? Math.min(1, scrollY / max) : 0})`;
    document.body.classList.toggle('scrolled', scrollY > 24);
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(progress); } }, { passive: true });
  addEventListener('resize', progress);

  // ---------- scroll reveals ----------
  const REVEAL = '.home-card, .sheet, .spread, .mini-month, .goal, .tile, .polaroid, .tl-card, .award, .wrap-stat, .recipe-card, .cafe-card';
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      const el = en.target;
      io.unobserve(el);
      el.style.setProperty('--rd', `${(Number(el.dataset.rvi) % 4) * 70}ms`);
      el.classList.add('rv-in');
      el.addEventListener('transitionend', () => { el.classList.remove('rv', 'rv-in'); el.style.removeProperty('--rd'); }, { once: true });
      setTimeout(() => el.classList.remove('rv', 'rv-in'), 1600);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }) : null;
  let revealedFor = '';
  const setupReveal = () => {
    if (!io || calm.matches) return;
    // Only when arriving on a page. A redraw of the same page (ticking a box, picking a day) stays still.
    if (location.hash === revealedFor) return;
    revealedFor = location.hash;
    let n = 0;
    $$(REVEAL, view).forEach((el) => {
      if (el.parentElement.closest('.rv') || el.closest('dialog')) return;
      const r = el.getBoundingClientRect();
      if (r.top < innerHeight * 0.92) return; // already on screen: the page transition handles it
      el.classList.add('rv');
      el.dataset.rvi = n++;
      io.observe(el);
    });
  };

  // ---------- chapter curtain ----------
  const curtain = document.createElement('div');
  curtain.className = 'curtain';
  curtain.setAttribute('aria-hidden', 'true');
  curtain.innerHTML = '<div class="curtain-band"></div><div class="curtain-in"><b class="hi" lang="hi"></b><span></span><small></small></div>';
  document.body.append(curtain);
  let lastCh = null;
  const playCurtain = (id) => {
    const ch = CHAPTERS.find((c) => c.id === id);
    if (!ch || calm.matches || /^#\/(meals|letter|wishlist)/.test(location.hash)) return; // Meals, the letter and the wishlist have their own opening animations
    curtain.style.setProperty('--cc', ch.color);
    curtain.querySelector('.curtain-band').className = `curtain-band pat-${ch.pat}`;
    curtain.querySelector('b').textContent = ch.hi;
    curtain.querySelector('span').textContent = ch.name;
    curtain.querySelector('small').textContent = ch.en;
    curtain.getAnimations().forEach((a) => a.cancel());
    curtain.animate([
      { clipPath: 'inset(0 0 0 0)', visibility: 'visible' },
      { clipPath: 'inset(0 0 0 0)', offset: 0.35 },
      { clipPath: 'inset(0 0 100% 0)', visibility: 'visible' },
    ], { duration: 900, easing: 'cubic-bezier(.7, 0, .2, 1)' });
    curtain.querySelector('.curtain-in').animate([
      { transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(0)', opacity: 1, offset: 0.3 }, { transform: 'translateY(-60px)', opacity: 0 },
    ], { duration: 900, easing: 'cubic-bezier(.7, 0, .2, 1)' });
  };
  new MutationObserver(() => {
    const id = document.body.dataset.ch || null;
    if (id && lastCh !== null && id !== lastCh && !document.body.classList.contains('on-cover')) playCurtain(id);
    if (id || lastCh === null) lastCh = id || '';
  }).observe(document.body, { attributes: true, attributeFilter: ['data-ch'] });

  // ---------- after every page draw ----------
  new MutationObserver(() => {
    requestAnimationFrame(() => { setupReveal(); progress(); });
  }).observe(view, { childList: true });

  // ---------- mouse-only touches ----------
  // Tilt + spotlight on tiles and chapter cards.
  const TILT = '.tile, .ch-card';
  view.addEventListener('pointermove', (e) => {
    if (!mouse.matches || calm.matches) return;
    const el = e.target.closest(TILT);
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    el.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
    el.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
    el.style.setProperty('--ry', `${((x - 0.5) * 9).toFixed(2)}deg`);
    el.style.setProperty('--rx', `${((0.5 - y) * 7).toFixed(2)}deg`);
    el.classList.add('tilting');
  });
  view.addEventListener('pointerout', (e) => {
    const el = e.target.closest(TILT);
    if (!el || el.contains(e.relatedTarget)) return;
    el.classList.remove('tilting');
    ['--rx', '--ry'].forEach((p) => el.style.removeProperty(p));
  });

  // Magnetic main buttons.
  document.addEventListener('pointermove', (e) => {
    if (!mouse.matches || calm.matches) return;
    const b = e.target.closest?.('.btn.primary');
    if (!b) return;
    const r = b.getBoundingClientRect();
    b.style.translate = `${((e.clientX - r.left - r.width / 2) * 0.18).toFixed(1)}px ${((e.clientY - r.top - r.height / 2) * 0.28).toFixed(1)}px`;
  });
  document.addEventListener('pointerout', (e) => {
    const b = e.target.closest?.('.btn.primary');
    if (b && !b.contains(e.relatedTarget)) b.style.translate = '';
  });

  // Cursor follower: a soft ring that trails the real cursor and grows over things you can click.
  // The normal cursor always stays visible; this only decorates it.
  const ring = document.createElement('div');
  ring.className = 'cursor-ring';
  ring.setAttribute('aria-hidden', 'true');
  ring.innerHTML = '<span></span>';
  document.body.append(ring);
  let tx = -100, ty = -100, cx = -100, cy = -100, raf = 0;
  const loop = () => {
    cx += (tx - cx) * 0.2; cy += (ty - cy) * 0.2;
    ring.style.transform = `translate(${cx.toFixed(1)}px, ${cy.toFixed(1)}px)`;
    raf = Math.abs(tx - cx) + Math.abs(ty - cy) > 0.3 ? requestAnimationFrame(loop) : 0;
  };
  document.addEventListener('pointermove', (e) => {
    if (!mouse.matches || calm.matches || e.pointerType !== 'mouse') { ring.classList.remove('show'); return; }
    tx = e.clientX; ty = e.clientY;
    ring.classList.add('show');
    const t = e.target;
    const typing = t.closest?.('input:not([type=checkbox]):not([type=range]):not([type=file]), textarea, select, [contenteditable]');
    const big = t.closest?.('.tile, .ch-card');
    const hot = t.closest?.('a, button, label, [data-act], summary, input[type=checkbox], input[type=range]');
    ring.classList.toggle('typing', !!typing);
    ring.classList.toggle('big', !typing && !!big);
    ring.classList.toggle('hot', !typing && !big && !!hot);
    ring.querySelector('span').textContent = !typing && big ? 'open' : '';
    if (!raf) raf = requestAnimationFrame(loop);
  });
  document.addEventListener('pointerleave', () => ring.classList.remove('show'));
  document.addEventListener('pointerdown', () => ring.classList.add('press'));
  document.addEventListener('pointerup', () => ring.classList.remove('press'));
}
