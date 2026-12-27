import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../../src/dados/comandos.js';
import { validar } from '../../src/dados/esquema.js';
import { lerHistorico } from '../../src/dados/leitor-historico.js';
import { migrar } from '../../src/dados/migracoes.js';
import { conclusao, obrigatoriasQueFaltam } from '../../src/dominio/conclusao.js';
import { linhasConcluido } from '../amostra.js';
import { cheio, nova } from '../apoio.js';
import { estadoVazio } from '../../src/dados/esquema.js';

const formado = () => C.importar(estadoVazio(), lerHistorico(linhasConcluido));

test('conclusão: só com todas as horas, sem obrigatória pendente e sem horas pendentes no SIGAA', () => {
  assert.equal(conclusao(estadoVazio()), null);
  assert.equal(conclusao(cheio()), null);
  const e = formado(),
    c = conclusao(e);
  assert.equal(c.horas, 240);
  assert.equal(c.semestre, '2029.1');
  const falta = structuredClone(e);
  falta.curriculo.pendentes = [{ codigo: 'TST900', nome: 'Estágio', ch: 100 }];
  assert.equal(conclusao(falta), null);
  assert.equal(obrigatoriasQueFaltam(falta)[0].nome, 'Estágio');
  const horas = structuredClone(e);
  horas.curriculo.pendente.total = 40;
  assert.equal(conclusao(horas), null);
});
test('conclusão: a última disciplina lançada à mão fecha o curso, e o ENADE não segura', () => {
  let e = formado();
  e.curriculo.exigido.total = 300;
  e.curriculo.pendente.total = 60;
  e.curriculo.pendentes = [
    { codigo: 'TST900', nome: 'TCC', ch: 60 },
    { codigo: 'ENADE', nome: 'ENADE', ch: 0 },
  ];
  assert.equal(conclusao(e), null);
  assert.equal(conclusao(C.salvarCursada(e, nova({ codigo: 'TST900' }))), null, 'em andamento ainda não conta');
  e = C.salvarCursada(e, nova({ codigo: 'TST900', nota: 9, situacao: 'aprovada' }));
  assert.equal(conclusao(e).horas, 300);
});
test('comemoração: dados da versão 5 migram sem festa vista, e as escolhas ficam guardadas', () => {
  const { festa, ...v5 } = { ...cheio(), versao: 5 };
  const e = migrar(v5);
  assert.deepEqual(e.festa, { vista: false, dourado: true });
  const f = C.definirDourado(C.marcarFesta(e), false);
  assert.deepEqual(f.festa, { vista: true, dourado: false });
  assert.deepEqual(validar(f), []);
  assert.ok(validar({ ...f, festa: null }).length);
});
