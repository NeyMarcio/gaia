import { palavra } from './letras.js';
/* ---------- Plantas: brotos são curvas vivas; as letras são troncos gerados com casca, veios e nós ---------- */
const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
const lim = (v, a, b) => Math.max(a, Math.min(b, v)),
  suave = x => {
    x = lim(x, 0, 1);
    return 1 - (1 - x) ** 3;
  },
  salto = x => {
    x = lim(x, 0, 1);
    return x === 0 ? 0 : 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2;
  };
const sorte = n => () => {
  n = (n * 16807) % 2147483647;
  return n / 2147483647;
};
// ramo: {p:[pontos cúbicos],w:espessura,i:início(s),d:duração,f:[[posição,ângulo,tamanho,tom]],no:[x,y,ângulo,tamanho]}
const ramo = (p, w, i, d, f = [], o = {}) => ({ p, w, i, d, f, ...o });
const broto = (x, y, a, c, v, i, f, w = 8) => {
  const u = g => [Math.sin((g * Math.PI) / 180), -Math.cos((g * Math.PI) / 180)],
    A = u(a),
    B = u(a + v * 0.5),
    C = u(a + v),
    p = [[x, y]];
  for (const [q, k] of [
    [A, 0.38],
    [B, 0.32],
    [C, 0.3],
  ]) {
    const [X, Y] = p.at(-1);
    p.push([X + q[0] * c * k, Y + q[1] * c * k]);
  }
  return ramo(
    p,
    w,
    i,
    0.8,
    f.map(([t, g, ...r]) => [t, a + v * t + g, ...r]),
    { no: [x, y, a, w / 8] },
  );
};
// tronco: {c:curva central (0..1),w:largura (0..1),i,d,corte:anéis no fim,ini:ponta inicial redonda,fim:ponta final redonda}
const reta =
  (a, b, q = 0) =>
  t => [
    a[0] + (b[0] - a[0]) * t + q * Math.sin(t * Math.PI),
    a[1] + (b[1] - a[1]) * t + q * 0.3 * Math.sin(t * Math.PI * 2),
  ];
