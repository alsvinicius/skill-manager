# Configuração

- Summary: variáveis, arquivos e diretórios de agentes.
- Read when: precisar de um valor exato.

| Variável | Padrão | Uso |
|---|---|---|
| `WEB_PORT` | 30040 | porta |
| `SKILL_MANAGER_HOME` | `$HOME` | raiz dos diretórios de agentes |
| `SKILL_MANAGER_DATA` | `data/local` | estado e stash |
| `SKILL_MANAGER_TAILNET` | ativo | `off` recusa o nome MagicDNS |

Arquivos em `data/local`: `settings.json` (golden, editor, agentes extras), `disabled.json`, `trash.json`, `origins.json`.

Diretórios conhecidos (convenção assumida; confira na documentação de cada agente): `.agents`, `.claude`, `.codex`, `.config/opencode`, `.gemini`, `.gemini/antigravity`, `.copilot`, `.cursor`, `.kiro`, `.openhands`, `.commandcode`, `.kimi-code`, cada um com `/skills`.

Editores aceitos: `code`, `code-insiders`, `codium`, `cursor`. O catálogo inclui também `.gemini/config/skills`. Vários agentes leem `.agents/skills` sozinhos: veja [diretórios nativos](native-directories.md).
