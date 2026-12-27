import { VERSAO, validar } from './esquema.js';
import { migrar } from './migracoes.js';
// Detecta arquivo corrompido ou editado por engano. Não é proteção contra adulteração.
export function verificacao(s) {
  let a = 0xdeadbeef,
    b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(16);
}
export const criarBackup = (estado, quando) =>
  JSON.stringify(
    {
      formato: 'gaia-backup',
      versao: VERSAO,
      criadoEm: quando,
      verificacao: verificacao(JSON.stringify(estado)),
      dados: estado,
    },
    null,
    1,
  );
export function lerBackup(texto) {
  let b;
  try {
    b = JSON.parse(texto);
  } catch {
    throw new Error('O arquivo não é um backup legível.');
  }
  if (b?.formato !== 'gaia-backup' || !b.dados) throw new Error('Este arquivo não é um backup da GAIA.');
  if (b.verificacao !== verificacao(JSON.stringify(b.dados)))
    throw new Error('O backup está corrompido ou foi alterado. Nada foi restaurado.');
  const dados = migrar(b.dados),
    e = validar(dados);
  if (e.length) throw new Error('O backup tem dados inválidos: ' + e.slice(0, 3).join(' '));
  return { dados, criadoEm: b.criadoEm };
}
export function comparar(atual, novo) {
  const m = l => new Map(l.filter(c => !c.arquivadoEm).map(c => [c.id, c])),
    a = m(atual.cursadas),
    n = m(novo.cursadas),
    campos = ['semestre', 'codigo', 'nome', 'ch', 'nota', 'situacao', 'natureza', 'professor'];
  return {
    acrescenta: [...n.values()].filter(c => !a.has(c.id)),
    remove: [...a.values()].filter(c => !n.has(c.id)),
    altera: [...n.values()].filter(c => a.has(c.id) && campos.some(k => a.get(c.id)[k] !== c[k])),
  };
}
