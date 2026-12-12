#!/usr/bin/env bash
# Writes a restorable dump of the project database to backups/.
set -euo pipefail
cd "$(dirname "$0")/.."

umask 077
mkdir -p backups
file="backups/bdg-$(date +%Y%m%d-%H%M%S).dump"
trap 'rm -f "$file.partial"' EXIT

docker compose exec -T postgres pg_dump -U bdg -d "${BDG_DB:-bdg}" --format=custom >"$file.partial"
# Reading the table of contents back proves that the file is a complete archive header.
docker compose exec -T postgres pg_restore --list <"$file.partial" >/dev/null
mv "$file.partial" "$file"
echo "$file"
