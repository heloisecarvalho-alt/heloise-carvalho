(() => {
  const nav = document.getElementById('hc-primary-nav');
  const toggle = document.querySelector('.hc-menu-toggle');
  if (!nav || !toggle) return;
  const groups = Array.from(nav.querySelectorAll('details'));
  const mobile = window.matchMedia('(max-width:1200px)');
  function closeGroups(except) { groups.forEach(group => { if (group !== except) group.open = false; }); }
  function setMenu(open) { nav.hidden = !open; toggle.setAttribute('aria-expanded', String(open)); if (!open) closeGroups(); }
  function layout() { toggle.hidden = !mobile.matches; closeGroups(); setMenu(!mobile.matches); }
  toggle.addEventListener('click', () => setMenu(nav.hidden));
  groups.forEach(group => group.addEventListener('toggle', () => { if (group.open) closeGroups(group); }));
  nav.addEventListener('click', event => { if (event.target.closest('a')) { closeGroups(); if (mobile.matches) setMenu(false); } });
  document.addEventListener('click', event => { if (!nav.contains(event.target) && !toggle.contains(event.target)) { closeGroups(); if (mobile.matches) setMenu(false); } });
  document.addEventListener('keydown', event => { if (event.key === 'Escape') {
    const open = groups.find(group => group.open);
    if (open) { open.open = false; open.querySelector('summary').focus(); }
    else if (mobile.matches && !nav.hidden) { setMenu(false); toggle.focus(); }
  }});
  mobile.addEventListener('change', layout);
  layout();
})();
