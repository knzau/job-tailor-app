# Deployment Guide

How to ship Job Tailor to a Contabo VPS using **PM2** (Node process manager) +
**nginx** (reverse proxy / TLS) + **MongoDB**.

## Architecture

```
Browser ──HTTPS──> nginx (:443)
                     ├── /            → serves client/dist (static React build)
                     └── /api/*       → proxy → Node/Express (PM2, 127.0.0.1:3000)
                                                    └── MongoDB (Atlas or local)
```

**Why nginx?** Not for route protection — auth is handled in-app by better-auth.
nginx terminates HTTPS, serves the frontend efficiently, proxies only `/api` to
Node, and adds edge hardening. The Node port (3000) is bound to localhost and
never exposed publicly.

---

## Part A — Create the GitHub repo (run locally)

A `.gitignore` is already in place; **`.env` is ignored, `.env.example` is kept.**
Verify before pushing that no secret is staged:

```bash
git init -b main
git add -A
git status            # confirm .env is NOT listed
git commit -m "Initial commit"
```

Then create the remote. **Option 1 — GitHub CLI** (install `gh` first):

```bash
gh repo create job-tailor-app --private --source=. --remote=origin --push
```

**Option 2 — manual:** create an empty repo at github.com (no README), then:

```bash
git remote add origin git@github.com:<you>/job-tailor-app.git
git push -u origin main
```

> Rotate the Gemini key that was previously committed in `.env.example` — assume
> it is compromised and issue a new one in Google AI Studio.

---

## Part B — Prepare the VPS (one time)

SSH in as a sudo user, then:

```bash
# Node 20 LTS (the app needs 18+; do NOT use the default 16)
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs nginx git

# PM2 + certbot
sudo npm install -g pm2
sudo apt-get install -y certbot python3-certbot-nginx

# Firewall: SSH + web only. Port 3000 stays private.
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw enable
```

**MongoDB (Atlas):** create a free cluster, add a database user, and under
*Network Access* allow your VPS's public IP. Copy the `mongodb+srv://...` string
into `DATABASE_URL` (remember to URL-encode the password if it has symbols).

**No domain yet? Use a free `nip.io` host.** `<vps-ip>.nip.io` automatically
resolves to your VPS IP, so you get real Let's Encrypt HTTPS *and* a valid Google
OAuth redirect without buying a domain. Wherever this guide says
`app.example.com`, substitute e.g. `203.0.113.10.nip.io`. Swap in a real domain
later by editing `server_name` + the `.env` URLs and re-running certbot.

---

## Part C — First deploy

```bash
# 1. Clone
sudo mkdir -p /var/www && cd /var/www
sudo git clone git@github.com:<you>/job-tailor-app.git job-tailor
sudo chown -R $USER:$USER job-tailor && cd job-tailor

# 2. Secrets — create the real .env at the repo root (never committed)
cp .env.example .env
nano .env
```

Set these for production in `.env`:

| Variable | Production value |
|---|---|
| `NODE_ENV` | `production` |
| `DATABASE_URL` | your Atlas / local Mongo URI |
| `BETTER_AUTH_SECRET`, `JWT_SECRET` | strong random — `openssl rand -base64 32` |
| `BETTER_AUTH_URL` | `https://app.example.com` |
| `CLIENT_URL` | `https://app.example.com` |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | from Google Cloud Console |
| `LLM_BASE_URL` / `LLM_MODEL` / `LLM_API_KEY` | your LLM provider + a fresh key |

```bash
# 3. Install + build (both workspaces)
npm install
npm run build          # builds client/dist and server/dist

# 4. Start the API under PM2
pm2 start ecosystem.config.cjs
pm2 save
pm2 startup            # run the command it prints, to survive reboots
```

```bash
# 5. nginx + TLS
sudo cp deploy/nginx.conf /etc/nginx/sites-available/job-tailor
# edit server_name + root path inside that file to match your domain/repo path
sudo ln -s /etc/nginx/sites-available/job-tailor /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d app.example.com   # issues + wires up HTTPS, auto-renews
```

**Google OAuth:** in the Google Cloud Console add
`https://app.example.com/api/auth/callback/google` to the OAuth client's
authorized redirect URIs.

---

## Part D — Redeploys

```bash
cd /var/www/job-tailor
git pull
npm install            # only if dependencies changed
npm run build
pm2 restart job-tailor
```

(Optional: put these lines in a `deploy.sh` and run it after each push.)

---

## Verifying / troubleshooting

- `pm2 logs job-tailor` — app logs and crashes.
- `curl -i http://127.0.0.1:3000/api/health` — API up locally (expects JSON).
- `https://app.example.com/api/health` — full path through nginx + TLS.
- 502 from nginx → the Node app isn't running (`pm2 status`) or wrong port.
- Auth/login fails in prod → check `BETTER_AUTH_URL`/`CLIENT_URL` match the real
  domain (these feed better-auth `trustedOrigins`).
