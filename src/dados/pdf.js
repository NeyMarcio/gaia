// Extrai as linhas de texto do PDF no próprio aparelho. Carregado só quando você escolhe um arquivo.
import * as trabalhador from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.min.mjs';
globalThis.pdfjsWorker = trabalhador;
export async function linhasDoPdf(bytes) {
  const doc = await getDocument({ data: bytes, verbosity: 0, isEvalSupported: false, useSystemFonts: true }).promise,
    saida = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const { items } = await (await doc.getPage(p)).getTextContent(),
      L = [];
    for (const i of items) {
      const s = i.str?.trim();
      if (!s) continue;
      const x = i.transform[4],
        y = i.transform[5];
      let l = L.find(l => Math.abs(l.y - y) < 2.5);
      if (!l) L.push((l = { y, t: [] }));
      l.t.push({ x, s });
    }
    L.sort((a, b) => b.y - a.y).forEach(l =>
      saida.push(
        l.t
          .sort((a, b) => a.x - b.x)
          .map(t => t.s)
          .join(' '),
      ),
    );
  }
  return saida;
}
