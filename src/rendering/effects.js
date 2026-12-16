import { CONFIG, BALL_COLORS } from "../config.js";
import { Storage } from "../storage/profile.js";

export const VFX = (() => {
  const particles = [];
  const shockwaves = [];
  const chalkMarks = [];
  const dustMotes = [];
  const trails = new Map(); // ballId -> [{x,y}]
  const cushionPulse = new Float32Array(6); // 6 bandas

  let shakeAmp = 0;
  let shakeX = 0;
  let shakeY = 0;
  let zoomScale = 1;
  let zoomTarget = 1;
  let zoomX = 500;
  let zoomY = 250;
  let zoomTimer = 0;
  let cueBlurTimer = 0;
  let cueBlurAngle = 0;
  let cueBlurPos = { x: 0, y: 0 };

  // Inicializar motas de polvo ambientales
  for (let i = 0; i < 30; i++) {
    dustMotes.push({
      x: Math.random() * 1120,
      y: Math.random() * 620,
      r: 0.7 + Math.random() * 1.4,
      vx: (Math.random() - 0.5) * 0.14,
      vy: (Math.random() - 0.5) * 0.1,
      phase: Math.random() * Math.PI * 2
    });
  }

  function preset() {
    return CONFIG.graphics.presets[Storage.get().quality] || CONFIG.graphics.presets.high;
  }

  function spawnParticle(x, y, vx, vy, color, size, life, drag = 0.92) {
    const pr = preset();
    if (!pr.particles || particles.length >= pr.maxParticles) return;
    particles.push({
      x, y, vx, vy, color,
      size: size * CONFIG.graphics.particleScale,
      life, maxLife: life, drag
    });
  }

  function onCueStrike(cueBall, angle, power) {
    const pr = preset();
    cueBlurTimer = 0.16;
    cueBlurAngle = angle;
    cueBlurPos = { x: cueBall.x, y: cueBall.y };

    if (pr.chalkMarks) {
      chalkMarks.push({
        x: cueBall.x - Math.cos(angle) * 4 + (Math.random() - 0.5) * 3,
        y: cueBall.y - Math.sin(angle) * 4 + (Math.random() - 0.5) * 3,
        r: 4 + power * 4,
        alpha: 0.16 + power * 0.12
      });
      if (chalkMarks.length > 26) chalkMarks.shift();
    }

    if (!pr.particles) return;
    const tipX = cueBall.x - Math.cos(angle) * 14;
    const tipY = cueBall.y - Math.sin(angle) * 14;
    shockwaves.push({ x: tipX, y: tipY, r: 4, maxR: 26 + power * 24, life: 0.24, maxLife: 0.24, color: "rgba(190, 225, 255, 0.55)" });

    const count = Math.round(5 + power * 10);
    for (let i = 0; i < count; i++) {
      const a = angle + Math.PI + (Math.random() - 0.5) * 1.4;
      const sp = 0.6 + Math.random() * (2.2 + power * 2.5);
      spawnParticle(tipX, tipY, Math.cos(a) * sp, Math.sin(a) * sp, i % 3 === 0 ? "#ffffff" : "#60a5fa", 1.5 + Math.random() * 1.8, 0.38 + Math.random() * 0.25, 0.9);
    }
  }

  function onBallCollision(a, b, impact) {
    const pr = preset();
    if (impact < 2.2) return;
    const mx = (a.x + b.x) * 0.5;
    const my = (a.y + b.y) * 0.5;

    if (pr.cameraShake && impact > 6.5) {
      shakeAmp = Math.min(9, shakeAmp + (impact - 5) * 0.48 * CONFIG.graphics.shakeIntensity);
    }

    if (!pr.particles) return;
    const strength = Math.min(1, impact / 16);
    shockwaves.push({
      x: mx, y: my, r: 3, maxR: 16 + strength * 22,
      life: 0.2, maxLife: 0.2, color: `rgba(255, 245, 210, ${0.4 + strength * 0.4})`
    });

    const count = Math.round(4 + strength * 10);
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const sp = 0.8 + Math.random() * (2.8 * strength + 1);
      spawnParticle(mx, my, Math.cos(ang) * sp, Math.sin(ang) * sp, i % 2 === 0 ? "#fef3c7" : "#93c5fd", 1.4 + Math.random() * 1.5, 0.28 + Math.random() * 0.22, 0.89);
    }
  }

  function onCushionHit(ball, nx, ny, speed) {
    const pr = preset();
    // Detectar cuál de las 6 bandas vibrar
    let idx = -1;
    if (ny > 0.6) idx = ball.x < 500 ? 0 : 1;
    else if (ny < -0.6) idx = ball.x < 500 ? 2 : 3;
    else if (nx > 0.6) idx = 4;
    else if (nx < -0.6) idx = 5;
    if (idx >= 0) cushionPulse[idx] = Math.min(1, cushionPulse[idx] + Math.min(1, speed / 14));

    if (!pr.particles || speed < 3.5) return;
    const cx = ball.x - nx * CONFIG.physics.ballRadius;
    const cy = ball.y - ny * CONFIG.physics.ballRadius;
    for (let i = 0; i < 4; i++) {
      const ang = Math.atan2(ny, nx) + (Math.random() - 0.5) * 1.2;
      const sp = 0.7 + Math.random() * 1.8;
      spawnParticle(cx, cy, Math.cos(ang) * sp, Math.sin(ang) * sp, "#fde68a", 1.3, 0.24, 0.88);
    }
  }

  function onPocketDrop(ball, pocket) {
    const pr = preset();
    if (ball.id === 8 && CONFIG.graphics.zoomOnEightPocket > 1) {
      zoomTarget = CONFIG.graphics.zoomOnEightPocket;
      zoomX = pocket.x;
      zoomY = pocket.y;
      zoomTimer = 1.25;
    }
    if (!pr.particles) return;
    shockwaves.push({
      x: pocket.x, y: pocket.y, r: 10, maxR: pocket.r + 22,
      life: 0.36, maxLife: 0.36,
      color: ball.id === 8 ? "rgba(234, 179, 8, 0.85)" : "rgba(255, 255, 255, 0.55)"
    });
    const count = ball.id === 8 ? 22 : 10;
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const sp = 0.8 + Math.random() * 2.6;
      spawnParticle(pocket.x, pocket.y, Math.cos(ang) * sp, Math.sin(ang) * sp, ball.id === 8 ? "#facc15" : BALL_COLORS[ball.id], 1.8 + Math.random() * 1.8, 0.42 + Math.random() * 0.24, 0.92);
    }
  }

  function onBallStopGlint(ball) {
    if (!preset().particles || ball.pocketed) return;
    shockwaves.push({
      x: ball.x, y: ball.y, r: CONFIG.physics.ballRadius, maxR: CONFIG.physics.ballRadius + 9,
      life: 0.22, maxLife: 0.22, color: "rgba(255, 255, 255, 0.25)"
    });
  }

  function resetTableMarks() {
    chalkMarks.length = 0;
    trails.clear();
    zoomTarget = 1;
    zoomScale = 1;
    zoomTimer = 0;
  }

  function update(dt, balls) {
    // Actualizar motas de polvo
    if (preset().dustMotes) {
      for (const m of dustMotes) {
        m.phase += dt * 1.1;
        m.x += m.vx + Math.sin(m.phase) * 0.08;
        m.y += m.vy + Math.cos(m.phase * 0.8) * 0.06;
        if (m.x < 0) m.x = 1120;
        if (m.x > 1120) m.x = 0;
        if (m.y < 0) m.y = 620;
        if (m.y > 620) m.y = 0;
      }
    }

    // Partículas
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= p.drag;
      p.vy *= p.drag;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }

    // Ondas de choque
    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const s = shockwaves[i];
      s.life -= dt;
      if (s.life <= 0) shockwaves.splice(i, 1);
    }

    // Decaimiento vibración de bandas
    for (let i = 0; i < 6; i++) {
      cushionPulse[i] = Math.max(0, cushionPulse[i] - dt * 4.5);
    }

    if (cueBlurTimer > 0) cueBlurTimer = Math.max(0, cueBlurTimer - dt);

    // Cámara shake
    if (shakeAmp > 0.05) {
      shakeX = (Math.random() - 0.5) * shakeAmp * 2;
      shakeY = (Math.random() - 0.5) * shakeAmp * 2;
      shakeAmp *= 0.84;
    } else {
      shakeAmp = 0;
      shakeX = 0;
      shakeY = 0;
    }

    // Mini zoom dramático
    if (zoomTimer > 0) {
      zoomTimer -= dt;
      if (zoomTimer <= 0) zoomTarget = 1;
    }
    zoomScale += (zoomTarget - zoomScale) * 0.1;

    // Estela de movimiento (motion blur) para bolas rápidas
    if (preset().motionBlur && balls) {
      for (const b of balls) {
        if (b.pocketed || b.pocketing) {
          trails.delete(b.id);
          continue;
        }
        const sp = Math.hypot(b.vx, b.vy);
        if (sp > 6.2) {
          let arr = trails.get(b.id);
          if (!arr) { arr = []; trails.set(b.id, arr); }
          arr.unshift({ x: b.x, y: b.y });
          if (arr.length > 5) arr.pop();
        } else {
          trails.delete(b.id);
        }
      }
    } else if (trails.size > 0) {
      trails.clear();
    }
  }

  return {
    particles, shockwaves, chalkMarks, dustMotes, trails, cushionPulse,
    getCamera: () => ({ shakeX, shakeY, zoomScale, zoomX, zoomY }),
    getCueBlur: () => ({ timer: cueBlurTimer, angle: cueBlurAngle, pos: cueBlurPos }),
    onCueStrike, onBallCollision, onCushionHit, onPocketDrop, onBallStopGlint, resetTableMarks, update
  };
})();
