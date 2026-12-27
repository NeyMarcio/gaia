// Decide quando comemorar: uma vez, quando o curso fecha 100%. Depois, só se a pessoa pedir.
import { aplicar, avisar, depoisDePintar, estado } from './nucleo.js';
import * as C from '../dados/comandos.js';
import { conclusao } from '../dominio/conclusao.js';
import { calcularCR } from '../dominio/cr.js';
import { festaAberta, festejar } from '../interface/festa.js';
import { mostrarDourado } from '../interface/tema.js';
import { $, inteiro, num, plural } from '../interface/util.js';

let espera = null;
export function comemorar() {
  const c = conclusao(estado);
  if (!c || festaAberta()) return;
  const cr = calcularCR(estado).valor,
    curso = estado.curriculo.curso;
  festejar({
    titulo: curso ? `Você concluiu ${curso}` : 'Você concluiu o curso',
    texto: `${inteiro(c.horas)} horas em ${plural(c.semestres, 'semestre', 'semestres')}${cr === null ? '' : `, com CR calculado de ${num(cr, 2)}`}.`,
    virar: () => {
      if (estado.festa.vista) return;
      aplicar(C.marcarFesta);
      // Na primeira vez, a pessoa sai da festa direto para o Painel, com o curso em 100%.
      location.hash = '#painel';
      scrollTo(0, 0);
    },
  });
}
/* Para ver antes da hora, pelo endereço #parabens. Não altera nenhum dado. */
export const previaDaFesta = () => {
  if (location.hash !== '#parabens' || festaAberta()) return;
  festejar({
    titulo: 'Você concluiu o curso',
    texto: 'Prévia. É isto que acontece quando você fecha 100% do curso.',
    virar: () => mostrarDourado(true),
  });
  $('festa').addEventListener('close', () => avisar('Isto foi uma prévia. Recarregue a página para voltar ao verde.'), {
    once: true,
  });
};
export function vigiarConclusao() {
  depoisDePintar(() => {
    if (estado.festa.vista || espera || !conclusao(estado)) return;
    // Espera a abertura e as janelas saírem da frente.
    espera = setInterval(() => {
      if ($('janela').open || !$('abertura').hidden) return;
      clearInterval(espera);
      espera = null;
      if (!estado.festa.vista) comemorar();
    }, 500);
  });
  addEventListener('hashchange', previaDaFesta);
}
