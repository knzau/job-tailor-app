# CV & Cover Letter Tailor — public web app

A small web tool: a visitor pastes a job (link or description), uploads a CV,
and downloads a tailored CV + short cover letter as Word (.docx) files.

It works with **any OpenAI-compatible LLM**, including free tiers:

| Provider | Free tier (June 2026) | Get a key |
|----------|----------------------|-----------|
| **Google Gemini** (recommended) | ~1,500 requests/day, no card | https://aistudio.google.com/apikey |
| **Groq** | very fast, ~1,000 requests/day | https://console.groq.com/keys |
| **OpenRouter** | 28+ free models | https://openrouter.ai/keys |

The AI API key lives only on the server — never in the browser.

---

## How it fits together

```
Browser (public)  ──>  Your VPS  ──>  LLM API (free tier)
  index.html            server.js        Gemini / Groq / OpenRouter
  paste job + CV        parses CV
                        calls LLM
                        builds .docx
```

---

## 1. Run it locally first (recommended)

You need **Node.js 18+**.

```bash
cd job-tailor-app
npm install
cp .env.example .env
# edit .env: paste your API key, pick a provider
npm start
# open http://localhost:3000
```

If it generates documents locally, it will work on the VPS too.

---

## 2. Deploy to your VPS

Assumes a fresh Ubuntu/Debian VPS and a domain you own. Replace
`your-domain.com` and paths as needed.

### 2a. Point the domain at the VPS
In your domain registrar's DNS settings, add an **A record**:
- Host: `@` (and one for `www`) → Value: your VPS public IP
- Wait a few minutes for it to propagate.

### 2b. Install Node + the app on the VPS
```bash
# SSH in, then:
sudo apt update && sudo apt install -y nodejs npm nginx
# (or install Node 20 from NodeSource for a newer version)

# copy the app up (from your computer):
#   scp -r job-tailor-app user@YOUR_VPS_IP:~/

cd ~/job-tailor-app
npm install
cp .env.example .env
nano .env          # paste your API key, set PORT=3000
```

### 2c. Keep it running with PM2
```bash
sudo npm install -g pm2
pm2 start server.js --name job-tailor
pm2 save
pm2 startup        # run the command it prints, so it survives reboots
```

### 2d. Put nginx in front (port 80 → app on 3000)
```bash
sudo nano /etc/nginx/sites-available/job-tailor
```
Paste:
```nginx
server {
    listen 80;
    server_name your-domain.com www.your-domain.com;

    client_max_body_size 6M;   # allows CV uploads up to ~5 MB

    location / {
        proxy_pass http://localhost:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```
Enable it:
```bash
sudo ln -s /etc/nginx/sites-available/job-tailor /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```
Now `http://your-domain.com` should load the tool.

### 2e. Add HTTPS (free, automatic)
```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com -d www.your-domain.com
```
Certbot edits nginx for you and auto-renews. Your site is now on **https://**.

---

## 3. Important for a PUBLIC tool

- **It costs money / quota per use.** Anyone who finds the URL can run the LLM.
  The free tiers above have daily caps, so worst case the tool stops until the
  next day rather than charging you — but keep an eye on it.
- **Rate limiting is built in.** Tune it in `.env`:
  `RATE_MAX_REQUESTS` per `RATE_WINDOW_MINUTES` (default 10 per 15 min, per IP).
- **Upload size is capped** at 5 MB (and nginx at 6 MB).
- **Want it private instead?** Easiest option: add HTTP Basic Auth in nginx
  (`htpasswd`) so only people with a password can open the page.

---

## 4. Files

| File | What it is |
|------|-----------|
| `server.js` | Backend: CV parsing, LLM call, .docx generation, rate limiting |
| `public/index.html` | The web page visitors see |
| `.env.example` | Config template — copy to `.env` |
| `package.json` | Dependencies |

Test scaffold files `_test.js` and `_mock.js` are leftovers and safe to delete.

---

## 5. Common issues

- **"Missing LLM_BASE_URL…" on start** → you didn't create `.env` from `.env.example`.
- **Domain not loading** → DNS not propagated yet, or nginx not reloaded.
- **502 Bad Gateway** → the Node app isn't running; check `pm2 logs job-tailor`.
- **Model returns messy text** → try a stronger model (e.g. Gemini 2.0 Flash) in `.env`.
