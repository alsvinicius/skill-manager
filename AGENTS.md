# AGENTS.md

## Mapa

- `src/`: `scan` (leitura), `ops` (mutações), `golden` (troca de fonte), `git` (instalação), `server` (HTTP), `config`, `fsx` (journal com rollback).
- `public/`: interface sem build. `test/`: `node:test` com `HOME` temporário.
- `data/local/`: dados pessoais; nunca versionar nem citar conteúdo.

## Comandos

`make check`, `make start`, `make stop`, `make dev`.

## Regras

- Nunca apagar conteúdo de skill; mover para `data/local/{disabled,trash}` (ADR-0003).
- Toda mutação de arquivo passa por `transaction()`.
- Teste com `SKILL_MANAGER_HOME` temporário, nunca no `HOME` real.
- Texto vindo de skills entra no DOM só como texto.
- Regras de código: [code style](docs/engineering/code-style.md).

## Product workflow (`product-dev-workflow`)

<!-- Curto e durável. Não copiar requisitos aqui. -->

Toda mudança passa pelo fluxo de produto e atualiza os artefatos na mesma alteração.

- Fontes: [PRD](docs/product/prd.md) · [domínio](docs/domain/domain-model.md) · [jornadas](docs/product/user-journeys.md) · [definição técnica](docs/engineering/technical-definition.md) · [plano](docs/planning/implementation-plan.md) · [estado](docs/product/workflow-state.md) · [ADRs](docs/adr/README.md) · [revisões](docs/revisions/README.md) · [docs](docs/README.md)
- Leia progressivamente: mapa, índice da pasta, cabeçalho, uma seção por ID. Status de tarefa em `docs/planning/task-status.json`.
- Antes de mudar, ligue o trabalho a `REQ`, `JRN`, `DEC` e `TASK`; se nenhum servir, atualize os artefatos primeiro.
- Depois, atualize artefatos, ADRs, Diátaxis, estado e a entrada em `docs/revisions/`.
- Exceção: só quando o usuário disser explicitamente; avise que os artefatos ficaram desatualizados.
- Se o repositório mudou fora do fluxo, rode `/reconcile`.
- Autopilot: o campo `Autopilot` do estado decide se o agente pode decidir sem perguntar; cada decisão vira um arquivo em `docs/autodecisions/`.
