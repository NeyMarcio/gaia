import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../../src/dados/comandos.js';
import { estadoVazio, validar } from '../../src/dados/esquema.js';
import { lerHistorico } from '../../src/dados/leitor-historico.js';
import { migrar } from '../../src/dados/migracoes.js';
import { AREAS, areaAutomatica, areaDe, areaSugerida, areasDe, conjuntoDe } from '../../src/dominio/areas.js';
import { agrupar } from '../../src/dominio/cr.js';
import { linhas } from '../amostra.js';
import { cheio } from '../apoio.js';

test('áreas: dedução pelo nome, inclusive casos parecidos', () => {
  const t = {
    'Matematica Financeira': 'Finanças e contabilidade',
    'Matemática I': 'Métodos quantitativos',
    'Legislação Tributária': 'Direito',
    'Instituição de Direito Público e Privado': 'Direito',
    'ORCAMENTO E FINANCAS PUBLICAS': 'Setor público',
    'Administração Mercadológica I': 'Marketing',
    'Gestão de Pessoas II': 'Gestão de pessoas',
    'Estratégia Econômica das Empresas': 'Estratégia e negócios',
    'Introdução à Economia I': 'Economia',
    'Métodos Qualitativos Aplicados à Gestão': 'Pesquisa e prática',
    'Métodos Quantitativos Aplicados': 'Métodos quantitativos',
    'Estudos Antropológicos das Organizações': 'Organizações',
    'Ética Geral e Profissional': 'Humanidades',
    'Sistemas de Inform Gerenciais': 'Tecnologia',
    Tópicos: 'Outras',
  };
  for (const [n, a] of Object.entries(t)) assert.equal(areaSugerida(n), a, n);
  for (const a of Object.values(t)) assert.ok(AREAS.includes(a));
});

test('áreas: sua escolha vale para todas as tentativas e pode voltar ao automático', () => {
  const e = C.definirArea(cheio(), 'TSTB02', 'Marketing'),
    m = agrupar(e, c => areaDe(e, c)).find(x => x.nome === 'Marketing');
  assert.equal(m.notas, 2);
  assert.equal(m.media, 5.5);
  assert.deepEqual(validar(e), []);
  assert.deepEqual(C.definirArea(e, 'TSTB02', '').areas, {});
  assert.equal(C.definirArea(e, 'TSTB02', 'Marketing'), e);
  assert.ok(validar({ ...e, areas: { X: 'x'.repeat(31) } }).length);
});

test('áreas por curso: o histórico escolhe o conjunto, sua escolha vence e dados antigos seguem em Administração', () => {
  assert.equal(conjuntoDe(estadoVazio()), 'administracao');
  const h = curso =>
    lerHistorico([linhas[0], linhas[1], 'Curso: ' + curso + ' - SALVADOR - BACHARELADO', ...linhas.slice(2)]);
  assert.equal(h('ADMINISTRAÇÃO/EADM').curriculo.curso, 'Administração');
  let e = C.importar(estadoVazio(), h('MEDICINA/FMB'));
  assert.equal(e.curriculo.curso, 'Medicina');
  assert.equal(conjuntoDe(e), 'geral');
  assert.equal(areaDe(e, { codigo: 'X', nome: 'Fisiologia I' }), 'Saúde');
  assert.deepEqual(validar(e), []);
  e = C.definirConjunto(e, 'minhas');
  assert.deepEqual(areasDe(e), ['Outras']);
  assert.throws(() => C.definirConjunto(e, 'xis'));
  const { areasProprias, conjunto, ...v4 } = { ...cheio(), versao: 4 };
  assert.deepEqual(validar(migrar(v4)), []);
  assert.equal(conjuntoDe(migrar(v4)), 'administracao');
});

test('áreas próprias: criar, renomear, excluir e nome repetido', () => {
  let e = C.criarArea(cheio(), '  Clínica  ');
  assert.ok(areasDe(e).includes('Clínica'));
  assert.throws(() => C.criarArea(e, 'clinica'), /já existe/);
  assert.throws(() => C.criarArea(e, 'Marketing'), /já existe/);
  assert.throws(() => C.criarArea(e, ' '), /2 a 30/);
  e = C.definirArea(e, 'TSTB02', 'Clínica');
  e = C.renomearArea(e, 'Clínica', 'clínica médica');
  assert.equal(e.areas.TSTB02, 'clínica médica');
  assert.equal(C.renomearArea(e, 'clínica médica', 'Clínica Médica').areas.TSTB02, 'Clínica Médica');
  assert.deepEqual(validar(e), []);
  e = C.excluirArea(e, 'clínica médica');
  assert.equal(e.areas.TSTB02, undefined);
  assert.ok(!areasDe(e).includes('clínica médica'));
});

test('áreas: a correção acompanha disciplinas de nome parecido, sem passar por cima de outra escolha', () => {
  let e = C.definirConjunto(cheio(), 'geral');
  e.curriculo.pendentes = [
    ['MED1', 'Anatomia Humana I'],
    ['MED2', 'Anatomia Humana II'],
    ['MED3', 'Fisiologia'],
    ['MED4', 'Anatomia Humana III'],
  ].map(([codigo, nome]) => ({ codigo: codigo + '1', nome, ch: 60 }));
  e = C.criarArea(e, 'Morfologia');
  e = C.definirArea(e, 'MED41', 'Biologia');
  e = C.definirArea(e, 'MED11', 'Morfologia');
  assert.equal(areaDe(e, { codigo: 'MED31', nome: 'Fisiologia' }), 'Saúde');
  assert.equal(areaDe(e, { codigo: 'MED41', nome: 'Anatomia Humana III' }), 'Biologia');
  const a = areaAutomatica(e, { codigo: 'MED21', nome: 'Anatomia Humana II' });
  assert.ok(a.modelo);
});
