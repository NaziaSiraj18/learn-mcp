# Step 01: Hello World MCP Server — Notes

## Live Worker URL
```
https://learn-mcp-step-01.<your-subdomain>.workers.dev/mcp
```
*(Replace `<your-subdomain>` after running `npm run deploy`)*

## Local Test Results
All tests passed against `http://127.0.0.1:8788/mcp`:

| Test | Status |
|------|--------|
| Protocol initialize handshake | ✅ |
| `tools/list` returns `greet` and `get_time` | ✅ |
| `greet` with `name: "Nazia"` | ✅ |
| `get_time` default (UTC) | ✅ |
| `get_time` with `timezone: "Asia/Kolkata"` | ✅ |
| `get_time` with invalid timezone (error handling) | ✅ |
| TypeScript typecheck (`npm run typecheck`) | ✅ |

## Reflection

**What I learned:**
- How to scaffold a Cloudflare Worker with `wrangler`
- Using `createMcpHandler` from `agents/mcp/server` with MCP SDK v2
- Defining tools with Zod 4 schemas and `readOnlyHint` annotations
- Testing MCP over Streamable HTTP with `curl` and the `Accept` header

**What was hard:**
- Remembering the `Accept: application/json, text/event-stream` header for curl
- Understanding the stateless `createMcpHandler` factory pattern (fresh `McpServer` per request)

**What I'll learn next:**
- Step 02: Tool design best practices
- Adding resources and prompts (Step 03)
- Authentication with Better Auth (Step 04)

## Manual Steps Completed
- [ ] `npx wrangler login` (browser authentication)
- [ ] `npm run deploy` (deployment)
- [ ] Added as Custom Connector in Claude Desktop
- [ ] Added as Custom MCP server in ChatGPT
- [ ] Tested "Greet me by name" in both clients
- [ ] Tested "What time is it in Lahore?" in both clients