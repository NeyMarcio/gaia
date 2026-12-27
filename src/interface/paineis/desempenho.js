// Tela Desempenho: CR calculado e do SIGAA, médias por área, carga horária, semestre e professor.
import { SITUACOES } from '../../conteudo/regras-ufba.js';
import { areaDe } from '../../dominio/areas.js';
import { agrupar, calcularCR, crRecente, evolucao, mesmoCR, porCarga, professores } from '../../dominio/cr.js';
import { LAPIS, POUCO, alternar, barra, colunas, comecar, linhaProf } from './comum.js';
import { dia, esc, inteiro, num, plural } from '../util.js';

export const desempenho = {
  crComparado(e) {
    const r = calcularCR(e),
      o = e.indices?.cr ?? null;
    if (r.valor === null) return `<p class="mudo">O CR aparece quando houver notas.</p>${comecar()}`;
    const origem =
      e.indices?.origem === 'pdf'
        ? `Valor oficial, lido no histórico de ${dia(e.indices.emitidoEm)}`
        : 'Digitado por você nos dados do curso';
    const juizo =
      o === null
        ? ''
        : mesmoCR(r.valor, o)
          ? '<span class="selo">Os dois são iguais</span>'
          : `<span class="selo atencao">Diferença de ${num(Math.abs(r.valor - o), 4)}</span><p class="mudo">Pode ser uma regra marcada em Ajustes, uma nota lançada à mão ou um histórico antigo. Na dúvida, vale o do SIGAA.</p>`;
    return `<div class="marcos dois-cr"><div><h3>CR calculado</h3><div class="num">${num(r.valor, 4)}</div><p class="mudo">Conta da GAIA com ${plural(r.entram.length, 'nota', 'notas')} em ${inteiro(r.horas)} h, pelas <a href="#ajustes">regras marcadas</a></p></div><div><h3>CR do SIGAA</h3><div class="num">${o === null ? '–' : num(o, 4)}</div><p class="mudo">${o === null ? 'Leia o PDF do histórico ou digite em Ajustes, nos dados do curso' : origem}</p></div></div>${juizo}${r.fora.length ? `<details><summary>${plural(r.fora.length, 'nota ficou de fora', 'notas ficaram de fora')} do CR calculado</summary>${r.fora.map(f => `<p class="mudo">${esc(f.cursada.nome)}, ${esc(f.cursada.semestre)}, nota ${num(f.cursada.nota)}: ${esc(f.motivo)}. Regra ainda não validada.</p>`).join('')}</details>` : ''}`;
  },
  crAprovadas: e => {
    const r = calcularCR(e, { filtro: c => c.situacao === 'aprovada' });
    return r.valor === null
      ? '<p class="mudo">Aparece quando houver uma disciplina aprovada com nota.</p>'
      : `<div class="num">${num(r.valor, 4)}</div><p class="mudo" style="margin-top:8px">Só aprovações: ${plural(r.entram.length, 'nota', 'notas')} em ${inteiro(r.horas)} h, com peso pela carga horária.</p>`;
  },
  professores(e, ui) {
    const l = professores(e, ui.soAprovadas),
      mais = l.filter(p => p.vezes > 1),
      uma = l.filter(p => p.vezes === 1);
    if (!l.length) return '<p class="mudo">Aparece quando as disciplinas tiverem professor.</p>';
    return `${alternar(ui, 'Notas consideradas na média por professor')}${mais.length ? `<ul class="lista">${mais.map(linhaProf).join('')}</ul>` : '<p class="mudo" style="margin-top:10px">Você ainda não repetiu nenhum professor.</p>'}${uma.length ? `<details><summary>${plural(uma.length, 'professor', 'professores')} com uma disciplina</summary><ul class="lista">${uma.map(linhaProf).join('')}</ul></details>` : ''}<p class="mudo" style="margin-top:10px">A contagem inclui trancadas e em andamento. A média mostra o seu resultado, não avalia o professor.</p>`;
  },
  porArea(e, ui) {
    const l = agrupar(e, c => areaDe(e, c), ui.soAprovadas);
    if (!l.length) return '<p class="mudo">Aparece quando houver notas.</p>';
    return `${alternar(ui, 'Notas consideradas na média por área')}<div class="barras">${l.map(d => `<details data-k="${esc(d.nome)}"><summary><span>${esc(d.nome)}</span><b>${num(d.media)}</b>${barra(d)}<small>${plural(d.notas, 'nota', 'notas')}</small></summary><ul class="lista">${d.cursadas.map(c => `<li class="prof"><span>${esc(c.nome)}<small>${esc(c.semestre)}, ${c.ch} h${c.situacao === 'aprovada' ? '' : ', ' + esc(SITUACOES[c.situacao].toLowerCase())}${c.nota !== null && !d.dentro.has(c.id) ? ', fora desta média' : ''}</small></span><b class="v">${num(c.nota)}</b><button class="icone" type="button" data-acao="editar" data-id="${esc(c.id)}" aria-label="Editar ${esc(c.nome)}">${LAPIS}</button></li>`).join('')}</ul></details>`).join('')}</div>${POUCO}<p class="mudo">A GAIA deduz a área pelo nome da disciplina e pode errar.</p><p style="margin-top:10px"><button class="botao leve mini" type="button" data-acao="organizar">Organizar áreas</button></p>`;
  },
  carga(e, ui) {
    const l = porCarga(e, ui.soAprovadas);
    if (!l.length) return '<p class="mudo">Aparece quando houver notas.</p>';
    return `${alternar(ui, 'Notas consideradas na média por carga horária')}<ul class="barras">${l.map(d => `<li><span>${d.nome} h</span><b>${num(d.media)}</b>${barra(d)}<small>${plural(d.notas, 'nota', 'notas')}</small></li>`).join('')}</ul>${POUCO}`;
  },
  crRecente: e => {
    const r = crRecente(e);
    return r.valor === null
      ? '<p class="mudo">Sem notas ainda.</p>'
      : `<div class="num">${num(r.valor, 2)}</div><p class="mudo">${esc(r.semestres.join(' e '))}, semestres já fechados</p>`;
  },
  mediaSemestre: (e, ui) => {
    const l = evolucao(e),
      so = !!ui.soAprovadas;
    return (
      (l.length ? alternar(ui, 'Notas consideradas na média') : '') +
      colunas(
        l,
        so ? 'aprovadas' : 'media',
        so ? 'Média ponderada do semestre, só aprovadas' : 'Média ponderada do semestre',
      )
    );
  },
};
