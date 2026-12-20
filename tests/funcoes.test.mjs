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
vm.runInContext(regras + func + '\n;globalThis.T = { saidaPrevista, saidaComBanco, projetarVencimentos, pascoa, feriadosNacionais, listaFeriados, excecoesDeFeriados, comFeriados, semExcecoesAuto, avisosDeBatida, lerHM, compararFechamento, mesFechadoEm, calcularDia, addDiasISO };', ctx);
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
  assert.ok(T.mesFechadoEm(fs_, '2026-11-30'));
  assert.equal(T.mesFechadoEm(fs_, '2026-10-05'), null);
  assert.equal(T.mesFechadoEm(fs_, '2026-12-01'), null);
});

test('projeção: lote de junho vence quando passa de 6 meses', () => {
  // crédito de 2026-05 (600 min): expira em 2026-12 (12-5 = 7 > 6)? mesIndice diff 7 > 6 → expira em dezembro
  const r = puro(T.projetarVencimentos([{ ym: '2026-05', min: 600 }, { ym: '2026-09', min: 120 }], [], 6, '2026-11-20', []));
  assert.equal(r.saldo, 720);
  const j30 = r.janelas.find(x => x.dias === 30);   // 2026-12-20 → dezembro
  assert.equal(j30.vence, 600); assert.equal(j30.saldoApos, 120);
  assert.equal(r.proximo.ym, '2026-12'); assert.equal(r.proximo.min, 600); assert.equal(r.proximo.usarAte, '2026-11-30');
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
