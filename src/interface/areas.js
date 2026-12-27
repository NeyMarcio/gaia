// Conteúdo de cada área. Recebe o estado e devolve HTML; todo texto vindo dos dados passa por esc().
import { noEscuro, esc, num, inteiro, plural, dia } from './util.js';
import { calcularCR, mesmoCR, progresso, evolucao, crRecente, reprovacoes, ativas, semestresCom, professores, agrupar, porCarga } from '../dominio/cr.js';
import { SITUACOES, NATUREZAS, REGRAS, FIXAS, REGPG } from '../conteudo/regras-ufba.js';
import { areaDe } from '../conteudo/areas-tema.js';
import { projetar, mediaNecessaria, paraCima } from '../dominio/projecao.js';
import { preverFormatura } from '../dominio/formatura.js';
import { destaques } from '../dominio/destaques.js';
const LAPIS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-5L16 4l4 4L9 19zM14 6l4 4"/></svg>';
export const breve = () => '<p class="mudo">Em breve</p>';
const comecar = (leve = 'leve') => `<div class="linha"><button class="botao" type="button" data-acao="pdf">Ler PDF do histórico</button><button class="botao ${leve}" type="button" data-acao="nova">Preencher à mão</button></div>`;
const cor = s => s === 'aprovada' ? '' : s.startsWith('reprovada') ? 'risco' : s === 'em_andamento' ? 'atencao' : 'neutro';
const selo = s => `<span class="selo ${cor(s)}">${esc(SITUACOES[s])}</span>`;
const vazio = e => !ativas(e).length;
/* Dois números diferentes: o CR calculado aqui, com as regras marcadas, e o CR que o SIGAA informa. Só o segundo é oficial. */
export function situacaoCR(e) {
  const c = calcularCR(e).valor, o = e.indices?.cr ?? null; if (c === null) return '';
  if (o === null) return '<span class="selo neutro">Sem CR do SIGAA para comparar</span>';
  return mesmoCR(c, o) ? `<span class="selo">CR do SIGAA: ${num(o, 4)}, igual</span>` : `<span class="selo atencao">CR do SIGAA: ${num(o, 4)}, diferente</span>`;
}
const colunas = (l, k, rot) => l.length ? `<div class="colunas" role="img" aria-label="${esc(rot + ': ' + l.map(x => `${x.semestre}, ${num(x[k], 2)}`).join('; '))}">${l.map(x => `<div><b>${num(x[k], 1)}</b><i style="height:${(x[k] * 7.6).toFixed(1)}%"></i>${x.semestre.slice(2)}${x.parcial ? '<em>parcial</em>' : '<em>&nbsp;</em>'}</div>`).join('')}</div>` : '<p class="mudo">Aparece quando houver notas.</p>';

const alternar = (ui, rot) => `<div class="linha" role="group" aria-label="${rot}">${[['', 'Todas as notas'], ['1', 'Só aprovadas']].map(([v, t]) => `<button class="item" style="width:auto" type="button" data-acao="mediaDe" data-aprovadas="${v}" aria-pressed="${!!ui.soAprovadas === !!v}">${t}</button>`).join('')}</div>`;
const barra = d => `<i style="width:${(d.media * 10).toFixed(1)}%" class="${d.notas < 3 ? 'pouco' : ''}"></i>`;
const POUCO = '<p class="mudo" style="margin-top:10px">Em tom claro, menos de três notas: é cedo para concluir.</p>';
const linhaProf = p => `<li class="prof"><span><b>${esc(p.nome)}</b><small>${p.cursadas.map(c => `${esc(c.nome)}, ${esc(c.semestre)}: ${c.nota === null ? esc(SITUACOES[c.situacao].toLowerCase()) : num(c.nota)}`).join('<br>')}</small></span><span class="v">${plural(p.vezes, 'vez', 'vezes')}</span><b class="v" aria-label="${p.media === null ? 'sem média' : 'média ' + num(p.media)}">${num(p.media)}</b></li>`;

