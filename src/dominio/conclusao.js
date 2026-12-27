// Quando o curso está concluído. Olha horas e obrigatórias: 100% das horas com uma obrigatória faltando ainda não é o fim.
import { ativas, progresso } from './cr.js';

const FEITA = ['aprovada', 'dispensada', 'cumprida', 'incorporada'];
/* Obrigatórias do histórico que ainda não foram feitas. ENADE e outros registros de 0 h não contam. */
export function obrigatoriasQueFaltam(e) {
  const feitas = new Set(
    ativas(e)
      .filter(c => FEITA.includes(c.situacao))
      .map(c => c.codigo),
  );
  for (const q of e.curriculo.equivalencias ?? []) if (feitas.has(q.por)) feitas.add(q.cumpriu);
  return e.curriculo.pendentes.filter(p => p.ch > 0 && !feitas.has(p.codigo));
}
/* Resumo da conclusão, ou null se ainda falta algo. */
export function conclusao(e) {
  const p = progresso(e),
    pendente = e.curriculo.pendente?.total ?? null;
  if (p.fracao !== 1 || obrigatoriasQueFaltam(e).length) return null;
  if (pendente !== null && pendente - p.extra > 0) return null; // o SIGAA ainda aponta horas de algum tipo
  const feitas = ativas(e).filter(c => FEITA.includes(c.situacao)),
    semestres = [...new Set(feitas.map(c => c.semestre))].sort();
  return { horas: p.horas, semestre: semestres.at(-1) ?? null, semestres: semestres.length, aprovadas: feitas.length };
}
