// PARABÉNS em troncos, no mesmo desenho do logo. Cada letra começa em x e cresce do chão (y 384) para cima.
const reta =
  (a, b, q = 0) =>
  t => [a[0] + (b[0] - a[0]) * t + q * Math.sin(t * Math.PI), a[1] + (b[1] - a[1]) * t];
const pe = (b, t) => s => t + (b - t) * (1 - s) ** 1.8 + b * 0.3 * Math.exp(-s * 15);
const igual = v => () => v;
// curva feita de trechos cúbicos seguidos
const curva = pontos => t => {
  const n = (pontos.length - 1) / 3,
    k = Math.min(n - 1, Math.floor(t * n)),
    u = t * n - k,
    v = 1 - u,
    [a, b, c, d] = pontos.slice(k * 3, k * 3 + 4);
  return [0, 1].map(i => v ** 3 * a[i] + 3 * v * v * u * b[i] + 3 * v * u * u * c[i] + u ** 3 * d[i]);
};
const haste = (x, i) => ({ c: reta([x, 384], [x + 1, 134], 3), w: pe(42, 37), i, d: 1.1, corte: 1, n: 24 });
// barriga de P, R e B: sai do tronco, dá a volta e retorna
const barriga = (x, alto, baixo, largura, i) => {
  const m = (alto + baixo) / 2,
    r = (baixo - alto) * 0.27;
  return {
    c: curva([
      [x, alto],
      [x + largura * 0.5, alto - 2],
      [x + largura, m - r * 1.5],
      [x + largura, m],
      [x + largura, m + r * 1.5],
      [x + largura * 0.5, baixo + 2],
      [x, baixo],
    ]),
    w: igual(33),
    i,
    d: 1.1,
    n: 22,
  };
};
const braco = (x, y, l, i, w = 31) => ({ c: reta([x, y + 2], [x + l, y]), w: igual(w), i, d: 0.6, fim: 1, n: 9 });
const letras = {
  P: (x, i) => [barriga(x + 24, 152, 272, 118, i + 0.45), haste(x + 24, i)],
  A: (x, i) => [
    { c: reta([x + 54, 305], [x + 142, 303]), w: igual(26), i: i + 0.5, d: 0.5, n: 9 },
    { c: reta([x + 20, 384], [x + 106, 132], -5), w: pe(41, 33), i, d: 1.1, fim: 1, n: 24 },
    { c: reta([x + 188, 384], [x + 100, 128], 5), w: pe(41, 34), i: i + 0.12, d: 1.1, fim: 1, n: 24 },
  ],
  R: (x, i) => [
    { c: reta([x + 142, 384], [x + 58, 262], 4), w: pe(40, 33), i: i + 0.25, d: 0.8, n: 14 },
    barriga(x + 24, 152, 266, 112, i + 0.45),
    haste(x + 24, i),
  ],
  B: (x, i) => [barriga(x + 24, 256, 366, 122, i + 0.35), barriga(x + 24, 152, 252, 100, i + 0.55), haste(x + 24, i)],
  É: (x, i) => [
    braco(x + 30, 366, 104, i + 0.3, 33),
    braco(x + 30, 258, 84, i + 0.5, 28),
    braco(x + 30, 152, 100, i + 0.7),
    haste(x + 24, i),
    { c: reta([x + 62, 106], [x + 96, 66]), w: s => 20 + 8 * s, i: i + 1.1, d: 0.5, ini: 1, fim: 1, n: 7 },
  ],
  N: (x, i) => [
    haste(x + 24, i),
    { c: reta([x + 150, 372], [x + 26, 142], 0), w: igual(34), i: i + 0.2, d: 1, n: 24 },
    haste(x + 152, i + 0.3),
  ],
  S: (x, i) => [
    {
      c: curva([
        [x + 14, 326],
        [x + 26, 384],
        [x + 142, 380],
        [x + 142, 314],
        [x + 142, 252],
        [x + 24, 264],
        [x + 24, 202],
        [x + 24, 138],
        [x + 128, 134],
        [x + 142, 186],
      ]),
      w: s => 40 - 4 * s,
      i,
      d: 1.6,
      corte: 1,
      liso: 1,
      n: 36,
    },
  ],
};
const LARGURA = { P: 160, A: 222, R: 182, B: 176, É: 156, N: 202, S: 178 };
/* Devolve os troncos da palavra, o x de cada letra e a largura total. */
export function palavra(texto, atraso = 0.1, passo = 0.16) {
  let x = 14;
  const troncos = [],
    inicios = [];
  [...texto].forEach((l, k) => {
    inicios.push(x);
    troncos.push(...letras[l](x, atraso + k * passo));
    x += LARGURA[l];
  });
  return { troncos, inicios, largura: x };
}
