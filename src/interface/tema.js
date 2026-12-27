// Tema claro ou escuro e cores para daltonismo.
import { conclusao } from '../dominio/conclusao.js';
import { redesenharRodape } from './rodape.js';
import { $, noEscuro } from './util.js';

// O botão mostra sempre o tema que está valendo, mesmo quando quem decide é o aparelho.
let escuro = null;
const mostrarTema = () => {
  const e = noEscuro(),
    r = document.documentElement;
  $('tema-atual').textContent = e ? 'Tema escuro' : 'Tema claro';
  $('tema').setAttribute('aria-label', `Aparência, ${e ? 'tema escuro' : 'tema claro'}`);
  if (e === escuro) return;
  if (escuro !== null) {
    r.classList.add('trocando');
    setTimeout(() => r.classList.remove('trocando'), 400);
  }
  escuro = e;
  r.classList.toggle('escuro', e);
  redesenharRodape();
};
// Depois do curso concluído, o verde vira ouro, a menos que a pessoa desligue em Aparência.
let dourado = null,
  previa = false;
const aplicarDourado = quer => {
  const r = document.documentElement;
  if (quer === dourado) return;
  if (dourado !== null) {
    r.classList.add('virando');
    setTimeout(() => r.classList.remove('virando'), 1900);
  }
  dourado = quer;
  r.classList.toggle('dourado', quer);
  redesenharRodape();
};
export const mostrarDourado = v => {
  previa = v;
  aplicarDourado(v);
};
/* Redesenha quando o aparelho ou a página hospedeira troca de tema. */
export function aoMudarTema(redesenhar) {
  matchMedia('(prefers-color-scheme:dark)').addEventListener('change', () => {
    mostrarTema();
    redesenhar();
  });
  new MutationObserver(mostrarTema).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });
}
// O Claude impõe o tema dele em data-theme e color-scheme. A escolha feita aqui usa um atributo próprio, que vence os dois (base.css).
export const aplicarTema = estado => {
  const r = document.documentElement;
  if (estado.tema === 'sistema') delete r.dataset.gaiaTema;
  else r.dataset.gaiaTema = estado.tema;
  if (estado.daltonismo) r.dataset.cores = 'daltonismo';
  else delete r.dataset.cores;
  mostrarTema();
  aplicarDourado(previa || (estado.festa.vista && estado.festa.dourado && conclusao(estado) !== null));
};
