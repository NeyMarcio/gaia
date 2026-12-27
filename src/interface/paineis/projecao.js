// Tela Projeção: CR estimado, média necessária, simulador e explicação do método.
import { conclusao } from '../../dominio/conclusao.js';
import { mediaNecessaria, paraCima } from '../../dominio/projecao.js';
import { proj } from './comum.js';
import { esc, inteiro, num } from '../util.js';

const PISTA = {
  geral: 'Todas as suas notas',
  area: 'Mesma área',
  carga: 'Mesma carga horária',
  semelhante: 'Nome parecido',
  recente: 'Dois últimos semestres',
};
const GRUPOS = {
  andamento: 'Em andamento',
  obrigatoria: 'Obrigatórias que faltam',
  optativa: 'Optativas a escolher',
  aberta: 'Disciplinas que faltam',
};
// Porcentagens inteiras que sempre somam 100.
export const inteirosQueSomam100 = pesos => {
  const v = pesos.map(x => Math.floor(x * 100 + 1e-9));
  const ordem = pesos.map((x, i) => [x * 100 - v[i], i]).sort((a, b) => b[0] - a[0]);
  for (let k = 100 - v.reduce((a, x) => a + x, 0), j = 0; j < k; j++) v[ordem[j][1]]++;
  return v;
};
const linhaPista = (p, i, l) => {
  const pc = inteirosQueSomam100(l.map(x => x.peso))[i];
  return `<tr><th scope="row">${PISTA[p.tipo]}</th><td class="peso"><i style="width:${Math.max(2, pc)}%"></i></td><td>${pc}%</td><td>${num(p.media)}</td></tr>`;
};
const linhaSim = i =>
  `<li class="sim"><details data-k="sim-${esc(i.chave)}"><summary title="Ver o peso de cada pista"><span>${esc(i.nome)}<small>${i.ch} h${i.area ? ', ' + esc(i.area) : ''}</small></span><span class="est"><span class="so-leitor">Estimativa </span>${num(i.estimada)}<span class="so-leitor">, ver pesos</span></span></summary><div class="pesos"><table><thead><tr><th scope="col">De onde vem a nota</th><th scope="col" colspan="2">Peso</th><th scope="col">Média</th></tr></thead><tbody>${[
    ...i.pistas,
  ]
    .sort((x, y) => y.peso - x.peso)
    .map(linhaPista)
    .join(
      '',
    )}</tbody><tfoot><tr><th scope="row" colspan="3">Nota estimada</th><td>${num(i.estimada)}</td></tr></tfoot></table></div></details><input data-sim="${esc(i.chave)}" inputmode="decimal" autocomplete="off" value="${i.simulada === null ? '' : num(i.simulada)}" placeholder="${num(i.estimada)}" aria-label="Nota simulada em ${esc(i.nome)}"></li>`;

