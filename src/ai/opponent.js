import { CONFIG } from "../config.js";
import { Physics } from "../physics/world.js";
import { GameEngine } from "../game/match.js";

export const AI = (() => {
  const R = CONFIG.physics.ballRadius;
  let thinkElapsedMs = 0;
  let plannedShot = null;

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

  function evaluateShots() {
    const st = GameEngine.state;
    const cue = st.balls[0];
    const candidates = getCandidateBalls();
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
        if (!isPathClear(st.balls, cue.x, cue.y, ghostX, ghostY, [0, target.id])) continue;
        if (!isPathClear(st.balls, target.x, target.y, pk.x, pk.y, [0, target.id])) continue;

        const score = (cutCos * 140) - (distCueToGhost * 0.08) - (distToPocket * 0.11);
        const power = Math.min(0.84, Math.max(0.32, (distCueToGhost + distToPocket) / 1150 + (1 - cutCos) * 0.22));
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

  function update(dtMs) {
    const st = GameEngine.state;
    if (st.phase !== "AI_THINKING") { thinkElapsedMs = 0; plannedShot = null; return; }
    const cfg = CONFIG.ai.difficulties[st.difficulty];
    if (!plannedShot) {
      if (st.isBreakShot) {
        plannedShot = {
          angle: (Math.random() - 0.5) * 0.04,
          power: 0.96
        };
      } else {
        const shots = evaluateShots();
        if (shots.length > 0) {
          const idx = Math.floor(Math.random() * Math.min(cfg.pickTopN, shots.length));
          const chosen = shots[idx];
          if (GameEngine.isPlayerOnEightBall(2)) st.declaredPocket = chosen.pocketId;
          plannedShot = {
            angle: chosen.angle + (Math.random() * 2 - 1) * cfg.angleJitter,
            power: Math.min(0.92, Math.max(0.28, chosen.power + (Math.random() * 2 - 1) * cfg.powerJitter))
          };
        } else {
          const legal = getCandidateBalls();
          const cue = st.balls[0];
          if (legal.length > 0) {
            const t = legal[Math.floor(Math.random() * legal.length)];
            if (GameEngine.isPlayerOnEightBall(2)) st.declaredPocket = Math.floor(Math.random() * 6);
            plannedShot = {
              angle: Math.atan2(t.y - cue.y, t.x - cue.x) + (Math.random() * 2 - 1) * cfg.angleJitter * 1.4,
              power: 0.56
            };
          } else {
            plannedShot = { angle: 0, power: 0.5 };
          }
        }
      }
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

  function reset() { plannedShot = null; thinkElapsedMs = 0; }

  return { reset, update, placeCueBall, evaluateShots };
})();
