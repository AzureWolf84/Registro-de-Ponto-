// Testes das regras de jornada, interjornada e saldo do banco.
// Lê o bloco REGRAS-INICIO / REGRAS-FIM do index.html, sem executar o app.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8');
const bloco = html.match(/\/\*REGRAS-INICIO\*\/([\s\S]*?)\/\*REGRAS-FIM\*\//)[1];
const ctx = {};
vm.createContext(ctx);
vm.runInContext(bloco + '\n;globalThis.T = { calcularDia, marcarInterjornadas, calcularSaldoBanco };', ctx);
const { calcularDia, marcarInterjornadas, calcularSaldoBanco } = ctx.T;
// Objetos criados dentro do vm têm outro realm; normaliza antes de comparar com deepEqual.
const puro = o => JSON.parse(JSON.stringify(o));

// Jornada padrão: seg-qui 08-18, sex 08-17, intervalo 60 min, prazo 6 meses
const cfg = { prazoBancoMeses: 6, versoes: [{ vigenteDe: '2000-01-01', intervaloMin: 60, dias: { 0: null, 1: ['08:00', '18:00'], 2: ['08:00', '18:00'], 3: ['08:00', '18:00'], 4: ['08:00', '18:00'], 5: ['08:00', '17:00'], 6: null } }] };
const dia = (data, e, si, ri, s) => [
  { data, tipo: 'entrada', hora: e + ':00' }, { data, tipo: 'saida_intervalo', hora: si + ':00' },
  { data, tipo: 'retorno_intervalo', hora: ri + ':00' }, { data, tipo: 'saida', hora: s + ':00' }];
const b = (data, tipo, hora) => ({ data, tipo, hora: hora + ':00' });

test('dia normal: 9h trabalhadas, sem banco, extra ou débito', () => {
  const r = calcularDia(dia('2026-12-14', '08:00', '12:00', '13:00', '18:00'), cfg, '2026-12-14');
  assert.equal(r.trabalhadoMin, 540); assert.equal(r.banco, 0); assert.equal(r.extra, 0); assert.equal(r.debito, 0);
});
test('30 min antes + 90 min depois: banco 60 (limite do dia), extra 60', () => {
  const r = calcularDia(dia('2026-12-14', '07:30', '12:00', '13:00', '19:30'), cfg, '2026-12-14');
  assert.equal(r.banco, 60); assert.equal(r.extra, 60); assert.equal(r.excessoJornadaMin, 0);
});
test('120 antes + 150 depois: trabalho 13h30, teto corta 90 da extra', () => {
  const r = calcularDia(dia('2026-12-14', '06:00', '12:00', '13:00', '20:30'), cfg, '2026-12-14');
  assert.equal(r.trabalhadoMin, 810); assert.equal(r.excessoJornadaMin, 90);
  assert.equal(r.banco, 60); assert.equal(r.extra, 120);
});
test('domingo sem jornada: tudo é hora extra, com teto de 12 h', () => {
  const r = calcularDia(dia('2026-12-13', '08:00', '14:00', '15:00', '23:00'), cfg, '2026-12-13');
  assert.equal(r.trabalhadoMin, 840); assert.equal(r.excessoJornadaMin, 120); assert.equal(r.extra, 720);
});
test('atraso de 15 min debita os 15; saída 10 min antes não conta', () => {
  const r = calcularDia(dia('2026-12-14', '08:15', '12:00', '13:00', '17:50'), cfg, '2026-12-14');
  assert.equal(r.debito, 15); assert.equal(r.banco, 0);
});
test('regra da empresa: tolerância, compensação no dia e intervalo', () => {
  const c = (...h) => { const r = calcularDia(dia('2026-12-14', ...h), cfg, '2026-12-14'); return [r.banco, r.extra, r.debito].join('/'); };
  assert.equal(c('07:50', '12:00', '13:00', '18:10'), '0/0/0');     // 10 min em cada ponta: não conta
  assert.equal(c('07:49', '12:00', '13:00', '18:00'), '11/0/0');    // 11 min: conta inteiro
  assert.equal(c('07:20', '12:00', '13:00', '17:40'), '20/0/0');    // sair 20 antes abate dos 40
  assert.equal(c('07:40', '12:00', '13:00', '17:20'), '0/0/20');    // soma negativa é débito
  assert.equal(c('08:00', '12:00', '12:40', '18:00'), '20/0/0');    // intervalo menor é crédito
  assert.equal(c('07:00', '12:00', '13:05', '19:00'), '60/60/5');   // intervalo maior debita à parte
});
test('exceção de jornada: 17/12 em 08-18 não gera banco quando a vigente é 08-17:30', () => {
  const c = { ...cfg, versoes: [{ vigenteDe: '2000-01-01', intervaloMin: 60, dias: { ...cfg.versoes[0].dias, 4: ['08:00', '17:30'] } }] };
  const sem = calcularDia(dia('2026-12-17', '08:00', '12:00', '13:00', '18:00'), c, '2026-12-17');
  assert.equal(sem.banco, 30);
  c.excecoes = [{ data: '2026-12-17', jornada: ['08:00', '18:00'] }];
  const com = calcularDia(dia('2026-12-17', '08:00', '12:00', '13:00', '18:00'), c, '2026-12-17');
  assert.equal(com.banco, 0); assert.equal(com.extra, 0);
});
test('exceção "sem jornada" transforma o dia em hora extra', () => {
  const c = { ...cfg, excecoes: [{ data: '2026-12-14', jornada: null }] };
  const r = calcularDia(dia('2026-12-14', '08:00', '12:00', '13:00', '18:00'), c, '2026-12-14');
  assert.equal(r.extra, 540); assert.equal(r.banco, 0);
});
test('descanso de 10h (saída 22:00, entrada 08:00) é interjornada', () => {
  const r = marcarInterjornadas([...dia('2026-12-16', '08:00', '12:00', '13:00', '22:00'), b('2026-12-17', 'entrada', '08:00')]);
  assert.deepEqual(Object.keys(puro(r)), ['2026-12-17']); assert.equal(r['2026-12-17'].descansoMin, 600);
});
test('descanso de exatamente 11h não é interjornada', () => {
  assert.deepEqual(puro(marcarInterjornadas([...dia('2026-12-16', '08:00', '12:00', '13:00', '19:00'), b('2026-12-17', 'entrada', '06:00')])), {});
});
test('interjornada atravessa a virada do mês (9h)', () => {
  const r = marcarInterjornadas([...dia('2026-12-31', '14:00', '18:00', '19:00', '23:00'), b('2027-01-01', 'entrada', '08:00')]);
  assert.equal(r['2027-01-01'].descansoMin, 540);
});
test('dia sem saída não gera comparação', () => {
  assert.deepEqual(puro(marcarInterjornadas([b('2026-12-16', 'entrada', '08:00'), b('2026-12-17', 'entrada', '07:00')])), {});
});
test('compensação maior que o disponível gera saldo negativo (10h disponíveis, 15h tiradas = -5h)', () => {
  const r = calcularSaldoBanco([{ ym: '2026-10', min: 600 }], [{ data: '2026-12-10', min: 900 }], 6, '2026-12', []);
  assert.equal(r.naoAplicado, 300); assert.equal(r.saldo, -300);
});
test('compensação dentro do saldo não fica negativa', () => {
  const r = calcularSaldoBanco([{ ym: '2026-10', min: 600 }], [{ data: '2026-12-10', min: 240 }], 6, '2026-12', []);
  assert.equal(r.saldo, 360); assert.equal(r.naoAplicado, 0);
});
