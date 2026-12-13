#!/bin/sh
set -e
# Apply pending database migrations (no network access needed), then start the server.
if [ "${SKIP_MIGRATIONS:-false}" != "true" ]; then
  node /opt/prisma/node_modules/prisma/build/index.js migrate deploy --schema ./prisma/schema.prisma
fi
exec node server.js
