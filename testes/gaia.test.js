import test from 'node:test'; import assert from 'node:assert/strict'; import { IDBFactory } from 'fake-indexeddb';
import { linhas } from './amostra.js'; import { lerHistorico, titulo } from '../src/dados/leitor-historico.js'; import * as C from '../src/dados/comandos.js';
import { calcularCR, progresso, crRecente, evolucao, professores, agrupar, porCarga, semTitulo } from '../src/dominio/cr.js'; import { estadoVazio, validar, VERSAO } from '../src/dados/esquema.js';
import { areaSugerida, areaDe, AREAS, areasDe, conjuntoDe, conjuntoDoCurso, areaAutomatica, CONJUNTOS } from '../src/conteudo/areas-tema.js'; import { destaques } from '../src/dominio/destaques.js';
import { conferir, lerCursos } from '../cursos.mjs';
import { inteirosQueSomam100 } from '../src/interface/areas.js';
import { preverFormatura } from '../src/dominio/formatura.js';
import { projetar, estimar, semelhanca, mediaNecessaria, paraCima, testarNoPassado, baseDeNotas } from '../src/dominio/projecao.js';
import { migrar } from '../src/dados/migracoes.js'; import { criarBackup, lerBackup, comparar } from '../src/dados/backup.js'; import { abrir, Conflito } from '../src/dados/armazenamento.js';
const cheio = () => C.importar(estadoVazio(), lerHistorico(linhas)), nova = (x = {}) => ({ semestre: '2029.2', codigo: 'TST100', nome: 'Teste', ch: 60, nota: null, situacao: 'em_andamento', natureza: 'OB', professor: '', ...x });

