// Vercel serverless function: shared persistence for edits made in the app
// (new opportunity versions, tasks, campaign status/notes, 2027 sponsor field changes).
// The original datasets stay read-only in /public; this store only holds the overlay of edits,
// so "Reset" = delete the overlay and the original data is back.
//
// Backends (first one configured wins):
//   1. Upstash Redis REST (free tier; add "Upstash for Redis" from the Vercel Marketplace):
//      KV_REST_API_URL + KV_REST_API_TOKEN   (or UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN)
//   2. LOCAL_STORE_FILE=path/to/store.json   (local development only; Vercel's disk is read-only)
// With neither, GET returns {configured:false} and the app saves to the browser's localStorage.

const fs = require("fs");
const path = require("path");

const COLS = ["oppVersions", "tasks", "campaignOv", "sponsorOv"];
const MAX_DOC = 20_000, MAX_DOCS = 3000, PREFIX = process.env.STORE_PREFIX || "sgc";

const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const FILE = process.env.LOCAL_STORE_FILE;

async function redis(cmds) {
  const r = await fetch(`${URL_}/pipeline`, { method: "POST", headers: { Authorization: `Bearer ${TOKEN}`, "content-type": "application/json" }, body: JSON.stringify(cmds) });
  if (!r.ok) throw new Error("Redis HTTP " + r.status);
  const j = await r.json();
  for (const x of j) if (x.error) throw new Error(x.error);
  return j.map(x => x.result);
}
const fileRead = () => { try { return JSON.parse(fs.readFileSync(FILE, "utf8")); } catch { return {}; } };
const fileWrite = d => { fs.mkdirSync(path.dirname(path.resolve(FILE)), { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(d)); };

const backend = {
  configured: !!(URL_ && TOKEN) || !!FILE,
  async all() {
    if (URL_ && TOKEN) {
      const res = await redis(COLS.map(c => ["HGETALL", `${PREFIX}:${c}`]));
      const out = {};
      COLS.forEach((c, i) => {
        const arr = res[i] || [], o = {};
        if (Array.isArray(arr)) for (let k = 0; k < arr.length; k += 2) { try { o[arr[k]] = JSON.parse(arr[k + 1]); } catch {} }
        else for (const [k, v] of Object.entries(arr)) { try { o[k] = JSON.parse(v); } catch {} }
        out[c] = o;
      });
      return out;
    }
    const d = fileRead(); return Object.fromEntries(COLS.map(c => [c, d[c] || {}]));
  },
  async count(col) {
    if (URL_ && TOKEN) return (await redis([["HLEN", `${PREFIX}:${col}`]]))[0] || 0;
    return Object.keys(fileRead()[col] || {}).length;
  },
  async set(col, id, data) {
    if (URL_ && TOKEN) return redis([["HSET", `${PREFIX}:${col}`, id, JSON.stringify(data)]]);
    const d = fileRead(); d[col] = { ...(d[col] || {}), [id]: data }; fileWrite(d);
  },
  async del(col, id) {
    if (URL_ && TOKEN) return redis([["HDEL", `${PREFIX}:${col}`, id]]);
    const d = fileRead(); if (d[col]) delete d[col][id]; fileWrite(d);
  },
};

async function handler(req, res) {
  res.setHeader("cache-control", "no-store");
  if (!backend.configured) return res.status(200).json({ configured: false });
  try {
    if (req.method === "GET") return res.status(200).json({ configured: true, data: await backend.all() });
    let body = req.body;
    if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = null; } }
    const { col, id, data } = body || {};
    if (!COLS.includes(col)) return res.status(400).json({ error: "Unknown collection" });
    if (typeof id !== "string" || !/^[\w.:@+-]{1,120}$/.test(id)) return res.status(400).json({ error: "Bad id" });
    if (req.method === "POST") {
      if (!data || typeof data !== "object" || Array.isArray(data)) return res.status(400).json({ error: "data must be an object" });
      if (JSON.stringify(data).length > MAX_DOC) return res.status(413).json({ error: "Document too large" });
      if ((await backend.count(col)) >= MAX_DOCS) return res.status(429).json({ error: "Collection is full" });
      await backend.set(col, id, data);
      return res.status(200).json({ ok: true });
    }
    if (req.method === "DELETE") { await backend.del(col, id); return res.status(200).json({ ok: true }); }
    return res.status(405).json({ error: "Method not allowed" });
  } catch (e) {
    return res.status(502).json({ error: String(e.message || e).slice(0, 200) });
  }
}
module.exports = handler;
