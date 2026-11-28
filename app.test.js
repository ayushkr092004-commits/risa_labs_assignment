// End-to-end test of the web build (what Vercel serves): real dev server, real /api/store
// (file backend), real page. Only the LLM is replaced: /api/chat POSTs are answered with
// scripted provider-normalised turns so we can check the tool loop and the tool RESULTS
// the model would receive. Run: npm run build && node tests/app.test.js
const { chromium } = require("playwright");
const { spawn } = require("child_process");
const path = require("path"), os = require("os"), fs = require("fs");
const assert = require("assert");
const root = path.join(__dirname, "..");
const PORT = 3123, BASE = `http://localhost:${PORT}/`;
const storeFile = path.join(os.tmpdir(), `sgc-e2e-${Date.now()}.json`);
let pass = 0; const t = async (name, fn) => { try { await fn(); pass++; console.log("  ok  " + name); } catch (e) { console.error("  FAIL " + name + "\n       " + (e.stack || e).toString().split("\n").slice(0, 3).join("\n       ")); process.exitCode = 1; } };

(async () => {
  const srv = spawn(process.execPath, [path.join(root, "scripts", "dev-server.js")], { env: { ...process.env, PORT: String(PORT), LOCAL_STORE_FILE: storeFile, GEMINI_API_KEY: "test-key-not-used", ANTHROPIC_API_KEY: "" }, stdio: "pipe" });
  await new Promise((res, rej) => { srv.stdout.on("data", d => String(d).includes("localhost") && res()); srv.on("error", rej); setTimeout(() => rej(new Error("server did not start")), 8000); });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const errors = []; page.on("pageerror", e => errors.push(e.message)); page.on("console", m => m.type() === "error" && errors.push(m.text()));

  // Scripted model: decides tool calls from the question; records what the page sends back.
  const llmLog = [];
  await page.route("**/api/chat", async route => {
    if (route.request().method() !== "POST") return route.continue();
    const body = route.request().postDataJSON(); llmLog.push(body);
    const msgs = body.messages, last = msgs[msgs.length - 1];
    const q = [...msgs].reverse().find(m => m.role === "user").content;
    const reply = o => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ provider: "gemini", raw: [], stop: "STOP", text: "", tool_calls: [], ...o }) });
    if (last.role === "tool") {
      const res = last.results.map(r => JSON.parse(r.output));
      if (/cash target/.test(q)) return reply({ text: `**Answer:** Cash ${res[0].cash_collected_inr}; PSU rows ${res[1].total_matching}.` });
      if (/Draft/.test(q)) return reply({ text: "**Answer:** Drafted 1 task for your confirmation." });
      if (/Mosaic/.test(q)) return reply({ text: "**Answer:** The data can't answer this: cash receipts are not recorded." });
    }
    if (/cash target/.test(q)) return reply({ text: "Checking.", tool_calls: [
      { id: "a1", name: "get_kpis", input: { workspace: "2027" } },
      { id: "a2", name: "list_records", input: { entity: "sponsors", filters: "{\"engine\":\"E2\",\"status\":\"Proposal sent\"}", fields: ["id", "name", "status"] } } ] });
    if (/Draft/.test(q)) return reply({ tool_calls: [{ id: "b1", name: "propose_task", input: { title: "Office visit: oldest PSU proposal", owner: "Arjun Mehta", due_date: "2027-02-05", rationale: "PSU desk below threshold", expected_impact_inr: 300000 } }] });
    if (/Mosaic/.test(q)) return reply({ tool_calls: [{ id: "c1", name: "data_coverage", input: { workspace: "2025" } }, { id: "c2", name: "list_records", input: { workspace: "2025", entity: "opportunities", filters: { brand_name: { op: "contains", value: "Mosaic Mobility" } } } }] });
    return reply({ text: "**Answer:** ok" });
  });

  const ask = async q => { await page.fill("#cpInput", q); await page.click("#cpSend"); await page.waitForFunction(() => !CP.busy, null, { timeout: 15000 }); };
  await page.goto(BASE); await page.waitForFunction(() => S.src && S.sim && Store.mode, null, { timeout: 10000 }); await page.waitForTimeout(500);

  console.log("Dashboard truth checks (original data)");
  await t("Web build uses the shared store and the AI proxy", async () => { assert.strictEqual(await page.evaluate(() => Store.mode), "api"); assert.ok(await page.evaluate(() => !!CP.sample && !IN_CLAUDE)); });
  const k = d => page.evaluate(d => { const x = E25.kpis(d); return [x.confirmed_partnerships, x.confirmed_value_inr, x.qualified_brands, x.confirmed_goal, x.gap_to_confirmed_goal]; }, d);
  await t("2025-02-28: 8 confirmed, Rs 7.0L, 39 qualified", async () => { const v = await k("2025-02-28"); assert.deepStrictEqual([v[0], v[1], v[2]], [8, 700000, 39]); });
  await t("2025-03-19 vs 03-20: 20 then 19 (Cobalt withdrawn), goal 28, gap 9", async () => { assert.strictEqual((await k("2025-03-19"))[0], 20); assert.deepStrictEqual((await k("2025-03-20")).slice(0, 1).concat((await k("2025-03-20")).slice(3)), [19, 28, 9]); });
  await t("2025-03-31: 23 deals, Rs 20.9L", async () => { const v = await k("2025-03-31"); assert.deepStrictEqual([v[0], v[1]], [23, 2090000]); });
  await t("2025-04-20: 24 confirmed, Rs 22.4L, 60 qualified", async () => { const v = await k("2025-04-20"); assert.deepStrictEqual([v[0], v[1], v[2]], [24, 2240000, 60]); });
  await t("Campaign win rates and % contacted", async () => { const c = await page.evaluate(() => Object.fromEntries(E25.campaigns("2025-04-20").map(c => [c.id, [c.confirmed, c.win_rate_pct, c.pct_contacted]]))); assert.deepStrictEqual(c.SC05, [9, 100, 100]); assert.deepStrictEqual(c.SC04, [7, 100, 100]); assert.deepStrictEqual(c.SC02.slice(0, 2), [8, 88.9]); assert.strictEqual(c.SC01[0], 0); assert.strictEqual(c.SC01[2], 37.4); assert.strictEqual(c.SC03[2], 81.1); });
  await t("2027 snapshot: cash Rs 11.08L vs plan Rs 12.2L; PSU desk red", async () => { const v = await page.evaluate(() => [E27.kpis().cash_collected_inr, E27.kpis().plan_cash_to_date_inr, E27.engines().find(e => e.id === "E2").rag]); assert.deepStrictEqual(v, [1107500, 1220000, "r"]); });

  console.log("AI analyst loop (web mode)");
  await t("Tool calls run in the page and real numbers go back to the model", async () => {
    await ask("Where are we vs the cash target?");
    const second = llmLog[llmLog.length - 1]; const tool = second.messages[second.messages.length - 1];
    assert.strictEqual(tool.role, "tool"); const [kpi, rows] = tool.results.map(r => JSON.parse(r.output));
    assert.strictEqual(kpi.cash_collected_inr, 1107500);
    assert.ok(rows.total_matching > 0 && rows.rows.every(r => r.status === "Proposal sent"), "JSON-string filters (Gemini style) were parsed");
    assert.ok(second.tools.length >= 10 && second.system.includes("Growth Analyst"));
    const txt = await page.$eval("#cpMsgs .msg.bot:last-of-type", e => e.innerText); assert.ok(txt.includes("1107500"));
  });
  await t("Follow-up carries the earlier exchange", async () => {
    await ask("Draft a task for Arjun"); const b = llmLog[llmLog.length - 2];
    assert.ok(b.messages.some(m => m.role === "user" && /cash target/.test(m.content)) && b.messages.some(m => m.role === "assistant" && /Cash 1107500/.test(m.content)));
  });
  await t("Drafted task needs Confirm, then persists across a page reload", async () => {
    assert.strictEqual(await page.$$eval(".proposal", e => e.length), 1);
    assert.strictEqual(await page.evaluate(() => Object.keys(Store.data.tasks).length), 0, "nothing saved before confirm");
    await page.click('.proposal [data-act="ok"]'); await page.waitForTimeout(400);
    await page.reload(); await page.waitForFunction(() => Store.mode === "api" && Object.keys(Store.data.tasks).length > 0, null, { timeout: 8000 });
    const tk = await page.evaluate(() => Object.values(Store.data.tasks)[0]); assert.strictEqual(tk.created_by, "copilot"); assert.strictEqual(tk.owner, "Arjun Mehta");
  });
  await t("'Data can't answer' path: coverage lists cash as missing; Mosaic confirmed Rs 1.5L", async () => {
    await page.click("#ws2025"); await ask("How much cash did Mosaic Mobility pay?");
    const res = llmLog[llmLog.length - 1].messages.at(-1).results.map(r => JSON.parse(r.output));
    assert.ok(res[0].missing.some(m => /cash/.test(m))); assert.strictEqual(res[1].rows[0].confirmed_value_inr, 150000);
  });

  console.log("Edits update analytics and persist");
  await t("Recording a payment raises cash and survives reload", async () => {
    const id = await page.evaluate(async () => { const r = E27.sponsors().find(x => x.payment_status === "Overdue"); await applySponsorChange(r.id, { received_inr: r.invoice_inr }); return r.id; });
    await page.reload(); await page.waitForFunction(() => Store.mode === "api" && Object.keys(Store.data.sponsorOv).length > 0, null, { timeout: 8000 });
    const v = await page.evaluate(id => [E27.kpis().cash_collected_inr, E27.sponsors().find(x => x.id === id).payment_status], id);
    assert.ok(v[0] > 1107500); assert.strictEqual(v[1], "Paid in full");
  });
  await t("A 2025 stage edit changes later dates only (no leakage)", async () => {
    await page.evaluate(async () => { const o = E25.latestOpps("2025-04-20").find(x => x.brand_name === "Cedar Pantry"); await saveOppVersion(o, "partner_confirmed", 110000, "2025-04-10"); });
    assert.deepStrictEqual(await page.evaluate(() => [E25.kpis("2025-04-09").confirmed_partnerships, E25.kpis("2025-04-20").confirmed_partnerships]), [24, 25]);
  });
  await t("Reset edits restores the original data (tasks kept)", async () => {
    await page.click("#resetBtn"); await page.click("#resetGo"); await page.waitForTimeout(600);
    assert.deepStrictEqual(await page.evaluate(() => [E25.kpis("2025-04-20").confirmed_partnerships, E27.kpis().cash_collected_inr, Object.keys(Store.data.tasks).length]), [24, 1107500, 1]);
  });

  console.log("UI");
  await t("Every tab renders in both workspaces without errors", async () => {
    for (const ws of ["2027", "2025"]) for (const tab of ["overview", "campaigns", "pipeline", "tracking", "weekly", "tasks"]) { await page.evaluate(([a, b]) => { S.ws = a; S.tab = b; render(); }, [ws, tab]); await page.waitForTimeout(60); }
    assert.deepStrictEqual(errors, []);
  });
  await t("No horizontal scroll at phone width", async () => { await page.setViewportSize({ width: 390, height: 844 }); await page.evaluate(() => { S.tab = "overview"; render(); }); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= 392)); });

  await browser.close(); srv.kill(); try { fs.unlinkSync(storeFile); } catch {}
  console.log(`\n${pass} end-to-end tests passed${process.exitCode ? " (with failures)" : ""}`);
})().catch(e => { console.error(e); process.exit(1); });
