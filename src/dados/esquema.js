import { regrasPadrao, SITUACOES, NATUREZAS } from '../conteudo/regras-ufba.js';
export const VERSAO = 7;
export const agora = () => new Date().toISOString();
export function novoId() {
  if (globalThis.crypto?.randomUUID) return crypto.randomUUID();
  return [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
}
export const estadoVazio = () => ({
  app: 'gaia',
  versao: VERSAO,
  rev: 0,
  atualizadoEm: null,
  curriculo: {
    nome: null,
    curso: null,
    ingresso: null,
    prazoPadrao: null,
    prazoMaximo: null,
    exigido: null,
    integralizado: null,
    pendente: null,
    pendentes: [],
    equivalencias: [],
  },
  indices: null,
  semestres: [],
  cursadas: [],
  regras: regrasPadrao(),
  areas: {},
  areasProprias: [],
  conjunto: null,
  simulacao: { notas: {}, meta: null },
  tema: 'sistema',
  daltonismo: false,
  festa: { vista: false, dourado: true },
  ultimoBackup: null,
  alteracoes: [],
});

export const SEMESTRE = /^20\d\d\.[1-3]$/;
const txt = (v, max = 200) => typeof v === 'string' && v.length <= max,
  num = (v, a, b) => typeof v === 'number' && Number.isFinite(v) && v >= a && v <= b;
export const nomeDeArea = a => txt(a, 30) && a.trim() === a && a.length > 1;
export function errosDaCursada(c) {
  const e = {};
  if (!SEMESTRE.test(c.semestre ?? '')) e.semestre = 'Use o formato 2026.2.';
  if (!txt(c.codigo, 20) || !/^[A-Z]{2,6}\d{2,5}$/.test(c.codigo)) e.codigo = 'Use letras e números, como ADM202.';
  if (!txt(c.nome) || !c.nome.trim()) e.nome = 'Escreva o nome da disciplina.';
  if (!num(c.ch, 1, 1000)) e.ch = 'Informe as horas, de 1 a 1000.';
  if (c.nota !== null && !num(c.nota, 0, 10)) e.nota = 'A nota vai de 0 a 10.';
  if (!Object.hasOwn(SITUACOES, c.situacao)) e.situacao = 'Escolha uma situação.';
  if (c.natureza !== null && !Object.hasOwn(NATUREZAS, c.natureza)) e.natureza = 'Escolha uma opção da lista.';
  if (!txt(c.professor ?? '', 300)) e.professor = 'Nome longo demais.';
  return e;
}
const horas = h =>
  h === null ||
  (h && ['obrigatorias', 'optativas', 'complementares', 'total'].every(k => h[k] === null || num(h[k], 0, 20000)));
export function validar(d) {
  const e = [],
    obj = v => v && typeof v === 'object' && !Array.isArray(v);
  if (!obj(d) || d.app !== 'gaia') return ['Este arquivo não é da GAIA.'];
  if (!Number.isInteger(d.versao)) return ['Falta a versão do modelo de dados.'];
  for (const k of ['cursadas', 'semestres', 'alteracoes']) if (!Array.isArray(d[k])) e.push(`Falta a lista "${k}".`);
  if (
    !obj(d.curriculo) ||
    !Array.isArray(d.curriculo.pendentes) ||
    !['exigido', 'integralizado', 'pendente'].every(k => horas(d.curriculo[k] ?? null))
  )
    e.push('Os dados do currículo estão incompletos.');
  if (!obj(d.regras)) e.push('Faltam as regras de cálculo.');
  if (
    !obj(d.areas) ||
    !Object.values(d.areas).every(nomeDeArea) ||
    !Array.isArray(d.areasProprias) ||
    d.areasProprias.length > 60 ||
    !d.areasProprias.every(nomeDeArea) ||
    !(d.conjunto === null || /^[a-z0-9-]{1,60}$/.test(d.conjunto))
  )
    e.push('A lista de áreas é inválida.');
  const s = d.simulacao;
  if (
    !obj(s) ||
    !obj(s.notas) ||
    !Object.values(s.notas).every(v => num(v, 0, 10)) ||
    !(s.meta === null || num(s.meta, 0, 10))
  )
    e.push('A simulação salva é inválida.');
  if (!obj(d.festa) || typeof d.festa.vista !== 'boolean' || typeof d.festa.dourado !== 'boolean')
    e.push('A opção de comemoração é inválida.');
  if (typeof d.daltonismo !== 'boolean') e.push('A opção de cores para daltonismo é inválida.');
  if (d.indices !== null && !(obj(d.indices) && (d.indices.cr === null || num(d.indices.cr, 0, 10))))
    e.push('O CR informado é inválido.');
  if (e.length) return e;
  const ids = new Set(),
    chaves = new Set();
  for (const c of d.cursadas) {
    if (!obj(c)) {
      e.push('Há uma disciplina ilegível.');
      continue;
    }
    if (!txt(c.id) || ids.has(c.id)) e.push(`Identificador ausente ou repetido em ${c.codigo}.`);
    ids.add(c.id);
    const er = Object.values(errosDaCursada(c));
    if (er.length) e.push(`${c.codigo ?? 'Disciplina'} em ${c.semestre ?? '?'}: ${er.join(' ')}`);
    const k = c.semestre + c.codigo;
    if (!c.arquivadoEm) {
      if (chaves.has(k)) e.push(`${c.codigo} aparece duas vezes em ${c.semestre}.`);
      chaves.add(k);
    }
  }
  for (const s of d.semestres) if (!obj(s) || !SEMESTRE.test(s.rotulo ?? '')) e.push('Há um semestre inválido.');
  return e;
}
