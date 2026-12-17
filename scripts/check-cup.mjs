import { chromium } from "@playwright/test";
import { createServer } from "vite";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";

const server = await createServer({ server:{ host:"127.0.0.1", port:0 }, plugins:[] });
await server.listen();
let browser;
try {
  const local="/usr/bin/chromium";
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH || (existsSync(local)?local:undefined)});
  const page=await browser.newPage();
  await page.goto(server.resolvedUrls.local[0]);
  await page.click("#btn-event-card");
  await page.click("#btn-event-practice");
  for (const round of [1,2,3]) {
    await page.waitForFunction(n=>document.querySelector("#turn-indicator").textContent.includes("Ronda "+n+"/3"),round);
    // Set up the last two balls. The shot, contacts, declaration, result,
    // next round and trophy all use the real game and its normal UI.
    await page.evaluate(async()=>{
      const { GameEngine }=await import("/src/game/match.js");
      const { Physics }=await import("/src/physics/world.js");
      const st=GameEngine.state;
      st.players[1].group="solids";
      st.players[2].group="stripes";
      Object.assign(st,{phase:"AIM",currentPlayer:1,isBreakShot:false,tableOpen:false,
        balls:[Physics.createBall(0,500,310),Physics.createBall(8,500,180)],aimAngle:-Math.PI/2});
    });
    const canvas=page.locator("#pool-canvas");
    await canvas.focus();
    await canvas.press("2");
    await page.keyboard.down("ArrowUp");
    await page.waitForFunction(()=>parseInt(document.querySelector("#power-pct").textContent)>=65);
    await page.keyboard.up("ArrowUp");
    await canvas.press("Space");
    await page.waitForSelector("#end-modal:not(.hidden)");
    assert.match(await page.textContent("#end-title"),round===3?/Campeón/:/superada/);
    await page.click(round===3?"#btn-end-menu":"#btn-end-again");
  }
  await page.reload();
  const profile=await page.evaluate(()=>JSON.parse(localStorage.salon_ocho_save_v1));
  assert.deepEqual([profile.cups,profile.wins,profile.played,profile.history.length],[1,3,3,3]);
  console.log("Tres rondas ganadas con la 8 declarada. Copa y tres victorias conservadas al recargar.");
} finally {
  await browser?.close();
  await server.close();
}
