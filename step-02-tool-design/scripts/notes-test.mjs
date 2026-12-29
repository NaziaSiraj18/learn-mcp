// Live/local CRUD check for the Step-02 notes tools.
// Usage: node scripts/notes-test.mjs [baseUrl]   (default: deployed step-02 URL)
const BASE = process.argv[2] ?? "https://learn-mcp-step-02.nazia-siraj.workers.dev/mcp";
const headers = {
	"Content-Type": "application/json",
	Accept: "application/json, text/event-stream",
};

async function call(id, method, params) {
	const res = await fetch(BASE, {
		method: "POST",
		headers,
		body: JSON.stringify({ jsonrpc: "2.0", id, method, params }),
	});
	const text = await res.text();
	const line = text.split("\n").find((l) => l.startsWith("data: ")) ?? text;
	return JSON.parse(line.replace(/^data: /, ""));
}

function check(name, ok, detail = "") {
	console.log(`${ok ? "✅" : "❌"} ${name}${detail ? ` — ${detail}` : ""}`);
	if (!ok) process.exitCode = 1;
}

const list = await call(1, "tools/list", {});
const tools = list.result.tools;
check("tools/list returns 4 notes tools", tools.length === 4, tools.map((t) => t.name).join(", "));
const del = tools.find((t) => t.name === "delete_note");
check("delete_note destructiveHint=true", del?.annotations?.destructiveHint === true);
const ro = tools.find((t) => t.name === "get_note");
check("get_note readOnlyHint=true", ro?.annotations?.readOnlyHint === true);
check("outputSchema advertised", tools.every((t) => t.outputSchema), tools.map((t) => `${t.name}:${t.outputSchema?.properties ? Object.keys(t.outputSchema.properties).join("/") : "none"}`).join(" | "));

const created = await call(2, "tools/call", {
	name: "create_note",
	arguments: { title: "Call with Ali — Karachi Foods", body: "Ali wants a price list on Friday. Follow up after lunch.", tags: ["karachi-foods", "price-list"] },
});
const noteId = created.result.structuredContent?.note?.id;
check("create_note returns id + structured", !!noteId, noteId ?? JSON.stringify(created.result));

const listed = await call(3, "tools/call", { name: "list_notes", arguments: {} });
check("list_notes shows the note", listed.result.structuredContent?.notes?.some((n) => n.id === noteId) === true, `count=${listed.result.structuredContent?.count}`);

const got = await call(4, "tools/call", { name: "get_note", arguments: { id: noteId } });
check("get_note returns full body", got.result.structuredContent?.note?.body?.includes("price list on Friday") === true);

const missing = await call(5, "tools/call", { name: "get_note", arguments: { id: "no-such-id" } });
check("get_note missing id → clear recoverable error", missing.result.isError === true && missing.result.content[0].text.includes("list_notes"), missing.result.content?.[0]?.text?.slice(0, 90));

const badInput = await call(6, "tools/call", { name: "create_note", arguments: { title: "", body: "x" } });
check("create_note empty title rejected", !!badInput.error || badInput.result?.isError === true, JSON.stringify(badInput.error ?? badInput.result?.content?.[0]?.text ?? "").slice(0, 120));

const deleted = await call(7, "tools/call", { name: "delete_note", arguments: { id: noteId } });
check("delete_note deletes", deleted.result.structuredContent?.deleted === true, deleted.result.structuredContent?.title ?? "");

const gone = await call(8, "tools/call", { name: "get_note", arguments: { id: noteId } });
check("deleted note is gone", gone.result.isError === true);

console.log(process.exitCode ? "❌ SOME CHECKS FAILED" : "✅ ALL LIVE CHECKS PASSED");
