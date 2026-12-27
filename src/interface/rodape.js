/* Rodapé: um gramado onde as palavras são cortadas na grama. O texto real fica no HTML; o desenho é só visual. */
import { $, noEscuro } from './util.js';
import { calmo, rato, sorte, lim, suave, aCadaQuadro } from './plantas.js';
const TONS = {
  claro: {
    chao: '#174a32',
    alta: ['#1d5636', '#2a6b41', '#3c814e'],
    letra: '#cfe39f',
    curta: ['#e2f0c4', '#b4d284', '#dbebb4'],
  },
  escuro: {
    chao: '#0f2f20',
    alta: ['#14402a', '#1b5135', '#286543'],
    letra: '#bcd98a',
    curta: ['#d6eab0', '#a0c26f', '#cbe39c'],
  },
};
const DOURADO = {
  claro: {
    chao: '#7a560f',
    alta: ['#8a6212', '#a87a18', '#c4932a'],
    letra: '#fff0b8',
    curta: ['#fff6d6', '#f3d987', '#ffefb0'],
  },
  escuro: {
    chao: '#3a2a08',
    alta: ['#4a360b', '#624810', '#7d5d17'],
    letra: '#f6dc8c',
    curta: ['#ffeeb4', '#d9b451', '#f3d67e'],
  },
};
const tons = () =>
  (document.documentElement.classList.contains('dourado') ? DOURADO : TONS)[noEscuro() ? 'escuro' : 'claro'];
const largo = () => matchMedia('(min-width:956px)').matches; // a mesma largura em que a placa vai para o lado, em rodape.css
const LINHA = 7,
  PASSO = 6,
  CORTE = 2.6,
  FONTE = '600 100px Jost, Futura, "Century Gothic", sans-serif';
