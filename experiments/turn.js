// Isolated one-shot experiment. No network, UI import, profile or persistence.
// The caller owns the trusted state, identity and clock. Only "intent" is untrusted.
import { Physics } from "../src/physics/world.js";

const fields = ["turn","angle","power","spinX","spinY","pocket"];

export function createTurn({balls,actor,turn,deadline,onEight}) {
  if (!Number.isSafeInteger(turn) || turn<1 || !Number.isFinite(deadline) ||
      !actor || typeof onEight!=="boolean" || balls[0]?.id!==0 || balls[0].pocketed ||
      balls.some(b=>b.pocketing || b.vx!==0 || b.vy!==0 || !Number.isFinite(b.x) || !Number.isFinite(b.y)))
    throw new Error("Estado de turno inválido");
  const initial = structuredClone(balls);
  let consumed=false;
  return function accept(identity,now,intent) {
    if (identity!==actor || consumed || !Number.isFinite(now) || now>=deadline)
      return {accepted:false};
    if (!intent || typeof intent!=="object" || Array.isArray(intent) ||
        Object.keys(intent).length!==fields.length || !fields.every(k=>Object.hasOwn(intent,k)))
      return {accepted:false};
    const {angle,power,spinX,spinY,pocket}=intent;
    if (intent.turn!==turn || ![angle,power,spinX,spinY].every(Number.isFinite) ||
        Math.abs(angle)>Math.PI || power<.05 || power>1 || Math.hypot(spinX,spinY)>.840001 ||
        (onEight ? !Number.isInteger(pocket) || pocket<0 || pocket>5 : pocket!==null))
      return {accepted:false};

    const next=structuredClone(initial);
    const events=Physics.events();
    Physics.strike(next[0],angle,power,spinX,spinY);
    for(let ticks=1;ticks<=1200;ticks++) {
      if (!Physics.step(next,events)) {
        consumed=true;
        return {accepted:true,turn,pocket,ticks,balls:next,events};
      }
    }
    throw new Error("Simulación sin resolver");
  };
}
