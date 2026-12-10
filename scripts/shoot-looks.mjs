// Screenshots each preview look on the live site (real map tiles). Run by the "Preview looks" workflow.
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
const BASE = "https://samueljudas204.github.io/SayulitaCousinsTrip26/";
const shots = [["nearby", "Nearby", null], ["bars", "Bars", "card"], ["surf", "Surf", null], ["full", "Hiking", "full"]];
await mkdir("shots", { recursive: true });
const b = await chromium.launch();
for (const look of ["default", "ops", "card", "recon"]) {
  for (const [name, tab, act] of shots) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, timezoneId: "America/Bahia_Banderas" });
    const p = await ctx.newPage();
    await p.goto(`${BASE}?look=${look}&v=${Date.now()}`, { waitUntil: "networkidle" });
    await p.click(`.modes button:has-text("${tab}")`);
    await p.waitForTimeout(1500);
    if (act === "card") { await p.click(".card >> nth=0").catch(() => {}); await p.waitForTimeout(1200); }
    if (act === "full") { await p.click(".sheet-toggle").catch(() => {}); await p.waitForTimeout(800); }
    await p.waitForTimeout(3500);
    await p.screenshot({ path: `shots/${look}-${name}.jpg`, type: "jpeg", quality: 82 });
    await ctx.close();
  }
}
await b.close();
console.log("SHOTS done");
