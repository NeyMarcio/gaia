import { $, dia, plural, esc, noEscuro } from './interface/util.js';
import { montar, mostrar, preencher } from './interface/telas.js';
import { crescer, animar, calmo } from './interface/plantas.js';
import { rodape, redesenharRodape } from './interface/rodape.js';
import * as J from './interface/janelas.js';
import * as C from './dados/comandos.js';
import { abrir, Conflito } from './dados/armazenamento.js';
import { estadoVazio } from './dados/esquema.js';
import { criarBackup, lerBackup, comparar } from './dados/backup.js';
import { lerHistorico } from './dados/leitor-historico.js';
import { areaDe, disciplinas } from './conteudo/areas-tema.js';
import { ativas } from './dominio/cr.js';

let estado = estadoVazio(), disco = null, fila = Promise.resolve(), relogio; const ui = { semestre: '', semDisco: false };
let canal = null; try { canal = new BroadcastChannel('gaia'); } catch { /* sem aviso entre abas */ }
// O botão mostra sempre o tema que está valendo, mesmo quando quem decide é o aparelho.
let escuro = null;
const mostrarTema = () => { const e = noEscuro(), r = document.documentElement; $('tema-atual').textContent = e ? 'Tema escuro' : 'Tema claro'; $('tema').setAttribute('aria-label', `Aparência, ${e ? 'tema escuro' : 'tema claro'}`); if (e === escuro) return;
  if (escuro !== null) { r.classList.add('trocando'); setTimeout(() => r.classList.remove('trocando'), 400); } escuro = e; r.classList.toggle('escuro', e); redesenharRodape(); };
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', () => { mostrarTema(); pintar(); }); new MutationObserver(mostrarTema).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
// O Claude impõe o tema dele em data-theme e color-scheme. A escolha feita aqui usa um atributo próprio, que vence os dois (base.css).
const tema = () => { const r = document.documentElement; if (estado.tema === 'sistema') delete r.dataset.gaiaTema; else r.dataset.gaiaTema = estado.tema; if (estado.daltonismo) r.dataset.cores = 'daltonismo'; else delete r.dataset.cores; mostrarTema(); };
const pintar = () => { tema(); preencher(estado, ui); };
function avisar(t, { desfazer = null, erro = false } = {}) {
  const a = $('aviso'); a.className = erro ? 'erro' : ''; a.textContent = t; if (desfazer) { const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Desfazer'; b.onclick = () => { a.hidden = true; desfazer(); }; a.append(b); }
  ($('janela').open ? $('janela') : document.body).append(a); // com janela aberta, só o que está dentro dela aparece e recebe clique
  a.hidden = false; clearTimeout(relogio); relogio = setTimeout(() => { a.hidden = true; }, erro ? 9000 : 6000);
}
/* Toda mudança passa por aqui: calcula, grava e só então mostra. */
function aplicar(comando, { motivo = null, texto = null, desfazer = null } = {}) {
  const r = fila.then(async () => {
    const novo = comando(estado); if (novo === estado) return true;
    if (disco) try { estado = await disco.salvar(novo, { motivo: motivo ?? (ui.danificado ? 'Dados danificados' : null) }); ui.danificado = false; canal?.postMessage(estado.rev); } catch (x) {
      if (x instanceof Conflito) { estado = await disco.carregar(); pintar(); avisar('Os dados mudaram em outra aba. Mostrei a versão mais nova; repita a mudança.', { erro: true }); return false; }
      avisar(x?.name === 'QuotaExceededError' ? 'Não salvo: o navegador está sem espaço.' : 'Não salvo: ' + x.message, { erro: true }); return false;
    } else estado = novo;
    pintar(); if (texto) avisar(texto + (disco ? '' : ' Só vale até fechar esta página.'), { desfazer }); return true;
  });
  fila = r.catch(() => {}); return r;
}
canal?.addEventListener('message', async () => { if (disco) { estado = await disco.carregar(); pintar(); } });

const manual = c => J.formulario({ nome: '', codigo: '', semestre: ui.semestre || '', ch: null, nota: null, situacao: 'aprovada', natureza: null, professor: '', ...c }, {
  area: estado.areas[c.codigo] ?? '', estado,
  async salvar(d, janela, area) { try { if (await aplicar(e => C.definirArea(C.salvarCursada(e, d, c.id ?? null), d.codigo, area), { texto: c.id ? 'Disciplina atualizada.' : 'Disciplina registrada.' })) J.fechar(); } catch (x) { if (x instanceof C.Invalida) J.mostrarErros(janela, x.erros); else avisar(x.message, { erro: true }); } },
  async arquivar() { if (await aplicar(e => C.arquivar(e, c.id), { texto: 'Disciplina arquivada.', desfazer: () => aplicar(e => C.arquivar(e, c.id, true), { texto: 'Disciplina recuperada.' }) })) J.fechar(); },
});
async function lerPdf(f) {
  avisar('Lendo o PDF…');
  try {
    if (f.size > 20e6) throw new Error('O arquivo é grande demais para ser um histórico.');
    const { linhasDoPdf } = await import('./dados/pdf.js'); let linhas;
    try { linhas = await linhasDoPdf(new Uint8Array(await f.arrayBuffer())); } catch (x) { throw new Error(x?.name === 'PasswordException' ? 'O PDF está protegido por senha.' : 'Não consegui abrir este arquivo como PDF.'); }
    if (!linhas.length) throw new Error('O PDF não tem texto. Use o arquivo emitido pelo SIGAA, não uma foto ou digitalização.');
    const h = lerHistorico(linhas); $('aviso').hidden = true;
    J.previa(h, C.planejarImportacao(estado, h), async manter => { if (await aplicar(e => C.importar(e, h, manter), { motivo: 'Antes de importar o histórico', texto: 'Histórico registrado.' })) J.fechar(); });
  } catch (x) { $('aviso').hidden = true; J.mensagem('Não deu para ler o histórico', x.message + ' Nada foi alterado.'); }
}
async function salvarBackup() {
  const q = new Date(), p = v => String(v).padStart(2, '0'), nome = `gaia-backup-${q.getFullYear()}-${p(q.getMonth() + 1)}-${p(q.getDate())}.json`, texto = criarBackup({ ...estado, ultimoBackup: q.toISOString() }, q.toISOString()); let ok = false;
  const hospedado = window.top !== window || !!window.claude;
  if (hospedado) { try { const d = await window.claude?.use?.('downloads'); if (d) { await d.save({ filename: nome, data: new Blob([texto], { type: 'application/json' }) }); ok = true; } } catch { /* recusado ou indisponível */ } if (!ok) return J.copiaManual(texto); }
  else { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([texto], { type: 'application/json' })); a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
  await aplicar(e => ({ ...e, ultimoBackup: q.toISOString() }), { texto: 'Backup gerado. Guarde o arquivo em um lugar seguro.' });
}
function proporRestauracao(dados, origem) {
  const d = comparar(estado, dados), l = (t, v) => v.length ? `<p><b>${t}</b>: ${v.length}. <span class="mudo">${esc(v.slice(0, 4).map(c => c.nome).join(', '))}${v.length > 4 ? '…' : ''}</span></p>` : '';
  J.confirmar('Restaurar estes dados?', `<p class="mudo">${esc(origem)}, com ${plural(ativas(dados).length, 'disciplina', 'disciplinas')}. Uma cópia do que você tem agora fica guardada.</p>${l('Serão acrescentadas', d.acrescenta)}${l('Serão alteradas', d.altera)}${l('Sairão da lista', d.remove)}${!d.acrescenta.length && !d.altera.length && !d.remove.length ? '<p>As disciplinas são iguais às atuais.</p>' : ''}`, 'Restaurar', async () => { if (await aplicar(e => C.restaurar(e, dados, origem), { motivo: 'Antes de restaurar', texto: 'Dados restaurados.' })) J.fechar(); });
}
async function verCopias() {
  const l = disco ? await disco.copias() : [];
  J.abrirJanela(`<h2 id="janela-titulo">Cópias internas</h2><p class="mudo">Ficam neste navegador e não substituem o backup em arquivo.</p>${l.length ? `<ul class="lista">${l.map((c, i) => `<li class="linha"><span class="cresce">${esc(c.motivo)}<br><span class="mudo">${dia(c.quando, true)}, ${plural(ativas(c.estado).length, 'disciplina', 'disciplinas')}</span></span><button class="botao leve mini" type="button" data-j="usar" data-i="${i}">Restaurar</button></li>`).join('')}</ul>` : '<p>Ainda não há cópias.</p>'}<div class="acoes"><button class="botao" type="button" data-j="fechar">Fechar</button></div>`, { usar: (d, b) => { const c = l[b.dataset.i]; proporRestauracao(c.estado, `Cópia de ${dia(c.quando, true)}`); } });
}
const acoes = {
  pdf: () => $('arquivo-pdf').click(), restaurar: () => $('arquivo-backup').click(), backup: salvarBackup, copias: verCopias,
  nova: b => manual(b.dataset.situacao ? { situacao: b.dataset.situacao } : {}), editar: b => manual(estado.cursadas.find(c => c.id === b.dataset.id)),
  filtrar: b => { ui.semestre = b.dataset.semestre; pintar(); }, mediaDe: b => { ui.soAprovadas = !!b.dataset.aprovadas; pintar(); },
  tema: b => aplicar(e => ({ ...e, tema: b.dataset.tema })),
  limparSim: () => aplicar(C.limparSimulacao, { texto: 'Simulação limpa.' }),
  organizar: () => { ui.filtroArea = ''; J.abrirJanela('<h2 id="janela-titulo">Organizar áreas</h2><div data-area="organizar"></div><div class="acoes"><button class="botao" type="button" data-j="fechar">Pronto</button></div>'); pintar(); },
  criarArea: async () => { const c = $('janela').querySelector('[data-nova-area]'), nome = c.value; await tentar(s => C.criarArea(s, nome), () => { const n = $('janela').querySelector('[data-nova-area]'); n.value = ''; n.focus(); return `Área ${nome.trim()} criada.`; }); },
  excluirArea: b => { const a = b.dataset.areaNome, antes = estado; return tentar(s => C.excluirArea(s, a), () => `Área ${a} excluída. As disciplinas dela voltaram à classificação automática.`, () => aplicar(s => ({ ...structuredClone(s), areasProprias: antes.areasProprias, areas: antes.areas }), { texto: 'Área recuperada.' })); },
  curso: () => J.dadosDoCurso(estado, async d => { if (await aplicar(e => C.salvarCurso(e, d), { texto: 'Dados do curso atualizados.' })) J.fechar(); }),
  apagar: () => J.confirmar('Apagar todos os seus dados?', '<p>As disciplinas, o CR e as regras saem da GAIA. Uma cópia interna fica guardada neste navegador, em Cópias internas.</p>', 'Apagar tudo', async () => { if (await aplicar(C.apagarTudo, { motivo: 'Antes de apagar tudo', texto: 'Dados apagados.' })) J.fechar(); }, true),
};
// Mudança com nome digitado: mostra o erro em vez de falhar em silêncio.
async function tentar(comando, texto, desfazer = null) { try { if (await aplicar(comando)) avisar(texto(), { desfazer }); return true; } catch (x) { avisar(x.message, { erro: true }); return false; } }
async function mover(codigo, area) {
  const antes = new Map(disciplinas(estado).map(d => [d.codigo, areaDe(estado, d)])), velha = estado.areas[codigo] ?? '';
  await tentar(s => C.definirArea(s, codigo, area), () => { const junto = disciplinas(estado).filter(d => d.codigo !== codigo && areaDe(estado, d) !== antes.get(d.codigo)).map(d => d.nome); return `Área atualizada.${junto.length ? ` Também ${junto.length === 1 ? 'mudou' : 'mudaram'}: ${junto.slice(0, 3).join(', ')}${junto.length > 3 ? '…' : ''}.` : ''}`; }, () => aplicar(s => C.definirArea(s, codigo, velha), { texto: 'Mudança desfeita.' }));
}
$('tela').addEventListener('click', e => { const b = e.target.closest('[data-acao]'); if (b) acoes[b.dataset.acao]?.(b); });
$('tela').addEventListener('change', e => { const k = e.target.dataset.regra; if (k) return aplicar(s => C.definirRegra(s, k, e.target.checked), { texto: 'Regra alterada.' });
  const { sim, meta } = e.target.dataset; if (sim === undefined && meta === undefined) return;
  const t = e.target.value.trim().replace(',', '.'), v = t === '' ? null : Number(t);
  e.target.defaultValue = e.target.value; aplicar(s => sim !== undefined ? C.simular(s, sim, v) : C.definirMeta(s, v)).catch(x => { avisar(x.message, { erro: true }); pintar(); }); });
$('arquivo-pdf').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) lerPdf(f); });
$('arquivo-backup').addEventListener('change', async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const b = lerBackup(await f.text()); proporRestauracao(b.dados, `Backup de ${dia(b.criadoEm, true)}`); } catch (x) { J.mensagem('Não deu para restaurar', x.message); } });

