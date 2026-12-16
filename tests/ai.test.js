import { AI } from '../src/ai/opponent.js';
import { GameEngine as G } from '../src/game/match.js';
import { Physics as P } from '../src/physics/world.js';
import test from 'node:test';
import assert from 'node:assert/strict';

for(const level of ['easy','medium','hard','expert']) test('IA '+level+' declara la 8 y usa un tiro físico',()=>{
  G.startMatch('ai',level);
  const s=G.state;
  s.players[2].group='solids';
  Object.assign(s,{currentPlayer:2,phase:'AI_THINKING',isBreakShot:false,tableOpen:false,
    balls:[P.createBall(0,500,310),P.createBall(8,500,180)]});
  const initial=structuredClone(s.balls);
  for(let n=0;n<200 && s.phase==='AI_THINKING';n++){
    assert.deepEqual(s.balls,initial);
    AI.update(1000/60);
  }
  assert.equal(s.phase,'SIMULATING');
  assert.equal(s.declaredPocket,1);
  assert.ok(s.balls[0].vy<0 && s.balls[0].vy>=-36);
  if(level==='expert'){
    for(let i=0;i<500 && P.step(s.balls,s.shotEvents);i++) assert.ok(i<499);
    G.evaluateTurnEnd();
    assert.equal(s.winner,2);
  }
});
test('Si la línea está bloqueada, busca una banda',()=>{
  const balls=[P.createBall(0,250,250),P.createBall(9,400,250),P.createBall(1,550,250)];
  assert.equal(AI.safety(balls,[balls[2]],false),undefined);
  assert.equal(AI.safety(balls,[balls[2]],true)?.targetId,1);
});
