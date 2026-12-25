# API HTTP

- Summary: rotas e ações.
- Read when: for integrar ou depurar.

- `GET /api/state`, `GET /api/skill?name=&enabled=`.
- `POST /api/action` com header `x-skill-manager: 1` e JSON `{action, ...}`: `disable`, `enable`, `remove`, `restore`, `link`, `unlink`, `linkMissing`, `adopt`, `goldenPlan`, `goldenApply`, `addAgent`, `removeAgent`, `setEditor`, `setReadsShared`, `open`, `gitInspect`, `gitInstall`.
- Erros esperados: 409 com `{error}`; origem ou host inválidos: 403.
