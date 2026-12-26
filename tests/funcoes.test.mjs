// Testes das funções auxiliares puras (bloco FUNC-INICIO / FUNC-FIM): saída prevista, projeção do banco,
// feriados, aviso de batida repetida e conferência do fechamento mensal.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8');
const regras = html.match(/\/\*REGRAS-INICIO\*\/([\s\S]*?)\/\*REGRAS-FIM\*\//)[1];
const func = html.match(/\/\*FUNC-INICIO\*\/([\s\S]*?)\/\*FUNC-FIM\*\//)[1];
const ctx = {};
vm.createContext(ctx);
vm.runInContext(regras + func + '\n;globalThis.T = { saidaPrevista, saidaComBanco, projetarVencimentos, pascoa, feriadosNacionais, listaFeriados, excecoesDeFeriados, comFeriados, semExcecoesAuto, avisosDeBatida, lerHM, compararFechamento, mesFechadoEm, calcularDia, addDiasISO, codigoDoSelo, textoDoSelo, lerSelo, conferirSelo, seloPendente, vencimentosDoBanco, eventoDeVencimento, linkGoogleAgenda, gerarICS, lerICS, incluirPeriodo, periodosDaConfig, dadosGraficoMes, markupSaldo, markupBarras, gerarPainel, resumoDoCiclo, textoDoCiclo, totaisDoAno, ciclosDoAno, markupAno, diasDoPeriodo, novaEntrada, verificarLivro };', ctx);
const T = ctx.T;
const puro = o => JSON.parse(JSON.stringify(o));

const cfg = { prazoBancoMeses: 6, versoes: [{ vigenteDe: '2000-01-01', intervaloMin: 60, dias: { 0: null, 1: ['08:00', '18:00'], 2: ['08:00', '18:00'], 3: ['08:00', '18:00'], 4: ['08:00', '18:00'], 5: ['08:00', '17:00'], 6: null } }] };
const b = (data, tipo, hora) => ({ id: tipo + hora, data, tipo, hora: hora + ':00' });

test('saída prevista: entrada no horário, intervalo de 60 min → 18:00', () => {
  const r = T.saidaPrevista([b('2026-12-14', 'entrada', '08:00')], cfg, '2026-12-14', 600);
  assert.equal(r.cumprirHM, '18:00'); assert.equal(r.estimado, true); assert.equal(r.diferencaNoFimOficial, 0);
  assert.equal(r.limiteSemMotivoHM, '18:00');
});
test('saída prevista: atraso de 12 min e intervalo real de 75 min', () => {
  const dia = [b('2026-12-14', 'entrada', '08:12'), b('2026-12-14', 'saida_intervalo', '12:00'), b('2026-12-14', 'retorno_intervalo', '13:15')];
  const r = T.saidaPrevista(dia, cfg, '2026-12-14', 800);
  assert.equal(r.cumprirHM, '18:27'); assert.equal(r.estimado, false); assert.equal(r.diferencaNoFimOficial, -27);
});
test('saída prevista: sexta termina às 17:00 e entrada antecipada gera crédito', () => {
  const r = T.saidaPrevista([b('2026-12-18', 'entrada', '07:50')], cfg, '2026-12-18', 480);
  assert.equal(r.cumprirHM, '16:50'); assert.equal(r.diferencaNoFimOficial, 10);
});
test('saída prevista: ainda no intervalo, usa o tempo decorrido se passar do previsto', () => {
  const dia = [b('2026-12-14', 'entrada', '08:00'), b('2026-12-14', 'saida_intervalo', '12:00')];
  assert.equal(T.saidaPrevista(dia, cfg, '2026-12-14', 12 * 60 + 30).cumprirHM, '18:00');
  assert.equal(T.saidaPrevista(dia, cfg, '2026-12-14', 13 * 60 + 20).cumprirHM, '18:20');
});
test('saída prevista: sem jornada, sem entrada ou com saída já batida → nulo', () => {
  assert.equal(T.saidaPrevista([b('2026-12-13', 'entrada', '08:00')], cfg, '2026-12-13', 600), null);
  assert.equal(T.saidaPrevista([], cfg, '2026-12-14', 600), null);
  assert.equal(T.saidaPrevista([b('2026-12-14', 'entrada', '08:00'), b('2026-12-14', 'saida', '18:00')], cfg, '2026-12-14', 600), null);
});
test('saída com banco: limitada ao saldo', () => {
  assert.equal(T.saidaComBanco(18 * 60, 90, 60).hora, '17:00');
  assert.equal(T.saidaComBanco(18 * 60, 30, 60).hora, '17:30');
  assert.equal(T.saidaComBanco(18 * 60, 0, 60), null);
  assert.equal(T.saidaComBanco(18 * 60, -20, 60), null);
});

test('páscoa: datas conhecidas', () => {
  assert.equal(T.pascoa(2024), '2024-03-31'); assert.equal(T.pascoa(2025), '2025-04-20');
  assert.equal(T.pascoa(2026), '2026-04-05'); assert.equal(T.pascoa(2027), '2027-03-28');
});
test('feriados nacionais 2026: Sexta-feira Santa, Consciência Negra, facultativos separados', () => {
  const f = puro(T.feriadosNacionais(2026));
  assert.ok(f.some(x => x.data === '2026-04-03' && x.nome === 'Sexta-feira Santa'));
  assert.ok(f.some(x => x.data === '2026-11-20'));
  assert.ok(!f.some(x => x.tipo === 'facultativo'));
  const g = puro(T.feriadosNacionais(2026, true));
  assert.ok(g.some(x => x.data === '2026-02-17' && x.tipo === 'facultativo'));   // terça de carnaval
  assert.ok(g.some(x => x.data === '2026-06-04' && x.tipo === 'facultativo'));   // Corpus Christi
  assert.ok(!T.feriadosNacionais(2023).some(x => x.data === '2023-11-20'));
});
test('feriados: desligado por padrão e respeitando a data de início', () => {
  assert.equal(T.excecoesDeFeriados(cfg, 2026, 2026).length, 0);
  const c = { ...cfg, feriados: { ativo: true, desde: '2026-12-01', extras: [{ data: '2027-01-26', nome: 'Aniversário de Santos' }] } };
  const datas = puro(T.excecoesDeFeriados(c, 2026, 2027)).map(x => x.data);
  assert.deepEqual(datas, ['2026-12-25', '2027-01-01', '2027-01-26', '2027-03-26', '2027-04-21', '2027-05-01', '2027-09-07', '2027-10-12', '2027-11-02', '2027-11-15', '2027-11-20', '2027-12-25']);
});
test('feriados: exceção manual da mesma data tem prioridade e o dia fica sem jornada', () => {
  const c = { ...cfg, feriados: { ativo: true }, excecoes: [{ data: '2026-12-25', jornada: ['08:00', '12:00'] }] };
  const m = T.comFeriados(c, 2026, 2026);
  assert.equal(m.excecoes.filter(e => e.data === '2026-12-25').length, 1);
  assert.deepEqual(puro(m.excecoes.find(e => e.data === '2026-12-25').jornada), ['08:00', '12:00']);
  const r = T.calcularDia([], m, '2026-11-02');
  assert.equal(r.prevista, false);
  assert.equal(T.comFeriados(c, 2026, 2026).excecoes.some(e => e.auto && e.data === '2026-11-02'), true);
  assert.equal(T.semExcecoesAuto(m).excecoes.length, 1);
});
test('feriado trabalhado vira hora extra (calcularDia sem jornada)', () => {
  const c = T.comFeriados({ ...cfg, feriados: { ativo: true } }, 2026, 2026);
  const dia = [b('2026-11-20', 'entrada', '08:00'), b('2026-11-20', 'saida_intervalo', '12:00'), b('2026-11-20', 'retorno_intervalo', '13:00'), b('2026-11-20', 'saida', '17:00')];
  const r = T.calcularDia(dia, c, '2026-11-20');
  assert.equal(r.prevista, false); assert.equal(r.extra, 480);
});

test('aviso: batida no mesmo minuto ou colada na anterior', () => {
  const dia = [b('2026-12-14', 'entrada', '08:00')];
  assert.equal(T.avisosDeBatida(dia, b('2026-12-14', 'saida_intervalo', '08:03')).length, 1);
  assert.equal(T.avisosDeBatida(dia, b('2026-12-14', 'saida_intervalo', '08:00')).length, 1);
  assert.equal(T.avisosDeBatida(dia, b('2026-12-14', 'saida_intervalo', '12:00')).length, 0);
  assert.equal(T.avisosDeBatida([], b('2026-12-14', 'entrada', '08:00')).length, 0);
});

test('leitura de horas digitadas', () => {
  assert.equal(T.lerHM('08:30'), 510); assert.equal(T.lerHM('8h30'), 510); assert.equal(T.lerHM('-1:15'), -75);
  assert.equal(T.lerHM('+2:00'), 120); assert.equal(T.lerHM(''), null); assert.ok(Number.isNaN(T.lerHM('abc')));
  assert.ok(Number.isNaN(T.lerHM('1:75')));
});
test('conferência do fechamento: só compara o que a empresa informou', () => {
  const app = { trabalhadoMin: 9600, extraMin: 60, bancoMin: 120, faltas: 0 };
  assert.deepEqual(puro(T.compararFechamento(app, { trabalhadoMin: 9600, extraMin: null })), []);
  const d = puro(T.compararFechamento(app, { trabalhadoMin: 9590, bancoMin: 120, faltas: 1 }));
  assert.equal(d.length, 2); assert.equal(d[0].dif, 10); assert.equal(d[1].campo, 'faltas');
});
test('mês fechado: só vale status "fechado"', () => {
  const fs_ = [{ id: '2026-11', ym: '2026-11', status: 'fechado' }, { id: '2026-10', ym: '2026-10', status: 'reaberto' }];
  /* ciclo 2026-11 = 21/10 a 20/11 */
  assert.ok(T.mesFechadoEm(fs_, '2026-11-20'));
  assert.ok(T.mesFechadoEm(fs_, '2026-10-21'));
  assert.equal(T.mesFechadoEm(fs_, '2026-11-21'), null);   // já é o ciclo 2026-12
  assert.equal(T.mesFechadoEm(fs_, '2026-10-20'), null);   // ciclo 2026-10 está reaberto
});

test('projeção: lote de junho vence quando passa de 6 meses', () => {
  // crédito de 2026-05 (600 min): expira em 2026-12 (12-5 = 7 > 6)? mesIndice diff 7 > 6 → expira em dezembro
  const r = puro(T.projetarVencimentos([{ ym: '2026-05', min: 600 }, { ym: '2026-09', min: 120 }], [], 6, '2026-11-20', []));
  assert.equal(r.saldo, 720);
  const j30 = r.janelas.find(x => x.dias === 30);   // 2026-12-20 → dezembro
  assert.equal(j30.vence, 600); assert.equal(j30.saldoApos, 120);
  assert.equal(r.proximo.ym, '2026-12'); assert.equal(r.proximo.min, 600); assert.equal(r.proximo.usarAte, '2026-11-20');   // último dia do ciclo 2026-11
  const j90 = r.janelas.find(x => x.dias === 90);   // 2027-02-18 → fevereiro: setembro (diff 5) ainda vale
  assert.equal(j90.vence, 600);
});
test('projeção: compensação consome o lote mais antigo antes de vencer', () => {
  const r = puro(T.projetarVencimentos([{ ym: '2026-05', min: 600 }], [{ data: '2026-11-10', min: 600 }], 6, '2026-11-20', []));
  assert.equal(r.janelas[0].vence, 0); assert.equal(r.proximo, null);
});
test('projeção: sem vencimentos', () => {
  const r = puro(T.projetarVencimentos([{ ym: '2026-11', min: 300 }], [], 6, '2026-11-20', []));
  assert.ok(r.janelas.every(x => x.vence === 0));
});

/* ---- Livro encadeado ---- */
import crypto from 'node:crypto';
vm.runInContext(';globalThis.L = { novaEntrada, verificarLivro, reproduzirLivro, resumoBatida, GENESE };', ctx);
const sha = async t => crypto.createHash('sha256').update(t).digest('hex');
const mkLivro = async itens => {
  const out = []; let ult = null;
  for (const [i, it] of itens.entries()) { ult = await ctx.L.novaEntrada(ult, it, sha, `2026-12-0${i + 1}T10:00:00Z`); out.push(JSON.parse(JSON.stringify(ult))); }
  return out;
};
const dd = (hora, extra = {}) => ({ data: '2026-12-01', tipo: 'entrada', hora, origem: 'camera', posto: '', ...extra });
test('livro: íntegro quando as batidas atuais batem com o log', async () => {
  const livro = await mkLivro([{ acao: 'criou', batidaId: 'a', dados: dd('08:00:00') }, { acao: 'criou', batidaId: 'b', dados: dd('12:00:00', { tipo: 'saida_intervalo' }) }, { acao: 'editou', batidaId: 'a', dados: dd('08:05:00') }]);
  const atuais = [{ id: 'a', ...dd('08:05:00') }, { id: 'b', ...dd('12:00:00', { tipo: 'saida_intervalo' }) }];
  const r = await ctx.L.verificarLivro(livro, atuais, sha);
  assert.equal(r.ok, true); assert.equal(r.entradas, 3); assert.equal(r.divergencias.length, 0);
});
test('livro: batida alterada, apagada ou inserida fora do app é apontada', async () => {
  const livro = await mkLivro([{ acao: 'criou', batidaId: 'a', dados: dd('08:00:00') }, { acao: 'criou', batidaId: 'b', dados: dd('18:00:00', { tipo: 'saida' }) }]);
  const r = await ctx.L.verificarLivro(livro, [{ id: 'a', ...dd('07:00:00') }, { id: 'c', ...dd('09:00:00') }], sha);
  assert.equal(r.ok, false);
  const probs = r.divergencias.map(d => d.id + ':' + d.problema.split(' ')[0]).sort();
  assert.equal(JSON.stringify(probs), JSON.stringify(['a:alterada', 'b:batida', 'c:batida']));
});
test('livro: entrada adulterada ou removida quebra a cadeia', async () => {
  const livro = await mkLivro([{ acao: 'criou', batidaId: 'a', dados: dd('08:00:00') }, { acao: 'criou', batidaId: 'b', dados: dd('12:00:00') }, { acao: 'criou', batidaId: 'c', dados: dd('13:00:00') }]);
  const adulterado = JSON.parse(JSON.stringify(livro)); adulterado[1].dados.hora = '11:00:00';
  const r1 = await ctx.L.verificarLivro(adulterado, [], sha);
  assert.equal(r1.ok, false); assert.equal(r1.quebra.seq, 2); assert.match(r1.quebra.motivo, /alterado/);
  const removido = livro.filter(e => e.seq !== 2);
  const r2 = await ctx.L.verificarLivro(removido, [], sha);
  assert.equal(r2.quebra.seq, 3);
});
test('livro: reancoragem reinicia o estado esperado e fica registrada', async () => {
  const livro = await mkLivro([{ acao: 'criou', batidaId: 'a', dados: dd('08:00:00') }, { acao: 'reancora', motivo: 'importação', estado: [{ id: 'z', ...dd('09:00:00') }] }, { acao: 'excluiu', batidaId: 'z' }]);
  const r = await ctx.L.verificarLivro(livro, [], sha);
  assert.equal(r.ok, true); assert.equal(r.reancoras.length, 1); assert.equal(r.reancoras[0].motivo, 'importação');
});

test('alarme de saída: dispara na janela e só uma vez', () => {
  vm.runInContext(';globalThis.A = { deveAlarmarSaida };', ctx);
  const c = { ...cfg, alarmeSaida: { ativo: true, antecedenciaMin: 10 } };
  const dia = [b('2026-12-14', 'entrada', '08:00')];
  assert.equal(ctx.A.deveAlarmarSaida(dia, c, '2026-12-14', 17 * 60 + 49, false), false);
  assert.equal(ctx.A.deveAlarmarSaida(dia, c, '2026-12-14', 17 * 60 + 50, false), true);
  assert.equal(ctx.A.deveAlarmarSaida(dia, c, '2026-12-14', 17 * 60 + 50, true), false);
  assert.equal(ctx.A.deveAlarmarSaida(dia, cfg, '2026-12-14', 17 * 60 + 55, false), false);
  assert.equal(ctx.A.deveAlarmarSaida(dia, c, '2026-12-14', 21 * 60, false), false);
});

/* ---- ZIP (zipStore, usado no .xlsx e no pacote de prova) ---- */
import { execFileSync } from 'node:child_process';
import os from 'node:os';
const srcZip = html.match(/const CRC_TABELA = [\s\S]*?\nconst zipStore = [\s\S]*?\n  return out;\n\};/)[0];
const ctxZ = { TextEncoder }; vm.createContext(ctxZ);
vm.runInContext(srcZip + ';globalThis.Z = { zipStore, crc32 };', ctxZ);
test('crc32 confere com o valor conhecido de "123456789"', () => {
  assert.equal(ctxZ.Z.crc32(Uint8Array.from(Buffer.from('123456789'))), 0xCBF43926);
});
test('zipStore gera ZIP que o unzip testa e extrai com o mesmo conteúdo', () => {
  const enc = x => Uint8Array.from(Buffer.from(x, 'utf8'));
  const zip = ctxZ.Z.zipStore([{ nome: 'a.txt', dados: enc('olá mundo') }, { nome: 'pasta/b.json', dados: enc('{"x":1}') }, { nome: 'vazio.txt', dados: enc('') }]);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'zip-'));
  const f = path.join(dir, 't.zip'); fs.writeFileSync(f, Buffer.from(zip));
  execFileSync('unzip', ['-tq', f]);
  execFileSync('unzip', ['-qo', f, '-d', path.join(dir, 'x')]);
  assert.equal(fs.readFileSync(path.join(dir, 'x/a.txt'), 'utf8'), 'olá mundo');
  assert.equal(fs.readFileSync(path.join(dir, 'x/pasta/b.json'), 'utf8'), '{"x":1}');
});

