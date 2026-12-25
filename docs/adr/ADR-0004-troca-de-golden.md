# ADR-0004 — Troca de golden com prévia e rollback

- Summary: Mover o conteúdo, deixar symlinks no diretório antigo, bloquear se houver conflito.
- Read when: a decisão limitar o trabalho.

- Status: accepted · Date: 2026-12-25
- Decided by: [autodecision](../autodecisions/AUTO-0004.md)
- Sources: REQ-006 ([PRD](../product/prd.md)) · [Índice](README.md)

## Decision
Mover o conteúdo, deixar symlinks no diretório antigo, bloquear se houver conflito.

## Alternatives considered
Só mudar a configuração (mentiria sobre onde está o conteúdo); resolver conflitos automaticamente (perda de dados).

## Consequences
Rollback cobre erros capturados, não o encerramento do processo no meio.
