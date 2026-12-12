#!/usr/bin/env bash
# Writes a restorable copy of the database and the uploaded files to backups/DATE-TIME/.
set -euo pipefail
cd "$(dirname "$0")/.."

umask 077
data="${DATA_DIR:-server/data}"
target="backups/bdg-$(date +%Y%m%d-%H%M%S)"
partial="$target.partial"
mkdir -p "$data/files" "$partial"
trap 'rm -rf "$partial"' EXIT

# Database first: a file uploaded in between is merely extra, never missing.
docker compose exec -T postgres pg_dump -U bdg -d "${BDG_DB:-bdg}" --format=custom >"$partial/db.dump"
docker compose exec -T postgres pg_restore --list <"$partial/db.dump" >/dev/null
tar -cf "$partial/files.tar" -C "$data" files
(cd "$partial" && sha256sum db.dump files.tar >SHA256SUMS)
mv "$partial" "$target"
echo "$target"