/* ---- Valor em R$ ---- */
vm.runInContext(';globalThis.V = { calcularValorMes };', ctx);
test('valor R$: sem salário configurado não calcula', () => {
  const r = ctx.V.calcularValorMes({ ...cfg }, '2026-12', [], '2026-12-31');
  assert.equal(r.configurado, false); assert.equal(r.total, 0);
});
test('valor R$: extra de dia útil 50%, domingo 100% e DSR sobre as extras comuns', () => {
  const c = { ...cfg, remuneracao: { salario: 2200, divisor: 220, adicionalExtra: 50, adicionalDomFer: 100 } };
  /* terça 08:00-20:00 com 1h de intervalo: saída 2h depois de 18:00 → 60 min banco + 60 min extra; domingo 08-12 e 13-17 = 8h tudo extra 100% */
  const dia = (d, e, si, ri, s) => [b(d, 'entrada', e), b(d, 'saida_intervalo', si), b(d, 'retorno_intervalo', ri), b(d, 'saida', s)];
  const batidas = [...dia('2026-12-15', '08:00', '12:00', '13:00', '20:00'), ...dia('2026-12-20', '08:00', '12:00', '13:00', '17:00')];
  const r = ctx.V.calcularValorMes(c, '2026-12', batidas, '2026-12-31');
  assert.equal(r.horaNormal, 10);
  assert.equal(r.min50, 60); assert.equal(r.bancoMin, 60); assert.equal(r.min100, 480);
  assert.equal(r.valor50, 15);       // 1h × R$10 × 1,5
  assert.equal(r.valor100, 160);     // 8h × R$10 × 2
  assert.equal(r.descansos, 5);      // ciclo 21/11 a 20/12: domingos 22/11, 29/11, 6, 13 e 20/12 (feriados desligados em cfg de teste)
  assert.equal(r.diasUteis, 25);
  assert.equal(r.dsr, Math.round(15 / 25 * 5 * 100) / 100);
  assert.equal(r.valorBancoSimples, 10);
});

