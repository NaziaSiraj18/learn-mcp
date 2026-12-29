# Bad vs good tool design (Step 02)

One tool, two designs. The bad version lives in `src/bad-tool.ts` and is
**never registered** in the deployed server; the good version is
`create_note` in `src/index.ts`.

| Aspect | Bad: `manage` | Good: `create_note` |
| --- | --- | --- |
| Name | `manage` — matches none of the user's words ("save", "note", "call") | `create_note` — the user's words are in the name, and names are search keys |
| Description | None — the model must guess when to call it | Starts "Saves a new account note…" with a worked example — descriptions are prompts |
| Input schema | Optional free strings `action`/`data`/`extra` — any guess passes, title/body/tags crammed into one string | Tight Zod schema: required `title`/`body` with length limits, `tags` array capped at 10 — invalid input is rejected before the tool runs |
| Output | Text paragraph only, different every time | `structuredContent` matching a declared `outputSchema` + a short text summary — client can validate and chain the returned id |
| Annotations | None — client cannot tell it writes data | `readOnlyHint: false`, `idempotentHint: false` — client knows it creates a new note each call |
| Errors | Nothing defined; failures look like success ("Done, I think") | Not-found returns a clear, recoverable error naming the fix (`list_notes`) |

**Why the good one gets called correctly more often:** clients like claude.ai
load tools on demand by searching the user's words in the tool name and the
start of its description, so `create_note` is found for "save a note about my
call" while `manage` is not. Once found, the tight schema tells the model
exactly which fields to fill (instead of inventing `action` values), the
annotations tell the client to treat it as a write, and the structured output
gives the model a real `id` to hand to `get_note` or `delete_note` next.