const volta = (g0, g1) => t => {
  const g = ((g0 + (g1 - g0) * t) * Math.PI) / 180;
  return [170 + 101 * Math.cos(g), 250 + 101 * Math.sin(g)];
};
// lado direito do G: sobe do chão, dobra e vira o braço, tudo no mesmo galho
const cotovelo = t => {
  const L = t * 221;
  if (L < 116) return volta(96, 30)(L / 116);
  if (L < 159) {
    const u = (L - 116) / 43,
      v = 1 - u,
      f = (a, b, c, d) => v ** 3 * a + 3 * v * v * u * b + 3 * v * u * u * c + u ** 3 * d;
    return [f(257.5, 269.5, 271, 246), f(300.5, 279.6, 262, 262)];
  }
  return [246 - (L - 159), 262];
};
const pe = (b, t) => s => t + (b - t) * (1 - s) ** 1.8 + b * 0.34 * Math.exp(-s * 15);
const troncos = [
  { c: cotovelo, w: s => 41 - 7 * s, i: 0.1, d: 1.5, corte: 1, liso: 1, n: 26 },
  { c: volta(88, 318), w: s => 41 + 4 * Math.sin(s * 3.1) - 2 * s, i: 0.1, d: 1.7, corte: 1, liso: 1, n: 36 },
  { c: reta([346, 305], [456, 301]), w: () => 27, i: 0.62, d: 0.6, n: 9 },
  { c: reta([309, 384], [403, 132], -5), w: pe(42, 33), i: 0.3, d: 1.2, fim: 1, n: 24 },
  { c: reta([492, 384], [398, 128], 5), w: pe(42, 34), i: 0.45, d: 1.2, fim: 1, n: 24 },
  { c: reta([560, 384], [561, 134], 3), w: pe(43, 38), i: 0.6, d: 1.1, corte: 1, n: 26 },
  { c: reta([666, 303], [776, 306]), w: () => 27, i: 1.15, d: 0.6, n: 9 },
  { c: reta([812, 384], [717, 132], 5), w: pe(42, 33), i: 0.75, d: 1.2, fim: 1, n: 24 },
  { c: reta([628, 384], [722, 128], -5), w: pe(42, 34), i: 0.9, d: 1.2, fim: 1, n: 24 },
];
const brotos = [
  broto(160, 136, -8, 56, 26, 1.7, [
    [0.5, -62, 0.72],
    [0.72, 52, 0.82],
    [1, -6, 1.08],
  ]),
  broto(
    82,
    196,
    -58,
    34,
    34,
    1.9,
    [
      [0.55, 58, 0.55],
      [1, -8, 0.88],
    ],
    7,
  ),
  broto(
    218,
    247,
    4,
    20,
    -26,
    2.1,
    [
      [0.6, 64, 0.46],
      [1, -14, 0.56, 'o'],
    ],
    6,
  ),
  broto(118, 328, 34, 24, -20, 2.2, [[1, 4, 0.6]], 6),
  broto(396, 130, -20, 30, -10, 1.9, [[1, -22, 0.78]], 7),
  broto(405, 128, 14, 38, 18, 1.8, [
    [0.5, 62, 0.5],
    [1, 4, 1],
  ]),
  broto(357, 246, -62, 18, 34, 2.2, [[1, 2, 0.56]], 6),
  broto(549, 133, -26, 40, -12, 1.8, [
    [0.55, -54, 0.6],
    [1, 2, 0.95],
  ]),
  broto(563, 130, 4, 58, 10, 1.7, [
    [0.5, -58, 0.66],
    [0.66, 56, 0.74],
    [1, 2, 1.12],
  ]),
  broto(575, 135, 40, 28, -8, 2, [[1, 12, 0.7, 'o']], 6),
  broto(545, 262, -66, 24, 40, 2.2, [[1, -6, 0.66]], 6),
  broto(715, 128, -14, 40, -18, 1.9, [
    [0.5, -60, 0.5],
    [1, -4, 1],
  ]),
  broto(724, 130, 24, 28, 10, 2, [[1, 18, 0.76]], 7),
  broto(
    774,
    250,
    62,
    32,
    -30,
    2.2,
    [
      [0.5, -58, 0.5],
      [1, 4, 0.82],
    ],
    7,
  ),
  broto(704, 294, -10, 18, 14, 2.3, [[1, 0, 0.52]], 5),
];
const haste = (x, h, dx, i, fs) =>
  ramo(
    [
      [x, 200],
      [x, 200 - h * 0.4],
      [x + dx * 0.3, 200 - h * 0.7],
      [x + dx, 200 - h],
    ],
    4,
    i,
    1.1,
    fs,
  );
