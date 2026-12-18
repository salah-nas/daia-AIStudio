import test from 'node:test';
import assert from 'node:assert/strict';
import {Physics} from '../src/physics/world.js';
import {createTurn} from '../experiments/turn.js';

function setup(onEight=false) {
  const balls=[Physics.createBall(0,200,250),Physics.createBall(8,400,250)];
  return {balls,actor:"local-a",turn:32,deadline:5000,onEight};
}
const intent={turn:32,angle:0,power:.6,spinX:0,spinY:0,pocket:null};

test('Turno aislado rechaza actor incorrecto, caducidad, número, saldo, resultado y entradas fuera de rango',()=>{
  const accept=createTurn(setup());
  assert.equal(accept('local-b',1000,intent).accepted,false);
  assert.equal(accept('local-a',5000,intent).accepted,false);
  for (const patch of [{turn:33},{coins:1},{winner:1},{balls:[]},{power:Infinity},{angle:NaN},
    {angle:4},{power:.01},{power:1.01},{spinX:.7,spinY:-.7},{spinY:'0'},{pocket:1}]) {
    assert.equal(accept('local-a',1000,{...intent,...patch}).accepted,false);
  }
  assert.equal(accept('local-a',1000,intent).accepted,true);
  assert.equal(accept('local-a',1001,intent).accepted,false);
});

test('El árbitro calcula el contacto, exige declaración y separa el estado aportado del resultado',()=>{
  const initial=setup(true);
  const accept=createTurn(initial);
  assert.equal(accept('local-a',2000,intent).accepted,false);
  assert.equal(accept('local-a',2000,{...intent,pocket:6}).accepted,false);
  const call={...intent,pocket:2};
  const result=accept('local-a',2000,call);
  assert.equal(result.events.firstHitBallId,8);
  assert.ok(result.ticks>0 && result.balls.every(b=>b.vx===0 && b.vy===0));
  assert.deepEqual(initial,setup(true));
  assert.deepEqual(result,createTurn(setup(true))('local-a',2000,call));
});
