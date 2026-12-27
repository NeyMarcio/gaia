import { validar, estadoVazio } from './esquema.js';
import { migrar } from './migracoes.js';
const pedir = r =>
  new Promise((ok, no) => {
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
export class Conflito extends Error {}
/* Estado inteiro em uma única transação: ou grava tudo, ou nada muda. */
export async function abrir({ idb = globalThis.indexedDB, nome = 'gaia', dias = 10, seguranca = 8 } = {}) {
  if (!idb) throw new Error('Este navegador não oferece armazenamento local.');
  const r = idb.open(nome, 1);
  r.onupgradeneeded = () => {
    r.result.createObjectStore('estado');
    r.result.createObjectStore('copias', { keyPath: 'chave' });
  };
  const db = await pedir(r);
  db.onversionchange = () => db.close();
  const fim = t =>
    new Promise((ok, no) => {
      t.oncomplete = () => ok();
      t.onabort = () => no(t.motivo || t.error || new Error('Gravação interrompida.'));
      t.onerror = () => {};
    });
  const podar = (s, l, tipo, n) =>
    l
      .filter(c => c.tipo === tipo)
      .sort((a, b) => (a.quando < b.quando ? 1 : -1))
      .slice(n)
      .forEach(c => s.delete(c.chave));
  return {
    async revisao() {
      return (await pedir(db.transaction('estado').objectStore('estado').get('atual')))?.rev ?? 0;
    },
    async carregar() {
      const bruto = await pedir(db.transaction('estado').objectStore('estado').get('atual'));
      if (!bruto) return estadoVazio();
      if (bruto.versao < estadoVazio().versao) {
        const t = db.transaction('copias', 'readwrite');
        t.objectStore('copias').put({
          chave: 'migracao-' + bruto.versao,
          tipo: 'seguranca',
          quando: new Date().toISOString(),
          motivo: 'Antes de atualizar o modelo',
          estado: bruto,
        });
        await fim(t);
      }
      const e = migrar(bruto),
        er = validar(e);
      if (er.length) throw new Error('Os dados salvos estão danificados: ' + er[0]);
      return e;
    },
    /* motivo: guarda antes uma cópia do estado que será substituído */
    async salvar(novo, { motivo = null, quando = new Date().toISOString() } = {}) {
      const er = validar(novo);
      if (er.length) throw new Error(er[0]);
      const grava = { ...structuredClone(novo), rev: novo.rev + 1, atualizadoEm: quando };
      const t = db.transaction(['estado', 'copias'], 'readwrite'),
        s = t.objectStore('estado'),
        k = t.objectStore('copias'),
        f = fim(t);
      const g = s.get('atual');
      g.onsuccess = () => {
        const a = g.result;
        if ((a?.rev ?? 0) !== novo.rev) {
          t.motivo = new Conflito('Os dados mudaram em outra aba.');
          t.abort();
          return;
        }
        try {
          if (a && motivo)
            k.put({ chave: 'seg-' + quando + '-' + a.rev, tipo: 'seguranca', quando, motivo, estado: a });
          s.put(grava, 'atual');
          k.put({ chave: 'dia-' + quando.slice(0, 10), tipo: 'diaria', quando, motivo: 'Cópia do dia', estado: grava });
          const l = k.getAll();
          l.onsuccess = () => {
            podar(k, l.result, 'diaria', dias);
            podar(k, l.result, 'seguranca', seguranca);
          };
        } catch (x) {
          t.motivo = x;
          t.abort();
        }
      };
      await f;
      return grava;
    },
    async copias() {
      return (await pedir(db.transaction('copias').objectStore('copias').getAll())).sort((a, b) =>
        a.quando < b.quando ? 1 : -1,
      );
    },
    fechar() {
      db.close();
    },
  };
}
