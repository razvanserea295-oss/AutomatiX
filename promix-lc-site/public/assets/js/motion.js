/**
 * Home page motion: the morphing contour in the "Ce tăiem" section and the
 * light that follows the pointer over cards.
 *
 * The morph stage reads the part drawings already on the page: the first shape
 * of each figure is its outer contour, sampled into the same number of points,
 * so one contour can turn into the next. A laser spot runs along the contour,
 * with a short glowing trail and sparks. Nothing runs off screen, in a hidden
 * tab, or when the visitor asks for reduced motion (the stage then shows the
 * first part, still).
 */
const SVGNS = 'http://www.w3.org/2000/svg';
const N = 160;           // points per contour
const HOLD = 2600;       // ms the laser runs around one part
const MORPH = 1100;      // ms to turn into the next part
const SPARKS = 22;

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

function sample(el) {
  const len = el.getTotalLength();
  const pts = [];
  for (let i = 0; i < N; i++) { const p = el.getPointAtLength((i / N) * len); pts.push([p.x, p.y]); }
  return pts;
}

const area = (pts) => pts.reduce((a, [x, y], i) => { const [x2, y2] = pts[(i + 1) % pts.length]; return a + x * y2 - x2 * y; }, 0);

/** Same direction as `ref`, and rotated so point i lands near ref's point i. */
function align(ref, pts) {
  const p = Math.sign(area(pts)) === Math.sign(area(ref)) ? pts : [...pts].reverse();
  let best = 0, bestD = Infinity;
  for (let k = 0; k < N; k += 2) {
    let d = 0;
    for (let i = 0; i < N; i += 4) { const a = ref[i], b = p[(i + k) % N]; d += (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2; }
    if (d < bestD) { bestD = d; best = k; }
  }
  return p.map((_, i) => p[(i + best) % N]);
}

const toPath = (pts) => `M${pts.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join('L')}Z`;

export function initMorph() {
  const stage = document.getElementById('morphStage');
  const figs = [...document.querySelectorAll('#parts .part')];
  if (!stage || figs.length < 2) return;
  const svg = stage.querySelector('svg');
  const contour = svg.querySelector('.m-contour');
  const inner = svg.querySelector('.m-inner');
  const trail = svg.querySelector('.m-trail');
  const spot = svg.querySelector('.m-spot');
  const name = stage.querySelector('.morph-name');

  let shapes;
  try {
    shapes = figs.map((fig) => {
      const first = fig.querySelector('svg > :first-child');
      return { fig, pts: sample(first), inner: [...fig.querySelectorAll('svg > :not(:first-child):not(.dim)')] };
    });
  } catch { return; } // no SVG geometry API: keep the stage hidden
  for (let i = 1; i < shapes.length; i++) shapes[i].pts = align(shapes[i - 1].pts, shapes[i].pts);
  shapes[0].pts = align(shapes[shapes.length - 1].pts, shapes[0].pts);

  const sparks = Array.from({ length: SPARKS }, () => {
    const l = document.createElementNS(SVGNS, 'line');
    l.setAttribute('class', 'm-spark');
    svg.append(l);
    return { l, life: 0, x: 0, y: 0, vx: 0, vy: 0 };
  });

  let cur = 0;
  const showInner = (i) => {
    const clones = shapes[i].inner.map((n) => { const c = n.cloneNode(true); c.removeAttribute('id'); c.querySelectorAll('[id]').forEach(x => x.removeAttribute('id')); return c; });
    inner.replaceChildren(...clones);
  };
  const label = (i, animate) => {
    const text = shapes[i].fig.querySelector('figcaption')?.textContent.trim() ?? '';
    figs.forEach((f, j) => f.classList.toggle('is-cutting', j === i));
    if (!animate) { name.textContent = text; return; }
    name.classList.add('swap');
    setTimeout(() => { name.textContent = text; name.classList.remove('swap'); }, 220);
  };

  contour.setAttribute('d', toPath(shapes[0].pts));
  showInner(0);
  label(0, false);
  stage.hidden = false;

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  let visible = false, raf = 0, t0 = 0, last = 0;
  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    if (!t0) t0 = now;
    const dt = Math.min(64, now - (last || now)); last = now;
    let t = now - t0;
    if (t > HOLD + MORPH) { cur = (cur + 1) % shapes.length; t0 = now; t = 0; showInner(cur); inner.style.opacity = '0'; }
    const a = shapes[cur].pts;
    let pts = a, spotOn = true;
    if (t < HOLD) {
      const fade = Math.min(1, t / 350);
      inner.style.opacity = String(fade);
      const f = (t / HOLD) * N;
      const i = Math.floor(f), r = f - i;
      const p = a[i % N], q = a[(i + 1) % N];
      const x = p[0] + (q[0] - p[0]) * r, y = p[1] + (q[1] - p[1]) * r;
      spot.setAttribute('cx', x.toFixed(2)); spot.setAttribute('cy', y.toFixed(2));
      const tail = [];
      for (let k = 26; k >= 0; k--) tail.push(a[((i - k) % N + N) % N]);
      tail.push([x, y]);
      trail.setAttribute('d', `M${tail.map(([u, v]) => `${u.toFixed(2)} ${v.toFixed(2)}`).join('L')}`);
      // sparks fly off the cut, mostly downwards
      for (let s = 0; s < 2; s++) {
        const sp = sparks.find(z => z.life <= 0);
        if (sp) Object.assign(sp, { life: 1, x, y, vx: (Math.random() - 0.5) * 0.09, vy: Math.random() * 0.08 + 0.02 });
      }
    } else {
      spotOn = false;
      const m = ease((t - HOLD) / MORPH);
      const b = shapes[(cur + 1) % shapes.length].pts;
      pts = a.map(([x, y], i) => [x + (b[i][0] - x) * m, y + (b[i][1] - y) * m]);
      inner.style.opacity = String(Math.max(0, 1 - m * 3));
      if (t - HOLD < dt + 1) label((cur + 1) % shapes.length, true);
    }
    contour.setAttribute('d', toPath(pts));
    spot.style.opacity = spotOn ? '1' : '0';
    trail.style.opacity = spotOn ? '1' : '0';
    for (const sp of sparks) {
      if (sp.life <= 0) { sp.l.style.opacity = '0'; continue; }
      sp.life -= dt / 520;
      sp.vy += 0.00022 * dt;
      const x2 = sp.x + sp.vx * dt, y2 = sp.y + sp.vy * dt;
      sp.l.setAttribute('x1', sp.x.toFixed(2)); sp.l.setAttribute('y1', sp.y.toFixed(2));
      sp.l.setAttribute('x2', x2.toFixed(2)); sp.l.setAttribute('y2', y2.toFixed(2));
      sp.l.style.opacity = String(Math.max(0, sp.life));
      sp.x = x2; sp.y = y2;
    }
  };
  const run = () => {
    const go = visible && !document.hidden;
    if (go && !raf) { last = 0; t0 = 0; raf = requestAnimationFrame(frame); }
    if (!go && raf) { cancelAnimationFrame(raf); raf = 0; }
  };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); }, { threshold: 0.15 }).observe(stage);
  document.addEventListener('visibilitychange', run);
}

/** A soft light follows the pointer over cards and part figures. */
export function initPointerLight() {
  if (!matchMedia('(hover: hover)').matches) return;
  for (const el of document.querySelectorAll('.card, .part')) {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - r.left}px`);
      el.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  }
}
