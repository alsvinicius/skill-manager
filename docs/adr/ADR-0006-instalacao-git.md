# ADR-0006 — Instalação por clone raso e cópia

- Summary: Clonar em `data/local/tmp`, listar `SKILL.md`, recusar symlinks, copiar só o selecionado.
- Read when: a decisão limitar o trabalho.

- Status: accepted · Date: 2026-12-25
- Decided by: [autodecision](../autodecisions/AUTO-0008.md)
- Sources: REQ-004 ([PRD](../product/prd.md)) · [Índice](README.md)

## Decision
Clonar em `data/local/tmp`, listar `SKILL.md`, recusar symlinks, copiar só o selecionado.

## Alternatives considered
`npx skills` (dependência externa); submódulos ou link para o clone (atualização implícita de instruções).

## Consequences
Não há atualização automática.