const G = { w: 0, h: 0, l: [], letras: null, t: calmo ? 99 : -1, visivel: false, restos: [], resto: 0, custo: 0 };
let el, fundo, frente;
function semear() {
  const w = el.clientWidth,
    h = el.clientHeight;
  if (!w || (w === G.w && h === G.h)) return;
  G.w = w;
  G.h = h;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  for (const c of [fundo, frente]) {
    c.canvas.width = w * dpr;
    c.canvas.height = h * dpr;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  // As letras viram uma máscara: dentro dela a grama é curta, fora dela é alta.
  const m = document.createElement('canvas');
  m.width = w;
  m.height = h;
  const x = m.getContext('2d', { willReadFrequently: true });
  x.font = FONTE;
  x.fillStyle = tons().letra;
  x.textBaseline = 'alphabetic';
  const lado = largo(),
    margem = Math.max(18, w * 0.035),
    area = lado ? w - margem * 2 - 330 : w - margem * 2,
    A = 'Idealizado e criado por',
    B = 'Ney Márcio';
  const fb = Math.min(lado ? 132 : 84, (area / x.measureText(B).width) * 100),
    fa = Math.min(fb * 0.46, (area / x.measureText(A).width) * 100),
    alto = fa * 0.95 + fb * 0.98,
    y0 = lado ? (h + 18 - alto) / 2 : 44;
  const escreve = (t, f, y) => {
    x.font = FONTE.replace('100px', f.toFixed(1) + 'px');
    x.fillText(t, margem, y);
  };
  escreve(A, fa, y0 + fa * 0.78);
  escreve(B, fb, y0 + fa * 0.95 + fb * 0.84);
  G.letras = m;
  const px = x.getImageData(0, 0, w, h).data,
    dentro = (a, b) => a >= 0 && b >= 0 && a < w && b < h && px[((b | 0) * w + (a | 0)) * 4 + 3] > 110;
  const r = sorte(Math.round(w * 7 + h) + 3),
    pe = h - 30;
  G.l = [];
  for (let y = 24; y < h + 16; y += LINHA) {
    const linha = { frente: y > pe, tufos: [] };
    G.l.push(linha);
    for (let a = -4; a < w + 4; a += PASSO) {
      const bx = a + r() * PASSO,
        by = y + (r() - 0.5) * LINHA,
        c = (y < 34 ? 13 : 15) + r() * 9,
        v = (r() - 0.5) * 7,
        corta = dentro(bx, by);
      let curto = c;
      if (corta) curto = 3 + r() * 2.5;
      else
        for (let d = 2; d <= c; d += 2)
          if (dentro(bx + (v * d) / c, by - d)) {
            curto = Math.max(2, d - 1);
            break;
          }
      linha.tufos.push({
        x: bx,
        y: by,
        c,
        curto,
        corta,
        v,
        e: 1.5 + r() * 1,
        tom: Math.floor(r() * 3),
        quando: lim((bx - margem) / area, 0, 1) * CORTE + r() * 0.06,
        solto: r() < 0.22,
      });
    }
  }
}
function desenhar(s, dt) {
  semear();
  if (!G.l.length) return;
  const cor = tons(),
    { w, h, t } = G,
    b = el.getBoundingClientRect(),
    mx = rato.x - b.left,
    my = rato.y - b.top;
  fundo.clearRect(0, 0, w, h);
  frente.clearRect(0, 0, w, h);
  fundo.fillStyle = cor.chao;
  fundo.fillRect(0, 22, w, h);
  // O chão claro das letras aparece junto com a passagem do corte.
  const margem = Math.max(18, w * 0.035),
    area = largo() ? w - margem * 2 - 330 : w - margem * 2,
    ate = t < 0 ? 0 : t > CORTE + 0.4 ? w : margem + (area * t) / CORTE;
  if (ate > 0) {
    fundo.save();
    fundo.beginPath();
    fundo.rect(0, 0, ate, h);
    fundo.clip();
    fundo.drawImage(G.letras, 0, 0);
    fundo.restore();
  }
  for (const { frente: naFrente, tufos } of G.l) {
    const c = naFrente ? frente : fundo,
      p = [new Path2D(), new Path2D(), new Path2D(), new Path2D(), new Path2D(), new Path2D()];
    for (const o of tufos) {
      const k = t < 0 ? 0 : suave((t - o.quando) / 0.22),
        L = o.c + (o.curto - o.c) * k;
      if (o.corta && k > 0 && !o.foi) {
        o.foi = 1;
        if (o.solto && !calmo && t < CORTE + 1 && G.restos.length < 220)
          G.restos.push({
            x: o.x,
            y: o.y - 8,
            vx: 30 + Math.random() * 90,
            vy: -60 - Math.random() * 90,
            g: Math.random() * 6,
            vida: 1,
          });
      }
      const ex = o.x - mx,
        ey = o.y - my,
        perto = calmo ? 0 : Math.max(0, 1 - Math.hypot(ex, ey) / 90) * 12 * (ex < 0 ? -1 : 1),
        vento = calmo ? 0 : Math.sin(s * 1.5 + o.x * 0.018 + o.y * 0.02) * 2.6 + Math.sin(s * 3.1 + o.x * 0.06) * 0.8,
        v = ((o.v + perto + vento) * L) / o.c,
        q = p[(o.corta && k > 0.5 ? 3 : 0) + o.tom];
      q.moveTo(o.x - o.e, o.y);
      q.quadraticCurveTo(o.x + v * 0.2 - o.e * 0.5, o.y - L * 0.6, o.x + v, o.y - L);
      q.quadraticCurveTo(o.x + v * 0.2 + o.e, o.y - L * 0.6, o.x + o.e, o.y);
    }
    for (let i = 0; i < 6; i++) {
      c.fillStyle = i < 3 ? cor.alta[i] : cor.curta[i - 3];
      c.fill(p[i]);
    }
  }
  G.restos = G.restos.filter(o => (o.vida -= dt * 0.9) > 0);
  frente.fillStyle = cor.letra;
  for (const o of G.restos) {
    o.vy += 260 * dt;
    o.x += o.vx * dt;
    o.y += o.vy * dt;
    o.g += dt * 7;
    frente.save();
    frente.globalAlpha = Math.min(1, o.vida * 2);
    frente.translate(o.x, o.y);
    frente.rotate(o.g);
    frente.fillRect(-3.5, -0.9, 7, 1.8);
    frente.restore();
  }
}
export const redesenharRodape = () => {
  if (!el) return;
  G.w = 0;
  if (G.t > 0) G.t = 99;
  desenhar(0, 0);
};
export function rodape() {
  el = $('relva');
  [fundo, frente] = [...el.querySelectorAll('canvas')].map(c => c.getContext('2d'));
  const comecar = () => {
    G.w = 0;
    desenhar(0, 0);
  };
  comecar();
  document.fonts?.load('600 100px Jost', 'Ney').then(comecar, () => {});
  new ResizeObserver(() => {
    if (el.clientWidth !== G.w || el.clientHeight !== G.h) {
      if (G.t > 0) G.t = 99;
      desenhar(0, 0);
    }
  }).observe(el);
  if (calmo) return;
  new IntersectionObserver(
    ([i]) => {
      G.visivel = i.isIntersecting;
      if (i.intersectionRatio >= 0.55 && G.t < 0 && $('abertura').hidden) G.t = 0;
    },
    { threshold: [0, 0.3, 0.55, 0.8] },
  ).observe(el);
  aCadaQuadro.push((s, dt) => {
    if (!G.visivel) return;
    G.resto += dt;
    if (G.resto < (G.custo > 12 ? 1 / 18 : 1 / 40)) return; // aparelho lento desenha menos vezes
    const ini = performance.now();
    const d = Math.min(G.resto, 0.1);
    G.resto = 0;
    if (G.t >= 0 && G.t < 90) G.t += d;
    desenhar(s, d);
    G.custo = G.custo * 0.9 + (performance.now() - ini) * 0.1;
  });
}
