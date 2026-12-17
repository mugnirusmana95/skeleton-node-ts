# First Setup Aplikasi

Dokumen ini menjelaskan langkah awal untuk menyiapkan environment dan
menjalankan aplikasi.

## Daftar Isi

1.  [Setup Global Node.js](#1-setup-global-nodejs)
2.  [Setup Global pnpm](#2-setup-global-pnpm)
3.  [Setup Database PostgreSQL](#3-setup-database-postgresql)
4.  [Setup Redis](#4-setup-redis)
5.  [Setup MinIO (Opsional)](#5-setup-minio-opsional)
6.  [Setup Axiom (Opsional)](#6-setup-axiom-opsional)
7.  [Konfigurasi Environment
    Project](#7-konfigurasi-environment-project)
8.  [Install Dependencies](#8-install-dependencies)
9.  [Buat Database dan Jalankan
    Migration](#9-buat-database-dan-jalankan-migration)
10. [Jalankan Seeder](#10-jalankan-seeder)
11. [Menjalankan Aplikasi](#11-menjalankan-aplikasi)

## 1. Setup Global Node.js

Node.js digunakan untuk menjalankan aplikasi dan tooling
JavaScript/TypeScript. Versi minimum yang dibutuhkan adalah
**v20.19.5**.

1.  Buka website resmi <https://nodejs.org/en/download>.
2.  Pilih installer/metode instalasi sesuai sistem operasi.
3.  Install Node.js versi `20.19.5` atau lebih baru.
4.  Buka terminal baru dan verifikasi:

``` bash
node --version
npm --version
```

Pastikan versi aktif Node.js tidak lebih rendah dari `v20.19.5`.

## 2. Setup Global pnpm

pnpm digunakan untuk mengelola dependencies dan menjalankan script
project.

Dokumentasi resmi: <https://pnpm.io/installation>

Pastikan Node.js sudah terpasang, lalu jalankan:

``` bash
npm install --global pnpm
```

Verifikasi:

``` bash
pnpm --version
```

Jika `pnpm` tidak dikenali, buka ulang terminal dan pastikan direktori
instalasi global npm sudah masuk ke `PATH`.

## 3. Setup Database PostgreSQL

PostgreSQL merupakan database utama aplikasi dan **wajib digunakan**.

Website resmi dan installer: <https://www.postgresql.org/download/>

1.  Pilih sistem operasi pada halaman download PostgreSQL.
2.  Ikuti petunjuk instalasi resmi.
3.  Siapkan user database dan password.
4.  Pastikan service PostgreSQL berjalan dan port dapat diakses.

Contoh konfigurasi koneksi yang umum:

  Parameter   Contoh
  ----------- --------------------------------------
  Host        `localhost`
  Port        `5432`
  Database    Sesuai `.env`
  Username    `postgres` atau user khusus aplikasi
  Password    Password user PostgreSQL

Uji koneksi:

``` bash
psql -h localhost -p 5432 -U postgres -d postgres
```

Sesuaikan host, port, dan username dengan instalasi masing-masing.
Database aplikasi dibuat pada tahap migration di bawah.

## 4. Setup Redis

Redis merupakan service pendukung aplikasi dan harus berjalan serta
dapat diakses oleh aplikasi.

-   Download resmi: <https://redis.io/downloads/>
-   Dokumentasi instalasi:
    <https://redis.io/docs/latest/install/install-redis/>

1.  Pilih metode instalasi sesuai sistem operasi.
2.  Install dan jalankan Redis sebagai service/proses background.
3.  Sesuaikan host dan port Redis dengan `.env`.

Default yang umum digunakan adalah `localhost:6379`.

Uji koneksi:

``` bash
redis-cli ping
```

Jika berhasil, Redis akan mengembalikan:

``` text
PONG
```

Jika menggunakan password atau port khusus, sesuaikan konfigurasi dan
perintah pengujian.

## 5. Setup MinIO (Opsional)

MinIO digunakan sebagai object storage. Lewati bagian ini jika aplikasi
akan menggunakan penyimpanan lokal.

-   Website resmi: <https://min.io/>
-   Dokumentasi: <https://docs.min.io/>
-   Panduan instalasi: <https://min.io/docs/minio/linux/index.html>

1.  Pilih metode deployment sesuai environment (server atau container).
2.  Jalankan MinIO dengan direktori data yang persisten.
3.  Siapkan endpoint S3/API, access key, secret key, dan bucket.
4.  Pastikan aplikasi dapat mengakses endpoint MinIO.
5.  Isi konfigurasi MinIO pada `.env` sesuai nama variabel yang tersedia
    di `.env.example`.

Contoh endpoint lokal yang umum adalah `http://localhost:9000`. Port
console dapat berbeda sesuai konfigurasi. Bucket dan credentials harus
berasal dari deployment MinIO yang digunakan.

Untuk mengaktifkan MinIO, ubah di `.env`:

``` env
UPLOAD_DISK=local
```

menjadi:

``` env
UPLOAD_DISK=minio
```

Isi juga seluruh konfigurasi MinIO lainnya yang diminta `.env.example`.
Jangan gunakan credential default untuk production. Jika tidak
menggunakan MinIO, biarkan `UPLOAD_DISK=local`.

## 6. Setup Axiom (Opsional)

Axiom dapat digunakan untuk mengirim, menyimpan, mencari, dan
menganalisis log aplikasi secara terpusat. Lewati bagian ini jika tidak
ingin menggunakan Axiom.

-   Website resmi: <https://axiom.co/>
-   Dokumentasi: <https://axiom.co/docs>
-   Quickstart: <https://axiom.co/docs/getting-started>

Langkah setup:

1.  Buat akun atau login ke Axiom.
2.  Buat dataset untuk menerima log aplikasi.
3.  Buat API token dengan izin ingest ke dataset tersebut.
4.  Simpan nama dataset dan API token.
5.  Isi konfigurasi Axiom di `.env` sesuai nama variabel yang tersedia
    pada `.env.example`.

Nama environment variable harus mengikuti `.env.example` project. Jangan
mengarang atau mengganti nama variabel berdasarkan contoh eksternal. API
token adalah rahasia: jangan commit ke Git atau menaruhnya di source
code.

## 7. Konfigurasi Environment Project

Di root directory project, salin `.env.example` menjadi `.env`:

``` bash
cp .env.example .env
```

Pada Windows Command Prompt dapat menggunakan:

``` bat
copy .env.example .env
```

Pastikan `.env` berada di root project, lalu sesuaikan seluruh nilainya
dengan environment yang digunakan, terutama:

-   Koneksi PostgreSQL: host, port, database, username, password.
-   Koneksi Redis: host, port, dan password jika ada.
-   Konfigurasi lain yang diwajibkan oleh `.env.example`.
-   Konfigurasi MinIO jika digunakan.
-   Konfigurasi Axiom jika digunakan.

### Pengaturan khusus first setup

Cari:

``` env
RUNNING_SEEDER_REGION=false
```

Ubah sementara menjadi:

``` env
RUNNING_SEEDER_REGION=true
```

Pengaturan ini hanya untuk satu kali proses seeder pada first setup.
Setelah seeder berhasil, wajib dikembalikan menjadi `false`.

Jika menggunakan MinIO, ubah juga:

``` env
UPLOAD_DISK=local
```

menjadi:

``` env
UPLOAD_DISK=minio
```

Jika tidak menggunakan MinIO, biarkan `UPLOAD_DISK=local`.

## 8. Install Dependencies

Jalankan perintah dari root project (direktori yang berisi
`package.json`):

``` bash
pnpm install
```

Tunggu hingga seluruh dependencies selesai di-install.

## 9. Buat Database dan Jalankan Migration

### Buat database

Buat database PostgreSQL dengan nama yang sama seperti konfigurasi
database di `.env`.

Contoh:

``` bash
createdb -h localhost -p 5432 -U postgres nama_database
```

Ganti `nama_database` dengan nama database di `.env`. Jika database
sudah dibuat, lewati langkah ini. Pastikan user aplikasi memiliki
permission yang diperlukan.

### Jalankan migration

Dari root project, jalankan:

``` bash
pnpm migration:run
```

Pastikan migration selesai tanpa error sebelum melanjutkan.

## 10. Jalankan Seeder

**Sebelum menjalankan seeder, pastikan `.env` berisi
`RUNNING_SEEDER_REGION=true`.**

``` env
RUNNING_SEEDER_REGION=true
```

Jalankan:

``` bash
pnpm seed
```

Tunggu sampai seeder selesai dengan sukses. Setelah berhasil, segera
ubah kembali `.env`:

``` env
RUNNING_SEEDER_REGION=false
```

Nilai `true` hanya digunakan satu kali pada first setup. Jangan biarkan
aktif untuk penggunaan normal.

## 11. Menjalankan Aplikasi

### Development

``` bash
pnpm dev
```

### Production

Build aplikasi terlebih dahulu:

``` bash
pnpm build
```

Setelah build berhasil, jalankan:

``` bash
pnpm start
```

Pastikan konfigurasi environment production sudah benar sebelum
menjalankan aplikasi di server production.

## Checklist First Setup

-   [ ] Node.js minimal `v20.19.5` terpasang.
-   [ ] pnpm terpasang secara global.
-   [ ] PostgreSQL terpasang dan berjalan.
-   [ ] Redis terpasang dan berjalan.
-   [ ] MinIO disiapkan jika digunakan.
-   [ ] Axiom dikonfigurasi jika log akan dikirim ke Axiom.
-   [ ] `.env` dibuat dari `.env.example` dan nilainya disesuaikan.
-   [ ] `RUNNING_SEEDER_REGION=true` sebelum seeder pertama.
-   [ ] `UPLOAD_DISK=minio` jika menggunakan MinIO.
-   [ ] `pnpm install` berhasil.
-   [ ] Database PostgreSQL dibuat.
-   [ ] `pnpm migration:run` berhasil.
-   [ ] `pnpm seed` berhasil.
-   [ ] `RUNNING_SEEDER_REGION` dikembalikan menjadi `false`.
-   [ ] Aplikasi berjalan dengan `pnpm dev` atau `pnpm build` lalu
    `pnpm start`.
