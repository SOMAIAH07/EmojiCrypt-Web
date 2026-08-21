# Project TODO

- [x] Initialize WebDev project scaffold
- [x] Define database schema for users, encrypted items, files, activity history, and stats in `drizzle/schema.ts`
- [x] Implement server-side AES-256-GCM encryption with exact Go CLI 256-emoji alphabet in `server/crypto.ts`
- [x] Add query helpers in `server/db.ts` for stats, history, and user data
- [x] Implement tRPC procedures in `server/routers.ts` for encrypt, decrypt, file encrypt/decrypt, history, dashboard stats, and profile
- [x] Configure Tailwind CSS cyberpunk theme and global styles in `client/src/index.css`
- [x] Build responsive cyberpunk navigation with exact links: Encrypt, Decrypt, Dashboard, Profile (auth-aware)
- [x] Build LandingPage, EncryptPage, DecryptPage, DashboardPage, and ProfilePage with Framer Motion animations
- [x] Implement S3 file storage integration for TXT, PDF, DOCX, PNG, JPG, and ZIP files
- [x] Write Vitest unit and integration tests (`server/encryption.test.ts`, `server/app.test.ts`)
- [x] Run type check (`pnpm check`) and build verification (`pnpm build`)
- [x] Create checkpoint and deliver website
- [x] Add dedicated `server/encryption.test.ts` coverage for exact mapping, AES-256-GCM, and server contract
- [x] Add `server/app.test.ts` integration coverage for encryption, file, dashboard, history, and profile procedures
- [x] Re-run the full test suite after integration coverage is added

- [x] Assert the full original Go CLI emoji array exactly, without appended variation selectors or hidden mutations
- [x] Preserve exact legacy mapping semantics while documenting and testing duplicate-symbol behavior
- [x] Extend `server/app.test.ts` with file encrypt/decrypt integration coverage and storage mocks

- [x] Add explicit duplicate-symbol tests for Go reverse-map overwrite semantics and web-frame disambiguation

- [x] Deliver saved website checkpoint `manus-webdev://7aa8a264` and confirm the active preview URL

- [x] Write comprehensive repository README.md for GitHub push
- [ ] Bundle clean source archive excluding node_modules and dist
- [ ] Deliver archive and README to user

- [ ] Add environment variable and Manus OAuth configuration guidance to README.md
- [ ] Add database migration and schema setup instructions to README.md
- [ ] Add archive contents, fresh-clone verification, and deployed domain/checkpoint handoff details to README.md

