// Unit tests for the serverless functions (no network: fetch is stubbed).
// Run: node tests/api.test.js
const assert = require("assert");
const fs = require("fs"), os = require("os"), path = require("path");
let pass = 0; const t = async (name, fn) => { try { await fn(); pass++; console.log("  ok  " + name); } catch (e) { console.error("  FAIL " + name + "\n       " + e.message); process.exitCode = 1; } };
const mockRes = () => { const r = { code: 0, body: null, headers: {} }; r.status = c => (r.code = c, r); r.json = o => (r.body = o, r); r.setHeader = (k, v) => (r.headers[k] = v); return r; };
const load = (file, env) => { for (const k of ["ANTHROPIC_API_KEY", "GEMINI_API_KEY", "LLM_PROVIDER", "KV_REST_API_URL", "KV_REST_API_TOKEN", "UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN", "LOCAL_STORE_FILE"]) delete process.env[k]; Object.assign(process.env, env); const p = require.resolve(file); delete require.cache[p]; return require(p); };

const TOOLS = [
  { name: "get_kpis", description: "KPIs", input_schema: { type: "object", properties: { workspace: { type: "string", enum: ["2025", "2027"] } } } },
  { name: "list_records", description: "rows", input_schema: { type: "object", properties: { entity: { type: "string" }, filters: { type: "object" }, fields: { type: "array", items: { type: "string" } }, extra: { type: "array", items: { type: "object" } } }, required: ["entity"] } },
];
const HIST = [
  { role: "user", content: "Where are we vs target?" },
  { role: "assistant", content: "Checking.", tool_calls: [{ id: "tc1", name: "get_kpis", input: { workspace: "2027" } }] },
  { role: "tool", results: [{ id: "tc1", name: "get_kpis", output: JSON.stringify({ cash_collected_inr: 1107500 }) }] },
];

