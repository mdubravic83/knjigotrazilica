#!/usr/bin/env bash
# Postavi logo varijantu (a|b|c) kao glavni logo stranice.
# Upotreba: brand/use.sh a
set -euo pipefail
v="${1:?Upotreba: brand/use.sh a|b|c}"
cd "$(dirname "$0")/.."
src="brand/$v"
[ -d "$src" ] || { echo "Nema varijante $v" >&2; exit 1; }
cp "$src/logo.svg" logo.svg
cp "$src/mark.svg" mark.svg
cp "$src/icon-192.png" "$src/icon-512.png" "$src/icon-maskable-512.png" "$src/apple-touch-icon.png" "$src/favicon-32.png" .
echo "Postavljena varijanta $v. Povećaj verziju predmemorije u sw.js i objavi."
