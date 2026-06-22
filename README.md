# PixPlace — Community Platform

Plateforme communautaire pour serveur Minecraft : wiki, votes, pages légales et panel d'administration.

---

## Stack

- **Backend** — Express 5 + TypeScript, port `8080`
- **Frontend** — React 19 + Vite + Tailwind CSS 4, port `5000` (dev)
- **Base de données** — PostgreSQL + Drizzle ORM
- **Monorepo** — pnpm workspaces, Node.js 24

---

## Prérequis

- Node.js ≥ 24
- pnpm ≥ 9 (`npm install -g pnpm`)
- PostgreSQL ≥ 15

---

## Variables d'environnement

Crée un fichier `.env` à la racine (ou exporte les variables dans ton shell) :

```env
# Base de données (obligatoire)
DATABASE_URL=postgresql://user:password@localhost:5432/pixplace

# Admin (obligatoire)
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=un-mot-de-passe-solide
ADMIN_JWT_SECRET=une-cle-secrete-longue-et-aleatoire

# Votes serveur-prive.net (optionnel)
SPTOKEN=ton-token-site-1
SPTOKEN2=ton-token-site-2
SPTOKEN3=ton-token-site-3
VOTE_SITE2_URL=https://exemple.com/voter
VOTE_SITE3_URL=https://exemple.com/voter
```

---

## Déploiement local (développement)

### 1. Cloner et installer

```bash
git clone https://github.com/ton-org/pixplace.git
cd pixplace
pnpm install
```

### 2. Préparer la base de données

```bash
# Crée la base de données PostgreSQL
createdb pixplace

# Pousse le schéma Drizzle
DATABASE_URL=postgresql://user:password@localhost:5432/pixplace \
  pnpm --filter @workspace/db run push
```

### 3. Lancer l'API

```bash
DATABASE_URL=... ADMIN_EMAIL=... ADMIN_PASSWORD=... ADMIN_JWT_SECRET=... \
  PORT=8080 pnpm --filter @workspace/api-server run dev
```

L'API tourne sur `http://localhost:8080`.

### 4. Lancer le frontend

```bash
PORT=5000 BASE_PATH=/ pnpm --filter @workspace/web-app run dev
```

Le frontend tourne sur `http://localhost:5000`.  
Il proxie automatiquement `/api` → `http://localhost:8080`.

---

## Déploiement VPS (production)

### 1. Préparer le serveur

```bash
# Ubuntu/Debian
sudo apt update && sudo apt install -y nodejs npm postgresql nginx
npm install -g pnpm pm2

# Crée la base de données
sudo -u postgres createuser --pwprompt pixplace
sudo -u postgres createdb -O pixplace pixplace
```

### 2. Déployer le code

```bash
git clone https://github.com/ton-org/pixplace.git /srv/pixplace
cd /srv/pixplace
pnpm install --frozen-lockfile
```

### 3. Configurer les variables d'environnement

```bash
# /srv/pixplace/.env
DATABASE_URL=postgresql://pixplace:motdepasse@localhost:5432/pixplace
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=mot-de-passe-solide
ADMIN_JWT_SECRET=cle-secrete-64-chars-minimum
SPTOKEN=ton-token-si-disponible
```

### 4. Pousser le schéma et compiler

```bash
cd /srv/pixplace

# Appliquer le schéma BDD
export $(cat .env | xargs) && pnpm --filter @workspace/db run push

# Compiler tout (API + frontend)
pnpm run build
```

La compilation produit :
- `artifacts/api-server/dist/index.mjs` — le serveur Node.js
- `artifacts/web-app/dist/public/` — les fichiers statiques du frontend

### 5. Lancer l'API avec PM2

```bash
cd /srv/pixplace

pm2 start artifacts/api-server/dist/index.mjs \
  --name pixplace-api \
  --node-args="--enable-source-maps" \
  --env production \
  -- \
  2>/dev/null

# Ou avec un fichier ecosystem (recommandé)
cat > ecosystem.config.cjs << 'EOF'
module.exports = {
  apps: [{
    name: 'pixplace-api',
    script: './artifacts/api-server/dist/index.mjs',
    node_args: '--enable-source-maps',
    env: {
      NODE_ENV: 'production',
      PORT: '8080',
    },
    env_file: '.env',
  }]
}
EOF

pm2 start ecosystem.config.cjs
pm2 save
pm2 startup   # puis coller la commande affichée pour démarrer au boot
```

### 6. Configurer Nginx

```bash
sudo nano /etc/nginx/sites-available/pixplace
```

```nginx
server {
    listen 80;
    server_name ton-domaine.com www.ton-domaine.com;

    # Frontend — fichiers statiques
    root /srv/pixplace/artifacts/web-app/dist/public;
    index index.html;

    # SPA : toutes les routes inconnues → index.html
    location / {
        try_files $uri $uri/ /index.html;
    }

    # API — proxy vers l'API Node.js
    location /api/ {
        proxy_pass         http://127.0.0.1:8080;
        proxy_http_version 1.1;
        proxy_set_header   Host              $host;
        proxy_set_header   X-Real-IP         $remote_addr;
        proxy_set_header   X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_set_header   X-Forwarded-Proto $scheme;
        proxy_read_timeout 30s;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/pixplace /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```

### 7. HTTPS avec Certbot (recommandé)

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d ton-domaine.com -d www.ton-domaine.com
```

Certbot modifie automatiquement la config Nginx pour le SSL.

---

## Mise à jour en production

Un script `deploy.sh` automatise toutes les étapes :

```bash
cd /srv/pixplace
./deploy.sh
```

Ce script effectue dans l'ordre :
1. `git pull --ff-only`
2. `pnpm install --frozen-lockfile`
3. Synchronisation du schéma BDD (si `DATABASE_URL` est défini)
4. `pnpm run build` (API + frontend)
5. `pm2 restart pixplace-api --update-env`

> **Prérequis** : le fichier `.env` doit exister à la racine, et l'app PM2 `pixplace-api` doit déjà avoir été démarrée une première fois via `pm2 start ecosystem.config.cjs`.

Pour une mise à jour manuelle sans le script :

```bash
cd /srv/pixplace
git pull
pnpm install --frozen-lockfile
pnpm run build
pm2 restart pixplace-api
```

---

## Commandes utiles

| Commande | Description |
|---|---|
| `pnpm install` | Installe toutes les dépendances |
| `pnpm run build` | Compile API + frontend |
| `pnpm run typecheck` | Vérifie les types TypeScript |
| `pnpm --filter @workspace/db run push` | Synchronise le schéma BDD |
| `pnpm --filter @workspace/api-spec run codegen` | Régénère les hooks API depuis l'OpenAPI spec |
| `pm2 logs pixplace-api` | Voir les logs de l'API en prod |
| `pm2 restart pixplace-api` | Redémarrer l'API |

---

## Routes

| URL | Description |
|---|---|
| `/` | Page d'accueil |
| `/wiki` | Wiki communautaire |
| `/vote` | Page de vote |
| `/legal/:slug` | Pages légales |
| `/admin` | Panel d'administration |
| `/api/...` | API REST (JSON) |
