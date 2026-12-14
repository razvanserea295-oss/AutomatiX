/**
 * Real footage and photos: the muted background loop in the hero (with a pause
 * button), the showreel and the photo gallery's lightbox.
 */

/* ---------------- hero background video ---------------- */
function initHeroVideo() {
  const video = document.getElementById('heroVideo');
  const btn = document.getElementById('heroPause');
  if (!video || !btn) return;

  // Visitors who asked for less motion or less data keep the still poster.
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const saveData = navigator.connection?.saveData === true;
  if (reduced || saveData) return;

  let userPaused = false;
  let visible = true;
  const sync = () => {
    btn.setAttribute('aria-pressed', String(userPaused));
    btn.classList.toggle('is-paused', userPaused);
  };
  const play = () => video.play().then(() => { btn.hidden = false; }).catch(() => { /* autoplay refused: poster stays */ });

  video.preload = 'auto';
  play();

  btn.addEventListener('click', () => {
    userPaused = !userPaused;
    if (userPaused) video.pause(); else if (visible) play();
    sync();
  });

  // Don't spend CPU on a loop nobody sees.
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) video.pause(); else if (!userPaused) play();
    }, { threshold: 0.05 }).observe(video);
  }
  sync();
}

/* ---------------- showreel ---------------- */
function initShowreel() {
  const reel = document.getElementById('showreel');
  const hero = document.getElementById('heroVideo');
  if (reel && hero) reel.addEventListener('play', () => hero.pause());
}

/* ---------------- gallery lightbox ---------------- */
function initLightbox() {
  const dialog = document.getElementById('lightbox');
  const links = [...document.querySelectorAll('[data-lightbox]')];
  if (!dialog || !links.length || typeof dialog.showModal !== 'function') return; // plain links still open the photo

  const img = document.getElementById('lightboxImg');
  const cap = document.getElementById('lightboxCap');
  let index = 0;

  const show = (i) => {
    index = (i + links.length) % links.length;
    const link = links[index];
    const thumb = link.querySelector('img');
    img.src = link.href;
    img.alt = thumb.alt;
    cap.textContent = thumb.alt;
  };

  links.forEach((link, i) => link.addEventListener('click', (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    show(i);
    dialog.showModal();
  }));

  document.getElementById('lightboxClose').addEventListener('click', () => dialog.close());
  document.getElementById('lightboxPrev').addEventListener('click', () => show(index - 1));
  document.getElementById('lightboxNext').addEventListener('click', () => show(index + 1));
  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') show(index - 1);
    else if (e.key === 'ArrowRight') show(index + 1);
  });
  // A click on the dimmed backdrop (the dialog itself, not its content) closes it.
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => { links[index].focus(); });
}

export function initMedia() {
  initHeroVideo();
  initShowreel();
  initLightbox();
}
