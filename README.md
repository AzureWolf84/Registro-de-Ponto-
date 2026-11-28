# Registro de Ponto · Terminal XXXIX

Aplicativo pessoal de registro de ponto com foto, justificativas, banco de horas, relatórios e backup. Funciona offline como PWA. Todos os dados ficam no aparelho.

## Publicar no GitHub Pages

1. Crie um repositório público no GitHub (ex.: `ponto`).
2. Envie todo o conteúdo da pasta `ponto/` para a raiz do repositório (todos os arquivos ficam na raiz, sem pastas).
3. Em **Settings > Pages**, escolha a branch `main` e a pasta `/ (root)`.
4. Acesse o endereço gerado (`https://SEU-USUARIO.github.io/ponto/`).

O GitHub Pages usa HTTPS, exigido pelo service worker.

## Instalar no celular

- **Android (Chrome):** menu > "Instalar app" ou "Adicionar à tela inicial".
- **iPhone (Safari):** botão Compartilhar > "Adicionar à Tela de Início". Lembretes de notificação exigem iOS 16.4 ou superior e o app aberto pela tela inicial.

Abra o app pelo menos uma vez com internet. Depois disso ele funciona sem conexão.

## Backup

Faça backup pelo menu **Relatórios e backup** no Início, pelo menos a cada 30 dias. O arquivo `.json` contém tudo: batidas, fotos, lançamentos, anexos, justificativas e configurações. Guarde-o em local seguro. Limpar os dados do navegador apaga os registros.

## Atualizações

A versão mais recente é carregada sempre que houver internet. Ao publicar uma nova versão, aumente o número em `CACHE` dentro de `sw.js` (ex.: `ponto-v7`) para forçar a atualização.
