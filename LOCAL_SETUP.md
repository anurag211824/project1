# Tomato – Setup Guide

A food-delivery app built as **6 Node.js/TypeScript microservices** behind an **API gateway**, with a **React (Vite) frontend**. The services talk through **MongoDB**, **RabbitMQ** and **Socket.IO**. In Docker, **nginx** load-balances two gateway instances and is the single entry point for the **API only**. The frontend isn't in Docker: locally it runs on the Vite dev server, and in production it's hosted on **Vercel**.

> **Names:** the app's user-facing brand is **Savorly** (logo, page titles, payment screen). Internal names deliberately still say *tomato*: the folder, Docker containers and volumes, the `Zomato_Clone` database and the `@tomato.test` demo accounts. Renaming those would break existing data and deployments.

Two ways to run it locally, plus production:

| | **A. Local dev** (section 6) | **B. Docker backend** (section 7) | **Production** ([DEPLOYMENT.md](DEPLOYMENT.md)) |
|---|---|---|---|
| Services + gateway | Node on your machine (`npm run dev`, auto-reload) | Docker containers | Docker containers on AWS EC2 |
| MongoDB + RabbitMQ | Docker containers | Docker containers | Docker containers on EC2 |
| nginx | not used | API only: load-balances `gateway1` + `gateway2` on port 80 | same, plus HTTPS on 443 |
| Frontend | Vite dev server | Vite dev server | Vercel |
| API URL the frontend calls (`VITE_API_URL`) | `http://localhost:8000` (gateway) | `http://localhost` (nginx) | `https://api.<your-domain>` |
| Open the app at | http://localhost:5173 | http://localhost:5173 | `https://<project>.vercel.app` |
| Use it for | writing backend code | testing the production-like backend | the live site |

### Quick start (this machine runs option B, Docker backend)

All `.env` files already exist. Every day:

1. Start **Docker Desktop** and wait until it says *Engine running*.
2. Start the backend, from the project root in PowerShell:
   ```powershell
   docker compose up -d
   ```
3. Start the frontend, in a **second** PowerShell window:
   ```powershell
   cd C:\ResumeProject\tomato-code\frontend
   $env:VITE_API_URL = "http://localhost"   # point Vite at nginx instead of :8000
   npm run dev
   ```
4. Check http://localhost/health shows `"status":"ok"`, then open **http://localhost:5173**.
5. Log in with `customer@tomato.test` / `tomato123` (customer + admin). Other accounts are in section 8.
6. When done: Ctrl+C in the frontend window, then `docker compose down` (your data is kept).

Opening `http://localhost` on its own gives **404**. That's expected: nginx only serves `/api`, `/socket.io` and `/health` now.

After changing backend code: `docker compose up -d --build`. Frontend changes reload by themselves. Something wrong? `docker compose ps` and `docker compose logs -f <service>`, then see section 10.

Setting up from scratch (new machine or fresh clone)? Follow sections 2–5, then section 7. Deploying? See [DEPLOYMENT.md](DEPLOYMENT.md).

---
## 1. Architecture

### Folder layout

```
tomato-code/
├── backend/
│   ├── gateway/                 API gateway: Express + http-proxy-middleware   :8000
│   └── services/
│       ├── auth/                login (email/password + Google), JWT, roles     :5000
│       ├── restaurant/          restaurants, menu, cart, address, orders        :5001
│       ├── utils/               Cloudinary uploads, Razorpay/Stripe payments    :5002
│       ├── realtime/            Socket.IO server                                :5004
│       ├── rider/               rider profiles, accept & deliver orders         :5005
│       └── admin/               verify restaurants & riders                     :5006
├── frontend/                    React + Vite + Tailwind                         :5173
├── nginx/
│   ├── nginx.conf               API reverse proxy: load balancer + WebSocket proxy, HTTP :80
│   ├── nginx.prod.conf.template the same with HTTPS :443, for EC2 (NGINX_CONF in the server's .env)
│   └── Dockerfile               old (built the frontend into nginx); no longer used
├── .github/workflows/ci-cd.yml  CI (type-check + build) and CD (auto-deploy backend to EC2)
├── scripts/
│   ├── seed.js                  demo data (60 restaurants in 11 cities, test accounts)
│   └── deploy.sh                runs on EC2: pull, rebuild, health check (used by CI/CD)
├── docker-compose.yml           backend stack: option B locally, and production on EC2
├── start-all.ps1 / stop-all.ps1 start/stop everything for local dev (option A)
├── .env / .env.example          values docker-compose substitutes (option B and production)
├── DEPLOYMENT.md                deploy: backend on EC2, frontend on Vercel, CI/CD
├── GITHUB_GUIDE.md              git / GitHub workflow
├── .gitattributes               keeps .sh files in Linux line endings
└── .gitignore                   keeps every .env and node_modules out of git
```

### How a request travels

```
A. Local dev
   Browser (Vite :5173) ──► gateway :8000 ──► auth / restaurant / utils / realtime / rider / admin

B. Docker backend
   Browser (Vite :5173) ──► nginx :80 ──┬──► gateway1 :8000 ──┐
                                        └──► gateway2 :8000 ──┴──► auth / restaurant / utils / realtime / rider / admin
                                                                             │                │
                                                                          MongoDB          RabbitMQ

Production (DEPLOYMENT.md)
   Browser (Vercel, https) ──► nginx :443 on EC2 ──► gateway1 / gateway2 ──► services
```

