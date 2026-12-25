# Definição técnica

- Summary: Node sem dependências, estado no filesystem, API JSON local.
- Read when: for mudar arquitetura.

- Status: ready · Revisão: 2 · Fontes: [PRD r1](../product/prd.md), [jornadas r1](../product/user-journeys.md)
- Histórico: [revisões](../revisions/README.md)

## Componentes
Navegador (HTML/CSS/JS) → `server.mjs` → `scan` / `ops` / `golden` / `git` → filesystem, `git` e editor. Diagrama: [architecture.drawio](../diagrams/architecture.drawio).

## Decisões
Cada DEC é um [ADR](../adr/README.md).

## Dados
O filesystem é a fonte de verdade; `data/local/*.json` guarda só o que não é derivável.

## Visibilidade
O catálogo declara os diretórios que cada agente lê; o scan calcula `seen` por skill ([ADR-0008](../adr/ADR-0008-leitores-nativos.md)).

## Testes
Testes junto do código (sem TDD), sempre em `HOME` temporário.

## Enforcement
Ponto de entrada único: `make check`. Sem hooks ou CI enquanto não houver repositório Git.

## Segurança
Ativos: conteúdo das skills (instruções que agentes executam). Riscos: CSRF, DNS rebinding, repositório malicioso, traversal. Mitigações em [ADR-0005](../adr/ADR-0005-protecao-http.md) e [ADR-0006](../adr/ADR-0006-instalacao-git.md).

## Observabilidade, desempenho, custos
Sem requisito. Log em `data/local/server.log`. Sem custos.
