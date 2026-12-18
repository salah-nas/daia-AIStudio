import {test, expect} from '@playwright/test';

const key = 'salon_ocho_save_v1';
const saved = page => page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
const problems = new WeakMap();

test.beforeEach(async({page})=>{
  const errors = [];
  problems.set(page,errors);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{ if(m.type()==='error') errors.push(m.text()); });
  page.on('response',r=>{ if(r.status()>=400) errors.push(r.url()); });
  page.on('requestfailed',r=>errors.push(r.url()));
  await page.goto('/');
  await expect(page.locator('[data-diff=medium]')).toHaveAttribute('aria-pressed','true');
});
test.afterEach(async({page})=>{
  expect(problems.get(page)).toEqual([]);
});

async function play(page,selector) {
  await page.locator(selector).click();
  await expect(page.locator('#pool-canvas')).toBeVisible();
  await expect(page.locator('#menu-screen')).toBeHidden();
}

async function point(page,selector,x,y,method='click') {
  const box=await page.locator(selector).boundingBox();
  const pos=[box.x+box.width*x,box.y+box.height*y];
  if(method==='tap') await page.touchscreen.tap(...pos);
  else await page.mouse[method](...pos);
}

test('Mesas, vista previa, cancelar, comprar, filtrar, equipar y recargar',async({page})=>{
  await page.click('#btn-top-shop');
  await expect(page.locator('[data-table-preset]')).toHaveCount(16);
  await expect.poll(()=>page.locator('[data-table-preset=bluefire] canvas').evaluate(el=>
    el.getContext('2d').getImageData(140,75,1,1).data[3])).toBe(255);
  await page.click('[data-table-preset=royal]');
  await expect(page.locator('#preview-label')).toHaveText('VISTA PREVIA');
  await page.click('#table-equip');
  await page.click('#purchase [value=cancel]');
  await expect(page.locator('#shop-coins')).toHaveText('500');
  await page.click('#table-equip');
  await page.click('#purchase [value=ok]');
  await expect(page.locator('#shop-coins')).toHaveText('150');
  await page.click('[data-table-preset=dragon]');
  await expect(page.locator('#table-equip')).toBeDisabled();
  await page.check('#owned-only');
  await expect(page.locator('[data-table-preset]')).toHaveCount(7);
  await page.click('[data-table-preset=emerald]');
  await page.click('[data-table-preset=royal]');
  await page.reload();
  await page.click('#btn-top-shop');
  await expect(page.locator('#active-cloth')).toHaveText('Royal Gold');
  await expect(page.locator('#shop-coins')).toHaveText('150');
  await page.click('[data-section=custom]');
  await page.click('[data-felt=obsidian]');
  expect((await saved(page)).equippedTable).toBeNull();
});

test('Expositor y compra de taco, equipo en mesa y pausa',async({page})=>{
  await page.click('#btn-top-cues');
  await expect(page.locator('[data-cue]')).toHaveCount(9);
  await expect.poll(()=>page.locator('[data-inspect-cue=maple] canvas').evaluate(el=>
    el.getContext('2d').getImageData(el.width/2,el.height/2,1,1).data[3])).toBeGreaterThan(0);
  await page.click('[data-inspect-cue=maple]');
  await page.click('#btn-inspect-next');
  await expect(page.locator('#inspect-cue-title')).toHaveText('Glacier');
  await page.click('#btn-inspect-equip');
  await page.click('#purchase [value=ok]');
  await expect(page.locator('#btn-inspect-equip')).toBeDisabled();
  await page.reload();
  expect(await saved(page)).toMatchObject({equippedCue:'glacier',coins:320});
  await play(page,'#btn-play-2p');
  await page.keyboard.press('Enter');
  await expect(page.locator('#game-status-text')).toHaveText('Mesa abierta');
  await page.click('#btn-pause');
  await page.click('#btn-pause-shop');
  await expect(page.locator('#active-stick')).toHaveText('Glacier');
  await page.click('#btn-close-shop');
  await page.click('#btn-pause-resume');
  await page.click('#btn-restart');
  await expect(page.locator('#game-status-text')).toContainText('Fija la blanca');
  await page.click('#btn-menu');
  await expect(page.locator('#game-screen')).toBeHidden();
});