- The **frontend knows exactly one URL**, `VITE_API_URL` (see [frontend/src/main.tsx](frontend/src/main.tsx)). It never calls a service directly.
- **The frontend and API are always on different origins** (`:5173` vs `:8000` or `:80` locally; `vercel.app` vs your API domain in production), so CORS applies. The services allow any origin. The gateway's own responses (`/health`, 404s) allow the origin(s) in `FRONTEND_URL`.
- **Services call each other directly** (e.g. restaurant → utils for image uploads), never through the gateway. Those calls carry an `x-internal-key` header equal to `INTERNAL_SERVICE_KEY`.
- In Docker, **only nginx is reachable** from your machine: port 80, plus 443 in production. MongoDB, RabbitMQ (including its dashboard), the services and the gateways stay on the internal Docker network.

### What the gateway does

[backend/gateway/src](backend/gateway/src):

1. **Routes** each request by path prefix. The table lives in [config.ts](backend/gateway/src/config.ts):

   | Path prefix | Service |
   |---|---|
   | `/api/auth` | auth |
   | `/api/restaurant`, `/api/item`, `/api/cart`, `/api/address`, `/api/order` | restaurant |
   | `/api/payment` | utils |
   | `/api/rider` | rider |
   | `/api/v1/admin`, `/api/v1/verify` | admin |
   | `/api/v1/internal`, `/socket.io` (WebSocket) | realtime |
   | `/health` | the gateway itself; shows which instance answered |

2. **Blocks internal-only endpoints** with 404: `/api/upload`, `/api/order/payment`, `/api/order/assign/rider`, `/api/order/current/rider`, `/api/order/update/status/rider`.
3. **Reads the JWT** (if any) and forwards `x-user-id` / `x-user-role` to the service. It also strips those headers if a client sends them, so they can't be spoofed. It never rejects a request itself: each service still verifies the token and returns its own 401.
4. **Returns `502 {"message":"<service> service is unavailable"}`** when a service is down, and adds an `x-gateway-instance` header to every response.
5. **Adds CORS headers to its own responses** (`/health`, the 404 fallback) for the origins in `CORS_ORIGINS`, or `FRONTEND_URL` if that isn't set (comma-separated). Proxied responses keep the CORS headers the services set.

`http-proxy-middleware` is used (rather than `express-http-proxy`) because it can forward **WebSocket upgrades** for Socket.IO.

### Event flow between services

```
Customer pays ──► utils ──(PAYMENT_QUEUE)──► restaurant ──► marks order paid ──► realtime ──► seller's screen
Seller marks "ready" ──► restaurant ──(ORDER_READY_QUEUE)──► rider service ──► realtime ──► nearby riders
Rider accepts / updates status ──► rider ──HTTP (x-internal-key)──► restaurant ──► realtime ──► customer's screen
```

---

## 2. Prerequisites

| Tool | Version | Needed for |
|---|---|---|
| Node.js | 22+ (Node 24 works) | A |
| npm | 10+ | A |
| Docker Desktop | recent | A (MongoDB + RabbitMQ) and B (everything) |

---

## 3. Accounts and keys you need

| Service | Needed? | What it's for | Where the keys go |
|---|---|---|---|
| **Google OAuth** | Optional (email/password login works without it) | "Continue with Google" | `backend/services/auth/.env` + `frontend/src/main.tsx` |
| **Cloudinary** | **Required**: utils won't start without it | Restaurant, menu and rider images | `backend/services/utils/.env` |
| **Razorpay** (test mode) | Required for checkout (or Stripe) | Payments | `backend/services/utils/.env` |
| **Stripe** (test mode) | Optional | Alternative payments. Invite-only in India, so Razorpay is the practical choice | `backend/services/utils/.env` + `frontend/.env` |

### Google OAuth

