import { CONFIG } from "../config.js";
import { AudioEngine } from "../audio/sound.js";

export const SideRail = (() => {
  const T = CONFIG.table;
  const SR = CONFIG.sideRail;
  const trayX = T.width + T.railMargin * 2 + SR.gap;
  const trayY = SR.padY;
  const trayW = SR.width;
  const trayH = T.height + T.railMargin * 2 - SR.padY * 2;
  const centerX = trayX + trayW * 0.5;

  const track = { topY: trayY + 36, bottomY: trayY + trayH - 14 };

  const items = []; // { id, x, y, vy, rotU, rotV }

  function clear() {
    items.length = 0;
  }

  function addBall(id) {
    if (id === 0) return;
    if (items.some(b => b.id === id)) return;
    items.push({
      id,
      x: centerX + (Math.random() - 0.5) * 1.6,
      y: track.topY - 6,
      vy: 1.9,
      rotU: { x: 0, y: 0, z: 1 },
      rotV: { x: 0, y: -1, z: 0 }
    });
  }

  function removeBall(id) {
    const idx = items.findIndex(b => b.id === id);
    if (idx >= 0) items.splice(idx, 1);
  }

  function syncGroups() {
    // Las bolas se mezclan libremente en un único tubo realista sin separarse por grupo
  }

  function update(dt) {
    const r = SR.ballRadius;
    const minD = r * 2 + 0.6;
    for (const b of items) {
      b.vy = (b.vy + SR.gravity * (dt * 60)) * SR.damping;
      b.y += b.vy * (dt * 60);

      // Rotación visual al rodar por la canaleta
      if (Math.abs(b.vy) > 0.05) {
        const ang = (b.vy * dt * 60) / r;
        const c = Math.cos(ang), s = Math.sin(ang);
        const rotX = (v) => ({ x: v.x, y: v.y * c - v.z * s, z: v.y * s + v.z * c });
        b.rotU = rotX(b.rotU);
        b.rotV = rotX(b.rotV);
      }

      if (b.y > track.bottomY - r) {
        b.y = track.bottomY - r;
        if (b.vy > 0.6) AudioEngine.playRailClack(b.vy);
        b.vy = -b.vy * SR.restitution;
        if (Math.abs(b.vy) < 0.25) b.vy = 0;
      }
      if (b.y < track.topY + r) {
        b.y = track.topY + r;
        if (b.vy < 0) b.vy = 0;
      }
    }

    // Colisiones apiladas dentro del tubo único
    items.sort((a, b) => b.y - a.y);
    for (let pass = 0; pass < 3; pass++) {
      for (let i = 0; i < items.length; i++) {
        for (let j = i + 1; j < items.length; j++) {
          const low = items[i];
          const high = items[j];
          const dy = low.y - high.y;
          if (dy < minD) {
            const push = (minD - dy) * 0.5;
            low.y = Math.min(track.bottomY - r, low.y + push);
            high.y = Math.max(track.topY + r, low.y - minD);
            const relV = high.vy - low.vy;
            if (relV > 0) {
              if (relV > 0.8) AudioEngine.playRailClack(relV);
              const imp = (1 + SR.restitution) * relV * 0.5;
              high.vy -= imp;
              low.vy += imp * 0.4;
            }
          }
        }
      }
    }
  }

  return {
    trayX, trayY, trayW, trayH, centerX, track, items,
    clear, addBall, removeBall, syncGroups, update
  };
})();
