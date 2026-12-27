// Servidor simples para abrir a GAIA em http://localhost:4173 e para os testes de navegador.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
const porta = 4173;
createServer(async (pedido, resposta) => {
  const caminho = new URL(pedido.url, 'http://localhost').pathname;
  if (caminho !== '/' && caminho !== '/index.html') return resposta.writeHead(404).end();
  resposta.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(await readFile('index.html'));
}).listen(porta, () => console.log(`GAIA em http://localhost:${porta}`));
