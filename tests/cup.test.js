import test from 'node:test';
import assert from 'node:assert/strict';
import {stages, cupResult} from '../src/game/cup.js';
import {CONFIG} from '../src/config.js';

test('La copa requiere tres victorias, solo la final entrega trofeo y perder reinicia',()=>{
  let round=0;
  for (const id of ['medium','hard','expert']) {
    assert.equal(stages[round],id);
    assert.ok(CONFIG.ai.difficulties[id]);
    const loss=cupResult(round,2);
    assert.ok(!loss.champion && !loss.next);
    const win=cupResult(round,1);
    assert.equal(win.champion,round===2);
    round=win.next;
  }
  assert.equal(round,0);
  assert.throws(()=>cupResult(0,null));
  assert.throws(()=>cupResult(3,1));
});
