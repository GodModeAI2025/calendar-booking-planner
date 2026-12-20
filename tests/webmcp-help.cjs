// Node + Playwright. Isolated local page, test doubles for both WebMCP APIs and the clipboard.
const assert = require("node:assert/strict");
const { resolve } = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium, webkit } = require("playwright");
const url = pathToFileURL(resolve(__dirname, "../index.html")).href;
const names = ["get_poll_summary"];

function setup(mode) {
  const calls = window.probe = { tools: [], runs: [], copies: [], blocked: false };
  const registry = new Map();
  const registerTool = tool => {
    calls.tools.push(tool.name);
    if (mode === "rejected") return Promise.reject(new Error("Unavailable"));
    registry.set(tool.name, tool);
  };
  Object.defineProperty(navigator, "clipboard", { value: {
    async writeText(text) {
      if (calls.blocked) throw new Error("Denied");
      calls.copies.push(text);
    }
  }});
  Object.defineProperty(window, "toolManager", { value: mode === "manager" ? { registerTool } : undefined });
  Object.defineProperty(document, "modelContext", { value: mode === "off" ? undefined : {
    registerTool,
    async getTools() { return [...registry.values()].map(tool => ({ ...tool, source: window })); },
    async executeTool(tool, args) {
      calls.runs.push([tool.name, args]);
      return JSON.stringify(await tool.execute(args));
    }
  }});
}

async function verify(engine, browserType) {
  const browser = await browserType.launch();
  try {
    for (const mode of ["off", "manager", "document", "rejected"]) {
      const page = await browser.newPage({ viewport: { width: 390, height: 760 } });
      const issues = [];
      page.setDefaultTimeout(7500);
      page.on("pageerror", e => issues.push(e.message));
      page.on("dialog", async d => { issues.push(d.type()); await d.dismiss(); });
      await page.route(/^https?:/, route => { issues.push("network"); return route.abort(); });
      await page.addInitScript(setup, mode);
      await page.goto(url);
      const open = page.getByRole("button", { name: "WebMCP – Hilfe und Beispiele", exact: true });
      const dialog = page.getByRole("dialog", { name: "WebMCP nutzen" });
      await open.focus();
      await page.keyboard.press("Enter");
      await dialog.waitFor();
      const status = await dialog.locator(".wm-status").innerText();
      assert.match(status, mode === "off" ? /nicht aktiv/ : mode === "rejected" ? /fehlgeschlagen/ : /registriert/);
      assert.deepEqual(await page.evaluate(() => probe.tools), mode === "off" ? [] : names);
      assert.deepEqual(await page.evaluate(() => probe.runs), []);
      assert.deepEqual(await dialog.locator(".wm-example").evaluateAll(rows => rows.map(row => row.dataset.tool)), names);
      assert.equal(await dialog.locator(".wm-run").isVisible(), mode === "document");
      for (const copy of await dialog.locator(".wm-copy").all()) await copy.click();
      const prompts = await dialog.locator(".wm-prompt").allTextContents();
      assert.deepEqual(await page.evaluate(() => probe.copies), prompts);
      await page.evaluate(() => { probe.blocked = true; });
      await dialog.locator(".wm-copy").first().click();
      assert.equal(await page.evaluate(() => String(getSelection())), prompts[0]);
      assert.deepEqual(await page.evaluate(() => probe.runs), []);
      if (mode === "document") {
        await dialog.locator(".wm-run").click();
        await page.waitForFunction(() => !document.querySelector(".wm-run").hasAttribute("aria-disabled"));
        const text = await dialog.locator(".wm-feedback").first().innerText();
        assert.match(text, /Termine · [0-9]/);
        assert.deepEqual(await page.evaluate(() => probe.runs), [[names[0], {}]]);
      }
      await dialog.locator("summary").click();
      assert.match(await dialog.locator(".wm-address").innerText(), /enable-webmcp-testing/);
      assert.equal(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth + 1), true);
      await page.keyboard.press("Escape");
      await dialog.waitFor({ state: "hidden" });
      assert.equal(await open.evaluate(el => el === document.activeElement), true);
      await open.click();
      assert.equal(await dialog.locator("details").evaluate(el => el.open), false);
      assert.equal(await dialog.locator(".wm-feedback").first().textContent(), "");
      await dialog.locator(".wm-close").click();
      assert.deepEqual(issues, []);
      await page.context().close();
    }
    console.log(engine, "OK", names.length, "tools, help, copy, manual selection, read-only test and unavailable API");
  } finally { await browser.close(); }
}

(async () => {
  await verify("chromium", chromium);
  await verify("webkit", webkit);
})().catch(error => { console.error(error); process.exitCode = 1; });
