# Changelog

## v2.17.2 — 2026-12-30

Viagens: os textos passam a dizer Trabalho no lugar de Terminal.

## v2.17.1 — 2026-12-30

Ajuste interno: textos e testes sem nome de empresa.

## v2.17.0 — 2026-12-27

Sincronização opcional entre aparelhos pelo Azure Den: batidas, lançamentos, justificativas e viagens vão cifrados, sem fotos e sem anexos. O que chega só entra depois de revisado, com as mesmas travas da mesclagem de backup.

## v2.16.0 — 2026-12-26

Batidas de hoje, saída prevista e banco de horas podem aparecer no Azure Den, só com a sua permissão dada lá. O resumo fica neste navegador; nada sai do aparelho.

## v2.15.0 — 2026-12-26

- Banco de horas calculado pela mesma regra do cartão de ponto da empresa: até 10 min por marcação não conta, no máximo 60 min por dia vão para o banco e o restante é hora extra. Intervalo menor que o previsto vira crédito. Os totais dos meses anteriores são recalculados.
- Fechamento mensal: opção Acertos pelo cartão da empresa, que lê um arquivo de acertos, mostra cada mudança antes de gravar e cria uma cópia de segurança.

## v2.14.0 — 2026-12-26

- Fechamento e relatório anual em Excel com painel, cartões, gráficos nativos, logotipo e impressão em A4. Dias úteis sem registro aparecem na tabela.
- CSV mais claro: datas brasileiras, dia da semana e uma observação por linha.

## v2.13.0 — 2026-12-26

- Análise: resumo escrito do ciclo com comparação ao anterior, painel do ano e viagens (tempo médio e km).

## v2.12.0 — 2026-12-25

- Selo semanal: código enviado ao próprio e-mail, com data confirmada por terceiro, e tela para conferir selos e cartões.
- Agenda e férias: períodos sem jornada, importação de .ics e envio de vencimentos do banco para a Google Agenda.
- Celular e PC: envio parcial entre aparelhos, com mesclagem.
- Avisos por voz, relatório com capa e gráficos, demonstração com dados fictícios e versão para computador.
- Gráficos do painel corrigidos para o ciclo de 21 a 20. Ícones mais leves e checagem automática no GitHub.

## v2.11.0 — 2026-12-25

- Fechamento mensal: botão "Enviar fechamento" gera um arquivo leve do ciclo (horários, totais, justificativas e alertas, sem fotos, anexos, relatos nem viagens) para enviar ao Drive.

## v2.10.1 — 2026-12-24

- Telas de detalhe (dia no calendário e dia atípico) em ordem cronológica: viagens e batidas intercaladas; orientações por data e hora.

## v2.10.0 — 2026-12-24

- Justificativa "Feriado": nome do feriado digitado (sem anexo), marca no calendário e no relatório, dia sem pendência.
- Viagens e batidas intercaladas na ordem cronológica do dia.

## v2.9.0 — 2026-12-24

Ícone novo, com cantos transparentes e sem o nome do terminal, e tela de abertura ajustada. Tic-tac curto ao abrir o aplicativo.

## v2.8.0 — 2026-12-24

Viagens: escolher à mão entre as viagens salvas na Garagem, com replay antes de incluir. Textos se ajustam quando o celular amplia a fonte. Backup direto ao Drive ou OneDrive pela tela de compartilhar (arquivo .txt), sem salvar no aparelho.

## v2.7.0 — 2026-12-24

Viagens casa e terminal lidas da Garagem da Família: ida e volta junto das batidas, tela Viagens e replay com mapa fixo guardado no aparelho, sem servidor externo. A atualização do app não apaga mais o cache dos outros aplicativos.

## v2.6.0 — 2026-12-24

Dia atípico: registra expediente mudado pela empresa (dispensa antecipada, entrada postergada, dia inteiro), orientações recebidas, documentos, débito correto no banco de horas, relato em PDF e marca no calendário. O app busca a versão nova já na primeira abertura com internet.

## v2.5.2 — 2026-12-21

Calendário: período do ponto em destaque, selo de mês atual e blocos separados por mês do calendário, com cores distintas.

## v2.5.1 — 2026-12-21

Imagem de cada batida com layout próprio: foto grande, hora em destaque, tipo, data e resumo das batidas do dia.

## v2.5.0 — 2026-12-21

Compartilhar foto do cartão a cada batida registrada, com opção para desligar em Início > Compartilhar foto da batida.

## v2.4.0 — 2026-12-20

- Regra do ponto mensal: o ciclo vai do dia 21 do mês anterior ao dia 20 do mês de referência (ciclo de dezembro = 21/11 a 20/12; o salário de janeiro refere-se a esse ciclo).
- Painel, Registros, Calendário, banco de horas, fechamento, relatórios, exportações e valor em R$ passam a usar o ciclo; cada tela mostra o período (dd/mm a dd/mm).
- Calendário começa no dia 21 e marca a virada de mês.
- Vencimento do banco de horas passa a contar pelos ciclos (usar até o dia 20).
- Atenção: fechamentos feitos antes desta versão foram gravados por mês-calendário e passam a valer para o ciclo de mesmo nome.

## v2.3.1 — 2026-12-20

- Calendário com imagem de fundo própria.
- Demais telas com nova imagem de fundo.
- Nome do app passa a ser Registro de Ponto (cabeçalho, abertura, título, manifesto e cartão); removida a marca do terminal.
- Título completo na tela de abertura.

## v2.3.0 — 2026-12-20

Doze funções novas: saída prevista em tempo real, projeção e vencimentos do banco, feriados automáticos, trava de batida duplicada, cópia fora do navegador, fechamento mensal com conferência, alarme dinâmico de saída, batida por posto (NFC/QR), livro encadeado por hash com verificação de integridade, pacote de prova (ZIP), valor em R$ das horas e mesclagem de backups entre aparelhos. Banco de dados v8. Regras de negócio inalteradas.

## v2.1.1 — 2026-12-20

Contornos neon azuis reforçados e fundo do porto visível em todas as telas, fiéis às artes conceituais. Regras de negócio e dados inalterados.

## v2.1.0 — 2026-12-19

Reformulação visual completa (identidade, Início, Registros, Relatórios e backup, Calendário, Alarmes, Lançamentos, Justificativas, Jornada e Painel), som de alarme configurável e controle de versões automatizado. Regras de negócio e dados inalterados.

## v2.0.0 — base anterior

Versão inicial do app, antes do controle de versões. Data não registrada.

