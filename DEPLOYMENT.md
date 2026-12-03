# Deployment Guide: Backend on AWS EC2, Frontend on Vercel

```
                 https://<project>.vercel.app                 https://api.<your-domain>
 Browser ───────► Vercel (React build, CDN) ──── API calls ───► EC2 ─ nginx :443 ──┬─► gateway1 ─┐
                                                 + wss://                          └─► gateway2 ─┴─► 6 services
                                                                                                    │      │
                                                                                                 MongoDB RabbitMQ
```

- **Frontend:** Vercel builds `frontend/` from GitHub and serves it over HTTPS from its CDN.
- **Backend:** one EC2 instance runs the whole `docker-compose` stack. nginx (HTTPS) is the only thing exposed; MongoDB, RabbitMQ, the services and the gateways stay on the private Docker network.

---

## 0. Vercel or S3 for the frontend?

**Use Vercel.** For this project it's less work, and the result is the same.

| | **Vercel** ✅ | **S3 (+ CloudFront)** |
|---|---|---|
| HTTPS | Automatic, free | S3 website hosting is **HTTP only**; you need CloudFront in front for HTTPS |
| Deploys | Every `git push` auto-builds and deploys | Build locally or in CI, upload to S3, invalidate the CloudFront cache |
| React Router page refresh (`/restaurant/123`) | Already handled by [frontend/vercel.json](frontend/vercel.json) | Configure CloudFront error pages (403/404 → `/index.html`, 200) |
| Preview URL per branch / PR | Yes | No |
| Cost | Free (Hobby plan, non-commercial) | A few cents a month |
| Setup time | ~5 minutes | ~30–60 minutes |

S3 + CloudFront is worth it later if you want **everything on AWS**. A bonus there is that CloudFront can serve the frontend and route `/api/*` to EC2 under one domain, so there's no CORS at all. The outline is at the end of this guide.

---

## 1. What you need

| Thing | Why | Cost |
|---|---|---|
| AWS account | EC2 instance | Pay-as-you-go (see section 13) |
| Vercel account (sign up with GitHub) | Frontend hosting | Free |
| **A domain name** | Browsers block an `https://` page (Vercel) from calling an `http://` API ("mixed content"), so the API needs HTTPS, and HTTPS certificates need a domain | Free with DuckDNS, or a cheap domain (~₹100–800/year) |
| Your GitHub repo | EC2 and Vercel both pull the code from it | — |
| Your local `.env` files | They hold the secrets; they're not in git | — |

