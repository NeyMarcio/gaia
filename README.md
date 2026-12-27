# GAIA

Gestão acadêmica pessoal para estudantes da UFBA. Lê o histórico do SIGAA, calcula o CR e mostra onde você vai bem, o que falta e como o CR pode terminar. Roda no navegador, sem servidor, sem login e sem enviar seus dados para lugar nenhum.

![Painel da GAIA com dados fictícios](docs/imagens/painel.png)

_As imagens usam um histórico inventado._

## Como usar

1. Abra **[neymarcio.github.io/gaia](https://neymarcio.github.io/gaia/)**.
2. Clique em **Ler PDF do histórico** e escolha o histórico emitido no SIGAA da UFBA. Se preferir, preencha à mão.

Para usar sem internet, abra o arquivo [`index.html`](index.html), clique em **Download raw file** e abra o arquivo baixado no navegador.

Seus dados ficam só no navegador em que você usou. Para levar a outro aparelho, use **Ajustes > Salvar backup** e restaure o arquivo lá.

## O que ela faz

- **CR:** mostra o CR calculado pela GAIA e o CR informado pelo SIGAA, lado a lado, com a diferença.
- **Desempenho:** médias por área, carga horária, semestre e professor.
- **Projeção:** CR estimado ao se formar, média necessária para uma meta e simulador de notas.
- **Formatura:** semestre estimado pelo seu ritmo de aprovação.
- **Comemoração:** quando o curso fecha 100%, a GAIA vira dourada. Para espiar antes, abra [a prévia](https://neymarcio.github.io/gaia/#parabens).
- **Aparência:** tema claro, escuro e cores para daltonismo.
- **Segurança dos dados:** backup em arquivo, cópias internas, desfazer e registro de alterações.

## Organizar as áreas

A GAIA separa as disciplinas em áreas, como Finanças, Direito ou Marketing, para mostrar onde você vai melhor. Ela deduz a área pelo nome da disciplina e pode errar. Há dois jeitos de ajustar.

### Dentro da GAIA, para você

![Janela Organizar áreas](docs/imagens/organizar-areas.png)

1. Abra **Ajustes > Áreas das disciplinas > Organizar áreas**.
2. Em **Áreas do curso**, escolha de onde partir: as do seu curso, as gerais ou só as que você criar.
3. Em **Suas áreas**, crie as que fazem sentido para você. Dá para renomear e excluir depois.
4. Em **Disciplinas**, escolha a área de cada uma. As de nome parecido acompanham: ao mudar "Cálculo A", "Cálculo B" vai junto.
5. Use **Mostrar** para ver uma área por vez e encontrar o que ficou em "Outras".

Tudo é salvo na hora e entra no backup.

### No código, para todo mundo do seu curso

Hoje só Administração tem áreas prontas. Quem é de outro curso começa com áreas gerais. Para acrescentar o seu, crie um arquivo de texto na pasta `cursos`; não é preciso saber programar:

```json
{
  "curso": "Direito",
  "nomesNoHistorico": ["Direito"],
  "areas": {
    "Penal": ["direito penal", "criminolog"],
    "Civil": ["direito civil", "processo civil"]
  }
}
```

O passo a passo está em [`cursos/README.md`](cursos/README.md).

## O que ela ainda não faz

- Só lê o histórico em PDF do SIGAA da UFBA. O leitor foi testado com um histórico real, de Administração.
- A regra do CR em semestre atípico é uma hipótese e aparece marcada como não validada. Na dúvida, vale o CR do SIGAA.
- As projeções são estimativas. A própria tela mostra quanto o método erra com os seus dados.

A GAIA é um projeto pessoal, sem vínculo com a UFBA.

## Copiar, adaptar e contribuir

Você pode baixar, copiar e mudar a GAIA à vontade, inclusive para outra universidade. O código tem licença [MIT](LICENSE): basta manter o aviso com o nome do autor.

- **Para ter a sua versão:** clique em **Fork**. A cópia é sua, e o que você mudar nela não altera este repositório.
- **Para sugerir uma mudança aqui:** envie um pull request. Ele só entra se o autor aprovar. Veja [`CONTRIBUTING.md`](CONTRIBUTING.md).

## Para quem programa

```
npm install
npm test            # cálculos, leitura e dados
npm run build       # gera o index.html
npm run abrir       # abre em http://localhost:4173
npm run formatar    # aplica o padrão do código
```

A organização do projeto está em [`docs/arquitetura.md`](docs/arquitetura.md).

## Privacidade

Este repositório guarda só o programa. Nunca envie históricos, notas, matrículas, nomes de outras pessoas ou backups para cá, nem em issues ou imagens.

## Créditos

Idealizado e criado por [Ney Márcio](https://www.linkedin.com/in/ney-marcio/).

Fontes Jost e Atkinson Hyperlegible Next (SIL Open Font License 1.1). Leitura de PDF com pdf.js, da Mozilla (Apache License 2.0).