/* ---- Mesclagem ---- */
vm.runInContext(';globalThis.M = { planejarMesclagem, chaveBatidaMescla, ladoMaisRecente };', ctx);
test('mesclagem: novas, iguais e conflitos de batida', () => {
  const mk = (id, data, tipo, hora, extra = {}) => ({ id, data, tipo, hora, origem: 'camera', ...extra });
  const locais = [mk('a', '2026-12-01', 'entrada', '08:00:00'), mk('b', '2026-12-01', 'saida', '18:00:00')];
  const imp = [
    mk('a', '2026-12-01', 'entrada', '08:00:00'),               // igual
    mk('b', '2026-12-01', 'saida', '18:30:00'),                 // mesmo id, conteúdo diferente
    mk('x', '2026-12-01', 'entrada', '08:00:00'),               // mesmo slot e hora, outro id → igual
    mk('y', '2026-12-02', 'entrada', '08:05:00'),               // nova
    mk('z', '2026-12-01', 'saida', '19:00:00')                  // mesmo slot, hora diferente → conflito
  ];
  const p = ctx.M.planejarMesclagem(locais, imp, { slot: true, chave: ctx.M.chaveBatidaMescla });
  assert.equal(p.iguais, 2); assert.equal(p.novas.length, 1); assert.equal(p.novas[0].id, 'y'); assert.equal(p.conflitos.length, 2);
});
test('mesclagem: sugestão é o lado alterado por último; sem carimbo, mantém o local', () => {
  assert.equal(ctx.M.ladoMaisRecente({ local: { atualizadoEm: '2026-12-01T10:00' }, importada: { atualizadoEm: '2026-12-02T10:00' } }), 'arquivo');
  assert.equal(ctx.M.ladoMaisRecente({ local: { atualizadoEm: '2026-12-03T10:00' }, importada: { atualizadoEm: '2026-12-02T10:00' } }), 'local');
  assert.equal(ctx.M.ladoMaisRecente({ local: {}, importada: { atualizadoEm: '2026-12-02T10:00' } }), 'local');
});

