# Backup Harian Otomatis PostgreSQL di Linux

Panduan backup database PostgreSQL setiap hari menggunakan `pg_dump`, shell script, dan cron.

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

```text
/opt/postgresql-backup/
├── backup_pg.sh
├── data/
│   └── nama_database_20261217_230000.dump
└── logs/
    └── nama_database_20261217_230000.log
```

## Prasyarat

- Distribusi Linux yang menggunakan systemd/cron (contoh Ubuntu atau Debian).
- PostgreSQL atau PostgreSQL client tools (`pg_dump`, `pg_restore`, `createdb`).
- User database yang punya hak baca atas seluruh objek yang di-backup.
- User Linux yang memiliki izin menulis ke direktori backup dan menjalankan cron.

Contoh instalasi client tools di Ubuntu/Debian:

```bash
sudo apt update
sudo apt install postgresql-client
```

Pastikan perintah tersedia:

```bash
pg_dump --version
pg_restore --version
```

## Konfigurasi Password

Password disimpan di file `.pgpass`, bukan di script.

1. Login menggunakan user Linux yang akan menjalankan backup.
2. Buat atau edit file `~/.pgpass`:

```text
localhost:5432:*:postgres:password_kamu
```

Formatnya `host:port:database:user:password`. Jika password mengandung `:` atau `\`, tambahkan `\` di depannya.

Atur permission agar hanya pemilik file yang dapat membacanya:

```bash
chmod 600 ~/.pgpass
```

> PostgreSQL akan mengabaikan file `.pgpass` jika permission-nya terlalu terbuka. File ini menyimpan password dalam bentuk teks biasa.

## Script Backup

Buat direktori backup:

```bash
sudo mkdir -p /opt/postgresql-backup/{data,logs}
sudo chown -R "$USER":"$USER" /opt/postgresql-backup
```

Simpan script sebagai `/opt/postgresql-backup/backup_pg.sh`:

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
chmod 700 /opt/postgresql-backup/backup_pg.sh
```

## Konfigurasi Script

| Variabel | Keterangan | Contoh |
|---|---|---|
| `BACKUP_DIR` | Lokasi file backup | `/opt/postgresql-backup/data` |
| `LOG_DIR` | Lokasi file log | `/opt/postgresql-backup/logs` |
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

Jalankan dengan user Linux yang memiliki file `.pgpass`:

```bash
/opt/postgresql-backup/backup_pg.sh
```

Periksa apakah file `.dump` muncul di folder `data` dan log berisi baris `OK`:

```bash
ls -lh /opt/postgresql-backup/data
tail -n 20 /opt/postgresql-backup/logs/*.log
```

## Penjadwalan

Gunakan cron milik user yang sama dengan pemilik file `.pgpass`:

```bash
crontab -e
```

Tambahkan baris berikut untuk menjalankan backup setiap hari pukul 23:00:

```cron
0 23 * * * /opt/postgresql-backup/backup_pg.sh
```

Pastikan cron aktif. Pada Ubuntu/Debian:

```bash
sudo systemctl enable --now cron
sudo systemctl status cron
```

Periksa daftar cron:

```bash
crontab -l
```

Cron berjalan dengan environment yang terbatas. Jika `pg_dump` tidak ditemukan saat dijalankan melalui cron, tambahkan direktori PostgreSQL ke `PATH` di bagian atas script, atau gunakan path absolut untuk `pg_dump`.

## Restore

Restore ke database baru, lalu periksa datanya:

```bash
createdb -h localhost -p 5432 -U postgres db_restore
pg_restore -h localhost -p 5432 -U postgres -d db_restore \
  "/opt/postgresql-backup/data/nama_database_20261217_230000.dump"
```

Pastikan database tujuan sudah dibuat dan user memiliki hak akses yang diperlukan.

## Troubleshooting

| Masalah | Kemungkinan penyebab | Solusi |
|---|---|---|
| `no password supplied` | `.pgpass` tidak ditemukan atau tidak cocok | Cek lokasi, isi, permission `600`, dan user yang menjalankan cron |
| `pg_dump: command not found` | PostgreSQL client tools belum terpasang atau PATH tidak sesuai | Instal `postgresql-client` atau atur PATH |
| `connection refused` | PostgreSQL tidak berjalan atau port salah | Periksa service PostgreSQL dan port |
| `permission denied` | User database kurang hak akses atau user Linux tidak bisa menulis ke folder | Periksa hak akses database dan direktori backup |
| Manual berhasil, cron gagal | Environment atau user cron berbeda | Pastikan cron memakai user pemilik `.pgpass` dan PATH sudah benar |
| Disk penuh | Terlalu banyak dump atau log | Kurangi `KEEP_DAYS` dan bersihkan log |

Detail error `pg_dump` ditulis ke file log pada folder `logs`.

## Rekomendasi

- Salin backup ke lokasi lain (NAS, drive eksternal, atau cloud).
- Uji restore secara berkala.
- Backup role dan tablespace secara terpisah, karena tidak ikut di `pg_dump`:

```bash
pg_dumpall -h localhost -p 5432 -U postgres --globals-only \
  -f /opt/postgresql-backup/globals.sql
```
