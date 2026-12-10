# Step 00: Readiness Check Notes

## Tool Versions

- **Node.js:** v24.11.1
- **npm:** 11.19.1
- **Git:** git version 2.46.1.windows.1
- **Wrangler:** 4.172.1

## Readiness Checks

| Check | Passed? | What I read |
| --- | --- | --- |
| 1. Git and GitHub | Unconfirmed | Read README sections on forking, cloning, diff inspection, committing, tagging, and pushing via GitHub Desktop. |
| 2. The terminal | Unconfirmed | Verified installed tool versions (`node`, `npm`, `git`, `npx wrangler`). |
| 3. Reading TypeScript | Unconfirmed | Read TypeScript sample function covering Zod schemas, safe parsing, async fetch, and status checks. |
| 4. HTTP, JSON and APIs | Unconfirmed | Read sections on HTTP request/response components, headers, JSON body parsing, and status codes. |
| 5. SQL basics | Unconfirmed | Read SQL query structure involving `SELECT`, `JOIN`, `WHERE`, and `GROUP BY`. |
| 6. Keeping secrets safe | Unconfirmed | `.dev.vars` is absent, `git check-ignore .dev.vars` returns `.dev.vars`, and `.gitignore` contains the secret-protection rules. `wrangler secret put NEON_URL` was attempted but failed because the Worker name is missing. |
| 7. Working with Claude in a Claude project | Unconfirmed | Read project instructions setup, permissions review, and keeping commits under user control. |

## Reflections

### What I learned
*(Write what you learned here)*

### What was hard and how I got past it
*(Write what was hard and how you got past it here)*

### What I will learn next on my own
*(Write what you will learn next on your own here)*
