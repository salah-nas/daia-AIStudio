import test from 'node:test';
import assert from 'node:assert/strict';
import { GameEngine as G } from '../src/game/match.js';

const s=G.state;
function setup(phase){
  G.startMatch('local2p','medium');
  s.isBreakShot=phase==='break';
  s.phase='AIM';
  if(['eight','last'].includes(phase)){
    s.players[1].group='solids';
    s.players[2].group='stripes';
    s.tableOpen=false;
    for(const b of s.balls) if(b.id>0 && b.id<8 && !(phase==='last'&&b.id===7)) b.pocketed=true;
  }
}
function settle(first,...ids){
  G.executeShot(.4);
  s.shotEvents.firstHitBallId=first;
  for(const ballId of ids){
    s.balls.find(b=>b.id===ballId).pocketed=true;
    s.shotEvents.pocketed.push({ballId,pocketId:3});
  }
  G.evaluateTurnEnd();
}
test('Saque legal con bola deja mesa abierta',()=>{
 setup('break');settle(2,2);
 assert.ok(s.tableOpen && s.currentPlayer===1 && s.phase==='AIM');
});
test('Saque ilegal y repetición',()=>{
 setup('break');settle(3);
 assert.equal(s.phase,'CHOICE');
 G.resolveChoice('rerack');
 assert.ok(s.isBreakShot && s.currentPlayer===2);
});
test('8 y blanca en saque ofrecen reposición tras la línea al rival',()=>{
 setup('break');settle(3,8,0);
 assert.equal(s.phase,'CHOICE');
 G.resolveChoice('accept');
 assert.ok(s.kitchenOnly && s.currentPlayer===2 && s.phase==='BALL_IN_HAND');
 assert.ok(!s.balls.some(b=>b.pocketed));
});
test('Asignación de rayadas y lisas',()=>{
 setup('open');settle(10,10);
 assert.deepEqual([s.players[1].group,s.players[2].group],['stripes','solids']);
});
test('La última lisa no provoca falta',()=>{
 setup('last');settle(7,7);
 assert.ok(G.isPlayerOnEightBall(1) && s.currentPlayer===1 && !s.players[1].fouls);
});
test('No se puede liquidar grupo y 8 en un tiro',()=>{
 setup('last');settle(7,7,8);
 assert.equal(s.winner,2);
});
for (const call of [null,1,3]) test('Bola 8 en tronera 3, declaración '+call,()=>{
 setup('eight');s.declaredPocket=call;settle(8,8);
 assert.equal(s.winner,call===3?1:2);
});
test('Primer contacto rival, ausencia de banda o blanca otorgan bola en mano',()=>{
 for (const events of [[11,11],[7],[7,0]]){
   setup('last');settle(...events);
   assert.ok(s.currentPlayer===2 && s.phase==='BALL_IN_HAND');
 }
});
test('Tiempo de saque y restricción de colocación',()=>{
 setup('break');G.handleTimeout();
 assert.ok(s.currentPlayer===2 && s.kitchenOnly && !G.isValidCuePlacement(18,18,true));
});
