// Leitura do PDF, backup em arquivo, restauração e cópias internas.
import { aplicar, avisar, disco, estado } from './nucleo.js';
import { comparar, criarBackup, lerBackup } from '../dados/backup.js';
import * as C from '../dados/comandos.js';
import { lerHistorico } from '../dados/leitor-historico.js';
import { ativas } from '../dominio/cr.js';
import * as J from '../interface/janelas.js';
import { $, dia, esc, plural } from '../interface/util.js';

export async function lerPdf(f) {
  avisar('Lendo o PDF…');
  try {
    if (f.size > 20e6) throw new Error('O arquivo é grande demais para ser um histórico.');
    const { linhasDoPdf } = await import('../dados/pdf.js');
    let linhas;
    try {
      linhas = await linhasDoPdf(new Uint8Array(await f.arrayBuffer()));
    } catch (x) {
      throw new Error(
        x?.name === 'PasswordException'
          ? 'O PDF está protegido por senha.'
          : 'Não consegui abrir este arquivo como PDF.',
      );
    }
    if (!linhas.length)
      throw new Error('O PDF não tem texto. Use o arquivo emitido pelo SIGAA, não uma foto ou digitalização.');
    const h = lerHistorico(linhas);
    $('aviso').hidden = true;
    J.previa(h, C.planejarImportacao(estado, h), async manter => {
      if (
        await aplicar(e => C.importar(e, h, manter), {
          motivo: 'Antes de importar o histórico',
          texto: 'Histórico registrado.',
        })
      )
        J.fechar();
    });
  } catch (x) {
    $('aviso').hidden = true;
    J.mensagem('Não deu para ler o histórico', x.message + ' Nada foi alterado.');
  }
}
export async function salvarBackup() {
  const q = new Date(),
    p = v => String(v).padStart(2, '0'),
    nome = `gaia-backup-${q.getFullYear()}-${p(q.getMonth() + 1)}-${p(q.getDate())}.json`,
    texto = criarBackup({ ...estado, ultimoBackup: q.toISOString() }, q.toISOString());
  let ok = false;
  const hospedado = window.top !== window || !!window.claude;
  if (hospedado) {
    try {
      const d = await window.claude?.use?.('downloads');
      if (d) {
        await d.save({ filename: nome, data: new Blob([texto], { type: 'application/json' }) });
        ok = true;
      }
    } catch {
      /* recusado ou indisponível */
    }
    if (!ok) return J.copiaManual(texto);
  } else {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([texto], { type: 'application/json' }));
    a.download = nome;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  await aplicar(e => ({ ...e, ultimoBackup: q.toISOString() }), {
    texto: 'Backup gerado. Guarde o arquivo em um lugar seguro.',
  });
}
function proporRestauracao(dados, origem) {
  const d = comparar(estado, dados),
    l = (t, v) =>
      v.length
        ? `<p><b>${t}</b>: ${v.length}. <span class="mudo">${esc(
            v
              .slice(0, 4)
              .map(c => c.nome)
              .join(', '),
          )}${v.length > 4 ? '…' : ''}</span></p>`
        : '';
  J.confirmar(
    'Restaurar estes dados?',
    `<p class="mudo">${esc(origem)}, com ${plural(ativas(dados).length, 'disciplina', 'disciplinas')}. Uma cópia do que você tem agora fica guardada.</p>${l('Serão acrescentadas', d.acrescenta)}${l('Serão alteradas', d.altera)}${l('Sairão da lista', d.remove)}${!d.acrescenta.length && !d.altera.length && !d.remove.length ? '<p>As disciplinas são iguais às atuais.</p>' : ''}`,
    'Restaurar',
    async () => {
      if (
        await aplicar(e => C.restaurar(e, dados, origem), { motivo: 'Antes de restaurar', texto: 'Dados restaurados.' })
      )
        J.fechar();
    },
  );
}
export async function verCopias() {
  const l = disco ? await disco.copias() : [];
  J.abrirJanela(
    `<h2 id="janela-titulo">Cópias internas</h2><p class="mudo">Ficam neste navegador e não substituem o backup em arquivo.</p>${l.length ? `<ul class="lista">${l.map((c, i) => `<li class="linha"><span class="cresce">${esc(c.motivo)}<br><span class="mudo">${dia(c.quando, true)}, ${plural(ativas(c.estado).length, 'disciplina', 'disciplinas')}</span></span><button class="botao leve mini" type="button" data-j="usar" data-i="${i}">Restaurar</button></li>`).join('')}</ul>` : '<p>Ainda não há cópias.</p>'}<div class="acoes"><button class="botao" type="button" data-j="fechar">Fechar</button></div>`,
    {
      usar: (d, b) => {
        const c = l[b.dataset.i];
        proporRestauracao(c.estado, `Cópia de ${dia(c.quando, true)}`);
      },
    },
  );
}
export async function lerArquivoDeBackup(f) {
  if (!f) return;
  try {
    const b = lerBackup(await f.text());
    proporRestauracao(b.dados, `Backup de ${dia(b.criadoEm, true)}`);
  } catch (x) {
    J.mensagem('Não deu para restaurar', x.message);
  }
}
