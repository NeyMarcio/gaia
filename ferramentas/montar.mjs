// Rode a partir da raiz do projeto. Junta tudo em um único index.html, que abre sem servidor e sem internet.
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
const r = await build({
  entryPoints: ['src/principal.js'],
  bundle: true,
  format: 'iife',
  target: 'es2022',
  minify: false,
  write: false,
  charset: 'utf8',
  legalComments: 'inline',
  define: { 'import.meta.url': '"about:blank"' },
  external: ['canvas', 'fs', 'http', 'https', 'url', 'zlib', 'path2d'],
  logLevel: 'error',
});
const css = ['base', 'fontes', 'abertura', 'moldura', 'telas', 'responsivo', 'componentes', 'rodape', 'festa']
  .map(n => readFileSync(`src/estilos/${n}.css`, 'utf8'))
  .join('\n');
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
const html = readFileSync('src/index.html', 'utf8')
  .replace('<!--ESTILOS-->', () => `<style>\n${css}</style>`)
  .replace('<!--SCRIPT-->', () => `<script>\n${js}</script>`);
writeFileSync('index.html', html);
console.log('index.html', (html.length / 1024).toFixed(0) + ' KB');