test('leitor: disciplinas, nomes quebrados, professores e quebra de página', () => {
  const h = lerHistorico(linhas); assert.equal(h.cursadas.length, 7); assert.deepEqual(h.naoLidas, []);
  assert.deepEqual(h.cursadas[1], { semestre: '2028.1', codigo: 'TSTB02', nome: 'Um Nome Bem Comprido Que Ocupa Duas Linhas', ch: 60, nota: 4, situacao: 'reprovada', natureza: 'OB', professor: 'Fulano da Silva' });
  assert.equal(h.cursadas[2].professor, 'Fulano da Silva, Beltrana de Souza'); assert.equal(h.cursadas[3].nome, 'Estatistica I A'); assert.equal(h.cursadas[3].natureza, null); assert.equal(h.cursadas[4].nota, null);
});
test('leitor: totais, pendentes, índices e semestre atípico', () => {
  const h = lerHistorico(linhas); assert.deepEqual(h.atipicos, ['2028.2']); assert.equal(h.curriculo.exigido.total, 500); assert.equal(h.curriculo.prazoMaximo, '2033.2');
  assert.deepEqual(h.curriculo.pendentes.map(p => [p.codigo, p.ch, p.matriculado]), [['TST003', 60, false], ['TST007', 100, true]]); assert.equal(h.indices.cr, 6.75); assert.equal(h.indices.emitidoEm, '2030-01-10T09:05'); assert.deepEqual(h.curriculo.equivalencias, [{ cumpriu: 'TST010', por: 'TST001' }]);
});
test('leitor: não guarda dados pessoais', () => { const s = JSON.stringify(cheio()); assert.ok(!/ESTUDANTE|000\.000/i.test(s)); });
test('leitor: recusa outro documento e denuncia linha estranha', () => {
  assert.throws(() => lerHistorico(['Nota fiscal']), /só reconhece/); const l = [...linhas]; l.splice(l.indexOf('SEMINÁRIO'), 0, '2029.1 LINHA QUEBRADA'); assert.equal(lerHistorico(l).naoLidas.length, 1);
});
test('títulos em português', () => { assert.equal(titulo('SEMINÁRIOS DE PRÁTICAS DE GESTÃO II'), 'Seminários de Práticas de Gestão II'); assert.equal(titulo('MATEMATICA I'), 'Matematica I'); });
test('CR: pesos, reprovação refeita, semestre atípico e regra de falta', () => {
  const e = cheio(); assert.equal(calcularCR(e).valor, 7); assert.equal(calcularCR(e).fora[0].motivo, 'reprovação em semestre atípico');
  assert.equal(+calcularCR(e, { regras: {} }).valor.toFixed(4), 5.8333); assert.equal(calcularCR(estadoVazio()).valor, null);
  const f = C.salvarCursada(e, nova({ situacao: 'reprovada_falta', nota: 0 })); assert.ok(calcularCR(f).valor < 7); assert.equal(calcularCR(f, { regras: { ignorarReprovacaoAtipica: true, ignorarReprovacaoFalta: true } }).valor, 7);
});
test('CR recente, evolução e progresso', () => {
  const e = cheio(); assert.deepEqual(crRecente(e).semestres, ['2028.1', '2028.2']); assert.equal(evolucao(e).at(-1).parcial, true); assert.equal(evolucao(e).at(-1).acumulado, 7); assert.equal(progresso(e).fracao, .48);
  const f = C.salvarCursada(e, nova({ situacao: 'aprovada', nota: 9 })); assert.equal(progresso(f).horas, 300); assert.equal(progresso(f).extra, 60);
});
test('professores: conta vezes, junta títulos e acentos, separa coautores e usa a regra do CR', () => {
  const e = C.salvarCursada(cheio(), nova({ professor: 'Prof. Dr. FULANO da Silvá', situacao: 'aprovada', nota: 10 })), l = professores(e), p = l.find(x => x.nome === 'Fulano da Silva');
  assert.equal(p.vezes, 3); assert.equal(+p.media.toFixed(2), 7); assert.equal(+professores(e, true).find(x => x.nome === 'Fulano da Silva').media.toFixed(2), 8.5);
  assert.equal(l.find(x => x.nome === 'Beltrana de Souza').vezes, 1); assert.equal(l.find(x => x.nome === 'Sicrano').vezes, 4); assert.equal(l[0].nome, 'Sicrano'); assert.equal(semTitulo('MSc. Ana Drabkin'), 'Ana Drabkin');
});
test('áreas: dedução pelo nome, inclusive casos parecidos', () => {
  const t = { 'Matematica Financeira': 'Finanças e contabilidade', 'Matemática I': 'Métodos quantitativos', 'Legislação Tributária': 'Direito', 'Instituição de Direito Público e Privado': 'Direito', 'ORCAMENTO E FINANCAS PUBLICAS': 'Setor público', 'Administração Mercadológica I': 'Marketing', 'Gestão de Pessoas II': 'Gestão de pessoas', 'Estratégia Econômica das Empresas': 'Estratégia e negócios', 'Introdução à Economia I': 'Economia', 'Métodos Qualitativos Aplicados à Gestão': 'Pesquisa e prática', 'Métodos Quantitativos Aplicados': 'Métodos quantitativos', 'Estudos Antropológicos das Organizações': 'Organizações', 'Ética Geral e Profissional': 'Humanidades', 'Sistemas de Inform Gerenciais': 'Tecnologia', 'Tópicos': 'Outras' };
  for (const [n, a] of Object.entries(t)) assert.equal(areaSugerida(n), a, n); for (const a of Object.values(t)) assert.ok(AREAS.includes(a));
});
test('áreas: sua escolha vale para todas as tentativas e pode voltar ao automático', () => {
  const e = C.definirArea(cheio(), 'TSTB02', 'Marketing'), m = agrupar(e, c => areaDe(e, c)).find(x => x.nome === 'Marketing'); assert.equal(m.notas, 2); assert.equal(m.media, 5.5); assert.deepEqual(validar(e), []);
  assert.deepEqual(C.definirArea(e, 'TSTB02', '').areas, {}); assert.equal(C.definirArea(e, 'TSTB02', 'Marketing'), e); assert.ok(validar({ ...e, areas: { X: 'x'.repeat(31) } }).length);
});
test('carga horária: agrupa e ordena pelas horas', () => { assert.deepEqual(porCarga(cheio()).map(x => [x.nome, x.notas, +x.media.toFixed(2)]), [[60, 3, 6.33], [120, 1, 8]]); });
test('destaques: só compara grupos com três notas e mostra a base', () => {
  assert.deepEqual(destaques(estadoVazio(), () => 'x'), []); let e = estadoVazio(); const add = (i, ch, nota, professor = '') => { e = C.salvarCursada(e, nova({ codigo: 'TST2' + String(i).padStart(2, '0'), ch, nota, situacao: 'aprovada', professor, semestre: i < 4 ? '2028.1' : '2028.2' })); };
  add(1, 30, 9, 'Ana'); add(2, 30, 9, 'Ana'); assert.ok(!destaques(e, c => String(c.ch)).some(d => d.id === 'carga')); add(3, 30, 9); add(4, 60, 6); add(5, 60, 6); add(6, 60, 6);
  const l = destaques(e, c => c.ch === 30 ? 'A' : 'B'), por = id => l.find(d => d.id === id); assert.match(por('carga').texto, /30 h/); assert.match(por('area').texto, /A/); assert.match(por('atencao').texto, /B/); assert.match(por('professor').texto, /Ana/); assert.ok(l.every(d => d.base));
});
test('backup da versão anterior é convertido', () => {
  const { areas, simulacao, areasProprias, conjunto, ...v1 } = { ...cheio(), versao: 1 }; const r = lerBackup(criarBackup(v1, 'x')).dados; assert.equal(r.versao, VERSAO); assert.deepEqual(r.areas, {}); assert.deepEqual(r.simulacao, { notas: {}, meta: null }); assert.equal(r.cursadas.length, 7);
});
test('importar duas vezes não duplica e respeita sua edição', () => {
  const h = lerHistorico(linhas), e = cheio(), p = C.planejarImportacao(e, h); assert.equal(p.novas.length, 0); assert.equal(p.iguais.length, 7);
  const a = e.cursadas[0], f = C.salvarCursada(e, { ...a, nota: 9 }, a.id), q = C.planejarImportacao(f, h); assert.deepEqual(q.mudam.map(m => m.campos), [['nota']]);
  assert.equal(C.importar(f, h, [a.id]).cursadas[0].nota, 9); assert.equal(C.importar(f, h).cursadas[0].nota, 8); assert.equal(q.conferencia[1].ok, false); assert.equal(q.conferencia[2].ok, true);
});
test('manual: valida, impede duplicata, arquiva e recupera; o estado original não muda', () => {
  const e = estadoVazio(); assert.throws(() => C.salvarCursada(e, nova({ nota: 11, semestre: '26.2' })), x => !!x.erros.nota && !!x.erros.semestre);
  const f = C.salvarCursada(e, nova()); assert.equal(e.cursadas.length, 0); assert.throws(() => C.salvarCursada(f, nova()), /já está/);
  const g = C.arquivar(f, f.cursadas[0].id); assert.ok(g.cursadas[0].arquivadoEm); assert.equal(C.arquivar(g, f.cursadas[0].id, true).cursadas[0].arquivadoEm, null); assert.equal(g.alteracoes[0].acao, 'Arquivou');
});
test('backup: ida e volta idêntica, corrompido e versão futura', () => {
  const e = cheio(), b = criarBackup(e, '2030-01-01'); assert.deepEqual(lerBackup(b).dados, e); assert.deepEqual(validar(e), []);
  assert.throws(() => lerBackup(b.replace('"nota": 8', '"nota": 9')), /corrompido/); assert.throws(() => lerBackup('{'), /legível/); assert.throws(() => lerBackup('{}'), /não é um backup/);
  assert.throws(() => lerBackup(criarBackup({ ...e, versao: VERSAO + 1 }, 'x')), /mais nova/); assert.equal(comparar(estadoVazio(), e).acrescenta.length, 7);
});
test('migração: aplica os passos em ordem sem alterar a origem', () => {
  const o = { versao: 1, a: 1 }, r = migrar(o, { 1: x => ({ ...x, a: x.a + 1 }), 2: x => ({ ...x, a: x.a * 10 }) }, 3); assert.deepEqual(r, { versao: 3, a: 20 }); assert.equal(o.a, 1); assert.throws(() => migrar({ versao: 1 }, {}, 2), /converter/);
});
test('armazenamento: grava, recarrega e recusa outra aba desatualizada', async () => {
  const idb = new IDBFactory(), a = await abrir({ idb }), b = await abrir({ idb }), e = await a.salvar(await a.carregar()); assert.equal(e.rev, 1);
  const velho = { ...e, rev: 0 }; await assert.rejects(b.salvar(velho), Conflito); assert.equal((await b.carregar()).rev, 1);
});
test('armazenamento: dado inválido ou falha no meio não estraga o que estava salvo', async () => {
  const idb = new IDBFactory(), a = await abrir({ idb }), e = await a.salvar(cheio()); await assert.rejects(a.salvar({ ...e, cursadas: [{}] }));
  await assert.rejects(a.salvar({ ...e, tema: 'escuro' }, { motivo: Symbol('x') })); const r = await a.carregar(); assert.equal(r.rev, 1); assert.equal(r.tema, 'sistema'); assert.equal(r.cursadas.length, 7);
});
test('armazenamento: guarda cópia antes de substituir e limita as diárias', async () => {
  const a = await abrir({ idb: new IDBFactory(), dias: 3 }); let e = await a.salvar(cheio(), { quando: '2030-01-01T10:00' }); for (let d = 2; d < 7; d++) e = await a.salvar(e, { quando: `2030-01-0${d}T10:00` });
  await a.salvar(C.apagarTudo(e), { motivo: 'Antes de apagar', quando: '2030-01-07T10:00' }); const c = await a.copias(); assert.equal(c.filter(x => x.tipo === 'diaria').length, 3); assert.equal(c.find(x => x.tipo === 'seguranca').estado.cursadas.length, 7);
});
const pj = e => projetar(e, c => areaDe(e, c));
test('projeção: o que falta não repete em andamento, ignora registros sem nota e divide optativas', () => {
  const p = pj(cheio()); assert.deepEqual(p.itens.map(i => [i.chave, i.ch, i.tipo]), [['TSTC0004', 60, 'andamento'], ['TST003', 60, 'obrigatoria'], ['TST007', 100, 'obrigatoria']]);
  assert.equal(p.horas, 220); assert.ok(p.baixo < p.estimado && p.estimado < p.alto); assert.equal(pj(estadoVazio()), null);
});
test('projeção: simular muda só a simulação e o CR final confere na mão', () => {
  const e = cheio(); let s = e; for (const k of ['TSTC0004', 'TST003', 'TST007']) s = C.simular(s, k, 10); const p = pj(s);
  assert.equal(+p.simulado.toFixed(4), +((7 * 300 + 10 * 220) / 520).toFixed(4)); assert.equal(+p.semestre.toFixed(4), 7.5); assert.equal(p.simulado, p.maximo); assert.equal(calcularCR(s).valor, 7); assert.equal(p.estimado, pj(e).estimado); assert.deepEqual(validar(s), []);
  assert.throws(() => C.simular(e, 'TST003', 11), /0 a 10/); assert.throws(() => C.simular(e, 'TST003', NaN)); assert.equal(pj(C.limparSimulacao(s)).temSimulacao, false);
});
test('meta: média necessária leva exatamente à meta e arredonda para cima', () => {
  const p = pj(cheio()), n = mediaNecessaria(p, 7.5); assert.equal(+((7 * 300 + n * 220) / 520).toFixed(6), 7.5); assert.equal(paraCima(7.31), 7.4); assert.equal(paraCima(7.3), 7.3); assert.ok(mediaNecessaria(p, 9) > 10);
});
test('estimativa: usa as pistas, reconhece nomes parecidos e o teste no passado não olha o futuro', () => {
  assert.equal(semelhanca('Administração da Produção II', 'Administração da Produção I'), 1); assert.equal(semelhanca('Gestão de Pessoas', 'Gestão de Custos'), 0);
  const b = [9, 9, 9, 5, 5, 5].map((nota, i) => ({ id: i, codigo: 'X' + i, nome: i < 3 ? 'Marketing' : 'Estatística', ch: 60, nota, semestre: '2028.' + (i % 2 + 1), area: i < 3 ? 'M' : 'Q' }));
  const m = estimar({ nome: 'Marketing II', ch: 60, area: 'M' }, b), q = estimar({ nome: 'Estatística II', ch: 60, area: 'Q' }, b); assert.ok(m.nota > 7.5 && q.nota < 6.5); assert.ok(Math.abs(m.pistas.reduce((a, p) => a + p.peso, 0) - 1) < 1e-9);
  const l = [...Array(6)].map((_, i) => ({ id: i, codigo: 'Y' + i, nome: 'A' + i, ch: 60, nota: 7, semestre: '2028.1', area: 'M' })); const t1 = testarNoPassado([...l, { ...l[0], semestre: '2028.2', nota: 3 }]), t2 = testarNoPassado([...l, { ...l[0], semestre: '2028.2', nota: 3 }, { ...l[0], semestre: '2029.1', nota: 0 }]); assert.equal(t1.erros[0].prev, t2.erros[0].prev); assert.equal(t1.erro, 4);
});
test('pesos mostrados somam 100%', () => { assert.deepEqual(inteirosQueSomam100([.417, .317, .158, .108]).reduce((a, x) => a + x, 0), 100); assert.deepEqual(inteirosQueSomam100([1]), [100]); assert.deepEqual(inteirosQueSomam100([.5, .5]), [50, 50]); });
test('cores para daltonismo: dados da versão 3 migram desligados e valor estranho é recusado', () => {
  const { daltonismo, ...v3 } = { ...cheio(), versao: 3 }; const r = migrar(v3); assert.equal(r.daltonismo, false); assert.equal(r.versao, VERSAO); assert.deepEqual(validar(r), []);
  assert.ok(validar({ ...r, daltonismo: 'sim' }).length); assert.equal(C.apagarTudo({ ...r, daltonismo: true }).daltonismo, true);
});
test('formatura: semestre pelo ritmo, sem contar o que está em andamento como faltante', () => {
  const f = preverFormatura(cheio()); assert.match(f.semestre, /^20\d\d\.[12]$/); assert.equal(f.faltam, 160); assert.equal(f.cursando, 60); assert.ok(f.ritmo > 0 && f.melhor >= f.ritmo); assert.equal(preverFormatura(estadoVazio()), null);
});
test('leitor: registro não reconhecido é avisado e não suja a disciplina seguinte; outra instituição é recusada com orientação', () => {
  const r = lerHistorico(linhas.map(l => l.replace('60 8.0 APR', '60 SS APR'))); assert.equal(r.naoLidas.length, 1); assert.match(r.naoLidas[0], /MATEMATICA I/); assert.equal(r.cursadas[0].nome, 'Um Nome Bem Comprido Que Ocupa Duas Linhas');
  assert.throws(() => lerHistorico(linhas.map(l => l.replaceAll('UFBA', 'UFXX'))), /só reconhece .* UFBA/);
});
test('áreas por curso: o histórico escolhe o conjunto, sua escolha vence e dados antigos seguem em Administração', () => {
  assert.equal(conjuntoDe(estadoVazio()), 'administracao'); const h = curso => lerHistorico([linhas[0], linhas[1], 'Curso: ' + curso + ' - SALVADOR - BACHARELADO', ...linhas.slice(2)]);
  assert.equal(h('ADMINISTRAÇÃO/EADM').curriculo.curso, 'Administração'); let e = C.importar(estadoVazio(), h('MEDICINA/FMB')); assert.equal(e.curriculo.curso, 'Medicina'); assert.equal(conjuntoDe(e), 'geral'); assert.equal(areaDe(e, { codigo: 'X', nome: 'Fisiologia I' }), 'Saúde'); assert.deepEqual(validar(e), []);
  e = C.definirConjunto(e, 'minhas'); assert.deepEqual(areasDe(e), ['Outras']); assert.throws(() => C.definirConjunto(e, 'xis'));
  const { areasProprias, conjunto, ...v4 } = { ...cheio(), versao: 4 }; assert.deepEqual(validar(migrar(v4)), []); assert.equal(conjuntoDe(migrar(v4)), 'administracao');
});
test('áreas próprias: criar, renomear, excluir e nome repetido', () => {
  let e = C.criarArea(cheio(), '  Clínica  '); assert.ok(areasDe(e).includes('Clínica')); assert.throws(() => C.criarArea(e, 'clinica'), /já existe/); assert.throws(() => C.criarArea(e, 'Marketing'), /já existe/); assert.throws(() => C.criarArea(e, ' '), /2 a 30/);
  e = C.definirArea(e, 'TSTB02', 'Clínica'); e = C.renomearArea(e, 'Clínica', 'clínica médica'); assert.equal(e.areas.TSTB02, 'clínica médica'); assert.equal(C.renomearArea(e, 'clínica médica', 'Clínica Médica').areas.TSTB02, 'Clínica Médica'); assert.deepEqual(validar(e), []);
  e = C.excluirArea(e, 'clínica médica'); assert.equal(e.areas.TSTB02, undefined); assert.ok(!areasDe(e).includes('clínica médica'));
});
test('áreas: a correção acompanha disciplinas de nome parecido, sem passar por cima de outra escolha', () => {
  let e = C.definirConjunto(cheio(), 'geral'); e.curriculo.pendentes = [['MED1', 'Anatomia Humana I'], ['MED2', 'Anatomia Humana II'], ['MED3', 'Fisiologia'], ['MED4', 'Anatomia Humana III']].map(([codigo, nome]) => ({ codigo: codigo + '1', nome, ch: 60 })); e = C.criarArea(e, 'Morfologia'); e = C.definirArea(e, 'MED41', 'Biologia'); e = C.definirArea(e, 'MED11', 'Morfologia');
  assert.equal(areaDe(e, { codigo: 'MED31', nome: 'Fisiologia' }), 'Saúde'); assert.equal(areaDe(e, { codigo: 'MED41', nome: 'Anatomia Humana III' }), 'Biologia'); const a = areaAutomatica(e, { codigo: 'MED21', nome: 'Anatomia Humana II' }); assert.ok(a.modelo);
});
test('cursos: os arquivos da pasta são válidos e viram conjuntos, com o geral depois dos cursos', () => {
  const c = lerCursos(); assert.ok(c.administracao && c.geral); assert.deepEqual(Object.keys(CONJUNTOS).slice(-2), ['geral', 'minhas']); assert.equal(Object.keys(CONJUNTOS).length, Object.keys(c).length + 1);
  assert.equal(conjuntoDoCurso('Administração'), 'administracao'); assert.equal(conjuntoDoCurso('Curso Que Não Existe'), null);
  assert.equal(areaSugerida('Estética', 'geral'), 'Artes e comunicação'); assert.equal(areaSugerida('Ética Médica', 'geral'), 'Saúde');
});
test('cursos: arquivo com erro recebe explicação', () => {
  const ok = { curso: 'Direito', nomesNoHistorico: ['Direito'], areas: { Penal: ['direito penal'] }, disciplinas: { DIRA01: 'Penal' } }; assert.deepEqual(conferir('direito.json', ok), []);
  const tem = (f, d, r) => assert.match(conferir(f, d).join(' '), r); tem('Direito Penal.json', ok, /nome do arquivo/); tem('minhas.json', ok, /reservado/); tem('d1.json', { ...ok, areas: {} }, /pelo menos uma área/); tem('d1.json', { ...ok, areas: { Penal: 'direito' } }, /lista de termos/); tem('d1.json', { ...ok, disciplinas: { DIRA01: 'Cível' } }, /não está em "areas"/); tem('d1.json', { ...ok, notas: [] }, /não existe/); tem('d1.json', { ...ok, nomesNoHistorico: [] }, /nomesNoHistorico/); tem('d1.json', [], /começar com/);
});
test('cursos: backup de uma cópia com outro curso continua abrindo', () => { const e = { ...cheio(), conjunto: 'curso-de-outra-copia' }; assert.deepEqual(validar(e), []); assert.equal(conjuntoDe(e), 'administracao'); assert.ok(validar({ ...e, conjunto: '<b>' }).length); });
