#!/usr/bin/env bash
set -euo pipefail

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ENV_FILE="$APP_DIR/.env"
PM2_APP="pixplace-api"

echo "==> PixPlace deploy — $(date '+%Y-%m-%d %H:%M:%S')"

# --- Charger les variables d'environnement ---
if [[ -f "$ENV_FILE" ]]; then
  set -a
  source "$ENV_FILE"
  set +a
else
  echo "[WARN] Aucun fichier .env trouvé — les variables doivent être déjà exportées."
fi

# --- Git pull ---
echo ""
echo "[1/5] Mise à jour du code..."
cd "$APP_DIR"
git pull --ff-only

# --- Dépendances ---
echo ""
echo "[2/5] Installation des dépendances..."
pnpm install --frozen-lockfile

# --- Schéma BDD (optionnel — ne plante pas si déjà à jour) ---
echo ""
echo "[3/5] Synchronisation du schéma BDD..."
if [[ -n "${DATABASE_URL:-}" ]]; then
  pnpm --filter @workspace/db run push --accept-data-loss 2>/dev/null || \
  pnpm --filter @workspace/db run push
  echo "    Schéma BDD OK."
else
  echo "    [SKIP] DATABASE_URL non défini, schéma ignoré."
fi

# --- Build ---
echo ""
echo "[4/5] Compilation (API + frontend)..."
pnpm run build

# --- Redémarrage PM2 ---
echo ""
echo "[5/5] Redémarrage de l'API ($PM2_APP)..."
if pm2 describe "$PM2_APP" &>/dev/null; then
  pm2 restart "$PM2_APP" --update-env
  echo "    API redémarrée."
else
  echo "    [WARN] L'app PM2 '$PM2_APP' est introuvable."
  echo "    Lance d'abord : pm2 start ecosystem.config.cjs"
  exit 1
fi

echo ""
echo "Déploiement terminé."
pm2 show "$PM2_APP" | grep -E "status|restarts|uptime" || true
