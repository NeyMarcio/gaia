import test from 'node:test';
import assert from 'node:assert/strict';
import { conferir, lerCursos } from '../../ferramentas/cursos.mjs';
import { validar } from '../../src/dados/esquema.js';
import { CONJUNTOS, areaSugerida, conjuntoDe, conjuntoDoCurso } from '../../src/dominio/areas.js';
import { cheio } from '../apoio.js';

test('cursos: os arquivos da pasta são válidos e viram conjuntos, com o geral depois dos cursos', () => {
  const c = lerCursos();
  assert.ok(c.administracao && c.geral);
  assert.deepEqual(Object.keys(CONJUNTOS).slice(-2), ['geral', 'minhas']);
  assert.equal(Object.keys(CONJUNTOS).length, Object.keys(c).length + 1);
  assert.equal(conjuntoDoCurso('Administração'), 'administracao');
  assert.equal(conjuntoDoCurso('Curso Que Não Existe'), null);
  assert.equal(areaSugerida('Estética', 'geral'), 'Artes e comunicação');
  assert.equal(areaSugerida('Ética Médica', 'geral'), 'Saúde');
});

test('cursos: arquivo com erro recebe explicação', () => {
  const ok = {
    curso: 'Direito',
    nomesNoHistorico: ['Direito'],
    areas: { Penal: ['direito penal'] },
    disciplinas: { DIRA01: 'Penal' },
  };
  assert.deepEqual(conferir('direito.json', ok), []);
  const tem = (f, d, r) => assert.match(conferir(f, d).join(' '), r);
  tem('Direito Penal.json', ok, /nome do arquivo/);
  tem('minhas.json', ok, /reservado/);
  tem('d1.json', { ...ok, areas: {} }, /pelo menos uma área/);
  tem('d1.json', { ...ok, areas: { Penal: 'direito' } }, /lista de termos/);
  tem('d1.json', { ...ok, disciplinas: { DIRA01: 'Cível' } }, /não está em "areas"/);
  tem('d1.json', { ...ok, notas: [] }, /não existe/);
  tem('d1.json', { ...ok, nomesNoHistorico: [] }, /nomesNoHistorico/);
  tem('d1.json', [], /começar com/);
});

test('cursos: backup de uma cópia com outro curso continua abrindo', () => {
  const e = { ...cheio(), conjunto: 'curso-de-outra-copia' };
  assert.deepEqual(validar(e), []);
  assert.equal(conjuntoDe(e), 'administracao');
  assert.ok(validar({ ...e, conjunto: '<b>' }).length);
});
