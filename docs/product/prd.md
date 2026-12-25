# PRD

- Summary: requisitos REQ-001 a REQ-009 do painel de skills.
- Read when: for mudar comportamento visível ou escopo.

- Status: ready · Revisão: 3 · Fontes: pedido do usuário em 2026-12-25 (autopilot)
- Histórico: [revisões](../revisions/README.md)

## Problema

Skills instaladas globalmente ficam espalhadas por diretórios de vários agentes, com links e cópias difíceis de acompanhar.

## Público

Quem usa mais de um agente de código na mesma máquina.

## Fora de escopo

Editar conteúdo, atualizar skills instaladas, skills de plugins ou de projeto, múltiplos usuários.

## Requisitos

### REQ-001 Inventário

Listar as skills globais com descrição, origem e estado em cada agente.
Aceite: Uma skill com link, uma com cópia e uma externa aparecem classificadas corretamente.

### REQ-002 Desativar e ativar

Desativar retira a skill de todos os agentes; ativar devolve tudo como estava.
Aceite: Após ativar, links e cópias são idênticos aos anteriores; conflito impede a ativação sem perder nada.

### REQ-003 Remover

Remover é reversível.
Aceite: O item aparece na lixeira e é restaurável; o destino de um link externo nunca é tocado.

### REQ-004 Adicionar de Git

Instalar skills escolhidas de um repositório Git, com prévia.
Aceite: Skill com symlink ou nome já instalado é bloqueada.

### REQ-005 Symlinks por agente

Criar, remover, reparar e adotar; cadastrar agentes.
Aceite: Cópia divergente só é substituída após confirmação.

### REQ-006 Golden source

Escolher qual diretório guarda o conteúdo real.
Aceite: Há prévia; conflito bloqueia; todos os agentes seguem enxergando as skills.

### REQ-007 Editar no VS Code

Abrir o diretório da skill no editor.
Aceite: O caminho é resolvido pelo servidor, nunca enviado pelo cliente.

### REQ-008 Sem edição de conteúdo

O painel não altera o conteúdo de skills.
Aceite: SKILL.md é exibido somente leitura.

### REQ-009 Segurança local

Só a própria máquina (e a tailnet, se ativa) opera o painel; nada é apagado.
Aceite: Host, Origin e header inválidos recebem 403.

### REQ-010 Visibilidade nativa

Mostrar quais agentes enxergam cada skill sem link, porque leem outro diretório (`.agents`, `.claude`), com essa indicação em cada linha da lista, e não tratar isso como pendência.
Aceite: um agente que lê `.agents` não aparece como "sem link"; "Ligar faltantes" não cria link redundante; cópia duplicada continua visível como pendência.

## Métricas e prazos

Nenhum definido pelo usuário.
