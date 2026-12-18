import {chromium} from "@playwright/test";
import {existsSync} from "node:fs";
import {preview} from "vite";

const local="/usr/bin/chromium";
const server=await preview({preview:{host:"127.0.0.1",port:4176,strictPort:true}});
let browser;
try {
  browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || (existsSync(local) ? local : undefined)});
  const page=await browser.newPage({viewport:{width:1280,height:720}});
  const errors=[];
  page.on("pageerror",error=>errors.push(error));
  await page.goto("http://127.0.0.1:4176/",{waitUntil:"domcontentloaded"});
  async function sample(name) {
    await page.waitForTimeout(1600);
    const rate=await page.evaluate(async()=>{
      const t=performance.now();
      let n=0;
      while(performance.now()-t<2500) {
        await new Promise(requestAnimationFrame);
        n++;
      }
      return n*1000/(performance.now()-t);
    });
    console.log(name,rate.toFixed(2),"callbacks rAF/s");
  }
  await sample("Menú 1280×720");
  await page.click("#btn-play-practice");
  await sample("Práctica 1280×720");
  for (const [width,height] of [[844,390],[390,844]]) {
    await page.setViewportSize({width,height});
    await sample("Práctica "+width+"×"+height);
  }
  if (errors.length) throw new AggregateError(errors);
} finally {
  await browser?.close();
  await server.close();
}
