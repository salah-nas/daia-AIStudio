import { CONFIG } from "../config.js";

export const Physics = (() => {
  const T = CONFIG.table;
  const P = CONFIG.physics;

  const pockets = [
    { id: 0, name: "Sup. Izquierda", x: 3,           y: 3,            r: T.cornerPocketRadius },
    { id: 1, name: "Sup. Centro",    x: T.width / 2, y: -5,           r: T.sidePocketRadius },
    { id: 2, name: "Sup. Derecha",   x: T.width - 3, y: 3,            r: T.cornerPocketRadius },
    { id: 3, name: "Inf. Izquierda", x: 3,           y: T.height - 3, r: T.cornerPocketRadius },
    { id: 4, name: "Inf. Centro",    x: T.width / 2, y: T.height + 5, r: T.sidePocketRadius },
    { id: 5, name: "Inf. Derecha",   x: T.width - 3, y: T.height - 3, r: T.cornerPocketRadius }
  ];

  // Segmentos reales de las narices de las bandas con aperturas precisas de tronera
  const cushionSegments = [
    { x1: 18, y1: -18, x2: 36, y2: 0 },
    { x1: 36, y1: 0,   x2: 472, y2: 0 },
    { x1: 472, y1: 0,  x2: 481, y2: -22 },
    { x1: 519, y1: -22, x2: 528, y2: 0 },
    { x1: 528, y1: 0,   x2: 964, y2: 0 },
    { x1: 964, y1: 0,   x2: 982, y2: -18 },
    { x1: 18, y1: T.height + 18,  x2: 36, y2: T.height },
    { x1: 36, y1: T.height,       x2: 472, y2: T.height },
    { x1: 472, y1: T.height,      x2: 481, y2: T.height + 22 },
    { x1: 519, y1: T.height + 22, x2: 528, y2: T.height },
    { x1: 528, y1: T.height,      x2: 964, y2: T.height },
    { x1: 964, y1: T.height,      x2: 982, y2: T.height + 18 },
    { x1: -18, y1: 18, x2: 0, y2: 36 },
    { x1: 0, y1: 36,   x2: 0, y2: 464 },
    { x1: 0, y1: 464,  x2: -18, y2: 482 },
    { x1: T.width + 18, y1: 18,  x2: T.width, y2: 36 },
    { x1: T.width, y1: 36,       x2: T.width, y2: 464 },
    { x1: T.width, y1: 464,      x2: T.width + 18, y2: 482 }
  ];

  function createBall(id, x, y) {
    return {
      id, x, y, vx: 0, vy: 0,
      pocketed: false, pocketing: false, pocketAnim: null,
      spinTop: 0, spinSide: 0, spinFollowImpulse: 0,
      slideTicks: 0,
      shotDirX: 1, shotDirY: 0, firstHitDone: false,
      rotU: { x: 0, y: 0, z: 1 },
      rotV: { x: 0, y: -1, z: 0 }
    };
  }

  function rotateVecAroundAxis(v, ax, ay, angle) {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const dot = v.x * ax + v.y * ay;
    const kx = ay * v.z;
    const ky = -ax * v.z;
    const kz = ax * v.y - ay * v.x;
    return {
      x: v.x * c + kx * s + ax * dot * (1 - c),
      y: v.y * c + ky * s + ay * dot * (1 - c),
      z: v.z * c + kz * s
    };
  }

  function updateBallRotation(ball, dx, dy) {
    const dist = Math.hypot(dx, dy);
    if (dist < 0.0001) return;
    const ax = -dy / dist;
    const ay = dx / dist;
    const angle = dist / P.ballRadius;
    ball.rotU = rotateVecAroundAxis(ball.rotU, ax, ay, angle);
    ball.rotV = rotateVecAroundAxis(ball.rotV, ax, ay, angle);
    const lu = Math.hypot(ball.rotU.x, ball.rotU.y, ball.rotU.z) || 1;
    ball.rotU.x /= lu; ball.rotU.y /= lu; ball.rotU.z /= lu;
    const dotUV = ball.rotU.x * ball.rotV.x + ball.rotU.y * ball.rotV.y + ball.rotU.z * ball.rotV.z;
    ball.rotV.x -= dotUV * ball.rotU.x;
    ball.rotV.y -= dotUV * ball.rotU.y;
    ball.rotV.z -= dotUV * ball.rotU.z;
    const lv = Math.hypot(ball.rotV.x, ball.rotV.y, ball.rotV.z) || 1;
    ball.rotV.x /= lv; ball.rotV.y /= lv; ball.rotV.z /= lv;
  }

  function closestPointOnSegment(px, py, x1, y1, x2, y2) {
    const vx = x2 - x1;
    const vy = y2 - y1;
    const lenSq = vx * vx + vy * vy;
    let t = 0;
    if (lenSq > 0) t = Math.max(0, Math.min(1, ((px - x1) * vx + (py - y1) * vy) / lenSq));
    return { x: x1 + vx * t, y: y1 + vy * t };
  }

  function strike(cue,angle,powerNorm,spinX=0,spinY=0) {
    const clamped = Math.max(0.05, Math.min(1, powerNorm));
    // Curva no lineal: máximo control en toques cortos, gran potencia al 100%
    const curved = Math.pow(clamped, P.powerCurveExp);
    const speed = P.minShotSpeed + curved * (P.maxShotSpeed - P.minShotSpeed);

    cue.vx = Math.cos(angle) * speed;
    cue.vy = Math.sin(angle) * speed;
    cue.shotDirX = Math.cos(angle);
    cue.shotDirY = Math.sin(angle);
    cue.firstHitDone = false;
    cue.slideTicks = Math.round(clamped * 28);
    cue.spinFollowImpulse = 0;
    cue.spinTop = -spinY * speed * P.spinTopBackFactor;
    cue.spinSide = spinX * speed;

    return clamped;
  }

  function events() {
    return {
      firstHitBallId: null,
      firstHitStep: 0,
      pocketed: [],
      cushionHits: 0,
      cushionAfterFirstHit: false,
      breakCushionBalls: new Set(),
      ballsOffTable: [],
      simTick: 0
    };
  }

  function step(balls, shotEvents, effects = null) {
    let anyMoving = false;
    const R = P.ballRadius;

    // Animación de caída en tronera y envío a bandeja lateral
    for (const b of balls) {
      if (b.pocketing && b.pocketAnim) {
        b.pocketAnim.t += 1 / 12;
        const k = Math.min(1, b.pocketAnim.t);
        b.x = b.pocketAnim.sx + (b.pocketAnim.px - b.pocketAnim.sx) * k;
        b.y = b.pocketAnim.sy + (b.pocketAnim.py - b.pocketAnim.sy) * k;
        if (b.pocketAnim.spinSpeed) {
          updateBallRotation(b, b.pocketAnim.spinSpeed * 0.4, b.pocketAnim.spinSpeed * 0.25);
        }
        if (k >= 1) {
          b.pocketing = false;
          b.pocketed = true;
          b.vx = 0;
          b.vy = 0;
          if (b.id !== 0) effects?.onTray(b.id);
        } else {
          anyMoving = true;
        }
      }
    }

    const active = balls.filter(b => !b.pocketed && !b.pocketing);
    let maxSpeed = 0;
    for (const b of active) {
      const sp = Math.hypot(b.vx, b.vy);
      if (sp > maxSpeed) maxSpeed = sp;
    }

    // Sub-stepping adaptativo proporcional a la velocidad máxima para evitar túneles a máx. potencia
    const subSteps = Math.min(
      P.maxSubSteps,
      Math.max(P.minSubSteps, Math.ceil(maxSpeed / (R * 0.12)))
    );
    const dtSub = 1 / subSteps;
    const minDist = R * 2;
    const minDistSq = minDist * minDist;

    for (let s = 0; s < subSteps; s++) {
      // 1. Integración de posición, spin y fricción diferenciada (deslizamiento vs rodadura)
      for (const b of active) {
        if (b.pocketing || b.pocketed) continue;
        if (b.id === 0 && Math.abs(b.spinFollowImpulse) > 0.005 && b.firstHitDone) {
          const apply = b.spinFollowImpulse * 0.24 * dtSub * 4;
          b.vx += b.shotDirX * apply;
          b.vy += b.shotDirY * apply;
          b.spinFollowImpulse -= apply;
        }

        const dx = b.vx * dtSub;
        const dy = b.vy * dtSub;
        b.x += dx;
        b.y += dy;
        updateBallRotation(b, dx, dy);

        const sp = Math.hypot(b.vx, b.vy);
        if (sp > 0) {
          let fric = P.rollingFriction;
          if (b.slideTicks > 0) {
            fric = P.slidingFriction;
            b.slideTicks = Math.max(0, b.slideTicks - dtSub);
          }
          const nextSp = Math.max(0, sp - fric * dtSub);
          const ratio = nextSp / sp;
          b.vx *= ratio;
          b.vy *= ratio;
        }
      }

      // 2. Detección de caída en troneras
      for (const b of active) {
        if (b.pocketing || b.pocketed) continue;
        for (const pk of pockets) {
          const dx = b.x - pk.x;
          const dy = b.y - pk.y;
          if (dx * dx + dy * dy <= (pk.r - 1.5) * (pk.r - 1.5)) {
            const entrySpeed = Math.hypot(b.vx, b.vy);
            b.pocketing = true;
            anyMoving = true;
            b.pocketAnim = { t: 0, sx: b.x, sy: b.y, px: pk.x, py: pk.y, spinSpeed: entrySpeed };
            b.vx = 0;
            b.vy = 0;
            if (shotEvents) shotEvents.pocketed.push({ ballId: b.id, pocketId: pk.id });
            if (effects) {
              effects.onPocket(b, pk);
            }
            break;
          }
        }
      }

      // 3. Resolución elástica bola-bola (múltiples pasadas para triángulo apretado sin solapes)
      for (let pass = 0; pass < P.collisionRelaxPasses; pass++) {
        for (let i = 0; i < active.length; i++) {
          const a = active[i];
          if (a.pocketing || a.pocketed) continue;
          for (let j = i + 1; j < active.length; j++) {
            const b = active[j];
            if (b.pocketing || b.pocketed) continue;

            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const distSq = dx * dx + dy * dy;
            if (distSq >= minDistSq) continue;

            const dist = Math.sqrt(distSq);
            const nx = dist ? dx / dist : 1;
            const ny = dist ? dy / dist : 0;

            const overlap = (minDist - dist) * 0.502;
            a.x -= nx * overlap;
            a.y -= ny * overlap;
            b.x += nx * overlap;
            b.y += ny * overlap;

            const rvx = b.vx - a.vx;
            const rvy = b.vy - a.vy;
            const velAlongNormal = rvx * nx + rvy * ny;

            if (velAlongNormal < 0) {
              const jImpulse = -(1 + P.restitutionBall) * velAlongNormal * 0.5;
              a.vx -= jImpulse * nx;
              a.vy -= jImpulse * ny;
              b.vx += jImpulse * nx;
              b.vy += jImpulse * ny;

              const impact = Math.abs(velAlongNormal);
              if (impact > 4) {
                a.slideTicks = Math.max(a.slideTicks, Math.min(8, impact * 0.35));
                b.slideTicks = Math.max(b.slideTicks, Math.min(8, impact * 0.35));
              }

              if (pass === 0 && effects && impact > 0.35) {
                effects.onHit(a, b, impact);
              }

              if (shotEvents && (a.id === 0 || b.id === 0)) {
                const cue = a.id === 0 ? a : b;
                const obj = a.id === 0 ? b : a;
                if (shotEvents.firstHitBallId === null) {
                  shotEvents.firstHitBallId = obj.id;
                  shotEvents.firstHitStep = shotEvents.simTick || 0;
                }
                if (!cue.firstHitDone) {
                  cue.firstHitDone = true;
                  const hitDist = Math.hypot(obj.x - cue.x, obj.y - cue.y) || 1;
                  const hitNormX = (obj.x - cue.x) / hitDist;
                  const hitNormY = (obj.y - cue.y) / hitDist;
                  const alignment = Math.max(0.15, Math.abs(cue.shotDirX * hitNormX + cue.shotDirY * hitNormY));
                  cue.spinFollowImpulse = cue.spinTop * alignment;

                  if (Math.abs(cue.spinSide) > 0.05) {
                    const tx = -hitNormY;
                    const ty = hitNormX;
                    const throwImp = cue.spinSide * 0.08 * alignment;
                    obj.vx += tx * throwImp;
                    obj.vy += ty * throwImp;
                  }
                }
              }
            }
          }
        }
      }

      // 4. Rebotes contra el borde real de las bandas (con pérdida dependiente de velocidad + spin lateral)
      for (const b of active) {
        if (b.pocketing || b.pocketed) continue;
        for (const seg of cushionSegments) {
          const cp = closestPointOnSegment(b.x, b.y, seg.x1, seg.y1, seg.x2, seg.y2);
          const dx = b.x - cp.x;
          const dy = b.y - cp.y;
          const distSq = dx * dx + dy * dy;
          if (distSq >= R * R || distSq === 0) continue;

          const dist = Math.sqrt(distSq);
          const nx = dx / dist;
          const ny = dy / dist;

          b.x = cp.x + nx * (R + 0.04);
          b.y = cp.y + ny * (R + 0.04);

          const vn = b.vx * nx + b.vy * ny;
          if (vn < 0) {
            const speedLoss = Math.min(0.06, Math.abs(vn) * P.cushionHighSpeedLoss);
            const eCush = Math.max(0.76, P.restitutionCushion - speedLoss);

            b.vx -= (1 + eCush) * vn * nx;
            b.vy -= (1 + eCush) * vn * ny;

            if (b.id === 0 && Math.abs(b.spinSide) > 0.02) {
              const rx = ny;
              const ry = -nx;
              const speedRatio = Math.min(1.25, Math.abs(vn) / 8 + 0.35);
              const sideImpulse = b.spinSide * P.spinSideCushionFactor * speedRatio;
              b.vx += rx * sideImpulse;
              b.vy += ry * sideImpulse;
              b.spinSide *= 0.48;
            }

            if (shotEvents) {
              shotEvents.cushionHits += 1;
              if (b.id > 0 && shotEvents.breakCushionBalls) {
                shotEvents.breakCushionBalls.add(b.id);
              }
              if (shotEvents.firstHitBallId !== null) {
                shotEvents.cushionAfterFirstHit = true;
              }
            }
            if (effects && Math.abs(vn) > 0.4) {
              effects.onCushion(b, nx, ny, Math.abs(vn));
            }
          }
        }
      }
    }

    if (shotEvents) shotEvents.simTick = (shotEvents.simTick || 0) + 1;

    // 5. Parada limpia bajo umbral + comprobación de bola fuera de mesa
    for (const b of active) {
      if (b.pocketing || b.pocketed) continue;

      if (b.x < -38 || b.x > T.width + 38 || b.y < -38 || b.y > T.height + 38) {
        b.pocketed = true;
        b.vx = 0;
        b.vy = 0;
        if (shotEvents && shotEvents.ballsOffTable) shotEvents.ballsOffTable.push(b.id);
        continue;
      }

      const speed = Math.hypot(b.vx, b.vy);
      if (speed <= P.stopThreshold) {
        if (speed > 0 && effects) effects.onStop(b);
        b.vx = 0;
        b.vy = 0;
        b.slideTicks = 0;
        b.spinFollowImpulse = 0;
      } else {
        anyMoving = true;
      }
      if (b.id === 0) b.spinSide *= P.spinDecay;
    }

    return anyMoving;
  }

  function traceAimRay(balls, startX, startY, angle) {
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const R = P.ballRadius;
    const hitDistBall = R * 2;
    let minT = 2000;
    let hitType = "cushion";
    let hitBall = null;
    let hitNormal = { x: -dx, y: -dy };

    for (const b of balls) {
      if (b.id === 0 || b.pocketed || b.pocketing) continue;
      const fx = startX - b.x;
      const fy = startY - b.y;
      const bCoef = 2 * (fx * dx + fy * dy);
      const cCoef = fx * fx + fy * fy - hitDistBall * hitDistBall;
      const disc = bCoef * bCoef - 4 * cCoef;
      if (disc >= 0) {
        const t = (-bCoef - Math.sqrt(disc)) * 0.5;
        if (t >= -1e-6 && t < minT) {
          minT = Math.max(0,t);
          hitType = "ball";
          hitBall = b;
        }
      }
    }

    // Barrido del centro contra cápsulas de radio R y círculos de captura.
    function record(t, type, nx, ny) {
      if (t < -1e-6 || t >= minT) return;
      minT = Math.max(0,t);
      hitType = type;
      hitBall = null;
      hitNormal = {x:nx, y:ny};
    }
    function circle(x,y,r,type) {
      const fx = startX-x, fy = startY-y;
      const along = -(fx*dx + fy*dy);
      const disc = r*r - (fx*dy-fy*dx)**2;
      if (disc < 0) return;
      const t = along-Math.sqrt(disc);
      record(t,type,(fx+dx*t)/r,(fy+dy*t)/r);
    }
    for (const pk of pockets) circle(pk.x,pk.y,pk.r-1.5,"pocket");
    for (const {x1,y1,x2,y2} of cushionSegments) {
      circle(x1,y1,R,"cushion");
      circle(x2,y2,R,"cushion");
      const len = Math.hypot(x2-x1,y2-y1);
      const ux = (x2-x1)/len, uy = (y2-y1)/len;
      const side = Math.sign(dx*uy-dy*ux);
      const nx = -uy*side, ny = ux*side;
      const vn = dx*nx+dy*ny;
      if (vn >= -1e-9) continue;
      const t = (R-(startX-x1)*nx-(startY-y1)*ny)/vn;
      const u = (startX+t*dx-x1)*ux+(startY+t*dy-y1)*uy;
      if (u >= 0 && u <= len) record(t,"cushion",nx,ny);
    }

    const ghostX = startX + dx * minT;
    const ghostY = startY + dy * minT;

    return { ghostX, ghostY, hitType, hitBall, hitNormal, dirX: dx, dirY: dy, dist: minT };
  }

  return { strike, events, pockets, cushionSegments, createBall, updateBallRotation, step, traceAimRay };
})();
