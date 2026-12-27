// Liga cliques, digitação e escolha de arquivos às ações.
import { acoes, mover } from './acoes.js';
import { lerArquivoDeBackup, lerPdf } from './arquivos.js';
import { aplicar, avisar, pintar, tentar, ui } from './nucleo.js';
import * as C from '../dados/comandos.js';
import * as J from '../interface/janelas.js';
import { crescer } from '../interface/plantas.js';
import { mostrar } from '../interface/telas.js';
import { $ } from '../interface/util.js';

export function ligarEventos() {
  $('tela').addEventListener('click', e => {
    const b = e.target.closest('[data-acao]');
    if (b) acoes[b.dataset.acao]?.(b);
  });
  $('tela').addEventListener('change', e => {
    const k = e.target.dataset.regra;
    if (k) return aplicar(s => C.definirRegra(s, k, e.target.checked), { texto: 'Regra alterada.' });
    const { sim, meta } = e.target.dataset;
    if (sim === undefined && meta === undefined) return;
    const t = e.target.value.trim().replace(',', '.'),
      v = t === '' ? null : Number(t);
    e.target.defaultValue = e.target.value;
    aplicar(s => (sim !== undefined ? C.simular(s, sim, v) : C.definirMeta(s, v))).catch(x => {
      avisar(x.message, { erro: true });
      pintar();
    });
  });
  $('arquivo-pdf').addEventListener('change', e => {
    const f = e.target.files[0];
    e.target.value = '';
    if (f) lerPdf(f);
  });
  $('arquivo-backup').addEventListener('change', e => {
    const f = e.target.files[0];
    e.target.value = '';
    if (f) lerArquivoDeBackup(f);
  });
  addEventListener('hashchange', () => mostrar(true));
  document.querySelector('.marca').addEventListener('click', e => crescer(e.currentTarget.querySelector('svg')));
  $('tema').addEventListener('click', () => {
    J.abrirJanela(
      '<h2 id="janela-titulo">Aparência</h2><div class="corpo a-aparencia" data-area="aparencia"></div><div class="acoes"><button class="botao" type="button" data-j="fechar">Pronto</button></div>',
    ).classList.add('leve');
    pintar();
  });
  $('janela').addEventListener('close', () => {
    $('janela').classList.remove('leve');
    document.body.append($('aviso'));
  });
  $('janela').addEventListener('click', e => {
    const b = e.target.closest('[data-acao]');
    if (b) acoes[b.dataset.acao]?.(b);
  });
  // Organizar áreas salva a cada mudança, então clicar fora pode fechar. As outras janelas têm texto digitado e só fecham pelos botões.
  const foraDaJanela = e => {
    const r = $('janela').getBoundingClientRect();
    return (
      e.target === $('janela') &&
      (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
    );
  };
  let apertouFora = false;
  $('janela').addEventListener('pointerdown', e => {
    apertouFora = foraDaJanela(e);
  });
  $('janela').addEventListener('click', e => {
    if (apertouFora && foraDaJanela(e) && $('janela').querySelector('[data-area=organizar]')) J.fechar();
    apertouFora = false;
  });
  $('janela').addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.dataset.novaArea) {
      e.preventDefault();
      acoes.criarArea();
    }
  });
  $('janela').addEventListener('change', async e => {
    const d = e.target.dataset,
      v = e.target.value;
    if (d.mover !== undefined) mover(d.mover, v);
    else if (d.filtro) {
      ui.filtroArea = v;
      pintar();
    } else if (d.conjunto)
      tentar(
        s => C.definirConjunto(s, v),
        () => 'Áreas do curso trocadas. O que você escolheu à mão continua valendo.',
      );
    else if (
      d.renomear !== undefined &&
      !(await tentar(
        s => C.renomearArea(s, d.renomear, v),
        () => 'Área renomeada.',
      ))
    )
      pintar();
  });
  for (const i of ['tela', 'janela'])
    $(i).addEventListener('change', e => {
      if (e.target.dataset.cores !== undefined) aplicar(s => ({ ...s, daltonismo: e.target.checked }));
      if (e.target.dataset.dourado !== undefined) aplicar(s => C.definirDourado(s, e.target.checked));
    });
}
