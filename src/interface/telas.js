// Telas e áreas: [nome, colunas de 12, linhas, nível e classes, área de dados]
import { paineis } from './paineis/indice.js';
import { $ } from './util.js';
import { plantar, crescer } from './plantas.js';
import { gramar } from './grama.js';
const icone = {
  painel: '<path d="M12 21v-9M12 12C7 12 4 9 4 4c5 0 8 3 8 8zM12 15c0-4 3-7 8-7 0 5-3 7-8 7z"/>',
  desempenho: '<path d="M4 20h16M7 20v-5M12 20V9M17 20V4"/>',
  projecao: '<path d="M4 4v16h16M7 16c5 0 5-8 11-8M14.5 5l3.500 3l-3.500 3"/>',
  historico: '<path d="M12 7v5l3 2M4 12a8 8 0 1 0 2.500-5.800M4 4v4h4"/>',
  ajustes: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
};
const telas = {
  painel: [
    'Painel',
    [
      ['Progresso da graduação', 12, 3, 'n1', 'progresso'],
      ['Destaques', 7, 7, 'n2', 'destaques'],
      ['CR calculado', 5, 3, 'n3', 'crPainel'],
      ['Evolução do CR calculado', 5, 4, 'n3', 'evolucaoCR'],
    ],
  ],
  desempenho: [
    'Desempenho',
    [
      ['CR calculado e CR do SIGAA', 6, 4, 'n1', 'crComparado'],
      ['CR ponderado pessoal', 6, 2, 'n3', 'crAprovadas'],
      ['CR recente', 6, 2, 'n3', 'crRecente'],
      ['Desempenho por área', 7, 9, 'n3', 'porArea'],
      ['Média por carga horária', 5, 4, 'n3', 'carga'],
      ['Média de cada semestre', 5, 5, 'n3', 'mediaSemestre'],
      ['Professores', 12, 4, 'n3', 'professores'],
    ],
  ],
  projecao: [
    'Projeção',
    [
      ['CR estimado ao se formar', 7, 4, 'n1', 'estimado'],
      ['Que média eu preciso?', 5, 4, 'n2', 'meta'],
      ['Simulador de notas', 12, 6, 'n3', 'simulador'],
      ['Como a estimativa é feita', 12, 3, 'n3', 'metodo'],
    ],
  ],
  historico: [
    'Histórico',
    [
      ['Horas integralizadas', 6, 3, 'n1', 'horas'],
      ['Créditos obtidos', 3, 3, 'n3 meia', 'creditos'],
      ['Reprovações', 3, 3, 'n3 meia', 'reprovacoes'],
      ['Semestres', 3, 8, 'n2 topo-fixo', 'semestres'],
      ['Disciplinas cursadas', 9, 8, 'n3', 'cursadas'],
    ],
  ],
  ajustes: [
    'Ajustes',
    [
      ['Backup e restauração', 5, 5, 'n1', 'backup'],
      ['Regras da UFBA', 7, 8, 'n3', 'regras'],
      ['Aparência', 5, 3, 'n3', 'aparencia'],
      ['Áreas das disciplinas', 5, 3, 'n3', 'resumoAreas'],
      ['Histórico de alterações', 7, 3, 'n3', 'alteracoes'],
    ],
  ],
};
const folhinha = '<path d="M0 0C-9 -5 -9 -17 2 -26C9 -18 8 -5 0 0z"/>';
export function montar() {
  $('menu').innerHTML = Object.keys(telas)
    .map(
      k =>
        `<a href="#${k}"><svg viewBox="0 0 24 24" aria-hidden="true">${icone[k]}</svg><span>${telas[k][0].split(' ')[0]}</span><svg class="marcador" viewBox="-11 -28 22 30" aria-hidden="true">${folhinha}</svg></a>`,
    )
    .join('');
  $('tela').innerHTML = Object.entries(telas)
    .map(
      ([k, [nome, rs]]) =>
        `<section data-tela="${k}" aria-label="${nome}" hidden><h1 tabindex="-1">${nome}</h1><div class="folhas">${rs.map(([n, c, l, cl, area], i) => `<div class="regiao ${cl}" style="--c:${c};--l:${l};--i:${i}"><h2>${n}</h2><div class="corpo a-${area}" data-area="${area}"></div></div>`).join('')}</div></section>`,
    )
    .join('');
  document.querySelectorAll('[data-planta]').forEach(plantar);
  gramar($('tela').querySelectorAll('.regiao'));
}
export function preencher(estado, ui) {
  // Guarda onde está o teclado e o que está sendo digitado, para redesenhar sem atrapalhar.
  const chave = x =>
    x.tagName === 'SUMMARY'
      ? 'abrir:' + (x.parentElement.dataset.k ?? '')
      : x.tagName === 'A'
        ? 'link:' + x.getAttribute('href')
        : JSON.stringify({ ...x.dataset });
  for (const d of document.querySelectorAll('[data-area]')) {
    const foco = d.contains(document.activeElement) ? document.activeElement : null,
      k = foco && chave(foco),
      escrito = foco?.matches('input:not([type=checkbox])') && foco.value !== foco.defaultValue ? foco.value : null;
    const abertos = [...d.querySelectorAll('details[open]')].map(x => x.dataset.k ?? '');
    d.innerHTML = paineis[d.dataset.area](estado, ui);
    for (const x of d.querySelectorAll('details')) if (abertos.includes(x.dataset.k ?? '')) x.open = true;
    d.querySelectorAll('[data-planta]').forEach(plantar);
    const volta = k && [...d.querySelectorAll('button,input,select,summary,a')].find(x => chave(x) === k);
    if (volta) {
      volta.focus({ preventScroll: true });
      if (escrito !== null) volta.value = escrito;
      else if (volta.matches('input:not([type=checkbox])')) volta.select();
    }
  }
}
export function mostrar(foco) {
  const h = location.hash.slice(1),
    k = Object.hasOwn(telas, h) ? h : 'painel';
  for (const s of $('tela').children) {
    s.hidden = s.dataset.tela !== k;
    s.classList.toggle('brotar', !s.hidden);
  }
  for (const a of document.querySelectorAll('#menu a'))
    a.hash === '#' + k ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  const s = $('tela').querySelector('section:not([hidden])');
  s.querySelectorAll('[data-planta]').forEach(crescer);
  if (foco) {
    scrollTo(0, 0);
    s.querySelector('h1').focus({ preventScroll: true });
  }
}