const parabens = palavra('PARABÉNS');
const [lp, la, lr, la2, lb, le, ln, ls] = parabens.inicios;
const ramosParabens = [
  broto(lp + 20, 134, -10, 50, 22, 1.5, [
    [0.5, -60, 0.7],
    [0.74, 52, 0.76],
    [1, -4, 1],
  ]),
  broto(la + 104, 130, 8, 46, 14, 1.6, [
    [0.55, -58, 0.62],
    [1, 2, 0.98],
  ]),
  broto(lr + 26, 134, 12, 44, -20, 1.8, [
    [0.55, 58, 0.6],
    [1, -4, 0.9],
  ]),
  broto(lr + 126, 190, 58, 26, -24, 2, [[1, 4, 0.7]], 6),
  broto(la2 + 104, 130, -12, 48, 14, 1.9, [
    [0.5, -58, 0.6],
    [0.7, 54, 0.66],
    [1, 2, 0.96],
  ]),
  broto(lb + 22, 134, -16, 42, 18, 2, [
    [0.55, -56, 0.6],
    [1, 0, 0.9],
  ]),
  broto(lb + 142, 300, 66, 24, -28, 2.3, [[1, 2, 0.66]], 6),
  broto(le + 18, 134, -28, 34, 16, 2.1, [[1, -6, 0.8]], 7),
  broto(ln + 150, 134, 6, 54, 12, 2.2, [
    [0.5, -58, 0.66],
    [0.7, 54, 0.7],
    [1, 2, 1.02],
  ]),
  broto(ln + 20, 134, -22, 28, 10, 2.2, [[1, -8, 0.7]], 6),
  broto(ls + 84, 148, 10, 46, 16, 2.4, [
    [0.55, -56, 0.62],
    [1, 4, 0.96],
  ]),
  broto(ls + 30, 224, -64, 22, 30, 2.5, [[1, 0, 0.62]], 6),
];
const especies = {
  parabens: {
    vb: `0 26 ${parabens.largura} 358`,
    troncos: parabens.troncos,
    det: 0.7,
    ramos: ramosParabens,
    largo: parabens.largura,
  },
  completa: { vb: '22 6 836 384', troncos, det: 1, ramos: brotos },
  compacta: { vb: '30 20 820 364', troncos, det: 0.4, ramos: brotos },
  mato: {
    vb: '0 0 256 200',
    ramos: [
      haste(28, 120, -10, 0.2, [
        [0.35, -60, 0.6],
        [0.55, 55, 0.6],
        [0.75, -45, 0.55],
        [1, -8, 0.7],
      ]),
      haste(70, 74, 14, 0.5, [
        [0.5, -50, 0.5],
        [1, 20, 0.65],
      ]),
      haste(118, 150, 8, 0.3, [
        [0.3, 58, 0.65],
        [0.48, -58, 0.65],
        [0.66, 52, 0.6],
        [0.84, -46, 0.55],
        [1, 8, 0.7, 'o'],
      ]),
      haste(166, 88, -12, 0.6, [
        [0.45, 56, 0.55],
        [0.7, -54, 0.5],
        [1, -14, 0.65],
      ]),
      haste(216, 130, 12, 0.4, [
        [0.32, -58, 0.6],
        [0.52, 56, 0.6],
        [0.74, -48, 0.55],
        [1, 12, 0.7],
      ]),
    ],
  },
  trepadeira: {
    vb: '0 0 1200 124',
    trilha: 1,
    ramos: [
      ramo(
        [
          [-10, 112],
          [120, 112],
          [190, 66],
          [330, 88],
          [470, 110],
          [560, 122],
          [690, 84],
          [820, 46],
          [900, 70],
          [1010, 64],
          [1100, 58],
          [1130, 44],
          [1180, 30],
        ],
        5,
        0.1,
        2,
        [
          [0.2, 20, 0.65],
          [0.3, 150, 0.6],
          [0.42, 10, 0.7],
          [0.54, 160, 0.5],
          [0.62, -6, 0.75],
          [0.72, 142, 0.65],
          [0.82, 14, 0.7, 'o'],
          [0.91, 150, 0.6],
          [1, 48, 0.7],
        ],
      ),
    ],
  },
};
/* Tronco: amostra a curva, com largura irregular e luz vinda do alto à esquerda */
const N = 56,
  LUZ = [-0.62, -0.78];
