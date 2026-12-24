const language = document.getElementById('select-language');
language?.addEventListener('change', () => window.location.assign(language.value));

const menu = document.getElementById('report-menu');
const breadcrumbsToggle = document.querySelector('[data-sidebar-toggle]');
function toggleMenu(open) {
  document.body.classList.toggle('sidebar-hidden', open);
  menu?.setAttribute('aria-expanded', String(open));
  breadcrumbsToggle?.setAttribute('aria-expanded', String(open));
  if (open) document.getElementById('logo')?.focus();
}
for (const button of [menu, breadcrumbsToggle]) {
  button?.addEventListener('click', event => {
    event.preventDefault();
    toggleMenu(!document.body.classList.contains('sidebar-hidden'));
  });
}
document.getElementById('overlay')?.addEventListener('click', () => {
  toggleMenu(false);
  menu?.focus();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && document.body.classList.contains('sidebar-hidden')) {
    toggleMenu(false);
    menu?.focus();
  }
});
