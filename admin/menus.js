// catbus-ui menus: one pull-down open at a time; a tap outside, Escape, or
// choosing an item closes them. Include once, at the end of <body>.
(() => {
  const menus = [...document.querySelectorAll('.menubar details')];
  for (const m of menus) m.addEventListener('toggle', () => {
    if (m.open) for (const o of menus) if (o !== m) o.open = false;
  });
  const closeAll = () => menus.forEach((m) => { m.open = false; });
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.menubar details')) closeAll();
    else if (e.target.closest('.menu-panel a, .menu-panel button')) closeAll();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeAll(); });
})();
