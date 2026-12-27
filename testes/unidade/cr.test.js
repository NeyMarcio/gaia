import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../../src/dados/comandos.js';
import { estadoVazio } from '../../src/dados/esquema.js';
import { calcularCR, crRecente, evolucao, porCarga, professores, progresso, semTitulo } from '../../src/dominio/cr.js';
import { destaques } from '../../src/dominio/destaques.js';
import { cheio, nova } from '../apoio.js';

test('CR: pesos, reprovação refeita, semestre atípico e regra de falta', () => {
  const e = cheio();
  assert.equal(calcularCR(e).valor, 7);
  assert.equal(calcularCR(e).fora[0].motivo, 'reprovação em semestre atípico');
  assert.equal(+calcularCR(e, { regras: {} }).valor.toFixed(4), 5.8333);
  assert.equal(calcularCR(estadoVazio()).valor, null);
  const f = C.salvarCursada(e, nova({ situacao: 'reprovada_falta', nota: 0 }));
  assert.ok(calcularCR(f).valor < 7);
  assert.equal(calcularCR(f, { regras: { ignorarReprovacaoAtipica: true, ignorarReprovacaoFalta: true } }).valor, 7);
});

test('CR recente, evolução e progresso', () => {
  const e = cheio();
  assert.deepEqual(crRecente(e).semestres, ['2028.1', '2028.2']);
  assert.equal(evolucao(e).at(-1).parcial, true);
  assert.equal(evolucao(e).at(-1).acumulado, 7);
  assert.equal(progresso(e).fracao, 0.48);
  const f = C.salvarCursada(e, nova({ situacao: 'aprovada', nota: 9 }));
  assert.equal(progresso(f).horas, 300);
  assert.equal(progresso(f).extra, 60);
});

test('professores: conta vezes, junta títulos e acentos, separa coautores e usa a regra do CR', () => {
  const e = C.salvarCursada(cheio(), nova({ professor: 'Prof. Dr. FULANO da Silvá', situacao: 'aprovada', nota: 10 })),
    l = professores(e),
    p = l.find(x => x.nome === 'Fulano da Silva');
  assert.equal(p.vezes, 3);
  assert.equal(+p.media.toFixed(2), 7);
  assert.equal(
    +professores(e, true)
      .find(x => x.nome === 'Fulano da Silva')
      .media.toFixed(2),
    8.5,
  );
  assert.equal(l.find(x => x.nome === 'Beltrana de Souza').vezes, 1);
  assert.equal(l.find(x => x.nome === 'Sicrano').vezes, 4);
  assert.equal(l[0].nome, 'Sicrano');
  assert.equal(semTitulo('MSc. Ana Drabkin'), 'Ana Drabkin');
});

test('carga horária: agrupa e ordena pelas horas', () => {
  assert.deepEqual(
    porCarga(cheio()).map(x => [x.nome, x.notas, +x.media.toFixed(2)]),
    [
      [60, 3, 6.33],
      [120, 1, 8],
    ],
  );
});

test('destaques: só compara grupos com três notas e mostra a base', () => {
  assert.deepEqual(
    destaques(estadoVazio(), () => 'x'),
    [],
  );
  let e = estadoVazio();
  const add = (i, ch, nota, professor = '') => {
    e = C.salvarCursada(
      e,
      nova({
        codigo: 'TST2' + String(i).padStart(2, '0'),
        ch,
        nota,
        situacao: 'aprovada',
        professor,
        semestre: i < 4 ? '2028.1' : '2028.2',
      }),
    );
  };
  add(1, 30, 9, 'Ana');
  add(2, 30, 9, 'Ana');
  assert.ok(!destaques(e, c => String(c.ch)).some(d => d.id === 'carga'));
  add(3, 30, 9);
  add(4, 60, 6);
  add(5, 60, 6);
  add(6, 60, 6);
  const l = destaques(e, c => (c.ch === 30 ? 'A' : 'B')),
    por = id => l.find(d => d.id === id);
  assert.match(por('carga').texto, /30 h/);
  assert.match(por('area').texto, /A/);
  assert.match(por('atencao').texto, /B/);
  assert.match(por('professor').texto, /Ana/);
  assert.ok(l.every(d => d.base));
});
