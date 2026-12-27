// Tema claro ou escuro e cores para daltonismo.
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
};
