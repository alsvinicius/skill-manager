# Plano de implementação

- Summary: TASK-001 a TASK-008, duas fases, todas concluídas.
- Read when: for retomar ou ampliar a implementação.

- Status: ready · Revisão: 2 · Fontes: PRD r1, jornadas r1, definição técnica r1
- Histórico: [revisões](../revisions/README.md)

## Fase 1 — MVP

### TASK-001

Inventário. Fontes: REQ-001. Depende de: nada.
DoD: Testes "scan classifies links, external and copies" e "frontmatter".
Validação: `make check` e a evidência acima. Parar se exigir apagar conteúdo ou tocar no HOME real.

### TASK-002

Desativar, remover, restaurar e links. Fontes: REQ-002, REQ-003, REQ-005. Depende de: TASK-001.
DoD: Testes de disable/enable, remove, link/adopt, fonte e diretório espelhado.
Validação: `make check` e a evidência acima. Parar se exigir apagar conteúdo ou tocar no HOME real.

### TASK-003

Troca de golden source. Fontes: REQ-006. Depende de: TASK-002.
DoD: Testes de troca ida e volta e de conflito; prévia conferida no navegador.
Validação: `make check` e a evidência acima. Parar se exigir apagar conteúdo ou tocar no HOME real.

### TASK-004

Instalação via Git. Fontes: REQ-004. Depende de: TASK-002.
DoD: Testes de parsing e instalação; fluxo no navegador com repositório local.
Validação: `make check` e a evidência acima. Parar se exigir apagar conteúdo ou tocar no HOME real.

### TASK-005

Servidor, proteções e editor. Fontes: REQ-007, REQ-009. Depende de: TASK-003, TASK-004.
DoD: test/server.test.mjs (hosts, origem, editor falso).
Validação: `make check` e a evidência acima. Parar se exigir apagar conteúdo ou tocar no HOME real.

### TASK-006

Interface. Fontes: REQ-001 a REQ-008. Depende de: TASK-005.
DoD: Fluxos no Chrome em HOME de demonstração; 390 px sem estouro horizontal.
Validação: `make check` e a evidência acima. Parar se exigir apagar conteúdo ou tocar no HOME real.

### TASK-007

Documentação e preparação open source. Fontes: REQ-009. Depende de: TASK-006.
DoD: check-artifacts.py sem achados; licença pendente registrada.
Validação: `make check` e a evidência acima. Parar se exigir apagar conteúdo ou tocar no HOME real.

## Fase 2 — Visibilidade nativa

### TASK-008

Refletir leitores nativos. Fontes: REQ-010, JRN-001, ADR-0008. Depende de: TASK-006.
DoD: agentes que leem a golden não aparecem como "sem link" nem recebem link em "Ligar faltantes".
Validação: `make check` e conferência no navegador. Parar se exigir alterar links existentes sem pedido.
