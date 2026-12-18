import { reducedMotion } from "./quality.js";

export const Confetti = (() => {
  const canvas = document.getElementById("confetti-canvas");
  const ctx = canvas.getContext("2d");
  let pieces = [];
  let active = false;

  function start() {
    if (reducedMotion()) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    pieces = [];
    const colors = ["#d8ae54", "#facc15", "#22c55e", "#60a5fa", "#f8fafc", "#ef4444"];
    for (let i = 0; i < 110; i++) {
      pieces.push({
        x: Math.random() * canvas.width,
        y: -20 - Math.random() * canvas.height * 0.5,
        vx: (Math.random() - 0.5) * 3.2,
        vy: 2.2 + Math.random() * 3.4,
        w: 6 + Math.random() * 6,
        h: 4 + Math.random() * 5,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.16,
        color: colors[i % colors.length]
      });
    }
    active = true;
  }

  function stop() { active = false; pieces = []; ctx.clearRect(0,0,canvas.width,canvas.height); }

  function tick() {
    if (!active) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const p of pieces) {
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vRot;
      if (p.y > canvas.height + 20) {
        p.y = -14;
        p.x = Math.random() * canvas.width;
      }
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }
  }

  return { start, stop, tick };
})();
