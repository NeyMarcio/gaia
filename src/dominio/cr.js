// Cálculos puros: recebem o estado e devolvem números com a lista do que entrou e do que ficou de fora.
export const reprovou = s => s.startsWith('reprovada');
export const ativas = e => e.cursadas.filter(c => !c.arquivadoEm);
export const comparaSemestre = (a, b) => a.localeCompare(b);
const atipico = (e, s) => !!e.semestres.find(x => x.rotulo === s)?.atipico;

export function motivoFora(e, c, regras = e.regras) {
  if (c.nota === null) return 'sem nota';
  if (c.situacao !== 'aprovada' && !reprovou(c.situacao)) return 'situação não conta';
  if (reprovou(c.situacao)) {
    if (regras.ignorarReprovacaoAtipica && atipico(e, c.semestre)) return 'reprovação em semestre atípico';
    if (regras.ignorarReprovacaoFalta && c.situacao !== 'reprovada') return 'reprovação por falta';
  }
  return null;
}
export function calcularCR(e, { filtro = () => true, regras = e.regras } = {}) {
  let pontos = 0, horas = 0; const entram = [], fora = [];
  for (const c of ativas(e).filter(filtro)) {
    const m = motivoFora(e, c, regras);
    if (m) { if (c.nota !== null) fora.push({ cursada: c, motivo: m }); continue; }
    pontos += Math.round(c.nota * 10) * c.ch; horas += c.ch; entram.push(c);
  }
  return { valor: horas ? pontos / horas / 10 : null, horas, entram, fora };
}
export const mesmoCR = (a, b) => a !== null && b !== null && Math.abs(a - b) < 0.0001;
export const semestresCom = e => [...new Set(ativas(e).map(c => c.semestre))].sort(comparaSemestre);
export function evolucao(e) {
  return semestresCom(e).map(s => ({ semestre: s, parcial: ativas(e).some(c => c.semestre === s && c.situacao === 'em_andamento'), media: calcularCR(e, { filtro: c => c.semestre === s }).valor, acumulado: calcularCR(e, { filtro: c => c.semestre <= s }).valor })).filter(x => x.media !== null);
}
export function crRecente(e, n = 2) {
  const s = evolucao(e).filter(x => !x.parcial).slice(-n).map(x => x.semestre);
  return { semestres: s, ...calcularCR(e, { filtro: c => s.includes(c.semestre) }) };
}
// O SIGAA integraliza equivalências com regras próprias; por isso o número oficial tem prioridade sobre a soma simples.
export function progresso(e) {
  const feitas = ativas(e).filter(c => ['aprovada', 'dispensada', 'cumprida', 'incorporada'].includes(c.situacao)), of = e.curriculo;
  const base = of.integralizado?.total ?? null, extra = base === null ? 0 : feitas.filter(c => !c.noHistorico).reduce((a, c) => a + c.ch, 0);
  const horas = base === null ? feitas.reduce((a, c) => a + c.ch, 0) : base + extra, exigido = of.exigido?.total ?? null;
  return { horas, exigido, extra, oficial: base !== null, fracao: exigido ? Math.min(1, horas / exigido) : null };
}
export const reprovacoes = e => ativas(e).filter(c => reprovou(c.situacao));
