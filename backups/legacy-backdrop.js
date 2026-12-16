import { Physics } from "../physics/world.js";
import { Renderer } from "./table.js";

export const MenuBackdrop = (() => {
  const canvas = document.getElementById("menu-bg-canvas");
  const ctx = canvas.getContext("2d");
  let bgCanvas = null;
  let bgKey = "";
  let dust = [];
  let sparkles = [];
  let rollingBall = null;
  let w = 1280;
  let h = 720;

  function init() {
    resize();
    rollingBall = Physics.createBall(9, 0.25, 0.28);
    rollingBall.vx = 0.00055;
    rollingBall.vy = 0.00018;

    dust = [];
    for (let i = 0; i < 34; i++) {
      dust.push({
        x: Math.random(),
        y: 0.08 + Math.random() * 0.72,
        r: 0.8 + Math.random() * 1.6,
        p: Math.random() * Math.PI * 2,
        sp: 0.5 + Math.random() * 0.9
      });
    }
    sparkles = [];
    for (let i = 0; i < 10; i++) {
      sparkles.push({
        x: 0.2 + Math.random() * 0.6,
        y: 0.12 + Math.random() * 0.45,
        p: Math.random() * Math.PI * 2
      });
    }
  }

  function resize() {
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    w = Math.max(100, window.innerWidth);
    h = Math.max(100, window.innerHeight);
    canvas.width = Math.max(1, Math.floor(w * dpr));
    canvas.height = Math.max(1, Math.floor(h * dpr));
    bgKey = "";
  }

  function getTableGeometry() {
    const horizonY = h * 0.57;
    const fTL = { x: -w * 0.04, y: horizonY + 14 };
    const fTR = { x: w * 0.94,  y: horizonY + 26 };
    const fBR = { x: w * 0.76,  y: h * 0.88 };
    const fBL = { x: -w * 0.08, y: h * 0.98 };
    return { horizonY, fTL, fTR, fBR, fBL };
  }

  function buildStaticScene(felt, wood) {
    if (!bgCanvas) bgCanvas = document.createElement("canvas");
    bgCanvas.width = Math.max(1, canvas.width);
    bgCanvas.height = Math.max(1, canvas.height);
    const bctx = bgCanvas.getContext("2d");
    const scale = canvas.width / Math.max(1, w);
    bctx.save();
    bctx.scale(scale, scale);

    const { horizonY, fTL, fTR, fBR, fBL } = getTableGeometry();

    // 1. Cielo cálido al atardecer con atmósfera de club clásico
    const sky = bctx.createLinearGradient(0, 0, 0, horizonY + 40);
    sky.addColorStop(0, "#1d0c16");
    sky.addColorStop(0.28, "#4c1b22");
    sky.addColorStop(0.62, "#9a3b2a");
    sky.addColorStop(0.88, "#d46c38");
    sky.addColorStop(1, "#e89752");
    bctx.fillStyle = sky;
    bctx.fillRect(0, 0, w, horizonY + 45);

    // Halo solar cálido detrás de la silueta
    const sunG = bctx.createRadialGradient(w * 0.56, horizonY - 40, 20, w * 0.56, horizonY - 20, w * 0.45);
    sunG.addColorStop(0, "rgba(255, 224, 150, 0.34)");
    sunG.addColorStop(0.5, "rgba(235, 130, 72, 0.14)");
    sunG.addColorStop(1, "rgba(0, 0, 0, 0)");
    bctx.fillStyle = sunG;
    bctx.fillRect(0, 0, w, horizonY + 45);

    // Montañas lejanas en bruma
    bctx.fillStyle = "rgba(92, 34, 34, 0.55)";
    bctx.beginPath();
    bctx.moveTo(0, horizonY);
    bctx.lineTo(w * 0.14, horizonY - 95);
    bctx.lineTo(w * 0.28, horizonY - 40);
    bctx.lineTo(w * 0.48, horizonY - 120);
    bctx.lineTo(w * 0.66, horizonY - 52);
    bctx.lineTo(w * 0.85, horizonY - 135);
    bctx.lineTo(w, horizonY - 70);
    bctx.lineTo(w, horizonY + 30);
    bctx.lineTo(0, horizonY + 30);
    bctx.closePath();
    bctx.fill();

    // Pabellón clásico / silueta arquitectónica a la derecha
    const px = w * 0.78;
    const py = horizonY - 20;
    bctx.fillStyle = "#361215";
    bctx.fillRect(px - 68, py - 86, 136, 98);
    for (let tier = 0; tier < 3; tier++) {
      const ty = py - 86 - tier * 34;
      const tw = 96 - tier * 20;
      bctx.beginPath();
      bctx.moveTo(px - tw, ty + 14);
      bctx.quadraticCurveTo(px - tw * 0.45, ty + 2, px, ty - 16);
      bctx.quadraticCurveTo(px + tw * 0.45, ty + 2, px + tw, ty + 14);
      bctx.lineTo(px + tw * 0.72, ty + 22);
      bctx.lineTo(px - tw * 0.72, ty + 22);
      bctx.closePath();
      bctx.fill();
    }
    // Ventanales cálidos del pabellón
    bctx.fillStyle = "rgba(253, 198, 92, 0.35)";
    for (let i = -2; i <= 2; i++) {
      bctx.fillRect(px + i * 22 - 6, py - 58, 12, 22);
    }

    // Siluetas de pinos / arboleda en ambos extremos
    bctx.fillStyle = "#200b0f";
    bctx.beginPath();
    bctx.moveTo(0, horizonY + 18);
    bctx.lineTo(0, horizonY - 190);
    bctx.quadraticCurveTo(w * 0.08, horizonY - 165, w * 0.13, horizonY - 110);
    bctx.quadraticCurveTo(w * 0.19, horizonY - 125, w * 0.24, horizonY - 60);
    bctx.lineTo(w * 0.32, horizonY + 18);
    bctx.closePath();
    bctx.fill();

    bctx.beginPath();
    bctx.moveTo(w, horizonY + 18);
    bctx.lineTo(w, horizonY - 150);
    bctx.quadraticCurveTo(w * 0.91, horizonY - 135, w * 0.87, horizonY - 75);
    bctx.lineTo(w * 0.65, horizonY + 18);
    bctx.closePath();
    bctx.fill();

    // Bruma cálida en el horizonte
    const mist = bctx.createLinearGradient(0, horizonY - 60, 0, horizonY + 28);
    mist.addColorStop(0, "rgba(232, 148, 84, 0)");
    mist.addColorStop(0.7, "rgba(232, 148, 84, 0.38)");
    mist.addColorStop(1, "rgba(24, 14, 10, 0.85)");
    bctx.fillStyle = mist;
    bctx.fillRect(0, horizonY - 60, w, 90);

    // Suelo oscuro inferior bajo la mesa
    bctx.fillStyle = "#0e0807";
    bctx.fillRect(0, horizonY + 20, w, h - horizonY);

    // 2. MESA DE BILLAR EN PERSPECTIVA BAJA
    // Marco exterior derecho e inferior en madera lacada oscura
    const railGrad = bctx.createLinearGradient(w * 0.5, horizonY, w, h);
    railGrad.addColorStop(0, wood.light);
    railGrad.addColorStop(0.45, wood.mid);
    railGrad.addColorStop(1, "#1a0b07");
    bctx.fillStyle = railGrad;
    bctx.beginPath();
    bctx.moveTo(0, horizonY - 6);
    bctx.lineTo(w * 1.04, horizonY + 14);
    bctx.lineTo(w * 1.04, h + 10);
    bctx.lineTo(0, h + 10);
    bctx.closePath();
    bctx.fill();

    // Banda superior horizontal de madera al fondo
    const backWood = bctx.createLinearGradient(0, horizonY - 6, 0, horizonY + 34);
    backWood.addColorStop(0, "#4e2919");
    backWood.addColorStop(0.5, wood.mid);
    backWood.addColorStop(1, "#1e0d08");
    bctx.fillStyle = backWood;
    bctx.beginPath();
    bctx.moveTo(0, horizonY - 6);
    bctx.lineTo(w, horizonY + 14);
    bctx.lineTo(w, horizonY + 42);
    bctx.lineTo(0, horizonY + 22);
    bctx.closePath();
    bctx.fill();

    // Tapete interior vibrante (verde-turquesa clásico o adaptado al tapete activo)
    const useTealClassic = felt.id === "emerald";
    const feltC1 = useTealClassic ? "#249c8d" : felt.light;
    const feltC2 = useTealClassic ? "#146e66" : felt.mid;
    const feltC3 = useTealClassic ? "#093c3a" : felt.dark;
    const feltG = bctx.createRadialGradient(w * 0.44, h * 0.72, 30, w * 0.46, h * 0.78, w * 0.58);
    feltG.addColorStop(0, feltC1);
    feltG.addColorStop(0.58, feltC2);
    feltG.addColorStop(1, feltC3);

    bctx.fillStyle = feltG;
    bctx.beginPath();
    bctx.moveTo(fTL.x, fTL.y);
    bctx.lineTo(fTR.x, fTR.y);
    bctx.lineTo(fBR.x, fBR.y);
    bctx.lineTo(fBL.x, fBL.y);
    bctx.closePath();
    bctx.fill();

    // Textura sutil de fibras sobre el tapete
    bctx.save();
    bctx.clip();
    for (let i = 0; i < 480; i++) {
      const rx = Math.random() * w;
      const ry = horizonY + Math.random() * (h - horizonY);
      bctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.025)" : "rgba(0,0,0,0.035)";
      bctx.fillRect(rx, ry, 2, 1.5);
    }
    bctx.restore();

    // Cojín biselado de la banda derecha (en perspectiva hacia esquina derecha)
    bctx.fillStyle = useTealClassic ? "#1b8a7d" : felt.light;
    bctx.beginPath();
    bctx.moveTo(fTR.x - 16, fTR.y);
    bctx.lineTo(fTR.x + 24, fTR.y + 8);
    bctx.lineTo(fBR.x + 42, fBR.y + 8);
    bctx.lineTo(fBR.x - 12, fBR.y);
    bctx.closePath();
    bctx.fill();

    // Sombra interior bajo el cojín superior y derecho
    const edgeShadow = bctx.createLinearGradient(0, fTL.y, 0, fTL.y + 30);
    edgeShadow.addColorStop(0, "rgba(0,0,0,0.46)");
    edgeShadow.addColorStop(1, "rgba(0,0,0,0)");
    bctx.fillStyle = edgeShadow;
    bctx.beginPath();
    bctx.moveTo(fTL.x, fTL.y);
    bctx.lineTo(fTR.x, fTR.y);
    bctx.lineTo(fTR.x - 18, fTR.y + 28);
    bctx.lineTo(fTL.x, fTL.y + 28);
    bctx.closePath();
    bctx.fill();

    // Escuadra metálica de latón dorado en la tronera derecha + filete ornamental dorado en la madera
    const cornerX = fTR.x + 12;
    const cornerY = fTR.y + 4;
    const brassG = bctx.createLinearGradient(cornerX - 24, cornerY, cornerX + 68, cornerY + 34);
    brassG.addColorStop(0, "#fef08a");
    brassG.addColorStop(0.5, "#d97706");
    brassG.addColorStop(1, "#78350f");
    bctx.fillStyle = brassG;
    bctx.beginPath();
    bctx.moveTo(cornerX - 26, cornerY - 4);
    bctx.lineTo(cornerX + 46, cornerY + 4);
    bctx.lineTo(cornerX + 78, cornerY + 34);
    bctx.lineTo(cornerX + 18, cornerY + 30);
    bctx.closePath();
    bctx.fill();
    bctx.strokeStyle = "#fde68a";
    bctx.lineWidth = 1.5;
    bctx.stroke();

    // Filete dorado ornamental sobre el brazo derecho de madera
    bctx.strokeStyle = "#d99b38";
    bctx.lineWidth = 2.2;
    bctx.beginPath();
    bctx.moveTo(cornerX + 44, cornerY + 26);
    bctx.lineTo(w * 0.99, h * 0.94);
    bctx.stroke();
    bctx.beginPath();
    bctx.moveTo(cornerX + 62, cornerY + 36);
    bctx.quadraticCurveTo(cornerX + 94, cornerY + 56, w * 0.94, h * 0.88);
    bctx.stroke();

    // Tronera derecha oscura profunda
    bctx.fillStyle = "#060403";
    bctx.beginPath();
    bctx.ellipse(cornerX - 4, cornerY + 12, 24, 11, 0.25, 0, Math.PI * 2);
    bctx.fill();

    bctx.restore();
  }

  function drawForegroundBall(id, x, y, r, rotAng, blurPx) {
    ctx.save();
    // Sombra de contacto realista sobre el tapete
    const sh = ctx.createRadialGradient(x + r * 0.14, y + r * 0.86, r * 0.1, x + r * 0.14, y + r * 0.86, r * 1.15);
    sh.addColorStop(0, "rgba(0, 0, 0, 0.65)");
    sh.addColorStop(0.55, "rgba(0, 0, 0, 0.28)");
    sh.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.ellipse(x + r * 0.14, y + r * 0.86, r * 1.08, r * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();

    if (blurPx > 0 && ctx.filter !== undefined) {
      ctx.filter = `blur(${blurPx}px)`;
    }

    const ballObj = {
      id,
      x,
      y,
      pocketed: false,
      pocketing: false,
      pocketAnim: null,
      rotU: { x: Math.sin(rotAng) * 0.24, y: -0.18, z: 0.95 },
      rotV: { x: Math.cos(rotAng) * 0.2, y: -0.96, z: 0.18 }
    };
    Renderer.drawBall(ballObj, null, { shadows: false, ambientOcclusion: false, ballReflections: false, motionBlur: false }, ctx, r, true);
    ctx.restore();
  }

  function tickAndRender() {
    const felt = Renderer.getActiveFelt();
    const wood = Renderer.getActiveWood();
    const key = `${canvas.width}x${canvas.height}_${felt.id}_${wood.id}`;
    if (bgKey !== key) {
      buildStaticScene(felt, wood);
      bgKey = key;
    }

    const scale = canvas.width / Math.max(1, w);
    const now = performance.now() * 0.001;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (bgCanvas && bgCanvas.width > 0 && bgCanvas.height > 0) {
      ctx.drawImage(bgCanvas, 0, 0);
    }

    ctx.save();
    ctx.scale(scale, scale);

    const { horizonY, fTL, fTR, fBR, fBL } = getTableGeometry();

    // Haz de luz cálido de la lámpara sobre el centro de la escena
    const beam = ctx.createRadialGradient(w * 0.5, h * 0.18, 20, w * 0.5, h * 0.64, w * 0.46);
    beam.addColorStop(0, "rgba(255, 224, 150, 0.18)");
    beam.addColorStop(0.55, "rgba(255, 196, 110, 0.06)");
    beam.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = beam;
    ctx.fillRect(0, 0, w, h);

    // Bola lejana rodando suavemente al fondo del tapete
    if (rollingBall) {
      rollingBall.x += rollingBall.vx;
      rollingBall.y += rollingBall.vy;
      if (rollingBall.x < 0.18 || rollingBall.x > 0.72) rollingBall.vx *= -1;
      if (rollingBall.y < 0.16 || rollingBall.y > 0.42) rollingBall.vy *= -1;
      const lx = fTL.x + (fBL.x - fTL.x) * rollingBall.y;
      const rx = fTR.x + (fBR.x - fTR.x) * rollingBall.y;
      const bx = lx + (rx - lx) * rollingBall.x;
      const by = fTL.y + (fBL.y - fTL.y) * rollingBall.y;
      Physics.updateBallRotation(rollingBall, rollingBall.vx * 65, rollingBall.vy * 65);
      Renderer.drawBall({ ...rollingBall, x: bx, y: by }, null, { shadows: true, ambientOcclusion: false, ballReflections: false }, ctx, 12 + rollingBall.y * 8, true);
    }

    // Bolas grandes en primer plano con profundidad de campo (como en la imagen de referencia)
    const s = Math.min(1.12, Math.max(0.74, w / 1280));
    // Atrás izquierda: Bola 1 amarilla y Bola 8 negra
    drawForegroundBall(1, w * 0.215, h * 0.70, 29 * s, -0.35 + Math.sin(now * 0.25) * 0.04, 0.4);
    drawForegroundBall(8, w * 0.256, h * 0.755, 31 * s, 0.2 + Math.cos(now * 0.2) * 0.04, 0.3);
    // Derecha sobre el tapete cerca de la banda: Bola 15 rayada burdeos
    drawForegroundBall(15, w * 0.79, h * 0.75, 31 * s, -0.42, 0.3);
    // Primerísimo plano izquierda: Bola blanca grande con leve desenfoque de profundidad de campo
    drawForegroundBall(0, w * 0.132, h * 0.84, 46 * s, 0, 1.3);

    // Motas cálidas flotando bajo la lámpara y destellos dorados suaves
    for (const d of dust) {
      const mx = d.x * w + Math.cos(now * 0.35 * d.sp + d.p) * 8;
      const my = d.y * h + Math.sin(now * 0.65 * d.sp + d.p) * 7;
      const a = 0.09 + Math.sin(now * 1.4 + d.p) * 0.06;
      ctx.fillStyle = `rgba(255, 232, 175, ${Math.max(0.02, a)})`;
      ctx.beginPath();
      ctx.arc(mx, my, d.r, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const sp of sparkles) {
      const pulse = Math.max(0, Math.sin(now * 1.8 + sp.p));
      if (pulse < 0.45) continue;
      const sx = sp.x * w;
      const sy = sp.y * h;
      const alpha = (pulse - 0.45) * 0.9;
      ctx.fillStyle = `rgba(255, 244, 190, ${alpha})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Viñeteado cinematográfico suave en los bordes
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.48, w * 0.28, w * 0.5, h * 0.5, w * 0.72);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(6, 2, 2, 0.52)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    ctx.restore();
  }

  return { init, resize, tickAndRender };
})();