test('Cuatro niveles, teclado y persistencia de ajustes',async({page})=>{
  await page.click('#btn-top-options');
  await page.click('#options-modal [data-quality=low]');
  await page.locator('[data-setting=music]').press('ArrowRight');
  await page.click('#btn-close-options');
  for(const [id,label] of Object.entries({easy:'Fácil',medium:'Medio',hard:'Difícil',expert:'Experto'})) {
    await page.click('[data-diff='+id+']');
    await play(page,'.hero-cta-badge');
    await expect(page.locator('#name-p2')).toContainText(label);
    await page.keyboard.press('p');
    await expect(page.locator('#pause-modal')).toBeVisible();
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    await expect(page.locator('#game-screen')).toBeHidden();
  }
  await page.reload();
  expect(await saved(page)).toMatchObject({quality:'low',music:1,difficulty:'expert'});
  await expect(page.locator('[data-diff=expert]')).toHaveAttribute('aria-pressed','true');
});

test('Final real de un reto por cuatro faltas, recompensa única e historial',async({page})=>{
  await play(page,'#btn-play-challenge');
  for(const count of [6,4,2,0]) {
    if(count!==6) await point(page,'#pool-canvas',.18,.5);
    await point(page,'#power-meter',.5,.92);
    await expect(page.locator('#turn-timer')).toHaveText(String(count));
  }
  await expect(page.locator('#end-modal')).toBeVisible();
  await page.click('#btn-end-menu');
  await page.reload();
  expect(await saved(page)).toMatchObject({coins:515,gems:1,played:0,history:[{mode:'challenge',winner:2}]});
  await page.click('#btn-top-leaderboard');
  await expect(page.locator('#leaderboard-list')).toContainText('Reto · 0 pts');
});

test('Cofre y regalo diario sin duplicar al recargar',async({page})=>{
  await page.click('[data-chest-idx="0"]');
  await page.click('#btn-action-chest');
  await page.click('#btn-daily-gift');
  await page.click('#btn-claim-daily');
  await page.reload();
  await page.click('#btn-daily-gift');
  await expect(page.locator('#btn-claim-daily')).toBeDisabled();
  expect(await saved(page)).toMatchObject({coins:800,gems:5,cash:9});
});

test('Guardado corrupto conservado y juego en memoria',async({page})=>{
  await page.evaluate(k=>localStorage.setItem(k,'{'),key);
  await page.reload();
  await expect(page.locator('#save-warning')).toBeVisible();
  await page.click('[data-diff=expert]');
  await play(page,'#btn-play-practice');
  expect(await page.evaluate(k=>localStorage.getItem(k),key)).toBe('{');
});

test('Mesa cenital completa, efecto, potencia y controles en seis resoluciones',async({page})=>{
  await play(page,'#btn-play-practice');
  for(const [width,height] of [[2560,1440],[1920,1080],[1366,768],[1280,720],[844,390],[390,844]]) {
    await page.setViewportSize({width,height});
    await expect.poll(()=>page.evaluate(()=>{
      const view = el=>el.getBoundingClientRect();
      const bounds=view(document.querySelector('#table-stage'));
      const table=view(document.querySelector('#pool-canvas'));
      return table.width>300 && Math.abs(table.width/table.height - 1240/620)<.02 &&
        table.left>=bounds.left-1 && table.right<=bounds.right+1 && table.top>=bounds.top-1 && table.bottom<=bounds.bottom+1 &&
        [...document.querySelectorAll('#pool-canvas,#spin-widget,#power-meter,.tool-btn')].every(el=>{
          const r=view(el);
          return r.width>0 && r.height>0 && r.left>=0 && r.top>=0 && r.right<=innerWidth+1 && r.bottom<=innerHeight+1;
        });
    })).toBe(true);
  }
});

test.describe('Táctil',()=>{
  test.use({isMobile:process.env.PW_BROWSER!=="firefox",hasTouch:true,viewport:{width:390,height:844},deviceScaleFactor:2,reducedMotion:'reduce'});
  test('Girar, colocar, variar efecto y tirar en móvil',async({page})=>{
    await page.tap('[data-diff=easy]');
    await page.tap('.hero-cta-badge');
    await expect(page.locator('#menu-screen')).toBeHidden();
    await page.setViewportSize({width:844,height:390});
    await expect.poll(async()=> (await page.locator("#pool-canvas").boundingBox()).width).toBeGreaterThan(450);
    await expect(page.locator('#pool-canvas')).toBeVisible();
    await point(page,'#pool-canvas',.2,.5,'tap');
    await expect(page.locator('#game-status-text')).toHaveText('Mesa abierta');
    const dot=page.locator('#spin-dot');
    const initial=await dot.getAttribute('style');
    await point(page,'#spin-widget',.25,.25,'tap');
    await expect(dot).not.toHaveAttribute('style',initial);
    await page.tap('#btn-reset-spin');
    await expect(dot).toHaveAttribute('style',initial);
    await point(page,'#pool-canvas',.65,.5,'tap');
    await point(page,'#power-meter',.5,.92,'tap');
    await expect(page.locator('#turn-indicator')).toContainText('Club IA');
  });
});

