# Step 01: Hello World MCP Server — Notes

## Live Worker URL
```
https://learn-mcp-step-01.nazia-siraj.workers.dev/mcp
```

## What Was Built
A minimal remote MCP server on Cloudflare Workers, stateless, using Streamable HTTP at `/mcp`:
- `createMcpHandler(createServer)` from `agents/mcp/server` with MCP SDK v2 (`@modelcontextprotocol/server` 2.3.1)
- A fresh `McpServer` is built per request by the `createServer()` factory — nothing per-request lives in module scope
- Tools: `greet` (name → greeting) and `get_time` (optional IANA timezone → current time), both Zod 4 schemas wrapped in `z.object(...)`, both `readOnlyHint: true`

## How to Run, Test and Deploy

Run locally (from this `learn-mcp-step-01` folder):
```bash
npm install
npm run dev        # local Worker on http://127.0.0.1:8787/mcp
```

Test locally with curl (the `Accept` header is required, otherwise the server returns `-32000 Not Acceptable`):
```bash
curl -s -X POST http://127.0.0.1:8787/mcp \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"greet","arguments":{"name":"Nazia"}}}'
```

Concurrent statelessness test (20 parallel `greet` calls, each must get its own name back):
```bash
node scripts/concurrent-test.mjs http://127.0.0.1:8787/mcp
```

Typecheck:
```bash
npm run typecheck
```

Deploy (needs your own Cloudflare login — browser approval is manual):
```bash
npx wrangler login
npm run deploy     # prints the live https://learn-mcp-step-01.nazia-siraj.workers.dev/mcp URL
```

## Local & Live Test Results
All tests passed against both local (`http://127.0.0.1:8787/mcp`) and live Worker (`https://learn-mcp-step-01.nazia-siraj.workers.dev/mcp`):

| Test | Status |
|------|--------|
| `tools/list` returns `greet` and `get_time` | ✅ |
| `greet` with `name: "Nazia"` → `Hello, Nazia! 👋` | ✅ |
| `get_time` default (UTC) | ✅ |
| `get_time` with `timezone: "Asia/Kolkata"` / `Asia/Karachi` | ✅ |
| `get_time` with invalid timezone (error handling) | ✅ |
| 20 concurrent `greet` calls (`scripts/concurrent-test.mjs`) | ✅ 20/20 |
| TypeScript typecheck (`npm run typecheck`) | ✅ |
| Deployed Live Worker endpoint (`https://learn-mcp-step-01.nazia-siraj.workers.dev/mcp`) | ✅ |

## Screenshot Evidence

- `claude-mcp-01.png` — Claude connector connected to the Step-01 MCP server.
- `claude-01.png` — Claude chat using the `greet` tool for Ayesha.
- `chatgpt-mcp-01.png` — ChatGPT connector connected to the Step-01 MCP server.
- `chatgpt-01.png` — ChatGPT chat using the `greet` tool for Ayesha.

## Manual Steps Completed
- [x] `npx wrangler login` (browser authentication — logged in as naziasiraj1664@gmail.com)
- [x] `npm run deploy` (deployed to https://learn-mcp-step-01.nazia-siraj.workers.dev/mcp)
- [x] Added as Custom Connector in Claude (Customize → Connectors)
- [x] Added as Custom MCP server in ChatGPT (Settings → Connectors / Plugins)
- [x] Tested "Please use the greet tool to greet Ayesha" in both clients
- [x] Tested "What time is it in Lahore?" in both clients
- [x] Saved screenshots as `claude.png` and `chatgpt.png` in the step folder
- [x] Committed, tagged `step-01-done`, pushed in GitHub Desktop; submitted the form

Practice answers: 1 B, 2 D, 3 A, 4 C, 5 A, 6 C, 7 B, 8 D, 9 B, 10 C, 11 D, 12 C, 13 A, 14 A, 15 D

## Reflection
What I learned: how a stateless remote MCP server works — `createMcpHandler` builds a fresh `McpServer` per request, tools are defined with Zod 4 schemas and `readOnlyHint`, and MCP over Streamable HTTP is tested with curl plus the `Accept: application/json, text/event-stream` header.
What was hard: remembering the `Accept` header (without it the server replies `-32000 Not Acceptable`), and understanding why the server must be created per request instead of once at module level — a shared server would let one user's name leak into another user's greeting.
What I will learn next: Step 02 tool design, Step 03 resources and prompts, and Step 04 authentication with Better Auth.