const talhar = (t, sem) => {
  const r = sorte(sem * 7919 + 13),
    f = [r() * 6, r() * 6, r() * 6],
    am = [];
  for (let j = 0; j <= N; j++) {
    const s = j / N,
      [x, y] = t.c(s),
      [a, b] = t.c(Math.max(0, s - 0.004)),
      [c, d] = t.c(Math.min(1, s + 0.004)),
      l = Math.hypot(c - a, d - b) || 1,
      n = [-(d - b) / l, (c - a) / l],
      L = t.w(s) / 2,
      z = t.liso ? Math.min(1, s / 0.08) : 1,
      o = 1 + z * (0.035 * Math.sin(s * 17 + f[0]) + 0.03 * Math.sin(s * 31 + f[1])),
      e = 1 + z * (0.035 * Math.sin(s * 19 + f[2]) + 0.03 * Math.sin(s * 37 + f[0]));
    am.push({ x, y, n, a: L * o, b: L * e, l: n[0] * LUZ[0] + n[1] * LUZ[1], s });
  }
  return am;
};
const em = (am, s) => {
  const k = lim(s, 0, 1) * N,
    i = Math.min(N - 1, Math.floor(k)),
    u = k - i,
    A = am[i],
    B = am[i + 1],
    m = (p, q) => p + (q - p) * u;
  return {
    x: m(A.x, B.x),
    y: m(A.y, B.y),
    n: [m(A.n[0], B.n[0]), m(A.n[1], B.n[1])],
    a: m(A.a, B.a),
    b: m(A.b, B.b),
    l: m(A.l, B.l),
    s,
  };
};
const lado = (o, u, k = 1) => {
  const L = (u < 0 ? o.a : o.b) * u * k;
  return (o.x + o.n[0] * L).toFixed(1) + ' ' + (o.y + o.n[1] * L).toFixed(1);
};
const faixa = (t, am, g, u0, u1) => {
  // polígono entre duas posições laterais, crescido até g
  const p = [],
    q = [],
    pts = am.filter(o => o.s < g);
  pts.push(em(am, g));
  const cresce = g < 0.999 && !t.corte,
    e = cresce ? 0.07 : 0.05;
  if (cresce || t.fim) for (const k of [0.2, 0.4, 0.6, 0.8, 0.93]) pts.push(em(am, g - e * (1 - k)));
  if (t.ini) for (const k of [0.07, 0.2, 0.4, 0.6, 0.8]) pts.push(em(am, 0.045 * k));
  pts.sort((a, b) => a.s - b.s);
  for (const o of pts) {
    let k = 1;
    if (cresce || t.fim) {
      const z = (o.s - (g - e)) / e;
      if (z > 0) k *= Math.sqrt(Math.max(0, 1 - z * z));
    }
    if (t.ini && o.s < 0.045) k *= Math.sqrt(Math.max(0, 1 - (1 - o.s / 0.045) ** 2));
    p.push(lado(o, u0(o), k));
    q.push(lado(o, u1(o), k));
  }
  return 'M' + p.join('L') + 'L' + q.reverse().join('L') + 'z';
};
const camadas = [
  ['m-base', () => -1, () => 1],
  ['m-luz', o => lim(o.l * 0.5 - 0.42, -1, 1), o => lim(o.l * 0.5 + 0.36, -1, 1)],
  ['m-brilho', o => o.l * 0.62 - 0.13, o => o.l * 0.62 + 0.13],
  ['m-sombra', () => -1, () => -1],
  ['m-sombra', () => 1, () => 1],
];
camadas[3][2] = o => -1 + Math.max(0, o.l) * 0.6;
camadas[4][1] = o => 1 - Math.max(0, -o.l) * 0.6;
// a luz bate no lado cuja normal aponta para ela; a sombra fica no lado oposto
const veios = (t, am, det, sem) => {
  const r = sorte(sem * 104729 + 7),
    h = [],
    n = Math.round(t.n * det * 2.3);
  for (let i = 0; i < n; i++) {
    const s0 = r() * 0.93,
      c = (0.05 + r() * 0.13) * (t.n > 30 ? 0.55 : t.n < 14 ? 1.9 : 1),
      s1 = Math.min(0.985, s0 + c),
      u = (r() * 2 - 1) * 0.86,
      v = u + (r() - 0.5) * 0.16,
      esp = (0.7 + r() * 1.5) / (det < 1 ? 0.6 : 1),
      p = [],
      q = [],
      f = r() * 6;
    for (let j = 0; j <= 8; j++) {
      const k = j / 8,
        o = em(am, s0 + (s1 - s0) * k),
        m = u + (v - u) * k + 0.045 * Math.sin(k * 7 + f),
        z = (Math.sin(k * Math.PI) * esp) / ((o.a + o.b) / 2);
      p.push(lado(o, m - z));
      q.push(lado(o, m + z));
    }
    h.push(
      `<path class="${r() < 0.68 ? 'v-esc' : 'v-cla'}" data-s="${s1.toFixed(3)}" d="M${p.join('L')}L${q.reverse().join('L')}z"/>`,
    );
  }
  return h.join('');
};
const aneis = am => {
  const o = am.at(-1),
    L = (o.a + o.b) / 2,
    g = (Math.atan2(o.n[1], o.n[0]) * 180) / Math.PI;
  return `<g class="corte" data-x="${o.x}" data-y="${o.y}" data-r="${g}"><ellipse class="c-casca" rx="${L + 1}" ry="${L * 0.46 + 1}"/><ellipse class="c-face" rx="${L - 3}" ry="${L * 0.46 - 2.5}"/>${[0.74, 0.52, 0.32, 0.13].map((k, i) => `<ellipse class="c-anel" cx="${i * 0.7}" rx="${(L - 3) * k}" ry="${(L * 0.46 - 2.5) * k}"/>`).join('')}<path class="c-anel" d="M1 0L${L * 0.55} ${-L * 0.13}M-1 1L${-L * 0.42} ${L * 0.17}"/></g>`;
};
const plantas = [],
  aCadaQuadro = [];
