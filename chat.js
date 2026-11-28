// Vercel serverless function: LLM proxy for the Growth Analyst.
// The browser runs the agent loop and executes the data tools itself (so every number comes
// from the live page data). This function only forwards one model turn to the provider and
// keeps the API key secret. Supports Anthropic (Claude) and Google Gemini (free tier).
//
// Env: ANTHROPIC_API_KEY or GEMINI_API_KEY (one is enough)
//      LLM_PROVIDER = "anthropic" | "gemini"   (optional; picks one when both keys exist)
//      ANTHROPIC_MODEL (default claude-sonnet-5-5), GEMINI_MODEL (default gemini-2.5-flash)

const MAX_BODY = 400_000;          // bytes of JSON accepted from the browser
const RATE_PER_MIN = 30;           // per IP, best effort (per warm instance)
const hits = new Map();

function provider() {
  const want = (process.env.LLM_PROVIDER || "").toLowerCase();
  if (want === "anthropic" && process.env.ANTHROPIC_API_KEY) return "anthropic";
  if (want === "gemini" && process.env.GEMINI_API_KEY) return "gemini";
  if (process.env.ANTHROPIC_API_KEY) return "anthropic";
  if (process.env.GEMINI_API_KEY) return "gemini";
  return null;
}
const modelFor = p => p === "anthropic" ? (process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5") : (process.env.GEMINI_MODEL || "gemini-2.5-flash");

function rateLimited(ip) {
  const now = Date.now(), arr = (hits.get(ip) || []).filter(t => now - t < 60_000);
  arr.push(now); hits.set(ip, arr);
  return arr.length > RATE_PER_MIN;
}

/* ---------- Anthropic ---------- */
function toAnthropic(messages) {
  const out = [];
  for (const m of messages) {
    if (m.role === "user") out.push({ role: "user", content: String(m.content || " ") });
    else if (m.role === "assistant") {
      let content = Array.isArray(m.raw) && m.provider === "anthropic" ? m.raw : null;
      if (!content) {
        content = [];
        if (m.content) content.push({ type: "text", text: String(m.content) });
        for (const c of m.tool_calls || []) content.push({ type: "tool_use", id: c.id, name: c.name, input: c.input || {} });
        if (!content.length) content.push({ type: "text", text: "(no text)" });
      }
      out.push({ role: "assistant", content });
    } else if (m.role === "tool") {
      out.push({ role: "user", content: (m.results || []).map(r => ({ type: "tool_result", tool_use_id: r.id, content: String(r.output ?? "") })) });
    }
  }
  return out;
}
async function callAnthropic({ system, messages, tools, final }) {
  const body = {
    model: modelFor("anthropic"), max_tokens: 2000, system: String(system || ""), messages: toAnthropic(messages),
  };
  if (tools && tools.length) {
    body.tools = tools.map(t => ({ name: t.name, description: t.description, input_schema: t.input_schema || { type: "object", properties: {} } }));
    body.tool_choice = final ? { type: "none" } : { type: "auto" };
  }
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": process.env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01" },
    body: JSON.stringify(body),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw httpError(r.status, j?.error?.message || "Anthropic error");
  return parseAnthropic(j);
}
function parseAnthropic(j) {
  const blocks = j.content || [];
  return {
    text: blocks.filter(b => b.type === "text").map(b => b.text).join("\n").trim(),
    tool_calls: blocks.filter(b => b.type === "tool_use").map(b => ({ id: b.id, name: b.name, input: b.input || {} })),
    raw: blocks, provider: "anthropic", stop: j.stop_reason === "max_tokens" ? "max_tokens" : j.stop_reason,
  };
}

