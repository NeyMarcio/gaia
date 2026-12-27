// Junta os painéis de todas as telas. Cada um recebe o estado e devolve HTML.
import { ajustes } from './ajustes.js';
import { desempenho } from './desempenho.js';
import { historico } from './historico.js';
import { painel } from './painel.js';
import { projecao } from './projecao.js';

export const paineis = { ...painel, ...desempenho, ...projecao, ...historico, ...ajustes };
