// People (admin only): who may sign in. Each person gets their own, separate planner.
// The admin manages the list but can't open anyone else's planner (Firestore rules block it).
export default function admin(ctx) {
  const { ROUTES, ACT, esc, ic, pageHead, toast, rerender, access, normEmail } = ctx;
  const when = (t) => (t ? new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '');

  ROUTES.members = async () => {
    if (!ctx.isAdmin) { location.hash = '#/day'; return { title: '', html: '' }; }
    let people = [];
    let failed = false;
    try { people = (await access.list()).sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0)); } catch (err) { console.error(err); failed = true; }
    const me = ctx.DEMO ? 'you (demo)' : ctx.user.email;
    return {
      title: 'People',
      decor: null,
      html: `${pageHead('invite-only', 'People')}
      <div class="sheet members">
        <p class="members-intro">${ic('lock')}<span>Only the people on this list can sign in. Each person gets their own empty planner. Nobody can see anyone else's planner, including you.</span></p>
        <div class="member-add">
          <input type="email" id="mEmail" placeholder="their Google email" autocomplete="off" data-enter="member-add" aria-label="Email">
          <input id="mName" placeholder="name (optional)" data-enter="member-add" aria-label="Name">
          <button class="btn primary" data-act="member-add">${ic('plus')}Add</button>
        </div>
        ${failed ? '<p class="empty">Could not load the list. Check your connection.</p>' : ''}
        <ul class="member-list">
          <li class="me"><span class="m-av">${ic('star')}</span><span class="m-who"><b>${esc(me)}</b><small>Admin</small></span></li>
          ${people.map((x) => `<li><span class="m-av">${esc((x.name || x.email)[0].toUpperCase())}</span>
            <span class="m-who"><b>${esc(x.name || x.email)}</b><small>${x.name ? `${esc(x.email)} · ` : ''}${x.lastSeen ? `last opened ${when(x.lastSeen)}` : `invited ${when(x.addedAt)}, hasn't signed in yet`}</small></span>
            <button class="btn ghost small" data-act="member-remove" data-email="${esc(x.email)}">Remove</button></li>`).join('')}
        </ul>
        ${people.length ? '' : '<p class="hint">No one else yet. Add someone\'s Google email above, then send them the planner link.</p>'}
        <p class="hint">Removing someone stops them signing in. Their planner stays saved, so adding them back gives it back to them.</p>
      </div>`,
    };
  };

  ACT['member-add'] = async () => {
    const email = normEmail(document.getElementById('mEmail').value);
    const name = document.getElementById('mName').value;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { toast('That doesn\'t look like an email address.'); return; }
    try { await access.add(email, name); } catch (err) { console.error(err); toast('Could not add them. Check your connection.'); return; }
    toast(`${email} can now sign in.`);
    rerender('#mEmail');
  };
  ACT['member-remove'] = async (el) => {
    const { email } = el.dataset;
    if (!confirm(`Remove ${email}? They won't be able to sign in any more. Their planner stays saved.`)) return;
    try { await access.remove(email); } catch (err) { console.error(err); toast('Could not remove them. Check your connection.'); return; }
    toast(`${email} removed.`);
    rerender();
  };
}
