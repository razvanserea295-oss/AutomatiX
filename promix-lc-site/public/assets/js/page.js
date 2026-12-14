/**
 * Promix LC — service and guide pages (one file, no imports): header shadow on
 * scroll, mobile menu, current year. The home page uses app.js instead.
 */
const header = document.getElementById('header');
const nav = document.getElementById('nav');
const btn = document.getElementById('menuBtn');

const onScroll = () => header.classList.toggle('scrolled', scrollY > 8);
addEventListener('scroll', onScroll, { passive: true });
onScroll();

const setOpen = (open) => {
  nav.classList.toggle('open', open);
  btn.setAttribute('aria-expanded', String(open));
};
btn.addEventListener('click', () => setOpen(!nav.classList.contains('open')));
nav.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('open')) { setOpen(false); btn.focus(); } });

const year = document.getElementById('year');
if (year) year.textContent = String(new Date().getFullYear());
