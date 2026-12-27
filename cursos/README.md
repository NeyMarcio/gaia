# Áreas por curso

Cada arquivo desta pasta ensina a GAIA a separar as disciplinas de um curso em áreas. Hoje só existe o de **Administração**. Quem é de outro curso começa com as áreas de `geral.json` e pode acrescentar o seu.

Não é preciso saber programar: é um arquivo de texto.

## Como acrescentar o seu curso

1. Copie `administracao.json` e dê o nome do curso, sem acento e com hífen no lugar do espaço: `ciencias-contabeis.json`.
2. Troque o conteúdo, seguindo este modelo:

```json
{
  "curso": "Direito",
  "nomesNoHistorico": ["Direito"],
  "areas": {
    "Penal": ["direito penal", "criminolog"],
    "Civil": ["direito civil", "processo civil"],
    "Pesquisa e prática": ["estágio", "TCC", "monografia"]
  },
  "disciplinas": {
    "DIRA01": "Civil"
  }
}
```

3. Confira com `npm test`. Se algo estiver errado, a mensagem diz o arquivo e o que corrigir.
4. Gere o site com `npm run build` e abra o `index.html`.
5. Se quiser que o curso entre na GAIA para todo mundo, envie um pull request com o arquivo.

## O que é cada campo

| Campo              | O que colocar                                                                                                 |
| ------------------ | ------------------------------------------------------------------------------------------------------------- |
| `curso`            | O nome que aparece na lista da GAIA.                                                                          |
| `nomesNoHistorico` | Como o curso aparece na linha "Curso:" do histórico. Pode ter mais de um. É assim que a GAIA escolhe sozinha. |
| `areas`            | O nome de cada área e os termos que a identificam no nome da disciplina.                                      |
| `disciplinas`      | Opcional. Código da disciplina e a área dela, para quando o nome não ajuda. Vale mais do que os termos.       |

## Como os termos funcionam

- Maiúsculas e acentos não importam.
- O termo vale do começo de uma palavra em diante: `financeir` encontra "Financeira" e "Financeiro"; `ética` não encontra "Estética".
- **A ordem das áreas importa.** Se dois termos servirem, vale a área que está mais acima. Coloque as mais específicas primeiro.
- O que não combinar com nada vai para "Outras".
- De 5 a 15 áreas costuma ser um bom tamanho. A GAIA só compara áreas com três notas ou mais.

## Nunca envie

Notas, histórico, matrícula, nome de professor ou qualquer dado de uma pessoa. O arquivo só precisa de nomes de áreas, termos e códigos de disciplinas.
