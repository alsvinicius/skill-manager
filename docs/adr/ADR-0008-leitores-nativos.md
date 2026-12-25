# ADR-0008 — Visibilidade efetiva por agente

- Summary: o catálogo declara quais diretórios cada agente lê, e o scan deriva quem vê cada skill sem link.
- Read when: mexer em links, pendências ou no catálogo de agentes.
- Status: accepted · Date: 2026-12-25
- Decided by: pedido do usuário (refletir a leitura de `.agents`); detalhes em [AUTO-0012](../autodecisions/AUTO-0012.md) a [AUTO-0014](../autodecisions/AUTO-0014.md)
- Sources: REQ-010 ([PRD](../product/prd.md)) · [Índice](README.md)

## Decision
Tabela estática no catálogo (`reads`), com ajuste manual da leitura de `.agents` por agente.

## Alternatives considered
Perguntar a cada CLI a cada leitura (lento, nem todas têm o comando); tratar todo link ausente como pendência (errado para leitores nativos).

## Consequences
A tabela envelhece com as versões dos agentes; conferir em [diretórios nativos](../reference/native-directories.md).

## Evidence
Ver a mesma página.
