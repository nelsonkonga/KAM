#!/bin/sh
set -eu
cd "$(dirname "$0")"
chain=$(docker compose exec -T postgres psql -U postgres -d kam -tA -c "SELECT verify_registry_chain()")
chain=$(printf '%s' "$chain" | tr -d '[:space:]')
if [ -n "$chain" ]; then
  echo "Chaîne du registre rompue à l'entrée $chain" >&2
  exit 1
fi
echo "Chaîne du registre intacte"
