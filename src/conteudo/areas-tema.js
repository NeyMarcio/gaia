// Área de cada disciplina, deduzida pelo nome. É uma sugestão da GAIA; a escolha feita por você tem prioridade.
// A ordem importa: vale a primeira regra que combinar.
const REGRAS = [
  ['Direito', /\bdireito|legislac|juridic|tributari/],
  ['Setor público', /financas publicas|politicas? publicas?|governamental|gestao publica|administracao (publica|politica)|estado e sociedade/],
  ['Finanças e contabilidade', /financeir|financas|contab|custos|orcament|investimento/],
  ['Marketing', /mercadologic|marketing|consumidor|\bvendas/],
  ['Gestão de pessoas', /\bpessoas|recursos humanos|diversidade|lideranca/],
  ['Estratégia e negócios', /estrateg|empreended|negocio|inovacao/],
  ['Tecnologia', /informatic|sistemas de inform|tecnolog|computac|automacao|programacao/],
  ['Pesquisa e prática', /pesquisa|iniciacao cientifica|metodos qualitativos|metodologia|seminarios? de pratica|estagio|conclusao de curso|\btcc\b/],
  ['Operações e projetos', /producao|operac|logistic|qualidade|projetos/],
  ['Métodos quantitativos', /matematic|estatistic|quantitativ|calculo/],
  ['Economia', /econom/],
  ['Comunicação', /comunicac|redacao|portugues|ingles|espanhol|libras/],
  ['Organizações', /organizac|administrador|introducao a administracao|teorias? .*administra/],
  ['Humanidades', /filosof|psicolog|sociolog|antropolog|\betica/],
];
export const OUTRAS = 'Outras';
export const AREAS = [...REGRAS.map(r => r[0]), OUTRAS].sort((a, b) => a === OUTRAS ? 1 : b === OUTRAS ? -1 : a.localeCompare(b, 'pt-BR'));
const simples = s => (s ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
export const areaSugerida = nome => REGRAS.find(([, r]) => r.test(simples(nome)))?.[0] ?? OUTRAS;
export const areaDe = (e, c) => e.areas?.[c.codigo] ?? areaSugerida(c.nome);
