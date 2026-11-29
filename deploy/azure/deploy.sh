#!/bin/sh
# Construit les images Docker, les pousse dans Azure Container Registry,
# puis lance l'API et la viabilité dans Container Apps. La base reste Supabase.
#
# KAM_IMAGE_BUILD=docker (défaut) compile avec Docker, puis pousse les images.
# KAM_IMAGE_BUILD=acr compile dans le registre. Azure for Students refuse ce mode.
# KAM_SKIP_ENV_FILE=1 lit les variables déjà présentes, sans deploy/.env.cloud.
set -eu
cd "$(dirname "$0")"
root=$(cd ../.. && pwd)
env_file="$root/deploy/.env.cloud"
build_mode=${KAM_IMAGE_BUILD:-docker}

if ! command -v az >/dev/null 2>&1; then
  echo "Le CLI Azure (az) est absent." >&2
  exit 1
fi
if [ "$build_mode" != docker ] && [ "$build_mode" != acr ]; then
  echo "KAM_IMAGE_BUILD vaut docker ou acr." >&2
  exit 1
fi
if [ "$build_mode" = docker ] && ! command -v docker >/dev/null 2>&1; then
  echo "Docker est absent. Le chemin sans Docker local est GitHub Actions, décrit dans docs/deploiement.md." >&2
  exit 1
fi
if [ "${KAM_SKIP_ENV_FILE:-}" != 1 ]; then
  if [ ! -f "$env_file" ]; then
    echo "Créez deploy/.env.cloud à partir de deploy/.env.cloud.example" >&2
    exit 1
  fi
  set -a
  # shellcheck disable=SC1090
  . "$env_file"
  set +a
fi

: "${AZURE_RESOURCE_GROUP:?}"
: "${AZURE_LOCATION:?}"
: "${AZURE_ACR_NAME:?}"
: "${APP_BASE_URL:?}"
: "${CORS_ORIGINS:?}"
: "${DB_URL:?}"
: "${FLYWAY_URL:?}"
: "${DB_USER:?}"
: "${DB_PASSWORD:?}"
: "${DB_MIGRATION_USER:?}"
: "${DB_MIGRATION_PASSWORD:?}"
: "${VIABILITY_KEY:?}"
: "${VAPID_PUBLIC_KEY:?}"
: "${VAPID_PRIVATE_KEY:?}"
: "${EMAIL_WEBHOOK_SECRET:?}"
: "${SMTP_HOST:?}"

tag=${KAM_VERSION:-$(git -C "$root" rev-parse --short HEAD)}
identity="${AZURE_ACR_NAME}puller"

az group create --name "$AZURE_RESOURCE_GROUP" --location "$AZURE_LOCATION" --output none
az deployment group create \
  --resource-group "$AZURE_RESOURCE_GROUP" \
  --name kam-registry \
  --template-file acr.bicep \
  --parameters location="$AZURE_LOCATION" acrName="$AZURE_ACR_NAME" identityName="$identity" \
  --output none

login_server=$(az deployment group show \
  --resource-group "$AZURE_RESOURCE_GROUP" \
  --name kam-registry \
  --query properties.outputs.loginServer.value \
  --output tsv)
puller_id=$(az deployment group show \
  --resource-group "$AZURE_RESOURCE_GROUP" \
  --name kam-registry \
  --query properties.outputs.pullerId.value \
  --output tsv)

