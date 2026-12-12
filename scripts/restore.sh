#!/usr/bin/env bash
# Replaces the database and the uploaded files with a backup. Saves the current state first.
set -euo pipefail

if [[ $# -lt 1 || ! -f $1/db.dump || ! -f $1/files.tar ]]; then
  echo "Usage: $0 backups/bdg-DATE-TIME" >&2
  exit 2
fi
backup="$(realpath "$1")"
cd "$(dirname "$0")/.."
(cd "$backup" && sha256sum --check --quiet SHA256SUMS) || { echo "Damaged backup, nothing changed." >&2; exit 1; }
db="${BDG_DB:-bdg}"
data="${DATA_DIR:-server/data}"

echo "This replaces database \"$db\" and the files in $data with $backup."
read -r -p "Stop the API first. Type the database name to continue: " answer
[[ $answer == "$db" ]] || { echo "Cancelled." >&2; exit 1; }

echo "Current state saved to: $(scripts/backup.sh)"

# Unpack before touching anything, so a damaged archive changes nothing.
unpacked="$(mktemp -d "$data/restore.XXXXXX")"
trap 'rm -rf "$unpacked"' EXIT
tar -xf "$backup/files.tar" -C "$unpacked"

# The schema is recreated so nothing newer than the backup survives. One transaction: on any
# error the database stays as it was.
{
  echo 'BEGIN; DROP SCHEMA public CASCADE; CREATE SCHEMA public;'
  docker compose exec -T postgres pg_restore --no-owner --file=- <"$backup/db.dump"
  echo 'COMMIT;'
} | docker compose exec -T postgres psql -U bdg -d "$db" -q -v ON_ERROR_STOP=1 >/dev/null

mv "$data/files" "$unpacked/replaced"
mv "$unpacked/files" "$data/files"
echo "Restored. The next 'pnpm dev' updates the database if the backup is from an older version."
