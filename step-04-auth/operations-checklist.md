# Step 04 Operations Checklist

Use this checklist to reproduce and verify the Better Auth and D1 implementation described in the Step 04 README.

## 1. Prepare the project

- [ ] Work inside `step-04-auth/`.
- [ ] Install dependencies:

```powershell
npm install
```

- [ ] Keep `.dev.vars` local and ensure it is ignored by Git.
- [ ] Never paste passwords, API keys, database URLs, or token values into committed files.

## 2. Configure Cloudflare resources

- [ ] Bind the Step 04 D1 database in `cloudflare.config.ts` as `DB`.
- [ ] Bind the Step 04 KV namespace as `NOTES`.
- [ ] Apply D1 migrations locally first, then to the intended remote database:

```powershell
cf d1 migrations apply <database-name> --local
cf d1 migrations apply <database-name>
```

- [ ] Configure `BETTER_AUTH_SECRET` as a Cloudflare Worker secret. Do not commit its value.

## 3. Verify the authentication implementation

- [ ] `mcp()` is configured as the Better Auth OAuth server.
- [ ] `cimd()` has a metadata fetcher and the MCP metadata profile.
- [ ] `jwt()` is enabled for token verification.
- [ ] `organization()` is enabled for company membership and roles.
- [ ] `/login` and `/consent` render successfully.
- [ ] `/mcp` rejects unauthenticated requests with `401` and `WWW-Authenticate`.
- [ ] Note keys use `org:<orgId>:user:<userId>:note:<noteId>`.
- [ ] `list_company_members` denies non-admin users with `403`.

## 4. Run local checks

```powershell
npm run typecheck
```

For the deployed Worker, run:

```powershell
npm run verify:deployment
```

The verification command checks both protected-resource metadata locations, authorization-server discovery, and the unauthenticated MCP challenge.

## 5. Deploy

```powershell
npm run deploy
```

Confirm that the live URL is:

```text
https://learn-mcp-step-04.nazia-siraj.workers.dev/mcp
```

## 6. Verify clients

- [ ] Add the exact `/mcp` URL to Claude.
- [ ] Complete sign-in and authorization.
- [ ] Add the exact `/mcp` URL to ChatGPT.
- [ ] Complete sign-in and authorization.
- [ ] Create, list, and retrieve a private note in each client.
- [ ] Confirm that the note is visible only to the authenticated organization/user.

## 7. Capture required screenshots

The README requires two final screenshots:

- `claude.png`: authenticated Claude chat showing sign-in/authorization completed, `create_note`, `list_notes`, and `get_note` results.
- `chatgpt.png`: authenticated ChatGPT chat showing the same workflow.

Optional backups:

- `step-04-chat-claude.png`
- `step-04-chat-chatgpt.png`
- `claude-mcp-04.png`
- `chatgpt-mcp-04.png`

Crop email addresses, passwords, tokens, and other private information before committing screenshots.

## 8. Complete submission records

- [ ] Start `NOTES.md` with the live `/mcp` URL.
- [ ] End `NOTES.md` with the three-line reflection required by the README.
- [ ] Add the project-defence video link to `NOTES.md`.
- [ ] Tag the verified commit as `step-04-done` and push it to the fork.
- [ ] Update the hackathon submission form with the fork URL and live server URL.
