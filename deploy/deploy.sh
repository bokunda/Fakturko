#!/usr/bin/env sh
# Ručni deploy (isto radi i GitHub Actions). Upotreba:
#   SSH_TARGET=deploy@primer.rs SSH_KEY=~/.ssh/kljuc ./deploy/deploy.sh
# Na serveru mora postojati /usr/local/bin/fakturko-deploy (deploy/fakturko-deploy).
set -eu
: "${SSH_TARGET:?postavi SSH_TARGET, npr. deploy@primer.rs}"
KEY_OPT=${SSH_KEY:+-i $SSH_KEY}
cd "$(dirname "$0")/.."
tar -czf - index.html css js assets | ssh $KEY_OPT "$SSH_TARGET" /usr/local/bin/fakturko-deploy
