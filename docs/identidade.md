# Identidade visual da GAIA

Referência de projeto. Não aparece no site.

| Cor    | Valor   | Uso                             |
| ------ | ------- | ------------------------------- |
| Mata   | #174A32 | Menu, logo e destaque principal |
| Folha  | #6A9A6C | Folhas e situação normal        |
| Broto  | #DCEBC6 | Áreas que pedem ação            |
| Ipê    | #D9A21B | Acento e atenção                |
| Urucum | #A83C1C | Só para risco                   |
| Casca  | #6D472B | Madeira do logo                 |

**Tipografia:** Jost nos títulos (52 a 17 px) e Atkinson Hyperlegible Next no texto (16 e 14 px).

**Hierarquia:** principal em verde cheio, uma por tela no máximo; ação em verde claro; consulta em contorno.

**Forma:** dois cantos opostos arredondados, como uma folha. Sem sombras.

**Movimento:** tudo cresce a partir da base. O vento é leve e só o mouse causa movimentos maiores.

**Limite:** madeira só no logo, na placa do rodapé e no PARABÉNS da comemoração. Plantas no logo, no menu e nas bordas, nunca atrás de números ou textos longos.

**Rodapé:** gramado com a assinatura cortada na grama (letras claras e curtas, em volta grama alta) e uma placa de madeira com o link.

## Dourado de formatura

Quando o curso fecha 100%, PARABÉNS cresce em madeira, folhas caem e se juntam no chão, e o verde vira ouro. A página doura quando a pessoa fecha a comemoração. Só mudam as cores de identidade: "normal" continua verde, para não se confundir com o amarelo de "atenção". As cores estão em `src/estilos/festa.css`. Não use transição em `*` nem em partes de SVG: são milhares de elementos e a tela trava. Para ver sem concluir o curso, abra a GAIA com `#parabens` no fim do endereço.

## Cores para daltonismo

Uma única paleta para todos os tipos e graus, com tema claro e escuro. Só mudam as cores que carregam significado.

| Situação | Claro   | Escuro  | Forma     |
| -------- | ------- | ------- | --------- |
| Normal   | #2B7BBA | #5AA9E6 | folha     |
| Atenção  | #D99A00 | #FFD34D | triângulo |
| Risco    | #7A1F3D | #E0567A | xis       |

As cores foram escolhidas simulando protanopia, deuteranopia e tritanopia completas (modelo de Machado, 2009). Toda situação também vem escrita.
