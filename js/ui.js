// Tiny DOM helpers: bottom sheet + toast.
const sheetEl = () => document.getElementById('sheet');

export function openSheet(html) {
  const d = sheetEl();
  d.innerHTML = html;
  if (!d.open) d.showModal();
  d.querySelector('input:not([type=hidden]), select')?.focus({ preventScroll: true });
}
export const closeSheet = () => sheetEl().open && sheetEl().close();

let toastTimer;
export function toast(msg, action) {
  const t = document.getElementById('toast');
  t.innerHTML = '';
  const span = document.createElement('span');
  span.textContent = msg;
  t.append(span);
  if (action) {
    const b = document.createElement('button');
    b.textContent = action.label;
    b.onclick = () => { action.run(); t.classList.remove('show'); };
    t.append(b);
  }
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), action ? 6000 : 2600);
}
