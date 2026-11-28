// Zero-dependency local server: serves /public and runs /api/* handlers like Vercel does.
// Usage: node scripts/dev-server.js   (reads .env if present; PORT defaults to 3000)
const http = require("http"), fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
try { for (const line of fs.readFileSync(path.join(root, ".env"), "utf8").split(/\r?\n/)) { const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, ""); } } catch {}
if (!process.env.KV_REST_API_URL && !process.env.UPSTASH_REDIS_REST_URL && !process.env.LOCAL_STORE_FILE) process.env.LOCAL_STORE_FILE = path.join(root, ".data", "store.json");
const types = { ".html": "text/html; charset=utf-8", ".json": "application/json", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml" };
const port = Number(process.env.PORT || 3000);
http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  if (url.pathname.startsWith("/api/")) {
    const name = url.pathname.slice(5).replace(/[^a-z0-9_-]/gi, "");
    const file = path.join(root, "api", name + ".js");
    if (!fs.existsSync(file)) { res.writeHead(404); return res.end("Not found"); }
    let raw = ""; for await (const c of req) raw += c;
    req.body = raw ? (() => { try { return JSON.parse(raw); } catch { return raw; } })() : undefined;
    res.status = c => { res.statusCode = c; return res; };
    res.json = o => { res.setHeader("content-type", "application/json"); res.end(JSON.stringify(o)); return res; };
    delete require.cache[require.resolve(file)];
    try { await require(file)(req, res); } catch (e) { res.statusCode = 500; res.end(String(e)); }
    return;
  }
  let p = path.normalize(decodeURIComponent(url.pathname)).replace(/^([/\\])+/, "");
  if (!p || p.endsWith("/")) p += "index.html";
  const file = path.join(root, "public", p);
  if (!file.startsWith(path.join(root, "public")) || !fs.existsSync(file)) { res.writeHead(404); return res.end("Not found"); }
  res.writeHead(200, { "content-type": types[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
}).listen(port, () => console.log(`Sponsorship Growth Center on http://localhost:${port}  (store: ${process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL ? "Upstash" : process.env.LOCAL_STORE_FILE}; AI: ${process.env.ANTHROPIC_API_KEY ? "Anthropic" : process.env.GEMINI_API_KEY ? "Gemini" : "not configured"})`));
