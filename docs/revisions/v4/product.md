# v4 — Produto

- Summary: o visual passa a seguir o app de memória do autor; o portal perde o instrument-design; a licença vira MIT; o repositório recebe contribuição e segurança; o agente pessoal sai do catálogo.
- Read when: entender por que a interface, a licença ou o catálogo mudaram.

## Motivação
Preparar o projeto para ser usado e documentado sem depender de skills de terceiros nem de caminhos pessoais.

## Artefatos alterados
- Interface: `public/index.html`, `public/app.css`, `public/app.js`; fontes em `public/` e textos em `licenses/`.
- Catálogo: `src/config.mjs` (entrada pessoal removida).
- Documentação: `README.md`, `CONTRIBUTING.md`, `SECURITY.md`, `LICENSE`, `docs/explanation/open-source-readiness.md`, `docs/reference/native-directories.md`, `docs/reference/configuration.md`, `.agents/skills/README.md`.
- Estado: `docs/product/workflow-state.md`, `docs/autodecisions/` (AUTO-0015 a AUTO-0019).

## Impacto
- A interface segue o tema do sistema, sem seletor de tema.
- Quem tinha um agente pessoal no catálogo precisa adicioná-lo de novo em **Agentes e golden**.
- Nenhum requisito muda. O PRD continua na revisão 3.

## Decisões
Ver [AUTO-0015](../../autodecisions/AUTO-0015.md) a [AUTO-0018](../../autodecisions/AUTO-0018.md).
