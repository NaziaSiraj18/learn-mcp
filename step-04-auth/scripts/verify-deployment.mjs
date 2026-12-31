const base = (process.env.STEP04_URL || "https://learn-mcp-step-04.nazia-siraj.workers.dev").replace(/\/$/, "");

async function request(path, init) {
  const response = await fetch(`${base}${path}`, init);
  const text = await response.text();
  return { response, text };
}

const checks = [];
for (const path of [
  "/.well-known/oauth-protected-resource",
  "/.well-known/oauth-protected-resource/mcp",
  "/.well-known/oauth-authorization-server",
]) {
  const { response, text } = await request(path, {
    headers: { Accept: "application/json" },
  });
  if (!response.ok) throw new Error(`${path}: expected 2xx, got ${response.status}: ${text}`);
  JSON.parse(text);
  checks.push(`${path}: ${response.status}`);
}

const { response, text } = await request("/mcp", {
  method: "POST",
  headers: {
    Accept: "application/json, text/event-stream",
    "Content-Type": "application/json",
  },
  body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
});
if (response.status !== 401) {
  throw new Error(`/mcp: expected unauthenticated 401, got ${response.status}: ${text}`);
}
const challenge = response.headers.get("www-authenticate") || "";
if (!challenge.includes("resource_metadata=") || !challenge.includes("/.well-known/oauth-protected-resource/mcp")) {
  throw new Error(`/mcp: missing RFC 9728 resource metadata challenge: ${challenge}`);
}
checks.push(`/mcp unauthenticated challenge: ${response.status}`);

console.log(checks.map((check) => `PASS ${check}`).join("\n"));