montar(); pintar(); addEventListener('hashchange', () => mostrar(true)); mostrar();
document.querySelector('.marca').addEventListener('click', e => crescer(e.currentTarget.querySelector('svg')));

$('tema').addEventListener('click', () => { J.abrirJanela('<h2 id="janela-titulo">Aparência</h2><div class="corpo a-aparencia" data-area="aparencia"></div><div class="acoes"><button class="botao" type="button" data-j="fechar">Pronto</button></div>').classList.add('leve'); pintar(); });
$('janela').addEventListener('close', () => { $('janela').classList.remove('leve'); document.body.append($('aviso')); });
$('janela').addEventListener('click', e => { const b = e.target.closest('[data-acao]'); if (b) acoes[b.dataset.acao]?.(b); });
$('janela').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset.novaArea) { e.preventDefault(); acoes.criarArea(); } });
$('janela').addEventListener('change', async e => { const d = e.target.dataset, v = e.target.value;
  if (d.mover !== undefined) mover(d.mover, v); else if (d.filtro) { ui.filtroArea = v; pintar(); } else if (d.conjunto) tentar(s => C.definirConjunto(s, v), () => 'Áreas do curso trocadas. O que você escolheu à mão continua valendo.');
  else if (d.renomear !== undefined && !(await tentar(s => C.renomearArea(s, d.renomear, v), () => 'Área renomeada.'))) pintar(); });
