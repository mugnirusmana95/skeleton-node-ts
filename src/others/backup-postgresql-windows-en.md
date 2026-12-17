# Automated Daily PostgreSQL Backup on Windows

A guide to backing up a PostgreSQL database every day using `pg_dump`, a batch file, and Windows Task Scheduler.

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

The log messages inside the script are in Indonesian: `Mulai backup` (backup started), `GAGAL` (failed), and `OK` (succeeded).

Folder structure:

```
C:\backup\
├── backup_pg.bat
├── data\
│   └── nama_database_20261217_230000.dump
└── logs\
    └── nama_database_20261217_230000.log
```

## Prerequisites

- Windows 10/11 or Windows Server
- PostgreSQL or the PostgreSQL client tools (`pg_dump`, `pg_restore`)
- A database user with read access to every object being backed up
- Administrator rights to create the scheduled task

## Password Setup

The password is stored in `pgpass.conf`, not in the script.

1. Press `Win + R`, type `%APPDATA%`, and press Enter.
2. Create a `postgresql` folder if it does not exist.
3. Create a file named `pgpass.conf` containing:

```
localhost:5432:*:postgres:your_password
```

The format is `host:port:database:user:password`. If the password contains `:` or `\`, put a `\` before it.

> This file stores the password in plain text. Make sure only your account can access it.

## Backup Script

Save as `C:\backup\backup_pg.bat`:

```bat
@echo off
setlocal

set "PGBIN=C:\Program Files\PostgreSQL\17\bin"
set "BACKUP_DIR=C:\backup\data"
set "LOG_DIR=C:\backup\logs"
set "DB=nama_database"
set "PGUSER=postgres"
set "KEEP_DAYS=7"

if not exist "%BACKUP_DIR%" mkdir "%BACKUP_DIR%"
if not exist "%LOG_DIR%" mkdir "%LOG_DIR%"

for /f %%i in ('powershell -NoProfile -Command "Get-Date -Format yyyyMMdd_HHmmss"') do set "TS=%%i"
set "FILE=%BACKUP_DIR%\%DB%_%TS%.dump"
set "LOG=%LOG_DIR%\%DB%_%TS%.log"

echo [%date% %time%] Mulai backup %DB% > "%LOG%"

"%PGBIN%\pg_dump.exe" -h localhost -p 5432 -U %PGUSER% -w -F c -f "%FILE%" %DB% 2>> "%LOG%"

if errorlevel 1 (
    echo [%date% %time%] GAGAL backup %DB% >> "%LOG%"
    if exist "%FILE%" del "%FILE%"
    exit /b 1
)

echo [%date% %time%] OK %FILE% >> "%LOG%"

:: delete old backups, only if today's backup succeeded
forfiles /p "%BACKUP_DIR%" /m %DB%_*.dump /d -%KEEP_DAYS% /c "cmd /c del @path" 2>nul
exit /b 0
```

## Script Configuration

| Variable | Description | Example |
|---|---|---|
| `PGBIN` | PostgreSQL `bin` folder, match your version | `C:\Program Files\PostgreSQL\17\bin` |
| `BACKUP_DIR` | Backup file location | `C:\backup\data` |
| `LOG_DIR` | Log file location | `C:\backup\logs` |
| `DB` | Database name | `nama_database` |
| `PGUSER` | Database user | `postgres` |
| `KEEP_DAYS` | Backup age limit before deletion (days) | `7` |

If your host or port differs, change `-h` and `-p` on the `pg_dump` line, and update `pgpass.conf`.

**Retention notes:**

- Backups older than the `KEEP_DAYS` limit are deleted permanently and do not go to the Recycle Bin.
- On the first run with retention enabled, all matching old dumps are deleted at once. Move any you want to keep first.
- Log files are not deleted.
- The `%DB%_*.dump` pattern also matches databases with the same prefix (for example `app` and `app_test`). Use separate folders in that case.

## Manual Test

```bat
C:\backup\backup_pg.bat
```

Check that a `.dump` file appears in the `data` folder and the log contains an `OK` line.

## Scheduling

Open CMD as Administrator. This command runs the backup every day at 23:00:

```bat
schtasks /create /tn "Backup PostgreSQL" /tr "C:\backup\backup_pg.bat" /sc daily /st 23:00 /ru "%USERNAME%" /rp *
```

- Enter your Windows password when prompted, so the task also runs while you are logged out.
- Use the same account that owns `pgpass.conf`.
- In Task Scheduler, open the task properties, go to the **Settings** tab, and check **Run task as soon as possible after a scheduled start is missed**.

Test the task:

```bat
schtasks /run /tn "Backup PostgreSQL"
schtasks /query /tn "Backup PostgreSQL" /v /fo list
```

## Restore

Restore into a new database, then verify the data:

```bat
cd "C:\Program Files\PostgreSQL\17\bin"
createdb -U postgres db_restore
pg_restore -U postgres -d db_restore "C:\backup\data\file_name.dump"
```

## Troubleshooting

| Problem | Possible cause | Solution |
|---|---|---|
| `no password supplied` | `pgpass.conf` not found or does not match | Check its location, content, and the task account |
| `The system cannot find the path specified` | Wrong `PGBIN` | Match your PostgreSQL version |
| `connection refused` | PostgreSQL service stopped or wrong port | Check `services.msc` and the port |
| `permission denied` | Database user lacks privileges | Use a user with sufficient read access |
| Manual run works, task fails | Different task account or permissions | Check the task account and `C:\backup` permissions |
| Disk full | Too many dumps or logs | Lower `KEEP_DAYS` and clean up logs |

Detailed `pg_dump` errors are written to the log files in the `logs` folder.

## Recommendations

- Copy backups to another location (NAS, external drive, or cloud).
- Test restores regularly.
- Back up roles and tablespaces separately, since `pg_dump` does not include them:

```bat
"C:\Program Files\PostgreSQL\17\bin\pg_dumpall.exe" -U postgres --globals-only -f C:\backup\globals.sql
```
