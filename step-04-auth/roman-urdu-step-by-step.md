# Roman Urdu Manual Checklist: Step 04 Auth

## Command Sequence (PowerShell/Terminal)

### 1. Install dependencies
```powershell
cd step-04-auth
npm install
```

### 2. Run typecheck (verifies all fixes)
```powershell
npm run typecheck
```
*Note: This uses `cf workers types` + `tsc`. If `cf` not found, run: `npx tsc --noEmit`*

### 3. Start local dev server
```powershell
npm run dev
```
*Server runs at `http://localhost:8787/mcp`*

### 4. Create Better Auth secret
```powershell
npx wrangler secret put BETTER_AUTH_SECRET
```
*Enter a random string when prompted. This is required for auth to work.*

### 5. Apply D1 migrations (create tables)
```powershell
npx cf d1 migrations apply auth-db --local
```

### 6. Deploy to Cloudflare
```powershell
npm run deploy
```

---

## Key Code Fixes Verified ✓

| Issue | Fix Applied |
|---|---|
| `ReferenceError: orgId is not defined` | `createServer(env, authContext?)` now destructures `const { orgId, userId } = authContext ?? {}` so tool callbacks use scoped variables |
| `ReferenceError: userId is not defined` | Same — `userId` is destructured from authContext in `createServer` |
| `getAuthContext()` returns null | Now extracts `userId`/`orgId`/`role` from `authInstance.getSession?.(request)` with fallback to session fields |
| `list_company_members` broken admin check | Changed from `authContext?.orgId !== "admin-company-id" && authContext?.userId !== "admin-user-id"` to `authContext?.role !== "admin"` |
| `ZodLazy is not a constructor` | `vite.config.ts` has `resolve.alias: { 'zod/v4': 'zod' }` |
| `cf` command not found | Use `npx wrangler` or `./node_modules/.bin/wrangler` |

---

## Manual Browser/Terminal Tasks Checklist

- [ ] Run `npm install` in step-04-auth folder
- [ ] Run `npm run typecheck` — should pass (no TS errors about orgId/userId)
- [ ] Run `npx wrangler secret put BETTER_AUTH_SECRET` — create the secret
- [ ] Run `npx cf d1 migrations apply auth-db --local` — apply migrations
- [ ] Run `npm run dev` — start local server
- [ ] Test MCP endpoints in Claude:
  - `list_notes` — should work with org/user scoping
  - `get_note` — should retrieve notes by id
  - `create_note` — should save notes with org/user scoping
  - `delete_note` — should delete notes
  - `list_company_members` — returns error if not admin, lists members if admin
  - `note://{id}` resource — should fetch note by id
- [ ] Deploy with `npm run deploy`
- [ ] Verify deployed server works in Claude.ai

---

## Code Quality Checks

- [ ] All tool callbacks reference `orgId` and `userId` from destructured `authContext` parameter (not bare identifiers)
- [ ] `list_company_members` checks `authContext?.role !== "admin"` for admin verification
- [ ] KV keys use `org:${orgId}:user:${userId}:note:` prefix pattern for tenant isolation
- [ ] `vite.config.ts` has `resolve.alias: { 'zod/v4': 'zod' }` for Zod bundle collision
- [ ] `wrangler.jsonc` has D1 `auth-db` and KV `NOTES` namespace configured

---

## If Errors Persist

| Error | Fix |
|---|---|
| `ReferenceError: orgId is not defined` | Ensure tool callback uses `orgId` from `createServer(env, authContext?)` scope, not bare variable |
| `ReferenceError: userId is not defined` | Same — must be destructured from authContext |
| `getAuthContext returns null` | Check request has `authorization` header with valid Better Auth session token |
| `list_company_members` always fails admin check | Verify token has `role: "admin"` field from Better Auth session |
| TypeScript errors about missing modules | Run `npm install`; types come from Cloudflare `cf workers types` |