for (const i of ['tela', 'janela']) $(i).addEventListener('change', e => { if (e.target.dataset.cores !== undefined) aplicar(s => ({ ...s, daltonismo: e.target.checked })); });

/* Abertura: uma vez por sessão */
const ab = $('abertura'); let vista = false; try { vista = !!sessionStorage.getItem('gaia-abertura'); sessionStorage.setItem('gaia-abertura', '1'); } catch { /* segue sem lembrar */ }
if (!vista && !calmo) {
  ab.hidden = false; crescer(ab.querySelector('svg'));
  const sair = () => { if (ab.classList.contains('fim')) return; ab.classList.add('fim'); crescer(document.querySelector('.marca svg')); crescer(document.querySelector('.mato svg')); mostrar(); setTimeout(() => { ab.hidden = true; }, 700); };
  setTimeout(sair, 4900); ab.addEventListener('click', sair); addEventListener('keydown', sair, { once: true });
}
rodape(); animar();
fila = (async () => {
  try { disco = await abrir(); estado = await disco.carregar(); navigator.storage?.persist?.().catch?.(() => {}); }
  catch (x) { ui.semDisco = true; const danificado = /danificados/.test(x.message), futura = /mais nova/.test(x.message);
    if (danificado) { ui.semDisco = false; ui.danificado = true; estado = { ...estadoVazio(), rev: await disco.revisao() }; } else disco = null;
    avisar(danificado ? x.message + ' Restaure um backup ou uma cópia interna, em Ajustes.' : futura ? 'Seus dados são de uma versão mais nova da GAIA. Atualize a página; nada será gravado até lá.' : 'Este navegador não permite guardar dados. O que você fizer vale só até fechar a página.', { erro: true }); }
  pintar(); const p = document.querySelector('section:not([hidden]) .a-progresso svg'); if (p) crescer(p);
})();
