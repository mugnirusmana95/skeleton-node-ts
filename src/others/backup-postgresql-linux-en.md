# Automated Daily PostgreSQL Backup on Linux

A guide to backing up a PostgreSQL database every day using `pg_dump`, a shell script, and cron.

## Table of Contents

1. [Overview](#overview)
2. [Prerequisites](#prerequisites)
3. [Password Setup](#password-setup)
4. [Backup Script](#backup-script)
5. [Script Configuration](#script-configuration)
6. [Manual Test](#manual-test)
7. [Scheduling](#scheduling)
8. [Restore](#restore)
9. [Troubleshooting](#troubleshooting)
10. [Recommendations](#recommendations)

## Overview

On each run, the script:

1. Creates a database backup in custom format (`.dump`).
2. Writes a separate log file with the same timestamp.
3. Deletes the partial dump file if the backup fails.
4. If the backup succeeds, deletes dumps that are `KEEP_DAYS` days old or older.

Folder structure:

```text
/opt/postgresql-backup/
├── backup_pg.sh
├── data/
│   └── nama_database_20261217_230000.dump
└── logs/
    └── nama_database_20261217_230000.log
```

## Prerequisites

- A Linux distribution using systemd/cron (e.g. Ubuntu or Debian).
- PostgreSQL or the PostgreSQL client tools (`pg_dump`, `pg_restore`, `createdb`).
- A database user with read access to every object being backed up.
- A Linux user with permission to write to the backup directory and run cron jobs.

Example client installation on Ubuntu/Debian:

```bash
sudo apt update
sudo apt install postgresql-client
```

Verify that the commands are available:

```bash
pg_dump --version
pg_restore --version
```

## Password Setup

The password is stored in `~/.pgpass`, not in the script.

1. Log in as the Linux user that will run the backup.
2. Create or edit `~/.pgpass`:

```text
localhost:5432:*:postgres:your_password
```

The format is `host:port:database:user:password`. If the password contains `:` or `\`, prefix that character with `\`.

Restrict access so only the file owner can read it:

```bash
chmod 600 ~/.pgpass
```

> PostgreSQL ignores `.pgpass` if its permissions are too open. The file stores the password in plain text.

## Backup Script

Create the backup directories:

```bash
sudo mkdir -p /opt/postgresql-backup/{data,logs}
sudo chown -R "$USER":"$USER" /opt/postgresql-backup
```

Save the script as `/opt/postgresql-backup/backup_pg.sh`:

```bash
#!/usr/bin/env bash
set -Eeuo pipefail

BACKUP_DIR="/opt/postgresql-backup/data"
LOG_DIR="/opt/postgresql-backup/logs"
DB="nama_database"
PGUSER="postgres"
PGHOST="localhost"
PGPORT="5432"
KEEP_DAYS=7

mkdir -p "$BACKUP_DIR" "$LOG_DIR"

TS="$(date '+%Y%m%d_%H%M%S')"
FILE="$BACKUP_DIR/${DB}_${TS}.dump"
LOG="$LOG_DIR/${DB}_${TS}.log"

log() {
    printf '[%s] %s\n' "$(date '+%Y-%m-%d %H:%M:%S')" "$*" >> "$LOG"
}

log "Backup started for $DB"

if pg_dump -h "$PGHOST" -p "$PGPORT" -U "$PGUSER" -w -F c -f "$FILE" "$DB" 2>> "$LOG"; then
    log "OK $FILE"
else
    log "FAILED backup for $DB"
    rm -f "$FILE"
    exit 1
fi

# Delete old backups only after today's backup succeeds.
find "$BACKUP_DIR" -maxdepth 1 -type f -name "${DB}_*.dump" -mtime "+$((KEEP_DAYS - 1))" -delete
```

Make the script executable:

```bash
chmod 700 /opt/postgresql-backup/backup_pg.sh
```

## Script Configuration

| Variable | Description | Example |
|---|---|---|
| `BACKUP_DIR` | Backup file location | `/opt/postgresql-backup/data` |
| `LOG_DIR` | Log file location | `/opt/postgresql-backup/logs` |
| `DB` | Database name | `nama_database` |
| `PGUSER` | Database user | `postgres` |
| `PGHOST` | PostgreSQL host | `localhost` |
| `PGPORT` | PostgreSQL port | `5432` |
| `KEEP_DAYS` | Backup age limit before deletion (days) | `7` |

If your host or port differs, change `PGHOST` and `PGPORT`, and update the entry in `~/.pgpass`.

**Retention notes:**

- Backups past the retention limit are permanently deleted.
- Deletion runs only after the latest backup succeeds.
- Log files are not deleted.
- The `${DB}_*.dump` pattern also matches databases with the same prefix (for example `app` and `app_test`). Use separate directories in that case.
- `find -mtime` measures age in 24-hour periods, so deletion may not occur at exactly the same clock time as the backup.

## Manual Test

Run the script as the Linux user that owns the `.pgpass` file:

```bash
/opt/postgresql-backup/backup_pg.sh
```

Check that a `.dump` file appears in the `data` folder and the log contains an `OK` line:

```bash
ls -lh /opt/postgresql-backup/data
tail -n 20 /opt/postgresql-backup/logs/*.log
```

## Scheduling

Edit the crontab for the same user that owns `.pgpass`:

```bash
crontab -e
```

Add this line to run the backup every day at 23:00:

```cron
0 23 * * * /opt/postgresql-backup/backup_pg.sh
```

Make sure cron is running. On Ubuntu/Debian:

```bash
sudo systemctl enable --now cron
sudo systemctl status cron
```

View the user's cron entries:

```bash
crontab -l
```

Cron runs with a limited environment. If `pg_dump` cannot be found when cron runs the script, add the PostgreSQL binary directory to `PATH` near the top of the script, or use the absolute path to `pg_dump`.

## Restore

Restore into a new database, then verify the data:

```bash
createdb -h localhost -p 5432 -U postgres db_restore
pg_restore -h localhost -p 5432 -U postgres -d db_restore \
  "/opt/postgresql-backup/data/nama_database_20261217_230000.dump"
```

Make sure the target database exists and the user has the required privileges.

## Troubleshooting

| Problem | Possible cause | Solution |
|---|---|---|
| `no password supplied` | `.pgpass` not found or does not match | Check its location, content, `600` permissions, and the cron user |
| `pg_dump: command not found` | PostgreSQL client tools are missing or PATH is incorrect | Install `postgresql-client` or configure PATH |
| `connection refused` | PostgreSQL is stopped or the port is wrong | Check the PostgreSQL service and port |
| `permission denied` | Database user lacks privileges or Linux user cannot write to the backup directory | Check database and directory permissions |
| Manual run works, cron fails | Different environment or cron user | Use the `.pgpass` owner as the cron user and check PATH |
| Disk full | Too many dumps or logs | Lower `KEEP_DAYS` and clean up logs |

Detailed `pg_dump` errors are written to the log files in the `logs` folder.

## Recommendations

- Copy backups to another location (NAS, external drive, or cloud).
- Test restores regularly.
- Back up roles and tablespaces separately, since `pg_dump` does not include them:

```bash
pg_dumpall -h localhost -p 5432 -U postgres --globals-only \
  -f /opt/postgresql-backup/globals.sql
```
