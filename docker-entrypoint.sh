#!/bin/sh
set -e
# Apply any pending database migrations, then start the server.
prisma migrate deploy --schema ./prisma/schema.prisma
exec node server.js
