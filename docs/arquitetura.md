# Arquitetura

A GAIA é um único `index.html`, gerado a partir de módulos pequenos em JavaScript, sem framework. Tudo roda no aparelho da pessoa.

## Pastas

| Pasta                    | O que tem                                                                    |
| ------------------------ | ---------------------------------------------------------------------------- |
| `cursos/`                | Áreas de cada curso, um arquivo por curso                                    |
| `src/dominio/`           | Cálculos: CR, projeção, formatura, destaques e áreas. Não conhecem a tela    |
| `src/dados/`             | Modelo, validação, migração, armazenamento, backup, leitor do PDF e comandos |
| `src/conteudo/`          | Regras da UFBA, com fonte, e os cursos gerados a partir de `cursos/`         |
| `src/interface/`         | Telas, janelas, tema, logo, grama e rodapé                                   |
| `src/interface/paineis/` | O conteúdo de cada tela, um arquivo por tela                                 |
| `src/aplicacao/`         | Liga tudo: estado em uso, ações dos botões, eventos e arquivos               |
| `src/estilos/`           | Estilos, um arquivo por assunto                                              |
| `ferramentas/`           | Gera os cursos, monta o `index.html` e abre o servidor local                 |
| `testes/unidade/`        | Cálculos, leitura e dados                                                    |
| `testes/navegador/`      | Uso real em Chrome, Firefox, Safari, Android e iPhone                        |

`src/principal.js` é o ponto de partida.

## Como uma mudança acontece

1. A pessoa clica ou digita. `aplicacao/eventos.js` chama uma ação de `aplicacao/acoes.js`.
2. A ação pede uma mudança a `aplicar()`, em `aplicacao/nucleo.js`. É o único caminho para mudar dados.
3. O comando, em `dados/comandos.js`, recebe o estado, devolve um novo e registra a alteração. Nunca muda o que recebeu.
4. O armazenamento valida e grava tudo de uma vez. Se falhar, nada muda.
5. Só depois de gravar a tela é redesenhada.

## Decisões

- **Sem servidor.** Os dados ficam no IndexedDB do navegador, com cópias internas e backup em arquivo.
- **Cálculos separados da tela.** Dá para testar sem navegador.
- **Dados com versão.** `VERSAO` em `dados/esquema.js` e um passo de conversão por versão em `dados/migracoes.js`. Passos antigos nunca são apagados.
- **Duas abas abertas.** Cada gravação confere a revisão; a aba desatualizada recarrega em vez de sobrescrever.
- **Regra sem fonte é hipótese.** `conteudo/regras-ufba.js` guarda a fonte e se foi validada, e a tela mostra isso.
- **O `index.html` fica no repositório.** Assim qualquer pessoa baixa e usa sem instalar nada. Os testes conferem se ele está em dia com o código.

## Padrões

- Nomes em português, sem acento no código.
- Formatação por Prettier e conferência por ESLint (`npm run formatar` e `npx eslint .`).
- Todo texto que vem dos dados passa por `esc()` antes de virar HTML.
- As regras visuais estão em [`identidade.md`](identidade.md).