let rato = { x: -9e3, y: -9e3, vx: 0, vy: 0 },
  nid = 0;
const dCurva = p => {
  let s = `M${p[0].X.toFixed(1)} ${p[0].Y.toFixed(1)}`;
  for (let i = 1; i < p.length; i += 3)
    s += `C${[0, 1, 2].map(j => p.at(i + j).X.toFixed(1) + ' ' + p.at(i + j).Y.toFixed(1)).join(' ')}`;
  return s;
};
const ponto = (p, t) => {
  const n = (p.length - 1) / 3,
    k = Math.min(n - 1, Math.floor(t * n)),
    u = t * n - k,
    v = 1 - u,
    [a, b, c, d] = p.slice(k * 3, k * 3 + 4),
    f = e => v ** 3 * a[e] + 3 * v * v * u * b[e] + 3 * v * u * u * c[e] + u ** 3 * d[e];
  return [f('X'), f('Y')];
};
const traco = (e, g) => {
  e.style.display = g <= 0.004 ? 'none' : '';
  e.setAttribute('stroke-dasharray', g >= 1 ? 'none' : `${g} 2`);
};
const folha =
  '<path class="pec" d="M0 3Q1 -4 0 -10"/><path class="lam" d="M0 -8C-20 -18 -21 -45 5 -68C-3 -46 -4 -26 0 -8z"/><path class="lam esc" d="M0 -8C19 -17 23 -42 5 -68C-3 -46 -4 -26 0 -8z"/><path class="nerv" d="M0 -8C-4 -26 -3 -46 4 -65M-1.500 -20L-9 -29M-2 -31L-11 -41M-1.500 -42L-8 -51M-1.500 -20L8 -27M-2 -31L11 -38M-1.500 -42L10 -48"/>';
