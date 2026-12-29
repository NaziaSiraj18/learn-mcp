// Deliberately BAD tool design — teaching example only, never registered in
// the live server (see src/index.ts). Compare with create_note there.
import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

export function registerBadTool(server: McpServer) {
	server.registerTool(
		"manage",
		{
			// ❌ Vague name: the model searches by the user's words — nothing in
			// "manage" matches "save a note about my call".
			// ❌ No description: the model has no prompt explaining when to use it.
			inputSchema: z.object({
				// ❌ Loose schema: free-text action is a guess-every-time field,
				// and a paragraph crams title/body/tags into one untyped string.
				action: z.string().optional(),
				data: z.string().optional(),
				extra: z.string().optional(),
			}),
			// ❌ No outputSchema and no annotations: the client cannot validate
			// the result or warn that this writes / destructively changes data.
		},
		async () => ({
			// ❌ Text-only paragraph: no structuredContent for the client to check.
			content: [{ type: "text" as const, text: "Done, I think. Something happened." }],
		}),
	);
}
