// Janelas: formulário manual, prévia do PDF, backup e confirmações.
import { $, esc, num, plural, dia } from './util.js';
import { areasDe, areaAutomatica } from '../dominio/areas.js';
import { SITUACOES, NATUREZAS } from '../conteudo/regras-ufba.js';
const j = () => $('janela');
export function abrirJanela(html, aoAgir = {}) {
  const d = j();
  if (d.contains($('aviso'))) document.body.append($('aviso'));
  d.innerHTML = html;
  d.setAttribute('aria-labelledby', 'janela-titulo');
  d.onclick = e => {
    const b = e.target.closest('[data-j]');
    if (!b) return;
    if (b.dataset.j === 'fechar') d.close();
    else aoAgir[b.dataset.j]?.(d, b);
  };
  d.onsubmit = e => {
    e.preventDefault();
    aoAgir.enviar?.(d);
  };
  if (!d.open) d.showModal();
  d.scrollTop = 0;
  return d;
}
export const fechar = () => j().open && j().close();
const opcoes = (o, v, vazia) =>
  (vazia ? `<option value="">${vazia}</option>` : '') +
  Object.entries(o)
    .map(([k, t]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${esc(t)}</option>`)
    .join('');
const campo = (id, r, html, cl = '') =>
  `<label class="${cl}" for="c-${id}">${r}${html}<span class="falha" id="f-${id}"></span></label>`;
const lerNumero = v => {
  v = v.trim().replace(',', '.');
  return v === '' ? null : Number(v);
};
export function mostrarErros(d, erros) {
  d.querySelectorAll('[aria-invalid]').forEach(x => x.removeAttribute('aria-invalid'));
  d.querySelectorAll('.falha').forEach(x => (x.textContent = ''));
  let p;
  for (const [k, t] of Object.entries(erros)) {
    const c = d.querySelector('#c-' + k);
    if (!c) continue;
    c.setAttribute('aria-invalid', 'true');
    c.setAttribute('aria-describedby', 'f-' + k);
    d.querySelector('#f-' + k).textContent = t;
    p = !p || c.compareDocumentPosition(p) & 4 ? c : p;
  }
  p?.focus();
}
export function formulario(c, { salvar, arquivar, area = '', estado }) {
  const novo = !c.id;
  abrirJanela(
    `<form novalidate><h2 id="janela-titulo">${novo ? 'Nova disciplina' : 'Editar disciplina'}</h2>${c.origem === 'pdf' ? '<p class="mudo">Veio do PDF. Se você ler o histórico de novo, poderá escolher entre a sua versão e a dele.</p>' : ''}<div class="campos">
  ${campo('nome', 'Nome', `<input id="c-nome" value="${esc(c.nome)}" autocomplete="off">`, 't')}
  ${campo('codigo', 'Código', `<input id="c-codigo" value="${esc(c.codigo)}" placeholder="ADM202" autocapitalize="characters" autocomplete="off">`)}
  ${campo('semestre', 'Semestre', `<input id="c-semestre" value="${esc(c.semestre)}" placeholder="2026.2" inputmode="decimal" autocomplete="off">`)}
  ${campo('ch', 'Carga horária', `<input id="c-ch" value="${esc(c.ch ?? '')}" inputmode="numeric" placeholder="60">`)}
  ${campo('situacao', 'Situação', `<select id="c-situacao">${opcoes(SITUACOES, c.situacao)}</select>`, 'm')}
  ${campo('nota', 'Nota final', `<input id="c-nota" value="${c.nota === null || c.nota === undefined ? '' : num(c.nota)}" inputmode="decimal" placeholder="Vazio se não houver">`, 'm')}
  ${campo('natureza', 'Tipo', `<select id="c-natureza">${opcoes(NATUREZAS, c.natureza, 'Não informado')}</select>`, 'm')}
  ${campo('professor', 'Professor', `<input id="c-professor" value="${esc(c.professor)}" autocomplete="off">`, 'm')}
  ${campo('area', 'Área', `<select id="c-area">${opcoes(Object.fromEntries(areasDe(estado).map(a => [a, a])), area, c.nome ? `Automática (${esc(areaAutomatica(estado, c).area)})` : 'Automática, pelo nome')}</select>`, 't')}
  </div><div class="acoes"><button class="botao" type="submit">Salvar</button><button class="botao leve" type="button" data-j="fechar">Cancelar</button>${novo ? '' : '<button class="botao leve fim" type="button" data-j="arquivar">Arquivar</button>'}</div></form>`,
    {
      enviar: d => {
        const v = k => d.querySelector('#c-' + k).value;
        salvar(
          {
            nome: v('nome').trim(),
            codigo: v('codigo').trim().toUpperCase(),
            semestre: v('semestre').trim().replace(',', '.'),
            ch: lerNumero(v('ch')),
            nota: lerNumero(v('nota')),
            situacao: v('situacao'),
            natureza: v('natureza') || null,
            professor: v('professor').trim(),
          },
          d,
          v('area'),
        );
      },
      arquivar,
    },
  );
}
export function dadosDoCurso(e, salvar) {
  const v = x => x ?? '';
  abrirJanela(
    `<form novalidate><h2 id="janela-titulo">Dados do curso</h2><p class="mudo">Você encontra estes números no portal do SIGAA.</p><div class="campos">${campo('exigido', 'Horas exigidas', `<input id="c-exigido" inputmode="numeric" value="${v(e.curriculo.exigido?.total)}">`)}${campo('integralizado', 'Horas integralizadas', `<input id="c-integralizado" inputmode="numeric" value="${v(e.curriculo.integralizado?.total)}">`)}${campo('cr', 'CR do SIGAA', `<input id="c-cr" inputmode="decimal" value="${e.indices?.cr === undefined || e.indices?.cr === null ? '' : num(e.indices.cr, 4)}">`)}</div><div class="acoes"><button class="botao" type="submit">Salvar</button><button class="botao leve" type="button" data-j="fechar">Cancelar</button></div></form>`,
    {
      enviar: d => {
        const l = k => lerNumero(d.querySelector('#c-' + k).value),
          x = { exigido: l('exigido'), integralizado: l('integralizado'), cr: l('cr') },
          er = {};
        for (const k of ['exigido', 'integralizado'])
          if (x[k] !== null && !(x[k] >= 0 && x[k] <= 20000)) er[k] = 'Informe um número de horas.';
        if (x.cr !== null && !(x.cr >= 0 && x.cr <= 10)) er.cr = 'O CR vai de 0 a 10.';
        if (Object.keys(er).length) return mostrarErros(d, er);
        salvar(x);
      },
    },
  );
}
const ROT = {
  semestre: 'semestre',
  codigo: 'código',
  nome: 'nome',
  ch: 'carga horária',
  nota: 'nota',
  situacao: 'situação',
  natureza: 'tipo',
  professor: 'professor',
};
const val = (k, v) =>
  k === 'nota'
    ? num(v)
    : k === 'situacao'
      ? SITUACOES[v]
      : k === 'natureza'
        ? (NATUREZAS[v] ?? 'não informado')
        : v || 'vazio';
export function previa(h, p, confirmar) {
  const n = p.novas.length,
    m = p.mudam.length,
    nada = !n && !m;
  abrirJanela(
    `<h2 id="janela-titulo">${nada ? 'Nada novo nas disciplinas' : 'Confira antes de salvar'}</h2><p class="mudo">Histórico emitido em ${dia(h.indices.emitidoEm, true) || 'data não informada'}${h.curriculo.nome ? `, currículo ${esc(h.curriculo.nome)}` : ''}. Nome, CPF, RG, matrícula e nascimento não são guardados.</p>
  <h3>Conferência</h3>${p.conferencia.map(c => `<p><span class="selo ${c.ok ? '' : 'atencao'}">${esc(c.texto)}${c.cr ? `: ${num(c.cr[0], 4)}${c.ok ? '' : ' e ' + num(c.cr[1], 4)}` : ''}</span></p>`).join('')}${h.naoLidas.map(l => `<p class="mudo">${esc(l)}</p>`).join('')}
  ${m ? `<h3>Diferentes do que você tem</h3><p class="mudo">Desmarque para manter a sua versão.</p>${p.mudam.map(x => `<label class="regra"><input type="checkbox" data-usar="${esc(x.id)}" checked><span><b>${esc(x.pdf.nome)}</b>, ${esc(x.pdf.semestre)}<br><span class="mudo">${x.campos.map(k => `${ROT[k]}: ${esc(val(k, x.atual[k]))} passa a ${esc(val(k, x.pdf[k]))}`).join('; ')}</span></span></label>`).join('')}` : ''}
  ${n ? `<h3>${plural(n, 'disciplina nova', 'disciplinas novas')}</h3><div class="rolar" tabindex="0" role="region" aria-label="Disciplinas lidas">${p.novas.map(c => `<div class="previa"><span>${esc(c.semestre)}</span><span>${esc(c.nome)}<br><span class="mudo">${esc(c.codigo)}, ${c.ch} h, ${esc(SITUACOES[c.situacao].toLowerCase())}</span></span><b style="text-align:right">${num(c.nota)}</b></div>`).join('')}</div>` : ''}
  <div class="acoes"><button class="botao" type="button" data-j="ok">${nada ? 'Atualizar CR e horas' : n ? `Registrar ${plural(n, 'disciplina', 'disciplinas')}` : 'Aplicar mudanças'}</button><button class="botao leve" type="button" data-j="fechar">Cancelar</button></div>`,
    { ok: d => confirmar([...d.querySelectorAll('[data-usar]:not(:checked)')].map(x => x.dataset.usar)) },
  );
}
export const mensagem = (t, texto) =>
  abrirJanela(
    `<h2 id="janela-titulo">${esc(t)}</h2><p>${esc(texto)}</p><div class="acoes"><button class="botao" type="button" data-j="fechar">Entendi</button></div>`,
  );
export const confirmar = (t, html, botao, ok, perigo = false) =>
  abrirJanela(
    `<h2 id="janela-titulo">${esc(t)}</h2>${html}<div class="acoes"><button class="botao ${perigo ? 'perigo' : ''}" type="button" data-j="ok">${esc(botao)}</button><button class="botao leve" type="button" data-j="fechar">Cancelar</button></div>`,
    { ok },
  );
export const copiaManual = texto =>
  abrirJanela(
    `<h2 id="janela-titulo">Copie o seu backup</h2><p>Não foi possível salvar o arquivo por aqui. Copie o texto abaixo e guarde em um arquivo com final .json.</p><textarea id="texto-backup" readonly>${esc(texto)}</textarea><div class="acoes"><button class="botao" type="button" data-j="copiar">Copiar</button><button class="botao leve" type="button" data-j="fechar">Fechar</button></div>`,
    {
      copiar: async (d, b) => {
        const t = d.querySelector('textarea');
        t.select();
        try {
          await navigator.clipboard.writeText(texto);
          b.textContent = 'Copiado';
        } catch {
          b.textContent = 'Use Ctrl+C';
        }
      },
    },
  );