/* ---- Ciclo do ponto: dia 21 do mês anterior ao dia 20 do mês de referência ---- */
vm.runInContext(';globalThis.C = { inicioCiclo, fimCiclo, cicloDe, dataNoCiclo, diasDoMes, gradeMes, shiftMes };', ctx);
test('ciclo: limites e nome pelo mês em que termina', () => {
  assert.equal(ctx.C.inicioCiclo('2026-12'), '2026-11-21');
  assert.equal(ctx.C.fimCiclo('2026-12'), '2026-12-20');
  assert.equal(ctx.C.inicioCiclo('2027-01'), '2026-12-21');   // vira o ano
  assert.equal(ctx.C.fimCiclo('2027-01'), '2027-01-20');
});
test('ciclo: cicloDe nos dias 20, 21, 31 e 1º', () => {
  assert.equal(ctx.C.cicloDe('2026-12-20'), '2026-12');
  assert.equal(ctx.C.cicloDe('2026-12-21'), '2027-01');
  assert.equal(ctx.C.cicloDe('2026-12-31'), '2027-01');
  assert.equal(ctx.C.cicloDe('2027-01-01'), '2027-01');
  assert.equal(ctx.C.cicloDe('2027-01-20'), '2027-01');
  assert.equal(ctx.C.cicloDe('2027-01-21'), '2027-02');
});
test('ciclo: dataNoCiclo inclui 21 do mês anterior e 20 do atual, e exclui vizinhos', () => {
  assert.ok(ctx.C.dataNoCiclo('2026-11-21', '2026-12'));
  assert.ok(ctx.C.dataNoCiclo('2026-12-20', '2026-12'));
  assert.ok(!ctx.C.dataNoCiclo('2026-11-20', '2026-12'));
  assert.ok(!ctx.C.dataNoCiclo('2026-12-21', '2026-12'));
});
test('ciclo: diasDoMes cobre o período sem buracos, inclusive virada de ano e fevereiro', () => {
  const d = puro(ctx.C.diasDoMes('2026-12'));
  assert.equal(d.length, 30); assert.equal(d[0], '2026-11-21'); assert.equal(d.at(-1), '2026-12-20');
  const j = puro(ctx.C.diasDoMes('2027-01'));
  assert.equal(j.length, 31); assert.equal(j[0], '2026-12-21'); assert.equal(j[10], '2026-12-31'); assert.equal(j[11], '2027-01-01'); assert.equal(j.at(-1), '2027-01-20');
  const f = puro(ctx.C.diasDoMes('2027-02'));
  assert.equal(f.length, 31); assert.equal(f.at(-1), '2027-02-20');
  const f2 = puro(ctx.C.diasDoMes('2027-03'));          // fevereiro de 2027 tem 28 dias: 21/02 a 20/03
  assert.equal(f2.length, 28);
  /* sem datas repetidas e todas consecutivas */
  for (let i = 1; i < d.length; i++) assert.ok(d[i] > d[i - 1]);
});
test('ciclo: grade do calendário começa no dia da semana de 21 do mês anterior', () => {
  const g = puro(ctx.C.gradeMes('2026-12'));      // 21/11/2026 é sábado
  assert.equal(g.findIndex(x => x), 6);
  assert.equal(g.length % 7, 0);
});

