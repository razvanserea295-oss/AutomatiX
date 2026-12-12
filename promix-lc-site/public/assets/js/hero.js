/**
 * Hero animation: the laser head cuts real-looking parts out of a plate in the
 * order a CNC program would — inner contours first, outer contour last — with
 * rapid moves between contours, pierce pauses and a light spark spray.
 * The HUD shows chart data for each demo part (material, gas, chart speed).
 */
import { t, onLangChange } from './i18n.js';

const NS = 'http://www.w3.org/2000/svg';
const MM_PER_PX = 0.88;
const CUT_PX_PER_S = 230;
const RAPID_PX_PER_S = 900;
const PIERCE_MS = 260;

const circle = (cx, cy, r) => `M${cx + r} ${cy}A${r} ${r} 0 1 0 ${cx - r} ${cy}A${r} ${r} 0 1 0 ${cx + r} ${cy}Z`;
const slot = (x, y, w, h) => { const r = h / 2; return `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`; };

function flange() {
  const c = [];
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    c.push(circle(+(240 + 92 * Math.cos(a)).toFixed(2), +(170 + 92 * Math.sin(a)).toFixed(2), 10.5));
  }
  c.push(circle(240, 170, 50));
  c.push(circle(240, 170, 128));
  return c;
}
function bracket() {
  return [
    slot(130, 82, 64, 22), slot(286, 82, 64, 22),
    circle(150, 214, 13), circle(150, 266, 13), circle(330, 214, 13),
    'M118 46H362A18 18 0 0 1 380 64V140A18 18 0 0 1 362 158H262L246 174V292A18 18 0 0 1 228 310H118A18 18 0 0 1 100 292V64A18 18 0 0 1 118 46Z',
  ];
}
function gusset() {
  return [
    circle(178, 236, 30), circle(150, 96, 11), circle(318, 268, 11),
    'M120 40H160L376 256V300H120A12 12 0 0 1 108 288V52A12 12 0 0 1 120 40Z',
  ];
}

const PARTS = [
  { contours: flange(), gas: 'O₂', speed: '2.0 m/min' },     // carbon 10 mm: chart 2–2.4 m/min
  { contours: bracket(), gas: 'N₂', speed: '20 m/min' },     // stainless 3 mm: chart 20–35 m/min
  { contours: gusset(), gas: 'O₂', speed: '1.0 m/min' },     // carbon 20 mm: chart 1–1.4 m/min
];

