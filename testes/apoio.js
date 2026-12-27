// Estados fictícios usados pelos testes.
import * as C from '../src/dados/comandos.js';
import { estadoVazio } from '../src/dados/esquema.js';
import { lerHistorico } from '../src/dados/leitor-historico.js';
import { areaDe } from '../src/dominio/areas.js';
import { projetar } from '../src/dominio/projecao.js';
import { linhas } from './amostra.js';

export const cheio = () => C.importar(estadoVazio(), lerHistorico(linhas)),
  nova = (x = {}) => ({
    semestre: '2029.2',
    codigo: 'TST100',
    nome: 'Teste',
    ch: 60,
    nota: null,
    situacao: 'em_andamento',
    natureza: 'OB',
    professor: '',
    ...x,
  });
export const projetarEstado = e => projetar(e, c => areaDe(e, c));
