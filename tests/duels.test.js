import {test} from 'node:test';
import assert from 'node:assert/strict';
import { AI } from '../src/ai/opponent.js';
import { GameEngine as match } from '../src/game/match.js';
import { Physics } from '../src/physics/world.js';
import { CONFIG } from '../src/config.js';

// Drive J1 with a fixed policy. J2 plays through its regular thinking state.
// Only the test controls randomness. No contacts or results are injected.
for (const [seed,level] of Object.keys(CONFIG.ai.difficulties).entries()) {
  test('Duelo completo con saque y resolución física frente al nivel '+level,t=>{
    let n=seed+12345;
    t.mock.method(Math,'random',()=>{
      n=(Math.imul(1664525,n)+1013904223)>>>0;
      return n/4294967296;
    });
    match.startMatch('ai',level);
    const st=match.state;
    let turns=0, aiShots=0;
    while (st.phase!=='GAME_OVER' && turns<100) {
      if (st.phase==='CHOICE') match.resolveChoice('accept');
      if (st.phase==='AI_THINKING') {
        aiShots++;
        assert.equal(st.currentPlayer,2);
        for(let i=0;i<220 && st.phase==='AI_THINKING';i++) AI.update(1000/60);
      } else {
        assert.equal(st.currentPlayer,1);
        const cue=st.balls[0];
        if (st.phase==='BALL_IN_HAND') {
          assert.ok(match.isValidCuePlacement(cue.x,cue.y,st.kitchenOnly));
          st.phase='AIM';
        }
        assert.equal(st.phase,'AIM');
        const targets=st.balls.filter(b=>!b.pocketed && match.isLegalTarget(1,b.id));
        const shot=st.isBreakShot ? {angle:0,power:.97} :
          AI.evaluateShots(st.balls,targets)[0] ?? AI.safety(st.balls,targets,true);
        st.aimAngle=shot?.angle ?? Math.atan2(targets[0].y-cue.y,targets[0].x-cue.x);
        if (match.isPlayerOnEightBall(1)) st.declaredPocket=shot?.pocketId ?? 0;
        match.executeShot(shot?.power ?? .6);
      }
      assert.equal(st.phase,'SIMULATING');
      let ticks=0;
      while(Physics.step(st.balls,st.shotEvents)) assert.ok(++ticks<1200,'Tiro sin detenerse');
      assert.ok(st.balls.every(b=>Number.isFinite(b.x) && Number.isFinite(b.y)));
      match.evaluateTurnEnd();
      turns++;
    }
    t.diagnostic(level+' · '+turns+' tiros, '+aiShots+' de IA · '+st.endReason);
    assert.ok(aiShots>0);
    assert.equal(st.phase,'GAME_OVER');
    assert.ok([1,2].includes(st.winner) && st.endReason.length);
  });
}
