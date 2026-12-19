// Insere uma entrada no topo do CHANGELOG.md. Uso: node scripts/changelog.mjs X.Y.Z AAAA-MM-DD "notas"
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [versao, data, notas] = process.argv.slice(2);
const f = path.join(raiz, 'CHANGELOG.md');
const cab = '# Changelog\n\n';
const atual = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : cab;
if (!atual.startsWith(cab)) throw new Error('CHANGELOG.md sem o cabeçalho esperado');
fs.writeFileSync(f, cab + `## v${versao} — ${data}\n\n${notas.trim()}\n\n` + atual.slice(cab.length));