**Getting a domain:**
- **Free:** [duckdns.org](https://www.duckdns.org) → sign in → create a subdomain, e.g. `tomato-api` → your API domain is `tomato-api.duckdns.org`.
- **Paid:** buy one (Namecheap, GoDaddy, Hostinger, Cloudflare…) and use a subdomain like `api.yourdomain.com`.

> Let's Encrypt won't issue certificates for EC2's own `ec2-…amazonaws.com` hostnames, so you do need one of the two.

**Set a budget alert first:** AWS Console → *Billing and Cost Management → Budgets → Create budget → Monthly cost budget*, e.g. $10, with an email alert.

---

## 2. Launch the EC2 instance

AWS Console → **EC2** → top-right region: **Asia Pacific (Mumbai) ap-south-1** (closest to India) → **Launch instance**.

| Setting | Value |
|---|---|
| Name | `tomato-backend` |
| AMI | **Ubuntu Server 24.04 LTS**, 64-bit (x86) |
| Instance type | **t3.small** (2 GB RAM) minimum, with swap (section 4). **t3.medium** (4 GB) is comfortable. 1 GB instances (t2.micro / t3.micro) can't build and run 11 containers |
| Key pair | **Create new key pair** → name `tomato-key`, type RSA, format **.pem** → it downloads `tomato-key.pem`. Keep it safe; you can't download it again |
| Network → Security group | **Create security group** with these inbound rules: |
| | **SSH**, port 22, source **My IP** |
| | **HTTP**, port 80, source **Anywhere (0.0.0.0/0)** |
| | **HTTPS**, port 443, source **Anywhere (0.0.0.0/0)** |
| Storage | **30 GiB gp3** (the default 8 GB fills up with Docker images) |

Click **Launch instance**.

### Give it a fixed IP (Elastic IP)

Without this, the public IP changes every time the instance stops.

EC2 → **Elastic IPs** → **Allocate Elastic IP address** → **Allocate** → select it → **Actions → Associate Elastic IP address** → choose `tomato-backend` → **Associate**.

Write down the IP. This guide calls it `<EIP>`.

---

## 3. Connect from Windows

In PowerShell, in the folder where `tomato-key.pem` is (e.g. Downloads):

```powershell
# ssh refuses keys other users can read, so lock the file to you (one time)
icacls tomato-key.pem /inheritance:r
icacls tomato-key.pem /grant:r "$($env:USERNAME):(R)"

ssh -i tomato-key.pem ubuntu@<EIP>
```

Type `yes` at the fingerprint question. You're now on the server (`ubuntu@ip-…:~$`). All commands in sections 4–9 run **on the server** unless marked *(local)*.

---

## 4. Install Docker and add swap

```bash
sudo apt update && sudo apt upgrade -y

# Docker Engine + Compose plugin (official install script)
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker ubuntu

# 2 GB swap: stops builds from running out of memory on small instances
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab

exit
```

Log back in (`ssh -i tomato-key.pem ubuntu@<EIP>`) so the `docker` group applies, then check:

```bash
docker --version
docker compose version
free -h          # Swap: 2.0Gi
```

---

## 5. Get the code and the `.env` files onto the server

### 5.1 Clone the repo (server)

```bash
git clone https://github.com/anurag211824/project1.git ~/tomato
cd ~/tomato
```

(If the repo is private, GitHub asks for a username plus a **Personal Access Token** as the password.)

### 5.2 Copy the `.env` files *(local, PowerShell)*

The secrets aren't in git, so copy them from your PC. From the project root:

```powershell
cd C:\ResumeProject\tomato-code
tar -czf envs.tgz .env backend/gateway/.env backend/services/auth/.env backend/services/restaurant/.env backend/services/utils/.env backend/services/realtime/.env backend/services/rider/.env backend/services/admin/.env
scp -i $HOME\Downloads\tomato-key.pem envs.tgz ubuntu@<EIP>:~/tomato/
Remove-Item envs.tgz
```

### 5.3 Unpack them (server)

```bash
cd ~/tomato
tar -xzf envs.tgz && rm envs.tgz
chmod 600 .env backend/gateway/.env backend/services/*/.env
```

The `localhost` URLs inside the service `.env` files don't matter: `docker-compose.yml` replaces them with container names.

### 5.4 Set production values in the root `.env` (server)

```bash
nano .env
```

Make it look like this (see [.env.example](.env.example)):

```env
RABBITMQ_USER=tomato
RABBITMQ_PASS=<a long random password>
HTTP_PORT=80
FRONTEND_URL=https://<your-project>.vercel.app
API_DOMAIN=api.yourdomain.com
```

- **Set `RABBITMQ_PASS` now.** RabbitMQ only reads it the first time its data volume is created.
- **`FRONTEND_URL`:** your Vercel URL is `https://<vercel-project-name>.vercel.app`. Put the name you'll use in section 9 now, or fix it later (section 10).
- **Don't add `COMPOSE_FILE` yet.** It switches nginx to HTTPS, which needs the certificate from section 7.

Save with Ctrl+O, Enter, Ctrl+X. Generate random values with `openssl rand -hex 24`.

---

## 6. Start the backend (HTTP first)

```bash
cd ~/tomato
docker compose up -d --build      # first build: ~5–15 min on a t3.small
docker compose ps
```

All 11 containers should be `running`, with `mongo` and `rabbitmq` `(healthy)`. Then check:

```bash
curl http://localhost/health        # {"status":"ok","instance":"gateway1",...}
```

and in your browser: `http://<EIP>/health`. If that works, the backend is up.

If a container keeps restarting: `docker compose logs --tail 50 <name>`.

---

## 7. Domain + HTTPS

### 7.1 Point the domain at the server

- **DuckDNS:** on duckdns.org, put `<EIP>` in the **current ip** box of your subdomain → **update ip**.
- **Own domain:** in your registrar's DNS settings, add an **A record**: name `api`, value `<EIP>`.

Check it *(local)*: `nslookup api.yourdomain.com` should return `<EIP>`. It can take a few minutes.

### 7.2 Get a Let's Encrypt certificate (server)

```bash
sudo snap install --classic certbot
sudo ln -sf /snap/bin/certbot /usr/bin/certbot

cd ~/tomato
docker compose stop nginx          # certbot needs port 80 for a moment

sudo certbot certonly --standalone \
  -d api.yourdomain.com \
  -m you@example.com --agree-tos --no-eff-email -n
```

It should say *Successfully received certificate*, saved under `/etc/letsencrypt/live/api.yourdomain.com/`.

### 7.3 Switch nginx to HTTPS

```bash
echo 'COMPOSE_FILE=docker-compose.yml:docker-compose.prod.yml' >> .env
docker compose up -d
docker compose ps nginx            # running, ports 80 and 443
curl https://api.yourdomain.com/health
```

[docker-compose.prod.yml](docker-compose.prod.yml) swaps nginx to [nginx/nginx.prod.conf.template](nginx/nginx.prod.conf.template):
- HTTPS on 443, with the domain filled in from `API_DOMAIN`.
- Port 80 redirects to HTTPS.
- `wss://` WebSockets are passed through.

Because of the `COMPOSE_FILE` line, every plain `docker compose …` command now includes it.

### 7.4 Automatic renewal

Certificates last 90 days, and certbot renews them automatically. Renewing needs port 80 briefly, so tell certbot to stop nginx for those few seconds:

```bash
printf '#!/bin/sh\ndocker stop tomato-nginx-1\n'  | sudo tee /etc/letsencrypt/renewal-hooks/pre/stop-nginx.sh
printf '#!/bin/sh\ndocker start tomato-nginx-1\n' | sudo tee /etc/letsencrypt/renewal-hooks/post/start-nginx.sh
sudo chmod +x /etc/letsencrypt/renewal-hooks/pre/stop-nginx.sh /etc/letsencrypt/renewal-hooks/post/start-nginx.sh

sudo certbot renew --dry-run       # should end with "Congratulations, all simulated renewals succeeded"
```

---

## 8. Seed the database

The production database starts empty.

> **Don't keep the default demo password (`tomato123`) in production.** The repo is public, and by default `customer@tomato.test` is an **admin**.

```bash
cd ~/tomato
docker compose cp scripts/seed.js mongo:/tmp/seed.js
docker compose exec -e SEED_PASSWORD='<demo password>' -e SEED_CUSTOMER_ROLE=customer \
  mongo mongosh --quiet Zomato_Clone /tmp/seed.js
```

That creates the 10 restaurants plus customer, rider and seller demo accounts with **your** password, and no admin. To make yourself admin, sign up in the app first, then:

```bash
docker compose exec mongo mongosh --quiet Zomato_Clone \
  --eval 'db.users.updateOne({email:"you@example.com"},{$set:{role:"admin"}})'
```

Log out and back in to get the new role. Restaurants are placed around Phulwari, Patna; to put them near you, add `-e SEED_LAT=<lat> -e SEED_LNG=<lng>` to the seed command.

---

## 9. Deploy the frontend on Vercel

1. Go to [vercel.com](https://vercel.com) → **Sign up with GitHub**.
2. **Add New… → Project** → **Import** your repo (`project1`).
3. Configure:

   | Setting | Value |
   |---|---|
   | Project Name | e.g. `tomato` → URL `https://tomato.vercel.app` (Vercel adds a suffix if taken) |
   | Framework Preset | **Vite** |
   | **Root Directory** | **`frontend`** (click *Edit*) |
   | Build Command | `npm run build` (default) |
   | Output Directory | `dist` (default) |

4. **Environment Variables** (`frontend/.env` isn't in git, so add them here):

   | Name | Value |
   |---|---|
   | `VITE_API_URL` | `https://api.yourdomain.com` (**https**, no trailing slash) |
   | `VITE_INTERNAL_SERVICE_KEY` | same value as `INTERNAL_SERVICE_KEY` in your service `.env` files (the rider's live location needs it, see known issues in [LOCAL_SETUP.md](LOCAL_SETUP.md)) |
   | `VITE_STRIPE_PUBLISHABLE_KEY` | your `pk_test_…`, or any placeholder if you only use Razorpay |

5. **Deploy.** When it finishes, copy the URL from **Project → Settings → Domains**, e.g. `https://tomato.vercel.app`.

`VITE_*` values are built into the JavaScript at build time. After changing one, go to **Deployments → ⋯ → Redeploy**.

---

## 10. Connect the two

### 10.1 Tell the backend the frontend's URL (server)

If the URL differs from what you put in section 5.4:

```bash
cd ~/tomato
nano .env                          # FRONTEND_URL=https://tomato.vercel.app  (exact, no trailing slash)
docker compose up -d               # recreates the containers that use it
```

It's used for the gateway's CORS responses and for Stripe's success/cancel redirects.

### 10.2 Google sign-in

Google Cloud Console → **APIs & Services → Credentials** → your OAuth client → **Authorized JavaScript origins** → **+ Add URI**:

```
https://tomato.vercel.app
```

Save, and wait 5–10 minutes. Keep `http://localhost` and `http://localhost:5173` for local work.

---

## 11. Final check

Open `https://<project>.vercel.app` (phone or PC) and walk through:

- [ ] Login with email/password, and with Google
- [ ] Allow location → restaurants appear. HTTPS means **phones can use GPS now**, too
- [ ] Open a restaurant → add to cart → add an address → **Pay with Razorpay** (test card `4111 1111 1111 1111`)
- [ ] Seller account sees the order appear live; rider gets the request

In DevTools → **Network**:
- API calls go to `https://api.yourdomain.com/api/...`.
- Under **WS**, `wss://api.yourdomain.com/socket.io/...` shows status **101**.

---

## 12. Deploying updates

| What changed | What to do |
|---|---|
| Frontend code | `git push` → Vercel rebuilds and deploys automatically |
| Backend code | On the server: `cd ~/tomato && git pull && docker compose up -d --build` |
| One service only | `docker compose up -d --build restaurant` |
| A server `.env` | `docker compose up -d` (recreates what changed) |
| A Vercel env variable | Vercel → Deployments → Redeploy |

---

## 13. Running it

| Task | Command (server, in `~/tomato`) |
|---|---|
| Status | `docker compose ps` |
| Memory / CPU per container | `docker stats` |
| Logs | `docker compose logs -f --tail 100 gateway1 gateway2 nginx` |
| One service's logs | `docker compose logs -f --tail 100 restaurant` |
| Restart everything | `docker compose restart` |
| **Back up MongoDB** | `docker compose exec -T mongo mongodump --archive --gzip --db Zomato_Clone > backup-$(date +%F).gz` |
| Restore a backup | `docker compose exec -T mongo mongorestore --archive --gzip --drop < backup-YYYY-MM-DD.gz` |
| Copy a backup to your PC *(local)* | `scp -i tomato-key.pem ubuntu@<EIP>:~/tomato/backup-*.gz .` |

The containers have `restart: unless-stopped`, so they come back by themselves after a server reboot.

**Rough monthly cost (check the AWS pricing page for your region):**
- **EC2:** t3.small ≈ US$15, or t3.medium ≈ US$30.
- **Public IPv4 address:** ≈ US$3.6.
- **30 GB storage:** ≈ US$2.5.
- **Vercel:** free.

**Stopping the instance** (EC2 → *Instance state → Stop*) ends the compute charge. Storage and the Elastic IP are still billed. To stop all charges, terminate the instance and **release** the Elastic IP.

---

## 14. Troubleshooting

| Symptom | Cause / fix |
|---|---|
| Browser console: **Mixed Content** blocked | `VITE_API_URL` on Vercel is `http://`. Set it to `https://…` and redeploy |
| Browser console: **CORS error** on every call | Usually the API isn't reachable at all. Open `https://api.yourdomain.com/health`. If that works, make sure `FRONTEND_URL` exactly matches the Vercel URL |
| `nginx` keeps restarting | `docker compose logs nginx`. `cannot load certificate` → `API_DOMAIN` doesn't match the domain in `certbot certonly`, or the certificate wasn't issued. `duplicate "log_format"` → you have an old nginx config |
| certbot: *Timeout during connect* / *unauthorized* | DNS doesn't point at `<EIP>` yet, port 80 isn't open in the security group, or nginx was still running (`docker compose stop nginx`) |
| Build gets *Killed* / takes forever | Out of memory. Check `free -h` shows swap (section 4), or use a t3.medium |
| `ssh: connect … timed out` | Your home IP changed. Edit the security group's SSH rule → *My IP* |
| Google: `origin_mismatch` | Add the exact Vercel URL to *Authorized JavaScript origins* (section 10.2) and wait a few minutes |
| No restaurants | Location blocked, or you're more than 5 km from the seeded restaurants. Re-seed with `SEED_LAT`/`SEED_LNG` (section 8) |
| WebSocket fails (no live updates) | DevTools → WS tab. The URL must be `wss://api…`. Check `docker compose logs realtime gateway1 gateway2` |
| Page refresh on Vercel gives 404 | `frontend/vercel.json` is missing from the deploy, or Root Directory isn't `frontend` |

---

## 15. Security checklist

- [ ] Security group allows only **22 (your IP), 80, 443**. MongoDB, RabbitMQ, the services and the gateways aren't published.
- [ ] Strong `RABBITMQ_PASS` and seed password; no `tomato123` admin in production.
- [ ] `.env` files on the server are `chmod 600`. They're never committed (see [GITHUB_GUIDE.md](GITHUB_GUIDE.md)).
- [ ] Optionally use **new** `JWT_SEC` and `INTERNAL_SERVICE_KEY` values for production, the same in every service `.env`, the gateway `.env`, and Vercel's `VITE_INTERNAL_SERVICE_KEY`.
- [ ] Backups (section 13) before risky changes.
- [ ] AWS budget alert set (section 1).

---

## Appendix: S3 + CloudFront instead of Vercel (outline)

1. **S3:** create a bucket (keep *Block all public access* **on**). Build locally with `VITE_API_URL=https://api.yourdomain.com` set, then upload: `aws s3 sync frontend/dist s3://<bucket> --delete`.
2. **CloudFront:** create a distribution with the bucket as origin, using **Origin Access Control** so only CloudFront can read the bucket. Set *Default root object* = `index.html`.
3. **SPA routing:** under *Error pages*, map 403 and 404 → `/index.html` with response code 200.
4. **HTTPS on your domain:** request a certificate in **ACM (us-east-1)**, attach it to the distribution, and point your domain at CloudFront.
5. **Optional, removes CORS:** add EC2 as a second origin with a behavior `/api/*` and `/socket.io/*` → EC2 (caching disabled, all headers forwarded). The frontend and API then share one domain.
6. **Every deploy:** build → `aws s3 sync` → `aws cloudfront create-invalidation --distribution-id <id> --paths "/*"`.
