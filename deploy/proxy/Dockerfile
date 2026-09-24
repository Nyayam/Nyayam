# syntax=docker/dockerfile:1
# Reverse proxy + citizen frontend (W02-01). Build context: repository root (see compose.yaml).
# Stage 1 builds the static frontend from package-lock.json; stage 2 serves it with Caddy. The runtime
# image contains only Caddy, the Caddyfile and the built files: no Node, no CDN, no runtime download.

FROM node:22-alpine@sha256:0a7108bf6c7bf5de370ffb1a3ed6be93d405b43ff159f681a8d18c0e2bc2e402 AS web
WORKDIR /web
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

FROM caddy:2-alpine@sha256:6aeddd44c3078b0f9a35206472a11420648a79c184603ef95957d0a20044cb2b AS runtime
# The official binary carries cap_net_bind_service. Port 8080 needs no capability, and a file capability
# cannot be exec'd under cap_drop: [ALL] + no-new-privileges (compose.yaml), so remove it.
RUN setcap -r /usr/bin/caddy
COPY deploy/proxy/Caddyfile /etc/caddy/Caddyfile
COPY --from=web /web/dist /srv/www
# Run unprivileged; Caddy's state directories point at a writable tmpfs (compose.yaml).
ENV XDG_CONFIG_HOME=/tmp/caddy/config XDG_DATA_HOME=/tmp/caddy/data
USER 10001
EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=3s --start-period=5s --retries=5   CMD ["wget", "-q", "-O", "/dev/null", "http://127.0.0.1:8080/"]
