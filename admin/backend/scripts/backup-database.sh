#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ENV_FILE="${ROOT_DIR}/.env"
BACKUP_DIR="${BACKUP_DIR:-${ROOT_DIR}/backups}"
TIMESTAMP="$(date +"%Y%m%d_%H%M%S")"

if ! command -v pg_dump >/dev/null 2>&1; then
  echo "Error: pg_dump is not installed or not in PATH." >&2
  exit 1
fi

if [[ -z "${DATABASE_URL:-}" ]]; then
  if [[ ! -f "${ENV_FILE}" ]]; then
    echo "Error: DATABASE_URL is not set and ${ENV_FILE} does not exist." >&2
    exit 1
  fi

  # Parse only DATABASE_URL from .env to avoid executing arbitrary lines.
  DB_LINE="$(awk '/^[[:space:]]*(export[[:space:]]+)?DATABASE_URL[[:space:]]*=/{print; exit}' "${ENV_FILE}")"
  if [[ -n "${DB_LINE}" ]]; then
    DATABASE_URL="${DB_LINE#*=}"
    DATABASE_URL="${DATABASE_URL#"${DATABASE_URL%%[![:space:]]*}"}"
    DATABASE_URL="${DATABASE_URL%"${DATABASE_URL##*[![:space:]]}"}"

    if [[ "${DATABASE_URL}" =~ ^\".*\"$ ]]; then
      DATABASE_URL="${DATABASE_URL:1:${#DATABASE_URL}-2}"
    elif [[ "${DATABASE_URL}" =~ ^\'.*\'$ ]]; then
      DATABASE_URL="${DATABASE_URL:1:${#DATABASE_URL}-2}"
    fi
  fi
fi

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "Error: DATABASE_URL is missing." >&2
  exit 1
fi

mkdir -p "${BACKUP_DIR}"

BACKUP_FILE="${BACKUP_DIR}/admin_backend_${TIMESTAMP}.dump"

echo "Creating PostgreSQL backup..."
pg_dump --format=custom --compress=9 --file="${BACKUP_FILE}" "${DATABASE_URL}"

echo "Backup completed: ${BACKUP_FILE}"
