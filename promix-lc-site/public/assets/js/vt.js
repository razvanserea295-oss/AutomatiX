/*
 * Morphing between pages (cross-document View Transitions).
 *
 * The stylesheet opts every page in with @view-transition and names the parts
 * of a service page that morph: the hero (vt-hero), its title (vt-title) and
 * its drawing (vt-figure). On the home page nothing is named in advance: the
 * card or part figure that links to the page being opened, or the page the
 * visitor comes back from, gets the same names just for the transition, so it
 * grows into the hero (and shrinks back on the way home). The Servicii page has
 * such cards and a hero of its own: while a card carries the names, the class
 * vt-src takes them off that hero (two elements with one name would cancel the
 * whole transition).
 *
 * A classic script in <head>, not a module, so the pagereveal listener exists
 * before the first frame. Browsers without the API navigate normally.
 */
(function () {
  var root = document.documentElement;
  root.classList.add('js');
  if (!('onpagereveal' in window)) return;

  var KEY = 'vt-from';

  function pathOf(url) {
    try {
      var u = new URL(url, location.href);
      return u.origin === location.origin ? u.pathname : null;
    } catch { return null; }
  }

  function inView(el) {
    var r = el.getBoundingClientRect();
    return r.width > 0 && r.bottom > 0 && r.top < innerHeight;
  }

  /** The card or part figure on this page that links to `path`, if it is on screen. */
  function source(path) {
    if (!path || path === '/' || path === location.pathname) return null;
    var link = document.querySelector('.card-title-link[href="' + path + '"], .part-link[href="' + path + '"]');
    var box = link && link.closest('.card, .part');
    if (!box || box.hidden || !inView(box)) return null;
    return { 'vt-hero': box, 'vt-title': link, 'vt-figure': box.querySelector('.card-ic svg, .part > svg') };
  }

  function tag(map) {
    var named = [];
    if (map) for (var name in map) if (map[name]) { map[name].style.viewTransitionName = name; named.push(map[name]); }
    if (named.length) root.classList.add('vt-src');
    return named;
  }
  function untag(named) {
    named.forEach(function (el) { el.style.viewTransitionName = ''; });
    if (named.length) root.classList.remove('vt-src');
  }

  // Leaving this page.
  addEventListener('pageswap', function (e) {
    try { sessionStorage.setItem(KEY, location.pathname); } catch { /* private mode */ }
    if (!e.viewTransition) return;
    var to = e.activation && e.activation.entry && pathOf(e.activation.entry.url);
    var named = tag(source(to));
    // If the page comes back from the back/forward cache, it must not keep the names.
    addEventListener('pageshow', function () { untag(named); }, { once: true });
  });

  // Arriving on this page.
  addEventListener('pagereveal', function (e) {
    var from = null;
    try { from = sessionStorage.getItem(KEY); sessionStorage.removeItem(KEY); } catch { /* private mode */ }
    if (window.navigation && navigation.activation && navigation.activation.from) from = pathOf(navigation.activation.from.url) || from;
    if (!e.viewTransition) return;
    var named = tag(source(from));
    e.viewTransition.finished.then(function () { untag(named); }, function () { untag(named); });
  });
})();
