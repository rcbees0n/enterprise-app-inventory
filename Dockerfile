# syntax=docker/dockerfile:1
#
# Enterprise Application Inventory: self-contained, rootless container image.
#
# * Runs as an unprivileged numeric user (10001), works under rootless Docker/Podman
#   and with a read-only root filesystem.
# * Makes no outbound calls at runtime except to the configured Entra ID authority.
#   Telemetry is disabled for Next.js and Prisma.
# * Base image and npm registry are build arguments so the image can be built from
#   Iron Bank / an internal registry and an internal npm mirror (Artifactory, Nexus).
#
# Build on a connected build host (or with internal mirrors), then move the image into
# the enclave with scripts/build-offline-bundle.sh. See docs/DEPLOYMENT.md.

ARG NODE_IMAGE=node:22-bookworm-slim

FROM ${NODE_IMAGE} AS base
ARG NPM_REGISTRY=""
ENV NEXT_TELEMETRY_DISABLED=1 \
    CHECKPOINT_DISABLE=1 \
    PRISMA_HIDE_UPDATE_MESSAGE=1 \
    npm_config_update_notifier=false \
    npm_config_fund=false \
    npm_config_audit=false
WORKDIR /app
RUN if [ -n "$NPM_REGISTRY" ]; then npm config set registry "$NPM_REGISTRY"; fi

FROM base AS deps
COPY package.json package-lock.json ./
COPY prisma ./prisma
RUN npm ci

# Prisma CLI (exact same version as the app) for running migrations at startup.
FROM base AS migrator
COPY --from=deps /app/node_modules/prisma/package.json /tmp/prisma.json
RUN mkdir -p /opt/prisma && cd /opt/prisma && npm init -y >/dev/null \
 && npm install --omit=dev --no-package-lock "prisma@$(node -p "require('/tmp/prisma.json').version")"

FROM base AS build
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npx prisma generate && npx next build

FROM ${NODE_IMAGE} AS runner
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    CHECKPOINT_DISABLE=1 \
    PRISMA_HIDE_UPDATE_MESSAGE=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    HOME=/tmp
WORKDIR /app
# Application files are owned by root and read-only to the runtime user.
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
COPY --from=build /app/prisma ./prisma
COPY --from=migrator /opt/prisma /opt/prisma
COPY docker-entrypoint.sh ./
# The only writable path inside the image (mount a tmpfs here with a read-only root FS).
RUN mkdir -p /app/.next/cache && chown 10001:10001 /app/.next/cache && chmod 0555 docker-entrypoint.sh
USER 10001:10001
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
ENTRYPOINT ["./docker-entrypoint.sh"]
