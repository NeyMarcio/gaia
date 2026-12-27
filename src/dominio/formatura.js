// Previsão do semestre de formatura pelo ritmo de horas aprovadas. Criada pelo autor dentro da página e trazida para o código.
import { ativas } from './cr.js';
import { oQueFalta } from './projecao.js';
import { areaDe } from './areas.js';
export function preverFormatura(e) {
  const indice = s => {
    const m = /(20\d\d)\.([1-3])/.exec(s ?? '');
    return m ? m[1] * 2 + (m[2] > 1 ? 1 : 0) : null;
  };
  const rotulo = i => `${Math.floor(i / 2)}.${(i % 2) + 1}`,
    soma = l => l.reduce((a, c) => a + c.ch, 0);
  const feitas = ativas(e).filter(
    c => !['dispensada', 'cumprida', 'incorporada'].includes(c.situacao) && indice(c.semestre) !== null,
  );
  const cursando = feitas.filter(c => c.situacao === 'em_andamento'),
    atual = cursando.length ? Math.max(...cursando.map(c => indice(c.semestre))) : null;
  const fechadas = feitas.filter(c => atual === null || indice(c.semestre) < atual);
  if (!fechadas.length) return null;
  const is = fechadas.map(c => indice(c.semestre)),
    ini = Math.min(...is),
    fim = Math.max(...is);
  const porSemestre = Array.from({ length: fim - ini + 1 }, (_, k) =>
    soma(fechadas.filter(c => c.situacao === 'aprovada' && indice(c.semestre) === ini + k)),
  );
  const matPorSemestre = porSemestre.map(
    (_, k) => fechadas.filter(c => c.situacao === 'aprovada' && indice(c.semestre) === ini + k).length,
  );
  const ritmo = porSemestre.reduce((a, h) => a + h, 0) / porSemestre.length,
    melhor = Math.max(...porSemestre);
  const restam = oQueFalta(e, c => areaDe(e, c)).filter(i => i.tipo !== 'andamento'),
    faltam = soma(restam);
  if (!ritmo || (!faltam && atual === null)) return null;
  const d = new Date(),
    hoje = d.getFullYear() * 2 + (d.getMonth() > 5 ? 1 : 0),
    base = Math.max(atual ?? fim, hoje - 1);
  const quando = h => base + Math.ceil(faltam / h - 1e-9),
    i = quando(ritmo),
    padrao = indice(e.curriculo.prazoPadrao),
    maximo = indice(e.curriculo.prazoMaximo);
  const selo =
    padrao !== null && i <= padrao
      ? ['', 'Dentro do prazo padrão']
      : maximo !== null && i > maximo
        ? ['risco', 'Depois do prazo máximo']
        : padrao !== null
          ? ['atencao', maximo !== null ? 'Depois do padrão, dentro do máximo' : 'Depois do prazo padrão']
          : null;
  const alvo = faltam
    ? [
        ['padrão', padrao],
        ['máximo', maximo],
      ].find(([, p]) => p !== null && p > base && i > p)
    : null;
  return {
    semestre: rotulo(i),
    extenso: `${(i % 2) + 1}º semestre de ${Math.floor(i / 2)}`,
    inicio: rotulo(Math.min(ini, indice(e.curriculo.ingresso) ?? ini)),
    restantes: i - base,
    ritmo,
    fechados: porSemestre.length,
    materias: matPorSemestre.reduce((a, q) => a + q, 0) / matPorSemestre.length,
    melhorMaterias: matPorSemestre[porSemestre.indexOf(melhor)],
    melhor,
    cedo: rotulo(quando(melhor)),
    faltam,
    cursando: soma(cursando),
    selo,
    alvo: alvo && {
      nome: alvo[0],
      semestre: rotulo(alvo[1]),
      horas: Math.ceil(faltam / (alvo[1] - base)),
      materias: restam.length / (alvo[1] - base),
    },
  };
}
