import { CONFIG } from "../config.js";
import { Physics } from "../physics/world.js";
import { GameEngine } from "../game/match.js";

export const AI = (() => {
  const R = CONFIG.physics.ballRadius;
  let thinkElapsedMs = 0;
  let plannedShot = null;
  let search = null;

  function isPathClear(balls, x1, y1, x2, y2, ignoreIds) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 1) return true;
    const ux = dx / len;
    const uy = dy / len;
    for (const b of balls) {
      if (b.pocketed || ignoreIds.includes(b.id)) continue;
      const px = b.x - x1;
      const py = b.y - y1;
      const proj = px * ux + py * uy;
      if (proj <= 0 || proj >= len) continue;
      const perpSq = px * px + py * py - proj * proj;
      if (perpSq < (R * 2.02) * (R * 2.02)) return false;
    }
    return true;
  }

  function getCandidateBalls() {
    const st = GameEngine.state;
    return st.balls.filter(b => !b.pocketed && GameEngine.isLegalTarget(2, b.id));
  }

  function evaluateShots(balls = GameEngine.state.balls, candidates = getCandidateBalls()) {
    const cue = balls[0];
    const shots = [];
    for (const target of candidates) {
      for (const pk of Physics.pockets) {
        const pDx = pk.x - target.x;
        const pDy = pk.y - target.y;
        const distToPocket = Math.hypot(pDx, pDy);
        if (distToPocket < 1) continue;
        const pUx = pDx / distToPocket;
        const pUy = pDy / distToPocket;

        const ghostX = target.x - pUx * (R * 2);
        const ghostY = target.y - pUy * (R * 2);
        if (ghostX < R || ghostX > CONFIG.table.width - R || ghostY < R || ghostY > CONFIG.table.height - R) continue;

        const cDx = ghostX - cue.x;
        const cDy = ghostY - cue.y;
        const distCueToGhost = Math.hypot(cDx, cDy);
        if (distCueToGhost < 1) continue;
        const cUx = cDx / distCueToGhost;
        const cUy = cDy / distCueToGhost;

        const cutCos = cUx * pUx + cUy * pUy;
        if (cutCos < 0.16) continue;
        if (!isPathClear(balls, cue.x, cue.y, ghostX, ghostY, [0, target.id])) continue;
        if (!isPathClear(balls, target.x, target.y, pk.x, pk.y, [0, target.id])) continue;

        const aim = Math.atan2(cDy,cDx);
        if (Physics.traceAimRay(balls,cue.x,cue.y,aim).hitBall !== target) continue;
        const score = (cutCos * 140) - (distCueToGhost * 0.08) - (distToPocket * 0.11);
        // v² = 2 a d, ajustando la transferencia normal al ángulo de corte.
        const speed = 1.5 + Math.sqrt(2 * CONFIG.physics.rollingFriction *
          (distCueToGhost + (distToPocket + 45) / (.975 * cutCos)**2));
        const power = Math.min(.9, Math.max(.28, ((speed-1.5)/34.5)**(1/CONFIG.physics.powerCurveExp)));
        shots.push({ angle: Math.atan2(cDy, cDx), power, score, pocketId: pk.id, targetId: target.id });
      }
    }
    shots.sort((a, b) => b.score - a.score);
    return shots;
  }

  function placeCueBall(kitchenOnly = false) {
    const st = GameEngine.state;
    const cue = st.balls[0];
    const candidates = getCandidateBalls();
    let bestPos = GameEngine.findSafeCuePlacement(kitchenOnly);
    let bestScore = -Infinity;
    for (const target of candidates) {
      for (const pk of Physics.pockets) {
        const dx = pk.x - target.x;
        const dy = pk.y - target.y;
        const len = Math.hypot(dx, dy) || 1;
        const candX = target.x - (dx / len) * 140;
        const candY = target.y - (dy / len) * 140;
        if (GameEngine.isValidCuePlacement(candX, candY, kitchenOnly) &&
            isPathClear(st.balls, candX, candY, target.x, target.y, [0, target.id]) &&
            isPathClear(st.balls, target.x, target.y, pk.x, pk.y, [0, target.id])) {
          const score = 500 - len;
          if (score > bestScore) { bestScore = score; bestPos = { x: candX, y: candY }; }
        }
      }
    }
    cue.pocketed = false;
    cue.pocketing = false;
    cue.x = bestPos.x;
    cue.y = bestPos.y;
  }

  // Primer contacto legal directo o de una banda, sin mover el estado de juego.
  function safety(balls, targets, allowRail) {
    const cue = balls[0];
    const options = [];
    for (const t of targets) {
      const mirrors = [[t.x,t.y]];
      // El rebote pierde velocidad normal, por eso la imagen se aleja de la banda.
      const mirror = (value,rail) => rail+(rail-value)/CONFIG.physics.restitutionCushion;
      if (allowRail) mirrors.push([mirror(t.x,R),t.y],[mirror(t.x,CONFIG.table.width-R),t.y],
        [t.x,mirror(t.y,R)],[t.x,mirror(t.y,CONFIG.table.height-R)]);
      for (const [x,y] of mirrors) {
        const angle = Math.atan2(y-cue.y,x-cue.x);
        const ray = Physics.traceAimRay(balls,cue.x,cue.y,angle);
        let hit = ray, distance = ray.dist;
        if (allowRail && ray.hitType === "cushion") {
          const n = ray.hitNormal;
          const impulse = (1+CONFIG.physics.restitutionCushion)*(ray.dirX*n.x+ray.dirY*n.y);
          const outgoing = Math.atan2(ray.dirY-impulse*n.y,ray.dirX-impulse*n.x);
          hit = Physics.traceAimRay(balls,ray.ghostX+n.x*.1,ray.ghostY+n.y*.1,outgoing);
          distance += hit.dist / CONFIG.physics.restitutionCushion**2;
        }
        if (hit.hitBall !== t) continue;
        const pockets = Physics.pockets.map(p=>({p,dist:Math.hypot(p.x-t.x,p.y-t.y)}));
        const nearest = pockets.sort((a,b)=>a.dist-b.dist)[0];
        options.push({angle, distance, targetId:t.id, pocketId:nearest.p.id,
          power:Math.min(.85,.38+distance/3000)});
      }
    }
    return options.sort((a,b)=>a.distance-b.distance)[0];
  }

  // Experto: repartir la búsqueda entre ticks. Simular hasta tres tiros candidatos
  // y valorar la siguiente oportunidad desde la posición final de la blanca.
  function* lookAhead(st,shots) {
    let best = shots[0], bestScore = -Infinity;
    for (const shot of shots.slice(0,3)) {
      const balls = structuredClone(st.balls);
      const events = Physics.events();
      Physics.strike(balls[0],shot.angle,shot.power);
      let moving = true;
      for (let tick=0; moving && tick<480; tick++) {
        moving = Physics.step(balls,events);
        if (tick%20===19) yield;
      }
      if (moving || balls[0].pocketed || events.ballsOffTable.length ||
          events.firstHitBallId !== shot.targetId || (shot.targetId!==8 && balls.some(b=>b.id===8 && b.pocketed))) continue;
      const success = events.pocketed.some(e=>e.ballId===shot.targetId && e.pocketId===shot.pocketId);
      const group = GameEngine.getGroupOfBall(shot.targetId);
      let next = balls.filter(b=>!b.pocketed && GameEngine.getGroupOfBall(b.id)===group);
      if (!next.length) next = balls.filter(b=>!b.pocketed && b.id===8);
      const follow = success ? evaluateShots(balls,next)[0] : null;
      const score = shot.score + (success ? 240 : 0) + (follow ? 30+follow.score*.4 : 0);
      if (score>bestScore) { best=shot; bestScore=score; }
    }
    return best;
  }

  function select(shot,cfg) {
    if (GameEngine.isPlayerOnEightBall(2)) GameEngine.state.declaredPocket = shot.pocketId;
    plannedShot = {
      angle:shot.angle+(Math.random()*2-1)*cfg.angleJitter,
      power:Math.min(.92,Math.max(.25,shot.power+(Math.random()*2-1)*cfg.powerJitter))
    };
  }

  function update(dtMs) {
    const st = GameEngine.state;
    if (st.phase !== "AI_THINKING") { thinkElapsedMs = 0; plannedShot = null; return; }
    const cfg = CONFIG.ai.difficulties[st.difficulty];
    if (!plannedShot && !search) {
      if (st.isBreakShot) {
        plannedShot = { angle:(Math.random()-.5)*.04, power:.96 };
      } else {
        const shots = evaluateShots();
        if (shots.length && st.difficulty === "expert") {
          search = lookAhead(st,shots);
        } else if (shots.length) {
          select(shots[Math.floor(Math.random()*Math.min(cfg.pickTopN,shots.length))],cfg);
        } else {
          const targets = getCandidateBalls();
          const t = targets[0], cue = st.balls[0];
          const defense = safety(st.balls,targets,["hard","expert"].includes(st.difficulty));
          select(defense ?? {angle:t ? Math.atan2(t.y-cue.y,t.x-cue.x) : 0,power:.56,pocketId:0},cfg);
        }
      }
    }
    if (search) {
      const result = search.next();
      if (!result.done) return;
      select(result.value,cfg);
      search = null;
    }

    thinkElapsedMs += dtMs;
    let diff = plannedShot.angle - st.aimAngle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    st.aimAngle += diff * 0.16;

    const readyRatio = Math.min(1, thinkElapsedMs / CONFIG.ai.thinkTimeMs);
    st.cuePullVisual = readyRatio > 0.45 ? ((readyRatio - 0.45) / 0.55) * plannedShot.power : 0;

    if (thinkElapsedMs >= CONFIG.ai.thinkTimeMs + 280) {
      st.aimAngle = plannedShot.angle;
      st.spinX = 0;
      st.spinY = 0;
      const pwr = plannedShot.power;
      thinkElapsedMs = 0;
      plannedShot = null;
      GameEngine.executeShot(pwr);
    }
  }

  function reset() { search = null; plannedShot = null; thinkElapsedMs = 0; }

  return { safety, reset, update, placeCueBall, evaluateShots };
})();
