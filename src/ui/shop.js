import { CONFIG } from '../config.js';
import { tables, equip } from '../catalog.js';
import { AudioEngine } from '../audio/sound.js';
import { Storage } from '../storage/profile.js';
import { Renderer } from '../rendering/table.js';
import { CueArsenalRenderer } from '../rendering/cues.js';

const byId = id => document.getElementById(id);
const cues = CONFIG.shop.cues;

export function createShop(syncProfile) {
  const d = Storage.get();
  const shop = byId('shop-modal');
  const panel = shop.querySelector('.modal-card');
  const preview = shop.querySelector('.equipment');
  const grid = byId('table-skin-grid');
  const sticks = byId('shop-cues');
  const owned = byId('owned-only');
  const buy = byId('purchase');
  const action = byId('table-equip');
  let section, candidate, inspected;
  const thumbnails = new Map();
  // Defer artwork below the fold and spread first-time rasterization over frames.
  const pending = new Set();
  let frame = 0;
  function paintCard() {
    frame = 0;
    const canvas = pending.values().next().value;
    if (!canvas) return;
    pending.delete(canvas);
    if (canvas.isConnected && canvas.clientWidth) {
      const id = canvas.dataset.art;
      if (canvas.dataset.kind === "cue") {
        CueArsenalRenderer.renderShowcase(canvas,id);
      } else {
        const image = Renderer.design(tables.find(t=>t.id===id),.25);
        thumbnails.set(id,image);
        canvas.replaceWith(image);
      }
      visible.unobserve(canvas);
    }
    if (pending.size) frame=requestAnimationFrame(paintCard);
  }
  const visible = new IntersectionObserver(entries=>{
    for (const {target,isIntersecting} of entries) {
      if (isIntersecting) pending.add(target);
      else pending.delete(target);
    }
    if (!frame && pending.size) frame=requestAnimationFrame(paintCard);
  }, {root:panel,rootMargin:"80px"});
  function defer(canvas,kind,id) {
    canvas.dataset.kind = kind;
    canvas.dataset.art = id;
    visible.observe(canvas);
  }

  function refresh() {
    Storage.save();
    Renderer.invalidateCache();
    AudioEngine.playUiTick(810);
    syncProfile();
    render();
  }

  function choose(kind,item) {
    const apply = confirmed => {
      if (!equip(d,kind,item.id,confirmed)) return;
      refresh();
      if (kind==='cue' && !byId('cue-inspect-modal').classList.contains('hidden')) inspect(item);
    };
    if ((kind==='table'?d.unlockedTables:d.unlockedCues).includes(item.id)) return apply(false);
    if (d.coins<item.price || buy.open) return;
    byId('purchase-details').textContent = item.name+' · '+item.price+' monedas. Saldo tras la compra: '+(d.coins-item.price)+'.';
    buy.returnValue='';
    buy.onclose=()=>{ if (buy.returnValue==='ok') apply(true); };
    buy.showModal();
  }

  function label(item,isActive,isOwned) {
    if (isActive) return 'Equipado ✓';
    if (isOwned) return 'Equipar';
    return d.coins>=item.price ? 'Comprar · '+item.price : 'Faltan '+(item.price-d.coins);
  }

  function showTable(item) {
    candidate = item;
    Renderer.previewEquipment(item);
    const active = !item || item.id===d.equippedTable;
    byId('preview-label').textContent = active ? 'EQUIPO ACTIVO' : 'VISTA PREVIA';
    action.hidden = active;
    if (!active) {
      action.textContent = label(item,false,d.unlockedTables.includes(item.id));
      action.disabled = !d.unlockedTables.includes(item.id) && d.coins<item.price;
    }
    for (const btn of grid.children) btn.classList.toggle('selected',btn.dataset.tablePreset===item?.id);
  }

  function renderTables() {
    grid.replaceChildren();
    for (const t of tables) {
      const has = d.unlockedTables.includes(t.id);
      if (owned.checked && !has) continue;
      const eq = d.equippedTable===t.id;
      const card = document.createElement('button');
      card.className = 'table-skin-card'+(eq?' active':'');
      card.dataset.tablePreset=t.id;
      card.setAttribute('aria-pressed',String(eq));
      card.style.setProperty('--trim',t.tint);
      card.innerHTML = `<span class="table-skin-name">${t.name}</span>
        <span class="table-skin-meta">${t.tier} · ${eq?'En uso':has?'En propiedad':t.price+' monedas'}</span>`;
      const thumbnail = thumbnails.get(t.id) || document.createElement('canvas');
      if (!thumbnails.has(t.id)) {
        thumbnail.width=280;
        thumbnail.height=155;
        defer(thumbnail,"table",t.id);
      }
      card.prepend(thumbnail);
      card.onclick=()=>{
        if (has) choose('table',t);
        else showTable(t);
        panel.scrollTop=0;
      };
      grid.append(card);
    }
  }
  action.onclick=()=>choose('table',candidate);

  function swatches(id,items,field,key) {
    const wrap=byId(id);
    wrap.replaceChildren();
    for(const item of items) {
      const button=document.createElement('button');
      button.dataset[key]=item.id;
      button.className='shop-item'+(d[field]===item.id?' equipped':'');
      button.setAttribute('aria-pressed',String(d[field]===item.id));
      button.innerHTML=`<div class="swatch-bar" style="background:linear-gradient(100deg,${item.light},${item.mid},${item.dark})"></div>
        <div class="shop-row"><span class="shop-name">${item.name}</span>${d[field]===item.id?'✓':''}</div>`;
      button.onclick=()=>{
        d[field]=item.id;
        d.equippedTable=null;
        refresh();
      };
      wrap.append(button);
    }
  }

  function inspect(cue) {
    inspected=cue;
    const eq=d.equippedCue===cue.id;
    const has=d.unlockedCues.includes(cue.id);
    byId('inspect-cue-title').textContent=cue.name;
    byId('inspect-cue-tier').textContent=cue.tier;
    byId('inspect-cue-lore').textContent=cue.lore;
    const btn=byId('btn-inspect-equip');
    btn.textContent=label(cue,eq,has);
    btn.disabled=eq || (!has && d.coins<cue.price);
    byId('cue-inspect-modal').classList.remove('hidden');
    CueArsenalRenderer.renderShowcase(byId('cue-inspect-canvas'),cue.id);
  }

  function renderCues() {
    sticks.replaceChildren();
    for(const cue of cues) {
      const has=d.unlockedCues.includes(cue.id);
      if (owned.checked && !has) continue;
      const eq=d.equippedCue===cue.id;
      const card=document.createElement('article');
      card.className='cue-card'+(eq?' equipped':'');
      card.innerHTML=`<div class="cue-card-head">
        <div><strong class="cue-name">${cue.name}</strong><small>${cue.tier} · ${has?'En propiedad':cue.price+' monedas'}</small></div>
        <button class="btn-primary" data-cue="${cue.id}">${label(cue,eq,has)}</button></div>
        <button class="cue-stage-wrap" data-inspect-cue="${cue.id}" aria-label="Ampliar ${cue.name}">
        <canvas class="cue-stage-canvas"></canvas><span class="cue-stage-hint">Ampliar</span></button>`;
      const btn=card.querySelector('[data-cue]');
      btn.disabled=eq || (!has && d.coins<cue.price);
      btn.onclick=()=>choose('cue',cue);
      card.querySelector('[data-inspect-cue]').onclick=()=>inspect(cue);
      sticks.append(card);
      defer(card.querySelector('canvas'),'cue',cue.id);
    }
  }

  function render() {
    visible.disconnect();
    pending.clear();
    byId('shop-coins').textContent=d.coins;
    byId('shop-gems').textContent=d.gems;
    shop.querySelectorAll('[data-section]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.section===section)));
    owned.parentElement.hidden=section==='custom';
    grid.hidden=section!=='table';
    sticks.hidden=section!=='cue';
    byId('workshop').hidden=section!=='custom';
    preview.hidden=section==='cue';
    if(section==='cue') return renderCues();
    if(section==='table') renderTables();
    else {
      swatches('shop-felts',CONFIG.shop.felts,'equippedFelt','felt');
      swatches('shop-woods',CONFIG.shop.woods,'equippedWood','wood');
    }
    showTable(tables.find(t=>t.id===d.equippedTable));
  }

  byId('btn-inspect-equip').onclick=()=>choose('cue',inspected);
  for(const [key,step] of [['prev',-1],['next',1]]) {
    byId('btn-inspect-'+key).onclick=()=>inspect(cues[(cues.indexOf(inspected)+step+cues.length)%cues.length]);
  }
  byId('btn-close-inspect').onclick=()=>byId('cue-inspect-modal').classList.add('hidden');
  byId('cue-inspect-modal').onclick=e=>{ if(e.target===e.currentTarget) byId('btn-close-inspect').click(); };
  owned.onchange=render;
  shop.querySelectorAll('[data-section]').forEach(btn=>{
    btn.onclick=()=>{ section=btn.dataset.section; render(); panel.scrollTop=0; };
  });
  return event=>{
    AudioEngine.playUiTick(700);
    section=event?.currentTarget?.id==='btn-top-cues'?'cue':'table';
    owned.checked=false;
    shop.classList.remove('hidden');
    render();
    panel.scrollTop=0;
  };
}
