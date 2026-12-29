// Step 03 live verification: tools (Kept), resources/list + read, prompts/list + get
const MCP_URL = "https://learn-mcp-step-03.nazia-siraj.workers.dev/mcp";
let id = 1;

async function call(method, params = {}, sessionId = null) {
  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json, text/event-stream",
  };
  if (sessionId) headers["Mcp-Session-Id"] = sessionId;

  const res = await fetch(MCP_URL, {
    method: "POST",
    headers,
    body: JSON.stringify({ jsonrpc: "2.0", id: id++, method, params }),
  });

  const sid = res.headers.get("mcp-session-id") || sessionId;
  const text = await res.text();
  const lines = text.split("\n").filter((l) => l.startsWith("data:"));
  let parsed = null;
  for (const line of lines.reverse()) {
    try { parsed = JSON.parse(line.slice(5).trim()); break; } catch {}
  }
  if (!parsed) {
    throw new Error(method + " non-JSON response http=" + res.status + " body=" + text.slice(0, 400));
  }
  if (parsed.error) throw new Error(method + " error: " + JSON.stringify(parsed.error));
  return { result: parsed.result, sessionId: sid };
}

async function notify(method, params = {}, sessionId) {
  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json, text/event-stream",
  };
  if (sessionId) headers["Mcp-Session-Id"] = sessionId;
  await fetch(MCP_URL, {
    method: "POST",
    headers,
    body: JSON.stringify({ jsonrpc: "2.0", method, params }),
  });
}

async function main() {
  // Initialize (stateless: session may be null, that's fine)
  const init = await call("initialize", {
    protocolVersion: "2025-06-18",
    capabilities: {},
    clientInfo: { name: "step03-test", version: "1.0.0" },
  });
  console.log("initialize OK:", JSON.stringify(init.result?.serverInfo ?? {}));
  const sid = init.sessionId;
  await notify("notifications/initialized", {}, sid);

  // 1. tools/list still there from step 02
  const tools = await call("tools/list", {}, sid);
  console.log("tools:", (tools.result?.tools ?? []).map((t) => t.name).join(", "));

  // 2. prompts/list
  const prompts = await call("prompts/list", {}, sid);
  console.log("prompts:", JSON.stringify(prompts.result?.prompts ?? [], null, 1).slice(0, 800));

  // 3. create a note via tool, capture id
  const created = await call("tools/call", {
    name: "create_note",
    arguments: { title: "Step 03 live test note about Karachi Foods price list", body: "Karachi Foods wants a price list on Friday for the meeting.", tags: ["test03"] },
  }, sid);
  console.log("create_note:", JSON.stringify(created.result).slice(0, 400));
  const sc = created.result?.structuredContent ?? {};
  const noteId = sc.id ?? sc.noteId ?? null;

  const list = await call("resources/list", {}, sid);
  console.log("resources/list:", JSON.stringify(list.result?.resources ?? [], null, 1).slice(0, 900));

  const templates = await call("resources/templates/list", {}, sid);
  console.log("resources/templates/list:", JSON.stringify(templates.result?.resourceTemplates ?? [], null, 1).slice(0, 600));

  // 4. read the note back as a resource (id from create, else from list)
  let uri = null;
  if (noteId) uri = "note://" + noteId;
  else {
    const r = (list.result?.resources ?? [])[0];
    if (r?.uri) uri = r.uri;
  }
  if (uri) {
    const read = await call("resources/read", { uri }, sid);
    console.log("resources/read " + uri + ":", JSON.stringify(read.result).slice(0, 600));
  } else {
    console.log("resources/read: SKIPPED (no note id found)");
  }

  // 5. prompts/get with and without tag
  const p1 = await call("prompts/get", { name: "summarize_notes", arguments: {} }, sid);
  console.log("prompts/get (no tag):", JSON.stringify(p1.result).slice(0, 700));
  const p2 = await call("prompts/get", { name: "summarize_notes", arguments: { tag: "test03" } }, sid);
  console.log("prompts/get (tag=test03):", JSON.stringify(p2.result).slice(0, 700));

  // 6. cleanup: delete the test note if we know its id
  if (noteId) {
    const del = await call("tools/call", { name: "delete_note", arguments: { id: noteId } }, sid);
    console.log("delete_note cleanup:", JSON.stringify(del.result).slice(0, 300));
  }
  console.log("ALL CHECKS DONE");
}

main().catch((e) => { console.error("FAILED:", e.message); process.exit(1); });