/* ---------- Dia atípico ---------- */
vm.runInContext(';globalThis.D = { calcularDia, jornadaDoDia, horasAtipico, diaCompleto, proximoPasso, marcasDoDia, gerarPainel, montarLinhas, horariosLembrete, saidaPrevista, semExcecoesAuto, mapaAtipicos, checklistAtipico, dadosGraficoMes };', ctx);
const J = ['08:00', '17:30'];
const cfgAt = (at, data = '2026-12-24') => ({ versoes: [{ vigenteDe: '2000-01-01', intervaloMin: 60, dias: { 0: null, 1: J, 2: J, 3: J, 4: J, 5: J, 6: null } }], excecoes: [], atipicos: at ? { [data]: at } : {} });
const AT = { motivo: 'Dispensa antecipada pela empresa', batidas: 2, inicio: '08:00', fim: '12:00', tratamento: 'cumprir', apontamento: { inicio: '12:00', fim: '17:30', status: 'Em aprovação' }, orientacoes: [] };
const bat = (tipo, hora, data = '2026-12-24') => ({ id: tipo, data, tipo, hora: hora + ':00', origem: 'camera', temFoto: true });
const MEIO = [bat('entrada', '08:00'), bat('saida', '12:00')];
test('atípico: 08-12 em jornada 08-17:30 debita 4h30 e aponta 1h a mais no pedido 12:00-17:30', () => {
  const x = puro(ctx.D.horasAtipico(cfgAt(AT), '2026-12-24'));
  assert.deepEqual([x.contratualMin, x.expedienteMin, x.naoCumpridaMin, x.apontadoMin, x.diferencaMin], [510, 240, 270, 330, 60]);
  const r = ctx.D.calcularDia(MEIO, cfgAt(AT), '2026-12-24');
  assert.ok(r.completo); assert.equal(r.trabalhadoMin, 240); assert.equal(r.debito, 270); assert.equal(r.banco + r.extra, 0);
});
test('atípico: tratamento abonado não debita; apontado debita o valor do pedido', () => {
  assert.equal(ctx.D.calcularDia(MEIO, cfgAt({ ...AT, tratamento: 'abonado' }), '2026-12-24').debito, 0);
  assert.equal(ctx.D.calcularDia(MEIO, cfgAt({ ...AT, tratamento: 'apontado' }), '2026-12-24').debito, 330);
});
test('atípico: minutos a mais abatem o débito, atraso soma', () => {
  assert.equal(ctx.D.calcularDia([bat('entrada', '08:00'), bat('saida', '12:20')], cfgAt(AT), '2026-12-24').debito, 250);
  assert.equal(ctx.D.calcularDia([bat('entrada', '08:30'), bat('saida', '12:00')], cfgAt(AT), '2026-12-24').debito, 300);
});
test('atípico: saída para intervalo sem retorno encerra o dia; sem o registro o dia segue incompleto', () => {
  const b = [bat('entrada', '08:00'), bat('saida_intervalo', '12:00')];
  assert.ok(ctx.D.calcularDia(b, cfgAt(AT), '2026-12-24').completo);
  assert.ok(!ctx.D.calcularDia(b, cfgAt(null), '2026-12-24').completo);
  assert.ok(!ctx.D.calcularDia(MEIO, cfgAt(null), '2026-12-24').completo);
  assert.ok(!ctx.D.diaCompleto([...b, bat('retorno_intervalo', '13:00')], AT));
});
test('atípico: painel e calendário sem pendência, e com pendência se faltar a saída', () => {
  const lanc = { id: 'a', data: '2026-12-24', justificativaId: 'just-atipico', anexos: [], atipico: AT };
  const p = ctx.D.gerarPainel('2027-01', cfgAt(AT), MEIO, [lanc], '2026-12-24', 1200);
  assert.equal(p.alertas.length, 0); assert.equal(p.diasCompletos, 1); assert.equal(p.diasIncompletos, 0); assert.equal(p.atipicos, 1); assert.equal(p.debitoMes, 270);
  assert.deepEqual(puro(ctx.D.marcasDoDia(MEIO, [lanc])), ['completa', 'atipico']);
  const q = ctx.D.gerarPainel('2027-01', cfgAt(AT), MEIO.slice(0, 1), [lanc], '2026-12-24', 1200);
  assert.equal(q.alertas[0].msg, 'Faltam batidas: Saída');
  assert.match(ctx.D.montarLinhas('2027-01', cfgAt(AT), MEIO, [lanc], {}, '2026-12-24')[0].justificativas, /Dia atípico: Dispensa/);
});
test('atípico: próximo passo, lembretes e saída prevista ignoram o intervalo', () => {
  assert.equal(ctx.D.proximoPasso([], AT).id, 'entrada');
  assert.equal(ctx.D.proximoPasso(MEIO.slice(0, 1), AT).id, 'saida');
  assert.equal(ctx.D.proximoPasso(MEIO, AT), null);
  assert.equal(ctx.D.proximoPasso(MEIO.slice(0, 1)).id, 'saida_intervalo');
  assert.deepEqual(puro(ctx.D.horariosLembrete(cfgAt(AT), '2026-12-24')).map(x => x.min), [480, 720]);
  assert.equal(ctx.D.saidaPrevista(MEIO.slice(0, 1), cfgAt(AT), '2026-12-24', 600).cumprirHM, '12:00');
});
test('atípico: dispensa do dia inteiro completa sem batida e debita a jornada', () => {
  const r = ctx.D.calcularDia([], cfgAt({ ...AT, batidas: 0, inicio: '', fim: '' }), '2026-12-24');
  assert.ok(r.completo); assert.equal(r.debito, 510); assert.equal(r.trabalhadoMin, 0);
});
test('atípico: 4 batidas com entrada postergada mantém o intervalo; dia sem jornada segue como extra', () => {
  const at4 = { ...AT, batidas: 4, inicio: '10:00', fim: '17:30' };
  const r = ctx.D.calcularDia([bat('entrada', '10:00'), bat('saida_intervalo', '12:00'), bat('retorno_intervalo', '13:00'), bat('saida', '17:30')], cfgAt(at4), '2026-12-24');
  assert.equal(r.debito, 120);
  const s = ctx.D.calcularDia([bat('entrada', '08:00', '2026-12-26'), bat('saida', '12:00', '2026-12-26')], cfgAt(AT, '2026-12-26'), '2026-12-26');
  assert.equal(s.extra, 240); assert.equal(s.debito, 0);
});
test('atípico: o mapa em memória nunca é gravado na configuração', () => {
  assert.equal('atipicos' in ctx.D.semExcecoesAuto(cfgAt(AT)), false);
});

