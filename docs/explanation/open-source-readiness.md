# Prontidão para open source

- Summary: estado após a licença MIT, o repositório Git e a limpeza do versionamento; o que ainda falta.
- Read when: antes de publicar, distribuir ou aceitar contribuições de outras pessoas.

Classificação: **pronto com condições**. O projeto é usado localmente e não há hospedagem.

## Concluído

- Licença MIT em `LICENSE`, com o nome "Vini" já usado nas cópias de `.agents/skills/`.
- Repositório Git criado com `git init`, sem commit ([AUTO-0016](../autodecisions/AUTO-0016.md)).
- Visual do painel substituído pela paleta e tipografia do app de memória do autor. Fontes Outfit e Hanken Grotesk sob SIL OFL, com textos em `licenses/`.
- Portal (`docs/portal/`) sem CSS do instrument-design: base neutra em `portal-base.css` ([AUTO-0019](../autodecisions/AUTO-0019.md)).
- Entradas pessoais removidas do catálogo e da documentação.
- Contribuição em [CONTRIBUTING.md](../../CONTRIBUTING.md) e segurança em [SECURITY.md](../../SECURITY.md).
- `data/local/` fora do versionamento; um clone limpo passa `make check`.

## Pendências

- Antes do primeiro commit, revisar `git status` e confirmar que nenhum arquivo pessoal entrou.
- Não há histórico de commits a auditar; se o repositório for publicado com histórico, revisar os commits antes.
- npm: não há plano de publicação. `"private": true` no `package.json` foi mantido.
