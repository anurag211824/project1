# Builds the React frontend and serves it with nginx, which also load-balances
# /api and /socket.io across the gateway instances.
#
# Build context = ./frontend, plus the "nginxconf" context = ./nginx
# (both wired up in docker-compose.yml).

# ---------- 1. Build the frontend ----------
FROM node:22-alpine AS frontend
WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

# Empty = the app calls the same origin it was loaded from (nginx), so it works on
# localhost, a LAN IP (phone) or a domain without rebuilding. Set it only to force a URL.
ARG VITE_API_URL=
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build

# ---------- 2. Serve with nginx ----------
FROM nginx:1.27-alpine
COPY --from=nginxconf nginx.conf /etc/nginx/nginx.conf
COPY --from=frontend /app/dist /usr/share/nginx/html
EXPOSE 80
