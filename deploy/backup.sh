#!/bin/sh
set -eu
cd "$(dirname "$0")"
if [ ! -f .env ]; then
  echo "deploy/.env manquant" >&2
  exit 1
fi
set -a
# shellcheck disable=SC1091
. ./.env
set +a
: "${BACKUP_PASSPHRASE:?}"
stamp=$(date -u +%Y%m%dT%H%M%SZ)
out="${BACKUP_DIR:-./backups}/kam-${stamp}.sql.gz.enc"
mkdir -p "$(dirname "$out")"
docker compose exec -T postgres pg_dump -U postgres -d kam \
  | gzip \
  | openssl enc -aes-256-cbc -pbkdf2 -pass env:BACKUP_PASSPHRASE -out "$out"
printf '%s\n' "$out"
