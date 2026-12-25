# Diretórios nativos

- Summary: que diretórios globais cada agente lê sozinho, e como isso foi conferido em 2026-12-25.
- Read when: um agente parecer ver (ou não ver) uma skill, ou ao atualizar o catálogo.

| Agente | Lê além do próprio | Como foi conferido |
|---|---|---|
| Codex | `.agents` | `codex debug prompt-input` (0.166.0) |
| Copilot | `.agents` | `copilot skill --help` |
| Gemini CLI | `.agents` | `gemini skills list` (0.46.0) |
| OpenCode | `.agents`, `.claude` | [documentação](https://opencode.ai/docs/skills.md) |
| Cursor | `.agents`, `.claude`, `.codex` | [documentação](https://cursor.com/docs/skills.md), hoje com o nome Grok Build |
| Antigravity | `.agents` | [documentação](https://antigravity.google/docs/customization-discovery) |
| OpenHands | `.agents` | [documentação](https://docs.openhands.dev/overview/skills/adding), via resumo de busca |
| Command Code | `.agents` | [documentação](https://commandcode.ai/docs/skills), via resumo de busca |
| Kimi Code | `.agents` | [documentação](https://www.kimi.com/code/docs/en/kimi-code-cli/customization/skills.html), via resumo de busca |
| Kiro | nada por padrão; `.agents` a partir da CLI 3.7.1 | [documentação](https://kiro.dev/docs/skills/) |
| Claude Code | nada | conhecimento prévio e relatos de terceiros |

A leitura de `.agents` pode ser ligada ou desligada por agente em **Agentes e golden**. Agentes adicionados por você começam sem leitura nativa. Quando há duas versões de uma skill, qual vence depende do agente.
