#!/bin/sh
set -eu
if [ $# -ne 1 ]; then
  echo "usage: ./restore.sh fichier.sql.gz.enc" >&2
  exit 1
fi
cd "$(dirname "$0")"
set -a
# shellcheck disable=SC1091
. ./.env
set +a
: "${BACKUP_PASSPHRASE:?}"
openssl enc -d -aes-256-cbc -pbkdf2 -pass env:BACKUP_PASSPHRASE -in "$1" \
  | gunzip \
  | docker compose exec -T postgres psql -U postgres -d kam -v ON_ERROR_STOP=1
chain=$(docker compose exec -T postgres psql -U postgres -d kam -tA -c "SELECT verify_registry_chain()")
chain=$(printf '%s' "$chain" | tr -d '[:space:]')
if [ -n "$chain" ]; then
  echo "Chaîne du registre rompue à l'entrée $chain" >&2
  exit 1
fi
echo "Chaîne du registre intacte"
