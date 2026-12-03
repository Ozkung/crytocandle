#!/bin/sh
# Vercel runs `npm run vercel-build` instead of `build` when it exists.
# Apply pending Prisma migrations on production deploys only, so preview
# deployments never change the production database.
set -e

if [ "$VERCEL_ENV" = "production" ] && [ -n "$DIRECT_URL" ]; then
  echo "Applying database migrations…"
  npx prisma migrate deploy
else
  echo "Skipping migrations (VERCEL_ENV=${VERCEL_ENV:-unset}, DIRECT_URL $( [ -n "$DIRECT_URL" ] && echo set || echo unset ))"
fi

npx next build
