// Comemoração do curso concluído: PARABÉNS em madeira, folhas caindo e a GAIA virando dourada.
import { aCadaQuadro, calmo, plantar } from './plantas.js';
import { $ } from './util.js';

// Cada folha tem a cor de antes (verde) e a de depois (ouro ou cobre).
const CORES = [
    [127, 178, 111, 240, 192, 74],
    [147, 197, 131, 217, 162, 27],
    [110, 160, 98, 232, 173, 46],
    [127, 178, 111, 201, 138, 28],
    [147, 197, 131, 217, 122, 52],
  ],
  VIRA = 3.4, // segundo em que o verde começa a virar ouro
  ESQUERDA = new Path2D('M0 0C-20 -10 -21 -37 5 -60C-3 -38 -4 -18 0 0z'),
  DIREITA = new Path2D('M0 0C19 -9 23 -34 5 -60C-3 -38 -4 -18 0 0z');
let F = null,
  ligada = false;

function medir() {
  const c = $('festa').querySelector('canvas'),
    dpr = Math.min(devicePixelRatio || 1, 2),
    w = c.clientWidth,
    h = c.clientHeight;
  if (!w || (F.w === w && F.h === h)) return;
  Object.assign(F, { w, h, dpr, ctx: c.getContext('2d'), monte: new Float32Array(Math.ceil(w / 20) + 1), voando: [] });
  for (const t of [c, F.chao]) {
    t.width = w * dpr;
    t.height = h * dpr;
  }
}
const nova = (y = -40) => ({
  x: Math.random() * F.w,
  y,
  t: 0.28 + Math.random() * 0.3,
  g: Math.random() * 6.28,
  vg: (Math.random() - 0.5) * 1.6,
  f: Math.random() * 6.28,
  queda: 62 + Math.random() * 56,
  c: CORES[Math.floor(Math.random() * CORES.length)],
});
// A mesma virada de cor para todas, inclusive as que já estavam no ar.
const corDe = c => {
  const k = calmo ? 1 : Math.min(1, Math.max(0, (F.s - VIRA) / 1.8));
  return `rgb(${[0, 1, 2].map(i => Math.round(c[i] + (c[i + 3] - c[i]) * k)).join()})`;
};
function folha(ctx, o, abre = 1) {
  ctx.save();
  ctx.translate(o.x, o.y);
  ctx.rotate(o.g);
  ctx.scale(o.t * abre, o.t);
  ctx.translate(0, 30);
  ctx.fillStyle = corDe(o.c);
  ctx.fill(ESQUERDA);
  ctx.fill(DIREITA);
  ctx.globalAlpha = 0.22; // metade da folha na sombra
  ctx.fillStyle = '#5c3a08';
  ctx.fill(DIREITA);
  ctx.restore();
}
// A folha pousa deitada sobre as que já caíram, formando um monte.
function pousar(o) {
  const k = Math.floor(Math.min(F.w - 1, Math.max(0, o.x)) / 20),
    c = F.chao.getContext('2d');
  c.setTransform(F.dpr, 0, 0, F.dpr, 0, 0);
  folha(c, { ...o, y: F.h - 6 - F.monte[k], g: 1.57 + (Math.random() - 0.5) * 1.1 });
  F.monte[k] = Math.min(54, F.monte[k] + 5);
}
function desenhar(dt) {
  medir();
  if (!F.w) return;
  F.s = (performance.now() - F.inicio) / 1000; // pelo relógio, como as letras, mesmo se a página engasgar
  const cheio = F.w < 640 ? 34 : 80;
  F.falta += dt * (F.s < 9 ? 16 : 5);
  for (; F.falta > 1; F.falta--) if (F.s > 0.9 && F.voando.length < cheio) F.voando.push(nova());
  F.ctx.setTransform(F.dpr, 0, 0, F.dpr, 0, 0);
  F.ctx.clearRect(0, 0, F.w, F.h);
  F.ctx.drawImage(F.chao, 0, 0, F.w, F.h);
  F.voando = F.voando.filter(o => {
    o.f += dt * 1.9;
    o.x += Math.sin(o.f) * 38 * dt + 9 * dt;
    o.y += (o.queda + Math.cos(o.f * 2) * 18) * dt;
    o.g += (o.vg + Math.cos(o.f) * 0.9) * dt;
    if (o.y < F.h - 8 - F.monte[Math.max(0, Math.min(F.monte.length - 1, Math.floor(o.x / 20)))]) {
      folha(F.ctx, o, 0.35 + 0.65 * Math.abs(Math.cos(o.f * 0.8)));
      return true;
    }
    pousar(o);
    return false;
  });
  if (F.s > VIRA && F.virar) {
    F.virar();
    F.virar = null;
  }
}
export const festaAberta = () => $('festa').open;
/* titulo e texto já prontos; virar() é chamada uma vez, quando o verde vira ouro ou quando a pessoa fecha antes disso. */
export function festejar({ titulo, texto, virar }) {
  const d = $('festa'),
    svg = d.querySelector('svg');
  if (d.open) return;
  $('festa-titulo').textContent = titulo;
  $('festa-texto').textContent = texto;
  F = { s: 0, inicio: performance.now(), falta: 0, voando: [], chao: document.createElement('canvas'), virar };
  d.showModal();
  svg.dataset.planta = 'parabens';
  plantar(svg);
  if (calmo) {
    medir();
    for (let i = 0; i < F.w / 7; i++) pousar(nova(0));
    F.ctx.drawImage(F.chao, 0, 0);
    virar();
    F.virar = null;
  }
  if (ligada) return;
  ligada = true;
  aCadaQuadro.push((s, dt) => {
    if (d.open && F) desenhar(dt);
  });
  d.addEventListener('close', () => {
    F.virar?.();
    F = null;
    svg.replaceChildren();
  });
  d.querySelector('button').addEventListener('click', () => d.close());
}
