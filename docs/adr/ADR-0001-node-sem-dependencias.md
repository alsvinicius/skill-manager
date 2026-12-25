# ADR-0001 — Node sem dependências e interface sem build

- Summary: Usar `node:http` e módulos nativos; HTML/CSS/JS servidos direto.
- Read when: a decisão limitar o trabalho.

- Status: accepted · Date: 2026-12-25
- Decided by: [autodecision](../autodecisions/AUTO-0001.md)
- Sources: REQ-001 ([PRD](../product/prd.md)) · [Índice](README.md)

## Decision
Usar `node:http` e módulos nativos; HTML/CSS/JS servidos direto.

## Alternatives considered
Framework web com build (mais peças para uma ferramenta local); app desktop (empacotamento).

## Consequences
Instalação trivial; a interface cresce sem componentes prontos.
