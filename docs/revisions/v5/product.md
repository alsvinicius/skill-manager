# v5 — Produto

- Summary: o seletor de tema (Claro, Escuro, Auto) passa a aparecer também no celular, na barra inferior; o projeto é publicado em repositório público.
- Read when: entender por que o seletor existe em duas posições ou onde o código está publicado.

## Motivação
O seletor estava oculto no celular, onde a barra inferior é a navegação. Quem usa o celular ficava preso ao modo Auto.

## Artefatos alterados
- Interface: `public/app.css` (seletor acima das abas em telas até 760 px), `public/index.html`, `public/app.js`.
- Publicação: repositório `alsvinicius/skill-manager` (público), branch `main`.
- Estado: `docs/product/workflow-state.md`.

## Impacto
- Nenhum requisito muda. O seletor não altera nada no disco.
- O repositório público contém o histórico completo do projeto; nenhum dado de `data/local/` é publicado.

## Decisões
- Pelo que foi pedido, o seletor fica na barra inferior, em largura total, acima das abas.
