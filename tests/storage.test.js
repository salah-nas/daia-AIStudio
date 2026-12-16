import test from 'node:test';
import assert from 'node:assert/strict';
import { Storage as S } from '../src/storage/profile.js';

test('Perfil inicial sin resultados ficticios', ()=>{
 const p=S.normalize(null);
 assert.deepEqual([p.level,p.wins,p.played,p.challengeBest,p.seasonXp],[1,0,0,0,0]);
});
test('Migración preserva saldo, nivel y taco adquirido',()=>{
 const p=S.normalize({coins:450,gems:10,level:14,wins:25,equippedCue:'archangel',unlockedCues:['archangel','archangel','inexistente']});
 assert.equal(p.equippedCue,'archangel');
 assert.equal(p.unlockedCues.length,2);
 assert.deepEqual([p.coins,p.gems,p.level,p.legacyWins],[450,10,14,25]);
 assert.deepEqual(S.normalize(p),p);
});
test('No se aceptan cantidades sin límite, texto arbitrario ni objetos falsos',()=>{
 const p=S.normalize({level:-5,xp:Infinity,quality:'constructor',coins:-1,chests:[{status:'ready',city:'<img>',tier:'<div>'}],history:[null]});
 assert.deepEqual([p.level,p.xp,p.quality,p.coins,p.chests[0].city,p.history.length],[1,0,'high',0,'Madrid',0]);
});
test('Recompensa diaria una sola vez',()=>{
 assert.ok(S.claimDaily());
 assert.equal(S.claimDaily(),false);
});
