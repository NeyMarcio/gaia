// Regras institucionais como dados: cada uma tem fonte e situação de validação.
export const REGRAS = [
  { chave: 'ignorarReprovacaoAtipica', padrao: true, titulo: 'Reprovação em semestre atípico fica fora do CR', validada: false,
    nota: 'Hipótese. As resoluções lidas suspendem a reprovação por falta, mas não falam do CR.', fonte: 'Resolução CONSEPE 03/2025', url: 'https://ufba.br/sites/portal.ufba.br/files/resolucoes/resolucao_no_03.2025_-_consepe.pdf' },
  { chave: 'ignorarReprovacaoFalta', padrao: false, titulo: 'Reprovação por falta fica fora do CR', validada: false,
    nota: 'Alternativa para testar. Não encontrei norma que confirme.' },
];
export const FIXAS = [
  { titulo: 'CR é a média das notas ponderada pela carga horária', fonte: 'REGPG, glossário' },
  { titulo: 'Aprovação com nota 5 ou mais e 75% de frequência', fonte: 'REGPG, art. 128' },
];
export const REGPG = 'https://ingresso.ufba.br/sites/ingresso.ufba.br/files/resolucao_09.2024_-_regpg_cae_2024_final.pdf';
export const regrasPadrao = () => Object.fromEntries(REGRAS.map(r => [r.chave, r.padrao]));

export const SITUACOES = {
  aprovada: 'Aprovada', reprovada: 'Reprovada por nota', reprovada_falta: 'Reprovada por falta', reprovada_nota_falta: 'Reprovada por nota e falta',
  em_andamento: 'Em andamento', trancada: 'Trancada', dispensada: 'Dispensada', cancelada: 'Cancelada', transferida: 'Transferida', incorporada: 'Incorporada', cumprida: 'Cumprida', planejada: 'Planejada',
};
export const SIGLAS = { APR: 'aprovada', REP: 'reprovada', REPF: 'reprovada_falta', REPMF: 'reprovada_nota_falta', MATR: 'em_andamento', TRANC: 'trancada', DISP: 'dispensada', CANC: 'cancelada', TRANS: 'transferida', INCORP: 'incorporada', CUMP: 'cumprida' };
export const NATUREZAS = { OB: 'Obrigatória', OP: 'Optativa', EB: 'Equivalente a obrigatória', EP: 'Equivalente a optativa', LV: 'Livre', EC: 'Equivalente a complementar' };

// Departamento ou unidade, pelas letras do código. Sigla desconhecida aparece como está.
const SIGLAS_UNIDADE = [['GADM', 'Administração'], ['ADM', 'Administração'], ['MAT', 'Matemática e Estatística'], ['GDIR', 'Direito'], ['DIR', 'Direito'], ['ECO', 'Economia'], ['FCH', 'Filosofia e Ciências Humanas'], ['IPS', 'Psicologia'], ['FCC', 'Contabilidade']];
export const unidade = codigo => SIGLAS_UNIDADE.find(([s]) => codigo.startsWith(s))?.[1] ?? codigo.replace(/\d+$/, '');
