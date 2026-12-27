// Guarda o estado em uso. aplicar() é o único caminho para mudar dados: calcula, grava e só então mostra.
import { Conflito, abrir } from '../dados/armazenamento.js';
import { estadoVazio } from '../dados/esquema.js';
import { crescer } from '../interface/plantas.js';
import { preencher } from '../interface/telas.js';
import { aplicarTema } from '../interface/tema.js';
import { $ } from '../interface/util.js';

export let estado = estadoVazio(),
  disco = null;
let fila = Promise.resolve(),
  relogio;
export const ui = { semestre: '', semDisco: false };
let canal = null;
try {
  canal = new BroadcastChannel('gaia');
} catch {
  /* sem aviso entre abas */
}
let depois = () => {};
export const depoisDePintar = f => {
  depois = f;
};
export const pintar = () => {
  aplicarTema(estado);
  preencher(estado, ui);
  depois();
};
export function avisar(t, { desfazer = null, erro = false } = {}) {
  const a = $('aviso');
  a.className = erro ? 'erro' : '';
  a.textContent = t;
  if (desfazer) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = 'Desfazer';
    b.onclick = () => {
      a.hidden = true;
      desfazer();
    };
    a.append(b);
  }
  ($('janela').open ? $('janela') : document.body).append(a); // com janela aberta, só o que está dentro dela aparece e recebe clique
  a.hidden = false;
  clearTimeout(relogio);
  relogio = setTimeout(
    () => {
      a.hidden = true;
    },
    erro ? 9000 : 6000,
  );
}
/* Toda mudança passa por aqui: calcula, grava e só então mostra. */
export function aplicar(comando, { motivo = null, texto = null, desfazer = null } = {}) {
  const r = fila.then(async () => {
    const novo = comando(estado);
    if (novo === estado) return true;
    if (disco)
      try {
        estado = await disco.salvar(novo, { motivo: motivo ?? (ui.danificado ? 'Dados danificados' : null) });
        ui.danificado = false;
        canal?.postMessage(estado.rev);
      } catch (x) {
        if (x instanceof Conflito) {
          estado = await disco.carregar();
          pintar();
          avisar('Os dados mudaram em outra aba. Mostrei a versão mais nova; repita a mudança.', { erro: true });
          return false;
        }
        avisar(
          x?.name === 'QuotaExceededError' ? 'Não salvo: o navegador está sem espaço.' : 'Não salvo: ' + x.message,
          { erro: true },
        );
        return false;
      }
    else estado = novo;
    pintar();
    if (texto) avisar(texto + (disco ? '' : ' Só vale até fechar esta página.'), { desfazer });
    return true;
  });
  fila = r.catch(() => {});
  return r;
}
// Mudança com nome digitado: mostra o erro em vez de falhar em silêncio.
export async function tentar(comando, texto, desfazer = null) {
  try {
    if (await aplicar(comando)) avisar(texto(), { desfazer });
    return true;
  } catch (x) {
    avisar(x.message, { erro: true });
    return false;
  }
}
canal?.addEventListener('message', async () => {
  if (disco) {
    estado = await disco.carregar();
    pintar();
  }
});
export const iniciar = () =>
  (fila = (async () => {
    try {
      disco = await abrir();
      estado = await disco.carregar();
      navigator.storage?.persist?.().catch?.(() => {});
    } catch (x) {
      ui.semDisco = true;
      const danificado = /danificados/.test(x.message),
        futura = /mais nova/.test(x.message);
      if (danificado) {
        ui.semDisco = false;
        ui.danificado = true;
        estado = { ...estadoVazio(), rev: await disco.revisao() };
      } else disco = null;
      avisar(
        danificado
          ? x.message + ' Restaure um backup ou uma cópia interna, em Ajustes.'
          : futura
            ? 'Seus dados são de uma versão mais nova da GAIA. Atualize a página; nada será gravado até lá.'
            : 'Este navegador não permite guardar dados. O que você fizer vale só até fechar a página.',
        { erro: true },
      );
    }
    pintar();
    const p = document.querySelector('section:not([hidden]) .a-progresso svg');
    if (p) crescer(p);
  })());