export const projecao = {
  estimado(e) {
    const p = proj(e);
    if (!p) return '<p class="mudo">Aparece quando houver notas registradas.</p>';
    if (!p.horas && conclusao(e))
      return `<div class="num">${num(p.atual, 2)}</div><p style="margin-top:6px"><b>Curso concluído.</b> Este é o seu CR calculado final.</p>`;
    if (!p.horas)
      return '<p class="mudo">Não encontrei disciplinas pendentes. Leia o PDF do histórico ou informe o total do curso em Ajustes.</p>';
    return `<div class="num">${num(p.estimado, 1)}</div><p style="margin-top:6px"><b>Faixa esperada: de ${num(p.baixo, 1)} a ${num(p.alto, 1)}.</b> Hoje seu CR calculado é ${num(p.atual, 2)}.</p><p class="mudo" style="margin-top:8px">Faltam ${inteiro(p.horas)} h com nota. A estimativa para elas é uma média de ${num(p.media)}, contando que você passe em todas na primeira vez.</p>`;
  },
  meta(e) {
    const p = proj(e);
    if (conclusao(e)) return '<p class="mudo">Curso concluído: não falta nenhuma nota.</p>';
    if (!p?.horas) return '<p class="mudo">Depende das notas e das disciplinas que faltam.</p>';
    const m = e.simulacao.meta;
    const campo = `<label class="linha" for="meta-cr"><span>Quero me formar com CR</span><input id="meta-cr" class="curto" data-meta="1" inputmode="decimal" autocomplete="off" value="${m === null ? '' : num(m, Number.isInteger(m * 10) ? 1 : 2)}" placeholder="7,5"></label>`;
    if (m === null)
      return `${campo}<p class="mudo" style="margin-top:10px">Digite uma meta. Com tudo o que falta, seu CR final pode ir de ${num(p.minimo, 1)} a ${num(p.maximo, 1)}.</p>`;
    const n = mediaNecessaria(p, m),
      d = n - p.media;
    if (n > 10)
      return `${campo}<p style="margin-top:12px"><b>Essa meta não é mais alcançável.</b></p><p class="mudo">Com 10 em tudo o que falta, o CR chegaria a ${num(p.maximo, 2)}.</p>`;
    if (n <= 0)
      return `${campo}<p style="margin-top:12px"><b>Essa meta já está garantida</b> pelas notas que você tem.</p>`;
    if (n < 5)
      return `${campo}<p style="margin-top:12px"><b>Basta ser aprovado em tudo o que falta.</b></p><p class="mudo">A nota mínima de aprovação é 5, e a meta pede média ${num(paraCima(n))}.</p>`;
    return `${campo}<div class="num" style="margin-top:14px">${num(paraCima(n))}</div><p>é a média necessária nas ${inteiro(p.horas)} h que faltam.</p><p class="mudo" style="margin-top:6px">${d <= 0 ? 'Está dentro do que a estimativa prevê para você.' : `São ${num(d)} acima do que a estimativa prevê para você.`}</p>`;
  },
  simulador(e) {
    const p = proj(e);
    if (conclusao(e)) return '<p class="mudo">Curso concluído: não há mais notas para simular.</p>';
    if (!p?.itens.length) return '<p class="mudo">Aparece quando houver notas e disciplinas que faltam.</p>';
    const t = Object.keys(GRUPOS).filter(g => p.itens.some(i => i.tipo === g));
    return `<p style="max-width:70ch"><b>Clique na nota estimada, em verde, para ver o que pesou nela.</b> Na coluna ao lado, digite uma nota para testar. Onde você não digitar, vale a estimativa. Suas notas reais não mudam.</p><div class="resumo" aria-live="polite">${p.semestre === null ? '' : `<p><span>CR depois deste semestre</span><b>${num(p.semestre, 2)}</b></p>`}<p><span>CR ao se formar</span><b>${num(p.simulado, 2)}</b></p>${p.temSimulacao ? '<button class="botao leve mini" type="button" data-acao="limparSim">Limpar simulação</button>' : ''}</div>${t
      .map(
        g =>
          `<div class="sem"><h3 class="cab-sim">${GRUPOS[g]}<span class="cab">estimativa</span><span class="cab">sua nota</span></h3><ul class="lista sims">${p.itens
            .filter(i => i.tipo === g)
            .map(linhaSim)
            .join('')}</ul></div>`,
      )
      .join('')}`;
  },
  metodo(e) {
    const p = proj(e);
    if (!p) return '<p class="mudo">Aparece quando houver notas.</p>';
    const t = p.teste;
    return `<div class="texto"><p>Para cada disciplina que falta, a GAIA combina cinco pistas: sua média geral, a média na mesma área, a média na mesma carga horária, as notas em matérias de nome parecido e os dois últimos semestres. Quanto mais notas uma pista tem, mais ela pesa. No simulador, clique na nota estimada para ver os pesos.</p>${t ? `<p><b>Quanto ela erra:</b> refiz seus semestres anteriores usando só o que existia antes de cada um. Em ${t.n} notas, o erro médio foi de ${num(t.erro)} por disciplina, com peso pela carga horária. Repetir o CR da época erraria ${num(t.erroSimples)}. ${t.erroSimples - t.erro > 0.3 ? 'O método ajuda.' : t.erroSimples > t.erro ? 'O ganho é pequeno, então use como referência, não como promessa.' : 'Com seus dados, o método ainda não supera essa conta simples; use com cautela.'}</p>` : '<p><b>Ainda não há notas suficientes para medir o erro.</b> A faixa usa 1 ponto para mais e para menos.</p>'}<p><b>A faixa</b> mostra o CR final se a média do que falta vier ${num(p.desvio)} abaixo ou acima do previsto${t ? ', que é esse mesmo erro médio' : ''}. É uma margem de segurança, não uma garantia: o resultado pode ficar fora dela.</p><p class="mudo">Ficam de fora atividades complementares, ENADE e homologação de extensão, por não terem nota. Estágio e TCC entram como disciplinas com nota; isso ainda não foi confirmado com o Colegiado.</p></div>`;
  },
};
