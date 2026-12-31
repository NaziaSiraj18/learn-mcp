# Step 04: Authentication Notes

## Live MCP URL
https://learn-mcp-step-04.nazia-siraj.workers.dev/mcp

## Verification
- TypeScript typecheck: passed (`npm run typecheck`).
- Worker deployed successfully with Better Auth D1 and NOTES KV bindings.
- OAuth metadata handling was hardened for Claude CIMD and the Worker was redeployed.
- Connector evidence files are present: `claude-mcp-04.png` and `chatgpt-mcp-04.png`.
- Required chat evidence files are present: `claude.png` and `chatgpt.png`.

## Manual items still required
- Complete OAuth sign-in in Claude and ChatGPT and capture authenticated chat evidence showing a private note being created/listed/opened.
- Record the required project defence (up to five minutes) and add its link here.
- Update the hackathon submission form with the Step-04 URL.

## Reflection
- What I learned: Better Auth uses D1 for identity and OAuth metadata discovery is part of the MCP connector flow.
- What was hard and how I got past it: OAuth client metadata fetching failed during deployment; I added a safe Claude CIMD fallback and explicit JSON request headers, then redeployed and typechecked the Worker.
- What I will learn next on my own: I will practice the authenticated connector flow in both Claude and ChatGPT and verify tenant-scoped access before Step-05.
