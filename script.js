const root = document.documentElement;
const theme = document.querySelector('#theme');
const menu = document.querySelector('#menu');
const nav = document.querySelector('nav');
document.querySelector('#year').textContent = new Date().getFullYear();

theme.setAttribute('aria-pressed', root.dataset.theme === 'dark');
theme.addEventListener('click', () => {
  const mode = root.dataset.theme === 'dark' ? 'light' : 'dark';
  root.dataset.theme = mode;
  theme.setAttribute('aria-pressed', mode === 'dark');
  try { localStorage.setItem('theme', mode); } catch {}
  draw();
});

function showMenu(open) {
  if (!open && nav.contains(document.activeElement) && nav.classList.contains('open')) {
    menu.focus();
  }
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', open);
  if (open) nav.querySelector('a').focus();
}
menu.addEventListener('click', () => showMenu(!nav.classList.contains('open')));
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) showMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    showMenu(false);
  }
});
document.addEventListener('focusin', event => {
  if (!nav.contains(event.target) && event.target !== menu) showMenu(false);
});

const navLinks = [...nav.querySelectorAll('a')];
function highlightSection() {
  const current = navLinks.find(link => {
    const box = document.querySelector(link.hash).getBoundingClientRect();
    return box.top <= 100 && box.bottom > 100;
  });
  for (const link of navLinks) {
    if (link === current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}
window.addEventListener('scroll', highlightSection, { passive: true });
highlightSection();

// Sample a tube along a trefoil. Each ring lies perpendicular to the curve.
const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const points = [];
const tau = 2 * Math.PI;
let yaw = -.32;
let pitch = .23;
let drag;

function buildKnot() {
  let seed = 79;
  function random() {
    seed = seed * 16807 % 2147483647;
    return seed / 2147483647;
  }

  for (let i = 0; i < 515; i++) {
    const t = i * tau / 515;
    const x = Math.sin(t) + 2 * Math.sin(2 * t);
    const y = Math.cos(t) - 2 * Math.cos(2 * t);
    const z = -Math.sin(3 * t);
    const dx = Math.cos(t) + 4 * Math.cos(2 * t);
    const dy = -Math.sin(t) + 4 * Math.sin(2 * t);
    const dz = -3 * Math.cos(3 * t);
    const horizontal = Math.hypot(dx, dy);
    const length = Math.hypot(horizontal, dz);
    const nx = dy / horizontal;
    const ny = -dx / horizontal;
    const radius = .78 + .17 * Math.sin(3 * t + .4);

    for (let j = 0; j < 90; j++) {
      const angle = j * tau / 90 + 3 * t;
      const dust = j >= 78;
      const r = radius * (dust ? 1 + .86 * random() ** 2 : 1 + .023 * random());
      const a = r * Math.cos(angle);
      const b = r * Math.sin(angle);
      points.push({
        x: x + a * nx - b * ny * dz / length,
        y: y + a * ny + b * nx * dz / length,
        z: z - b * horizontal / length,
        size: dust ? .5 + random() * 1.65 : 1.23 + random() * .95,
        dust
      });
    }
  }
}

function draw() {
  const width = canvas.width;
  const height = canvas.height;
  const scale = width / 8.9;
  const dark = root.dataset.theme === 'dark';
  const sinY = Math.sin(yaw);
  const cosY = Math.cos(yaw);
  const sinX = Math.sin(pitch);
  const cosX = Math.cos(pitch);
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = dark ? '#8c9fff' : '#153aff';
  for (const p of points) {
    const x = p.x * cosY + p.z * sinY;
    const z = p.z * cosY - p.x * sinY;
    const y = p.y * cosX - z * sinX;
    const depth = z * cosX + p.y * sinX;
    const intensity = Math.min(1, Math.max(.1, .68 + depth * .26));
    const size = p.size * scale * .014 * (1 + depth * .16);
    ctx.globalAlpha = intensity * (p.dust ? .86 : 1);
    ctx.fillRect(width / 2 + x * scale, height * .47 + (y + .32) * scale, size, size);
  }
}

let frame;
function rotate(x, y) {
  yaw += x;
  pitch += y;
  if (frame) return;
  frame = requestAnimationFrame(() => {
    draw();
    frame = null;
  });
}

function reset() {
  yaw = -.32;
  pitch = .23;
  draw();
}

canvas.addEventListener('pointerdown', event => {
  if (!event.isPrimary) return;
  canvas.setPointerCapture(event.pointerId);
  drag = { x: event.clientX, y: event.clientY };
});
canvas.addEventListener('pointermove', event => {
  if (!drag || !canvas.hasPointerCapture(event.pointerId)) return;
  rotate((event.clientX - drag.x) * .01, (drag.y - event.clientY) * .01);
  drag = { x: event.clientX, y: event.clientY };
});
canvas.addEventListener('lostpointercapture', () => { drag = null; });
canvas.addEventListener('dblclick', reset);
canvas.addEventListener('keydown', event => {
  const moves = { ArrowRight: [.15, 0], ArrowLeft: [-.15, 0], ArrowUp: [0, .15], ArrowDown: [0, -.15] };
  if (event.key === 'Home') reset();
  else if (Object.hasOwn(moves, event.key)) rotate(...moves[event.key]);
  else return;
  event.preventDefault();
});

buildKnot();
new ResizeObserver(() => {
  const ratio = Math.min(2, window.devicePixelRatio);
  canvas.width = Math.round(canvas.clientWidth * ratio);
  canvas.height = Math.round(canvas.clientHeight * ratio);
  draw();
}).observe(canvas);
