import test from 'node:test';
import assert from 'node:assert/strict';
import { Physics as P } from '../src/physics/world.js';
import { GameEngine as G } from '../src/game/match.js';

const ball = P.createBall;
const speed = b => Math.hypot(b.vx,b.vy);
function stopped(balls, events, hz = 60) {
  let carry = 0;
  for (let frame=0;frame<15*hz;frame++) {
    carry += 60;
    while (carry>=hz) {
      carry -= hz;
      if (!P.step(balls,events)) return;
    }
  }
  assert.fail('Simulación no se detuvo en 15 segundos');
}

for (const offset of [0,12]) test('Contacto y momento con desviación '+offset, () => {
  const balls=[ball(0,200,200),ball(1,230,200+offset)];
  balls[0].vx=12;
  P.step(balls);
  const [a,b]=balls;
  assert.ok(b.vx>0 && (offset===0 ? b.vy===0 : b.vy>0));
  assert.ok(Math.abs(a.vx+b.vx-12)<.3 && Math.abs(a.vy+b.vy)<.2);
  assert.ok(speed(a)**2+speed(b)**2 < 144);
  assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>=27);
});

test('Saque máximo, contactos múltiples, parada y reproducibilidad a 30/60/144 Hz',()=>{
  G.startMatch('local2p','hard');
  G.state.phase='AIM';
  G.executeShot(1);
  assert.equal(speed(G.state.balls[0]),36);
  const initial=structuredClone(G.state);
  let reference;
  for(const hz of [30,60,144]){
    const {balls,shotEvents}=structuredClone(initial);
    stopped(balls,shotEvents,hz);
    assert.equal(shotEvents.firstHitBallId,initial.balls[1].id);
    assert.ok(shotEvents.cushionHits>=4);
    for(const a of balls.filter(b=>!b.pocketed)){
      assert.equal(speed(a),0);
      for(const b of balls) if(b!==a&&!b.pocketed) assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>26.99);
    }
    if(reference) assert.deepEqual(balls,reference);
    reference=balls;
  }
});

test('Toque suave y pérdida de velocidad por rodadura',()=>{
  const b=ball(0,200,100);
  b.vx=1.5;
  P.step([b]);
  assert.ok(Math.abs(b.vx-1.43)<1e-8);
  stopped([b]);
  assert.ok(b.x>210 && b.x<220);
});
test('Banda con y sin efecto lateral',()=>{
  for(const spin of [-4,0,4]){
    const b=ball(0,200,16);
    b.vy=-6;
    b.spinSide=spin;
    P.step([b]);
    assert.ok(b.vy>0 && b.vy<6);
    assert.equal(Math.sign(b.vx),Math.sign(spin));
  }
});
test('Retroceso y corrido tras el primer contacto',()=>{
  for(const sign of [-1,1]){
    const balls=[ball(0,200,200),ball(1,230,200)];
    balls[0].vx=10;
    balls[0].spinTop=sign*4;
    const ev={firstHitBallId:null};
    for(let i=0;i<3;i++) P.step(balls,ev);
    assert.equal(Math.sign(balls[0].vx),sign);
  }
});
test('La última bola termina de caer aunque el resto esté parado',()=>{
 const b=ball(2,500,18);
 b.vy=-4;
 const ev={pocketed:[]};
 stopped([b],ev);
 assert.ok(b.pocketed && !b.pocketing);
 assert.deepEqual(ev.pocketed,[{ballId:2,pocketId:1}]);
});
test('Guía distingue banda, tronera y bola congelada',()=>{
 assert.equal(P.traceAimRay([],500,200,-Math.PI/2).hitType,'pocket');
 assert.equal(P.traceAimRay([],400,200,-Math.PI/2).ghostY,13.5);
 assert.equal(P.traceAimRay([ball(1,227,200)],200,200,0).hitType,'ball');
});
test('Centros coincidentes se separan sin NaN',()=>{
 const a=ball(0,200,200), b=ball(2,200,200);
 P.step([a,b]);
 assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>=27);
});