const proj = e => projetar(e, c => areaDe(e, c));
const PISTA = { geral: 'Todas as suas notas', area: 'Mesma área', carga: 'Mesma carga horária', semelhante: 'Nome parecido', recente: 'Dois últimos semestres' };
const GRUPOS = { andamento: 'Em andamento', obrigatoria: 'Obrigatórias que faltam', optativa: 'Optativas a escolher', aberta: 'Disciplinas que faltam' };
// Porcentagens inteiras que sempre somam 100.
export const inteirosQueSomam100 = pesos => { const v = pesos.map(x => Math.floor(x * 100 + 1e-9)); const ordem = pesos.map((x, i) => [x * 100 - v[i], i]).sort((a, b) => b[0] - a[0]); for (let k = 100 - v.reduce((a, x) => a + x, 0), j = 0; j < k; j++) v[ordem[j][1]]++; return v; };
const linhaPista = (p, i, l) => { const pc = inteirosQueSomam100(l.map(x => x.peso))[i]; return `<tr><th scope="row">${PISTA[p.tipo]}</th><td class="peso"><i style="width:${Math.max(2, pc)}%"></i></td><td>${pc}%</td><td>${num(p.media)}</td></tr>`; };
const linhaSim = i => `<li class="sim"><details data-k="sim-${esc(i.chave)}"><summary title="Ver o peso de cada pista"><span>${esc(i.nome)}<small>${i.ch} h${i.area ? ', ' + esc(i.area) : ''}</small></span><span class="est"><span class="so-leitor">Estimativa </span>${num(i.estimada)}<span class="so-leitor">, ver pesos</span></span></summary><div class="pesos"><table><thead><tr><th scope="col">De onde vem a nota</th><th scope="col" colspan="2">Peso</th><th scope="col">Média</th></tr></thead><tbody>${[...i.pistas].sort((x, y) => y.peso - x.peso).map(linhaPista).join('')}</tbody><tfoot><tr><th scope="row" colspan="3">Nota estimada</th><td>${num(i.estimada)}</td></tr></tfoot></table></div></details><input data-sim="${esc(i.chave)}" inputmode="decimal" autocomplete="off" value="${i.simulada === null ? '' : num(i.simulada)}" placeholder="${num(i.estimada)}" aria-label="Nota simulada em ${esc(i.nome)}"></li>`;

