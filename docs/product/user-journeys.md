# Jornadas

- Summary: jornadas JRN-001 a JRN-004 e seus cenários.
- Read when: for mudar um fluxo da interface.

- Status: ready · Revisão: 2 · Fontes: [PRD r1](prd.md)
- Histórico: [revisões](../revisions/README.md)

## JRN-001 Revisar o que está instalado
REQ-001, REQ-007, REQ-008. Abre o painel, filtra pendências, lê o SKILL.md, abre no editor.
Cenário: dado um link quebrado, quando filtra "Pendências", então a skill aparece.

Cenário (REQ-010): dado OpenCode lendo `.agents`, quando abre os detalhes de uma skill, então vê "lê direto" e nenhum botão de criar link.

## JRN-002 Silenciar ou remover
REQ-002, REQ-003. Cenário: dado uma skill com link em um agente, quando desativa e reativa, então o link volta igual.

## JRN-003 Instalar
REQ-004, REQ-005. Cenário: dado um repositório com duas skills, quando escolhe uma e um agente, então só ela é copiada e ligada.

## JRN-004 Organizar fontes
REQ-005, REQ-006, REQ-009. Cenário: dado cópia divergente no destino, quando pede a troca de golden, então vê o conflito e nada muda.