(async () => {
  console.log("api/chat.js");
  await t("GET reports not configured without keys", async () => { const h = load("../api/chat.js", {}); const r = mockRes(); await h({ method: "GET", headers: {} }, r); assert.deepStrictEqual(r.body, { configured: false, provider: null, model: null }); });
  await t("POST without keys -> 503 sampling_disabled", async () => { const h = load("../api/chat.js", {}); const r = mockRes(); await h({ method: "POST", headers: {}, body: { messages: [{ role: "user", content: "x" }] } }, r); assert.strictEqual(r.code, 503); assert.strictEqual(r.body.code, "sampling_disabled"); });
  await t("GEMINI key -> provider gemini, default model", async () => { const h = load("../api/chat.js", { GEMINI_API_KEY: "g" }); const r = mockRes(); await h({ method: "GET", headers: {} }, r); assert.strictEqual(r.body.provider, "gemini"); assert.strictEqual(r.body.model, "gemini-2.5-flash"); });
  await t("LLM_PROVIDER picks when both keys set", async () => { const h = load("../api/chat.js", { GEMINI_API_KEY: "g", ANTHROPIC_API_KEY: "a", LLM_PROVIDER: "gemini" }); const r = mockRes(); await h({ method: "GET", headers: {} }, r); assert.strictEqual(r.body.provider, "gemini"); });

  await t("Anthropic request: tool_use/tool_result pairing, tools, tool_choice", async () => {
    const h = load("../api/chat.js", { ANTHROPIC_API_KEY: "a" }); let sent;
    global.fetch = async (url, opt) => { sent = { url, opt, body: JSON.parse(opt.body) }; return { ok: true, status: 200, json: async () => ({ content: [{ type: "text", text: "Let me list." }, { type: "tool_use", id: "tu2", name: "list_records", input: { entity: "sponsors" } }], stop_reason: "tool_use" }) }; };
    const r = mockRes(); await h({ method: "POST", headers: {}, body: { system: "RULES", messages: HIST, tools: TOOLS } }, r);
    assert.strictEqual(sent.url, "https://api.anthropic.com/v1/messages"); assert.strictEqual(sent.opt.headers["x-api-key"], "a");
    const b = sent.body; assert.strictEqual(b.system, "RULES"); assert.deepStrictEqual(b.tool_choice, { type: "auto" });
    assert.strictEqual(b.messages[1].content[1].type, "tool_use"); assert.strictEqual(b.messages[2].content[0].type, "tool_result"); assert.strictEqual(b.messages[2].content[0].tool_use_id, "tc1");
    assert.strictEqual(b.tools[1].input_schema.properties.filters.type, "object");
    assert.strictEqual(r.code, 200); assert.strictEqual(r.body.text, "Let me list."); assert.deepStrictEqual(r.body.tool_calls, [{ id: "tu2", name: "list_records", input: { entity: "sponsors" } }]); assert.strictEqual(r.body.provider, "anthropic");
  });
  await t("Anthropic final round forbids tools", async () => {
    const h = load("../api/chat.js", { ANTHROPIC_API_KEY: "a" }); let b;
    global.fetch = async (u, o) => { b = JSON.parse(o.body); return { ok: true, status: 200, json: async () => ({ content: [{ type: "text", text: "Done" }], stop_reason: "end_turn" }) }; };
    const r = mockRes(); await h({ method: "POST", headers: {}, body: { system: "S", messages: HIST, tools: TOOLS, final: true } }, r);
    assert.deepStrictEqual(b.tool_choice, { type: "none" }); assert.strictEqual(r.body.tool_calls.length, 0);
  });
  await t("Anthropic raw blocks are replayed unchanged", async () => {
    const { toAnthropic } = load("../api/chat.js", { ANTHROPIC_API_KEY: "a" })._internal;
    const raw = [{ type: "thinking", thinking: "x", signature: "sig" }, { type: "tool_use", id: "z", name: "get_kpis", input: {} }];
    const m = toAnthropic([{ role: "user", content: "q" }, { role: "assistant", content: "", tool_calls: [], raw, provider: "anthropic" }]);
    assert.deepStrictEqual(m[1].content, raw);
  });

  await t("Gemini request: systemInstruction, functionCall/functionResponse, schema sanitised", async () => {
    const h = load("../api/chat.js", { GEMINI_API_KEY: "g" }); let sent;
    global.fetch = async (url, opt) => { sent = { url, body: JSON.parse(opt.body), headers: opt.headers }; return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: "thinking", thought: true }, { text: "Here." }, { functionCall: { name: "list_records", args: { entity: "sponsors", filters: "{\"engine\":\"E2\"}" } }, thoughtSignature: "abc" }] }, finishReason: "STOP" }] }) }; };
    const r = mockRes(); await h({ method: "POST", headers: {}, body: { system: "RULES", messages: HIST, tools: TOOLS } }, r);
    assert.ok(sent.url.includes("/models/gemini-2.5-flash:generateContent")); assert.strictEqual(sent.headers["x-goog-api-key"], "g");
    const b = sent.body; assert.strictEqual(b.systemInstruction.parts[0].text, "RULES");
    assert.deepStrictEqual(b.contents.map(c => c.role), ["user", "model", "user"]);
    assert.ok(b.contents[1].parts.some(p => p.functionCall && p.functionCall.name === "get_kpis"));
    assert.deepStrictEqual(b.contents[2].parts[0].functionResponse, { name: "get_kpis", response: { result: { cash_collected_inr: 1107500 } } });
    const decl = b.tools[0].functionDeclarations[1].parameters;
    assert.strictEqual(decl.properties.filters.type, "string", "empty object schema -> string");
    assert.strictEqual(decl.properties.extra.items.type, "string");
    assert.deepStrictEqual(b.toolConfig, { functionCallingConfig: { mode: "AUTO" } });
    assert.strictEqual(r.body.text, "Here.", "thought parts are hidden");
    assert.strictEqual(r.body.tool_calls[0].name, "list_records"); assert.ok(r.body.tool_calls[0].id);
    assert.strictEqual(r.body.raw[2].thoughtSignature, "abc", "raw parts keep thought signatures for replay");
  });
  await t("Gemini raw parts replayed and consecutive user turns merged", async () => {
    const { toGemini } = load("../api/chat.js", { GEMINI_API_KEY: "g" })._internal;
    const raw = [{ functionCall: { name: "get_kpis", args: {} }, thoughtSignature: "s1" }];
    const c = toGemini([{ role: "user", content: "a" }, { role: "user", content: "b" }, { role: "assistant", content: "", tool_calls: [{ id: "1", name: "get_kpis", input: {} }], raw, provider: "gemini" }]);
    assert.strictEqual(c.length, 2); assert.strictEqual(c[0].parts.length, 2); assert.deepStrictEqual(c[1].parts, raw);
  });
  await t("Provider errors map to client codes", async () => {
    const h = load("../api/chat.js", { GEMINI_API_KEY: "g" });
    for (const [status, code] of [[429, "rate_limited"], [403, "not_granted"], [400, "invalid_request"], [500, "upstream_error"]]) {
      global.fetch = async () => ({ ok: false, status, json: async () => ({ error: { message: "boom" } }) });
      const r = mockRes(); await h({ method: "POST", headers: {}, body: { messages: [{ role: "user", content: "x" }] } }, r);
      assert.strictEqual(r.body.code, code, "status " + status);
    }
  });
  await t("Oversized conversation rejected", async () => { const h = load("../api/chat.js", { GEMINI_API_KEY: "g" }); const r = mockRes(); await h({ method: "POST", headers: {}, body: { messages: [{ role: "user", content: "x".repeat(500000) }] } }, r); assert.strictEqual(r.code, 413); });

  console.log("api/store.js");
  await t("Unconfigured store -> {configured:false}", async () => { const h = load("../api/store.js", {}); const r = mockRes(); await h({ method: "GET" }, r); assert.deepStrictEqual(r.body, { configured: false }); });
  const file = path.join(os.tmpdir(), "sgc-store-" + Date.now() + ".json");
  await t("File store: set, read back, delete", async () => {
    const h = load("../api/store.js", { LOCAL_STORE_FILE: file });
    let r = mockRes(); await h({ method: "POST", body: { col: "tasks", id: "t1", data: { title: "Call PSU" } } }, r); assert.strictEqual(r.code, 200);
    r = mockRes(); await h({ method: "GET" }, r); assert.deepStrictEqual(r.body.data.tasks, { t1: { title: "Call PSU" } }); assert.deepStrictEqual(Object.keys(r.body.data), ["oppVersions", "tasks", "campaignOv", "sponsorOv"]);
    r = mockRes(); await h({ method: "DELETE", body: { col: "tasks", id: "t1" } }, r); r = mockRes(); await h({ method: "GET" }, r); assert.deepStrictEqual(r.body.data.tasks, {});
  });
  await t("Store validation: bad collection, bad id, non-object, too large", async () => {
    const h = load("../api/store.js", { LOCAL_STORE_FILE: file });
    for (const [body, code] of [[{ col: "users", id: "a", data: {} }, 400], [{ col: "tasks", id: "../x", data: {} }, 400], [{ col: "tasks", id: "a", data: [1] }, 400], [{ col: "tasks", id: "a", data: { x: "y".repeat(30000) } }, 413]]) {
      const r = mockRes(); await h({ method: "POST", body }, r); assert.strictEqual(r.code, code, JSON.stringify(body).slice(0, 60));
    }
  });
  await t("Upstash backend uses pipeline HGETALL/HSET/HDEL", async () => {
    const h = load("../api/store.js", { KV_REST_API_URL: "https://kv.example", KV_REST_API_TOKEN: "tok" }); const calls = [];
    global.fetch = async (url, opt) => { const cmds = JSON.parse(opt.body); calls.push({ url, cmds, auth: opt.headers.Authorization }); return { ok: true, json: async () => cmds.map(c => ({ result: c[0] === "HGETALL" ? (c[1] === "sgc:tasks" ? ["t9", "{\"title\":\"x\"}"] : []) : c[0] === "HLEN" ? 0 : 1 })) }; };
    let r = mockRes(); await h({ method: "GET" }, r); assert.deepStrictEqual(r.body.data.tasks, { t9: { title: "x" } });
    r = mockRes(); await h({ method: "POST", body: { col: "tasks", id: "t2", data: { a: 1 } } }, r); assert.strictEqual(r.code, 200);
    r = mockRes(); await h({ method: "DELETE", body: { col: "tasks", id: "t2" } }, r);
    assert.ok(calls.every(c => c.url === "https://kv.example/pipeline" && c.auth === "Bearer tok"));
    assert.deepStrictEqual(calls.map(c => c.cmds[0][0]), ["HGETALL", "HLEN", "HSET", "HDEL"]);
  });
  try { fs.unlinkSync(file); } catch {}
  console.log(`\n${pass} API tests passed${process.exitCode ? " (with failures)" : ""}`);
})();
