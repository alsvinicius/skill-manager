# ADR-0005 — Proteções da API local

- Summary: Bind em 127.0.0.1, Host exato, Origin exato, header próprio, CSP restrita; MagicDNS opcional.
- Read when: a decisão limitar o trabalho.

- Status: accepted · Date: 2026-12-25
- Decided by: [autodecision](../autodecisions/AUTO-0006.md)
- Sources: REQ-009 ([PRD](../product/prd.md)) · [Índice](README.md)

## Decision
Bind em 127.0.0.1, Host exato, Origin exato, header próprio, CSP restrita; MagicDNS opcional.

## Alternatives considered
Sem proteção (CSRF e rebinding); login (desproporcional para uso pessoal).

## Consequences
Processos locais e aparelhos da tailnet podem operar o painel.
