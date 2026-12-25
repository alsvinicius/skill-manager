# Segurança

## Escopo

O Skill Manager é uma ferramenta local. Ele:

- lê e altera arquivos dentro do seu diretório pessoal: skills, symlinks e a lixeira em `data/local/`;
- escuta em `127.0.0.1` e, se o Tailscale estiver ativo, também no nome MagicDNS desta máquina;
- clona repositórios Git que você escolhe para instalar skills;
- abre um editor instalado (`code`, `code-insiders`, `codium` ou `cursor`) no diretório de uma skill.

Não é um serviço para a internet e não tem login de usuário. Quem alcança o painel pode agir como você dentro dele. Para desligar o acesso pela rede, use `SKILL_MANAGER_TAILNET=off`.

## Proteções atuais

- Host exato (127.0.0.1 e o nome Tailscale), contra DNS rebinding.
- Origin conferido, e POST exige o cabeçalho `x-skill-manager`.
- Content-Security-Policy `default-src 'self'; frame-ancestors 'none'; base-uri 'none'`. Texto vindo de skill entra no DOM apenas como texto.
- Editor limitado à lista acima. Diretórios de agente precisam estar dentro do diretório pessoal e terminar em `/skills`.
- Clone de skill que contém symlink é bloqueado na instalação.
- O painel não apaga permanentemente: remoções vão para `data/local/trash`.

## Versões suportadas

Somente a versão atual do branch principal.

## Como relatar

Não há hospedagem nem issues públicas. Relate diretamente ao mantenedor por um canal privado combinado antes. No relato, descreva os passos para reproduzir usando `SKILL_MANAGER_HOME` temporário, e não inclua dados pessoais nem conteúdo de `data/local/`.