if [ "$build_mode" = docker ]; then
  principal=$(az account show --query user.name --output tsv)
  acr_id=$(az acr show --name "$AZURE_ACR_NAME" --resource-group "$AZURE_RESOURCE_GROUP" --query id --output tsv)
  role_err=$(mktemp)
  if az role assignment create \
    --assignee "$principal" \
    --role AcrPush \
    --scope "$acr_id" \
    --output none 2>"$role_err"; then
    echo "Droit d'envoi ajouté sur le registre. Attente de la propagation." >&2
    sleep 20
  elif grep -qi 'already exists' "$role_err"; then
    :
  else
    cat "$role_err" >&2
    rm -f "$role_err"
    exit 1
  fi
  rm -f "$role_err"
  echo "Construction des images." >&2
  docker build -t "$login_server/kam-api:$tag" -f "$root/backend/Dockerfile" "$root/backend"
  docker build -t "$login_server/kam-viability:$tag" -f "$root/viability/Dockerfile" "$root/viability"
  attempt=1
  while [ "$attempt" -le 5 ]; do
    if az acr login --name "$AZURE_ACR_NAME" \
      && docker push "$login_server/kam-api:$tag" \
      && docker push "$login_server/kam-viability:$tag"; then
      break
    fi
    if [ "$attempt" -eq 5 ]; then
      echo "L'envoi des images vers le registre a échoué." >&2
      exit 1
    fi
    echo "Nouvel essai d'envoi dans 30 secondes." >&2
    sleep 30
    attempt=$((attempt + 1))
  done
else
  echo "Construction de kam-api dans Azure Container Registry." >&2
  az acr build --registry "$AZURE_ACR_NAME" --image "kam-api:$tag" --file "$root/backend/Dockerfile" "$root/backend"
  echo "Construction de kam-viability dans Azure Container Registry." >&2
  az acr build --registry "$AZURE_ACR_NAME" --image "kam-viability:$tag" --file "$root/viability/Dockerfile" "$root/viability"
fi

params=$(mktemp)
chmod 600 "$params"
trap 'rm -f "$params"' EXIT
LOGIN_SERVER="$login_server" PULLER_ID="$puller_id" IMAGE_TAG="$tag" PARAMS_PATH="$params" \
  python3 - <<'PY'
import json, os
path = os.environ["PARAMS_PATH"]
def env(name, default=""):
    value = os.environ.get(name)
    if value is None or value == "":
        return default
    return value
values = {
    "location": env("AZURE_LOCATION"),
    "name": "kam",
    "acrLoginServer": env("LOGIN_SERVER"),
    "pullerId": env("PULLER_ID"),
    "imageTag": env("IMAGE_TAG"),
    "appBaseUrl": env("APP_BASE_URL"),
    "corsOrigins": env("CORS_ORIGINS"),
    "dbUrl": env("DB_URL"),
    "flywayUrl": env("FLYWAY_URL"),
    "dbUser": env("DB_USER"),
    "dbMigrationUser": env("DB_MIGRATION_USER"),
    "dbPoolSize": env("DB_POOL_SIZE", "4"),
    "dbPassword": env("DB_PASSWORD"),
    "dbMigrationPassword": env("DB_MIGRATION_PASSWORD"),
    "viabilityKey": env("VIABILITY_KEY"),
    "vapidPublicKey": env("VAPID_PUBLIC_KEY"),
    "vapidPrivateKey": env("VAPID_PRIVATE_KEY"),
    "vapidSubject": env("VAPID_SUBJECT", "mailto:kam@localhost"),
    "emailWebhookSecret": env("EMAIL_WEBHOOK_SECRET"),
    "smtpHost": env("SMTP_HOST"),
    "smtpPort": env("SMTP_PORT", "587"),
    "smtpUser": env("SMTP_USER"),
    "smtpPassword": env("SMTP_PASSWORD"),
    "emailFrom": env("EMAIL_FROM", "noreply@localhost"),
}
with open(path, "w", encoding="utf-8") as handle:
    json.dump({key: {"value": value} for key, value in values.items()}, handle)
PY

attempt=1
api_url=""
while [ "$attempt" -le 3 ]; do
  if api_url=$(az deployment group create \
    --resource-group "$AZURE_RESOURCE_GROUP" \
    --name kam-apps \
    --template-file apps.bicep \
    --parameters @"$params" \
    --query properties.outputs.apiUrl.value \
    --output tsv); then
    break
  fi
  if [ "$attempt" -eq 3 ]; then
    echo "Le déploiement des conteneurs a échoué." >&2
    exit 1
  fi
  echo "Le déploiement des conteneurs a échoué. Nouvel essai dans 30 secondes." >&2
  sleep 30
  attempt=$((attempt + 1))
done
printf '%s\n' "$api_url"
echo "Mettez cette URL dans VITE_API_URL sur Vercel, puis relancez le déploiement du frontend." >&2
