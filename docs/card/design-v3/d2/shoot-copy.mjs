import { createRequire } from "node:module";
const here = new URL(".", import.meta.url).pathname; // copy-to-days + undo check
const { chromium } = createRequire(here + "../../../../frontend/package.json")("playwright-core");
const exe = process.env.HOME + "/Library/Caches/ms-playwright/chromium-1228/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing";
const b = await chromium.launch({ executablePath: exe });
const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage();
p.on("pageerror", e => console.log("ERR", e));
await p.goto("http://127.0.0.1:8762/index.html"); await p.waitForTimeout(400);
const R = () => p.evaluateHandle(() => document.querySelector("mock-dashboard").card.shadowRoot);
const click = async (txt) => { await p.evaluate((txt) => { const r=document.querySelector("mock-dashboard").card.shadowRoot; [...r.querySelectorAll("button")].find(b => b.textContent.trim()===txt || b.getAttribute("aria-label")===txt).click(); }, txt); await p.waitForTimeout(500); };
await p.evaluate(() => document.querySelector("mock-dashboard").card.shadowRoot.querySelector(".rowbtn").click()); await p.waitForTimeout(800);
await click("Copy day to…"); await click("Sat"); await click("Sun"); 
await p.screenshot({ path: here + "shots/70-copy-pick.png" });
await click("Copy");
console.log("after copy ops", await p.evaluate(() => document.querySelector("mock-dashboard").card.ops.length));
await p.screenshot({ path: here + "shots/71-copy-done.png" });
await click("Undo");
console.log("after undo ops", await p.evaluate(() => document.querySelector("mock-dashboard").card.ops.length));
await b.close();
