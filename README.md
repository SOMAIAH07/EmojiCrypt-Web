# EmojiCrypt Web

EmojiCrypt Web is a secure, full-stack workspace for authenticated text and file encryption. It combines server-side **AES-256-GCM**, SHA-256 key derivation, S3-backed encrypted file storage, persisted per-user activity history, and a cyberpunk dark-mode interface.

The project is designed for the Manus WebDev runtime and can also be cloned into a compatible Node.js environment. The repository includes the complete authored source, configuration, database schema, migrations, tests, and UI implementation needed to reproduce the application.

> **Current deployment:** [emojicrypt-gtnjzapk.manus.space](https://emojicrypt-gtnjzapk.manus.space)
>
> **Saved WebDev version:** `manus-webdev://7aa8a264`

## Features

| Area | Implementation |
| --- | --- |
| Authentication | Manus OAuth with auth-aware public and protected routes. |
| Text encryption | Server-side AES-256-GCM with SHA-256 password derivation, fresh 12-byte nonce, and authenticated tag. |
| Emoji codec | Exact 256-entry raw Go CLI alphabet preserved in `server/crypto.ts`; Go-style duplicate overwrite behavior is tested. Web-generated text uses a versioned reversible emoji frame because the archived source alphabet contains duplicate glyphs. |
| File encryption | Strictly supports TXT, PDF, DOCX, PNG, JPG/JPEG, and ZIP. Encrypted bytes are stored through the Manus S3 storage helper. |
| Persistence | Drizzle schema and query helpers persist encrypted-file metadata, activity history, and per-user statistics. |
| Interface | Responsive cyberpunk dark theme with neon cyan/purple accents, glassmorphism panels, glowing actions, and Framer Motion transitions. |
| Quality | Vitest unit/integration tests, TypeScript checking, and a production build script. |

## Technology Stack

The frontend uses React 19, TypeScript, Vite, Tailwind CSS 4, Radix UI, Framer Motion, Wouter, and the tRPC React client. The backend uses Node.js, Express, tRPC 11, Drizzle ORM, and MySQL/TiDB-compatible SQL. Node's built-in `crypto` module provides AES-256-GCM and SHA-256 operations.

## Repository Layout

```text
client/
  index.html
  src/
    components/       Shared UI and authenticated layout
    pages/            Home, Encrypt, Decrypt, Dashboard, Profile
    lib/trpc.ts       Typed tRPC client
    index.css         Cyberpunk design system
server/
  _core/              Manus framework plumbing; normally do not modify
  crypto.ts           AES-256-GCM and emoji codec implementation
  db.ts               Database access helpers
  routers.ts          tRPC feature procedures
  storage.ts          S3 storage helpers
  *.test.ts           Unit and integration coverage
drizzle/
  schema.ts           Database schema
  migrations/         Generated migration SQL and metadata
shared/               Shared constants and types
references/           Project reference documentation
README.md             This file
package.json          Scripts and dependencies
pnpm-lock.yaml        Locked dependency graph
```

## Requirements

For a local clone, install Node.js 22 or newer and pnpm 10 or newer. You also need a MySQL-compatible database such as MySQL or TiDB. Manus-hosted projects receive their platform credentials automatically; a standalone clone needs equivalent OAuth, storage, and database services.

## Fresh Clone Setup

Clone the repository and install the locked dependencies:

```bash
git clone https://github.com/SOMAIAH07/EmojiCrypt-Web.git
cd emojicrypt
pnpm install
touch .env
```

Fill the local `.env` values using the configuration table below. Never commit `.env`; it is intentionally ignored by Git. The repository intentionally does not include a credential template file; use this documented table and the Manus project Secrets panel as the source of truth.

Start the development server:

```bash
pnpm dev
```

The project uses the scaffold's single-server development entry point, `server/_core/index.ts`. The terminal output will show the local preview address. Use the Manus Management UI preview when working inside WebDev.

## Environment Configuration

The following variables are required by the Manus WebDev template or by the feature code. Values shown below are placeholders only.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | MySQL/TiDB connection string for users, files, history, and statistics. |
| `JWT_SECRET` | Secret used for signing session cookies/JWT-backed auth state. Use a long random value. |
| `VITE_APP_ID` | Manus OAuth application identifier. |
| `OAUTH_SERVER_URL` | Manus OAuth backend base URL. |
| `VITE_OAUTH_PORTAL_URL` | Frontend Manus OAuth login portal URL. |
| `OWNER_OPEN_ID` | Manus owner identifier used by the scaffold's owner/admin logic. |
| `OWNER_NAME` | Display name for the project owner. |
| `BUILT_IN_FORGE_API_URL` | Server-side Manus Forge API endpoint used by storage helpers. |
| `BUILT_IN_FORGE_API_KEY` | Server-side Forge bearer token. Never expose it to client code. |
| `VITE_FRONTEND_FORGE_API_URL` | Frontend-safe Manus Forge API endpoint, when needed by the scaffold. |
| `VITE_FRONTEND_FORGE_API_KEY` | Frontend-safe Forge token supplied by Manus. |
| `VITE_APP_TITLE` | Optional browser/application title. |
| `VITE_APP_LOGO` | Optional application logo URL or path. |

In a Manus project, prefer the Management UI's Secrets panel or the platform's environment injection rather than committing a local environment file. `BUILT_IN_FORGE_API_KEY`, `JWT_SECRET`, and database credentials must remain server-side secrets.

## Database Setup and Migrations

The authoritative schema is `drizzle/schema.ts`. It contains the scaffold users table plus EmojiCrypt tables for encrypted-file metadata, activity history, and per-user statistics.

To generate migration SQL after a schema change:

```bash
pnpm drizzle-kit generate
```

Review the generated SQL before applying it. In the Manus WebDev environment, apply schema changes through the project database migration workflow and `webdev_execute_sql`, because the managed database is the source of truth. Do not run destructive SQL against production without a backup and explicit review.

For a standalone MySQL/TiDB deployment, configure `drizzle.config.ts` with the target database and apply the reviewed migration using the deployment platform's migration step. The initial user table and EmojiCrypt feature tables must exist before authenticated operations are used.

## Application Scripts

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Start the development server with Vite and Express. |
| `pnpm test` | Run all Vitest unit and integration tests. |
| `pnpm check` | Run TypeScript without emitting files. |
| `pnpm build` | Build the Vite client and bundle the server entry point. |
| `pnpm start` | Start the compiled production server from `dist`. |
| `pnpm format` | Format project files with Prettier. |
| `pnpm db:push` | Generate and apply schema migrations in compatible standalone environments; review SQL first. |

## Cryptographic Model

Passwords are used only to derive a 32-byte key via SHA-256; they are not stored. AES-256-GCM creates a fresh 12-byte random nonce for each operation and appends a 16-byte authentication tag to the encrypted bytes. Decryption rejects altered payloads or incorrect passwords.

`server/crypto.ts` retains the raw 256-entry Go alphabet and its later-index reverse-map semantics for legacy compatibility. The source alphabet contains repeated visible glyphs, which makes a plain one-glyph-per-byte representation ambiguous for some byte values. To keep web-generated text payloads reversible, `encryptText` uses a visible `🛡️` version prefix followed by a two-nibble emoji frame. `decryptText` accepts that framed format and also falls back to the raw Go-compatible decoder for legacy ciphertext.

File encryption uses the same AES-256-GCM byte format and sends encrypted bytes to the server-side storage helper. File bytes are not stored in database columns; the database stores metadata and the S3 storage key.

## Supported File Types

The file router accepts only these extension/MIME pairs:

```text
.txt   text/plain
.pdf   application/pdf
.docx  application/vnd.openxmlformats-officedocument.wordprocessingml.document
.png   image/png
.jpg   image/jpeg or image/jpg
.jpeg  image/jpeg or image/jpg
.zip   application/zip or application/x-zip-compressed
```

Other extensions and mismatched MIME types are rejected before storage.

## Tests and Verification

The repository currently passes the full test suite. Coverage includes the complete original emoji array, AES-256-GCM roundtrips, fresh nonce behavior, duplicate-symbol reverse-map behavior, strict file validation, protected text procedures, mocked S3-backed file encrypt/decrypt procedures, dashboard/history/profile procedures, and auth logout behavior.

Run the verification sequence from a fresh clone:

```bash
pnpm install
pnpm test
pnpm check
pnpm build
```

A successful production build creates `dist/`, which is generated output and is intentionally excluded from the GitHub source archive.

## Deployment

Inside Manus WebDev, import or open the project, confirm the required secrets and database are connected, create a checkpoint, and use the Management UI's **Publish** action. The current published domain is listed at the top of this README.

For an external Node deployment, provide the environment variables, run the reviewed database migrations, execute `pnpm build`, and start the compiled server with `pnpm start`. The application is designed to run as a single server process; do not add background workers or long-lived processes unless the hosting platform supports them.

### Deploying to Render

The repository includes a Render Blueprint in `render.yaml`. In Render, choose **New → Blueprint**, connect this repository, and apply the Blueprint. It creates a single Node web service and uses `/healthz` for health checks. Render provides the listening `PORT`; the service binds to it automatically.

Before deploying, prepare a reachable **MySQL-compatible database** and set the service's `DATABASE_URL`. Render's managed database offering is PostgreSQL, which this project cannot use because its schema and Drizzle adapter target MySQL. Keep the database and storage service persistent; the Render free web service may sleep when idle and is not suitable for production availability guarantees.

Set the Manus OAuth values (`VITE_APP_ID`, `VITE_OAUTH_PORTAL_URL`, `OAUTH_SERVER_URL`) and register the Render URL plus `/api/oauth/callback` as the OAuth callback with the provider. Set `BUILT_IN_FORGE_API_URL` and `BUILT_IN_FORGE_API_KEY` for encrypted-file storage. `JWT_SECRET` is generated by the Blueprint. If the interface's map feature is needed, set `VITE_FRONTEND_FORGE_API_URL` and `VITE_FRONTEND_FORGE_API_KEY`; the latter is shipped to the browser and must only be a key intended for public client-side use. Set `OWNER_OPEN_ID` if the Manus owner/admin role is needed. Do not put secrets in `render.yaml` or client-side variables.

Once `DATABASE_URL` is configured, apply the schema to that database from a trusted environment with the reviewed migration (`pnpm db:push`), then redeploy. The Blueprint does not run schema changes during deploy. The Render service can serve the app without a database, but sign-in-dependent features will not work until the database, Manus OAuth, and storage credentials are valid.

## GitHub Handoff

The accompanying source archive contains authored source code, configuration, tests, migrations, documentation, and the lockfile. It excludes `node_modules/`, `dist/`, local `.env` files, local dev logs, and the `.git/` directory so GitHub can reproduce dependencies from `pnpm-lock.yaml` rather than storing generated packages. Create your own local `.env` from the configuration table; do not add credentials to the archive.

After extracting the archive, initialize your repository and push it with:

```bash
git init
git add .
git commit -m "Initial EmojiCrypt Web source"
git branch -M main
git remote add origin https://github.com/<owner>/<repository>.git
git push -u origin main
```

Review `.gitignore` before committing and confirm that no OAuth secrets, database credentials, or Forge API keys are staged.

## License

MIT License. See `LICENSE` if you add one to your repository. EmojiCrypt Web was prepared by Manus AI.