/* ---------- Viagens da Garagem ---------- */
vm.runInContext(';globalThis.G = { decTrilha, classificarViagem, referenciasLugares, notaViagem, estadoTrilha, resumoViagem, areaDaTrilha, areaContem, blocosDaArea, decRuas, mercator };', ctx);
/* mesmo codificador da Garagem (encTrack) */
const enc = pts => { let out = ''; const prev = [0, 0, 0, 0, 0]; for (const p of pts) { const cur = [Math.round(p[0] * 1e5), Math.round(p[1] * 1e5), Math.round(p[2] || 0), 0, 0]; for (let i = 0; i < 5; i++) { let v = cur[i] - prev[i]; v = v < 0 ? ~(v << 1) : v << 1; while (v >= 0x20) { out += String.fromCharCode((0x20 | (v & 0x1f)) + 63); v >>= 5; } out += String.fromCharCode(v + 63); } prev.splice(0, 5, ...cur); } return out; };
const CASA = [-23.96, -46.39], TERM = [-23.95, -46.30], MERC = [-23.97, -46.36];
const run = (id, from, to, a, b, trk = true) => ({ id, from, to, startAt: '2026-12-23T10:12:00.000Z', endAt: '2026-12-23T10:48:00.000Z', durationMs: 36 * 60000, gpsKm: 14.23, trk: trk ? enc([[...a, 0], [...b, 2160]]) : '' });
const REGRA = { ativo: true, casa: ['casa'], terminal: ['terminal xxxix', 'terminal'], decisoes: {} };
const RUNS = [run('1', 'Casa', 'Terminal XXXIX', CASA, TERM), run('2', 'Terminal  XXXIX', 'CASA', TERM, CASA), run('3', 'Casa', 'Mercado', CASA, MERC), run('4', 'Terminal', 'Mercado', TERM, MERC), run('5', 'Mercado', 'Casa', MERC, CASA)];
const REFS = ctx.G.referenciasLugares(RUNS, REGRA);
const cl = (r, regra = REGRA, refs = REFS) => puro(ctx.G.classificarViagem(r, regra, refs));
test('viagens: só casa ↔ terminal entram; mercado é ignorado nos dois sentidos', () => {
  assert.deepEqual(RUNS.map(r => cl(r).sentido), ['ida', 'volta', null, null, null]);
  assert.deepEqual(RUNS.map(r => cl(r).status), ['certa', 'certa', 'nenhuma', 'nenhuma', 'nenhuma']);
});
test('viagens: nome e GPS em desacordo viram dúvida; sem percurso vale o nome; decisão manual prevalece', () => {
  assert.equal(cl(run('6', 'Casa', 'Serviço', CASA, TERM)).status, 'duvida');
  assert.equal(cl(run('7', 'Casa', 'Terminal', CASA, MERC)).status, 'duvida');
  assert.equal(cl(run('8', 'Casa', 'Terminal', CASA, TERM, false)).status, 'certa');
  assert.equal(cl(RUNS[0], { ...REGRA, decisoes: { 1: 'nao' } }).status, 'nenhuma');
  assert.equal(cl(RUNS[2], { ...REGRA, decisoes: { 3: 'ida' } }).sentido, 'ida');
});
test('viagens: resumo não leva coordenadas e nota compara com as batidas', () => {
  const v = puro(ctx.G.resumoViagem(RUNS[0], 'ida'));
  assert.equal(v.km, 14.2); assert.equal(v.durMin, 36); assert.ok(!('trk' in v) && !JSON.stringify(v).includes('23.9'));
  const b = (tipo, hora) => ({ tipo, hora });
  assert.equal(ctx.G.notaViagem({ sentido: 'ida', fim: '07:48' }, [b('entrada', '07:56:00')]).txt, 'entrada batida 8 min após chegar');
  assert.ok(ctx.G.notaViagem({ sentido: 'ida', fim: '08:05' }, [b('entrada', '08:00:00')]).alerta);
  assert.equal(ctx.G.notaViagem({ sentido: 'volta', inicio: '12:09' }, [b('entrada', '08:00:00'), b('saida', '12:00:00')]).txt, 'partida 9 min após a última batida');
  assert.equal(ctx.G.notaViagem({ sentido: 'volta', inicio: '12:09' }, []), null);
});
test('viagens: posição interpolada no replay e área do mapa', () => {
  const tr = ctx.G.decTrilha(RUNS[0].trk);
  const e = ctx.G.estadoTrilha(tr, 1080);
  assert.ok(Math.abs(e.lon + 46.345) < 1e-4); assert.ok(e.kmh > 10 && e.kmh < 20);
  const g = ctx.G.areaDaTrilha(tr);
  assert.ok(tr.every(p => { const [x, y] = ctx.G.mercator(p[0], p[1]); return x > g.x0 && x < g.x1 && y > g.y0 && y < g.y1; }));
  assert.ok(Math.abs((g.x1 - g.x0) / (g.y1 - g.y0) - 0.95) < 1e-6);
  assert.ok(puro(ctx.G.blocosDaArea(g)).length >= 1);
  assert.equal(ctx.G.decTrilha('').length, 0); assert.equal(ctx.G.decTrilha(null).length, 0);
});

