// Transforma as linhas de texto do histórico do SIGAA/UFBA em dados. Não lê nome, CPF, RG, matrícula nem nascimento.
import { SIGLAS } from '../conteudo/regras-ufba.js';
const COD = '[A-Z]{2,6}\\d{2,5}';
const REGISTRO = new RegExp(
  `^(20\\d\\d\\.\\d)\\s+(.*?)\\s*(?:\\b(OB|OP|EB|EP|LV|EC)\\s+)?(${COD})\\s+(\\d{1,4})\\s+(\\d{1,2}[.,]\\d|--)\\s+(${Object.keys(
    SIGLAS,
  )
    .sort((a, b) => b.length - a.length)
    .join('|')})$`,
);
const MIUDAS = new Set([
  'de',
  'da',
  'do',
  'das',
  'dos',
  'e',
  'à',
  'às',
  'ao',
  'aos',
  'a',
  'o',
  'para',
  'em',
  'na',
  'no',
]);
export function titulo(s) {
  return s
    .trim()
    .split(/\s+/)
    .map((p, i) => {
      if ((/^[IVX]+$/.test(p) && p.length > 1) || (p === 'I' && i)) return p;
      const m = p.toLocaleLowerCase('pt-BR');
      if (i && MIUDAS.has(m)) return i && p === 'A' && i === s.trim().split(/\s+/).length - 1 ? 'A' : m;
      return /^(Dra?|MSc)\.$/.test(p)
        ? p
        : m.replace(/(^|[-'(])(\p{L})/gu, (_, a, b) => a + b.toLocaleUpperCase('pt-BR'));
    })
    .join(' ');
}
const CABECALHO =
  /^(UFBA - |Rua Augusto|Documento Oficial|Histórico Escolar|Nome:|Para verificar|Página \d|verificação:|Componentes Curriculares Curs|Semestre Componente|Matrícula:)/;
const n = v => +v.replace(',', '.');
export function lerHistorico(linhas) {
  const t = linhas.join('\n');
  if (!/Hist[óo]rico Escolar/i.test(t) || !/UFBA/.test(t))
    throw new Error(
      'Por enquanto a leitura automática só reconhece o histórico escolar emitido no SIGAA da UFBA. Para outra instituição, preencha as disciplinas à mão.',
    );
  const cursadas = [],
    naoLidas = [];
  let ini = linhas.findIndex(l => /^Componentes Curriculares Cursados/.test(l)),
    fim = linhas.findIndex((l, i) => i > ini && /^(Carga Horária e Créditos|Atividades Autônomas|Legenda)/.test(l));
  if (ini < 0) throw new Error('Não encontrei a lista de disciplinas neste PDF.');
  let nome = [],
    ultima = null,
    pulando = false; // pulando: linhas que pertencem a um registro não reconhecido
  for (const l of linhas.slice(ini + 1, fim < 0 ? undefined : fim)) {
    if (CABECALHO.test(l)) continue;
    const m = l.match(REGISTRO);
    if (m) {
      pulando = false;
      ultima = {
        semestre: m[1],
        codigo: m[4],
        nome: titulo([...nome, m[2]].filter(Boolean).join(' ')),
        ch: +m[5],
        nota: m[6] === '--' ? null : n(m[6]),
        situacao: SIGLAS[m[7]],
        natureza: m[3] ?? null,
        professor: '',
      };
      cursadas.push(ultima);
      nome = [];
      ultima.aberta = [];
      continue;
    }
    if (/^20\d\d\.\d\s/.test(l)) {
      naoLidas.push([...nome, l].join(' '));
      nome = [];
      ultima = null;
      pulando = true;
      continue;
    }
    if (pulando) {
      if (/\(\d+h\)$/.test(l)) pulando = false;
      continue;
    }
    if (ultima?.aberta) {
      ultima.aberta.push(l);
      if (/\(\d+h\)$/.test(l)) {
        ultima.professor = titulo(ultima.aberta.join(' ').replace(/\s*\(\d+h\)/g, ''));
        delete ultima.aberta;
      }
      continue;
    }
    nome.push(l);
  }
  for (const c of cursadas) {
    delete c.aberta;
    if (!c.nome) c.nome = c.codigo;
  }
  if (!cursadas.length) throw new Error('Reconheci o histórico, mas não consegui ler as disciplinas.');
  const horas = r => {
    const m = t.match(new RegExp(`^${r}((?:\\s+\\d+ h){4})$`, 'm'));
    if (!m) return null;
    const [obrigatorias, optativas, complementares, total] = m[1].match(/\d+/g).map(Number);
    return { obrigatorias, optativas, complementares, total };
  };
  const ip = t.indexOf('Obrigatórios Pendentes'),
    fp = t.slice(ip).search(/\n(Equivalências|Observações):/),
    bloco = ip < 0 ? '' : t.slice(ip, fp < 0 ? undefined : ip + fp);
  const pendentes = [...bloco.matchAll(new RegExp(`^(${COD}) (.+?)( Matriculado)? (\\d+) h$`, 'gm'))].map(m => ({
    codigo: m[1],
    nome: titulo(m[2]),
    ch: +m[4],
    matriculado: !!m[3],
  }));
  const d = t.match(/Emitido em: (\d\d)\/(\d\d)\/(\d{4}) às (\d\d:\d\d)/),
    g = r => t.match(r)?.[1] ?? null,
    cr = g(/\bCR:\s*(\d+[.,]\d+)/),
    iap = g(/\bIAP:\s*(\d+[.,]\d+)/),
    prazo = t.match(/Máximo\):\s*(20\d\d\.\d)\s*\/\s*(20\d\d\.\d)/);
  return {
    cursadas,
    naoLidas,
    atipicos: [...t.matchAll(/Semestre (20\d\d\.\d) definido como atípico/g)].map(m => m[1]),
    curriculo: {
      curso: (c => c && titulo(c).slice(0, 80))(g(/^Curso:[ \t]*(\p{L}[^\n/]*?)(?:\/| - |$)/mu)),
      nome: g(/Currículo:\s*(\S+ - 20\d\d\.\d)/),
      ingresso: g(/Ingresso:\s*(20\d\d\.\d)/),
      prazoPadrao: prazo?.[1] ?? null,
      prazoMaximo: prazo?.[2] ?? null,
      exigido: horas('Exigido'),
      integralizado: horas('Integralizado'),
      pendente: horas('Pendente'),
      pendentes,
      equivalencias: [...t.matchAll(new RegExp(`Cumpriu (${COD}) - .*? através de (${COD}) - `, 'g'))].map(m => ({
        cumpriu: m[1],
        por: m[2],
      })),
    },
    indices: { cr: cr && n(cr), iap: iap && n(iap), emitidoEm: d ? `${d[3]}-${d[2]}-${d[1]}T${d[4]}` : null },
  };
}
