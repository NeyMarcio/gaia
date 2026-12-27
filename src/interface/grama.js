/* Grama: cresce para fora do contorno da área, a partir de onde o mouse entrou */
import { calmo, rato, sorte, lim, suave, aCadaQuadro } from './plantas.js';
const gramados = new Set();
const semear = G => {
  const w = G.el.offsetWidth,
    h = G.el.offsetHeight;
  if (G.w === w && G.h === h) return;
  G.w = w;
  G.h = h;
  G.l = [];
  G.svg.style.left = -G.el.clientLeft + 'px';
  G.svg.style.top = -G.el.clientTop + 'px';
  const c = Math.min(26, w / 2, h / 2),
    q = Math.PI / 2,
    r = sorte(Math.round(w * 31 + h * 17) + 1);
  const reto = (x, y, X, Y, nx, ny) => [Math.hypot(X - x, Y - y), t => [x + (X - x) * t, y + (Y - y) * t, nx, ny]],
    arco = (x, y, a) => [
      c * q,
      t => {
        const g = a + q * t,
          i = Math.cos(g),
          j = Math.sin(g);
        return [x + c * i, y + c * j, i, j];
      },
    ];
  for (const [L, f] of [
    reto(0, 0, w - c, 0, 0, -1),
    arco(w - c, c, -q),
    reto(w, c, w, h, 1, 0),
    reto(w, h, c, h, 0, 1),
    arco(c, h - c, q),
    reto(0, h - c, 0, 0, -1, 0),
  ]) {
    const n = Math.max(1, Math.round(L / 4.2));
    for (let i = 0; i < n; i++) {
      const [x, y, nx, ny] = f(lim((i + r()) / n, 0, 1));
      G.l.push({
        x,
        y,
        nx,
        ny,
        c: 6 + r() * 7,
        e: 1 + r() * 0.8,
        v: (r() - 0.5) * 7,
        f: r() * 6,
        tom: Math.floor(r() * 3),
      });
    }
  }
};
const aparar = (G, s, dt) => {
  G.g = calmo ? G.alvo : lim(G.g + (G.alvo ? dt / 0.9 : -dt / 0.45), 0, 1);
  const d = ['', '', ''];
  if (G.g > 0) {
    semear(G); // o conteúdo pode ter mudado o tamanho da área
    const b = G.el.getBoundingClientRect(),
      mx = rato.x - b.left,
      my = rato.y - b.top,
      D = Math.hypot(G.w, G.h);
    for (const o of G.l) {
      const k = suave((G.g - (Math.hypot(o.x - G.ox, o.y - G.oy) / D) * 0.55) / 0.45);
      if (k < 0.02) continue;
      const tx = -o.ny,
        ty = o.nx,
        ex = o.x - mx,
        ey = o.y - my,
        p = calmo ? 0 : Math.max(0, 1 - Math.hypot(ex, ey) / 80) * 8 * Math.sign(ex * tx + ey * ty),
        v = (o.v + p + (calmo ? 0 : Math.sin(s * 2 + o.x * 0.03 + o.y * 0.03 + o.f * 0.3) * 1.8)) * k,
        L = o.c * k,
        e = o.e * (0.5 + 0.5 * k),
        n = z => z.toFixed(1),
        meio = n(o.x + o.nx * L * 0.6 + tx * v * 0.2) + ' ' + n(o.y + o.ny * L * 0.6 + ty * v * 0.2);
      d[o.tom] +=
        `M${n(o.x - tx * e)} ${n(o.y - ty * e)}Q${meio} ${n(o.x + o.nx * L + tx * v)} ${n(o.y + o.ny * L + ty * v)}Q${meio} ${n(o.x + tx * e)} ${n(o.y + ty * e)}z`;
    }
  } else if (!G.alvo) gramados.delete(G);
  d.forEach((x, i) => G.svg.children[i].setAttribute('d', x));
};
export function gramar(areas) {
  for (const el of areas) {
    el.insertAdjacentHTML('afterbegin', '<svg class="grama" aria-hidden="true"><path/><path/><path/></svg>');
    const G = { el, svg: el.firstElementChild, l: [], g: 0, alvo: 0, ox: 0, oy: 0 };
    el.addEventListener('pointerenter', e => {
      semear(G);
      if (!G.g) {
        const b = el.getBoundingClientRect();
        G.ox = e.clientX - b.left;
        G.oy = e.clientY - b.top;
      }
      G.alvo = 1;
      gramados.add(G);
      if (calmo) aparar(G, 0, 0);
    });
    if (calmo)
      new ResizeObserver(() => {
        if (G.alvo) aparar(G, 0, 0);
      }).observe(el); // sem animação, redesenha quando a área muda de tamanho
    el.addEventListener('pointerleave', () => {
      G.alvo = 0;
      if (calmo) aparar(G, 0, 0);
    });
  }
  aCadaQuadro.push((s, dt) => {
    for (const G of gramados) aparar(G, s, dt);
  });
}
