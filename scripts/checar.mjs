// Checagem antes de publicar: sintaxe do app, versão consistente e testes das regras.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ler = f => fs.readFileSync(path.join(raiz, f), 'utf8');
const erros = [];
const html = ler('index.html');
const sw = ler('sw.js');
const changelog = ler('CHANGELOG.md');

const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
try { new vm.Script(script); } catch (e) { erros.push('sintaxe do script: ' + e.message); }

const vApp = html.match(/const VERSAO_APP = '([^']+)'/)?.[1];
const vCache = sw.match(/const CACHE = 'ponto-v([^']+)'/)?.[1];
const vLog = changelog.match(/^## v(\S+)/m)?.[1];
if (!vApp) erros.push('VERSAO_APP não encontrada em index.html');
if (vApp !== vCache) erros.push(`versão diverge: index.html ${vApp} x sw.js ${vCache}`);
if (vApp !== vLog) erros.push(`topo do CHANGELOG (${vLog}) diverge de ${vApp}`);

const testes = spawnSync(process.execPath, ['--test', path.join(raiz, 'tests', 'regras.test.mjs'), path.join(raiz, 'tests', 'funcoes.test.mjs')], { encoding: 'utf8' });
if (testes.status !== 0) {
  const falhas = (testes.stdout + testes.stderr).split('\n').filter(l => /^not ok|# fail/.test(l));
  erros.push('testes das regras falharam:\n  ' + falhas.join('\n  '));
}

if (erros.length) { console.error('CHECAGEM FALHOU\n' + erros.join('\n')); process.exit(1); }
console.log(`OK: sintaxe válida, versão ${vApp} consistente (index.html, sw.js, CHANGELOG), testes das regras passaram`);
