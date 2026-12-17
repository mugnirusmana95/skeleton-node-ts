# Automated Daily PostgreSQL Backup on macOS

A guide to backing up a PostgreSQL database every day using `pg_dump`, a shell script, and `launchd`.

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

On macOS, scheduling is handled by `launchd` through a per-user LaunchAgent.

Folder structure:

```text
~/postgresql-backup/
├── backup_pg.sh
├── data/
│   └── nama_database_20261217_230000.dump
└── logs/
    └── nama_database_20261217_230000.log

~/Library/LaunchAgents/
└── com.local.postgresql-backup.plist
```

## Prerequisites

- macOS.
- PostgreSQL or the PostgreSQL client tools (`pg_dump`, `pg_restore`, `createdb`).
- Homebrew (optional, for installing client tools).
- A database user with read access to every object being backed up.

If you use Homebrew, install the client tools with:

```bash
brew install libpq
```

Homebrew may not add `libpq` to PATH automatically. Add its `bin` directory using the Homebrew prefix:

```bash
# Apple Silicon
echo 'export PATH="$(brew --prefix libpq)/bin:$PATH"' >> ~/.zshrc

# The same command also works on Intel Macs
source ~/.zshrc
```

Verify that the commands are available:

```bash
pg_dump --version
pg_restore --version
```

## Password Setup

The password is stored in `~/.pgpass`, not in the script.

Create or edit `~/.pgpass`:

```text
localhost:5432:*:postgres:your_password
```

The format is `host:port:database:user:password`. If the password contains `:` or `\`, prefix that character with `\`.

Restrict its permissions:

```bash
chmod 600 ~/.pgpass
```

> PostgreSQL ignores `.pgpass` if its permissions are too open. The file stores the password in plain text.

## Backup Script

Create the backup directories:

```bash
mkdir -p "$HOME/postgresql-backup/data" "$HOME/postgresql-backup/logs"
```

Save the script as `~/postgresql-backup/backup_pg.sh`:

```bash
#!/usr/bin/env bash
set -Eeuo pipefail

BACKUP_DIR="$HOME/postgresql-backup/data"
LOG_DIR="$HOME/postgresql-backup/logs"
DB="nama_database"
PGUSER="postgres"
PGHOST="localhost"
PGPORT="5432"
KEEP_DAYS=7

# Homebrew libpq may not be available in launchd's default PATH.
if command -v brew >/dev/null 2>&1; then
    export PATH="$(brew --prefix libpq)/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin"
fi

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
chmod 700 "$HOME/postgresql-backup/backup_pg.sh"
```

## Script Configuration

| Variable | Description | Example |
|---|---|---|
| `BACKUP_DIR` | Backup file location | `~/postgresql-backup/data` |
| `LOG_DIR` | Log file location | `~/postgresql-backup/logs` |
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

Run the script:

```bash
"$HOME/postgresql-backup/backup_pg.sh"
```

Check that a `.dump` file appears in the `data` folder and the log contains an `OK` line:

```bash
ls -lh "$HOME/postgresql-backup/data"
tail -n 20 "$HOME"/postgresql-backup/logs/*.log
```

## Scheduling

macOS uses `launchd` for scheduled jobs. Create this file:

`~/Library/LaunchAgents/com.local.postgresql-backup.plist`

Replace `YOUR_USERNAME` with your macOS username and make sure the script path is correct:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>Label</key>
    <string>com.local.postgresql-backup</string>

    <key>ProgramArguments</key>
    <array>
        <string>/bin/bash</string>
        <string>/Users/YOUR_USERNAME/postgresql-backup/backup_pg.sh</string>
    </array>

    <key>StartCalendarInterval</key>
    <dict>
        <key>Hour</key>
        <integer>23</integer>
        <key>Minute</key>
        <integer>0</integer>
    </dict>

    <key>RunAtLoad</key>
    <false/>

    <key>StandardOutPath</key>
    <string>/Users/YOUR_USERNAME/postgresql-backup/launchd-output.log</string>

    <key>StandardErrorPath</key>
    <string>/Users/YOUR_USERNAME/postgresql-backup/launchd-error.log</string>
</dict>
</plist>
```

Find your username and home directory:

```bash
whoami
echo "$HOME"
```

Replace `/Users/YOUR_USERNAME` with your actual home directory; do not leave the placeholder in the plist.

Load and enable the LaunchAgent:

```bash
launchctl bootstrap "gui/$(id -u)" "$HOME/Library/LaunchAgents/com.local.postgresql-backup.plist"
```

Run the task now to test it:

```bash
launchctl kickstart -k "gui/$(id -u)/com.local.postgresql-backup"
```

Check its status:

```bash
launchctl print "gui/$(id -u)/com.local.postgresql-backup"
```

To disable the task:

```bash
launchctl bootout "gui/$(id -u)/com.local.postgresql-backup"
```

A LaunchAgent runs in the logged-in user's session. If the Mac is off or the user is not logged in at the scheduled time, the task will not run at that time. Keep the Mac awake during the backup window if the backup must run on schedule.

## Restore

Restore into a new database, then verify the data:

```bash
createdb -h localhost -p 5432 -U postgres db_restore
pg_restore -h localhost -p 5432 -U postgres -d db_restore \
  "$HOME/postgresql-backup/data/nama_database_20261217_230000.dump"
```

Make sure the target database exists and the user has the required privileges.

## Troubleshooting

| Problem | Possible cause | Solution |
|---|---|---|
| `no password supplied` | `.pgpass` not found or does not match | Check its location, content, `600` permissions, and the LaunchAgent user |
| `pg_dump: command not found` | LaunchAgent PATH does not include the `libpq` location | Make sure `libpq` is installed and the script PATH is correct |
| `connection refused` | PostgreSQL is stopped or the port is wrong | Check the PostgreSQL service and port |
| `permission denied` | Database user lacks privileges or the script is not executable | Check database permissions and run `chmod 700` on the script |
| Manual run works, LaunchAgent fails | Incorrect path, environment, or plist configuration | Use absolute paths and check `launchd-error.log` |
| Task does not run at the scheduled time | Mac is asleep/off or the user is not logged in | Keep the Mac on and the user logged in at the scheduled time |
| Disk full | Too many dumps or logs | Lower `KEEP_DAYS` and clean up logs |

Detailed `pg_dump` errors are written to the log files in the `logs` folder. Additional LaunchAgent output is written to `launchd-output.log` and `launchd-error.log`.

## Recommendations

- Copy backups to another location (NAS, external drive, or cloud).
- Test restores regularly.
- Back up roles and tablespaces separately, since `pg_dump` does not include them:

```bash
pg_dumpall -h localhost -p 5432 -U postgres --globals-only \
  -f "$HOME/postgresql-backup/globals.sql"
```
