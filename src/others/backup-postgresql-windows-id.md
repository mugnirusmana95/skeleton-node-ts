# Backup Harian Otomatis PostgreSQL di Windows

Panduan backup database PostgreSQL setiap hari menggunakan `pg_dump`, file batch, dan Windows Task Scheduler.

## Daftar Isi

1. [Gambaran Umum](#gambaran-umum)
2. [Prasyarat](#prasyarat)
3. [Konfigurasi Password](#konfigurasi-password)
4. [Script Backup](#script-backup)
5. [Konfigurasi Script](#konfigurasi-script)
6. [Uji Coba Manual](#uji-coba-manual)
7. [Penjadwalan](#penjadwalan)
8. [Restore](#restore)
9. [Troubleshooting](#troubleshooting)
10. [Rekomendasi](#rekomendasi)

## Gambaran Umum

Setiap kali dijalankan, script akan:

1. Membuat backup database dalam format custom (`.dump`).
2. Menulis file log tersendiri dengan timestamp yang sama.
3. Menghapus file dump setengah jadi jika backup gagal.
4. Jika backup berhasil, menghapus dump yang berumur `KEEP_DAYS` hari atau lebih.

Struktur folder:

```
C:\backup\
├── backup_pg.bat
├── data\
│   └── nama_database_20261217_230000.dump
└── logs\
    └── nama_database_20261217_230000.log
```

## Prasyarat

- Windows 10/11 atau Windows Server
- PostgreSQL atau PostgreSQL client tools (`pg_dump`, `pg_restore`)
- User database yang punya hak baca atas seluruh objek yang di-backup
- Hak Administrator untuk membuat task

## Konfigurasi Password

Password disimpan di file `pgpass.conf`, bukan di script.

1. Tekan `Win + R`, ketik `%APPDATA%`, lalu Enter.
2. Buat folder `postgresql` jika belum ada.
3. Buat file `pgpass.conf` berisi:

```
localhost:5432:*:postgres:password_kamu
```

Formatnya `host:port:database:user:password`. Jika password mengandung `:` atau `\`, tambahkan `\` di depannya.

> File ini berisi password dalam bentuk teks biasa. Pastikan hanya akun kamu yang bisa mengaksesnya.

## Script Backup

Simpan sebagai `C:\backup\backup_pg.bat`:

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

:: hapus backup lama, hanya jika backup hari ini berhasil
forfiles /p "%BACKUP_DIR%" /m %DB%_*.dump /d -%KEEP_DAYS% /c "cmd /c del @path" 2>nul
exit /b 0
```

## Konfigurasi Script

| Variabel | Keterangan | Contoh |
|---|---|---|
| `PGBIN` | Folder `bin` PostgreSQL, sesuaikan versinya | `C:\Program Files\PostgreSQL\17\bin` |
| `BACKUP_DIR` | Lokasi file backup | `C:\backup\data` |
| `LOG_DIR` | Lokasi file log | `C:\backup\logs` |
| `DB` | Nama database | `nama_database` |
| `PGUSER` | User database | `postgres` |
| `KEEP_DAYS` | Batas umur backup sebelum dihapus (hari) | `7` |

Jika host atau port berbeda, ubah `-h` dan `-p` di baris `pg_dump`, serta isi `pgpass.conf`.

**Catatan retensi:**

- Backup yang lebih lama dari batas `KEEP_DAYS` dihapus permanen, tidak masuk Recycle Bin.
- Saat pertama kali diaktifkan, semua dump lama yang cocok akan langsung terhapus. Pindahkan dulu yang ingin disimpan.
- File log tidak ikut dihapus.
- Pola `%DB%_*.dump` juga cocok dengan database berawalan sama (misalnya `app` dan `app_test`). Gunakan folder terpisah untuk kasus ini.

## Uji Coba Manual

```bat
C:\backup\backup_pg.bat
```

Pastikan file `.dump` muncul di folder `data` dan log berisi baris `OK`.

## Penjadwalan

Buka CMD sebagai Administrator. Perintah berikut menjalankan backup setiap hari pukul 23:00:

```bat
schtasks /create /tn "Backup PostgreSQL" /tr "C:\backup\backup_pg.bat" /sc daily /st 23:00 /ru "%USERNAME%" /rp *
```

- Masukkan password Windows saat diminta, agar task tetap jalan saat logout.
- Gunakan akun yang sama dengan pemilik `pgpass.conf`.
- Di Task Scheduler, buka properti task, tab **Settings**, centang **Run task as soon as possible after a scheduled start is missed**.

Uji task:

```bat
schtasks /run /tn "Backup PostgreSQL"
schtasks /query /tn "Backup PostgreSQL" /v /fo list
```

## Restore

Restore ke database baru, lalu periksa datanya:

```bat
cd "C:\Program Files\PostgreSQL\17\bin"
createdb -U postgres db_restore
pg_restore -U postgres -d db_restore "C:\backup\data\nama_file.dump"
```

## Troubleshooting

| Masalah | Kemungkinan penyebab | Solusi |
|---|---|---|
| `no password supplied` | `pgpass.conf` tidak terbaca atau tidak cocok | Cek lokasi, isi, dan akun yang menjalankan task |
| `The system cannot find the path specified` | `PGBIN` salah | Sesuaikan versi PostgreSQL |
| `connection refused` | Service PostgreSQL mati atau port salah | Cek `services.msc` dan port |
| `permission denied` | User database kurang hak akses | Gunakan user dengan hak baca yang cukup |
| Manual berhasil, task gagal | Akun atau hak akses task berbeda | Cek akun task dan izin folder `C:\backup` |
| Disk penuh | Terlalu banyak dump atau log | Kurangi `KEEP_DAYS`, bersihkan log |

Detail error `pg_dump` ada di file log pada folder `logs`.

## Rekomendasi

- Salin backup ke lokasi lain (NAS, drive eksternal, atau cloud).
- Uji restore secara berkala.
- Backup role dan tablespace secara terpisah, karena tidak ikut di `pg_dump`:

```bat
"C:\Program Files\PostgreSQL\17\bin\pg_dumpall.exe" -U postgres --globals-only -f C:\backup\globals.sql
```
