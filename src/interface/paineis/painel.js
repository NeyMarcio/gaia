// Tela Painel: progresso, destaques e resumo do CR.
import { areaDe } from '../../dominio/areas.js';
import { conclusao, obrigatoriasQueFaltam } from '../../dominio/conclusao.js';
import { calcularCR, evolucao, progresso } from '../../dominio/cr.js';
import { destaques } from '../../dominio/destaques.js';
import { preverFormatura } from '../../dominio/formatura.js';
import { colunas, comecar, proj, situacaoCR, vazio } from './comum.js';
import { esc, inteiro, num, plural } from '../util.js';

export const painel = {
  progresso(e) {
    const p = progresso(e),
      planta = `<svg class="planta" data-planta="trepadeira" data-max="${p.fracao ?? 0}" aria-hidden="true"></svg>`;
    if (vazio(e) && !p.oficial)
      return `<p class="mudo cresce">Comece pelo seu histórico. A leitura acontece no seu aparelho.</p>${comecar()}${planta}`;
    if (p.fracao === null)
      return `<div class="num">${inteiro(p.horas)} <small>horas aprovadas</small></div><button class="botao mini" type="button" data-acao="curso">Informar total do curso</button>${planta}`;
    const fim = conclusao(e);
    if (fim) {
      const cr = calcularCR(e).valor;
      return `<div class="marcos"><div><h3>Curso concluído</h3><div class="num">100%</div><p class="mudo">${inteiro(p.horas)} de ${inteiro(p.exigido)} h</p></div><div><h3>Último semestre</h3><div class="num">${esc(fim.semestre ?? '–')}</div><p class="mudo">${plural(fim.semestres, 'semestre cursado', 'semestres cursados')}</p></div></div>${planta}<div class="fatos"><p><span>CR calculado ao concluir</span><b>${num(cr, 2)}</b></p><p><span>Disciplinas cumpridas</span><b>${inteiro(fim.aprovadas)}</b></p></div><p style="flex:1 1 100%;margin-top:12px"><button class="botao mini" type="button" data-acao="festa">Ver a comemoração de novo</button></p>`;
    }
    const falta = p.fracao === 1 ? obrigatoriasQueFaltam(e) : [];
    const f = preverFormatura(e),
      prazos = e.curriculo.prazoPadrao
        ? `Prazo padrão ${esc(e.curriculo.prazoPadrao)}, máximo ${esc(e.curriculo.prazoMaximo)}`
        : '';
    const feito = `<div class="num">${Math.floor(p.fracao * 100)}%</div><p class="mudo">${inteiro(p.horas)} de ${inteiro(p.exigido)} h${p.extra ? `, com ${p.extra} h lançadas à mão` : ''}${falta.length ? `. As horas fecharam, mas ainda falta ${esc(falta[0].nome)}${falta.length > 1 ? ` e mais ${falta.length - 1}` : ''}` : ''}`;
    if (!f) return `${feito}${prazos ? '<br>' + prazos : ''}</p>${planta}`;
    const materias = q => {
      const v = Math.round(q * 10) / 10;
      return `${v.toLocaleString('pt-BR')} ${v < 2 ? 'matéria' : 'matérias'}`;
    };
    return `<div class="marcos"><div><h3>Curso concluído</h3>${feito}</p></div><div><h3>Formatura estimada</h3><div class="num">${f.semestre}</div><p class="mudo">${f.extenso}${prazos ? '<br>' + prazos : ''}</p>${f.selo ? `<span class="selo ${f.selo[0]}">${f.selo[1]}</span>` : ''}</div></div>${planta}<div class="pontas"><span>Início em ${f.inicio}</span><span>${f.restantes ? `${f.restantes === 1 ? 'Falta' : 'Faltam'} ${plural(f.restantes, 'semestre', 'semestres')} depois do atual` : 'Último semestre'}</span></div><div class="fatos"><p><span>Seu ritmo médio</span><b>${inteiro(Math.round(f.ritmo))} h por semestre</b><small>${materias(f.materias)} por semestre, em média</small></p>${f.faltam ? `<p><span>No ritmo do seu melhor semestre, ${inteiro(f.melhor)} h</span><b>Formatura em ${f.cedo}</b><small>${materias(f.melhorMaterias)} naquele semestre</small></p>` : ''}${f.alvo ? `<p><span>Para o prazo ${f.alvo.nome}, ${f.alvo.semestre}</span><b>${inteiro(f.alvo.horas)} h por semestre</b><small>${materias(f.alvo.materias)} por semestre, em média</small></p>` : ''}</div><details data-k="formatura"><summary>Como a data é estimada</summary><p class="mudo">Depois do semestre atual, faltam ${inteiro(f.faltam)} h em disciplinas. Divido isso pelas horas em que você foi aprovado, em média, ${f.fechados === 1 ? 'no semestre já fechado' : `nos ${f.fechados} semestres já fechados`}. ${f.cursando ? `Conto com a aprovação nas ${inteiro(f.cursando)} h em andamento. ` : ''}O número de matérias do ritmo conta as aprovadas; o do prazo conta as que faltam, com Estágio e TCC valendo uma cada e optativas em blocos de 60 h. Pré-requisitos, oferta de turmas e horas complementares ficam fora da conta e podem adiar a data.</p></details>`;
  },
  crPainel: e => {
    const c = calcularCR(e).valor;
    return c === null
      ? '<p class="mudo">Sem notas ainda.</p>'
      : `<div class="num">${num(c, 2)}</div>${situacaoCR(e)}${(p => (p?.horas ? `<p style="margin-top:10px">Estimado ao se formar: <b>${num(p.estimado, 1)}</b>, entre ${num(p.baixo, 1)} e ${num(p.alto, 1)}. <a href="#projecao">Ver projeção</a></p>` : ''))(proj(e))}`;
  },
  evolucaoCR: e => colunas(evolucao(e), 'acumulado', 'CR calculado, acumulado'),
  destaques(e) {
    const l = destaques(e, c => areaDe(e, c));
    if (!l.length)
      return '<p class="mudo">Aparecem quando houver notas suficientes para comparar, com pelo menos três em cada grupo.</p>';
    return `<ul class="lista">${l.map(d => `<li><b class="selo ${d.tom}">${esc(d.titulo)}</b><p>${esc(d.texto)}</p><p class="mudo">${esc(d.base)}</p></li>`).join('')}</ul>`;
  },
};
