# CRV-0001 — Revisão do MVP

- Summary: achados da autorrevisão; nenhum blocker ou major aberto.
- Read when: for avaliar riscos restantes.

- Data: 2026-12-25 · Revisor: agente principal (sem harness; não é revisão independente) · Escopo: TASK-001 a TASK-006

| Severidade | Achado | Situação |
|---|---|---|
| major | Pasta apontada pela golden era tratada como cópia; "criar link" a moveria para a lixeira | corrigido, com teste |
| major | SKILL.md e editor de skill desativada usavam o caminho antigo | corrigido, com teste |
| minor | Link quebrado órfão oferecia "trazer para a golden" | corrigido |
| minor | Mensagem de status deslocava a lista (clique errado) | corrigido |
| minor | Processo morto no meio de uma operação deixa itens no stash sem registro (recuperáveis à mão) | aberto |
| minor | Na troca de golden, os JSONs não participam do rollback | aberto |
| minor | Symlinks relativos *dentro* de uma skill podem quebrar ao mudar de diretório | aberto |
