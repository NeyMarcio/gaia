# GAIA

Sistema pessoal de gestão acadêmica. Roda no navegador, sem servidor e sem login.

## O que já funciona

- Leitura do histórico em PDF emitido pelo SIGAA/UFBA, com prévia e conferência antes de salvar.
- Preenchimento manual: adicionar, editar, arquivar e desfazer.
- CR calculado e comparado com o do SIGAA, evolução por semestre e progresso do curso.
- Análises por área, carga horária, semestre e professor, com destaques que mostram os dados usados.
- Desempenho por área, com conjuntos por curso (Administração e um geral, para qualquer curso), áreas próprias e correção que acompanha disciplinas de nome parecido.
- Projeção do CR final, média necessária para uma meta e simulador de notas, com o erro do método medido nos semestres passados.
- Semestre de formatura estimado pelo ritmo de horas aprovadas.
- Tema claro e escuro, e cores para daltonismo que valem para todos os tipos e graus.
- Rodapé com a assinatura cortada na grama.
- Salvamento no navegador, backup em arquivo, restauração, cópias internas e histórico de alterações.

## Usar

Abra `index.html` no navegador. Ele é gerado; não edite à mão.

## Desenvolver

```
npm install
npm test
npm run build
```

- `src/dominio`: cálculos puros
- `src/dados`: modelo, validação, migração, armazenamento, backup, leitor de PDF
- `src/conteudo`: regras da UFBA, com fonte e situação de validação
- `src/interface` e `src/estilos`: telas e logo; as regras visuais estão em `docs/identidade.md`
- `testes`: testes com dados fictícios

## Privacidade

Este repositório guarda só o programa. Notas, faltas, históricos e backups nunca devem ser enviados para cá.

## Créditos

Fontes Jost e Atkinson Hyperlegible Next (SIL Open Font License 1.1). Leitura de PDF com pdf.js, da Mozilla (Apache License 2.0).
