import { VERSAO } from './esquema.js';
import { CUMPRIDAS } from '../dominio/cr.js';
// MIGRACOES[n] leva um estado da versão n para a n+1. Nunca apague um passo antigo.
export const MIGRACOES = {
  1: d => ({ ...d, areas: {} }), // áreas escolhidas à mão, por código de disciplina
  2: d => ({ ...d, simulacao: { notas: {}, meta: null } }), // notas simuladas e meta de CR
  3: d => ({ ...d, daltonismo: false }), // cores para daltonismo
  4: d => ({ ...d, areasProprias: [], conjunto: null, curriculo: { curso: null, ...d.curriculo } }), // áreas por curso e áreas próprias
  5: d => ({ ...d, festa: { vista: false, dourado: true } }), // comemoração do curso concluído
  // noHistorico passou a valer só para disciplinas cujas horas o histórico já contou
  6: d => ({
    ...d,
    cursadas: d.cursadas.map(c => ({ ...c, noHistorico: c.noHistorico && CUMPRIDAS.includes(c.situacao) })),
  }),
};
export function migrar(d, passos = MIGRACOES, alvo = VERSAO) {
  if (!Number.isInteger(d?.versao)) throw new Error('Falta a versão do modelo de dados.');
  if (d.versao > alvo)
    throw new Error('Este arquivo foi criado por uma versão mais nova da GAIA. Atualize o site antes de restaurar.');
  let x = structuredClone(d);
  while (x.versao < alvo) {
    const p = passos[x.versao];
    if (!p) throw new Error(`Não sei converter a versão ${x.versao}.`);
    const v = x.versao;
    x = p(x);
    x.versao = v + 1;
  }
  return x;
}
