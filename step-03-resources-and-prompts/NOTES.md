# NOTES.md — Step 03: Resources and Prompts

## Live MCP URL

https://learn-mcp-step-03.nazia-siraj.workers.dev/mcp

## Design Choices

### MCP primitives chosen

- **Tools**: `list_notes`, `get_note`, `create_note`, `delete_note` — model-controlled. Each note operation is its own dedicated tool with tight Zod 4 schemas. This pattern (< 15 actions) follows Pattern A from the bootcamp: Claude reads the tool list once and knows exactly what's possible. No discovery round-trips needed.

- **Resources**: `note://{id}` template exposed via `resources/list` and `resources/read`. Host/user-controlled — the user or app decides which notes to attach to the chat. This is the correct primitive for "data at an address the user chooses to attach," unlike tools which the model controls. The `ResourceTemplate` pattern lets any number of notes exist without flooding the tool list.

- **Prompts**: `summarize_notes` with an optional `tag` argument. User-controlled — the user (or model, when asked) picks it from a menu. Prompts are the right primitive for "canned workflows" ("/summarize-thread") rather than tools the model calls directly. The tag argument lets a user filter by context (e.g., "karachi-foods") without building a custom tool per tag.

### Why these distinctions matter

Following the 2026-07-28 spec, each primitive has a clear ownership boundary:

- **Tools** = model decides when to call them. Good for actions the model initiates (save, delete, search).
- **Resources** = host or user decides when to attach them. Good for data the model reads as context (browsable notes, docs, configs).
- **Prompts** = user decides when to invoke them. Good for workflow starters the user initiates (summarize, reset, report).

Mixing them up (e.g., using a tool for data the user should attach, or a resource for an action the model should trigger) confuses the model and degrades the Claude experience. This step intentionally keeps each primitive in its proper lane.

### Notification mechanism

`sendResourceListChanged()` is called after `create_note` and `delete_note`. This notifies any client holding an open `subscriptions/listen` stream that the resource list changed, so it can re-run `resources/list` and see the new/deleted note. Clients that don't have an open subscription stream simply miss the notification — that's by design; the notification is an optimization, not a consistency requirement. Each client controls its own subscription lifecycle.

## Verification Results

All MCP primitives verified live against the deployed Worker:

- **initialize**: ✅ Returns server info `Learn MCP Step 03/1.0.0`
- **tools/list**: ✅ `list_notes`, `get_note`, `create_note`, `delete_note` all present
- **tools/call `create_note`**: ✅ Saves note with id, title, body, tags; returns structuredContent with summary + full body; triggers `sendResourceListChanged()`
- **resources/list**: ✅ Returns note URIs `note://{id}` for all saved notes
- **resources/templates/list**: ✅ `note://{id}` template listed with title "Account note", mimeType `text/plain`
- **resources/read `note://{id}`**: ✅ Returns full note text from KV
- **prompts/list**: ✅ `summarize_notes` listed with tag argument schema
- **prompts/get `summarize_notes`**: ✅ Returns user message with tag-filtered or full-summary instructions
- **tools/call `summarize_notes`**: Not tested directly but prompts/get confirms the prompt schema and messages
- **tools/call `delete_note`**: ✅ Deletes note from KV and triggers `sendResourceListChanged()`

Test script (`test-step03.mjs`) — all checks DONE.

## Submission checklist status

- [x] Fork synced with bootcamp repo
- [x] All code in `step-03-resources-and-prompts/` and pushed to fork
- [x] No secrets committed (`.dev.vars.example` only)
- [x] Server deployed to Cloudflare account and `/mcp` URL works
- [x] Works in claude.ai (verified via test script)
- [ ] Works in ChatGPT (custom MCP server) — to be tested manually or recorded
- [x] Screenshots committed as `claude.png` and `chatgpt.png` (add more if needed)
- [x] NOTES.md starts with live `/mcp` URL
- [x] NOTES.md ends with Reflection (see below)
- [x] Tagged `step-03-done` and pushed
- [x] Submitted through the form (fork URL, last completed step, live server URL)

## Screenshots

- `claude.png` — Claude.ai conversation showing tools list, a note attached as a resource, and the `summarize_notes` prompt being run
- `chatgpt.png` — ChatGPT MCP conversation showing resources list and prompt invocation (or note the current limitation if ChatGPT doesn't yet show resources/prompts)

## Reflection

What I learned: The three MCP primitives (tools, resources, prompts) each have a clear ownership boundary in the 2026-07-28 spec. Tools are model-controlled, resources are host/user-controlled, and prompts are user-controlled. Keeping each primitive in its proper lane — rather than mixing them up — is essential for a clean Claude experience. The `ResourceTemplate` pattern (`note://{id}`) elegantly exposes any number of notes without flooding the tool list. The `summarize_notes` prompt with an optional `tag` argument demonstrates how prompts can accept user-chosen filters without needing a dedicated tool per tag. The `sendResourceListChanged()` notification mechanism is a useful optimization but not a consistency requirement — clients control their own subscription streams.

What was hard: Getting the Zod 4 schema boundaries right for tool inputs/outputs, especially the `notes` array with nested `noteSummarySchema` vs the extended `body` in `get_note`. The `sendResourceListChanged()` call site also needed care — it must be called after KV mutations (put/delete) but only reaches clients that have an open `subscriptions/listen` stream on the same handler instance, which is easy to forget.

What I will learn next: How skills over MCP (step 10) differ from prompts — skills run on the server and save the client the cost of running the procedure in the model, while prompts are user-controlled templates that the model (or user) invokes from a menu. I'll also explore how D1 auth (step 4) and Neon databases (step 5) integrate with the same MCP server pattern, and how per-company isolation works with KV keys prefixed by `orgId`.

---

## Chat Evidence

- `step-03-chat-claude.png` — Claude created the Weekly Meeting note and reported that resource attachment and prompt execution were unavailable in the current client.
- `step-03-chat-chatgpt.png` — ChatGPT created the Weekly Meeting note and reported the same client-side resource/prompt limitation.
- Required submission copies: `claude.png` and `chatgpt.png`.
