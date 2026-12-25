# Skill Manager

Painel local para gerenciar as skills de agentes instaladas globalmente (`~/.agents/skills`, `~/.claude/skills` e equivalentes). Não edita skills: organiza os arquivos e abre o diretório no seu editor.

## O que faz

- Lista as skills e o estado de cada uma por agente.
- Desativa, reativa, remove e restaura. Nada é apagado.
- Instala skills de um repositório Git, com prévia antes de copiar.
- Cria, remove e repara symlinks; aceita agentes adicionais.
- Mostra quem já vê cada skill sem link, por ler `.agents` ou `.claude` sozinho.
- Troca a golden source (o diretório que guarda o conteúdo real), com prévia.
- Abre a skill no VS Code.

## Começar

Requisitos: Linux, Node.js 22 ou superior, `git`, `make`. Sem dependências npm.

```sh
make start   # http://127.0.0.1:30040
make stop
make check   # testes e checagem de sintaxe
```

## Dados e segurança

Estado pessoal fica em `data/local/` (fora do Git), inclusive o conteúdo das skills desativadas e removidas. O servidor escuta só em `127.0.0.1`; se o Tailscale estiver ativo, também aceita o nome MagicDNS desta máquina (para o proxy HTTPS). Quem alcança o painel pode instalar e remover skills: para desligar o acesso pela tailnet, use `SKILL_MANAGER_TAILNET=off`.

## Documentação

Comece em [docs/README.md](docs/README.md). Para contribuir, [CONTRIBUTING.md](CONTRIBUTING.md); para falhas de segurança, [SECURITY.md](SECURITY.md).

## Licença

MIT, no arquivo [LICENSE](LICENSE). As fontes Outfit e Hanken Grotesk, em `public/`, são da SIL Open Font License; os textos estão em [licenses/](licenses/). Pendências de publicação em [docs/explanation/open-source-readiness.md](docs/explanation/open-source-readiness.md).

## Limites conhecidos

- Skills de plugins do Claude, skills sincronizadas pelo claude.ai, skills de sistema do Codex e skills de projeto não aparecem.
- Não atualiza skills já instaladas.
- Testado em Linux.
