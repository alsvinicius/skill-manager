# ADR-0003 — Desativar e remover movem para um stash

- Summary: Mover entradas para `data/local/disabled` ou `trash`, registrando como recriar links.
- Read when: a decisão limitar o trabalho.

- Status: accepted · Date: 2026-12-25
- Decided by: [autodecision](../autodecisions/AUTO-0002.md)
- Sources: REQ-002, REQ-003 ([PRD](../product/prd.md)) · [Índice](README.md)

## Decision
Mover entradas para `data/local/disabled` ou `trash`, registrando como recriar links.

## Alternatives considered
Flag por agente (`skillOverrides` vale só para um agente); renomear no lugar; apagar.

## Consequences
Reversível e igual para todos os agentes; o stash cresce e não há "esvaziar".
