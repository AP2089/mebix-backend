#!/bin/sh
set -e

echo "Running migrations..."
i=0
until npx prisma migrate deploy; do
  i=$((i + 1))
  if [ "$i" -ge 30 ]; then
    echo "Database not ready after 30 attempts"
    exit 1
  fi
  echo "Database not ready, retry $i/30..."
  sleep 2
done

exec node dist/index.js

