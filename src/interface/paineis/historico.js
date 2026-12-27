// Tela Histórico: horas, reprovações, semestres e disciplinas cursadas.
import { ativas, calcularCR, progresso, reprovacoes, semestresCom } from '../../dominio/cr.js';
import { LAPIS, comecar, selo, vazio } from './comum.js';
import { esc, inteiro, num } from '../util.js';

export const historico = {
  horas(e) {
    const p = progresso(e),
      i = e.curriculo.integralizado,
      x = e.curriculo.exigido;
    if (vazio(e) && !p.oficial) return comecar();
    const parte = (r, k) =>
      i?.[k] !== null && i?.[k] !== undefined && x?.[k]
        ? `<dt>${r}</dt><dd>${inteiro(i[k])} de ${inteiro(x[k])} h</dd>`
        : '';
    return `<div class="linha" style="gap:10px 32px"><div class="num">${inteiro(p.horas)} <small>${p.exigido ? `de ${inteiro(p.exigido)} h` : 'horas'}</small></div><dl>${parte('Obrigatórias', 'obrigatorias')}${parte('Optativas', 'optativas')}${parte('Complementares', 'complementares')}</dl></div>`;
  },
  creditos: () => '<p class="mudo">O histórico da UFBA conta horas, não créditos.</p>',
  reprovacoes: e =>
    vazio(e) ? '<p class="mudo">Sem dados ainda.</p>' : `<div class="num">${reprovacoes(e).length}</div>`,
  semestres(e, ui) {
    const s = semestresCom(e).reverse();
    if (!s.length) return '<p class="mudo">Aparecem aqui depois do registro.</p>';
    return [['', 'Todos', ativas(e).length], ...s.map(r => [r, r, ativas(e).filter(c => c.semestre === r).length])]
      .map(
        ([v, t, n]) =>
          `<button class="item" type="button" data-acao="filtrar" data-semestre="${esc(v)}" aria-pressed="${(ui.semestre ?? '') === v}"><span>${esc(t)}${e.semestres.find(x => x.rotulo === v)?.atipico ? ' <small>atípico</small>' : ''}</span><small>${n}</small></button>`,
      )
      .join('');
  },
  cursadas(e, ui) {
    if (vazio(e))
      return `<p class="mudo" style="max-width:52ch;margin-bottom:14px">Escolha o PDF do histórico emitido no SIGAA da UFBA para preencher tudo de uma vez, ou registre uma disciplina por vez. Você confere antes de salvar.</p>${comecar()}`;
    const ss = semestresCom(e)
      .filter(s => !ui.semestre || s === ui.semestre)
      .reverse();
    return (
      `<div style="margin-bottom:18px">${comecar()}</div>` +
      ss
        .map(s => {
          const l = ativas(e)
              .filter(c => c.semestre === s)
              .sort((a, b) => a.nome.localeCompare(b.nome)),
            m = calcularCR(e, { filtro: c => c.semestre === s }).valor,
            ap = calcularCR(e, { filtro: c => c.semestre === s && c.situacao === 'aprovada' }).valor;
          return `<div class="sem"><h3>${esc(s)} <span>${m === null ? 'sem média' : (l.some(c => c.situacao === 'em_andamento') ? 'média parcial ' : 'média ') + num(m, 2)}${e.semestres.find(x => x.rotulo === s)?.atipico ? ', semestre atípico' : ''}</span>${ap === null ? '' : ` <span>só aprovadas ${num(ap, 2)}</span>`}</h3>${l.map(c => `<div class="disc"><div><b>${esc(c.nome)}</b><small>${esc(c.codigo)}${c.professor ? ', ' + esc(c.professor) : ''}</small></div><span class="v ch">${c.ch} h</span><b class="v" aria-label="${c.nota === null ? 'sem nota' : 'nota ' + num(c.nota)}">${num(c.nota)}</b><span class="st">${selo(c.situacao)}</span><button class="icone" type="button" data-acao="editar" data-id="${esc(c.id)}" aria-label="Editar ${esc(c.nome)}">${LAPIS}</button></div>`).join('')}</div>`;
        })
        .join('')
    );
  },
};
