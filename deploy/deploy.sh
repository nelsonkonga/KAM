#!/bin/sh
set -eu
cd "$(dirname "$0")"
if [ ! -f .env ]; then
  echo "Créez deploy/.env à partir de .env.example" >&2
  exit 1
fi
set -a
# shellcheck disable=SC1091
. ./.env
set +a
: "${DB_PASSWORD:?}"
: "${DB_MIGRATION_PASSWORD:?}"
: "${VIABILITY_KEY:?}"
: "${VAPID_PUBLIC_KEY:?}"
: "${VAPID_PRIVATE_KEY:?}"
: "${EMAIL_WEBHOOK_SECRET:?}"
: "${SMTP_HOST:?}"

previous=""
if [ -f .kam-version ]; then
  previous=$(cat .kam-version)
fi
version=$(git -C .. rev-parse --short HEAD)
export KAM_VERSION="$version"
docker compose build
docker compose up -d

healthy=0
i=0
while [ "$i" -lt 18 ]; do
  if curl -fsS "${APP_BASE_URL:-http://127.0.0.1}/api/health" >/dev/null; then
    healthy=1
    break
  fi
  i=$((i + 1))
  sleep 5
done

if [ "$healthy" -ne 1 ]; then
  echo "La santé a échoué. Retour à la version précédente si elle existe." >&2
  if [ -n "$previous" ]; then
    KAM_VERSION="$previous" docker compose up -d
  else
    docker compose down
  fi
  exit 1
fi
printf '%s\n' "$version" > .kam-version
echo "Déployé $version"
