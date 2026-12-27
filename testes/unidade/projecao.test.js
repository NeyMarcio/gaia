import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../../src/dados/comandos.js';
import { estadoVazio, validar } from '../../src/dados/esquema.js';
import { calcularCR } from '../../src/dominio/cr.js';
import { preverFormatura } from '../../src/dominio/formatura.js';
import { estimar, mediaNecessaria, paraCima, semelhanca, testarNoPassado } from '../../src/dominio/projecao.js';
import { inteirosQueSomam100 } from '../../src/interface/paineis/projecao.js';
import { cheio, projetarEstado } from '../apoio.js';

test('projeção: o que falta não repete em andamento, ignora registros sem nota e divide optativas', () => {
  const p = projetarEstado(cheio());
  assert.deepEqual(
    p.itens.map(i => [i.chave, i.ch, i.tipo]),
    [
      ['TSTC0004', 60, 'andamento'],
      ['TST003', 60, 'obrigatoria'],
      ['TST007', 100, 'obrigatoria'],
    ],
  );
  assert.equal(p.horas, 220);
  assert.ok(p.baixo < p.estimado && p.estimado < p.alto);
  assert.equal(projetarEstado(estadoVazio()), null);
});

test('projeção: simular muda só a simulação e o CR final confere na mão', () => {
  const e = cheio();
  let s = e;
  for (const k of ['TSTC0004', 'TST003', 'TST007']) s = C.simular(s, k, 10);
  const p = projetarEstado(s);
  assert.equal(+p.simulado.toFixed(4), +((7 * 300 + 10 * 220) / 520).toFixed(4));
  assert.equal(+p.semestre.toFixed(4), 7.5);
  assert.equal(p.simulado, p.maximo);
  assert.equal(calcularCR(s).valor, 7);
  assert.equal(p.estimado, projetarEstado(e).estimado);
  assert.deepEqual(validar(s), []);
  assert.throws(() => C.simular(e, 'TST003', 11), /0 a 10/);
  assert.throws(() => C.simular(e, 'TST003', NaN));
  assert.equal(projetarEstado(C.limparSimulacao(s)).temSimulacao, false);
});

test('meta: média necessária leva exatamente à meta e arredonda para cima', () => {
  const p = projetarEstado(cheio()),
    n = mediaNecessaria(p, 7.5);
  assert.equal(+((7 * 300 + n * 220) / 520).toFixed(6), 7.5);
  assert.equal(paraCima(7.31), 7.4);
  assert.equal(paraCima(7.3), 7.3);
  assert.ok(mediaNecessaria(p, 9) > 10);
});

test('estimativa: usa as pistas, reconhece nomes parecidos e o teste no passado não olha o futuro', () => {
  assert.equal(semelhanca('Administração da Produção II', 'Administração da Produção I'), 1);
  assert.equal(semelhanca('Gestão de Pessoas', 'Gestão de Custos'), 0);
  assert.equal(semelhanca('Cálculo A', 'Cálculo B'), 1);
  const b = [9, 9, 9, 5, 5, 5].map((nota, i) => ({
    id: i,
    codigo: 'X' + i,
    nome: i < 3 ? 'Marketing' : 'Estatística',
    ch: 60,
    nota,
    semestre: '2028.' + ((i % 2) + 1),
    area: i < 3 ? 'M' : 'Q',
  }));
  const m = estimar({ nome: 'Marketing II', ch: 60, area: 'M' }, b),
    q = estimar({ nome: 'Estatística II', ch: 60, area: 'Q' }, b);
  assert.ok(m.nota > 7.5 && q.nota < 6.5);
  assert.ok(Math.abs(m.pistas.reduce((a, p) => a + p.peso, 0) - 1) < 1e-9);
  const l = [...Array(6)].map((_, i) => ({
    id: i,
    codigo: 'Y' + i,
    nome: 'A' + i,
    ch: 60,
    nota: 7,
    semestre: '2028.1',
    area: 'M',
  }));
  const t1 = testarNoPassado([...l, { ...l[0], semestre: '2028.2', nota: 3 }]),
    t2 = testarNoPassado([...l, { ...l[0], semestre: '2028.2', nota: 3 }, { ...l[0], semestre: '2029.1', nota: 0 }]);
  assert.equal(t1.erros[0].prev, t2.erros[0].prev);
  assert.equal(t1.erro, 4);
});

test('pesos mostrados somam 100%', () => {
  assert.deepEqual(
    inteirosQueSomam100([0.417, 0.317, 0.158, 0.108]).reduce((a, x) => a + x, 0),
    100,
  );
  assert.deepEqual(inteirosQueSomam100([1]), [100]);
  assert.deepEqual(inteirosQueSomam100([0.5, 0.5]), [50, 50]);
});

test('formatura: semestre pelo ritmo, sem contar o que está em andamento como faltante', () => {
  const f = preverFormatura(cheio());
  assert.match(f.semestre, /^20\d\d\.[12]$/);
  assert.equal(f.faltam, 160);
  assert.equal(f.cursando, 60);
  assert.ok(f.ritmo > 0 && f.melhor >= f.ritmo);
  assert.equal(preverFormatura(estadoVazio()), null);
});

test('faixa: erros para cima e para baixo não se anulam e pesam pela carga horária', () => {
  // Cinco notas 7 levam a estimativa a 7 em tudo; no semestre seguinte uma nota fica 2 abaixo e a outra 2 acima.
  const base = [...Array(5)].map((_, i) => ({
    id: i,
    codigo: 'Y' + i,
    nome: 'A' + i,
    ch: 60,
    nota: 7,
    semestre: '2028.1',
  }));
  const seguinte = (nota, ch, i) => ({ ...base[0], id: 9 + i, nota, ch, semestre: '2028.2' });
  assert.equal(testarNoPassado([...base, seguinte(5, 60, 0), seguinte(9, 60, 1)]).erro, 2);
  assert.equal(testarNoPassado([...base, seguinte(5, 90, 0), seguinte(7, 30, 1)]).erro, 1.5);
  const p = projetarEstado(cheio());
  assert.equal(p.desvio, p.teste?.erro ?? 1);
});
