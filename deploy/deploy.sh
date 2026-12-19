#!/usr/bin/env sh
# Ručni deploy (isto radi i GitHub Actions). Upotreba:
#   SSH_TARGET=deploy@primer.rs SSH_KEY=~/.ssh/kljuc ./deploy/deploy.sh
# Na serveru mora postojati /usr/local/bin/fakturko-deploy (deploy/fakturko-deploy).
#
# Lokalni js/config.js (lični podaci) se NE šalje, osim uz INCLUDE_CONFIG=1
# (samo za privatnu instancu iza lozinke).
set -eu
: "${SSH_TARGET:?postavi SSH_TARGET, npr. deploy@primer.rs}"
KEY_OPT=${SSH_KEY:+-i $SSH_KEY}
cd "$(dirname "$0")/.."

STAGE=$(mktemp -d)
trap 'rm -rf "$STAGE"' EXIT
cp -R index.html favicon.svg apple-touch-icon.png og-image.png robots.txt sitemap.xml css js fonts clanci assets "$STAGE"/
if [ "${INCLUDE_CONFIG:-0}" != "1" ]; then
  echo '/* bez predefinisanih podataka */' > "$STAGE/js/config.js"
fi
VER=$(git rev-parse --short=8 HEAD 2>/dev/null || date +%s)
sed -i "s/?v=dev/?v=$VER/g" "$STAGE/index.html"

tar -czf - -C "$STAGE" . | ssh $KEY_OPT "$SSH_TARGET" /usr/local/bin/fakturko-deploy
