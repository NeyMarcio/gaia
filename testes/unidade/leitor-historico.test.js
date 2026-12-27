import test from 'node:test';
import assert from 'node:assert/strict';
import { lerHistorico, titulo } from '../../src/dados/leitor-historico.js';
import { linhas } from '../amostra.js';
import { cheio } from '../apoio.js';

test('leitor: disciplinas, nomes quebrados, professores e quebra de página', () => {
  const h = lerHistorico(linhas);
  assert.equal(h.cursadas.length, 7);
  assert.deepEqual(h.naoLidas, []);
  assert.deepEqual(h.cursadas[1], {
    semestre: '2028.1',
    codigo: 'TSTB02',
    nome: 'Um Nome Bem Comprido Que Ocupa Duas Linhas',
    ch: 60,
    nota: 4,
    situacao: 'reprovada',
    natureza: 'OB',
    professor: 'Fulano da Silva',
  });
  assert.equal(h.cursadas[2].professor, 'Fulano da Silva, Beltrana de Souza');
  assert.equal(h.cursadas[3].nome, 'Estatistica I A');
  assert.equal(h.cursadas[3].natureza, null);
  assert.equal(h.cursadas[4].nota, null);
});

test('leitor: totais, pendentes, índices e semestre atípico', () => {
  const h = lerHistorico(linhas);
  assert.deepEqual(h.atipicos, ['2028.2']);
  assert.equal(h.curriculo.exigido.total, 500);
  assert.equal(h.curriculo.prazoMaximo, '2033.2');
  assert.deepEqual(
    h.curriculo.pendentes.map(p => [p.codigo, p.ch, p.matriculado]),
    [
      ['TST003', 60, false],
      ['TST007', 100, true],
    ],
  );
  assert.equal(h.indices.cr, 6.75);
  assert.equal(h.indices.emitidoEm, '2030-01-10T09:05');
  assert.deepEqual(h.curriculo.equivalencias, [{ cumpriu: 'TST010', por: 'TST001' }]);
});

test('leitor: não guarda dados pessoais', () => {
  const s = JSON.stringify(cheio());
  assert.ok(!/ESTUDANTE|000\.000/i.test(s));
});

test('leitor: recusa outro documento e denuncia linha estranha', () => {
  assert.throws(() => lerHistorico(['Nota fiscal']), /só reconhece/);
  const l = [...linhas];
  l.splice(l.indexOf('SEMINÁRIO'), 0, '2029.1 LINHA QUEBRADA');
  assert.equal(lerHistorico(l).naoLidas.length, 1);
});

test('títulos em português', () => {
  assert.equal(titulo('SEMINÁRIOS DE PRÁTICAS DE GESTÃO II'), 'Seminários de Práticas de Gestão II');
  assert.equal(titulo('MATEMATICA I'), 'Matematica I');
});

test('leitor: registro não reconhecido é avisado e não suja a disciplina seguinte; outra instituição é recusada com orientação', () => {
  const r = lerHistorico(linhas.map(l => l.replace('60 8.0 APR', '60 SS APR')));
  assert.equal(r.naoLidas.length, 1);
  assert.match(r.naoLidas[0], /MATEMATICA I/);
  assert.equal(r.cursadas[0].nome, 'Um Nome Bem Comprido Que Ocupa Duas Linhas');
  assert.throws(() => lerHistorico(linhas.map(l => l.replaceAll('UFBA', 'UFXX'))), /só reconhece .* UFBA/);
});