test('selo: ida e volta pelo texto do e-mail; detecta alteração e entrada ausente', async () => {
  const { createHash } = await import('node:crypto');
  const sha = async v => createHash('sha256').update(v).digest('hex');
  const l = []; for (let i = 1; i <= 4; i++) l.push(await T.novaEntrada(l.at(-1) || null, { acao: 'criou', batidaId: 'b' + i, dados: { hora: '08:0' + i } }, sha, '2026-12-0' + i));
  const selo = { em: 'x', dia: '2026-12-02', batidas: 2, seq: l[1].seq, hash: l[1].hash };
  const lido = T.lerSelo('> ' + T.textoDoSelo(selo).replace(/\n/g, '\r\n> '));
  assert.deepEqual(puro(lido), { seq: 2, hash: l[1].hash });
  const ok = T.conferirSelo(lido, l, null);
  assert.equal(ok.ok, true); assert.equal(ok.depois, 2);
  assert.equal(T.conferirSelo(lido, l, { seq: 2 }).ok, false);
  assert.equal(T.conferirSelo(lido, l, { seq: 3 }).ok, true);
  assert.equal(T.conferirSelo(lido, [l[0]], null).ok, false);
  assert.equal(T.conferirSelo({ ...lido, hash: 'a'.repeat(64) }, l, null).ok, false);
  assert.equal(T.lerSelo('qualquer coisa'), null);
});
test('selo: vence em 7 dias', () => {
  assert.equal(T.seloPendente([], '2026-12-25'), true);
  assert.equal(T.seloPendente([{ dia: '2026-12-19' }], '2026-12-25'), false);
  assert.equal(T.seloPendente([{ dia: '2026-12-18' }], '2026-12-25'), true);
});
test('vencimentos: o primeiro é igual ao da projeção e a soma fecha com os créditos', () => {
  const cred = [{ ym: '2026-10', min: 90 }, { ym: '2026-12', min: 45 }];
  const v = puro(T.vencimentosDoBanco(cred, [], 6, '2026-12-25'));
  const p = puro(T.projetarVencimentos(cred, [], 6, '2026-12-25')).proximo;
  assert.equal(v.length, 2); assert.equal(v[0].min, p.min); assert.equal(v[0].usarAte, p.usarAte);
  assert.equal(v[0].min + v[1].min, 135);
  assert.equal(T.eventoDeVencimento({ min: 60, usarAte: '2027-05-20' }, '2026-12-25').data, '2027-05-05');
  assert.equal(T.eventoDeVencimento({ min: 60, usarAte: '2026-12-30' }, '2026-12-25').data, '2026-12-26');
  assert.equal(T.eventoDeVencimento({ min: 60, usarAte: '2026-12-25' }, '2026-12-25').data, '2026-12-25');
});
test('ICS: escapa texto, dobra linhas em 75 octetos e termina no dia seguinte', () => {
  const s = T.gerarICS([{ uid: 'a', data: '2026-12-31', titulo: 'Férias; praia, sol ' + 'ção '.repeat(30), texto: 'l1\nl2' }], '20261225T000000Z');
  assert.ok(s.includes('DTEND;VALUE=DATE:20270101')); assert.ok(s.includes('Férias\\; praia\\, sol')); assert.ok(s.includes('l1\\nl2'));
  s.split('\r\n').forEach(l => assert.ok(Buffer.byteLength(l) <= 75, l));
  assert.ok(T.linkGoogleAgenda({ data: '2026-12-31', titulo: 'a&b' }).includes('text=a%26b&dates=20261231/20270101'));
});

test('férias: lê .ics (fim exclusivo, linha dobrada, evento com hora ignorado) e inclui sem trocar exceção existente', () => {
  const ics = 'BEGIN:VCALENDAR\r\nBEGIN:VEVENT\r\nDTSTART;VALUE=DATE:20270104\r\nDTEND;VALUE=DATE:20270109\r\nSUMMARY:Férias\\, pr\r\n aia\r\nEND:VEVENT\r\nBEGIN:VEVENT\r\nDTSTART:20270104T120000Z\r\nSUMMARY:Reunião\r\nEND:VEVENT\r\nEND:VCALENDAR';
  const l = puro(T.lerICS(ics));
  assert.deepEqual(l, [{ nome: 'Férias, praia', de: '2027-01-04', ate: '2027-01-08', repete: false }]);
  const r = puro(T.incluirPeriodo([{ data: '2027-01-05', jornada: ['08:00', '12:00'] }, { data: '2027-01-06', jornada: null, auto: true }], { id: 'p1', ...l[0] }));
  assert.equal(r.incluidos, 4); assert.equal(r.mantidos, 1);
  assert.deepEqual(r.excecoes.find(e => e.data === '2027-01-05').jornada, ['08:00', '12:00']);
  assert.deepEqual(puro(T.periodosDaConfig(r.excecoes)), [{ id: 'p1', nome: 'Férias, praia', de: '2027-01-04', ate: '2027-01-08', dias: 4 }]);
  const volta = puro(T.lerICS(T.gerarICS([{ uid: 'a', data: '2027-01-04', ate: '2027-01-08', titulo: 'Férias; x' }], '20261225T000000Z')));
  assert.equal(volta[0].ate, '2027-01-08'); assert.equal(volta[0].nome, 'Férias; x');
  assert.equal(T.diasDoPeriodo('2027-01-01', '2030-01-01').length, 61);
});

