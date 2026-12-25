// Generated from task-status.json by sync-task-status.py. Do not edit.
window.TASK_STATUS = {
  "schema": 1,
  "updated": "2026-12-25",
  "project": {
    "name": "Skill Manager",
    "language": "pt-BR",
    "currentStep": "/mvp concluído",
    "nextAction": "Usar o painel e escolher a licença",
    "autopilot": "on"
  },
  "tasks": [
    {
      "id": "TASK-001",
      "title": "Inventário",
      "phase": "Fase 1 — MVP",
      "status": "done",
      "evidence": "Testes \"scan classifies links, external and copies\" e \"frontmatter\".",
      "dependsOn": [],
      "plan": "implementation-plan.md#task-001",
      "updated": "2026-12-25"
    },
    {
      "id": "TASK-002",
      "title": "Desativar, remover, restaurar e links",
      "phase": "Fase 1 — MVP",
      "status": "done",
      "evidence": "Testes de disable/enable, remove, link/adopt, fonte e diretório espelhado.",
      "dependsOn": [
        "TASK-001"
      ],
      "plan": "implementation-plan.md#task-002",
      "updated": "2026-12-25"
    },
    {
      "id": "TASK-003",
      "title": "Troca de golden source",
      "phase": "Fase 1 — MVP",
      "status": "done",
      "evidence": "Testes de troca ida e volta e de conflito; prévia conferida no navegador.",
      "dependsOn": [
        "TASK-002"
      ],
      "plan": "implementation-plan.md#task-003",
      "updated": "2026-12-25"
    },
    {
      "id": "TASK-004",
      "title": "Instalação via Git",
      "phase": "Fase 1 — MVP",
      "status": "done",
      "evidence": "Testes de parsing e instalação; fluxo no navegador com repositório local.",
      "dependsOn": [
        "TASK-002"
      ],
      "plan": "implementation-plan.md#task-004",
      "updated": "2026-12-25"
    },
    {
      "id": "TASK-005",
      "title": "Servidor, proteções e editor",
      "phase": "Fase 1 — MVP",
      "status": "done",
      "evidence": "test/server.test.mjs (hosts, origem, editor falso).",
      "dependsOn": [
        "TASK-003",
        "TASK-004"
      ],
      "plan": "implementation-plan.md#task-005",
      "updated": "2026-12-25"
    },
    {
      "id": "TASK-006",
      "title": "Interface",
      "phase": "Fase 1 — MVP",
      "status": "done",
      "evidence": "Fluxos no Chrome em HOME de demonstração; 390 px sem estouro horizontal.",
      "dependsOn": [
        "TASK-005"
      ],
      "plan": "implementation-plan.md#task-006",
      "updated": "2026-12-25"
    },
    {
      "id": "TASK-007",
      "title": "Documentação e preparação open source",
      "phase": "Fase 1 — MVP",
      "status": "done",
      "evidence": "check-artifacts.py sem achados; licença pendente registrada.",
      "dependsOn": [
        "TASK-006"
      ],
      "plan": "implementation-plan.md#task-007",
      "updated": "2026-12-25"
    },
    {
      "id": "TASK-008",
      "title": "Visibilidade nativa",
      "phase": "Fase 2 — Visibilidade nativa",
      "status": "done",
      "evidence": "17 testes; conferência no navegador com dados reais, sem mutação",
      "dependsOn": [
        "TASK-006"
      ],
      "plan": "implementation-plan.md#task-008",
      "updated": "2026-12-25"
    }
  ]
};
