# Contribuindo

Este projeto é usado localmente. Não há hospedagem, issues públicas nem pull requests: as mudanças chegam por branch local, patch ou cópia do repositório.

## Preparar

1. Instale Node.js 22+, `git` e `make`. Não há dependências npm.
2. `make check` roda os testes e a checagem de sintaxe. `make dev` sobe o servidor com recarga.
3. Para testar sem tocar nas suas skills, use diretórios temporários:
   `SKILL_MANAGER_HOME=$(mktemp -d) SKILL_MANAGER_DATA=$(mktemp -d) make dev`.

## Antes de alterar

- Mudança de comportamento segue o fluxo de produto descrito em [AGENTS.md](AGENTS.md): ligue o trabalho a `REQ`, `JRN`, `DEC` ou `TASK` e atualize os artefatos na mesma mudança.
- Estilo de código: [docs/engineering/code-style.md](docs/engineering/code-style.md).
- Toda mutação de arquivo passa por `transaction()`, e os testes usam `SKILL_MANAGER_HOME` temporário.

## Ao terminar

- `make check` passa, com teste para a mudança de comportamento.
- A documentação afetada em `docs/` está atualizada (tutorial, how-to, referência ou explicação, conforme o caso).
- Uma entrada nova em `docs/revisions/` descreve a mudança.
- A checagem de artefatos passa: `python3 .agents/skills/product-dev-workflow/assets/scripts/check-artifacts.py --root .`.

## Privacidade

- Não inclua nome, caminho, e-mail ou conteúdo de skill pessoal em código, testes, docs ou commits.
- Nunca versione `data/local/`; o `.gitignore` já o exclui, exceto o `README.md`.

## Problemas

- Falhas de segurança: siga [SECURITY.md](SECURITY.md).
- Outros problemas: relate ao mantenedor pelo canal combinado com você. Não abra issue pública.
