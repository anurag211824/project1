# Project1

A food-delivery platform built as **microservices**: customers order from nearby restaurants, sellers manage menus and orders, riders deliver, and admins verify restaurants and riders. Everything updates live.

## Tech stack

| Layer | Tech |
|---|---|
| Frontend | React 19, Vite, TypeScript, Tailwind CSS, React Router, Leaflet maps, Socket.IO client |
| API gateway | Node.js, Express, `http-proxy-middleware` (HTTP + WebSocket routing, JWT tagging, internal-route blocking) |
| Microservices | 6 × Node.js / Express / TypeScript: auth, restaurant, utils, realtime, rider, admin |
| Data & messaging | MongoDB (geospatial `2dsphere` queries), RabbitMQ (payment and order-ready events) |
| Realtime | Socket.IO |
| Integrations | Google OAuth, Cloudinary (images), Razorpay / Stripe (payments) |
| Infrastructure | Docker, Docker Compose, nginx (load balancer + static hosting) |

## Architecture

```
Browser ──► nginx :80 ──┬──► gateway1 ──┐
                        └──► gateway2 ──┴──► auth · restaurant · utils · realtime · rider · admin
                                                    │                    │
                                                 MongoDB             RabbitMQ
```

- **nginx** serves the React app and load-balances `/api` and `/socket.io` across two gateway instances.
- **The gateway** is the single entry point. It routes by path, proxies WebSockets, forwards the user identity, and blocks service-to-service endpoints from the outside.
- **The services** talk to each other over HTTP (with an internal key) and RabbitMQ events:
  - payment success → restaurant
  - order ready → nearby riders
  - live status → customer, via realtime

## Features

- Email/password sign-up (with role selection) and Google sign-in, using JWT auth
- Roles: customer, seller, rider, admin
- Nearby restaurants by geolocation (MongoDB `$geoNear`), search, menus, cart, saved addresses
- Razorpay / Stripe checkout, with payment events published over RabbitMQ
- Seller dashboard: menu management, open/closed status, live incoming orders
- Rider dashboard: go online near a restaurant, accept orders, live location on the customer's map
- Admin dashboard: verify new restaurants and riders

## Getting started

```bash
cp .env.example .env            # then create each service's .env (see LOCAL_SETUP.md, section 4)
docker compose up -d --build
docker compose cp scripts/seed.js mongo:/tmp/seed.js
docker compose exec mongo mongosh --quiet Zomato_Clone /tmp/seed.js
```

Open **http://localhost** and log in with `customer@tomato.test` / `tomato123`.

📘 **Full setup** (local dev and Docker, every `.env`, test accounts, troubleshooting): [LOCAL_SETUP.md](LOCAL_SETUP.md)
🐙 **Git and GitHub workflow:** [GITHUB_GUIDE.md](GITHUB_GUIDE.md)

## Project structure

```
backend/gateway/        API gateway
backend/services/       auth, restaurant, utils, realtime, rider, admin
frontend/               React app
nginx/                  nginx.conf + Dockerfile (builds and serves the frontend)
scripts/seed.js         demo data: 10 restaurants + test accounts
docker-compose.yml      full stack
```
