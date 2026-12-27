// Ponto de partida: monta as telas, liga os eventos e carrega os dados.
import { previaDaFesta, vigiarConclusao } from './aplicacao/comemoracao.js';
import { ligarEventos } from './aplicacao/eventos.js';
import { iniciar, pintar } from './aplicacao/nucleo.js';
import { abertura } from './interface/abertura.js';
import { animar } from './interface/plantas.js';
import { rodape } from './interface/rodape.js';
import { montar, mostrar } from './interface/telas.js';
import { aoMudarTema } from './interface/tema.js';

montar();
pintar();
mostrar();
ligarEventos();
vigiarConclusao();
aoMudarTema(pintar);
abertura();
rodape();
animar();
iniciar().then(previaDaFesta);
