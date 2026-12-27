import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../../src/dados/comandos.js';
import { estadoVazio } from '../../src/dados/esquema.js';
import { lerHistorico } from '../../src/dados/leitor-historico.js';
import { linhas } from '../amostra.js';
import { cheio, nova } from '../apoio.js';

test('importar duas vezes não duplica e respeita sua edição', () => {
  const h = lerHistorico(linhas),
    e = cheio(),
    p = C.planejarImportacao(e, h);
  assert.equal(p.novas.length, 0);
  assert.equal(p.iguais.length, 7);
  const a = e.cursadas[0],
    f = C.salvarCursada(e, { ...a, nota: 9 }, a.id),
    q = C.planejarImportacao(f, h);
  assert.deepEqual(
    q.mudam.map(m => m.campos),
    [['nota']],
  );
  assert.equal(C.importar(f, h, [a.id]).cursadas[0].nota, 9);
  assert.equal(C.importar(f, h).cursadas[0].nota, 8);
  assert.equal(q.conferencia[1].ok, false);
  assert.equal(q.conferencia[2].ok, true);
});

test('manual: valida, impede duplicata, arquiva e recupera; o estado original não muda', () => {
  const e = estadoVazio();
  assert.throws(
    () => C.salvarCursada(e, nova({ nota: 11, semestre: '26.2' })),
    x => !!x.erros.nota && !!x.erros.semestre,
  );
  const f = C.salvarCursada(e, nova());
  assert.equal(e.cursadas.length, 0);
  assert.throws(() => C.salvarCursada(f, nova()), /já está/);
  const g = C.arquivar(f, f.cursadas[0].id);
  assert.ok(g.cursadas[0].arquivadoEm);
  assert.equal(C.arquivar(g, f.cursadas[0].id, true).cursadas[0].arquivadoEm, null);
  assert.equal(g.alteracoes[0].acao, 'Arquivou');
});
