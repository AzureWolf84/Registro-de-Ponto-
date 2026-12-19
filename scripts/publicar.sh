#!/usr/bin/env bash
# Publica uma versão: grava a versão em index.html, sw.js e CHANGELOG.md, checa,
# faz o commit de versão, cria a tag vX.Y.Z e envia ao GitHub.
# Uso: scripts/publicar.sh X.Y.Z "resumo da versão (pode ter várias linhas)"
set -euo pipefail
cd "$(dirname "$0")/.."

NOVA="${1:?uso: scripts/publicar.sh X.Y.Z \"resumo\"}"
NOTAS="${2:?informe o resumo da versão}"
[[ "$NOVA" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || { echo "versão deve ser X.Y.Z, recebido: $NOVA"; exit 1; }
[ "$(git branch --show-current)" = "main" ] || { echo "publique a partir da branch main"; exit 1; }
[ -z "$(git status --porcelain)" ] || { echo "há alterações não commitadas. Faça commit antes de publicar."; exit 1; }

ATUAL=$(sed -n "s/.*const VERSAO_APP = '\([^']*\)'.*/\1/p" index.html)
MAIOR=$(printf '%s\n%s\n' "$ATUAL" "$NOVA" | sort -V | tail -1)
{ [ "$NOVA" = "$MAIOR" ] && [ "$NOVA" != "$ATUAL" ]; } || { echo "a nova versão ($NOVA) precisa ser maior que a atual ($ATUAL)"; exit 1; }
git rev-parse -q --verify "refs/tags/v$NOVA" >/dev/null && { echo "a tag v$NOVA já existe"; exit 1; }

DATA=$(date +%Y-%m-%d)
sed -i "s/const VERSAO_APP = '[^']*'/const VERSAO_APP = '$NOVA'/" index.html
sed -i "s/const CACHE = 'ponto-v[^']*'/const CACHE = 'ponto-v$NOVA'/" sw.js
node scripts/changelog.mjs "$NOVA" "$DATA" "$NOTAS"

if ! node scripts/checar.mjs; then
  git checkout -- index.html sw.js
  if [ -n "$(git ls-files CHANGELOG.md)" ]; then git checkout -- CHANGELOG.md; else rm -f CHANGELOG.md; fi
  echo "publicação cancelada: os arquivos de versão foram restaurados"
  exit 1
fi

git add index.html sw.js CHANGELOG.md
MENSAGEM=$(mktemp)
printf 'Versão %s\n\n%s\n' "$NOVA" "$NOTAS" > "$MENSAGEM"
git commit -q -F "$MENSAGEM"
rm -f "$MENSAGEM"
git tag -a "v$NOVA" -m "$NOTAS"
git push origin HEAD:main
git push origin "v$NOVA"
echo "publicado: v$NOVA (commit $(git rev-parse --short HEAD), tag v$NOVA)"
