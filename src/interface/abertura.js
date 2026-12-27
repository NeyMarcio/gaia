// Animação de abertura, uma vez por sessão.
import { calmo, crescer } from './plantas.js';
import { mostrar } from './telas.js';
import { $ } from './util.js';

export function abertura() {
  const ab = $('abertura');
  let vista = false;
  try {
    vista = !!sessionStorage.getItem('gaia-abertura');
    sessionStorage.setItem('gaia-abertura', '1');
  } catch {
    /* segue sem lembrar */
  }
  if (!vista && !calmo) {
    ab.hidden = false;
    crescer(ab.querySelector('svg'));
    const sair = () => {
      if (ab.classList.contains('fim')) return;
      ab.classList.add('fim');
      crescer(document.querySelector('.marca svg'));
      crescer(document.querySelector('.mato svg'));
      mostrar();
      setTimeout(() => {
        ab.hidden = true;
      }, 700);
    };
    setTimeout(sair, 4900);
    ab.addEventListener('click', sair);
    addEventListener('keydown', sair, { once: true });
  }
}