test('Guía opcional responde a la blanca, al efecto y a un tiro real',async({page})=>{
  await page.click('#btn-play-minigames');
  await play(page,'#btn-tutorial');
  await expect(page.locator('#lesson')).toContainText('Coloca');
  await page.keyboard.press('Enter');
  await expect(page.locator('#lesson')).toContainText('Apunta');
  await point(page,'#spin-widget',.5,.75);
  await expect(page.locator('#lesson')).toContainText('retroceso');
  await page.click('#btn-reset-spin');
  await point(page,'#pool-canvas',.65,.5,'move');
  await page.mouse.down();
  await point(page,'#pool-canvas',.48,.5,'move');
  await expect(page.locator('#power-pct')).not.toHaveText('0%');
  await page.mouse.up();
  await expect(page.locator('#lesson')).toContainText('Para embocar',{timeout:15000});
  await page.click('#next-lesson');
  await expect(page.locator('#lesson')).toContainText('tu grupo');
  await page.click('#skip-lesson');
  await expect(page.locator('#academy')).toBeHidden();
  await expect(page.locator('#pool-canvas')).toBeVisible();
});

test('El torneo inicia en medio y respeta la selección del duelo normal al salir',async({page})=>{
  await page.click('[data-diff=expert]');
  await page.click('#btn-event-card');
  await play(page,'#btn-event-practice');
  await expect(page.locator('#name-p2')).toContainText('Medio');
  await expect(page.locator('#turn-indicator')).toContainText('Ronda 1/3');
  await page.keyboard.press('r');
  await expect(page.locator('#turn-indicator')).toContainText('Ronda 1/3');
  await page.click('#btn-menu');
  await expect(page.locator('#game-screen')).toBeHidden();
  await play(page,'.hero-cta-badge');
  await expect(page.locator('#name-p2')).toContainText('Experto');
  await expect(page.locator('#turn-indicator')).toContainText('Turno');
});

test('Instalación de la caché y partida sin conexión después de recargar',async({page,context})=>{
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true);
  await context.setOffline(true);
  try {
    await page.reload();
    await expect(page.locator('.hero-mode-art')).toHaveJSProperty('complete',true);
    expect(await page.locator('.hero-mode-art').evaluate(el=>el.naturalWidth)).toBeGreaterThan(500);
    await play(page,'#btn-play-practice');
    await expect(page.locator('#turn-timer')).toHaveText('∞');
  } finally {
    await context.setOffline(false);
  }
});

test('Otra pestaña espera y recupera la compra al tomar el perfil',async({page,context})=>{
  const second=await context.newPage();
  await second.goto('/');
  await expect(second.locator('#session-wait')).toBeVisible();
  await second.keyboard.press('Escape');
  await expect(second.locator('#session-wait')).toBeVisible();
  await page.click('#btn-top-cues');
  await page.click('[data-cue=glacier]');
  await page.click('#purchase [value=ok]');
  await expect(page.locator('[data-cue=glacier]')).toBeDisabled();
  await page.close();
  await expect(second.locator('#session-wait')).toBeHidden();
  await second.click('[data-diff=hard]');
  expect(await saved(second)).toMatchObject({coins:320,equippedCue:'glacier',difficulty:'hard'});
});

test('Preparar el efecto del saque con teclado',async({page})=>{
  await play(page,'#btn-play-practice');
  const canvas=page.locator('#pool-canvas');
  await canvas.focus();
  await canvas.press('ArrowDown');
  await canvas.press('Enter');
  const dot=page.locator('#spin-dot');
  const centered=await dot.getAttribute('style');
  await canvas.press('w');
  await expect(dot).not.toHaveAttribute('style',centered);
  await canvas.press('0');
  await expect(dot).toHaveAttribute('style',centered);
});
