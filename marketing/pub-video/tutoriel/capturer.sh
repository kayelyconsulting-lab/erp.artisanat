#!/usr/bin/env bash
# Refait les captures d'écran du tutoriel à partir de l'ERP de ce dépôt (version PHP).
# Prérequis : php 8.1+ (pdo_sqlite), node 22+, python3 + Pillow, et Playwright avec Chromium.
set -euo pipefail
cd "$(dirname "$0")"
RACINE=../../..
export KGP_DATA_DIR=$(mktemp -d)
export KGP_URL=http://127.0.0.1:18080
cp "$RACINE/kgpro.html" "$RACINE/php/lib/kgpro.html"
PHP_CLI_SERVER_WORKERS=6 php -S 127.0.0.1:18080 "$RACINE/php/dev-router.php" >/dev/null 2>&1 &
PHP=$!; trap 'kill $PHP; rm -rf "$KGP_DATA_DIR"' EXIT
sleep 1; curl -s -o /dev/null "$KGP_URL/console/api/status"
node creer-societe-demo.cjs
node donnees-demo.cjs
node capture.cjs all
python3 preparer.py
echo "Captures prêtes dans ../public/tuto et ../src/tuto-boxes.json"
