# Primeiro uso

- Summary: subir o painel com um HOME de teste e desativar uma skill.
- Read when: for a primeira vez.

1. Crie um ambiente isolado:
   ```sh
   export SKILL_MANAGER_HOME=$(mktemp -d) SKILL_MANAGER_DATA=$(mktemp -d)
   mkdir -p $SKILL_MANAGER_HOME/.agents/skills/ola
   printf -- '---\nname: ola\ndescription: exemplo\n---\n' > $SKILL_MANAGER_HOME/.agents/skills/ola/SKILL.md
   ```
2. Rode `make dev` e abra http://127.0.0.1:30040.
3. Clique em **Desativar**, depois em **Ativar**. A skill passa a aparecer como desativada e depois volta a ficar ativa.
