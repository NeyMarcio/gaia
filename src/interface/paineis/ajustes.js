// Tela Ajustes: backup, regras, aparência, áreas e registro de alterações.
import { conclusao } from '../../dominio/conclusao.js';
import { FIXAS, REGPG, REGRAS } from '../../conteudo/regras-ufba.js';
import {
  CONJUNTOS,
  OUTRAS,
  areaAutomatica,
  areaDe,
  areasDe,
  conjuntoDe,
  conjuntoDoCurso,
  disciplinas,
} from '../../dominio/areas.js';
import { calcularCR } from '../../dominio/cr.js';
import { selo, situacaoCR } from './comum.js';
import { dia, esc, noEscuro, num, plural } from '../util.js';

export const ajustes = {
  backup(e, ui) {
    return `<p class="mudo">${ui.semDisco ? 'Este navegador não está guardando os dados. Salve um backup antes de sair.' : e.ultimoBackup ? `Último backup em ${dia(e.ultimoBackup, true)}.` : 'Você ainda não salvou um backup.'} Seus dados ficam só neste navegador; se ele for limpo, só o backup os traz de volta.</p><div class="linha" style="margin-top:14px"><button class="botao" type="button" data-acao="backup">Salvar backup</button><button class="botao leve" type="button" data-acao="restaurar">Restaurar</button><button class="botao leve" type="button" data-acao="copias">Cópias internas</button></div><p style="margin-top:12px"><button class="botao leve mini" type="button" data-acao="apagar">Apagar meus dados</button></p>`;
  },
  regras(e) {
    return `<p class="mudo">CR calculado com as regras marcadas: <b style="color:var(--tinta)">${num(calcularCR(e).valor, 4)}</b> ${situacaoCR(e)}</p>${REGRAS.map(r => `<label class="regra"><input type="checkbox" data-regra="${r.chave}" ${e.regras[r.chave] ? 'checked' : ''}><span><b>${esc(r.titulo)}</b><br><span class="mudo"><span class="selo atencao">Não validada</span> ${esc(r.nota)}${r.url ? ` <a href="${r.url}">${esc(r.fonte)}</a>` : ''}</span></span></label>`).join('')}${FIXAS.map(f => `<p class="regra"><span></span><span>${esc(f.titulo)}<br><a class="mudo" href="${REGPG}">${esc(f.fonte)}</a></span></p>`).join('')}<p style="margin-top:8px"><button class="botao leve mini" type="button" data-acao="curso">Editar dados do curso</button></p>`;
  },
  aparencia: e =>
    `<div class="linha" role="group" aria-label="Tema">${[
      ['sistema', `Igual ao aparelho${e.tema === 'sistema' ? `, ${noEscuro() ? 'escuro' : 'claro'} agora` : ''}`],
      ['claro', 'Claro'],
      ['escuro', 'Escuro'],
    ]
      .map(
        ([v, t]) =>
          `<button class="item" style="width:auto" type="button" data-acao="tema" data-tema="${v}" aria-pressed="${e.tema === v}">${t}</button>`,
      )
      .join(
        '',
      )}</div><label class="regra" style="margin-top:12px"><input type="checkbox" data-cores="1" ${e.daltonismo ? 'checked' : ''}><span><b>Cores para daltonismo</b><br><span class="mudo">Troca o verde e o vermelho das situações por azul e vinho, e dá uma forma a cada uma. Funciona com o tema claro e o escuro.</span></span></label>${conclusao(e) ? `<label class="regra"><input type="checkbox" data-dourado="1" ${e.festa.dourado ? 'checked' : ''}><span><b>Dourado de formatura</b><br><span class="mudo">Desmarque para voltar ao verde.</span></span></label>` : ''}<p class="linha" style="gap:6px 18px">${['aprovada', 'em_andamento', 'reprovada'].map(selo).join('')}</p>`,
  resumoAreas(e) {
    const l = disciplinas(e),
      sem = l.filter(d => areaDe(e, d) === OUTRAS).length,
      c = e.curriculo.curso;
    return `<p>${esc(CONJUNTOS[conjuntoDe(e)].nome)}${e.areasProprias.length ? `, mais ${plural(e.areasProprias.length, 'área sua', 'áreas suas')}` : ''}</p><p class="mudo">${e.conjunto ? 'Escolhidas por você.' : c ? (conjuntoDoCurso(c) ? `Escolhidas pelo curso do histórico: ${esc(c)}.` : `Ainda não há áreas prontas para ${esc(c)}. Estas são gerais; ajuste ao seu curso.`) : 'Padrão da GAIA. Para trocar, abra a organização.'} ${l.length ? (sem ? `${plural(sem, 'disciplina está', 'disciplinas estão')} em Outras.` : 'Todas as disciplinas têm área.') : ''}</p><p style="margin-top:12px"><button class="botao leve mini" type="button" data-acao="organizar">Organizar áreas</button></p>`;
  },
  organizar(e, ui) {
    const cj = conjuntoDe(e),
      nomes = areasDe(e),
      todas = disciplinas(e).map(d => ({ ...d, area: areaDe(e, d), auto: areaAutomatica(e, d) })),
      f = nomes.includes(ui.filtroArea) ? ui.filtroArea : '',
      l = f ? todas.filter(d => d.area === f) : todas,
      n = a => todas.filter(d => d.area === a).length;
    const op = (v, t, s) => `<option value="${esc(v)}" ${s ? 'selected' : ''}>${esc(t)}</option>`;
    return `<div class="campos"><label class="m">Áreas do curso<select data-conjunto="1">${Object.entries(CONJUNTOS)
      .map(([k, c]) => op(k, c.nome, k === cj))
      .join(
        '',
      )}</select></label><label class="m">Mostrar<select data-filtro="1">${op('', `Todas as disciplinas (${todas.length})`, !f)}${nomes.map(a => op(a, `${a} (${n(a)})`, a === f)).join('')}</select></label></div>
    <h3>Suas áreas</h3>${e.areasProprias.length ? `<ul class="lista">${e.areasProprias.map(a => `<li class="linha"><input class="cresce campo" data-renomear="${esc(a)}" value="${esc(a)}" maxlength="30" autocomplete="off" aria-label="Nome da área ${esc(a)}"><small class="mudo">${plural(n(a), 'disciplina', 'disciplinas')}</small><button class="botao leve mini" type="button" data-acao="excluirArea" data-area-nome="${esc(a)}">Excluir</button></li>`).join('')}</ul>` : '<p class="mudo">Crie áreas que façam sentido no seu curso, como Clínica ou Direito Penal.</p>'}<div class="linha" style="margin-top:8px"><input class="cresce campo" data-nova-area="1" maxlength="30" autocomplete="off" placeholder="Nome da nova área" aria-label="Nome da nova área"><button class="botao mini" type="button" data-acao="criarArea">Criar área</button></div>
    <h3>Disciplinas</h3><p class="mudo">Ao trocar uma área, as disciplinas automáticas de nome parecido acompanham.</p>${l.length ? `<ul class="lista">${l.map(d => `<li class="mover"><span>${esc(d.nome)}<small>${esc(d.codigo)}${!e.areas[d.codigo] && d.auto.modelo ? `, como ${esc(d.auto.modelo)}` : ''}</small></span><select data-mover="${esc(d.codigo)}" aria-label="Área de ${esc(d.nome)}">${op('', `${d.auto.area} (automática)`, !e.areas[d.codigo])}${nomes.map(a => op(a, a, e.areas[d.codigo] === a)).join('')}</select></li>`).join('')}</ul>` : `<p>${todas.length ? 'Nenhuma disciplina nesta área.' : 'As disciplinas aparecem depois da leitura do histórico.'}</p>`}`;
  },
  alteracoes: e =>
    e.alteracoes.length
      ? `<ul class="lista">${e.alteracoes
          .slice(0, 12)
          .map(a => `<li>${esc(a.acao)}: ${esc(a.alvo)}<br><span class="mudo">${dia(a.em, true)}</span></li>`)
          .join('')}</ul>`
      : '<p class="mudo">As mudanças aparecem aqui.</p>',
};
