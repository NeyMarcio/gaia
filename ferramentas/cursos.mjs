// Lê a pasta cursos/, confere cada arquivo e gera src/conteudo/cursos.gerado.js. Roda sozinho antes dos testes e do build.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const RAIZ = fileURLToPath(new URL('..', import.meta.url));
const texto = (v, max) => typeof v === 'string' && v.trim() === v && v.length > 1 && v.length <= max;
export function conferir(arquivo, d) {
  const e = [],
    obj = v => v && typeof v === 'object' && !Array.isArray(v);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*\.json$/.test(arquivo))
    e.push('o nome do arquivo deve ter só letras minúsculas sem acento, números e hífen');
  if (arquivo === 'minhas.json') e.push('o nome "minhas" é reservado');
  if (!obj(d)) return [...e, 'o conteúdo deve começar com { e terminar com }'];
  for (const k of Object.keys(d))
    if (!['curso', 'nomesNoHistorico', 'areas', 'disciplinas'].includes(k)) e.push(`o campo "${k}" não existe`);
  if (!texto(d.curso, 60)) e.push('falta "curso", com o nome do curso');
  if (
    !Array.isArray(d.nomesNoHistorico) ||
    !d.nomesNoHistorico.every(n => texto(n, 80)) ||
    (!d.nomesNoHistorico.length && arquivo !== 'geral.json')
  )
    e.push('"nomesNoHistorico" deve ser uma lista com o nome do curso como aparece no histórico');
  if (!obj(d.areas) || !Object.keys(d.areas).length) return [...e, 'falta "areas", com pelo menos uma área'];
  for (const [a, termos] of Object.entries(d.areas)) {
    if (!texto(a, 30)) e.push(`a área "${a}" precisa ter de 2 a 30 letras`);
    if (a === 'Outras') e.push('"Outras" já existe; não precisa declarar');
    if (!Array.isArray(termos) || !termos.length || !termos.every(t => texto(t, 60)))
      e.push(`a área "${a}" precisa de uma lista de termos, cada um com 2 letras ou mais`);
  }
  if (d.disciplinas !== undefined) {
    if (!obj(d.disciplinas)) e.push('"disciplinas" deve ligar cada código a uma área');
    else
      for (const [c, a] of Object.entries(d.disciplinas)) {
        if (!/^[A-Z]{2,6}\d{2,5}$/.test(c)) e.push(`o código "${c}" deve ter letras maiúsculas e números, como ADM202`);
        if (!Object.hasOwn(d.areas, a)) e.push(`a disciplina ${c} aponta para a área "${a}", que não está em "areas"`);
      }
  }
  return e;
}
export function lerCursos(pasta = RAIZ + 'cursos') {
  const cursos = {},
    erros = [],
    nomes = new Map();
  for (const f of readdirSync(pasta)
    .filter(f => f.endsWith('.json'))
    .sort()) {
    let d;
    try {
      d = JSON.parse(readFileSync(`${pasta}/${f}`, 'utf8'));
    } catch (x) {
      erros.push(`cursos/${f}: não é um JSON válido. Confira vírgulas e aspas. (${x.message})`);
      continue;
    }
    const e = conferir(f, d);
    erros.push(...e.map(t => `cursos/${f}: ${t}.`));
    if (e.length) continue;
    for (const n of d.nomesNoHistorico) {
      const k = n.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
      if (nomes.has(k)) erros.push(`cursos/${f}: o curso "${n}" já está em cursos/${nomes.get(k)}.`);
      nomes.set(k, f);
    }
    cursos[f.slice(0, -5)] = d;
  }
  for (const f of ['administracao', 'geral'])
    if (!cursos[f] && !erros.length) erros.push(`cursos/${f}.json não foi encontrado.`);
  if (erros.length) throw new Error('\n' + erros.join('\n'));
  return cursos;
}
export function gerar() {
  const c = lerCursos();
  writeFileSync(
    RAIZ + 'src/conteudo/cursos.gerado.js',
    `// Gerado por ferramentas/cursos.mjs a partir da pasta cursos/. Não edite à mão.\nexport const CURSOS = ${JSON.stringify(c, null, 1)};\n`,
  );
  return c;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    console.log(
      'Cursos:',
      Object.values(gerar())
        .map(c => c.curso)
        .join('; '),
    );
  } catch (x) {
    console.error(x.message);
    process.exit(1);
  }
}
