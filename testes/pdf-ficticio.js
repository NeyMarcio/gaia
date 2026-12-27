// Monta um PDF pequeno com o histórico fictício, para testar a leitura sem nenhum dado real.
import { linhas } from './amostra.js';
export function pdfFicticio(texto = linhas) {
  const escapar = l => l.replace(/[\\()]/g, '\\$&');
  const pagina = `BT /F1 9 Tf 14 TL 40 800 Td ${texto.map(l => `(${escapar(l)}) Tj T*`).join(' ')} ET`;
  const objetos = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${Buffer.byteLength(pagina, 'latin1')} >>\nstream\n${pagina}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
  ];
  let pdf = '%PDF-1.4\n';
  const posicoes = objetos.map((o, i) => {
    const p = Buffer.byteLength(pdf, 'latin1');
    pdf += `${i + 1} 0 obj\n${o}\nendobj\n`;
    return p;
  });
  const inicio = Buffer.byteLength(pdf, 'latin1');
  pdf += `xref\n0 6\n0000000000 65535 f \n${posicoes.map(p => String(p).padStart(10, '0') + ' 00000 n \n').join('')}`;
  return Buffer.from(pdf + `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${inicio}\n%%EOF`, 'latin1');
}
