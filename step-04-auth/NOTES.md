# Step 04: Authentication Notes

## Live MCP URL
https://learn-mcp-step-04.nazia-siraj.workers.dev/mcp

## Supporting documentation

- [Implementation summary](implementation-summary.md)
- [Operations checklist](operations-checklist.md)
- [Verification runbook](verification-runbook.md)

## Automated verification

- `npm run typecheck`: passed.
- `npm run verify:deployment`: passed against the live Worker.
- Protected-resource metadata works at both the root and path-specific URLs.
- Authorization-server discovery returns the Better Auth OAuth endpoints.
- An unauthenticated `POST /mcp` correctly returns `401` with an RFC 9728 `resource_metadata` challenge.
- No credentials are committed; `.dev.vars` is ignored by the repository.

## Screenshot evidence

Existing files `claude-mcp-04.png` and `chatgpt-mcp-04.png` show connector setup/connection. The required `claude.png` and `chatgpt.png` files must show the authenticated chat workflow, not only the connector settings page. Replace or overwrite them after capturing both clients doing all of the following:

1. Sign in/authorize the Step 04 connector.
2. Create a private note with `create_note`.
3. Call `list_notes` and show the created note.
4. Call `get_note` and show the full note.

Keep step-specific backup copies named `step-04-chat-claude.png` and `step-04-chatgpt.png`. Crop out email addresses, tokens, and other private information.

## Manual submission items

- Record the required project defence (up to five minutes) and add its link here.
- Update the hackathon submission form with the Step-04 URL.

## Reflection

- What I learned: Better Auth uses D1 for identity, and MCP clients discover OAuth through protected-resource and authorization-server metadata.
- What was hard and how I got past it: OAuth metadata fetches were failing during connector setup; I added strict HTTPS/host validation, JSON request headers, a stable Claude CIMD response, and a deployment verification script.
- What I will learn next on my own: I will capture the authenticated note workflow in both clients and verify tenant-scoped access before Step 05.
