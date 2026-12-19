# Terminal XXXIX — Registro de ponto (v2.0)

Aplicativo pessoal de registro de ponto, em PWA offline, para uso no celular.

## Publicação no GitHub Pages
1. Envie todos os arquivos desta pasta para a raiz do repositório (sem subpastas).
2. Em Settings → Pages, escolha a branch principal e a pasta `/ (root)`.
3. Abra o endereço publicado no celular e instale o app pelo menu do navegador.

## Recursos da versão 2.0
- Batidas com foto, horário manual com justificativa e câmera ao vivo (com flash e níveis de qualidade).
- Jornada e intervalo com data de vigência, dobras, banco de horas com prazo e saldo negativo.
- Motivos obrigatórios para saída após 10 horas e entrada antes das 07:50.
- Painel mensal com alertas e dois gráficos (horas por dia e saldo acumulado).
- Calendário mensal, lançamentos, justificativas e batidas faltantes com comprovação.
- Relatórios em tela, PDF (impressão), CSV e Excel (.xlsx, uma aba por mês com totais).
- Backup completo com fotos e verificação de integridade (SHA-256).
- Modo escuro acompanhando o modo do celular; atalho "Bater ponto" ao segurar o ícone (Android).

## Privacidade
Os dados e as fotos ficam somente neste aparelho. Nenhuma informação é enviada a servidores.
Faça backup regularmente pela tela de Relatórios e backup.

## Limitações conhecidas
- Notificações e alarmes dependem do navegador e não tocam com o app totalmente fechado.
- No iPhone não há controle de flash nem vibração pelo navegador, e o atalho do ícone não é suportado.

## Versões

Cada publicação usa `scripts/publicar.sh X.Y.Z "resumo"`. O script grava a versão em `index.html` (`VERSAO_APP`), `sw.js` (cache `ponto-vX.Y.Z`) e no topo do `CHANGELOG.md`, roda `scripts/checar.mjs` (sintaxe, versões consistentes e testes das regras), faz o commit, cria a tag `vX.Y.Z` e envia. Se a checagem falhar, nada é publicado e os arquivos são restaurados. Testes das regras: `node --test tests/`.