function plantar(svg) {
  const e = especies[svg.dataset.planta],
    id = 'base' + nid++;
  svg.setAttribute('viewBox', e.vb);
  svg.setAttribute('preserveAspectRatio', e.pa || 'xMidYMax meet');
  const am = (e.troncos || []).map(talhar);
  svg.innerHTML =
    (e.trilha
      ? `<path class="trilha" d="M${e.ramos[0].p[0].join(' ')}C${e.ramos[0].p
          .slice(1)
          .map(q => q.join(' '))
          .join(' ')}"/>`
      : '') +
    (e.troncos
      ? `<clipPath id="${id}"><path d="${e.largo ? `M0 0H${e.largo}V377H0z` : 'M0 0H900V376Q858 374 815 376T735 376T650 376T560 376T480 376T400 376T310 376T170 380T0 380z'}"/></clipPath><g clip-path="url(#${id})">${e.troncos.map((t, i) => `<g class="tronco">${camadas.map(c => `<path class="${c[0]}"/>`).join('')}${veios(t, am[i], e.det, i + 1)}${t.corte ? aneis(am[i]) : ''}</g>`).join('')}</g>`
      : '') +
    '<g class="vivo">' +
    e.ramos
      .map(
        r =>
          `<g>${r.no ? '<g class="no"><ellipse class="no-borda" rx="10" ry="6.500"/><ellipse class="no-fundo" rx="6.500" ry="3.800"/></g>' : ''}${[1, 0.86, 0.72, 0.58, 0.44, 0.3, 0.15].map((g, j) => `<path class="cau${r.no && j > 2 ? ' lenho' + j : ''}" pathLength="1" stroke-width="${(r.w * (0.4 + 0.1 * j)).toFixed(2)}" data-g="${g}"/>`).join('')}${r.no ? '<path class="no-frente" d="M-8.500 1Q0 8 8.500 1"/>' : ''}</g>`,
      )
      .join('') +
    '</g><g class="folhas-vivas">' +
    e.ramos.map(r => r.f.map(f => `<g class="${f[3] || ''}">${folha}</g>`).join('')).join('') +
    '</g>';
  const gs = [...svg.querySelector('.vivo').children],
    fs = [...svg.querySelector('.folhas-vivas').children];
  let fi = 0;
  const P = {
    svg,
    t0: performance.now(),
    e,
    visivel: true,
    troncos: [...svg.querySelectorAll('.tronco')].map((g, i) => ({
      g,
      t: e.troncos[i],
      am: am[i],
      cam: [...g.children].slice(0, 5),
      v: [...g.querySelectorAll('[data-s]')].map(el => ({ el, s: +el.dataset.s })),
      corte: g.querySelector('.corte'),
      ult: -1,
      nos: [],
    })),
    ramos: e.ramos.map((r, i) => ({
      r,
      cam: [...gs[i].querySelectorAll('.cau')],
      p: r.p.map(([x, y], j, a) => ({ x, y, X: x, Y: y, dx: 0, dy: 0, vx: 0, vy: 0, k: (j / (a.length - 1)) ** 1.3 })),
      f: r.f.map(([t, a, s]) => ({ el: fs[fi++], t, a, s, g: 0, v: 0 })),
    })),
  };
  e.ramos.forEach((r, i) => {
    if (!r.no || !am.length) return;
    let m = { d: 1e9 };
    am.forEach((a, t) =>
      a.forEach(o => {
        const d = Math.hypot(o.x - r.no[0], o.y - r.no[1]);
        if (d < m.d) m = { d, t, s: o.s };
      }),
    );
    const els = [...gs[i].querySelectorAll('.no,.no-frente')];
    for (const el of els) el.style.display = 'none';
    P.troncos[m.t].nos.push({ no: r.no, s: m.s, els });
  });
  new IntersectionObserver(x => {
    P.visivel = x.at(-1).isIntersecting;
  }).observe(svg);
  for (let i = plantas.length; i--;) if (!plantas[i].svg.isConnected) plantas.splice(i, 1);
  plantas.push(P);
  if (calmo) quadro(P, 1e9, 0);
  return P;
}
function quadro(P, agora, dt) {
  const s = calmo ? 99 : (agora - P.t0) / 1000,
    m = calmo ? null : P.svg.getScreenCTM();
  let q = { x: -9e3, y: -9e3 },
    esc = 1;
  if (m && m.a) {
    esc = 1 / m.a;
    q = { x: (rato.x - m.e) * esc, y: (rato.y - m.f) * esc };
  }
  const R = Math.max(130, 70 * esc),
    vento = calmo ? 0 : 1;
  for (const T of P.troncos) {
    const g = suave((s - T.t.i) / T.t.d);
    if (g === T.ult) continue;
    T.ult = g;
    T.g.style.display = g < 0.06 ? 'none' : '';
    if (g < 0.06) {
      for (const n of T.nos) for (const el of n.els) el.style.display = 'none';
      continue;
    }
    camadas.forEach((c, i) => T.cam[i].setAttribute('d', faixa(T.t, T.am, g, c[1], c[2])));
    for (const v of T.v) v.el.style.display = v.s < g - 0.03 || g === 1 ? '' : 'none';
    const o = em(T.am, g),
      F = T.am.at(-1);
    if (T.corte)
      T.corte.setAttribute(
        'transform',
        `translate(${o.x} ${o.y}) rotate(${(Math.atan2(o.n[1], o.n[0]) * 180) / Math.PI}) scale(${(o.a + o.b) / (F.a + F.b)})`,
      );
    // os nós já vêm na casca: os da ponta sobem com ela, os outros aparecem quando o tronco passa
    for (const n of T.nos) {
      const [x, y, a, w] = n.no,
        topo = n.s > 0.86;
      let px = x,
        py = y;
      if (topo && T.corte) {
        px += o.x - F.x;
        py += o.y - F.y;
      } else if (topo) {
        const c = em(T.am, g - 0.05),
          k = lim((g - 0.97) / 0.03, 0, 1) ** 2;
        px = c.x + (x - c.x) * k;
        py = c.y + (y - c.y) * k;
      }
      for (const el of n.els) {
        el.style.display = topo || g >= Math.min(1, n.s + 0.05) ? '' : 'none';
        el.setAttribute('transform', `translate(${px} ${py}) rotate(${a}) scale(${w})`);
      }
    }
  }
  for (const b of P.ramos) {
    for (const o of b.p) {
      if (o.k && dt) {
        const ex = o.X - q.x,
          ey = o.Y - q.y,
          d = Math.hypot(ex, ey) || 1,
          f = d < R ? (1 - d / R) ** 1.5 : 0;
        const ax = o.k * (f * ((ex / d) * 24 + lim(rato.vx, -30, 30) * 1) + Math.sin(s * 1.2 + o.x * 0.012) * 2.6),
          ay = o.k * f * ((ey / d) * 16 + lim(rato.vy, -30, 30) * 0.6);
        o.vx += ((ax - o.dx) * 70 - o.vx * 8) * dt;
        o.vy += ((ay - o.dy) * 70 - o.vy * 8) * dt;
        o.dx += o.vx * dt;
        o.dy += o.vy * dt;
      }
      o.X = o.x + o.dx;
      o.Y = o.y + o.dy;
    }
    const max = P.svg.dataset.max === undefined ? 1 : +P.svg.dataset.max,
      g = Math.min(max, suave((s - b.r.i) / b.r.d)),
      d = dCurva(b.p);
    for (const c of b.cam) {
      c.setAttribute('d', d);
      traco(c, g * c.dataset.g);
    }
    for (const l of b.f) {
      const [x, y] = ponto(b.p, l.t),
        z0 = (s - b.r.i - b.r.d * (1 - Math.cbrt(1 - Math.min(l.t, 0.985))) * 0.98) / 0.9,
        z = salto(z0 * 1.15) * l.s,
        abre = 0.12 + 0.88 * suave((z0 - 0.12) / 0.95);
      if (dt) {
        const ex = x - q.x,
          ey = y - q.y,
          dd = Math.hypot(ex, ey) || 1,
          f = dd < R ? (1 - dd / R) ** 1.2 : 0,
          sobe = Math.cos((l.a * Math.PI) / 180) >= 0 ? 1 : -1;
        const alvo =
          f * (ex > 0 ? 1 : -1) * sobe * 44 +
          f * lim(rato.vx, -30, 30) * sobe * 1.3 +
          vento * 5 * Math.sin(s * 1.7 + x * 0.03 + l.a);
        l.v += ((alvo - l.g) * 80 - l.v * 7) * dt;
        l.g += l.v * dt;
      }
      l.el.style.display = z <= 0.01 || l.t > max ? 'none' : '';
      l.el.setAttribute(
        'transform',
        `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(l.a + l.g - (1 - abre) * 34).toFixed(1)}) scale(${(z * abre).toFixed(3)} ${z.toFixed(3)})`,
      );
    }
  }
}
const crescer = svg => {
  const p = plantas.find(p => p.svg === svg);
  if (p) p.t0 = performance.now();
};
const mover = e => {
  if (rato.x > -9e3) {
    rato.vx = rato.vx * 0.6 + (e.clientX - rato.x) * 0.4;
    rato.vy = rato.vy * 0.6 + (e.clientY - rato.y) * 0.4;
  }
  rato.x = e.clientX;
  rato.y = e.clientY;
};
addEventListener('pointermove', mover, { passive: true });
addEventListener('pointerdown', mover, { passive: true });
document.documentElement.addEventListener('pointerleave', () => {
  rato = { x: -9e3, y: -9e3, vx: 0, vy: 0 };
});
addEventListener('pointerup', e => {
  if (e.pointerType === 'touch') rato = { x: -9e3, y: -9e3, vx: 0, vy: 0 };
});

const animar = () => {
  if (!calmo) {
    let antes = performance.now();
    const passo = t => {
      const dt = Math.min(0.032, Math.max(0, (t - antes) / 1000));
      antes = t;
      for (const p of plantas) if (p.visivel) quadro(p, t, dt);
      for (const f of aCadaQuadro) f(t / 1000, dt);
      rato.vx *= 0.88;
      rato.vy *= 0.88;
      requestAnimationFrame(passo);
    };
    requestAnimationFrame(passo);
  }
};
export { plantar, crescer, animar, calmo, rato, sorte, lim, suave, aCadaQuadro };
