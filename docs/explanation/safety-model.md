# Por que nada é apagado

- Summary: o modelo de golden source, stash e proteções.
- Read when: quiser entender o desenho.

Skills são instruções que agentes seguem, e várias são links para repositórios que você mantém. Por isso o painel nunca apaga: move, registra como desfazer e, em caso de erro, desfaz os passos já feitos. A golden source é onde o conteúdo vive; os demais diretórios apontam para ela. Cópias são mostradas como pendência porque envelhecem em silêncio.

A API muda arquivos, então recusa hosts desconhecidos (DNS rebinding), origens estranhas e requisições sem o header próprio (CSRF). Instalar código de terceiros continua sendo uma decisão sua: leia antes.
