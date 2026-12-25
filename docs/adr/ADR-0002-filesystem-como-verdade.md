# ADR-0002 — Filesystem como fonte de verdade

- Summary: Ler o estado dos diretórios a cada consulta; persistir só configuração, stash e origem.
- Read when: a decisão limitar o trabalho.

- Status: accepted · Date: 2026-12-25
- Decided by: [autodecision](../autodecisions/AUTO-0005.md)
- Sources: REQ-001 ([PRD](../product/prd.md)) · [Índice](README.md)

## Decision
Ler o estado dos diretórios a cada consulta; persistir só configuração, stash e origem.

## Alternatives considered
Banco de dados espelhando os diretórios (divergiria de mudanças externas).

## Consequences
Mudanças feitas por fora aparecem no próximo refresh.