export function startHero() {
  const svg = document.getElementById('heroSvg');
  if (!svg) return;
  const cuts = document.getElementById('heroCuts');
  const head = document.getElementById('heroHead');
  const rapid = document.getElementById('heroRapid');
  const canvas = document.getElementById('sparks');
  const ctx = canvas.getContext('2d');
  const hud = {
    part: document.getElementById('hudPart'), mat: document.getElementById('hudMat'), gas: document.getElementById('hudGas'),
    speed: document.getElementById('hudSpeed'), contour: document.getElementById('hudContour'), len: document.getElementById('hudLen'),
  };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let partIndex = 0;
  let group = null;
  let paths = [];
  let cutSoFar = 0;
  const running = true; // loop runs for the page's lifetime; it idles while off-screen
  let visible = true;
  const particles = [];

  function setHud(i, ci, total) {
    hud.part.textContent = t('hero.parts')[partIndex];
    hud.mat.textContent = t('hero.mats')[partIndex];
    hud.gas.textContent = PARTS[partIndex].gas;
    hud.speed.textContent = PARTS[partIndex].speed;
    hud.contour.textContent = `${Math.min(ci + 1, total)}/${total}`;
    hud.len.textContent = `${Math.round(cutSoFar * MM_PER_PX).toLocaleString('ro-RO')} mm`;
  }
  onLangChange(() => setHud(partIndex, 0, PARTS[partIndex].contours.length));

  function buildPart(idx) {
    if (group) group.remove();
    group = document.createElementNS(NS, 'g');
    group.setAttribute('class', 'cut-part');
    const fill = document.createElementNS(NS, 'path');
    fill.setAttribute('class', 'part-fill');
    fill.setAttribute('fill-rule', 'evenodd');
    fill.setAttribute('d', PARTS[idx].contours.join(''));
    group.appendChild(fill);
    paths = PARTS[idx].contours.map(d => {
      const kerf = document.createElementNS(NS, 'path');
      kerf.setAttribute('d', d); kerf.setAttribute('class', 'kerf');
      const edge = document.createElementNS(NS, 'path');
      edge.setAttribute('d', d); edge.setAttribute('class', 'kerf-edge');
      group.appendChild(kerf); group.appendChild(edge);
      const len = kerf.getTotalLength();
      kerf.style.strokeDasharray = `${len} ${len}`;
      kerf.style.strokeDashoffset = `${len}`;
      edge.style.strokeDasharray = `0 ${len * 2}`;
      return { kerf, edge, len };
    });
    cuts.appendChild(group);
    cutSoFar = 0;
    setHud(idx, 0, paths.length);
  }

  function svgToCanvas(x, y) {
    const s = canvas.clientWidth / 480;
    return [x * s, y * s];
  }
  function sizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(canvas.clientWidth * dpr);
    canvas.height = Math.round(canvas.clientHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function emit(x, y, dirX, dirY, n) {
    const [cx, cy] = svgToCanvas(x, y);
    for (let i = 0; i < n; i++) {
      const spread = (Math.random() - 0.5) * 2.4;
      const ang = Math.atan2(-dirY, -dirX) + spread;
      const sp = 60 + Math.random() * 190;
      particles.push({ x: cx, y: cy, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 30, life: 0, max: 0.25 + Math.random() * 0.45 });
    }
    if (particles.length > 260) particles.splice(0, particles.length - 260);
  }

  function drawSparks(dt) {
    ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
    ctx.lineCap = 'round';
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life += dt;
      if (p.life >= p.max) { particles.splice(i, 1); continue; }
      p.vy += 420 * dt;
      p.vx *= 0.985;
      p.x += p.vx * dt; p.y += p.vy * dt;
      const k = 1 - p.life / p.max;
      ctx.strokeStyle = k > 0.6 ? `rgba(255,244,214,${k})` : `rgba(255,${Math.round(150 + 80 * k)},${Math.round(60 * k)},${k})`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 0.022, p.y - p.vy * 0.022);
      ctx.stroke();
    }
  }

  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  const frame = () => new Promise(r => requestAnimationFrame(r));
  async function waitVisible() { while (!visible || document.hidden) await sleep(250); }

  function placeHead(x, y, r = 14, opacity = 1) {
    head.setAttribute('cx', x); head.setAttribute('cy', y); head.setAttribute('r', r); head.style.opacity = opacity;
  }

  async function moveRapid(from, to) {
    const dist = Math.hypot(to.x - from.x, to.y - from.y);
    const dur = Math.max(120, (dist / RAPID_PX_PER_S) * 1000);
    rapid.setAttribute('d', `M${from.x} ${from.y}L${to.x} ${to.y}`);
    const t0 = performance.now();
    for (;;) {
      await frame();
      const k = Math.min(1, (performance.now() - t0) / dur);
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      placeHead(from.x + (to.x - from.x) * e, from.y + (to.y - from.y) * e, 6, 0.45);
      drawSparks(1 / 60);
      if (k >= 1) break;
    }
    rapid.setAttribute('d', '');
  }

  async function cutContour(p) {
    const start = p.kerf.getPointAtLength(0);
    placeHead(start.x, start.y, 16, 1);
    const tp = performance.now();
    while (performance.now() - tp < PIERCE_MS) { emit(start.x, start.y, 0, 1, 6); drawSparks(1 / 60); await frame(); }
    let last = performance.now();
    let prog = 0;
    const trail = 34;
    p.edge.style.strokeDasharray = `${trail} ${p.len + trail * 2}`;
    while (prog < p.len) {
      await frame();
      if (!visible || document.hidden) { await waitVisible(); last = performance.now(); continue; }
      const now = performance.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      prog = Math.min(p.len, prog + CUT_PX_PER_S * dt);
      const pt = p.kerf.getPointAtLength(prog);
      const ahead = p.kerf.getPointAtLength(Math.min(p.len, prog + 1));
      p.kerf.style.strokeDashoffset = `${p.len - prog}`;
      p.edge.style.strokeDashoffset = `${trail - prog}`;
      placeHead(pt.x, pt.y, 13 + Math.random() * 3, 1);
      emit(pt.x, pt.y, ahead.x - pt.x, ahead.y - pt.y, 3);
      drawSparks(dt);
      cutSoFar += CUT_PX_PER_S * dt;
      hud.len.textContent = `${Math.round(cutSoFar * MM_PER_PX).toLocaleString('ro-RO')} mm`;
    }
    p.kerf.style.strokeDashoffset = '0';
    p.edge.style.strokeDasharray = 'none';
    p.edge.style.opacity = '0.22';
    p.edge.style.transition = 'opacity .9s';
    return p.kerf.getPointAtLength(p.len);
  }

  async function loop() {
    let pos = { x: 470, y: 10 };
    while (running) {
      buildPart(partIndex);
      for (let ci = 0; ci < paths.length; ci++) {
        await waitVisible();
        const start = paths[ci].kerf.getPointAtLength(0);
        await moveRapid(pos, start);
        setHud(partIndex, ci, paths.length);
        pos = await cutContour(paths[ci]);
      }
      group.classList.add('done');
      placeHead(pos.x, pos.y, 6, 0.4);
      const tEnd = performance.now();
      while (performance.now() - tEnd < 1600) { drawSparks(1 / 60); await frame(); }
      group.style.opacity = '0';
      await sleep(800);
      partIndex = (partIndex + 1) % PARTS.length;
    }
  }

  sizeCanvas();
  addEventListener('resize', sizeCanvas);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.05 }).observe(svg);

  if (reduce) {
    buildPart(0);
    paths.forEach(p => { p.kerf.style.strokeDashoffset = '0'; p.edge.style.strokeDasharray = 'none'; p.edge.style.opacity = '0.3'; });
    group.classList.add('done');
    head.style.opacity = '0';
    cutSoFar = paths.reduce((s, p) => s + p.len, 0);
    setHud(0, paths.length - 1, paths.length);
    return;
  }
  loop();
}