/* ---------- Gemini ---------- */
// Gemini rejects OBJECT schemas without properties; such params are sent as JSON strings
// and the browser parses them back before running the tool.
function geminiSchema(s) {
  if (!s || typeof s !== "object") return { type: "string" };
  const out = {};
  if (s.description) out.description = String(s.description);
  if (s.enum) out.enum = s.enum.map(String);
  const t = s.type || (s.properties ? "object" : "string");
  if (t === "object") {
    const props = s.properties && Object.keys(s.properties).length ? s.properties : null;
    if (!props) return { type: "string", description: ((s.description || "") + " (JSON object encoded as a string)").trim() };
    out.type = "object"; out.properties = {};
    for (const [k, v] of Object.entries(props)) out.properties[k] = geminiSchema(v);
    if (Array.isArray(s.required) && s.required.length) out.required = s.required.filter(k => k in props);
  } else if (t === "array") {
    out.type = "array"; out.items = geminiSchema(s.items || { type: "string" });
  } else out.type = t;
  return out;
}
function tryJSON(s) { try { return JSON.parse(s); } catch { return s; } }
function toGemini(messages) {
  const out = [];
  const push = (role, parts) => {
    const last = out[out.length - 1];
    if (last && last.role === role) last.parts.push(...parts); else out.push({ role, parts });
  };
  for (const m of messages) {
    if (m.role === "user") push("user", [{ text: String(m.content || " ") }]);
    else if (m.role === "assistant") {
      if (Array.isArray(m.raw) && m.provider === "gemini") { push("model", m.raw); continue; }
      const parts = [];
      if (m.content) parts.push({ text: String(m.content) });
      for (const c of m.tool_calls || []) parts.push({ functionCall: { name: c.name, args: c.input || {} } });
      push("model", parts.length ? parts : [{ text: "(no text)" }]);
    } else if (m.role === "tool") {
      push("user", (m.results || []).map(r => ({ functionResponse: { name: r.name, response: { result: tryJSON(String(r.output ?? "")) } } })));
    }
  }
  return out;
}
async function callGemini({ system, messages, tools, final }) {
  const body = {
    systemInstruction: { parts: [{ text: String(system || "") }] },
    contents: toGemini(messages),
    generationConfig: { temperature: 0.2, maxOutputTokens: 4096 },
  };
  if (tools && tools.length) {
    body.tools = [{ functionDeclarations: tools.map(t => ({ name: t.name, description: t.description, parameters: geminiSchema(t.input_schema || { type: "object", properties: {} }) })) }];
    body.toolConfig = { functionCallingConfig: { mode: final ? "NONE" : "AUTO" } };
  }
  const model = modelFor("gemini");
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY }, body: JSON.stringify(body),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw httpError(r.status, j?.error?.message || "Gemini error");
  return parseGemini(j);
}
function parseGemini(j) {
  const cand = (j.candidates || [])[0];
  if (!cand) { const e = httpError(400, "Gemini returned no answer" + (j.promptFeedback?.blockReason ? " (blocked: " + j.promptFeedback.blockReason + ")" : "")); if (j.promptFeedback?.blockReason) e.code = "refused"; throw e; }
  const parts = cand.content?.parts || [];
  let n = 0;
  return {
    text: parts.filter(p => typeof p.text === "string" && !p.thought).map(p => p.text).join("").trim(),
    tool_calls: parts.filter(p => p.functionCall).map(p => ({ id: `g${Date.now().toString(36)}-${n++}`, name: p.functionCall.name, input: p.functionCall.args || {} })),
    raw: parts, provider: "gemini", stop: cand.finishReason === "MAX_TOKENS" ? "max_tokens" : cand.finishReason,
  };
}

/* ---------- handler ---------- */
function httpError(status, message) { const e = new Error(message); e.status = status; return e; }
function codeFor(status) { return status === 429 ? "rate_limited" : (status === 401 || status === 403) ? "not_granted" : status === 400 ? "invalid_request" : "upstream_error"; }

async function handler(req, res) {
  const p = provider();
  if (req.method === "GET") return res.status(200).json({ configured: !!p, provider: p, model: p ? modelFor(p) : null });
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  if (!p) return res.status(503).json({ code: "sampling_disabled", error: "No ANTHROPIC_API_KEY or GEMINI_API_KEY is set on the server." });
  const ip = String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "?").split(",")[0].trim();
  if (rateLimited(ip)) return res.status(429).json({ code: "rate_limited", error: "Too many requests; wait a minute." });
  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { return res.status(400).json({ code: "invalid_request", error: "Invalid JSON" }); } }
  if (!body || !Array.isArray(body.messages) || !body.messages.length) return res.status(400).json({ code: "invalid_request", error: "messages required" });
  if (JSON.stringify(body).length > MAX_BODY) return res.status(413).json({ code: "prompt_too_large", error: "Conversation too long; start a new chat." });
  try {
    const out = p === "anthropic" ? await callAnthropic(body) : await callGemini(body);
    return res.status(200).json(out);
  } catch (e) {
    const status = e.status || 502;
    return res.status(status >= 400 && status < 600 ? status : 502).json({ code: e.code || codeFor(status), error: String(e.message || e).slice(0, 300) });
  }
}

module.exports = handler;
module.exports._internal = { toAnthropic, parseAnthropic, toGemini, parseGemini, geminiSchema, callAnthropic, callGemini };
