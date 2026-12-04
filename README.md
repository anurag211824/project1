# Savorly (Project1)

A food-delivery platform built as **microservices**: customers order from nearby restaurants, sellers manage menus and orders, riders deliver, and admins verify restaurants and riders. Everything updates live.

**Savorly** is the app's brand. Internal names (folders, containers, the `Zomato_Clone` database, `@tomato.test` demo accounts) still say *tomato* on purpose.

## Tech stack

| Layer | Tech |
|---|---|
| Frontend | React 19, Vite, TypeScript, Tailwind CSS, Motion (animations), React Router, Leaflet maps, Socket.IO client |
| API gateway | Node.js, Express, `http-proxy-middleware` (HTTP + WebSocket routing, JWT tagging, internal-route blocking) |
| Microservices | 6 × Node.js / Express / TypeScript: auth, restaurant, utils, realtime, rider, admin |
| Data & messaging | MongoDB (geospatial `2dsphere` queries), RabbitMQ (payment and order-ready events) |
| Realtime | Socket.IO |
| Integrations | Google OAuth, Cloudinary (images), Razorpay / Stripe (payments) |
| Infrastructure | Docker, Docker Compose, nginx (HTTPS reverse proxy + load balancer), AWS EC2, Vercel, Let's Encrypt |
| CI/CD | GitHub Actions: type-checks and builds on every pull request, auto-deploys the backend to EC2 on merge to `main`; Vercel auto-deploys the frontend |

## Architecture

```
Browser ──► Vercel (React app)
   │
   └── API + WebSockets ──► nginx :443 (EC2) ──┬──► gateway1 ──┐
                                               └──► gateway2 ──┴──► auth · restaurant · utils · realtime · rider · admin
                                                                           │                    │
                                                                        MongoDB             RabbitMQ
```

- **The frontend** is a static React build on Vercel's CDN. It calls the API on its own domain.
- **nginx** terminates HTTPS and load-balances `/api` and `/socket.io` across two gateway instances.
- **The gateway** is the single entry point. It routes by path, proxies WebSockets, forwards the user identity, and blocks service-to-service endpoints from the outside.
- **The services** talk to each other over HTTP (with an internal key) and RabbitMQ events:
  - payment success → restaurant
  - order ready → nearby riders
  - live status → customer, via realtime

## Features

- Public landing page for guests; login is only required for things that need an account (cart, checkout, orders)
- Mobile-first design with a bottom navigation bar on phones
- Email/password sign-up (with role selection) and Google sign-in, using JWT auth
- Roles: customer, seller, rider, admin
- Nearby restaurants by geolocation (MongoDB `$geoNear`), search, menus, cart, saved addresses
- Razorpay / Stripe checkout, with payment events published over RabbitMQ
- Seller dashboard: menu management, open/closed status, live incoming orders
- Rider dashboard: go online near a restaurant, accept orders, live location on the customer's map
- Admin dashboard: verify new restaurants and riders

## Getting started

```bash
# Backend (Docker)
cp .env.example .env            # then create each service's .env (see LOCAL_SETUP.md, section 4)
docker compose up -d --build
docker compose cp scripts/seed.js mongo:/tmp/seed.js
docker compose exec mongo mongosh --quiet Zomato_Clone /tmp/seed.js

# Frontend (Vite), pointed at nginx on port 80
cd frontend && npm install
VITE_API_URL=http://localhost npm run dev      # PowerShell: $env:VITE_API_URL="http://localhost"; npm run dev
```

Open **http://localhost:5173** and log in with `customer@tomato.test` / `tomato123`.

📘 **Full setup** (local dev and Docker, every `.env`, test accounts, troubleshooting): [LOCAL_SETUP.md](LOCAL_SETUP.md)
🐙 **Git and GitHub workflow:** [GITHUB_GUIDE.md](GITHUB_GUIDE.md)
🚀 **Deploy** (backend on AWS EC2 with HTTPS, frontend on Vercel, CI/CD with GitHub Actions): [DEPLOYMENT.md](DEPLOYMENT.md)

## Project structure

```
backend/gateway/        API gateway
backend/services/       auth, restaurant, utils, realtime, rider, admin
frontend/               React app
nginx/                  nginx.conf (HTTP, local) + nginx.prod.conf.template (HTTPS, EC2)
scripts/seed.js         demo data: 60 restaurants in 11 Indian cities + test accounts
docker-compose.yml      backend stack (local Docker and EC2; NGINX_CONF picks HTTP or HTTPS)
.github/workflows/      CI/CD pipeline (scripts/deploy.sh runs on the server)
```