test('gráficos seguem o ciclo 21 a 20: linha sempre avança e o eixo começa no dia 21', () => {
  const g = T.dadosGraficoMes('2026-12', cfg, [], '2026-12-20');
  const xs = T.markupSaldo(g).match(/points="([^"]+)"/)[1].split(' ').map(p => Number(p.split(',')[0]));
  assert.equal(xs.length, 30);
  xs.slice(1).forEach((v, i) => assert.ok(v > xs[i]));
  [T.markupSaldo(g), T.markupBarras(g)].forEach(m => assert.equal(m.match(/text-anchor="middle">(\d+)</)[1], '21'));
});

test('análise: bate com o Painel, compara médias e respeita o ciclo', () => {
  const dia = (d, e, s) => [['entrada', e], ['saida_intervalo', '12:00'], ['retorno_intervalo', '13:00'], ['saida', s]].map(([tipo, h], i) => ({ id: d + i, data: d, hora: h + ':00', tipo, justificativaId: null }));
  const nov = ['2026-11-03', '2026-11-04', '2026-11-05', '2026-11-09', '2026-11-10'].flatMap(d => dia(d, '08:00', '18:00'));
  const dez = ['2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26', '2026-11-30'].flatMap(d => dia(d, '07:50', '18:10'));
  const b = [...nov, ...dez], v = [{ data: '2026-11-23', sentido: 'ida', durMin: 37, km: 23.4 }, { data: '2026-11-23', sentido: 'volta', durMin: 49, km: 24.6 }, { data: '2026-11-20', sentido: 'ida', durMin: 90, km: 1 }];
  const r = ym => puro(T.resumoDoCiclo(ym, cfg, b, [], v, '2026-12-20', 1000));
  const d = r('2026-12'), n = r('2026-11'), p = T.gerarPainel('2026-12', cfg, b, [], '2026-12-20', 1000);
  assert.equal(d.trabalhadoMin, p.trabalhadasMin); assert.equal(d.bancoMin, p.bancoMes); assert.equal(d.extraMin, p.extraMes);
  assert.equal(d.diasCompletos, 5); assert.equal(d.mediaDiaMin - n.mediaDiaMin, 20);
  assert.equal(d.viagens, 2); assert.equal(d.km, 48); assert.equal(d.ida.mediaMin, 37); assert.equal(d.entradaMedia, 470);
  const t = puro(T.textoDoCiclo(d, n)).join(' ');
  assert.ok(t.includes('subiu 20 min')); assert.ok(t.includes('entrou às 07:50 e saiu às 18:10')); assert.ok(t.includes('2 viagens')); assert.ok(t.includes('48 km'));
  assert.deepEqual(puro(T.textoDoCiclo(r('2026-05'), null)), ['Não há registros neste ciclo.']);
  const tot = puro(T.totaisDoAno(T.ciclosDoAno(2026).map(r)));
  assert.equal(tot.dias, 10); assert.equal(tot.trabalhadoMin, d.trabalhadoMin + n.trabalhadoMin);
  [[0], [0.4], [7], [187.3], [2100]].forEach(([m]) => assert.ok(!/NaN|undefined|Infinity/.test(T.markupAno([m, ...Array(11).fill(0)], 'x', 'h', 0))));
});

test('planilha: passo do eixo em horas inteiras e observação em uma linha', () => {
  const src = html.match(/const passoHoras = .*\n/)[0] + html.match(/const umaLinha = .*\n/)[0];
  const c = vm.createContext({}); vm.runInContext(src + ';globalThis.P = { passoHoras, umaLinha };', c);
  [0.1, 4.47, 11.5, 147.1, 190, 2100].forEach(h => { const p = c.P.passoHoras([h / 24]) * 24; assert.ok(Math.abs(p - Math.round(p)) < 1e-9 && p * 5 >= h - 1e-9, `${h} -> ${p}`); });
  assert.equal(c.P.umaLinha(' a\n\nb  c '), 'a / b c');
});

/* ---------- Arquivo de acertos ---------- */
vm.runInContext(';globalThis.AC = { lerAcertos };', ctx);
const acertos = itens => puro(ctx.AC.lerAcertos(JSON.stringify({ formato: 'ponto-acertos', versao: 1, titulo: 'Teste', itens })));
test('acertos: lê os quatro tipos', () => {
  const r = acertos([
    { data: '2026-03-02', tipo: 'batidas', horas: { entrada: '08:00', saida_intervalo: '12:00', retorno_intervalo: '13:00', saida: '18:00' } },
    { data: '2026-03-03', tipo: 'atipico', inicio: '13:00', fim: '18:00', batidas: 2 },
    { data: '2026-03-04', tipo: 'jornada', inicio: '07:00', fim: '16:00' },
    { data: '2026-03-05', tipo: 'compensado', min: 240 }]);
  assert.ok(r.ok); assert.equal(r.itens.length, 4); assert.equal(r.itens[0].horas[3][1], '18:00');
});
test('acertos: recusa o arquivo inteiro com data, hora, ordem ou tipo inválido', () => {
  for (const i of [
    { data: '2026-02-30', tipo: 'compensado', min: 60 }, { data: '2026-03-02', tipo: 'compensado', min: -5 },
    { data: '2026-03-02', tipo: 'batidas', horas: { entrada: '25:00' } }, { data: '2026-03-02', tipo: 'batidas', horas: { entrada: '12:00', saida: '08:00' } },
    { data: '2026-03-02', tipo: 'jornada', inicio: '18:00', fim: '08:00' }, { data: '2026-03-02', tipo: 'apagar' }]) assert.equal(acertos([i]).ok, false, JSON.stringify(i));
  assert.equal(ctx.AC.lerAcertos('texto').ok, false); assert.equal(ctx.AC.lerAcertos('{}').ok, false);
});
