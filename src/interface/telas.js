// Telas e áreas: [nome, colunas de 12, linhas, nível e classes, área de dados]
import { $ } from './util.js';
import { areas, breve } from './areas.js';
import { plantar, crescer } from './plantas.js';
const icone={painel:'<path d="M12 21v-9M12 12C7 12 4 9 4 4c5 0 8 3 8 8zM12 15c0-4 3-7 8-7 0 5-3 7-8 7z"/>',disciplinas:'<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11"/>',calendario:'<path d="M4 6h16v14H4zM4 10.500h16M8.500 3.500V8M15.500 3.500V8"/>',desempenho:'<path d="M4 20h16M7 20v-5M12 20V9M17 20V4"/>',historico:'<path d="M12 7v5l3 2M4 12a8 8 0 1 0 2.500-5.800M4 4v4h4"/>',ajustes:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',identidade:'<path d="M5 19C4 10 9 4 20 4c0 11-6 16-15 15zM5 19l8-8"/>'};
const mes = '<div class="mes" aria-hidden="true">' + '<i></i>'.repeat(42) + '</div>';
const telas = {
  painel: ['Painel', [['Progresso da graduação', 12, 3, 'n1', 'progresso'], ['Alertas', 5, 4, 'n2'], ['Próximas avaliações', 7, 2, 'n3'], ['Trabalhos pendentes', 7, 2, 'n3'], ['CR oficial', 3, 2, 'n3 meia', 'crPainel'], ['Indicadores pessoais', 3, 2, 'n3 meia'], ['Evolução do CR', 6, 4, 'n3', 'evolucaoCR'], ['Frequência', 6, 2, 'n3'], ['Disciplinas em andamento', 12, 3, 'n3', 'andamento']]],
  disciplinas: ['Disciplinas', [['Disciplinas do semestre', 4, 10, 'n2', 'doSemestre'], ['Disciplina selecionada', 8, 2, 'n1', 'selecionada'], ['Notas e avaliações', 4, 4, 'n3'], ['Frequência', 4, 4, 'n3'], ['Horários e local', 4, 4, 'n3'], ['Atividades e prazos', 4, 4, 'n3']]],
  calendario: ['Calendário', [['Mês', 9, 9, 'n3 alta', mes], ['Dia selecionado', 3, 5, 'n2'], ['Carga de trabalho', 3, 4, 'n3'], ['Planejamento reverso', 12, 3, 'n3']]],
  desempenho: ['Desempenho', [['CR oficial UFBA', 6, 4, 'n1', 'crOficial'], ['CR ponderado pessoal', 6, 2, 'n3'], ['CR recente', 3, 2, 'n3 meia', 'crRecente'], ['CR por área', 3, 2, 'n3 meia'], ['Média de cada semestre', 8, 5, 'n3', 'mediaSemestre'], ['Comparação entre disciplinas', 4, 5, 'n3'], ['Simulador de notas', 12, 3, 'n2']]],
  historico: ['Histórico', [['Horas integralizadas', 6, 3, 'n1', 'horas'], ['Créditos obtidos', 3, 3, 'n3 meia', 'creditos'], ['Reprovações', 3, 3, 'n3 meia', 'reprovacoes'], ['Semestres', 3, 8, 'n2 topo-fixo', 'semestres'], ['Disciplinas cursadas', 9, 8, 'n3', 'cursadas']]],
  ajustes: ['Ajustes', [['Backup e restauração', 5, 5, 'n1', 'backup'], ['Regras da UFBA', 7, 8, 'n3', 'regras'], ['Aparência', 5, 3, 'n3', 'aparencia'], ['Histórico de alterações', 12, 3, 'n3', 'alteracoes']]],
  identidade: ['Identidade visual'],
};
const sprig=`<svg class="ramo" viewBox="0 0 46 52" aria-hidden="true"><path pathLength="1" d="M40 52C38 40 32 32 22 24"/><g><g></g></g></svg>`.replace('<g><g></g></g>',`<g style="transform-origin:35px 38px"><path transform="translate(35 38) rotate(28)" d="M0 0C-9 -5 -9 -17 2 -26C9 -18 8 -5 0 0z"/></g><g style="transform-origin:22px 24px"><path transform="translate(22 24) rotate(-46) scale(.85)" d="M0 0C-9 -5 -9 -17 2 -26C9 -18 8 -5 0 0z"/></g>`);
const folhinha = '<path d="M0 0C-9 -5 -9 -17 2 -26C9 -18 8 -5 0 0z"/>';
export function montar() {
  $('menu').innerHTML = Object.keys(telas).map(k => `<a href="#${k}"${k === 'ajustes' || k === 'identidade' ? ' class="extra"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${icone[k]}</svg><span>${telas[k][0].split(' ')[0]}</span><svg class="marcador" viewBox="-11 -28 22 30" aria-hidden="true">${folhinha}</svg></a>`).join('');
  $('tema').insertAdjacentHTML('beforebegin', '<a class="topo" href="#identidade">Identidade</a><a class="topo" href="#ajustes">Ajustes</a>');
  $('tela').innerHTML = Object.entries(telas).map(([k, [nome, rs]]) => `<section data-tela="${k}" aria-label="${nome}" hidden><h1 tabindex="-1">${nome}</h1>${rs ? `<div class="folhas">${rs.map(([n, c, l, cl, area = ''], i) => `<div class="regiao ${cl}" style="--c:${c};--l:${l};--i:${i}"><h2>${n}</h2>${area.startsWith('<') ? area : `<div class="corpo${area ? ' a-' + area : ''}" ${area ? `data-area="${area}"` : ''}>${area ? '' : breve()}</div>`}${area ? '' : sprig}</div>`).join('')}</div>` : $('identidade').innerHTML}</section>`).join('');
  document.querySelectorAll('[data-planta]').forEach(plantar);
}
export function preencher(estado, ui) {
  for (const d of document.querySelectorAll('[data-area]')) { const foco = d.contains(document.activeElement) ? document.activeElement : null, id = foco && { ...foco.dataset }; const aberto = d.querySelector('details')?.open;
    d.innerHTML = areas[d.dataset.area](estado, ui); if (aberto) d.querySelector('details')?.setAttribute('open', ''); d.querySelectorAll('[data-planta]').forEach(plantar);
    if (id) [...d.querySelectorAll('button,input')].find(b => Object.entries(id).every(([k, v]) => b.dataset[k] === v))?.focus({ preventScroll: true }); }
}
export function mostrar(foco) {
  const h = location.hash.slice(1), k = Object.hasOwn(telas, h) ? h : 'painel';
  for (const s of $('tela').children) { s.hidden = s.dataset.tela !== k; s.classList.toggle('brotar', !s.hidden); }
  for (const a of document.querySelectorAll('#menu a,.topo')) a.hash === '#' + k ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  const s = $('tela').querySelector('section:not([hidden])'); s.querySelectorAll('[data-planta]').forEach(crescer);
  if (foco) { scrollTo(0, 0); s.querySelector('h1').focus({ preventScroll: true }); }
}
