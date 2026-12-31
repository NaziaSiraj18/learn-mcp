# Step 04 Verification Runbook

## Prerequisites

- Node.js and npm are installed.
- Cloudflare CLI authentication is available.
- The Step 04 D1 and KV resources are configured in `cloudflare.config.ts`.
- Local secrets are stored in `.dev.vars`; no secret values are committed.

## Reproduce the deployment

```powershell
Set-Location step-04-auth
npm install
npm run typecheck
npm run deploy
npm run verify:deployment
```

Expected verification output includes:

```text
PASS /.well-known/oauth-protected-resource: 200
PASS /.well-known/oauth-protected-resource/mcp: 200
PASS /.well-known/oauth-authorization-server: 200
PASS /mcp unauthenticated challenge: 401
```

## Client verification workflow

1. Add `https://learn-mcp-step-04.nazia-siraj.workers.dev/mcp` as a custom MCP connector.
2. Complete the Better Auth sign-in and consent flow.
3. Ask the client to create a note:

```text
Create a private note using the MCP server.
Title: Step 04 verification
Body: Authenticated note created for the Learn MCP Step 04 check.
Tags: ["step-04", "auth"]
```

4. Ask the client to run `list_notes` and show the newly created note.
5. Ask the client to run `get_note` for that note and show its full contents.
6. Confirm that the response is scoped to the signed-in organization and user.
7. Capture the final chat/tool-result screen.

## Required evidence filenames

- Claude: `claude.png`
- ChatGPT: `chatgpt.png`

Recommended backups:

- `step-04-chat-claude.png`
- `step-04-chat-chatgpt.png`

Connector settings screenshots such as `claude-mcp-04.png` and `chatgpt-mcp-04.png` are supplementary evidence only.

## Troubleshooting

### The client cannot discover authorization metadata

- Confirm the connector URL ends in `/mcp`.
- Run `npm run verify:deployment`.
- Check that both protected-resource metadata paths return `200`.
- Remove and re-add a stale connector after a deployment.

### The MCP request returns `401`

A `401` without a bearer token is expected. The response must include a `WWW-Authenticate` header pointing to the path-specific protected-resource metadata URL. Complete sign-in and consent in the client, then retry.

### The user receives an organization error

The signed-in user must have an organization membership in D1. Sign in through `/login`, create or select the personal organization, and retry the connector flow.

### Sensitive values appear in a screenshot or log

Remove the file or redact the content before committing. Rotate any credential that was exposed; never store it in Git or in a screenshot.
