/* Estimativa das notas que faltam. Cada pista entra com um peso: quanto mais notas ela tem, mais pesa, até um teto. */
import { ativas, calcularCR } from './cr.js';
export const PESOS = { geral: 4, area: 1, carga: 0.5, semelhante: 2, recente: 3, teto: 6 };
const VAZIAS = new Set([
  'de',
  'da',
  'do',
  'das',
  'dos',
  'e',
  'a',
  'o',
  'as',
  'os',
  'para',
  'em',
  'na',
  'no',
  'por',
  'i',
  'ii',
  'iii',
  'iv',
  'v',
  'vi',
]);
const COMUNS = ['adminis', 'gestao', 'introdu', 'aplicad', 'geral', 'topicos', 'estudos', 'elabora', 'analise'];
const raizes = s =>
  new Set(
    (s ?? '')
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter(p => p.length > 1 && !VAZIAS.has(p))
      .map(p => p.slice(0, 7))
      .filter(p => !COMUNS.includes(p)),
  );
export function semelhanca(a, b) {
  const x = raizes(a),
    y = raizes(b);
  if (!x.size || !y.size) return 0;
  let n = 0;
  for (const p of x) if (y.has(p)) n++;
  return n / (x.size + y.size - n);
}
const media = l => {
  let p = 0,
    h = 0;
  for (const c of l) {
    p += c.nota * c.ch;
    h += c.ch;
  }
  return h ? p / h : null;
};

/* base: notas já lançadas {nome, ch, nota, semestre, area}. Devolve a nota e as pistas usadas. */
export function estimar(alvo, base, W = PESOS) {
  if (!base.length) return null;
  const pistas = [],
    add = (tipo, l, peso) => {
      if (l.length && peso) pistas.push({ tipo, media: media(l), notas: l.length, peso });
    };
  const cheio = l => Math.min(l.length, W.teto);
  add('geral', base, W.geral);
  const area = base.filter(c => c.area === alvo.area);
  add('area', area, W.area * cheio(area));
  const carga = base.filter(c => c.ch === alvo.ch);
  add('carga', carga, W.carga * cheio(carga));
  const sem = base.map(c => ({ ...c, s: semelhanca(alvo.nome, c.nome) })).filter(c => c.s >= 0.5);
  add(
    'semelhante',
    sem,
    W.semelhante *
      Math.min(
        3,
        sem.reduce((a, c) => a + c.s, 0),
      ),
  );
  const ult = [...new Set(base.map(c => c.semestre))].sort().slice(-2),
    rec = base.filter(c => ult.includes(c.semestre));
  add('recente', rec, W.recente * Math.min(1, rec.length / 4));
  const total = pistas.reduce((a, p) => a + p.peso, 0);
  return {
    nota: Math.min(10, Math.max(0, pistas.reduce((a, p) => a + p.media * p.peso, 0) / total)),
    pistas: pistas.map(p => ({ ...p, peso: p.peso / total })),
  };
}
export const baseDeNotas = (e, areaDe) =>
  calcularCR(e).entram.map(c => ({
    id: c.id,
    codigo: c.codigo,
    nome: c.nome,
    ch: c.ch,
    nota: c.nota,
    semestre: c.semestre,
    area: areaDe(c),
  }));

/* Refaz o passado: prevê cada semestre só com os anteriores e mede o erro. */
export function testarNoPassado(base, W = PESOS) {
  const ss = [...new Set(base.map(c => c.semestre))].sort(),
    erros = [];
  for (const s of ss.slice(1)) {
    const antes = base.filter(c => c.semestre < s);
    if (antes.length < 5) continue;
    const cr = media(antes);
    for (const c of base.filter(c => c.semestre === s))
      erros.push({ semestre: s, ch: c.ch, nome: c.nome, nota: c.nota, prev: estimar(c, antes, W).nota, simples: cr });
  }
  if (!erros.length) return null;
  const abs = k => erros.reduce((a, x) => a + Math.abs(x.nota - x[k]), 0) / erros.length;
  return { n: erros.length, erro: abs('prev'), erroSimples: abs('simples'), erros };
}

