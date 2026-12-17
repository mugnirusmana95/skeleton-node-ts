# Backup Harian Otomatis PostgreSQL di macOS

Panduan backup database PostgreSQL setiap hari menggunakan `pg_dump`, shell script, dan `launchd`.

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

Di macOS, penjadwalan menggunakan `launchd` melalui LaunchAgent milik user.

Struktur folder:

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

## Prasyarat

- macOS.
- PostgreSQL atau PostgreSQL client tools (`pg_dump`, `pg_restore`, `createdb`).
- Homebrew (opsional, untuk instalasi client tools).
- User database yang punya hak baca atas seluruh objek yang di-backup.

Jika menggunakan Homebrew, client tools dapat dipasang dengan:

```bash
brew install libpq
```

Homebrew biasanya tidak menambahkan `libpq` ke PATH secara otomatis. Tambahkan direktori `bin` sesuai lokasi Homebrew:

```bash
# Apple Silicon
echo 'export PATH="$(brew --prefix libpq)/bin:$PATH"' >> ~/.zshrc

# Intel Mac juga dapat menggunakan perintah yang sama
source ~/.zshrc
```

Pastikan tersedia:

```bash
pg_dump --version
pg_restore --version
```

## Konfigurasi Password

Password disimpan di file `~/.pgpass`, bukan di script.

Buat atau edit file `~/.pgpass`:

```text
localhost:5432:*:postgres:password_kamu
```

Formatnya `host:port:database:user:password`. Jika password mengandung `:` atau `\`, tambahkan `\` di depannya.

Atur permission:

```bash
chmod 600 ~/.pgpass
```

> PostgreSQL akan mengabaikan file `.pgpass` jika permission-nya terlalu terbuka. File ini menyimpan password dalam bentuk teks biasa.

## Script Backup

Buat direktori backup:

```bash
mkdir -p "$HOME/postgresql-backup/data" "$HOME/postgresql-backup/logs"
```

Simpan script sebagai `~/postgresql-backup/backup_pg.sh`:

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

# Homebrew libpq mungkin tidak otomatis tersedia pada PATH launchd.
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

log "Mulai backup $DB"

if pg_dump -h "$PGHOST" -p "$PGPORT" -U "$PGUSER" -w -F c -f "$FILE" "$DB" 2>> "$LOG"; then
    log "OK $FILE"
else
    log "GAGAL backup $DB"
    rm -f "$FILE"
    exit 1
fi

# Hapus backup lama, hanya jika backup hari ini berhasil.
find "$BACKUP_DIR" -maxdepth 1 -type f -name "${DB}_*.dump" -mtime "+$((KEEP_DAYS - 1))" -delete
```

Jadikan script dapat dijalankan:

```bash
chmod 700 "$HOME/postgresql-backup/backup_pg.sh"
```

## Konfigurasi Script

| Variabel | Keterangan | Contoh |
|---|---|---|
| `BACKUP_DIR` | Lokasi file backup | `~/postgresql-backup/data` |
| `LOG_DIR` | Lokasi file log | `~/postgresql-backup/logs` |
| `DB` | Nama database | `nama_database` |
| `PGUSER` | User database | `postgres` |
| `PGHOST` | Host PostgreSQL | `localhost` |
| `PGPORT` | Port PostgreSQL | `5432` |
| `KEEP_DAYS` | Batas umur backup sebelum dihapus (hari) | `7` |

Jika host atau port berbeda, ubah `PGHOST` dan `PGPORT`, serta sesuaikan entri di `~/.pgpass`.

**Catatan retensi:**

- Backup yang sudah melewati batas retensi dihapus permanen.
- Penghapusan dilakukan hanya setelah backup terbaru berhasil.
- File log tidak ikut dihapus.
- Pola `${DB}_*.dump` juga cocok dengan database berawalan sama (misalnya `app` dan `app_test`). Gunakan direktori terpisah untuk kasus ini.
- `find -mtime` menghitung umur berdasarkan kelipatan 24 jam; waktu penghapusan tidak selalu tepat pada jam yang sama dengan waktu backup.

