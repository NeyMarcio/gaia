// Frases sobre o seu desempenho. Cada uma diz em que dados se baseia e só compara grupos com notas suficientes.
import { agrupar, porCarga, professores, evolucao, calcularCR, ativas, reprovou } from './cr.js';
const MIN = 3,
  DIF = 0.5;
const n = v => v.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
  notas = q => `${q} ${q === 1 ? 'nota' : 'notas'}`;
export function destaques(e, areaDe) {
  const r = [],
    add = (id, tom, titulo, texto, base) => r.push({ id, tom, titulo, texto, base });
  const ar = agrupar(e, areaDe, true).filter(a => a.notas >= MIN);
  if (ar.length > 1) {
    const m = ar[0],
      p = ar.at(-1);
    if (m.media - p.media >= DIF) {
      add(
        'area',
        '',
        'Onde você se destaca',
        `${m.nome} é sua melhor área, com média ${n(m.media)}.`,
        `Base: ${notas(m.notas)} de aprovação. Só comparo áreas com três ou mais.`,
      );
      add(
        'atencao',
        'atencao',
        'Onde vale mais atenção',
        `${p.nome} é a área com a menor média: ${n(p.media)}.`,
        `Base: ${notas(p.notas)} de aprovação. Uma reprovação por falta, por exemplo, não entra aqui.`,
      );
    }
  }
  const ch = porCarga(e)
    .filter(c => c.notas >= MIN)
    .sort((a, b) => b.media - a.media);
  if (ch.length > 1 && ch[0].media - ch.at(-1).media >= DIF) {
    const a = ch[0],
      b = ch.at(-1);
    add(
      'carga',
      '',
      'Tamanho da disciplina',
      `Você vai melhor nas de ${a.nome} h, com média ${n(a.media)}. Nas de ${b.nome} h, a média é ${n(b.media)}.`,
      `Base: ${notas(a.notas)} de ${a.nome} h e ${notas(b.notas)} de ${b.nome} h, com as regras do CR. Pode ser o tipo de matéria, e não o tamanho.`,
    );
  }
  const ev = evolucao(e)
    .filter(x => !x.parcial)
    .map(x => x.semestre);
  if (ev.length >= 4) {
    const rec = ev.slice(-2),
      a = calcularCR(e, { filtro: c => rec.includes(c.semestre) }),
      b = calcularCR(e, { filtro: c => ev.includes(c.semestre) && !rec.includes(c.semestre) }),
      d = a.valor - b.valor;
    if (a.entram.length >= MIN && b.entram.length >= MIN && Math.abs(d) >= DIF)
      add(
        'tendencia',
        d > 0 ? '' : 'atencao',
        'Momento atual',
        `Sua média ${d > 0 ? 'subiu' : 'caiu'}: ${n(a.valor)} nos dois últimos semestres fechados, contra ${n(b.valor)} nos anteriores.`,
        `Base: ${notas(a.entram.length)} em ${rec.join(' e ')}, ${notas(b.entram.length)} antes.`,
      );
  }
  const pr = professores(e)
      .filter(p => p.notas >= 2)
      .sort((a, b) => b.media - a.media)[0],
    geral = calcularCR(e).valor;
  if (pr && pr.media - geral >= DIF)
    add(
      'professor',
      '',
      'Professor com quem você rende',
      `Com ${pr.nome}, sua média é ${n(pr.media)}.`,
      `Base: ${notas(pr.notas)}. Só entram professores que você repetiu.`,
    );
  const porCod = new Map();
  for (const c of ativas(e)) porCod.set(c.codigo, [...(porCod.get(c.codigo) ?? []), c]);
  const volta = [...porCod.values()]
    .map(l => {
      const o = [...l].sort((a, b) => a.semestre.localeCompare(b.semestre)),
        f = o.find(c => reprovou(c.situacao) && c.nota !== null),
        ap = o.at(-1);
      return f && ap.situacao === 'aprovada' && ap.nota !== null ? { nome: ap.nome, de: f.nota, para: ap.nota } : null;
    })
    .filter(Boolean)
    .sort((a, b) => b.para - b.de - (a.para - a.de));
  if (volta.length)
    add(
      'recuperacao',
      '',
      'Recuperação',
      volta.length === 1
        ? `Você refez ${volta[0].nome} e foi de ${n(volta[0].de)} para ${n(volta[0].para)}.`
        : `Você foi aprovado em ${volta.length} disciplinas que tinha reprovado. A maior virada foi em ${volta[0].nome}: de ${n(volta[0].de)} para ${n(volta[0].para)}.`,
      'Base: disciplinas com reprovação e aprovação posterior.',
    );
  return r;
}
