# Modelo de domínio

- Summary: linguagem ubíqua e contexto único do painel.
- Read when: precisar nomear conceitos.

- Status: ready · Revisão: 2 · Fontes: [PRD r1](../product/prd.md)
- Histórico: [revisões](../revisions/README.md)

## Linguagem
- **Skill**: diretório com `SKILL.md`, identificado pelo nome da pasta.
- **Agente**: ferramenta com um diretório de skills.
- **Golden source**: o diretório de agente que guarda o conteúdo real.
- **Entrada**: o item com o nome da skill dentro de um diretório de agente.
- **Externa**: entrada da golden que é link para fora (ex.: um repositório seu).
- **Cópia**: pasta real num agente que não é a golden. **Fonte**: pasta para a qual a golden aponta.
- **Órfã**: existe em algum agente, mas não na golden.
- **Leitor nativo**: agente que carrega um diretório além do próprio. A skill é **vista** ali sem entrada própria; uma entrada própria nele é redundante (link) ou duplicada (cópia).
- **Stash**: onde ficam desativadas e removidas.

## Contexto
Um único contexto delimitado (Gestão de skills). Git e o editor são sistemas externos.

## Invariantes
Conteúdo nunca é apagado; uma skill desativada não é visível a nenhum agente conhecido.
