// Área de cada disciplina. Ordem de prioridade: 1) a que você escolheu; 2) a que você escolheu para uma disciplina de nome parecido;
// 3) a regra do conjunto de áreas em uso, pelo nome. Nas regras vale a primeira que combinar.
import { ativas } from '../dominio/cr.js';
import { semelhanca } from '../dominio/projecao.js';
const ADMINISTRACAO = [
  ['Direito', /\bdireito|legislac|juridic|tributari/],
  ['Setor público', /financas publicas|politicas? publicas?|governamental|gestao publica|administracao (publica|politica)|estado e sociedade/],
  ['Finanças e contabilidade', /financeir|financas|contab|custos|orcament|investimento/],
  ['Marketing', /mercadologic|marketing|consumidor|\bvendas/],
  ['Gestão de pessoas', /\bpessoas|recursos humanos|diversidade|lideranca/],
  ['Estratégia e negócios', /estrateg|empreended|negocio|inovacao/],
  ['Tecnologia', /informatic|sistemas (de inform|operaciona)|software|algoritm|redes de comput|tecnolog|computac|automacao|programacao/],
  ['Pesquisa e prática', /pesquisa|iniciacao cientifica|metodos qualitativos|metodologia|seminarios? de pratica|estagio|conclusao de curso|\btcc\b/],
  ['Operações e projetos', /producao|operac|logistic|qualidade|projetos/],
  ['Métodos quantitativos', /matematic|estatistic|quantitativ|calculo/],
  ['Economia', /econom/],
  ['Comunicação', /comunicac|redacao|portugues|ingles|espanhol|libras/],
  ['Organizações', /organizac|administrador|introducao a administracao|teorias? .*administra/],
  ['Humanidades', /filosof|psicolog|sociolog|antropolog|\betica/],
];
/* Para qualquer curso: grandes campos do conhecimento. Separa bem um curso misturado, mas não detalha por dentro de uma área. */
const GERAIS = [
  ['Pesquisa e prática', /pesquisa|iniciacao cientifica|metodologia (cientifica|do trabalho)|estagio|internato|conclusao de curso|\btcc\b|monografia/],
  ['Computação', /computac|programac|algoritm|software|compilador|banco de dados|redes de comput|sistemas (operaciona|de inform|distribu)|inteligencia artificial|estrutura de dados|informatic/],
  ['Direito', /direito|juridic|legislac|processo (civil|penal|do trabalho)|criminolog|constituc/],
  ['Educação', /pedagog|didatic|\bensino\b|educac|curriculo|libras/],
  ['Saúde', /saude|medic|clinic|cirurg|enferm|farmac|patolog|anatom|fisiolog|semiolog|epidemiolog|nutric|odonto|terapeut|pediatr|psiquiatr|imunolog|parasitolog/],
  ['Biologia', /biolog|genetic|ecolog|zoolog|botanic|celular|histolog|embriolog|bioquimic|microbiolog/],
  ['Engenharias', /engenharia|resistencia dos materiais|mecanica dos (fluidos|solidos|solos)|desenho tecnico|estruturas|circuitos|eletron|hidraulic|concreto|topograf|termodinamic|construcao/],
  ['Química', /quimic/],
  ['Física', /\bfisica\b|mecanica|optica|eletromagnet|ondas/],
  ['Matemática e estatística', /matematic|calculo|algebra|geometria|estatistic|probabilidade|equacoes|numeric/],
  ['Administração e economia', /administra|econom|contab|financ|marketing|empreended|gestao|orcament|mercado/],
  ['Letras e línguas', /literatura|linguistic|\blingua|latim|grego|portugues|ingles|espanhol|frances|redacao|producao de texto|semantic|fonetic|morfolog/],
  ['Artes e comunicação', /\barte|music|teatro|danca|desenho|design|comunicac|jornalis|cinema|audiovisual|fotograf|estetica|arquitet|urbanis/],
  ['Humanas e sociais', /filosof|sociolog|antropolog|histor|psicolog|geograf|politic|\betica|sociedade|cultura/],
];
export const OUTRAS = 'Outras';
export const CONJUNTOS = { administracao: { nome: 'Administração', regras: ADMINISTRACAO }, geral: { nome: 'Gerais, para qualquer curso', regras: GERAIS }, minhas: { nome: 'Só as que eu criar', regras: [] } };
const ordenar = l => [...new Set(l)].filter(a => a !== OUTRAS).sort((a, b) => a.localeCompare(b, 'pt-BR')).concat(OUTRAS);
export const AREAS = ordenar(ADMINISTRACAO.map(r => r[0]));
const simples = s => (s ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
export const areaSugerida = (nome, conjunto = 'administracao') => CONJUNTOS[conjunto].regras.find(([, r]) => r.test(simples(nome)))?.[0] ?? OUTRAS;
/* Sem escolha sua, o curso escrito no histórico decide. Sem curso, continua como sempre foi: Administração. */
export const conjuntoDe = e => e.conjunto ?? (!e.curriculo?.curso || /administra/.test(simples(e.curriculo.curso)) ? 'administracao' : 'geral');
export const areasDe = e => ordenar([...CONJUNTOS[conjuntoDe(e)].regras.map(r => r[0]), ...(e.areasProprias ?? []), ...Object.values(e.areas ?? {})]);
/* Uma linha por código: cursadas e obrigatórias pendentes. */
export function disciplinas(e) { const m = new Map(); for (const c of [...ativas(e), ...(e.curriculo?.pendentes ?? []).filter(p => p.ch >= 15)]) if (!m.has(c.codigo)) m.set(c.codigo, { codigo: c.codigo, nome: c.nome }); return [...m.values()].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')); }
const memoria = new WeakMap();
const escolhidas = e => { let l = memoria.get(e); if (!l) memoria.set(e, l = Object.keys(e.areas ?? {}).length ? disciplinas(e).filter(d => e.areas[d.codigo]).map(d => ({ ...d, area: e.areas[d.codigo] })) : []); return l; };
/* Devolve a área automática e, quando ela veio de uma escolha sua, o nome da disciplina que serviu de modelo. */
export function areaAutomatica(e, c) {
  let melhor = null; for (const d of escolhidas(e)) { if (d.codigo === c.codigo) continue; const s = semelhanca(d.nome, c.nome); if (s >= 0.6 && s > (melhor?.s ?? 0)) melhor = { s, area: d.area, modelo: d.nome }; }
  return melhor ?? { area: areaSugerida(c.nome, conjuntoDe(e)), modelo: null };
}
export const areaDe = (e, c) => e.areas?.[c.codigo] ?? areaAutomatica(e, c).area;
