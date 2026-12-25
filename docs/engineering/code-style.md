# Code style

- Summary: regras STY do JavaScript do projeto.
- Read when: for escrever ou revisar código.

- Status: ready · Revisão: 1 · Fontes: [ADR-0007](../adr/ADR-0007-code-style.md)
- Histórico: [revisões](../revisions/README.md)

- STY-001: ESM, imports `node:`; zero dependências de runtime. (revisão)
- STY-002: 2 espaços, aspas simples, ponto e vírgula. (revisão)
- STY-003: sintaxe válida em todo arquivo (`make check`).
- STY-004: mutações de arquivo só via `transaction()`. (revisão)
- STY-005: nada de `innerHTML` com dados. (revisão)

Linter e formatador não foram adotados; só a STY-003 é verificada por programa.
