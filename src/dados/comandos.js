// Cada comando devolve um novo estado e registra o que mudou. Nenhum altera o estado recebido.
import { novoId, agora, errosDaCursada, estadoVazio, nomeDeArea } from './esquema.js';
import { areasDe, CONJUNTOS } from '../dominio/areas.js';
import { CUMPRIDAS, calcularCR, mesmoCR } from '../dominio/cr.js';
export const CAMPOS = ['semestre', 'codigo', 'nome', 'ch', 'nota', 'situacao', 'natureza', 'professor'];
const so = c => Object.fromEntries(CAMPOS.map(k => [k, c[k] ?? (k === 'professor' ? '' : null)]));
const chave = c => c.semestre + '|' + c.codigo;
const anotar = (e, acao, alvo, antes = null, depois = null) => {
  e.alteracoes = [{ id: novoId(), em: agora(), acao, alvo, antes, depois }, ...e.alteracoes].slice(0, 1000);
  return e;
};
const comSemestre = (e, r) => {
  if (!e.semestres.some(s => s.rotulo === r)) e.semestres.push({ id: novoId(), rotulo: r, atipico: false });
  return e;
};
export const nomeCurto = c => `${c.nome} (${c.semestre})`;
export class Invalida extends Error {
  constructor(erros) {
    super(Object.values(erros)[0]);
    this.erros = erros;
  }
}