## Uji Coba Manual

Jalankan:

```bash
"$HOME/postgresql-backup/backup_pg.sh"
```

Periksa apakah file `.dump` muncul di folder `data` dan log berisi baris `OK`:

```bash
ls -lh "$HOME/postgresql-backup/data"
tail -n 20 "$HOME"/postgresql-backup/logs/*.log
```

## Penjadwalan

macOS menggunakan `launchd` untuk menjalankan task terjadwal. Buat file:

`~/Library/LaunchAgents/com.local.postgresql-backup.plist`

Ganti `YOUR_USERNAME` dengan username macOS kamu dan pastikan path script sesuai:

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

Untuk mengetahui username dan home directory:

```bash
whoami
echo "$HOME"
```

Ganti `/Users/YOUR_USERNAME` dengan hasil home directory kamu, bukan teks literal `YOUR_USERNAME`.

Muat dan aktifkan LaunchAgent:

```bash
launchctl bootstrap "gui/$(id -u)" "$HOME/Library/LaunchAgents/com.local.postgresql-backup.plist"
```

Untuk menjalankan dan menguji task sekarang:

```bash
launchctl kickstart -k "gui/$(id -u)/com.local.postgresql-backup"
```

Periksa status:

```bash
launchctl print "gui/$(id -u)/com.local.postgresql-backup"
```

Untuk menonaktifkan task:

```bash
launchctl bootout "gui/$(id -u)/com.local.postgresql-backup"
```

LaunchAgent berjalan dalam sesi user yang sedang login. Jika Mac mati atau user tidak login pada waktu jadwal, task tidak berjalan pada waktu tersebut. Atur Mac agar tidak sleep pada waktu backup jika backup harus berjalan sesuai jadwal.

## Restore

Restore ke database baru, lalu periksa datanya:

```bash
createdb -h localhost -p 5432 -U postgres db_restore
pg_restore -h localhost -p 5432 -U postgres -d db_restore \
  "$HOME/postgresql-backup/data/nama_database_20261217_230000.dump"
```

Pastikan database tujuan sudah dibuat dan user memiliki hak akses yang diperlukan.

## Troubleshooting

| Masalah | Kemungkinan penyebab | Solusi |
|---|---|---|
| `no password supplied` | `.pgpass` tidak ditemukan atau tidak cocok | Cek lokasi, isi, permission `600`, dan user yang menjalankan LaunchAgent |
| `pg_dump: command not found` | PATH LaunchAgent tidak memuat lokasi `libpq` | Pastikan `libpq` terpasang dan PATH pada script sudah benar |
| `connection refused` | PostgreSQL tidak berjalan atau port salah | Periksa service PostgreSQL dan port |
| `permission denied` | User database kurang hak akses atau script tidak executable | Periksa hak akses database dan jalankan `chmod 700` pada script |
| Manual berhasil, LaunchAgent gagal | Path, environment, atau konfigurasi plist salah | Gunakan path absolut dan periksa `launchd-error.log` |
| Task tidak berjalan saat jadwal | Mac sleep/mati atau user belum login | Pastikan Mac aktif dan user login pada waktu jadwal |
| Disk penuh | Terlalu banyak dump atau log | Kurangi `KEEP_DAYS` dan bersihkan log |

Detail error `pg_dump` ditulis ke file log pada folder `logs`. Output tambahan LaunchAgent ditulis ke `launchd-output.log` dan `launchd-error.log`.

## Rekomendasi

- Salin backup ke lokasi lain (NAS, drive eksternal, atau cloud).
- Uji restore secara berkala.
- Backup role dan tablespace secara terpisah, karena tidak ikut di `pg_dump`:

```bash
pg_dumpall -h localhost -p 5432 -U postgres --globals-only \
  -f "$HOME/postgresql-backup/globals.sql"
```
