import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import { z } from "zod";

function createServer() {
	const server = new McpServer({
		name: "Learn MCP Step 01",
		version: "1.0.0",
	});

	server.registerTool(
		"greet",
		{
			title: "Greet a person",
			description: "Returns a friendly greeting for the given name",
			inputSchema: z.object({
				name: z.string().min(1).describe("The name of the person to greet"),
			}),
			annotations: { readOnlyHint: true },
		},
		async ({ name }) => ({
			content: [{ type: "text", text: `Hello, ${name}! 👋` }],
			structuredContent: { greeting: `Hello, ${name}!` },
		}),
	);

	server.registerTool(
		"get_time",
		{
			title: "Get current time",
			description: "Returns the current time in the specified IANA timezone (defaults to UTC)",
			inputSchema: z.object({
				timezone: z.string().optional().describe("IANA timezone identifier (e.g., 'America/New_York', 'Asia/Kolkata', 'Europe/London')"),
			}),
			annotations: { readOnlyHint: true },
		},
		async ({ timezone }) => {
			const now = new Date();
			let timeString: string;
			let usedTimezone: string;

			if (timezone) {
				try {
					const formatter = new Intl.DateTimeFormat("en-US", {
						timeZone: timezone,
						hour: "numeric",
						minute: "2-digit",
						second: "2-digit",
						hour12: false,
						weekday: "short",
						year: "numeric",
						month: "short",
						day: "2-digit",
					});
					timeString = formatter.format(now);
					usedTimezone = timezone;
				} catch {
					return {
						content: [
							{
								type: "text",
								text: `Error: Invalid timezone "${timezone}". Please use a valid IANA timezone identifier (e.g., "America/New_York", "Asia/Kolkata", "Europe/London").`,
							},
						],
						isError: true,
					};
				}
			} else {
				timeString = now.toISOString().replace("T", " ").substring(0, 19) + " UTC";
				usedTimezone = "UTC";
			}

			return {
				content: [{ type: "text", text: `Current time in ${usedTimezone}: ${timeString}` }],
				structuredContent: { time: timeString, timezone: usedTimezone },
			};
		},
	);

	return server;
}

const handler = createMcpHandler(createServer);

export default {
	fetch(request: Request, env: Env, ctx: ExecutionContext) {
		return handler(request, env, ctx);
	},
} satisfies ExportedHandler<Env>;