export function salvarCursada(e0, dados, id = null) {
  const c = so(dados),
    er = errosDaCursada(c);
  if (!er.codigo && e0.cursadas.some(x => !x.arquivadoEm && x.id !== id && chave(x) === chave(c)))
    er.codigo = `${c.codigo} já está registrada em ${c.semestre}.`;
  if (Object.keys(er).length) throw new Invalida(er);
  const e = structuredClone(e0);
  comSemestre(e, c.semestre);
  if (!id) {
    e.cursadas.push({
      id: novoId(),
      ...c,
      origem: 'manual',
      noHistorico: false,
      criadoEm: agora(),
      atualizadoEm: agora(),
      arquivadoEm: null,
    });
    return anotar(e, 'Adicionou', nomeCurto(c));
  }
  const x = e.cursadas.find(x => x.id === id);
  if (!x) throw new Error('Disciplina não encontrada.');
  const mud = CAMPOS.filter(k => x[k] !== c[k]);
  if (!mud.length) return e0;
  const antes = Object.fromEntries(mud.map(k => [k, x[k]])),
    depois = Object.fromEntries(mud.map(k => [k, c[k]]));
  Object.assign(x, c, { atualizadoEm: agora(), editada: true });
  return anotar(e, 'Editou', nomeCurto(c), antes, depois);
}
/* area vazia volta à sugestão automática. Vale para todas as tentativas da mesma disciplina. */
export function definirArea(e0, codigo, area) {
  const antes = e0.areas[codigo] ?? '';
  if (antes === (area || '')) return e0;
  const e = structuredClone(e0);
  if (area) e.areas[codigo] = area;
  else delete e.areas[codigo];
  return anotar(e, 'Mudou a área', codigo, antes || 'automática', area || 'automática');
}
const igual = (a, b) => a.localeCompare(b, 'pt-BR', { sensitivity: 'base' }) === 0;
const conferirNome = (e, nome) => {
  const n = nome.trim().replace(/\s+/g, ' ');
  if (!nomeDeArea(n)) throw new Error('O nome da área precisa ter de 2 a 30 letras.');
  if (areasDe(e).some(a => igual(a, n))) throw new Error(`A área ${n} já existe.`);
  return n;
};
export function criarArea(e0, nome) {
  const n = conferirNome(e0, nome),
    e = structuredClone(e0);
  if (e.areasProprias.length >= 60) throw new Error('O limite é de 60 áreas próprias.');
  e.areasProprias.push(n);
  return anotar(e, 'Criou a área', n);
}
export function renomearArea(e0, antes, nome) {
  if (nome.trim() === antes) return e0;
  const semEla = {
      ...e0,
      areasProprias: e0.areasProprias.filter(a => a !== antes),
      areas: Object.fromEntries(Object.entries(e0.areas).filter(([, a]) => a !== antes)),
    },
    n = conferirNome(semEla, nome),
    e = structuredClone(e0);
  e.areasProprias = e.areasProprias.map(a => (a === antes ? n : a));
  for (const k in e.areas) if (e.areas[k] === antes) e.areas[k] = n;
  return anotar(e, 'Renomeou a área', n, antes, n);
}
/* As disciplinas da área excluída voltam à classificação automática. */
export function excluirArea(e0, nome) {
  const e = structuredClone(e0);
  e.areasProprias = e.areasProprias.filter(a => a !== nome);
  for (const k in e.areas) if (e.areas[k] === nome) delete e.areas[k];
  return anotar(e, 'Excluiu a área', nome);
}
export function definirConjunto(e0, c) {
  if (e0.conjunto === c) return e0;
  if (!Object.hasOwn(CONJUNTOS, c)) throw new Error('Conjunto de áreas desconhecido.');
  return anotar({ ...structuredClone(e0), conjunto: c }, 'Trocou as áreas para', CONJUNTOS[c].nome);
}
export function arquivar(e0, id, volta = false) {
  const e = structuredClone(e0),
    x = e.cursadas.find(x => x.id === id);
  if (volta && e.cursadas.some(o => !o.arquivadoEm && chave(o) === chave(x)))
    throw new Error('Já existe outro registro dessa disciplina no mesmo semestre.');
  x.arquivadoEm = volta ? null : agora();
  return anotar(e, volta ? 'Recuperou' : 'Arquivou', nomeCurto(x));
}
export function planejarImportacao(e, h) {
  const m = new Map(e.cursadas.filter(c => !c.arquivadoEm).map(c => [chave(c), c])),
    novas = [],
    iguais = [],
    mudam = [];
  for (const c of h.cursadas) {
    const a = m.get(chave(c));
    if (!a) {
      novas.push(c);
      continue;
    }
    const campos = CAMPOS.filter(k => a[k] !== c[k]);
    (campos.length ? mudam : iguais).push({ id: a.id, atual: a, pdf: c, campos });
  }
  const futuro = importar(e, h, null),
    cr = calcularCR(futuro).valor,
    somaPend = h.curriculo.pendentes.reduce((a, p) => a + p.ch, 0);
  return {
    novas,
    iguais,
    mudam,
    cr,
    conferencia: [
      {
        ok: !h.naoLidas.length,
        texto: h.naoLidas.length
          ? `${h.naoLidas.length} linha(s) do PDF não foram reconhecidas`
          : `Todas as ${h.cursadas.length} linhas de disciplinas foram lidas`,
      },
      h.indices.cr === null
        ? { ok: false, texto: 'O PDF não traz o CR para comparar' }
        : {
            ok: mesmoCR(cr, h.indices.cr),
            texto: mesmoCR(cr, h.indices.cr)
              ? 'O CR calculado é igual ao do SIGAA'
              : 'O CR calculado é diferente do informado pelo SIGAA',
            cr: [cr, h.indices.cr],
          },
      h.curriculo.pendente
        ? {
            ok: somaPend === h.curriculo.pendente.obrigatorias,
            texto:
              somaPend === h.curriculo.pendente.obrigatorias
                ? `As ${h.curriculo.pendentes.length} obrigatórias pendentes somam ${somaPend} h, como no histórico`
                : 'As obrigatórias pendentes não somam o total do histórico',
          }
        : { ok: false, texto: 'O PDF não traz as horas pendentes' },
    ],
  };
}
/* manter: ids das disciplinas em que vale a sua versão, e não a do PDF */
export function importar(e0, h, manter = []) {
  const e = structuredClone(e0),
    m = new Map(e.cursadas.filter(c => !c.arquivadoEm).map(c => [chave(c), c])),
    q = agora();
  let novas = 0,
    mudou = 0;
  for (const c of h.cursadas) {
    comSemestre(e, c.semestre);
    const a = m.get(chave(c)),
      d = so(c),
      contada = CUMPRIDAS.includes(d.situacao); // o total de horas do histórico já inclui esta disciplina?
    if (!a) {
      e.cursadas.push({
        id: novoId(),
        ...d,
        origem: 'pdf',
        noHistorico: contada,
        criadoEm: q,
        atualizadoEm: q,
        arquivadoEm: null,
      });
      novas++;
      continue;
    }
    a.noHistorico = contada;
    if (manter?.includes(a.id)) continue;
    if (CAMPOS.some(k => a[k] !== d[k])) {
      const antes = so(a);
      Object.assign(a, d, { atualizadoEm: q, editada: false });
      mudou++;
      anotar(e, 'Atualizou pelo PDF', nomeCurto(d), antes, d);
    }
  }
  for (const s of h.atipicos) {
    comSemestre(e, s);
    e.semestres.find(x => x.rotulo === s).atipico = true;
  }
  e.semestres.sort((a, b) => a.rotulo.localeCompare(b.rotulo));
  e.curriculo = structuredClone(h.curriculo);
  e.indices = { ...h.indices, origem: 'pdf' };
  return anotar(e, 'Importou o histórico', `${novas} nova(s), ${mudou} atualizada(s)`);
}
// A simulação fica à parte e nunca altera notas reais.
const nota = v => {
  if (v !== null && !(Number.isFinite(v) && v >= 0 && v <= 10)) throw new Error('Use um número de 0 a 10.');
  return v;
};
export function simular(e0, chave, v) {
  nota(v);
  const e = structuredClone(e0);
  if (v === null) delete e.simulacao.notas[chave];
  else e.simulacao.notas[chave] = v;
  return e;
}
export function definirMeta(e0, v) {
  nota(v);
  const e = structuredClone(e0);
  e.simulacao.meta = v;
  return e;
}
export const limparSimulacao = e0 => ({ ...structuredClone(e0), simulacao: { ...e0.simulacao, notas: {} } });
export const definirRegra = (e0, k, v) => {
  const e = structuredClone(e0),
    a = e.regras[k];
  e.regras[k] = v;
  return anotar(e, 'Mudou uma regra', k, a, v);
};
export const alternarAtipico = (e0, r) => {
  const e = structuredClone(e0),
    s = e.semestres.find(s => s.rotulo === r);
  s.atipico = !s.atipico;
  return anotar(e, s.atipico ? 'Marcou como atípico' : 'Desmarcou como atípico', r);
};
export const marcarFesta = e0 => ({ ...structuredClone(e0), festa: { ...e0.festa, vista: true } });
export const definirDourado = (e0, v) => ({ ...structuredClone(e0), festa: { ...e0.festa, dourado: v } });
export function salvarCurso(e0, d) {
  const e = structuredClone(e0),
    t = v => ({ obrigatorias: null, optativas: null, complementares: null, ...(v ?? {}) });
  const antes = {
    exigido: e.curriculo.exigido?.total ?? null,
    integralizado: e.curriculo.integralizado?.total ?? null,
    cr: e.indices?.cr ?? null,
  };
  e.curriculo.exigido = d.exigido === null ? null : { ...t(e.curriculo.exigido), total: d.exigido };
  e.curriculo.integralizado =
    d.integralizado === null ? null : { ...t(e.curriculo.integralizado), total: d.integralizado };
  if (d.cr !== antes.cr)
    e.indices =
      d.cr === null
        ? null
        : { iap: null, ...(e.indices ?? {}), cr: d.cr, emitidoEm: agora().slice(0, 16), origem: 'manual' };
  return anotar(e, 'Editou os dados do curso', 'Curso', antes, d);
}
export const restaurar = (atual, novo, origem) =>
  anotar({ ...structuredClone(novo), rev: atual.rev }, 'Restaurou dados', origem);
export const apagarTudo = e =>
  anotar({ ...estadoVazio(), rev: e.rev, tema: e.tema, daltonismo: e.daltonismo }, 'Apagou os dados', 'Todos');
