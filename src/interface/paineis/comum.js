// Peças usadas por mais de um painel. Todo texto vindo dos dados passa por esc().
import { SITUACOES } from '../../conteudo/regras-ufba.js';
import { areaDe } from '../../dominio/areas.js';
import { ativas, calcularCR, mesmoCR } from '../../dominio/cr.js';
import { projetar } from '../../dominio/projecao.js';
import { esc, num, plural } from '../util.js';

export const LAPIS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-5L16 4l4 4L9 19zM14 6l4 4"/></svg>';
export const comecar = (leve = 'leve') =>
  `<div class="linha"><button class="botao" type="button" data-acao="pdf">Ler PDF do histórico</button><button class="botao ${leve}" type="button" data-acao="nova">Preencher à mão</button></div>`;
const cor = s =>
  s === 'aprovada' ? '' : s.startsWith('reprovada') ? 'risco' : s === 'em_andamento' ? 'atencao' : 'neutro';
export const selo = s => `<span class="selo ${cor(s)}">${esc(SITUACOES[s])}</span>`;
export const vazio = e => !ativas(e).length;
/* Dois números diferentes: o CR calculado aqui, com as regras marcadas, e o CR que o SIGAA informa. Só o segundo é oficial. */
export function situacaoCR(e) {
  const c = calcularCR(e).valor,
    o = e.indices?.cr ?? null;
  if (c === null) return '';
  if (o === null) return '<span class="selo neutro">Sem CR do SIGAA para comparar</span>';
  return mesmoCR(c, o)
    ? `<span class="selo">CR do SIGAA: ${num(o, 4)}, igual</span>`
    : `<span class="selo atencao">CR do SIGAA: ${num(o, 4)}, diferente</span>`;
}
export const colunas = (l, k, rot) =>
  l.length
    ? `<div class="colunas" role="img" aria-label="${esc(rot + ': ' + l.map(x => `${x.semestre}, ${num(x[k], 2)}`).join('; '))}">${l.map(x => `<div><b>${num(x[k], 1)}</b><i style="height:${(x[k] * 7.6).toFixed(1)}%"></i>${x.semestre.slice(2)}${x.parcial ? '<em>parcial</em>' : '<em>&nbsp;</em>'}</div>`).join('')}</div>`
    : '<p class="mudo">Aparece quando houver notas.</p>';

export const alternar = (ui, rot) =>
  `<div class="linha" role="group" aria-label="${rot}">${[
    ['', 'Todas as notas'],
    ['1', 'Só aprovadas'],
  ]
    .map(
      ([v, t]) =>
        `<button class="item" style="width:auto" type="button" data-acao="mediaDe" data-aprovadas="${v}" aria-pressed="${!!ui.soAprovadas === !!v}">${t}</button>`,
    )
    .join('')}</div>`;
export const barra = d => `<i style="width:${(d.media * 10).toFixed(1)}%" class="${d.notas < 3 ? 'pouco' : ''}"></i>`;
export const POUCO =
  '<p class="mudo" style="margin-top:10px">Em tom claro, menos de três notas: é cedo para concluir.</p>';
export const linhaProf = p =>
  `<li class="prof"><span><b>${esc(p.nome)}</b><small>${p.cursadas.map(c => `${esc(c.nome)}, ${esc(c.semestre)}: ${c.nota === null ? esc(SITUACOES[c.situacao].toLowerCase()) : num(c.nota)}`).join('<br>')}</small></span><span class="v">${plural(p.vezes, 'vez', 'vezes')}</span><b class="v" aria-label="${p.media === null ? 'sem média' : 'média ' + num(p.media)}">${num(p.media)}</b></li>`;

export const proj = e => projetar(e, c => areaDe(e, c));
