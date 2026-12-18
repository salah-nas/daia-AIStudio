import { getPreset } from "./quality.js";
import { tables } from "../catalog.js";
import { CONFIG, BALL_COLORS } from "../config.js";
import { Storage } from "../storage/profile.js";
import { VFX } from "./effects.js";
import { SideRail } from "./rail.js";
import { Physics } from "../physics/world.js";
import { GameEngine } from "../game/match.js";
import { CueArsenalRenderer } from "./cues.js";
import { BlueFire, decorateRail, carbon } from "./materials.js";

export const Renderer = (() => {
  const canvas = document.getElementById("pool-canvas");
  const ctx = canvas.getContext("2d");
  const T = CONFIG.table;
  const R = CONFIG.physics.ballRadius;
  const tableW = T.width + T.railMargin * 2;
  const logicalW = tableW + CONFIG.sideRail.gap + CONFIG.sideRail.width + 12;
  const logicalH = T.height + T.railMargin * 2;

  // Capas estáticas por material y por tamaño de salida
  let tableCacheCanvas = null;
  let cacheKey = "";
  let roomBgCanvas = null;
  let roomBgKey = "";

  function getActiveFelt() {
    const id = Storage.get().equippedFelt;
    return CONFIG.shop.felts.find(f => f.id === id) || CONFIG.shop.felts[0];
  }

  function getActiveWood() {
    const id = Storage.get().equippedWood;
    return CONFIG.shop.woods.find(w => w.id === id) || CONFIG.shop.woods[1];
  }

  function getActiveCue() {
    const id = Storage.get().equippedCue;
    return CONFIG.shop.cues.find(c => c.id === id) || CONFIG.shop.cues[0];
  }

  function invalidateCache() {
    cacheKey = "";
    roomBgKey = "";
  }

  // Scale the table once per layout change instead of resampling it on every tick.
  function ensureScene(w, h, pr, table) {
    const key = `${w}x${h}_${pr.roomBg}_${cacheKey}`;
    if (roomBgCanvas && roomBgKey === key) return roomBgCanvas;
    roomBgKey = key;
    roomBgCanvas = document.createElement("canvas");
    roomBgCanvas.width = w;
    roomBgCanvas.height = h;
    const rctx = roomBgCanvas.getContext("2d",{alpha:false});
    paintRoom(rctx, w, h, pr);
    rctx.drawImage(table,0,0,w,h);
    return roomBgCanvas;
  }

  function paintRoom(rctx,w,h,pr) {
    if (!pr.roomBg) {
      rctx.fillStyle = "#100a07";
      rctx.fillRect(0, 0, w, h);
      return;
    }

    // Parquet cálido oscuro con foco cenital
    const bgGrad = rctx.createRadialGradient(w * 0.48, h * 0.45, 40, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    bgGrad.addColorStop(0, "#241811");
    bgGrad.addColorStop(0.55, "#150e0a");
    bgGrad.addColorStop(1, "#090604");
    rctx.fillStyle = bgGrad;
    rctx.fillRect(0, 0, w, h);

    // Tablones de madera del suelo
    rctx.strokeStyle = "rgba(0, 0, 0, 0.36)";
    rctx.lineWidth = 2;
    const plankH = Math.max(36, Math.round(h / 14));
    for (let y = 0; y < h; y += plankH) {
      rctx.beginPath();
      rctx.moveTo(0, y);
      rctx.lineTo(w, y);
      rctx.stroke();
      const offset = ((y / plankH) % 2) * 110;
      for (let x = offset; x < w; x += 220) {
        rctx.beginPath();
        rctx.moveTo(x, y);
        rctx.lineTo(x, y + plankH);
        rctx.stroke();
      }
    }

    // Viñeta de sala
    const vig = rctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.24, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(0,0,0,0.72)");
    rctx.fillStyle = vig;
    rctx.fillRect(0, 0, w, h);
  }

  // Pre-renderizado completo de mesa + bandeja lateral estática en Offscreen Canvas
  function ensureTableCache(felt, wood, pr) {
    const skin = tables.find(t=>t.id===Storage.get().equippedTable);
    const scale = Math.min(2,pr.dprCap,Math.max(1,window.devicePixelRatio || 1,Math.ceil(canvas.width/logicalW)));
    const key = `${skin?.id}_${felt.id}_${wood.id}_${Storage.get().quality}_${scale}`;
    if (tableCacheCanvas && cacheKey === key) return tableCacheCanvas;
    cacheKey = key;

    tableCacheCanvas = paintTable(felt,wood,skin,scale);
    return tableCacheCanvas;
  }

  function paintTable(felt,wood,skin,scale) {
    const small = scale < .5;
    const tint = skin?.tint ?? "#f0d080";
    const tableCacheCanvas = document.createElement("canvas");
    tableCacheCanvas.width = Math.round((small ? tableW : logicalW) * scale);
    tableCacheCanvas.height = Math.round(logicalH * scale);
    const tctx = tableCacheCanvas.getContext("2d");
    tctx.scale(scale, scale);

    const M = T.railMargin;

    // 1. Marco exterior de madera de la mesa con veta procedural + barniz
    const woodGrad = tctx.createLinearGradient(0, 0, tableW, logicalH);
    woodGrad.addColorStop(0, wood.light);
    woodGrad.addColorStop(0.5, wood.mid);
    woodGrad.addColorStop(1, wood.dark);
    tctx.fillStyle = woodGrad;
    tctx.beginPath();
    tctx.roundRect(0, 0, tableW, logicalH, 24);
    tctx.fill();

    // Veta de madera procedural en el marco
    tctx.save();
    tctx.beginPath();
    tctx.roundRect(0, 0, tableW, logicalH, 24);
    tctx.clip();
    tctx.strokeStyle = wood.grain;
    tctx.lineWidth = 1.4;
    const grainCount = small ? 16 : 90;
    for (let i = 0; i < grainCount; i++) {
      const yBase = (i / grainCount) * logicalH;
      tctx.beginPath();
      tctx.moveTo(0, yBase);
      tctx.bezierCurveTo(
        tableW * 0.3, yBase + Math.sin(i * 0.7) * 8,
        tableW * 0.7, yBase - Math.cos(i * 0.5) * 8,
        tableW, yBase + (Math.random() - 0.5) * 5
      );
      tctx.stroke();
    }
    if (!small && wood.id === "carbon_blue") carbon(tctx, tableW,logicalH);
    const varnishGrad = tctx.createLinearGradient(0, 0, 0, logicalH);
    varnishGrad.addColorStop(0, "rgba(255, 255, 255, 0.14)");
    varnishGrad.addColorStop(0.08, "rgba(255, 255, 255, 0.02)");
    varnishGrad.addColorStop(0.92, "rgba(0, 0, 0, 0.1)");
    varnishGrad.addColorStop(1, "rgba(0, 0, 0, 0.36)");
    tctx.fillStyle = varnishGrad;
    tctx.fillRect(0, 0, tableW, logicalH);
    tctx.restore();

    // Filete interior dorado fino en el marco
    tctx.strokeStyle = "rgba(216, 174, 84, 0.28)";
    tctx.lineWidth = 1.2;
    tctx.beginPath();
    tctx.roundRect(10, 10, tableW - 20, logicalH - 20, 18);
    tctx.stroke();

    // 2. Esquineras y placas de latón cepillado con remaches
    const brassGrad = tctx.createLinearGradient(0, 0, 90, 90);
    brassGrad.addColorStop(0, tint);
    brassGrad.addColorStop(0.35, "#fffbea");
    brassGrad.addColorStop(0.65, tint);
    brassGrad.addColorStop(1,wood.dark);
    tctx.fillStyle = brassGrad;
    const cornerSize = 48;
    tctx.beginPath();
    tctx.roundRect(0, 0, cornerSize, cornerSize, [24, 4, 16, 4]);
    tctx.roundRect(tableW - cornerSize, 0, cornerSize, cornerSize, [4, 24, 4, 16]);
    tctx.roundRect(0, logicalH - cornerSize, cornerSize, cornerSize, [4, 16, 4, 24]);
    tctx.roundRect(tableW - cornerSize, logicalH - cornerSize, cornerSize, cornerSize, [16, 4, 24, 4]);
    tctx.fill();
    tctx.fillRect(tableW / 2 - 28, 0, 56, 22);
    tctx.fillRect(tableW / 2 - 28, logicalH - 22, 56, 22);

    const rivets = [
      [12, 34], [34, 12], [tableW - 12, 34], [tableW - 34, 12],
      [12, logicalH - 34], [34, logicalH - 12], [tableW - 12, logicalH - 34], [tableW - 34, logicalH - 12],
      [tableW / 2 - 18, 10], [tableW / 2 + 18, 10], [tableW / 2 - 18, logicalH - 10], [tableW / 2 + 18, logicalH - 10]
    ];
    for (const [rx, ry] of rivets) {
      tctx.fillStyle = "#4b3610";
      tctx.beginPath();
      tctx.arc(rx, ry, 2.6, 0, Math.PI * 2);
      tctx.fill();
      tctx.fillStyle = "#fce7a8";
      tctx.beginPath();
      tctx.arc(rx - 0.6, ry - 0.6, 1.3, 0, Math.PI * 2);
      tctx.fill();
    }

    // 3. Rombos de referencia nacarados con borde dorado
    const drawDiamondMark = (x, y) => {
      tctx.save();
      tctx.translate(x, y);
      tctx.rotate(Math.PI / 4);
      tctx.fillStyle = "rgba(0,0,0,0.45)";
      tctx.fillRect(-3.4, -3.4, 7.6, 7.6);
      tctx.fillStyle = "#f4edd8";
      tctx.fillRect(-3.2, -3.2, 6.4, 6.4);
      tctx.strokeStyle = "#c89b3c";
      tctx.lineWidth = 0.8;
      tctx.strokeRect(-3.2, -3.2, 6.4, 6.4);
      tctx.restore();
    };
    for (let i = 1; i <= 7; i++) {
      if (i === 4) continue;
      const dx = M + (T.width / 8) * i;
      drawDiamondMark(dx, M * 0.46);
      drawDiamondMark(dx, logicalH - M * 0.46);
    }
    for (let j = 1; j <= 3; j++) {
      const dy = M + (T.height / 4) * j;
      drawDiamondMark(M * 0.46, dy);
      drawDiamondMark(tableW - M * 0.46, dy);
    }

    if (!small) BlueFire.inlays(tctx, tableW, logicalH, M, wood, tint);
    decorateRail(tctx,tableW,logicalH,skin,small);

    // 4. Tapete de fieltro procedural + iluminación cenital + viñeta
    tctx.save();
    tctx.translate(M, M);

    if (small) tctx.fillStyle = felt.mid;
    else {
      const pCan = document.createElement("canvas");
      pCan.width = 128;
      pCan.height = 128;
      const pctx = pCan.getContext("2d");
      pctx.fillStyle = felt.mid;
      pctx.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 1100; i++) {
        const fx = Math.random() * 128;
        const fy = Math.random() * 128;
        pctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.032)" : "rgba(0,0,0,0.055)";
        pctx.fillRect(fx, fy, 1.4, 1.4);
      }
      const pat = tctx.createPattern(pCan, "repeat");
      tctx.fillStyle = pat || felt.mid;
    }
    tctx.fillRect(-16, -16, T.width + 32, T.height + 32);

    BlueFire.lightCloth(tctx, T.width, T.height, felt);
    if (skin?.id === "galaxy") {
      tctx.fillStyle="#a5daff50";
      for(let i=1;i<200;i++) tctx.fillRect((i*i*371)%T.width,(i*133)%T.height,1.3,1.3);
    }
    const clothLight = tctx.createRadialGradient(T.width * 0.5, T.height * 0.5, 40, T.width * 0.5, T.height * 0.5, T.width * 0.64);
    clothLight.addColorStop(0, "rgba(255, 255, 255, 0.06)");
    clothLight.addColorStop(0.5, "rgba(255, 255, 255, 0.02)");
    clothLight.addColorStop(1, "rgba(0, 0, 0, 0.34)");
    tctx.fillStyle = clothLight;
    tctx.fillRect(0, 0, T.width, T.height);

    tctx.strokeStyle = "rgba(255, 255, 255, 0.18)";
    tctx.lineWidth = 1.4;
    tctx.beginPath();
    tctx.moveTo(T.headStringX, 0);
    tctx.lineTo(T.headStringX, T.height);
    tctx.stroke();

    tctx.fillStyle = "rgba(255, 255, 255, 0.24)";
    tctx.beginPath();
    tctx.arc(T.headStringX, T.height / 2, 3.4, 0, Math.PI * 2);
    tctx.arc(T.footSpotX, T.footSpotY, 3.4, 0, Math.PI * 2);
    tctx.fill();

    // 5. Bandas (cojines) con bisel y sombreado de volumen
    const cushionPolys = [
      { pts: [[18, -18], [36, 0], [472, 0], [481, -22]], dir: [0, 1] },
      { pts: [[519, -22], [528, 0], [964, 0], [982, -18]], dir: [0, 1] },
      { pts: [[18, T.height + 18], [36, T.height], [472, T.height], [481, T.height + 22]], dir: [0, -1] },
      { pts: [[519, T.height + 22], [528, T.height], [964, T.height], [982, T.height + 18]], dir: [0, -1] },
      { pts: [[-18, 18], [0, 36], [0, 464], [-18, 482]], dir: [1, 0] },
      { pts: [[T.width + 18, 18], [T.width, 36], [T.width, 464], [T.width + 18, 482]], dir: [-1, 0] }
    ];

    tctx.save();
    tctx.shadowColor = "rgba(0, 0, 0, 0.55)";
    tctx.shadowBlur = small ? 0 : 10;
    for (const c of cushionPolys) {
      tctx.shadowOffsetX = c.dir[0] * 4;
      tctx.shadowOffsetY = c.dir[1] * 4;
      tctx.fillStyle = felt.dark;
      tctx.beginPath();
      tctx.moveTo(c.pts[0][0], c.pts[0][1]);
      for (let i = 1; i < c.pts.length; i++) tctx.lineTo(c.pts[i][0], c.pts[i][1]);
      tctx.closePath();
      tctx.fill();
    }
    tctx.restore();

    for (const c of cushionPolys) {
      const cGrad = tctx.createLinearGradient(
        c.pts[0][0], c.pts[0][1],
        c.pts[1][0] + c.dir[0] * 14, c.pts[1][1] + c.dir[1] * 14
      );
      cGrad.addColorStop(0, felt.dark);
      cGrad.addColorStop(0.7, felt.mid);
      cGrad.addColorStop(1, felt.light);
      tctx.fillStyle = cGrad;
      tctx.beginPath();
      tctx.moveTo(c.pts[0][0], c.pts[0][1]);
      for (let i = 1; i < c.pts.length; i++) tctx.lineTo(c.pts[i][0], c.pts[i][1]);
      tctx.closePath();
      tctx.fill();

      tctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
      tctx.lineWidth = 1.2;
      tctx.beginPath();
      tctx.moveTo(c.pts[1][0], c.pts[1][1]);
      tctx.lineTo(c.pts[2][0], c.pts[2][1]);
      tctx.stroke();
    }

    // 6. Troneras con aro metálico/cuero y profundidad interior
    for (const pk of Physics.pockets) {
      const rim = tctx.createLinearGradient(pk.x, pk.y - pk.r, pk.x, pk.y + pk.r);
      rim.addColorStop(0, tint);
      rim.addColorStop(.28, wood.dark);
      rim.addColorStop(.7, "#100d0b");
      rim.addColorStop(1, wood.light);
      tctx.fillStyle = rim;
      tctx.beginPath();
      tctx.arc(pk.x, pk.y, pk.r + 5.5, 0, Math.PI * 2);
      tctx.fill();

      tctx.strokeStyle = "rgba(216, 174, 84, 0.35)";
      tctx.lineWidth = 1.4;
      tctx.beginPath();
      tctx.arc(pk.x, pk.y, pk.r + 5, 0, Math.PI * 2);
      tctx.stroke();

      const pGrad = tctx.createRadialGradient(pk.x + 2, pk.y + 3, 2, pk.x, pk.y, pk.r);
      pGrad.addColorStop(0, "#020305");
      pGrad.addColorStop(0.75, "#07090d");
      pGrad.addColorStop(1, "#161920");
      tctx.fillStyle = pGrad;
      tctx.beginPath();
      tctx.arc(pk.x, pk.y, pk.r, 0, Math.PI * 2);
      tctx.fill();

      tctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
      tctx.lineWidth = 1.5;
      tctx.beginPath();
      tctx.arc(pk.x, pk.y, pk.r - 1, Math.PI * 0.15, Math.PI * 0.85);
      tctx.stroke();
    }
    tctx.restore();

    if (small) return tableCacheCanvas;

    // 7. BANDEJA LATERAL EXTERNA DE RETORNO DE BOLAS (TUBO ÚNICO CONTINUO REALISTA)
    const { trayX, trayY, trayW, trayH, centerX, track } = SideRail;

    // Soportes de retorno de latón entre la mesa y la bandeja
    for (const cy of [trayY + 64, trayY + trayH - 64]) {
      tctx.fillStyle = "#5c4217";
      tctx.fillRect(tableW - 4, cy - 10, trayX - tableW + 10, 20);
      tctx.fillStyle = "#d8ae54";
      tctx.fillRect(tableW - 4, cy - 7, trayX - tableW + 10, 4);
    }

    // Caja exterior de madera acorde al tema activo
    const trayWood = tctx.createLinearGradient(trayX, trayY, trayX + trayW, trayY + trayH);
    trayWood.addColorStop(0, wood.light);
    trayWood.addColorStop(0.5, wood.mid);
    trayWood.addColorStop(1, wood.dark);
    tctx.fillStyle = trayWood;
    tctx.beginPath();
    tctx.roundRect(trayX, trayY, trayW, trayH, 16);
    tctx.fill();

    tctx.strokeStyle = "rgba(216, 174, 84, 0.4)";
    tctx.lineWidth = 1.4;
    tctx.beginPath();
    tctx.roundRect(trayX + 4, trayY + 4, trayW - 8, trayH - 8, 12);
    tctx.stroke();

    // Canaleta única continua donde caen y se mezclan todas las bolas
    const channelW = 36;
    const channelX = centerX - channelW / 2;
    const chY = track.topY - 6;
    const chH = track.bottomY - track.topY + 12;

    // Fondo profundo del canal
    const chGrad = tctx.createLinearGradient(channelX, chY, channelX + channelW, chY);
    chGrad.addColorStop(0, "#080605");
    chGrad.addColorStop(0.5, "#17110d");
    chGrad.addColorStop(1, "#080605");
    tctx.fillStyle = chGrad;
    tctx.beginPath();
    tctx.roundRect(channelX, chY, channelW, chH, 10);
    tctx.fill();

    // Rieles metálicos guía laterales continuos
    tctx.strokeStyle = "rgba(216, 174, 84, 0.36)";
    tctx.lineWidth = 1.4;
    tctx.beginPath();
    tctx.moveTo(channelX + 3, chY + 8);
    tctx.lineTo(channelX + 3, chY + chH - 8);
    tctx.moveTo(channelX + channelW - 3, chY + 8);
    tctx.lineTo(channelX + channelW - 3, chY + chH - 8);
    tctx.stroke();

    // Boca superior de entrada del retorno bajo la mesa
    tctx.fillStyle = "#040302";
    tctx.beginPath();
    tctx.roundRect(channelX + 4, chY + 1, channelW - 8, 8, 4);
    tctx.fill();

    // Tope acolchado inferior de latón y cuero
    tctx.fillStyle = "#926a26";
    tctx.beginPath();
    tctx.roundRect(channelX + 2, track.bottomY - 1, channelW - 4, 8, 4);
    tctx.fill();

    return tableCacheCanvas;
  }

  function resize() {
    const stage = document.getElementById("table-stage");
    if (!stage) return;

    const maxW = Math.max(2, stage.clientWidth - 4);
    const maxH = Math.max(2, stage.clientHeight - 4);
    const aspect = logicalW / logicalH;
    let w = maxW;
    let h = w / aspect;
    if (h > maxH) {
      h = maxH;
      w = h * aspect;
    }
    const pr = getPreset();
    const dpr = Math.min(pr.dprCap, window.devicePixelRatio || 1);
    canvas.style.filter = pr.postFx
      ? `contrast(${CONFIG.graphics.contrastBoost}) saturate(${CONFIG.graphics.saturationBoost})`
      : "none";

    canvas.style.width = `${Math.floor(w)}px`;
    canvas.style.height = `${Math.floor(h)}px`;
    if (canvas.width === Math.floor(w*dpr) && canvas.height === Math.floor(h*dpr)) return;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
  }

  function drawDynamicTableOverlays(pr) {
    if (pr.chalkMarks) {
      for (const mk of VFX.chalkMarks) {
        const g = ctx.createRadialGradient(mk.x, mk.y, 0.5, mk.x, mk.y, mk.r);
        g.addColorStop(0, `rgba(147, 197, 253, ${mk.alpha})`);
        g.addColorStop(1, "rgba(147, 197, 253, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(mk.x, mk.y, mk.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const railLines = [
      [36, 0, 472, 0], [528, 0, 964, 0],
      [36, T.height, 472, T.height], [528, T.height, 964, T.height],
      [0, 36, 0, 464], [T.width, 36, T.width, 464]
    ];
    for (let i = 0; i < 6; i++) {
      const p = VFX.cushionPulse[i];
      if (p > 0.01) {
        const [x1, y1, x2, y2] = railLines[i];
        ctx.strokeStyle = `rgba(255, 255, 255, ${p * 0.45})`;
        ctx.lineWidth = 2 + p * 2.5;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
    }

    const st = GameEngine.state;
    const needDeclare = st.mode !== "practice" &&
                        st.mode !== "challenge" &&
                        st.phase === "AIM" &&
                        GameEngine.isPlayerOnEightBall(st.currentPlayer);
    const pulse = 0.55 + Math.sin(performance.now() * 0.006) * 0.35;

    for (const pk of Physics.pockets) {
      if (st.declaredPocket === pk.id) {
        ctx.save();
        ctx.strokeStyle = "#facc15";
        ctx.lineWidth = 3;
        ctx.shadowColor = "rgba(250, 204, 21, 0.8)";
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(pk.x, pk.y, pk.r + 6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (needDeclare && st.declaredPocket === null) {
        ctx.strokeStyle = `rgba(235, 196, 108, ${pulse})`;
        ctx.setLineDash([5, 4]);
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(pk.x, pk.y, pk.r + 6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
  }

  function drawBall(ball, allBalls, pr, targetCtx = ctx, radiusOverride = R, isRailBall = false) {
    if (ball.pocketed) return;
    const scale = ball.pocketing && ball.pocketAnim ? Math.max(0.18, 1 - ball.pocketAnim.t * 0.82) : 1;
    const alpha = ball.pocketing && ball.pocketAnim ? Math.max(0.1, 1 - ball.pocketAnim.t * 0.9) : 1;
    const r = radiusOverride * scale;

    if (pr.motionBlur && targetCtx === ctx && !ball.pocketing && !isRailBall) {
      const trail = VFX.trails.get(ball.id);
      if (trail && trail.length > 0) {
        for (let t = trail.length - 1; t >= 0; t--) {
          const pt = trail[t];
          const a = (1 - t / trail.length) * 0.14;
          targetCtx.fillStyle = BALL_COLORS[ball.id];
          targetCtx.globalAlpha = a;
          targetCtx.beginPath();
          targetCtx.arc(pt.x, pt.y, r * (0.94 - t * 0.06), 0, Math.PI * 2);
          targetCtx.fill();
        }
        targetCtx.globalAlpha = 1;
      }
    }

    targetCtx.save();
    targetCtx.globalAlpha = alpha;

    if (!ball.pocketing) {
      const offsetX = isRailBall ? 1.5 : (ball.x - T.width * 0.5) * 0.011 + 2.2;
      const offsetY = isRailBall ? 2.6 : (ball.y - T.height * 0.5) * 0.014 + 3.8;

      if (pr.shadows) {
        targetCtx.save();
        targetCtx.fillStyle = `rgba(0, 0, 0, ${CONFIG.graphics.shadowOpacity})`;
        targetCtx.shadowColor = `rgba(0, 0, 0, ${CONFIG.graphics.shadowOpacity})`;
        targetCtx.shadowBlur = isRailBall ? 3.5 : CONFIG.graphics.shadowBlur;
        targetCtx.beginPath();
        targetCtx.ellipse(ball.x + offsetX, ball.y + offsetY, r * 0.98, r * 0.92, 0, 0, Math.PI * 2);
        targetCtx.fill();
        targetCtx.restore();
      }

      if (pr.ambientOcclusion && !isRailBall) {
        const ao = targetCtx.createRadialGradient(ball.x, ball.y + 1.4, r * 0.2, ball.x, ball.y + 1.4, r * 1.05);
        ao.addColorStop(0, `rgba(0, 0, 0, ${CONFIG.graphics.ambientOcclusionAlpha})`);
        ao.addColorStop(1, "rgba(0, 0, 0, 0)");
        targetCtx.fillStyle = ao;
        targetCtx.beginPath();
        targetCtx.arc(ball.x, ball.y + 1.4, r * 1.05, 0, Math.PI * 2);
        targetCtx.fill();
      }
    }

    targetCtx.beginPath();
    targetCtx.arc(ball.x, ball.y, r, 0, Math.PI * 2);
    targetCtx.clip();

    const baseColor = BALL_COLORS[ball.id];
    const isStripe = ball.id >= 9 && ball.id <= 15;

    if (isStripe) {
      targetCtx.fillStyle = "#f5f3ec";
      targetCtx.fillRect(ball.x - r, ball.y - r, r * 2, r * 2);
      targetCtx.save();
      targetCtx.translate(ball.x, ball.y);
      const bandAngle = Math.atan2(ball.rotV.y, ball.rotV.x) + Math.PI / 2;
      targetCtx.rotate(bandAngle);
      targetCtx.fillStyle = baseColor;
      targetCtx.fillRect(-r * 1.15, -r * 0.56, r * 2.3, r * 1.12);
      targetCtx.restore();
    } else {
      targetCtx.fillStyle = baseColor;
      targetCtx.fillRect(ball.x - r, ball.y - r, r * 2, r * 2);
    }

    if (ball.id !== 0) {
      const pole = ball.rotU.z >= 0 ? ball.rotU : { x: -ball.rotU.x, y: -ball.rotU.y, z: -ball.rotU.z };
      const px = ball.x + pole.x * r * 0.72;
      const py = ball.y + pole.y * r * 0.72;
      const badgeR = r * 0.45;
      const foreshorten = Math.max(0.36, pole.z);

      targetCtx.save();
      targetCtx.translate(px, py);
      const rotAng = Math.atan2(pole.y, pole.x);
      targetCtx.rotate(rotAng);
      targetCtx.scale(foreshorten, 1);
      targetCtx.rotate(-rotAng);

      targetCtx.fillStyle = "#fbfaf6";
      targetCtx.beginPath();
      targetCtx.arc(0, 0, badgeR, 0, Math.PI * 2);
      targetCtx.fill();

      targetCtx.fillStyle = "#111317";
      targetCtx.font = `800 ${Math.max(7, Math.round(r * 0.64))}px "Avenir Next", sans-serif`;
      targetCtx.textAlign = "center";
      targetCtx.textBaseline = "middle";
      targetCtx.fillText(String(ball.id), 0, 0.6);
      targetCtx.restore();
    }

    const shade = targetCtx.createRadialGradient(
      ball.x - r * 0.34, ball.y - r * 0.34, r * 0.08,
      ball.x + r * 0.1, ball.y + r * 0.12, r * 1.05
    );
    shade.addColorStop(0, "rgba(255, 255, 255, 0.36)");
    shade.addColorStop(0.4, "rgba(255, 255, 255, 0.0)");
    shade.addColorStop(0.82, "rgba(0, 0, 0, 0.28)");
    shade.addColorStop(1, "rgba(0, 0, 0, 0.56)");
    targetCtx.fillStyle = shade;
    targetCtx.beginPath();
    targetCtx.arc(ball.x, ball.y, r, 0, Math.PI * 2);
    targetCtx.fill();

    const bounce = targetCtx.createRadialGradient(ball.x, ball.y + r * 0.72, 1, ball.x, ball.y + r * 0.72, r * 0.65);
    bounce.addColorStop(0, "rgba(255, 255, 255, 0.12)");
    bounce.addColorStop(1, "rgba(255, 255, 255, 0)");
    targetCtx.fillStyle = bounce;
    targetCtx.beginPath();
    targetCtx.arc(ball.x, ball.y, r, 0, Math.PI * 2);
    targetCtx.fill();

    const envAlpha = CONFIG.graphics.envReflectionIntensity;
    targetCtx.save();
    targetCtx.translate(ball.x - r * 0.28, ball.y - r * 0.32);
    targetCtx.rotate(-0.45);
    targetCtx.fillStyle = `rgba(255, 252, 240, ${envAlpha})`;
    targetCtx.beginPath();
    targetCtx.roundRect(-r * 0.24, -r * 0.12, r * 0.48, r * 0.22, 2);
    targetCtx.fill();
    targetCtx.restore();

    targetCtx.fillStyle = `rgba(255, 255, 255, ${CONFIG.graphics.specularIntensity})`;
    targetCtx.beginPath();
    targetCtx.ellipse(ball.x - r * 0.36, ball.y - r * 0.38, r * 0.17, r * 0.095, -Math.PI / 4, 0, Math.PI * 2);
    targetCtx.fill();

    if (pr.ballReflections && allBalls) {
      for (const other of allBalls) {
        if (other === ball || other.pocketed || other.pocketing) continue;
        const dx = other.x - ball.x;
        const dy = other.y - ball.y;
        const d = Math.hypot(dx, dy);
        if (d > r * 4.2 || d < 1) continue;
        const factor = (1 - d / (r * 4.2)) * 0.28;
        const rx = ball.x + (dx / d) * r * 0.72;
        const ry = ball.y + (dy / d) * r * 0.72;
        const refG = targetCtx.createRadialGradient(rx, ry, 0.5, rx, ry, r * 0.42);
        refG.addColorStop(0, BALL_COLORS[other.id]);
        refG.addColorStop(1, "rgba(0,0,0,0)");
        targetCtx.globalAlpha = alpha * factor;
        targetCtx.fillStyle = refG;
        targetCtx.beginPath();
        targetCtx.arc(rx, ry, r * 0.42, 0, Math.PI * 2);
        targetCtx.fill();
      }
    }

    targetCtx.restore();
  }

  // Renderizado dinámico de etiqueta y bolas mezcladas dentro de la bandeja única
  function drawSideRail(pr) {
    const { trayY, centerX } = SideRail;

    ctx.save();
    ctx.font = "800 10px 'Avenir Next', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#f2d28b";
    ctx.fillText("RETORNO", centerX, trayY + 17);
    ctx.restore();

    for (const item of SideRail.items) {
      const fakeBall = {
        id: item.id,
        x: item.x,
        y: item.y,
        pocketed: false,
        pocketing: false,
        pocketAnim: null,
        rotU: item.rotU,
        rotV: item.rotV
      };
      drawBall(fakeBall, null, { ...pr, ballReflections: false, motionBlur: false }, ctx, CONFIG.sideRail.ballRadius, true);
    }
  }

  function drawAimingAndCue(pr) {
    const st = GameEngine.state;
    const cueBall = st.balls[0];
    if (!cueBall || cueBall.pocketed) return;

    if (st.phase === "AIM" || st.phase === "SHOOTING") {
      const haloPulse = 0.24 + Math.sin(performance.now() * 0.005) * 0.08;
      const halo = ctx.createRadialGradient(cueBall.x, cueBall.y, R * 0.9, cueBall.x, cueBall.y, R + 12);
      halo.addColorStop(0, `rgba(235, 196, 108, ${haloPulse})`);
      halo.addColorStop(1, "rgba(235, 196, 108, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cueBall.x, cueBall.y, R + 12, 0, Math.PI * 2);
      ctx.fill();
    }

    if (st.phase === "BALL_IN_HAND") {
      const kitchenOnly = st.kitchenOnly;
      const valid = GameEngine.isValidCuePlacement(cueBall.x, cueBall.y, kitchenOnly);
      ctx.save();
      if (kitchenOnly) {
        ctx.fillStyle = "rgba(216, 174, 84, 0.08)";
        ctx.fillRect(0, 0, T.headStringX, T.height);
      }
      ctx.strokeStyle = valid ? "#22c55e" : "#ef4444";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(cueBall.x, cueBall.y, R + 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (st.phase !== "AIM" && st.phase !== "SHOOTING" && st.phase !== "AI_THINKING") return;

    const ray = Physics.traceAimRay(st.balls, cueBall.x, cueBall.y, st.aimAngle);
    const isLegal = !ray.hitBall || GameEngine.isLegalTarget(st.currentPlayer, ray.hitBall.id);

    ctx.save();
    const aimGrad = ctx.createLinearGradient(cueBall.x, cueBall.y, ray.ghostX, ray.ghostY);
    if (isLegal) {
      aimGrad.addColorStop(0, "rgba(255, 255, 255, 0.85)");
      aimGrad.addColorStop(0.75, "rgba(255, 255, 255, 0.48)");
      aimGrad.addColorStop(1, "rgba(235, 196, 108, 0.72)");
    } else {
      aimGrad.addColorStop(0, "rgba(239, 68, 68, 0.85)");
      aimGrad.addColorStop(1, "rgba(239, 68, 68, 0.45)");
    }
    ctx.strokeStyle = aimGrad;
    ctx.lineWidth = 1.8;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.moveTo(cueBall.x, cueBall.y);
    ctx.lineTo(ray.ghostX, ray.ghostY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = isLegal ? "rgba(255, 255, 255, 0.1)" : "rgba(239, 68, 68, 0.14)";
    ctx.beginPath();
    ctx.arc(ray.ghostX, ray.ghostY, R, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = isLegal ? "rgba(255, 255, 255, 0.8)" : "rgba(239, 68, 68, 0.9)";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    if (ray.hitType === "cushion") {
      const {x,y} = ray.hitNormal;
      const impulse = (1 + CONFIG.physics.restitutionCushion) * (ray.dirX*x + ray.dirY*y);
      ctx.strokeStyle = "#86e6ff";
      ctx.beginPath();
      ctx.moveTo(ray.ghostX,ray.ghostY);
      ctx.lineTo(ray.ghostX + 90*(ray.dirX-impulse*x),ray.ghostY + 90*(ray.dirY-impulse*y));
      ctx.stroke();
    }
    if (ray.hitType === "ball" && ray.hitBall) {
      if (isLegal) {
        const ox = ray.hitBall.x - ray.ghostX;
        const oy = ray.hitBall.y - ray.ghostY;
        const oLen = Math.hypot(ox, oy) || 1;
        const ux = ox / oLen;
        const uy = oy / oLen;
        const tipX = ray.hitBall.x + ux * 92;
        const tipY = ray.hitBall.y + uy * 92;

        const arrowGrad = ctx.createLinearGradient(ray.hitBall.x, ray.hitBall.y, tipX, tipY);
        arrowGrad.addColorStop(0, "rgba(250, 204, 21, 0.95)");
        arrowGrad.addColorStop(1, "rgba(250, 204, 21, 0.15)");
        ctx.strokeStyle = arrowGrad;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(ray.hitBall.x, ray.hitBall.y);
        ctx.lineTo(tipX, tipY);
        ctx.stroke();

        const aAng = Math.atan2(uy, ux);
        ctx.fillStyle = "rgba(250, 204, 21, 0.72)";
        ctx.beginPath();
        ctx.moveTo(tipX, tipY);
        ctx.lineTo(tipX - Math.cos(aAng - 0.45) * 8, tipY - Math.sin(aAng - 0.45) * 8);
        ctx.lineTo(tipX - Math.cos(aAng + 0.45) * 8, tipY - Math.sin(aAng + 0.45) * 8);
        ctx.closePath();
        ctx.fill();

        const dot = ray.dirX * ux + ray.dirY * uy;
        let cx = ray.dirX - dot * ux + ray.dirX * (-st.spinY * 0.45);
        let cy = ray.dirY - dot * uy + ray.dirY * (-st.spinY * 0.45);
        const cLen = Math.hypot(cx, cy);
        if (cLen > 0.08) {
          ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(ray.ghostX, ray.ghostY);
          ctx.lineTo(ray.ghostX + (cx / cLen) * 52, ray.ghostY + (cy / cLen) * 52);
          ctx.stroke();
        }
      } else {
        ctx.strokeStyle = "#ef4444";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(ray.ghostX - 6, ray.ghostY - 6);
        ctx.lineTo(ray.ghostX + 6, ray.ghostY + 6);
        ctx.moveTo(ray.ghostX + 6, ray.ghostY - 6);
        ctx.lineTo(ray.ghostX - 6, ray.ghostY + 6);
        ctx.stroke();
      }
    }
    ctx.restore();

    const cueStyle = getActiveCue();
    const pull = (st.cuePullVisual || st.power) * 78;
    const gap = R + 10 + pull;
    const cueLen = 335;

    ctx.save();
    ctx.translate(cueBall.x, cueBall.y);
    ctx.rotate(st.aimAngle + Math.PI);

    CueArsenalRenderer.drawTableCue(ctx, cueStyle.id, gap, cueLen, pr.shadows);

    ctx.restore();
  }

  function drawVFXAndAtmosphere() {
    const cb = VFX.getCueBlur();
    if (cb.timer > 0) {
      ctx.save();
      ctx.translate(cb.pos.x, cb.pos.y);
      ctx.rotate(cb.angle + Math.PI);
      ctx.globalAlpha = cb.timer * 2.2;
      const blurG = ctx.createLinearGradient(10, 0, 120, 0);
      blurG.addColorStop(0, "rgba(255, 255, 255, 0.55)");
      blurG.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = blurG;
      ctx.fillRect(8, -2.5, 112, 5);
      ctx.restore();
    }

    for (const s of VFX.shockwaves) {
      const p = 1 - s.life / s.maxLife;
      const r = s.r + (s.maxR - s.r) * p;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - p);
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 2.2 * (1 - p) + 0.6;
      ctx.beginPath();
      ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (const p of VFX.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawLightingAndPostFX(pr) {
    const lamp = ctx.createRadialGradient(
      tableW * 0.5, logicalH * 0.48, 80,
      tableW * 0.5, logicalH * 0.5, tableW * 0.65
    );
    lamp.addColorStop(0, `rgba(255, 246, 224, ${CONFIG.graphics.lampLightIntensity})`);
    lamp.addColorStop(0.55, "rgba(255, 246, 224, 0.02)");
    lamp.addColorStop(1, `rgba(6, 4, 2, ${CONFIG.graphics.vignetteStrength})`);
    ctx.fillStyle = lamp;
    ctx.fillRect(0, 0, logicalW, logicalH);

    if (pr.dustMotes) {
      for (const m of VFX.dustMotes) {
        const distCenter = Math.hypot((m.x - tableW * 0.5) / (tableW * 0.5), (m.y - logicalH * 0.5) / (logicalH * 0.5));
        const alpha = Math.max(0, (1 - distCenter * 0.9) * (0.14 + Math.sin(m.phase) * 0.06));
        if (alpha <= 0.01) continue;
        ctx.fillStyle = `rgba(255, 244, 214, ${alpha})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

  }

  function render() {
    // When paused keep the final frame unless size, quality or equipment changed.
    if (GameEngine.state.paused && cacheKey && roomBgKey && canvas.width === roomBgCanvas.width && canvas.height === roomBgCanvas.height) return;
    const felt = getActiveFelt();
    const wood = getActiveWood();
    const pr = getPreset();


    const table = ensureTableCache(felt, wood, pr);
    const bg = ensureScene(canvas.width, canvas.height, pr, table);
    ctx.drawImage(bg, 0, 0);

    ctx.save();
    ctx.scale(canvas.width / logicalW, canvas.height / logicalH);

    // Bolas en bandeja lateral
    drawSideRail(pr);

    ctx.save();
    ctx.translate(T.railMargin, T.railMargin);

    drawDynamicTableOverlays(pr);

    const balls = GameEngine.state.balls;
    for (let i = 1; i < balls.length; i++) drawBall(balls[i], balls, pr);
    if (balls[0]) drawBall(balls[0], balls, pr);

    drawAimingAndCue(pr);
    if (pr.particles) drawVFXAndAtmosphere();

    ctx.restore();

    drawLightingAndPostFX(pr);
    ctx.restore();
  }

  function clientToTable(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const lx = ((clientX - rect.left) / rect.width) * logicalW - T.railMargin;
    const ly = ((clientY - rect.top) / rect.height) * logicalH - T.railMargin;
    return { x: lx, y: ly };
  }

  function design(skin,scale) {
    const felt = CONFIG.shop.felts.find(f=>f.id===skin.felt);
    const wood = CONFIG.shop.woods.find(w=>w.id===skin.wood);
    return paintTable(felt,wood,skin,scale);
  }

  function previewEquipment(skin) {
    const felt = getActiveFelt();
    const wood = getActiveWood();
    const cue = getActiveCue();
    const table = skin ? design(skin,1) : ensureTableCache(felt, wood, getPreset());
    const view = document.getElementById("equipment-view");
    const pen = view.getContext("2d");
    pen.clearRect(0, 0, view.width, view.height);
    pen.save();
    const scale = view.width / tableW;
    pen.scale(scale, scale);
    pen.drawImage(table, 0, 0, logicalW, logicalH);
    pen.translate(tableW * .15, logicalH * .68);
    pen.rotate(-.27);
    CueArsenalRenderer.drawTableCue(pen, cue.id, 0, tableW * .72, true);
    pen.restore();
    document.getElementById("active-cloth").textContent = skin?.name ?? felt.name;
    document.getElementById("active-frame").textContent = skin?.lore ?? wood.name;
    document.getElementById("active-stick").textContent = cue.name;
  }

  return { design, previewEquipment, canvas, resize, render, drawBall, clientToTable, invalidateCache, getActiveFelt, getActiveWood };
})();
