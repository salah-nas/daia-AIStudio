import test from 'node:test';
import assert from 'node:assert/strict';
import { Storage } from '../src/storage/profile.js';
import { tables, equip } from '../src/catalog.js';
import { CONFIG } from '../src/config.js';

test('Cada mesa tiene una combinación válida, todos los artículos se conservan al recargar',()=>{
  for (const [kind,list,key] of [['table',tables,'equippedTable'],['cue',CONFIG.shop.cues,'equippedCue']]) {
    const d = Storage.normalize(null);
    d.coins=10000;
    assert.equal(new Set(list.map(item=>item.id)).size,list.length);
    for(const item of list) {
      assert.ok(Number.isSafeInteger(item.price) && item.price>=0);
      assert.ok(equip(d,kind,item.id,true));
      const saved = Storage.normalize(d);
      assert.equal(saved[key],item.id);
      if(kind==='table') assert.deepEqual([saved.equippedFelt,saved.equippedWood],[item.felt,item.wood]);
      const coins = saved.coins;
      assert.ok(equip(saved,kind,item.id,true));
      assert.equal(saved.coins,coins);
    }
  }
});
test('Compra solo con confirmación, fondos y artículo válidos',()=>{
  const d=Storage.normalize(null);
  for (const args of [['cue','nova'],['table','royal'],['table','dragon',true],['other','nova',true],['cue','missing',true]]) {
    assert.equal(equip(d,...args),false);
    assert.deepEqual(d,Storage.normalize(null));
  }
  assert.ok(equip(d,'table','royal',true));
  assert.equal(d.coins,150);
  assert.equal(equip(d,'cue','nova',true),false);
  assert.equal(d.equippedCue,'dragon_inferno');
});
test('Se conservan los acabados del taller sin conceder una mesa de pago',()=>{
  const p=Storage.normalize({equippedFelt:'sapphire',equippedWood:'walnut',equippedTable:'royal'});
  assert.equal(p.equippedTable,null);
  assert.equal(p.equippedWood,'walnut');
  assert.equal(Storage.normalize({...p,equippedFelt:'emerald'}).equippedTable,null);
});
