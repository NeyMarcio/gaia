# Como contribuir

Obrigado pelo interesse. Toda mudança chega por pull request e só entra depois da aprovação do autor.

## Acrescentar o seu curso

É a contribuição mais útil e não exige programar. Siga [`cursos/README.md`](cursos/README.md).

## Avisar de um erro

Abra uma issue dizendo o que você fez, o que esperava e o que aconteceu. **Não anexe seu histórico, backup nem imagem com notas ou nomes.** Se o problema for na leitura do PDF, copie só a linha da disciplina e troque o nome do professor por outro.

## Mudar o código

1. Faça um fork e crie um ramo para a sua mudança.
2. Edite os arquivos de `src`. O `index.html` é gerado; não edite à mão.
3. Rode `npm run formatar`, `npm test` e `npm run build`.
4. Envie o pull request com o `index.html` atualizado. O GitHub testa em Chrome, Firefox, Safari, Android e iPhone.

Regras que valem para qualquer mudança:

- Nenhum dado sai do aparelho da pessoa.
- Regra acadêmica sem fonte aparece como não validada.
- Mudou o formato dos dados? Aumente `VERSAO` em `src/dados/esquema.js` e acrescente um passo em `migracoes.js`.
- Testes usam só dados inventados.