const SEM_NOTA = 15; // abaixo disso são registros como homologação e ENADE, sem nota
/* O que ainda falta e deve gerar nota: em andamento, obrigatórias pendentes e horas de optativas a escolher. */
export function oQueFalta(e, areaDe) {
  const and = ativas(e).filter(c => c.situacao === 'em_andamento'),
    itens = and.map(c => ({
      chave: c.codigo,
      codigo: c.codigo,
      nome: c.nome,
      ch: c.ch,
      area: areaDe(c),
      tipo: 'andamento',
    }));
  const feitas = new Set([
    ...ativas(e)
      .filter(c => ['aprovada', 'dispensada', 'cumprida', 'incorporada'].includes(c.situacao))
      .map(c => c.codigo),
    ...and.map(c => c.codigo),
  ]);
  for (const q of e.curriculo.equivalencias) if (feitas.has(q.por)) feitas.add(q.cumpriu);
  for (const p of e.curriculo.pendentes)
    if (!feitas.has(p.codigo) && p.ch >= SEM_NOTA)
      itens.push({ chave: p.codigo, codigo: p.codigo, nome: p.nome, ch: p.ch, area: areaDe(p), tipo: 'obrigatoria' });
  const blocos = (h, nome, tipo) => {
    for (let i = 1; h >= SEM_NOTA; i++, h -= 60)
      itens.push({ chave: `${tipo}-${i}`, codigo: null, nome: `${nome} ${i}`, ch: Math.min(60, h), area: null, tipo });
  };
  const p = e.curriculo.pendente,
    soma = l => l.reduce((a, c) => a + c.ch, 0),
    novas = t =>
      soma(
        ativas(e).filter(
          c =>
            t.includes(c.natureza) && (c.situacao === 'em_andamento' || (c.situacao === 'aprovada' && !c.noHistorico)),
        ),
      );
  if (p?.optativas != null) blocos(p.optativas - novas(['OP', 'EP']), 'Optativa a escolher', 'optativa');
  else if (!e.curriculo.pendentes.length && e.curriculo.exigido?.total) {
    const ok = e.curriculo.integralizado?.total ?? soma(ativas(e).filter(c => c.situacao === 'aprovada'));
    blocos(e.curriculo.exigido.total - ok - soma(and), 'Disciplina a cursar', 'aberta');
  }
  return itens;
}
export function projetar(e, areaDe) {
  const base = baseDeNotas(e, areaDe),
    r = calcularCR(e);
  if (!base.length) return null;
  const itens = oQueFalta(e, areaDe).map(i => {
    const x = estimar(i, base),
      s = e.simulacao.notas[i.chave];
    return { ...i, estimada: x.nota, pistas: x.pistas, simulada: s ?? null };
  });
  const P0 = r.valor * r.horas,
    H0 = r.horas,
    H = itens.reduce((a, i) => a + i.ch, 0),
    cr = (l, f) => {
      let p = P0,
        h = H0;
      for (const i of l) {
        p += f(i) * i.ch;
        h += i.ch;
      }
      return p / h;
    };
  const and = itens.filter(i => i.tipo === 'andamento'),
    sim = i => i.simulada ?? i.estimada,
    est = i => i.estimada,
    teste = testarNoPassado(base);
  let desvio = 1;
  if (teste) {
    const g = new Map();
    for (const x of teste.erros) g.set(x.semestre, [...(g.get(x.semestre) ?? []), x]);
    const d = [...g.values()].map(l => {
      const h = l.reduce((a, x) => a + x.ch, 0);
      return Math.abs(l.reduce((a, x) => a + (x.nota - x.prev) * x.ch, 0) / h);
    });
    desvio = d.reduce((a, x) => a + x, 0) / d.length;
  }
  const lim = v => Math.min(10, Math.max(0, v));
  return {
    atual: r.valor,
    pontos: P0,
    horasFeitas: H0,
    horas: H,
    itens,
    media: H ? itens.reduce((a, i) => a + i.estimada * i.ch, 0) / H : null,
    estimado: cr(itens, est),
    baixo: cr(itens, i => lim(i.estimada - desvio)),
    alto: cr(itens, i => lim(i.estimada + desvio)),
    desvio,
    teste,
    simulado: cr(itens, sim),
    temSimulacao: itens.some(i => i.simulada !== null),
    semestre: and.length ? cr(and, sim) : null,
    maximo: cr(itens, () => 10),
    minimo: cr(itens, () => 0),
  };
}
/* Média necessária no que falta para chegar à meta. null quando não falta nada. */
export const mediaNecessaria = (p, meta) => (p.horas ? (meta * (p.horasFeitas + p.horas) - p.pontos) / p.horas : null);
export const paraCima = v => Math.ceil(v * 10 - 1e-9) / 10;
