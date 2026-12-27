// Área de cada disciplina. Ordem de prioridade: 1) a que você escolheu; 2) a que você escolheu para uma disciplina de nome parecido;
// 3) a regra do conjunto de áreas em uso, pelo nome. Nas regras vale a primeira que combinar.
import { ativas } from './cr.js';
import { semelhanca } from './projecao.js';
import { CURSOS } from '../conteudo/cursos.gerado.js';
const simples = s => (s ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
// Um termo vale do começo de uma palavra em diante, sem ligar para acentos e maiúsculas.
const regra = termos =>
  new RegExp(
    `(?:^|[^a-z0-9])(?:${termos
      .map(t =>
        simples(t)
          .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
          .replace(/\s+/g, '\\s+'),
      )
      .join('|')})`,
  );
export const OUTRAS = 'Outras';
/* Um conjunto por arquivo da pasta cursos/, com o geral por penúltimo, mais o vazio, para quem prefere criar tudo. */
export const CONJUNTOS = Object.fromEntries([
  ...Object.entries(CURSOS)
    .sort(([a, x], [b, y]) => (a === 'geral') - (b === 'geral') || x.curso.localeCompare(y.curso, 'pt-BR'))
    .map(([k, c]) => [
      k,
      {
        nome: c.curso,
        regras: Object.entries(c.areas).map(([a, t]) => [a, regra(t)]),
        codigos: c.disciplinas ?? {},
        cursos: c.nomesNoHistorico.map(simples),
      },
    ]),
  ['minhas', { nome: 'Só as que eu criar', regras: [], codigos: {}, cursos: [] }],
]);
const ordenar = l =>
  [...new Set(l)]
    .filter(a => a !== OUTRAS)
    .sort((a, b) => a.localeCompare(b, 'pt-BR'))
    .concat(OUTRAS);
export const AREAS = ordenar(CONJUNTOS.administracao.regras.map(r => r[0]));
export const areaSugerida = (nome, conjunto = 'administracao', codigo = null) =>
  CONJUNTOS[conjunto].codigos[codigo] ??
  CONJUNTOS[conjunto].regras.find(([, r]) => r.test(simples(nome)))?.[0] ??
  OUTRAS;
/* Conjunto do curso escrito no histórico, ou null se ninguém escreveu um arquivo para ele ainda. */
export function conjuntoDoCurso(curso) {
  const n = simples(curso),
    l = Object.entries(CONJUNTOS)
      .flatMap(([k, c]) => c.cursos.filter(t => n === t || n.startsWith(t + ' ')).map(t => [t.length, k]))
      .sort((a, b) => b[0] - a[0]);
  return l[0]?.[1] ?? null;
}
/* A sua escolha vale primeiro; depois, o curso do histórico. Sem curso informado, continua Administração, como sempre foi.
   Uma escolha que não existe nesta cópia da GAIA (veio de um backup de outra) é ignorada, sem perder nada. */
export const conjuntoDe = e =>
  e.conjunto && Object.hasOwn(CONJUNTOS, e.conjunto)
    ? e.conjunto
    : !e.curriculo?.curso
      ? 'administracao'
      : (conjuntoDoCurso(e.curriculo.curso) ?? 'geral');
export const areasDe = e =>
  ordenar([
    ...CONJUNTOS[conjuntoDe(e)].regras.map(r => r[0]),
    ...(e.areasProprias ?? []),
    ...Object.values(e.areas ?? {}),
  ]);
/* Uma linha por código: cursadas e obrigatórias pendentes. */
export function disciplinas(e) {
  const m = new Map();
  for (const c of [...ativas(e), ...(e.curriculo?.pendentes ?? []).filter(p => p.ch >= 15)])
    if (!m.has(c.codigo)) m.set(c.codigo, { codigo: c.codigo, nome: c.nome });
  return [...m.values()].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
}
const memoria = new WeakMap();
const escolhidas = e => {
  let l = memoria.get(e);
  if (!l)
    memoria.set(
      e,
      (l = Object.keys(e.areas ?? {}).length
        ? disciplinas(e)
            .filter(d => e.areas[d.codigo])
            .map(d => ({ ...d, area: e.areas[d.codigo] }))
        : []),
    );
  return l;
};
/* Devolve a área automática e, quando ela veio de uma escolha sua, o nome da disciplina que serviu de modelo. */
export function areaAutomatica(e, c) {
  let melhor = null;
  for (const d of escolhidas(e)) {
    if (d.codigo === c.codigo) continue;
    const s = semelhanca(d.nome, c.nome);
    if (s >= 0.6 && s > (melhor?.s ?? 0)) melhor = { s, area: d.area, modelo: d.nome };
  }
  return melhor ?? { area: areaSugerida(c.nome, conjuntoDe(e), c.codigo), modelo: null };
}
export const areaDe = (e, c) => e.areas?.[c.codigo] ?? areaAutomatica(e, c).area;