1. [Google Cloud Console](https://console.cloud.google.com/) → *APIs & Services* → *Credentials* → *Create OAuth client ID* → **Web application**.
2. **Authorized JavaScript origins:** add **`http://localhost:5173`**. That covers options A and B, since the app always runs on Vite's port locally. For production, also add your Vercel URL ([DEPLOYMENT.md](DEPLOYMENT.md), section 10.2). `http://localhost` (port 80) is no longer needed, because nginx doesn't serve pages any more.
3. No redirect URI is needed; the backend uses the `postmessage` flow.
4. Put the **Client ID** in **both** `GOOGLE_CLIENT_ID` (auth `.env`) **and** the `clientId` in [frontend/src/main.tsx](frontend/src/main.tsx). They must match.
5. Put the **Client Secret** in `GOOGLE_CLIENT_SECRET` (auth `.env`).
6. If the consent screen is in *Testing* mode, add your Google accounts as test users.

### Cloudinary

https://console.cloudinary.com → **Settings → API Keys**. Copy the **Cloud name**, **API Key** and **API Secret**.

> Use a key with upload permission (the **Root/Admin** key). A restricted key passes the connection test but every upload fails with `403 ... missing permissions (actions=["create"])`.

### Razorpay

https://dashboard.razorpay.com → switch to **Test Mode** → *Account & Settings → API Keys* → **Generate Test Key**. Copy the Key ID (`rzp_test_...`) and Key Secret; the secret is shown only once. Test mode needs no KYC or PAN.

### Stripe (optional)

https://dashboard.stripe.com/test/apikeys → Publishable key (`pk_test_...`) and Secret key (`sk_test_...`). If you skip Stripe, leave the placeholder values in place. Utils still starts; just don't use the Stripe button at checkout.

---

## 4. Environment files

Every app has its own `.env`. They're git-ignored, so on a fresh clone **create them from the templates below**.

### Values that must match across files

| Value | Files | Why |
|---|---|---|
| `JWT_SEC` | auth, restaurant, rider, admin, realtime, **gateway** | auth signs tokens; everyone else verifies them |
| `INTERNAL_SERVICE_KEY` | restaurant, rider, utils, realtime, **and** `VITE_INTERNAL_SERVICE_KEY` in the frontend | service-to-service auth |
| `MONGO_URI` | auth, restaurant, rider, admin | same database |
| `RABBITMQ_URL` | restaurant, rider, utils | same broker (user/password must match the RabbitMQ container) |
| Queue names | `PAYMENT_QUEUE`, `RIDER_QUEUE`, `ORDER_READY_QUEUE` | producers and consumers must agree |

Generate a strong secret with:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

The URLs below are for **local dev**. In Docker you don't edit them: `docker-compose.yml` overrides `MONGO_URI`, `RABBITMQ_URL` and every `*_SERVICE` URL with container names.

### `backend/services/auth/.env`

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017
JWT_SEC=<shared jwt secret>
GOOGLE_CLIENT_ID=<google client id>
GOOGLE_CLIENT_SECRET=<google client secret>
```

### `backend/services/restaurant/.env`

```env
PORT=5001
MONGO_URI=mongodb://localhost:27017
JWT_SEC=<shared jwt secret>
UTILS_SERVICE=http://localhost:5002
REALTIME_SERVICE=http://localhost:5004
INTERNAL_SERVICE_KEY=<shared internal key>
RABBITMQ_URL=amqp://admin:<rabbitmq password>@localhost:5672
PAYMENT_QUEUE=payment_event
RIDER_QUEUE=rider_queue
ORDER_READY_QUEUE=order_ready_queue
```

### `backend/services/utils/.env`

```env
PORT=5002
CLOUD_NAME=<cloudinary cloud name>
CLOUD_API_KEY=<cloudinary api key>
CLOUD_SECRET_KEY=<cloudinary api secret>
RAZORPAY_KEY_ID=<rzp_test_...>
RAZORPAY_KEY_SECRET=<razorpay secret>
STRIPE_SECRET_KEY=<sk_test_... or leave a placeholder>
FRONTEND_URL=http://localhost:5173
RESTAURANT_SERVICE=http://localhost:5001
INTERNAL_SERVICE_KEY=<shared internal key>
RABBITMQ_URL=amqp://admin:<rabbitmq password>@localhost:5672
PAYMENT_QUEUE=payment_event
```

### `backend/services/realtime/.env`

```env
PORT=5004
JWT_SEC=<shared jwt secret>
INTERNAL_SERVICE_KEY=<shared internal key>
```

### `backend/services/rider/.env`

```env
PORT=5005
MONGO_URI=mongodb://localhost:27017
JWT_SEC=<shared jwt secret>
UTILS_SERVICE=http://localhost:5002
REALTIME_SERVICE=http://localhost:5004
RESTAURANT_SERVICE=http://localhost:5001
INTERNAL_SERVICE_KEY=<shared internal key>
RABBITMQ_URL=amqp://admin:<rabbitmq password>@localhost:5672
RIDER_QUEUE=rider_queue
ORDER_READY_QUEUE=order_ready_queue
```

### `backend/services/admin/.env`

```env
PORT=5006
MONGO_URI=mongodb://localhost:27017
JWT_SEC=<shared jwt secret>
DB_NAME=Zomato_Clone
```

> `DB_NAME` **must be `Zomato_Clone`**. The other services hardcode that database name; if it differs, the admin dashboard looks at an empty database.

### `backend/gateway/.env`

```env
PORT=8000
INSTANCE_NAME=gateway-local
JWT_SEC=<shared jwt secret>
AUTH_SERVICE=http://localhost:5000
RESTAURANT_SERVICE=http://localhost:5001
UTILS_SERVICE=http://localhost:5002
REALTIME_SERVICE=http://localhost:5004
RIDER_SERVICE=http://localhost:5005
ADMIN_SERVICE=http://localhost:5006
FRONTEND_URL=http://localhost:5173
```

`FRONTEND_URL` is the origin allowed in CORS headers on the gateway's own responses. In Docker it's overridden from the root `.env`. To allow several origins, set `CORS_ORIGINS=https://a.example,https://b.example` instead.

### `frontend/.env`

```env
VITE_API_URL=http://localhost:8000
VITE_INTERNAL_SERVICE_KEY=<shared internal key>
VITE_STRIPE_PUBLISHABLE_KEY=<pk_test_... or leave a placeholder>
```

`VITE_API_URL` is where the frontend sends API calls, and it depends on how you run:

| Run mode | `VITE_API_URL` | How to set it |
|---|---|---|
| A. Local dev | `http://localhost:8000` (gateway) | the value in `frontend/.env` |
| B. Docker backend | `http://localhost` (nginx) | `$env:VITE_API_URL = "http://localhost"` in the PowerShell window **before** `npm run dev`. A variable set in the shell takes priority over `.env`, so you don't have to edit the file |
| Production | `https://api.<your-domain>` | Vercel → Project → Settings → Environment Variables ([DEPLOYMENT.md](DEPLOYMENT.md), section 9) |

If it's empty, the app calls the address it was opened from (`window.location.origin`).

### Root `.env` (Docker and production)

Copy [.env.example](.env.example) to `.env`:

```env
RABBITMQ_USER=admin
RABBITMQ_PASS=<same password as in RABBITMQ_URL>
HTTP_PORT=80
FRONTEND_URL=http://localhost:5173

# Production (EC2) only, see DEPLOYMENT.md
# API_DOMAIN=api.example.com
# NGINX_CONF=nginx.prod.conf.template
# CERTS_DIR=/etc/letsencrypt
```

- **`FRONTEND_URL`** is the frontend's origin, without a trailing slash. `docker-compose.yml` passes it to every service: the gateway uses it for CORS and utils for Stripe redirects. Locally it's `http://localhost:5173`; on EC2 it's your Vercel URL.
- **`API_DOMAIN` / `NGINX_CONF` / `CERTS_DIR`** switch nginx to HTTPS on the EC2 server ([DEPLOYMENT.md](DEPLOYMENT.md), section 7.3). Leave them out locally; nginx then runs the HTTP-only `nginx.conf`.
- **`HTTPS_PORT`** (default `443`): nginx's HTTPS port is published locally too, though nothing listens on it in HTTP mode. If `docker compose up` says port 443 is already in use, set `HTTPS_PORT=8443`.

---

## 5. Install dependencies (once)

Option A needs all of these. Option B only needs the **frontend** line, since the backend is built inside Docker.

From the project root, in PowerShell:

```powershell
cd frontend;                     npm install; cd ..
cd backend/gateway;              npm install; cd ../..
cd backend/services/auth;        npm install; cd ../../..
cd backend/services/restaurant;  npm install; cd ../../..
cd backend/services/utils;       npm install; cd ../../..
cd backend/services/realtime;    npm install; cd ../../..
cd backend/services/rider;       npm install; cd ../../..
cd backend/services/admin;       npm install; cd ../../..
```

---

## 6. Option A: Local dev

### 6.1 Create the MongoDB and RabbitMQ containers (once)

```powershell
docker run -d --name tomato-mongo -p 27017:27017 -v tomato-mongo-data:/data/db mongo:7

docker run -d --name tomato-rabbitmq -p 5672:5672 -p 15672:15672 -e RABBITMQ_DEFAULT_USER=admin -e RABBITMQ_DEFAULT_PASS=<rabbitmq password> -v tomato-rabbitmq-data:/var/lib/rabbitmq rabbitmq:3-management
```

- **Use the same password as in `RABBITMQ_URL`.** The username and password only take effect when the container is first created. To change them, run `docker rm -f tomato-rabbitmq` and `docker volume rm tomato-rabbitmq-data`, then create it again.
- **RabbitMQ dashboard:** http://localhost:15672.
- **Queues are created automatically** by the services.

> **Windows:** if a native **MongoDB Windows service** is also installed, it competes for port 27017. `localhost` reaches Docker, but `127.0.0.1` reaches the native one. Stop it (PowerShell as Administrator): `Stop-Service MongoDB; Set-Service MongoDB -StartupType Manual`.

### 6.2 Start everything

```powershell
powershell -ExecutionPolicy Bypass -File .\start-all.ps1
```

[start-all.ps1](start-all.ps1) does three things:
1. Starts the two containers.
2. Opens one window per app (`tomato-realtime`, `tomato-auth`, …, `tomato-gateway`, `tomato-frontend`) running `npm run dev`.
3. Skips any app whose port is already in use.

**Keep the windows open.** Ctrl+C or closing a window stops that app. Each window's output is also saved to `logs\<name>.log` (e.g. `logs\restaurant.log`). Check it when something fails.

To stop everything (the containers keep running):

```powershell
powershell -ExecutionPolicy Bypass -File .\stop-all.ps1
```

**Starting by hand instead:** run `npm run dev` in each folder, in this order. `npm run dev` uses **`tsx watch src/index.ts`**: it runs the TypeScript directly (no `dist/` build) and restarts when a file the app imports changes.

| # | Folder | Ready when you see |
|---|---|---|
| 1 | `backend/services/realtime` | `Realtime service is running port 5004` |
| 2 | `backend/services/auth` | `Auth service is running on port 5000` + `connected to mongodb` |
| 3 | `backend/services/restaurant` | `🐇 connected To Rabbitmq(restaurant service)` |
| 4 | `backend/services/utils` | `🐇 connected To Rabbitmq` |
| 5 | `backend/services/rider` | `🐇 connected To Rabbitmq(rider service)` |
| 6 | `backend/services/admin` | `Admin Service is running on port 5006` |
| 7 | `backend/gateway` | `API gateway "gateway-local" running on port 8000` + route table |
| 8 | `frontend` | Vite on http://localhost:5173 |

> **Why `tsx` and not `tsc --watch`:** with every service under `backend/`, each `tsc --watch` also watches the parent folders. One service writing its `dist/` triggered all the others to recompile, so the apps restarted in an endless loop and never started listening. `tsx watch` only watches the files each app imports. `npm run build` (used by the Dockerfiles) still compiles with `tsc`, and `npx tsc --noEmit` type-checks.

### 6.3 Check it

- http://localhost:8000/health → `{"status":"ok","instance":"gateway-local",...}`
- http://localhost:5173 → the app. In DevTools → Network, every request goes to `localhost:8000`.

### 6.4 Seed demo data

```powershell
docker cp scripts/seed.js tomato-mongo:/tmp/seed.js
docker exec tomato-mongo mongosh --quiet Zomato_Clone /tmp/seed.js
```

See section 8 for what it creates. In **Git Bash**, run `export MSYS_NO_PATHCONV=1` first, or `/tmp/...` gets rewritten into a Windows path.

---

## 7. Option B: Docker backend (nginx + 2 gateways)

The whole **backend** runs in containers from [docker-compose.yml](docker-compose.yml): MongoDB, RabbitMQ, the 6 services, 2 gateways and nginx. You don't need `npm install` for the backend, or the `tomato-mongo` / `tomato-rabbitmq` containers from option A; compose creates its own MongoDB and RabbitMQ. The **frontend** runs on your machine with Vite, as in production where it's on Vercel.

```
http://localhost:5173 (Vite) ──► http://localhost (nginx) ──┬──► gateway1 ──┐
                                                            └──► gateway2 ──┴──► auth · restaurant · utils · realtime · rider · admin
                                                                                        │                   │
                                                                                     mongo              rabbitmq
```

| Container | Image / build | Reachable from your machine? |
|---|---|---|
| `nginx` | `nginx:alpine` + [nginx/nginx.conf](nginx/nginx.conf) (or the HTTPS template on EC2, chosen by `NGINX_CONF`) | **Yes: http://localhost** (port `HTTP_PORT`, default 80). API only: `/api`, `/socket.io`, `/health`; everything else is 404 |
| `gateway1`, `gateway2` | [backend/gateway/Dockerfile](backend/gateway/Dockerfile) | No (only through nginx) |
| `auth`, `restaurant`, `utils`, `realtime`, `rider`, `admin` | `backend/services/<name>/Dockerfile` | No |
| `mongo` | `mongo:7`, volume `tomato_mongo-data` | No |
| `rabbitmq` | `rabbitmq:3-management`, volume `tomato_rabbitmq-data` | No (the dashboard isn't published; see 7.5 for the CLI) |

### 7.1 One-time setup

1. **Install and start Docker Desktop**, and **Node.js** for the frontend (section 2).
2. **Create every `.env` file** from section 4:
   - `backend/services/{auth,restaurant,utils,realtime,rider,admin}/.env`
   - `backend/gateway/.env`
   - `frontend/.env`
   - the root `.env` (copy [.env.example](.env.example))

   Inside Docker, the `localhost` URLs in the backend files are **automatically replaced** with container names (`mongodb://mongo:27017`, `http://auth:5000`, …) by `docker-compose.yml`, so you don't edit them.
3. **Root `.env`:**
   - set `RABBITMQ_USER` / `RABBITMQ_PASS`; compose creates RabbitMQ with these and builds every service's `RABBITMQ_URL` from them.
   - `FRONTEND_URL=http://localhost:5173`.
   - Keep `HTTP_PORT=80` unless port 80 is taken.
   - **Don't** set `API_DOMAIN` / `NGINX_CONF` / `CERTS_DIR` locally; those are for EC2.
4. **Frontend dependencies:** `cd frontend; npm install` (section 5).
5. **Google login (optional):** `http://localhost:5173` must be in *Authorized JavaScript origins* (section 3). Email/password login works without it.
6. **Port 80 must be free.** Check with `Get-NetTCPConnection -LocalPort 80 -State Listen`. If option A is running, stop it first with `powershell -ExecutionPolicy Bypass -File .\stop-all.ps1`.

### 7.2 Build and start the backend

From the project root:

```powershell
docker compose up -d --build
```

The first build takes a few minutes: it installs dependencies and compiles the 6 services and the gateway. nginx uses the stock image, so there's nothing to build for it. Later starts take seconds.

Startup order, handled by compose:
1. `mongo` and `rabbitmq` start and become **healthy**.
2. The services start. restaurant, rider and utils wait for RabbitMQ.
3. `gateway1` and `gateway2` start.
4. `nginx` starts.

Check that everything is up:

```powershell
docker compose ps
```

All 11 containers should be `running`, and `mongo` / `rabbitmq` should show `(healthy)`. Then http://localhost/health should return `{"status":"ok",...}`.

### 7.3 Seed the database (first run, or after `down -v`)

The Docker MongoDB starts empty. Load the demo data (60 restaurants in 11 cities and the test accounts from section 8):

```powershell
docker compose cp scripts/seed.js mongo:/tmp/seed.js
docker compose exec mongo mongosh --quiet Zomato_Clone /tmp/seed.js
```

Pass options with `-e`, e.g. to place the restaurants near you:

```powershell
docker compose exec -e SEED_LAT=28.6315 -e SEED_LNG=77.2167 mongo mongosh --quiet Zomato_Clone /tmp/seed.js
```

The data lives in the `tomato_mongo-data` volume, so it survives `docker compose down` and restarts.

### 7.4 Start the frontend and open the app

In a second PowerShell window:

```powershell
cd C:\ResumeProject\tomato-code\frontend
$env:VITE_API_URL = "http://localhost"
npm run dev
```

`$env:VITE_API_URL` overrides the `http://localhost:8000` in `frontend/.env` (that's option A's gateway port) for this window only.

| URL | What |
|---|---|
| **http://localhost:5173** | The app. Log in with `customer@tomato.test` / `tomato123` |
| http://localhost/health | Gateway health. Refresh a few times: `instance` alternates between **gateway1** and **gateway2**, which is nginx load balancing |
| http://localhost | **404**, as expected: nginx serves only the API |

Allow location access in the browser. Customers only see restaurants within 5 km.

### 7.5 Everyday commands

| Task | Command |
|---|---|
| Start (after the first build) | `docker compose up -d` |
| Stop, keeping data | `docker compose down` |
| Status | `docker compose ps` |
| Follow all logs | `docker compose logs -f` |
| Logs of one service | `docker compose logs -f restaurant` |
| Gateway + nginx logs (see which gateway served each request) | `docker compose logs -f gateway1 gateway2 nginx` |
| Rebuild after a backend code change (all) | `docker compose up -d --build` |
| Rebuild one service | `docker compose up -d --build restaurant` |
| Frontend change | nothing: Vite reloads it |
| Check nginx config / apply an edited `nginx/nginx.conf` | `docker compose exec nginx nginx -t`, then `docker compose restart nginx` |
| Apply an edited `.env` | `docker compose up -d --force-recreate <service>` |
| RabbitMQ queues (dashboard isn't published) | `docker compose exec rabbitmq rabbitmqctl list_queues name messages consumers` |
| Open a shell in a container | `docker compose exec restaurant sh` |
| MongoDB shell | `docker compose exec mongo mongosh Zomato_Clone` |
| Make someone admin | `docker compose exec mongo mongosh --quiet Zomato_Clone --eval 'db.users.updateOne({email:"you@example.com"},{$set:{role:"admin"}})'` |
| **Reset everything (deletes all data)** | `docker compose down -v`, then `up -d --build` and seed again (7.3) |

### 7.6 Changing the port

To run nginx on e.g. port 8080:
1. Set `HTTP_PORT=8080` in the root `.env`.
2. Run `docker compose up -d nginx`.
3. Start the frontend with `$env:VITE_API_URL = "http://localhost:8080"`.

Google's authorized origins don't change, since the app is still on `http://localhost:5173`.

### 7.7 Open the app on your phone

**Easiest: use the deployed site.** Once it's on Vercel ([DEPLOYMENT.md](DEPLOYMENT.md)), open `https://<project>.vercel.app` on the phone. It's HTTPS, so GPS and Google sign-in both work.

**On the same Wi-Fi, against your PC:**

1. **Find your PC's Wi-Fi IP.** In PowerShell run `ipconfig` and look for **IPv4 Address** under *Wireless LAN adapter Wi-Fi* (e.g. `192.168.0.107`). It can change when you reconnect to Wi-Fi.
2. **Start the frontend so other devices can reach it**, with the API pointed at your PC's IP (on the phone, `localhost` means the phone itself):
   ```powershell
   cd C:\ResumeProject\tomato-code\frontend
   $env:VITE_API_URL = "http://192.168.0.107"
   npm run dev -- --host
   ```
   Vite prints a **Network** URL like `http://192.168.0.107:5173`.
3. **On the phone** (same Wi-Fi), open that URL (`http://`, not https).
4. **Log in with email and password.** Google sign-in doesn't work here, because Google doesn't accept IP addresses as authorized origins.
5. **Location: mobile browsers block GPS on `http://` IP addresses.** Without it, the home page shows no restaurants.
   - **Android (Chrome):** open `chrome://flags/#unsafely-treat-insecure-origin-as-secure`, enter `http://192.168.0.107:5173` (with the port), set it to **Enabled**, tap **Relaunch**, then allow location.
   - **iPhone (Safari):** there's no such setting; use the deployed HTTPS site.
6. Restaurants appear only within **5 km of the phone's location**. The seed covers 11 cities (section 8); if you're elsewhere, re-seed near you (section 7.3, `SEED_LAT` / `SEED_LNG`).

**If the page doesn't load on the phone:**
- Check the PC and phone are on the same Wi-Fi; guest networks often block devices from seeing each other.
- **Windows Firewall** must allow both **Node.js** (Vite, port 5173) and **Docker Desktop Backend** (nginx, port 80) for your network type: *Windows Security → Firewall & network protection → Allow an app through firewall*. Windows usually asks for Node.js the first time you run with `--host`.
- Test from the PC first: `http://<PC-IP>:5173` should load in the PC's browser.

---
## 8. Demo data and test accounts

[scripts/seed.js](scripts/seed.js) is safe to re-run: it updates the same records instead of duplicating them. **Every seeded account uses the password `tomato123`.**

| Account | Role | Notes |
|---|---|---|
| `customer@tomato.test` | **admin** | Uses the customer app **and** the Admin dashboard |
| `rider@tomato.test` | rider | Verified and online |
| `seller1@tomato.test` … `seller10@tomato.test` | seller | One per home restaurant below |
| `seller.<city>1@tomato.test` … `seller.<city>5@tomato.test` | seller | One per restaurant in the other cities, e.g. `seller.delhi1@tomato.test` |
| `rider.<city>@tomato.test` | rider | One per other city, verified and online next to that city's first restaurant, e.g. `rider.mumbai@tomato.test` |

| # | Restaurant | Cuisine | Items |
|---|---|---|---|
| 1 | Spice Route | North Indian, Tandoor | 6 |
| 2 | Biryani Darbar | Biryani, Kebabs | 6 |
| 3 | Napoli Slice | Pizza, Pasta | 5 |
| 4 | Burger Barn | Burgers, Fries, Shakes | 7 |
| 5 | Dragon Wok | Chinese, Momos | 5 |
| 6 | Dakshin Express | South Indian | 5 |
| 7 | Chatkara Corner | Street food, Chaat | 5 |
| 8 | Sushi Zen | Japanese | 4 |
| 9 | Sugar Rush | Desserts | 7 |
| 10 | Green Bowl Café | Healthy, Coffee | 6 |

These 10 **home restaurants** are within ~2 km of **Phulwari, Patna (25.5701, 85.0918)**.

**Other cities:** 5 restaurants each, within ~2 km of a well-known neighbourhood. The restaurant names are invented (no real businesses); the areas and dishes are real.

| City (`SEED_CITIES` key) | Centre | Latitude, longitude | Restaurants |
|---|---|---|---|
| Delhi (`delhi`) | Connaught Place | 28.6315, 77.2167 | Dilli Darbar Kitchen, Chandni Chowk Chaat House, Old Delhi Kebab Co., Janpath Momo Point, CP Café & Bakes |
| Mumbai (`mumbai`) | Bandra West | 19.0607, 72.8362 | Bandra Vada Pav Co., Carter Road Burger Shack, Hill Road Pizzeria, Konkan Coast Kitchen, Bandstand Sushi Bar |
| Bengaluru (`bengaluru`) | Koramangala | 12.9352, 77.6245 | Benne Dosa Corner, Koramangala Brew Café, Forum Burger Co., Nandi Biryani House, Sugar & Spice Patisserie |
| Chennai (`chennai`) | T. Nagar | 13.0418, 80.2341 | Mylapore Tiffin Centre, Chettinad Spice Kitchen, Marina Wok & Momos, Pondy Bazaar Pizza, T. Nagar Sweets & Creams |
| Hyderabad (`hyderabad`) | Banjara Hills | 17.4138, 78.4400 | Nizami Biryani Mahal, Charminar Kebab Corner, Hitech City Burger Hub, Golconda Dosa Café, Jubilee Hills Green Kitchen |
| Kolkata (`kolkata`) | Park Street | 22.5530, 88.3520 | Park Street Biryani Co., Tangra Wok House, Esplanade Street Bites, Camac Street Patisserie, Salt Lake Pizza Co. |
| Pune (`pune`) | Koregaon Park | 18.5300, 73.8950 | Peth Misal & Snacks, Koregaon Grill House, Lane 7 Bakehouse, FC Road Burger Co., Zen Garden Sushi |
| Lucknow (`lucknow`) | Lalbagh | 26.8400, 80.9440 | Awadh Biryani Darbar, Nawabi Rasoi, Hazratganj Chaat Bhandar, Ganj Café & Desserts, Gomti Dragon House |
| Jaipur (`jaipur`) | C-Scheme | 26.9124, 75.7873 | Rajputana Thali House, Pink City Chaat Corner, Amer Biryani & Kebabs, MI Road Pizza Co., Jaipur Scoops & Cakes |
| Ahmedabad (`ahmedabad`) | Navrangpura | 23.0367, 72.5600 | Gujarati Rasoi, Manek Chowk Street Eats, Law Garden Pizzeria, CG Road Burger Co., Sabarmati Green Café |

**Customers only see restaurants within 5 km of their browser location.** To see a city without being there, fake your location in Chrome: DevTools (F12) → **⋮ → More tools → Sensors** → **Location** → *Other…* → enter the latitude and longitude from the table → reload. If you're somewhere else entirely, re-seed the home restaurants at your coordinates (`SEED_LAT` / `SEED_LNG`).

**Options** (pass with `docker exec -e NAME=value …`, or `docker compose exec -e NAME=value …`):

| Variable | Effect |
|---|---|
| `SEED_LAT` / `SEED_LNG` | Centre point for the 10 home restaurants and `rider@tomato.test` (the other cities don't move) |
| `SEED_CITIES` | Which other cities to seed: `all` (default), `none`, or a list such as `delhi,mumbai` |
| `SEED_PASSWORD` | Password for the `@tomato.test` accounts |
| `SEED_CUSTOMER_ROLE` | `admin` (default) or `customer` |
| `SEED_CUSTOMER_EMAIL` / `SEED_RIDER_EMAIL` | Turn an existing account into the seeded admin or rider (passwords are only set for `@tomato.test` emails) |

---

## 9. Using the app

### Signing in

- **Opening the app** (`/`) as a guest shows the public **landing page**: cuisines, featured dishes and offers, with **Log in** / **Sign up** in the top bar. Signed-in customers get the restaurant feed at `/` instead.
- **Pages that need an account** (cart, checkout, orders, addresses, account) send guests to `/login`, and back to the page they wanted after logging in.
- **`/login`**: log in, or **sign up with email and password**. Sign-up asks for name, email, a 10-digit mobile number, a password (6+ characters) and a role: **Customer**, **Restaurant** (seller) or **Rider**. Links can open it directly: `/login?mode=signup`, or `/login?mode=signup&role=rider` (or `seller`) with that role preselected.
- **Continue with Google.** New Google users pick their role on `/select-role`.

Your role is stored **inside the login token**. After a role changes in the database, **log out and back in**.

### Roles

| Role | What they see |
|---|---|
| customer | Browse nearby restaurants, cart, address, checkout, live order tracking |
| seller | Their restaurant dashboard: menu, open/closed, incoming orders |
| rider | Rider dashboard: go online, accept orders, deliver |
| admin | The full customer app **plus** `/admin` (verify restaurants and riders): an **Admin** link in the top bar, or **Account → Admin dashboard** on a phone |

**Admin can't be chosen in the UI.** Either use the seeded `customer@tomato.test`, or promote an account:

```powershell
docker exec tomato-mongo mongosh --quiet Zomato_Clone --eval 'db.users.updateOne({ email: "you@example.com" }, { $set: { role: "admin" } })'
```

(In option B, use `docker compose exec mongo mongosh ...` instead.)

### Full order flow

1. **Seller** signs up → creates a restaurant (the image goes to Cloudinary) → adds menu items.
2. **Admin** → `/admin` → verifies the restaurant. Unverified restaurants are hidden from customers.
3. **Rider** signs up → creates a profile → **Admin** verifies the rider. The rider then goes online; they must be **within 500 m of a restaurant**.
4. **Customer** allows location → picks a restaurant → adds to the cart → **adds a delivery address**. The pay buttons stay disabled until an address is selected.
5. **Pay with Razorpay.** Test card `4111 1111 1111 1111`, any future expiry, any CVV, any OTP (or click **Success**).
6. **Seller** sees the paid order live → marks it **ready**.
7. **Rider** gets the request → accepts → updates its status. The customer sees the rider on the map in real time.

Restaurants and riders are matched by distance, so test all roles from the same location (browser geolocation).

---

## 10. Troubleshooting

| Symptom | Cause / fix |
|---|---|
| Toast: **"Server not reachable"** | A backend app is down, or `VITE_API_URL` points at the wrong place. Check `http://localhost:8000/health` (A) or `http://localhost/health` + `docker compose ps` (B) |
| `{"message":"restaurant service is unavailable"}` (502) | The gateway is up but that service isn't. Check its window or `docker compose logs <service>` |
| `{"message":"Not found"}` on `/api/upload` or `/api/order/payment/...` | Expected: blocked internal-only route |
| restaurant / rider / utils crash with `ECONNREFUSED ...:5672` | RabbitMQ isn't running → `docker start tomato-rabbitmq` |
| `ACCESS_REFUSED - Login was refused` | `RABBITMQ_URL` doesn't match the container's user/password. Recreate the container (section 6.1) |
| Utils: `Missing Cloudinary environment variables` | Fill in `CLOUD_NAME`, `CLOUD_API_KEY`, `CLOUD_SECRET_KEY` |
| Adding a restaurant → 500, utils log shows `403 missing permissions` | The Cloudinary key lacks upload permission. Use the Root/Admin key |
| Mongo `ECONNREFUSED 127.0.0.1:27017` | `docker start tomato-mongo` |
| Data "disappeared" | A native Windows MongoDB service answers on `127.0.0.1:27017`. See the note in section 6.1 |
| Google login: `origin not allowed` | Add `http://localhost:5173` (A and B) or your Vercel URL (production) to *Authorized JavaScript origins*; the client ID in `main.tsx` must match `GOOGLE_CLIENT_ID` |
| `Please Login - Jwt error` from one service | That service's `JWT_SEC` differs from auth's |
| `403 Forbidden` between services | `INTERNAL_SERVICE_KEY` mismatch |
| Logged in but still the old role / no Admin button | Log out and back in (the role lives in the token) |
| No restaurants on the home page | Not verified by an admin, or more than 5 km from your browser location |
| Socket errors `ws://localhost:8000/socket.io ... failed` | Realtime or the gateway is down |
| `start-all.ps1`: "backend\services not found" | The services are still in the old top-level `services\` folder. Run `stop-all.ps1`, then `Move-Item services backend\services` |
| Port already in use | `Get-NetTCPConnection -LocalPort 5001 \| Select OwningProcess`, then `Stop-Process -Id <pid>` |
| A service window shows nothing / service never listens | Read `logs\<name>.log`. Make sure its `npm run dev` is `tsx watch src/index.ts`, not the old `tsc --watch` + `node --watch` |
| Docker: a service keeps restarting | `docker compose logs <service>`. Usually a missing `.env` value |
| Docker: app loads but every API call fails | The frontend is still calling `:8000`: start Vite with `$env:VITE_API_URL = "http://localhost"` (section 7.4). Otherwise check `docker compose ps` (gateways running?) and `docker compose logs -f gateway1 gateway2` |
| Docker: `http://localhost` shows 404 | Expected. nginx serves only the API; open the app at `http://localhost:5173` |
| Docker: `nginx` keeps restarting | `docker compose logs nginx`. `duplicate "log_format" name "main"` means an old `nginx/nginx.conf` (the format must not be called `main`). Check with `docker compose exec nginx nginx -t` |
| Phone: page loads but no restaurants | The browser blocked location on `http://` (section 7.7), or the phone is more than 5 km from the restaurants. The deployed HTTPS site avoids the location problem |
| Phone: page loads but logging in fails | `VITE_API_URL` is `http://localhost`, which on the phone is the phone itself. Use your PC's IP (section 7.7) |

---

## 11. Known issues (worth fixing later)

- **Secrets live in `.env` files.** [.gitignore](.gitignore) keeps them out of git (only `.env.example` is committed). If they were ever pushed anywhere, rotate the Google client secret, JWT secret, Cloudinary and Razorpay keys.
- **`VITE_INTERNAL_SERVICE_KEY` is exposed to the browser.** `VITE_*` values end up in the JS bundle. The rider map uses this key to post live location to `/api/v1/internal/emit`, so anyone could broadcast socket events. Better: the rider app sends its location to the rider service (JWT-authenticated), which forwards it to realtime. Then remove `/api/v1/internal` from the gateway routes.
- **The Google Client ID is hardcoded** in [frontend/src/main.tsx](frontend/src/main.tsx). A `VITE_GOOGLE_CLIENT_ID` env var would be cleaner.
- **The services still verify the JWT themselves** even though the gateway forwards `x-user-id`. That's fine as defence in depth. Trusting the gateway headers alone is only safe when services are unreachable except through the gateway, as in Docker.
- **Every service allows any origin** (`app.use(cors())`). The gateway already restricts its own responses to `FRONTEND_URL`. For production, the services could be locked down the same way, to the Vercel domain.
- **Guests can't see live restaurants or menus yet.** `GET /api/restaurant/all`, `GET /api/restaurant/:id` and `GET /api/item/all/:id` still require login (`isAuth` in `backend/services/restaurant/src/routes/restaraunt.ts` and `menuitem.ts`), so guests get a preview with a login prompt. Those handlers don't use the logged-in user, so removing `isAuth` from just those three routes would make browsing public; the frontend already handles both cases.
- **The rider's name is stored as their photo URL.** [rider.ts:199](backend/services/rider/src/controllers/rider.ts#L199) sets `riderName: rider.picture`. The frontend shows a URL there as a photo, so nothing looks broken, but the order never gets the rider's real name.
- **`nginx/Dockerfile` is no longer used.** It built the frontend into the nginx image before the frontend moved to Vercel. It can be deleted.
