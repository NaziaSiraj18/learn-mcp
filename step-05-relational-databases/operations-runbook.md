# Step 05 Operations Runbook

This runbook documents the safe setup and verification flow for the Step 05 relational-database Worker. It intentionally uses placeholders instead of real credentials.

## Configure local credentials

Store development-only values in the ignored `.dev.vars` file:

```text
DATABASE_URL=postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=verify-full
BETTER_AUTH_SECRET=replace-with-a-long-random-secret
BETTER_AUTH_URL=http://localhost:8787
```

For production, configure the values through Cloudflare Worker secrets. Never commit connection strings, passwords, or secret values.

## Install and validate

```powershell
Set-Location step-05-relational-databases
npm install
npm run typecheck
npm run build
npm test
```

## Apply database migrations

Run the repository migration helper after `DATABASE_URL` is available locally:

```powershell
npm run migrate
```

Confirm that the migration target is the intended Neon branch before applying changes.

## Deploy

```powershell
npm run deploy
```

## Verification checklist

- [ ] `npm run typecheck` passes.
- [ ] `npm run build` passes.
- [ ] `npm test` passes.
- [ ] The deployed Worker can reach the intended Neon branch.
- [ ] Authentication remains enabled for protected tools.
- [ ] No credential or connection string is committed.

## Troubleshooting

- If a secret already exists, update it through the supported Cloudflare secret command rather than committing a replacement.
- If the database connection fails, verify the Neon branch, hostname, credentials, and TLS mode in the local environment only.
- If migrations fail, stop and inspect the migration error before retrying against a remote database.
- If TypeScript modules are missing, run `npm install` and repeat the typecheck.
