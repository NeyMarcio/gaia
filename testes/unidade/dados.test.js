import test from 'node:test';
import assert from 'node:assert/strict';
import { IDBFactory } from 'fake-indexeddb';
import { Conflito, abrir } from '../../src/dados/armazenamento.js';
import { comparar, criarBackup, lerBackup } from '../../src/dados/backup.js';
import * as C from '../../src/dados/comandos.js';
import { VERSAO, estadoVazio, validar } from '../../src/dados/esquema.js';
import { migrar } from '../../src/dados/migracoes.js';
import { cheio } from '../apoio.js';

test('backup da versão anterior é convertido', () => {
  const { areas, simulacao, areasProprias, conjunto, ...v1 } = { ...cheio(), versao: 1 };
  const r = lerBackup(criarBackup(v1, 'x')).dados;
  assert.equal(r.versao, VERSAO);
  assert.deepEqual(r.areas, {});
  assert.deepEqual(r.simulacao, { notas: {}, meta: null });
  assert.equal(r.cursadas.length, 7);
});

test('backup: ida e volta idêntica, corrompido e versão futura', () => {
  const e = cheio(),
    b = criarBackup(e, '2030-01-01');
  assert.deepEqual(lerBackup(b).dados, e);
  assert.deepEqual(validar(e), []);
  assert.throws(() => lerBackup(b.replace('"nota": 8', '"nota": 9')), /corrompido/);
  assert.throws(() => lerBackup('{'), /legível/);
  assert.throws(() => lerBackup('{}'), /não é um backup/);
  assert.throws(() => lerBackup(criarBackup({ ...e, versao: VERSAO + 1 }, 'x')), /mais nova/);
  assert.equal(comparar(estadoVazio(), e).acrescenta.length, 7);
});

test('migração: aplica os passos em ordem sem alterar a origem', () => {
  const o = { versao: 1, a: 1 },
    r = migrar(o, { 1: x => ({ ...x, a: x.a + 1 }), 2: x => ({ ...x, a: x.a * 10 }) }, 3);
  assert.deepEqual(r, { versao: 3, a: 20 });
  assert.equal(o.a, 1);
  assert.throws(() => migrar({ versao: 1 }, {}, 2), /converter/);
});

test('armazenamento: grava, recarrega e recusa outra aba desatualizada', async () => {
  const idb = new IDBFactory(),
    a = await abrir({ idb }),
    b = await abrir({ idb }),
    e = await a.salvar(await a.carregar());
  assert.equal(e.rev, 1);
  const velho = { ...e, rev: 0 };
  await assert.rejects(b.salvar(velho), Conflito);
  assert.equal((await b.carregar()).rev, 1);
});

test('armazenamento: dado inválido ou falha no meio não estraga o que estava salvo', async () => {
  const idb = new IDBFactory(),
    a = await abrir({ idb }),
    e = await a.salvar(cheio());
  await assert.rejects(a.salvar({ ...e, cursadas: [{}] }));
  await assert.rejects(a.salvar({ ...e, tema: 'escuro' }, { motivo: Symbol('x') }));
  const r = await a.carregar();
  assert.equal(r.rev, 1);
  assert.equal(r.tema, 'sistema');
  assert.equal(r.cursadas.length, 7);
});

test('armazenamento: guarda cópia antes de substituir e limita as diárias', async () => {
  const a = await abrir({ idb: new IDBFactory(), dias: 3 });
  let e = await a.salvar(cheio(), { quando: '2030-01-01T10:00' });
  for (let d = 2; d < 7; d++) e = await a.salvar(e, { quando: `2030-01-0${d}T10:00` });
  await a.salvar(C.apagarTudo(e), { motivo: 'Antes de apagar', quando: '2030-01-07T10:00' });
  const c = await a.copias();
  assert.equal(c.filter(x => x.tipo === 'diaria').length, 3);
  assert.equal(c.find(x => x.tipo === 'seguranca').estado.cursadas.length, 7);
});

test('cores para daltonismo: dados da versão 3 migram desligados e valor estranho é recusado', () => {
  const { daltonismo, ...v3 } = { ...cheio(), versao: 3 };
  const r = migrar(v3);
  assert.equal(r.daltonismo, false);
  assert.equal(r.versao, VERSAO);
  assert.deepEqual(validar(r), []);
  assert.ok(validar({ ...r, daltonismo: 'sim' }).length);
  assert.equal(C.apagarTudo({ ...r, daltonismo: true }).daltonismo, true);
});
