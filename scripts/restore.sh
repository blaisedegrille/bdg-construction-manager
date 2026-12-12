#!/usr/bin/env bash
# Replaces the project database with a backup. Saves the current state first.
set -euo pipefail

if [[ $# -lt 1 || ! -f $1 ]]; then
  echo "Usage: $0 backups/FILE.dump" >&2
  exit 2
fi
backup="$(realpath "$1")"
cd "$(dirname "$0")/.."
db="${BDG_DB:-bdg}"

echo "This replaces everything in database \"$db\" with $backup."
read -r -p "Stop the API first. Type the database name to continue: " answer
[[ $answer == "$db" ]] || { echo "Cancelled." >&2; exit 1; }

echo "Current state saved to: $(scripts/backup.sh)"
# The schema is recreated so nothing newer than the backup survives. One transaction: on any
# error the database stays as it was.
{
  echo 'BEGIN; DROP SCHEMA public CASCADE; CREATE SCHEMA public;'
  docker compose exec -T postgres pg_restore --no-owner --file=- <"$backup"
  echo 'COMMIT;'
} | docker compose exec -T postgres psql -U bdg -d "$db" -q -v ON_ERROR_STOP=1 >/dev/null
echo "Restored. Run 'pnpm --filter @bdg/server db:deploy' if the backup is from an older version."