export const areas = {
  estimado(e) {
    const p = proj(e); if (!p) return '<p class="mudo">Aparece quando houver notas registradas.</p>'; if (!p.horas) return '<p class="mudo">Não encontrei disciplinas pendentes. Leia o PDF do histórico ou informe o total do curso em Ajustes.</p>';
    return `<div class="num">${num(p.estimado, 1)}</div><p style="margin-top:6px"><b>Faixa esperada: de ${num(p.baixo, 1)} a ${num(p.alto, 1)}.</b> Hoje seu CR calculado é ${num(p.atual, 2)}.</p><p class="mudo" style="margin-top:8px">Faltam ${inteiro(p.horas)} h com nota. A estimativa para elas é uma média de ${num(p.media)}, contando que você passe em todas na primeira vez.</p>`;
  },
  meta(e) {
    const p = proj(e); if (!p?.horas) return '<p class="mudo">Depende das notas e das disciplinas que faltam.</p>'; const m = e.simulacao.meta;
    const campo = `<label class="linha" for="meta-cr"><span>Quero me formar com CR</span><input id="meta-cr" class="curto" data-meta="1" inputmode="decimal" autocomplete="off" value="${m === null ? '' : num(m, Number.isInteger(m * 10) ? 1 : 2)}" placeholder="7,5"></label>`; if (m === null) return `${campo}<p class="mudo" style="margin-top:10px">Digite uma meta. Com tudo o que falta, seu CR final pode ir de ${num(p.minimo, 1)} a ${num(p.maximo, 1)}.</p>`;
    const n = mediaNecessaria(p, m), d = n - p.media;
    if (n > 10) return `${campo}<p style="margin-top:12px"><b>Essa meta não é mais alcançável.</b></p><p class="mudo">Com 10 em tudo o que falta, o CR chegaria a ${num(p.maximo, 2)}.</p>`;
    if (n <= 0) return `${campo}<p style="margin-top:12px"><b>Essa meta já está garantida</b> pelas notas que você tem.</p>`;
    if (n < 5) return `${campo}<p style="margin-top:12px"><b>Basta ser aprovado em tudo o que falta.</b></p><p class="mudo">A nota mínima de aprovação é 5, e a meta pede média ${num(paraCima(n))}.</p>`;
    return `${campo}<div class="num" style="margin-top:14px">${num(paraCima(n))}</div><p>é a média necessária nas ${inteiro(p.horas)} h que faltam.</p><p class="mudo" style="margin-top:6px">${d <= 0 ? 'Está dentro do que a estimativa prevê para você.' : `São ${num(d)} acima do que a estimativa prevê para você.`}</p>`;
  },
  simulador(e) {
    const p = proj(e); if (!p?.itens.length) return '<p class="mudo">Aparece quando houver notas e disciplinas que faltam.</p>'; const t = Object.keys(GRUPOS).filter(g => p.itens.some(i => i.tipo === g));
    return `<p style="max-width:70ch"><b>Clique na nota estimada, em verde, para ver o que pesou nela.</b> Na coluna ao lado, digite uma nota para testar. Onde você não digitar, vale a estimativa. Suas notas reais não mudam.</p><div class="resumo" aria-live="polite">${p.semestre === null ? '' : `<p><span>CR depois deste semestre</span><b>${num(p.semestre, 2)}</b></p>`}<p><span>CR ao se formar</span><b>${num(p.simulado, 2)}</b></p>${p.temSimulacao ? '<button class="botao leve mini" type="button" data-acao="limparSim">Limpar simulação</button>' : ''}</div>${t.map(g => `<div class="sem"><h3 class="cab-sim">${GRUPOS[g]}<span class="cab">estimativa</span><span class="cab">sua nota</span></h3><ul class="lista sims">${p.itens.filter(i => i.tipo === g).map(linhaSim).join('')}</ul></div>`).join('')}`;
  },
  metodo(e) {
    const p = proj(e); if (!p) return '<p class="mudo">Aparece quando houver notas.</p>'; const t = p.teste;
    return `<div class="texto"><p>Para cada disciplina que falta, a GAIA combina cinco pistas: sua média geral, a média na mesma área, a média na mesma carga horária, as notas em matérias de nome parecido e os dois últimos semestres. Quanto mais notas uma pista tem, mais ela pesa. No simulador, clique na nota estimada para ver os pesos.</p>${t ? `<p><b>Quanto ela erra:</b> refiz seus semestres anteriores usando só o que existia antes de cada um. Em ${t.n} notas, o erro médio foi de ${num(t.erro)} por disciplina. Repetir o CR da época erraria ${num(t.erroSimples)}. ${t.erroSimples - t.erro > 0.3 ? 'O método ajuda.' : t.erroSimples > t.erro ? 'O ganho é pequeno, então use como referência, não como promessa.' : 'Com seus dados, o método ainda não supera essa conta simples; use com cautela.'}</p>` : '<p><b>Ainda não há notas suficientes para medir o erro.</b> A faixa usa 1 ponto para mais e para menos.</p>'}<p><b>A faixa</b> mostra o CR final se a média do que falta vier ${num(p.desvio)} abaixo ou acima do previsto${t ? ', que é o quanto seus semestres costumaram se afastar da estimativa' : ''}.</p><p class="mudo">Ficam de fora atividades complementares, ENADE e homologação de extensão, por não terem nota. Estágio e TCC entram como disciplinas com nota; isso ainda não foi confirmado com o Colegiado.</p></div>`;
  },
  progresso(e) {
    const p = progresso(e), planta = `<svg class="planta" data-planta="trepadeira" data-max="${p.fracao ?? 0}" aria-hidden="true"></svg>`;
    if (vazio(e) && !p.oficial) return `<p class="mudo cresce">Comece pelo seu histórico. A leitura acontece no seu aparelho.</p>${comecar()}${planta}`;
    if (p.fracao === null) return `<div class="num">${inteiro(p.horas)} <small>horas aprovadas</small></div><button class="botao mini" type="button" data-acao="curso">Informar total do curso</button>${planta}`;
    const f = preverFormatura(e), prazos = e.curriculo.prazoPadrao ? `Prazo padrão ${esc(e.curriculo.prazoPadrao)}, máximo ${esc(e.curriculo.prazoMaximo)}` : '';
    const feito = `<div class="num">${Math.round(p.fracao * 100)}%</div><p class="mudo">${inteiro(p.horas)} de ${inteiro(p.exigido)} h${p.extra ? `, com ${p.extra} h lançadas à mão` : ''}`;
    if (!f) return `${feito}${prazos ? '<br>' + prazos : ''}</p>${planta}`;
    const materias = q => { const v = Math.round(q * 10) / 10; return `${v.toLocaleString('pt-BR')} ${v < 2 ? 'matéria' : 'matérias'}`; };
    return `<div class="marcos"><div><h3>Curso concluído</h3>${feito}</p></div><div><h3>Formatura estimada</h3><div class="num">${f.semestre}</div><p class="mudo">${f.extenso}${prazos ? '<br>' + prazos : ''}</p>${f.selo ? `<span class="selo ${f.selo[0]}">${f.selo[1]}</span>` : ''}</div></div>${planta}<div class="pontas"><span>Início em ${f.inicio}</span><span>${f.restantes ? `${f.restantes === 1 ? 'Falta' : 'Faltam'} ${plural(f.restantes, 'semestre', 'semestres')} depois do atual` : 'Último semestre'}</span></div><div class="fatos"><p><span>Seu ritmo médio</span><b>${inteiro(Math.round(f.ritmo))} h por semestre</b><small>${materias(f.materias)} por semestre, em média</small></p>${f.faltam ? `<p><span>No ritmo do seu melhor semestre, ${inteiro(f.melhor)} h</span><b>Formatura em ${f.cedo}</b><small>${materias(f.melhorMaterias)} naquele semestre</small></p>` : ''}${f.alvo ? `<p><span>Para o prazo ${f.alvo.nome}, ${f.alvo.semestre}</span><b>${inteiro(f.alvo.horas)} h por semestre</b><small>${materias(f.alvo.materias)} por semestre, em média</small></p>` : ''}</div><details data-k="formatura"><summary>Como a data é estimada</summary><p class="mudo">Depois do semestre atual, faltam ${inteiro(f.faltam)} h em disciplinas. Divido isso pelas horas em que você foi aprovado, em média, ${f.fechados === 1 ? 'no semestre já fechado' : `nos ${f.fechados} semestres já fechados`}. ${f.cursando ? `Conto com a aprovação nas ${inteiro(f.cursando)} h em andamento. ` : ''}O número de matérias do ritmo conta as aprovadas; o do prazo conta as que faltam, com Estágio e TCC valendo uma cada e optativas em blocos de 60 h. Pré-requisitos, oferta de turmas e horas complementares ficam fora da conta e podem adiar a data.</p></details>`;
  },
  crPainel: e => { const c = calcularCR(e).valor; return c === null ? '<p class="mudo">Sem notas ainda.</p>' : `<div class="num">${num(c, 2)}</div>${situacaoCR(e)}${(p => p?.horas ? `<p style="margin-top:10px">Estimado ao se formar: <b>${num(p.estimado, 1)}</b>, entre ${num(p.baixo, 1)} e ${num(p.alto, 1)}. <a href="#projecao">Ver projeção</a></p>` : '')(proj(e))}`; },
  evolucaoCR: e => colunas(evolucao(e), 'acumulado', 'CR calculado, acumulado'),
  crComparado(e) {
    const r = calcularCR(e), o = e.indices?.cr ?? null; if (r.valor === null) return `<p class="mudo">O CR aparece quando houver notas.</p>${comecar()}`;
    const origem = e.indices?.origem === 'pdf' ? `Valor oficial, lido no histórico de ${dia(e.indices.emitidoEm)}` : 'Digitado por você nos dados do curso';
    const juizo = o === null ? '' : mesmoCR(r.valor, o) ? '<span class="selo">Os dois são iguais</span>' : `<span class="selo atencao">Diferença de ${num(Math.abs(r.valor - o), 4)}</span><p class="mudo">Pode ser uma regra marcada em Ajustes, uma nota lançada à mão ou um histórico antigo. Na dúvida, vale o do SIGAA.</p>`;
    return `<div class="marcos dois-cr"><div><h3>CR calculado</h3><div class="num">${num(r.valor, 4)}</div><p class="mudo">Conta da GAIA com ${plural(r.entram.length, 'nota', 'notas')} em ${inteiro(r.horas)} h, pelas <a href="#ajustes">regras marcadas</a></p></div><div><h3>CR do SIGAA</h3><div class="num">${o === null ? '–' : num(o, 4)}</div><p class="mudo">${o === null ? 'Leia o PDF do histórico ou digite em Ajustes, nos dados do curso' : origem}</p></div></div>${juizo}${r.fora.length ? `<details><summary>${plural(r.fora.length, 'nota ficou de fora', 'notas ficaram de fora')} do CR calculado</summary>${r.fora.map(f => `<p class="mudo">${esc(f.cursada.nome)}, ${esc(f.cursada.semestre)}, nota ${num(f.cursada.nota)}: ${esc(f.motivo)}. Regra ainda não validada.</p>`).join('')}</details>` : ''}`;
  },
  crAprovadas: e => { const r = calcularCR(e, { filtro: c => c.situacao === 'aprovada' }); return r.valor === null ? '<p class="mudo">Aparece quando houver uma disciplina aprovada com nota.</p>' : `<div class="num">${num(r.valor, 4)}</div><p class="mudo" style="margin-top:8px">Só aprovações: ${plural(r.entram.length, 'nota', 'notas')} em ${inteiro(r.horas)} h, com peso pela carga horária.</p>`; },
  professores(e, ui) {
    const l = professores(e, ui.soAprovadas), mais = l.filter(p => p.vezes > 1), uma = l.filter(p => p.vezes === 1); if (!l.length) return '<p class="mudo">Aparece quando as disciplinas tiverem professor.</p>';
    return `${alternar(ui, 'Notas consideradas na média por professor')}${mais.length ? `<ul class="lista">${mais.map(linhaProf).join('')}</ul>` : '<p class="mudo" style="margin-top:10px">Você ainda não repetiu nenhum professor.</p>'}${uma.length ? `<details><summary>${plural(uma.length, 'professor', 'professores')} com uma disciplina</summary><ul class="lista">${uma.map(linhaProf).join('')}</ul></details>` : ''}<p class="mudo" style="margin-top:10px">A contagem inclui trancadas e em andamento. A média mostra o seu resultado, não avalia o professor.</p>`;
  },
  porArea(e, ui) {
    const l = agrupar(e, c => areaDe(e, c), ui.soAprovadas); if (!l.length) return '<p class="mudo">Aparece quando houver notas.</p>';
    return `${alternar(ui, 'Notas consideradas na média por área')}<div class="barras">${l.map(d => `<details data-k="${esc(d.nome)}"><summary><span>${esc(d.nome)}</span><b>${num(d.media)}</b>${barra(d)}<small>${plural(d.notas, 'nota', 'notas')}</small></summary><ul class="lista">${d.cursadas.map(c => `<li class="prof"><span>${esc(c.nome)}<small>${esc(c.semestre)}, ${c.ch} h${c.situacao === 'aprovada' ? '' : ', ' + esc(SITUACOES[c.situacao].toLowerCase())}${c.nota !== null && !d.dentro.has(c.id) ? ', fora desta média' : ''}</small></span><b class="v">${num(c.nota)}</b><button class="icone" type="button" data-acao="editar" data-id="${esc(c.id)}" aria-label="Editar ${esc(c.nome)}">${LAPIS}</button></li>`).join('')}</ul></details>`).join('')}</div>${POUCO}<p class="mudo">A GAIA deduz a área pelo nome. Abra uma área para ver as disciplinas e corrigir no lápis.</p>`;
  },
  carga(e, ui) {
    const l = porCarga(e, ui.soAprovadas); if (!l.length) return '<p class="mudo">Aparece quando houver notas.</p>';
    return `${alternar(ui, 'Notas consideradas na média por carga horária')}<ul class="barras">${l.map(d => `<li><span>${d.nome} h</span><b>${num(d.media)}</b>${barra(d)}<small>${plural(d.notas, 'nota', 'notas')}</small></li>`).join('')}</ul>${POUCO}`;
  },
  destaques(e) {
    const l = destaques(e, c => areaDe(e, c)); if (!l.length) return '<p class="mudo">Aparecem quando houver notas suficientes para comparar, com pelo menos três em cada grupo.</p>';
    return `<ul class="lista">${l.map(d => `<li><b class="selo ${d.tom}">${esc(d.titulo)}</b><p>${esc(d.texto)}</p><p class="mudo">${esc(d.base)}</p></li>`).join('')}</ul>`;
  },
  crRecente: e => { const r = crRecente(e); return r.valor === null ? '<p class="mudo">Sem notas ainda.</p>' : `<div class="num">${num(r.valor, 2)}</div><p class="mudo">${esc(r.semestres.join(' e '))}, semestres já fechados</p>`; },
  mediaSemestre: (e, ui) => { const l = evolucao(e), so = !!ui.soAprovadas; return (l.length ? alternar(ui, 'Notas consideradas na média') : '') + colunas(l, so ? 'aprovadas' : 'media', so ? 'Média ponderada do semestre, só aprovadas' : 'Média ponderada do semestre'); },
  horas(e) {
    const p = progresso(e), i = e.curriculo.integralizado, x = e.curriculo.exigido;
    if (vazio(e) && !p.oficial) return comecar();
    const parte = (r, k) => i?.[k] !== null && i?.[k] !== undefined && x?.[k] ? `<dt>${r}</dt><dd>${inteiro(i[k])} de ${inteiro(x[k])} h</dd>` : '';
    return `<div class="linha" style="gap:10px 32px"><div class="num">${inteiro(p.horas)} <small>${p.exigido ? `de ${inteiro(p.exigido)} h` : 'horas'}</small></div><dl>${parte('Obrigatórias', 'obrigatorias')}${parte('Optativas', 'optativas')}${parte('Complementares', 'complementares')}</dl></div>`;
  },
  creditos: () => '<p class="mudo">O histórico da UFBA conta horas, não créditos.</p>',
  reprovacoes: e => vazio(e) ? '<p class="mudo">Sem dados ainda.</p>' : `<div class="num">${reprovacoes(e).length}</div>`,
  semestres(e, ui) {
    const s = semestresCom(e).reverse(); if (!s.length) return '<p class="mudo">Aparecem aqui depois do registro.</p>';
    return [['', 'Todos', ativas(e).length], ...s.map(r => [r, r, ativas(e).filter(c => c.semestre === r).length])].map(([v, t, n]) => `<button class="item" type="button" data-acao="filtrar" data-semestre="${esc(v)}" aria-pressed="${(ui.semestre ?? '') === v}"><span>${esc(t)}${e.semestres.find(x => x.rotulo === v)?.atipico ? ' <small>atípico</small>' : ''}</span><small>${n}</small></button>`).join('');
  },
  cursadas(e, ui) {
    if (vazio(e)) return `<p class="mudo" style="max-width:52ch;margin-bottom:14px">Escolha o PDF do histórico emitido no SIGAA da UFBA para preencher tudo de uma vez, ou registre uma disciplina por vez. Você confere antes de salvar.</p>${comecar()}`;
    const ss = semestresCom(e).filter(s => !ui.semestre || s === ui.semestre).reverse();
    return `<div style="margin-bottom:18px">${comecar()}</div>` + ss.map(s => { const l = ativas(e).filter(c => c.semestre === s).sort((a, b) => a.nome.localeCompare(b.nome)), m = calcularCR(e, { filtro: c => c.semestre === s }).valor, ap = calcularCR(e, { filtro: c => c.semestre === s && c.situacao === 'aprovada' }).valor;
      return `<div class="sem"><h3>${esc(s)} <span>${m === null ? 'sem média' : (l.some(c => c.situacao === 'em_andamento') ? 'média parcial ' : 'média ') + num(m, 2)}${e.semestres.find(x => x.rotulo === s)?.atipico ? ', semestre atípico' : ''}</span>${ap === null ? '' : ` <span>só aprovadas ${num(ap, 2)}</span>`}</h3>${l.map(c => `<div class="disc"><div><b>${esc(c.nome)}</b><small>${esc(c.codigo)}${c.professor ? ', ' + esc(c.professor) : ''}</small></div><span class="v ch">${c.ch} h</span><b class="v" aria-label="${c.nota === null ? 'sem nota' : 'nota ' + num(c.nota)}">${num(c.nota)}</b><span class="st">${selo(c.situacao)}</span><button class="icone" type="button" data-acao="editar" data-id="${esc(c.id)}" aria-label="Editar ${esc(c.nome)}">${LAPIS}</button></div>`).join('')}</div>`; }).join('');
  },
  backup(e, ui) {
    return `<p class="mudo">${ui.semDisco ? 'Este navegador não está guardando os dados. Salve um backup antes de sair.' : e.ultimoBackup ? `Último backup em ${dia(e.ultimoBackup, true)}.` : 'Você ainda não salvou um backup.'} Seus dados ficam só neste navegador; se ele for limpo, só o backup os traz de volta.</p><div class="linha" style="margin-top:14px"><button class="botao" type="button" data-acao="backup">Salvar backup</button><button class="botao leve" type="button" data-acao="restaurar">Restaurar</button><button class="botao leve" type="button" data-acao="copias">Cópias internas</button></div><p style="margin-top:12px"><button class="botao leve mini" type="button" data-acao="apagar">Apagar meus dados</button></p>`;
  },
  regras(e) {
    return `<p class="mudo">CR calculado com as regras marcadas: <b style="color:var(--tinta)">${num(calcularCR(e).valor, 4)}</b> ${situacaoCR(e)}</p>${REGRAS.map(r => `<label class="regra"><input type="checkbox" data-regra="${r.chave}" ${e.regras[r.chave] ? 'checked' : ''}><span><b>${esc(r.titulo)}</b><br><span class="mudo"><span class="selo atencao">Não validada</span> ${esc(r.nota)}${r.url ? ` <a href="${r.url}">${esc(r.fonte)}</a>` : ''}</span></span></label>`).join('')}${FIXAS.map(f => `<p class="regra"><span></span><span>${esc(f.titulo)}<br><a class="mudo" href="${REGPG}">${esc(f.fonte)}</a></span></p>`).join('')}<p style="margin-top:8px"><button class="botao leve mini" type="button" data-acao="curso">Editar dados do curso</button></p>`;
  },
  aparencia: e => `<div class="linha" role="group" aria-label="Tema">${[['sistema', `Igual ao aparelho${e.tema === 'sistema' ? `, ${noEscuro() ? 'escuro' : 'claro'} agora` : ''}`], ['claro', 'Claro'], ['escuro', 'Escuro']].map(([v, t]) => `<button class="item" style="width:auto" type="button" data-acao="tema" data-tema="${v}" aria-pressed="${e.tema === v}">${t}</button>`).join('')}</div><label class="regra" style="margin-top:12px"><input type="checkbox" data-cores="1" ${e.daltonismo ? 'checked' : ''}><span><b>Cores para daltonismo</b><br><span class="mudo">Troca o verde e o vermelho das situações por azul e vinho, e dá uma forma a cada uma. Funciona com o tema claro e o escuro.</span></span></label><p class="linha" style="gap:6px 18px">${['aprovada', 'em_andamento', 'reprovada'].map(selo).join('')}</p>`,
  alteracoes: e => e.alteracoes.length ? `<ul class="lista">${e.alteracoes.slice(0, 12).map(a => `<li>${esc(a.acao)}: ${esc(a.alvo)}<br><span class="mudo">${dia(a.em, true)}</span></li>`).join('')}</ul>` : '<p class="mudo">As mudanças aparecem aqui.</p>',
};
