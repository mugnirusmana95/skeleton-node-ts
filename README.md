# Application First Setup

This document describes the initial steps required to prepare the
environment and run the application.

## Table of Contents

1.  [Install Node.js Globally](#1-install-nodejs-globally)
2.  [Install pnpm Globally](#2-install-pnpm-globally)
3.  [Set Up PostgreSQL Database](#3-set-up-postgresql-database)
4.  [Set Up Redis](#4-set-up-redis)
5.  [Set Up MinIO (Optional)](#5-set-up-minio-optional)
6.  [Set Up Axiom (Optional)](#6-set-up-axiom-optional)
7.  [Configure the Project
    Environment](#7-configure-the-project-environment)
8.  [Install Dependencies](#8-install-dependencies)
9.  [Create the Database and Run
    Migrations](#9-create-the-database-and-run-migrations)
10. [Run the Seeder](#10-run-the-seeder)
11. [Run the Application](#11-run-the-application)

## 1. Install Node.js Globally

Node.js is required to run the application and JavaScript/TypeScript
tooling. The **minimum required version is v20.19.5**.

1.  Open the official website: <https://nodejs.org/en/download>.
2.  Choose the installer or installation method for your operating
    system.
3.  Install Node.js version `20.19.5` or newer.
4.  Open a new terminal and verify:

``` bash
node --version
npm --version
```

Make sure the active Node.js version is not lower than `v20.19.5`.

## 2. Install pnpm Globally

pnpm is used to manage project dependencies and run project scripts.

Official installation guide: <https://pnpm.io/installation>

After installing Node.js, run:

``` bash
npm install --global pnpm
```

Verify:

``` bash
pnpm --version
```

If `pnpm` is not recognized, reopen the terminal and make sure the
global npm installation directory is included in `PATH`.

## 3. Set Up PostgreSQL Database

PostgreSQL is the application's primary database and **is required**.

Official website and downloads: <https://www.postgresql.org/download/>

1.  Select your operating system on the PostgreSQL download page.
2.  Follow the official installation instructions.
3.  Prepare a database user and password.
4.  Make sure the PostgreSQL service is running and its port is
    accessible.

Common connection settings:

  Parameter   Example
  ----------- --------------------------------------------
  Host        `localhost`
  Port        `5432`
  Database    Match the value in `.env`
  Username    `postgres` or a dedicated application user
  Password    PostgreSQL user's password

Test the connection:

``` bash
psql -h localhost -p 5432 -U postgres -d postgres
```

Adjust the host, port, and username to match your installation. The
application database will be created in the migration setup below.

## 4. Set Up Redis

Redis is a supporting service required by the application. It must be
running and accessible.

-   Official downloads: <https://redis.io/downloads/>
-   Installation documentation:
    <https://redis.io/docs/latest/install/install-redis/>

1.  Choose an installation method for your operating system.
2.  Install and start Redis as a service or background process.
3.  Match the Redis host and port with the values in `.env`.

A common default is `localhost:6379`.

Test the connection:

``` bash
redis-cli ping
```

A successful connection returns:

``` text
PONG
```

If Redis uses a password or a custom port, adjust the configuration and
test command accordingly.

## 5. Set Up MinIO (Optional)

MinIO is used as object storage. Skip this section if the application
will use local file storage.

-   Official website: <https://min.io/>
-   Documentation: <https://docs.min.io/>
-   Installation guide: <https://min.io/docs/minio/linux/index.html>

1.  Choose a deployment method for your environment (server or
    container).
2.  Run MinIO with a persistent data directory.
3.  Prepare the S3/API endpoint, access key, secret key, and bucket.
4.  Make sure the application can reach the MinIO endpoint.
5.  Enter the MinIO settings in `.env`, using the variable names defined
    in `.env.example`.

A commonly used local endpoint is `http://localhost:9000`. The console
port may differ depending on the MinIO configuration. The bucket and
credentials must come from your actual MinIO deployment.

To enable MinIO, change this setting in `.env`:

``` env
UPLOAD_DISK=local
```

to:

``` env
UPLOAD_DISK=minio
```

Also fill in all other MinIO settings required by `.env.example`. Do not
use default credentials in production. If you are not using MinIO, leave
`UPLOAD_DISK=local`.

## 6. Set Up Axiom (Optional)

Axiom can be used to send, store, search, and analyze application logs
centrally. Skip this section if you do not want to use Axiom.

-   Official website: <https://axiom.co/>
-   Documentation: <https://axiom.co/docs>
-   Quickstart: <https://axiom.co/docs/getting-started>

Setup steps:

1.  Create an Axiom account or sign in.
2.  Create a dataset to receive application logs.
3.  Create an API token with permission to ingest data into that
    dataset.
4.  Keep the dataset name and API token available.
5.  Configure Axiom in `.env`, using the variable names provided by
    `.env.example`.

Environment variable names must follow this project's `.env.example`. Do
not invent or rename variables based on external examples. The API token
is secret: do not commit it to Git or hardcode it in source code.

## 7. Configure the Project Environment

In the project root directory, copy `.env.example` to `.env`:

``` bash
cp .env.example .env
```

On Windows Command Prompt, you can use:

``` bat
copy .env.example .env
```

Make sure `.env` is in the project root, then adjust its values for your
environment, especially:

-   PostgreSQL connection: host, port, database, username, and password.
-   Redis connection: host, port, and password if applicable.
-   Other settings required by `.env.example`.
-   MinIO settings if MinIO is enabled.
-   Axiom settings if Axiom is enabled.

### Special first-setup setting

Find:

``` env
RUNNING_SEEDER_REGION=false
```

Temporarily change it to:

``` env
RUNNING_SEEDER_REGION=true
```

This setting is required only once, for the initial seeder run during
first setup. After the seeder succeeds, it must be changed back to
`false`.

If you are using MinIO, also change:

``` env
UPLOAD_DISK=local
```

to:

``` env
UPLOAD_DISK=minio
```

If you are not using MinIO, leave `UPLOAD_DISK=local`.

## 8. Install Dependencies

Run the command from the project root (the directory containing
`package.json`):

``` bash
pnpm install
```

Wait for all dependencies to finish installing.

## 9. Create the Database and Run Migrations

### Create the database

Create a PostgreSQL database whose name matches the database setting in
`.env`.

For example:

``` bash
createdb -h localhost -p 5432 -U postgres nama_database
```

Replace `nama_database` with the database name in `.env`. If the
database already exists, skip this step. Make sure the application
database user has the required permissions.

### Run migrations

From the project root, run:

``` bash
pnpm migration:run
```

Make sure the migrations complete successfully before proceeding.

## 10. Run the Seeder

**Before running the seeder, make sure `.env` contains
`RUNNING_SEEDER_REGION=true`.**

``` env
RUNNING_SEEDER_REGION=true
```

Run:

``` bash
pnpm seed
```

Wait for the seeder to complete successfully. After it succeeds,
immediately change `.env` back to:

``` env
RUNNING_SEEDER_REGION=false
```

The `true` value is only for the one-time first setup. Do not leave it
enabled during normal application usage.

## 11. Run the Application

### Development

``` bash
pnpm dev
```

### Production

Build the application first:

``` bash
pnpm build
```

After the build succeeds, run:

``` bash
pnpm start
```

Make sure the production environment configuration is correct before
running the application on a production server.

## First Setup Checklist

-   [ ] Node.js `v20.19.5` or newer is installed.
-   [ ] pnpm is installed globally.
-   [ ] PostgreSQL is installed and running.
-   [ ] Redis is installed and running.
-   [ ] MinIO is configured if it will be used.
-   [ ] Axiom is configured if logs will be sent to Axiom.
-   [ ] `.env` is copied from `.env.example` and configured.
-   [ ] `RUNNING_SEEDER_REGION=true` is set before the first seeder run.
-   [ ] `UPLOAD_DISK=minio` is set if MinIO is being used.
-   [ ] `pnpm install` completes successfully.
-   [ ] The PostgreSQL database is created.
-   [ ] `pnpm migration:run` completes successfully.
-   [ ] `pnpm seed` completes successfully.
-   [ ] `RUNNING_SEEDER_REGION` is changed back to `false`.
-   [ ] The application runs with `pnpm dev` or `pnpm build` followed by
    `pnpm start`.
