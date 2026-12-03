#!/usr/bin/env bash
# Deploys the latest `main` on the EC2 server: pull, rebuild, health check.
#
# Run automatically by GitHub Actions over SSH (.github/workflows/ci-cd.yml,
# DEPLOYMENT.md section 12), or by hand on the server:
#   bash ~/tomato/scripts/deploy.sh
#
# Everything lives inside main(), which bash reads completely before running it.
# That matters because `git reset` below can rewrite this very file mid-run.

main() {
  set -euo pipefail
  cd "$(dirname "$(readlink -f "$0")")/.."

  echo "==> $(date -u '+%Y-%m-%d %H:%M:%S UTC'): deploying in $(pwd)"

  echo "==> Fetching latest code"
  git fetch --prune origin main
  # The server never has local edits to tracked files; .env files are git-ignored, so they're kept.
  git reset --hard origin/main
  echo "    now at $(git log -1 --format='%h %s')"

  echo "==> Building and (re)starting containers (only changed images are rebuilt)"
  docker compose up -d --build --remove-orphans

  echo "==> Removing unused images"
  docker image prune -f >/dev/null

  echo "==> Health check"
  local domain url
  local -a curl_args=()
  domain=$(grep -E '^API_DOMAIN=' .env 2>/dev/null | cut -d= -f2- | tr -d '\r' || true)
  if [ -n "$domain" ]; then
    # HTTPS on the real domain, but connect locally (checks nginx, the certificate and the gateways)
    url="https://$domain/health"
    curl_args=(--resolve "$domain:443:127.0.0.1")
  else
    url="http://localhost/health"
  fi

  for _ in $(seq 1 30); do
    if curl -fsS "${curl_args[@]}" "$url" >/dev/null 2>&1; then
      echo "    OK: $url"
      docker compose ps --format 'table {{.Service}}\t{{.Status}}'
      echo "==> Deploy finished"
      return 0
    fi
    sleep 2
  done

  echo "!! Health check failed after 60s: $url"
  docker compose ps
  docker compose logs --tail 30 nginx gateway1 gateway2
  return 1
}

main "$@"
exit $?
