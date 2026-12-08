#!/usr/bin/env bash
# Sobe um PostgreSQL temporário, aplica as migrations e executa os testes SQL.
set -euo pipefail
cd "$(dirname "$0")/.."
PGBIN="${PGBIN:-/usr/lib/postgresql/16/bin}"
DATA="$(mktemp -d)"
PORT="${PGPORT_TEST:-54329}"
SOCK="$DATA/sock"; mkdir -p "$SOCK"
cleanup() { "$PGBIN/pg_ctl" -D "$DATA/db" stop -m immediate >/dev/null 2>&1 || true; rm -rf "$DATA"; }
trap cleanup EXIT
if [ "$(id -u)" = "0" ]; then RUN="su postgres -s /bin/bash -c"; chown -R postgres "$DATA"; else RUN="bash -c"; fi
$RUN "$PGBIN/initdb -D $DATA/db -U postgres -A trust >/dev/null"
$RUN "$PGBIN/pg_ctl -D $DATA/db -o '-p $PORT -k $SOCK -c listen_addresses=' -l $DATA/log start >/dev/null"
PSQL="psql -h $SOCK -p $PORT -U postgres -v ON_ERROR_STOP=1 -q"
$PSQL -c "create database atelie" postgres
$PSQL -d atelie -f tests/auth_stub.sql
for f in migrations/*.sql; do echo "migração: $f"; $PSQL -d atelie -f "$f"; done
for t in tests/test_*.sql; do echo "== $t"; $PSQL -d atelie -f "$t"; done
echo "Todos os testes de banco passaram."
