// Concurrent statelessness test: 20 parallel greet calls, each must get its own name back.
// Usage: node scripts/concurrent-test.mjs [baseUrl]  (baseUrl default http://127.0.0.1:8787/mcp)
const url = process.argv[2] ?? "http://127.0.0.1:8787/mcp";

async function greet(name, id) {
	const res = await fetch(url, {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			Accept: "application/json, text/event-stream",
		},
		body: JSON.stringify({
			jsonrpc: "2.0",
			id,
			method: "tools/call",
			params: { name: "greet", arguments: { name } },
		}),
	});
	const text = await res.text();
	// Streamable HTTP replies as SSE: find the data: line
	const dataLine = text.split("\n").find((l) => l.startsWith("data:"));
	const json = JSON.parse(dataLine ? dataLine.slice(5).trim() : text);
	return json?.result?.content?.[0]?.text ?? "";
}

const names = Array.from({ length: 20 }, (_, i) => `User${i + 1}`);
const results = await Promise.all(names.map((n, i) => greet(n, i + 1)));

let failed = 0;
results.forEach((text, i) => {
	const ok = text.includes(names[i]);
	if (!ok) failed++;
	console.log(`${ok ? "PASS" : "FAIL"} greet(${names[i]}) -> ${text}`);
});
console.log(`\n${20 - failed}/20 passed`);
process.exit(failed ? 1 : 0);
