
export const CueArsenalRenderer = (() => {
  const BASE_W = 1040;
  const BASE_H = 220;
  const CY = 110;
  const X_TIP = 44;
  const X_BUTT = 972;
  const CUE_LEN = X_BUTT - X_TIP; // 928
  const spriteCache = new Map();

  function xAt(t) { return X_TIP + t * CUE_LEN; }
  function baseR(t) { return 3.6 + t * 10.6; }

  function vGrad(ctx, y1, y2, stops) {
    const g = ctx.createLinearGradient(0, y1, 0, y2);
    for (const [pos, col] of stops) g.addColorStop(pos, col);
    return g;
  }

  function drawPolygon(ctx, pts, fill, stroke, lw = 1.2) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.lineJoin = "round"; ctx.stroke(); }
  }

  // Espina / púa metálica biselada con doble faceta (luz arriba, sombra abajo)
  function drawFacetedBlade(ctx, ptsUpper, ptsLower, colLight, colDark, edgeCol) {
    drawPolygon(ctx, ptsUpper, colLight, edgeCol, 0.9);
    drawPolygon(ctx, ptsLower, colDark, "rgba(0,0,0,0.65)", 0.9);
  }

  // Garra o cuerno curvo biselado en 3D
  function drawCurvedHorn(ctx, bx, by, mx, my, tx, ty, wBase, colLit, colDark, rimCol) {
    const dir = ty >= by ? 1 : -1;
    // Mitad exterior iluminada
    ctx.beginPath();
    ctx.moveTo(bx - wBase * 0.5, by);
    ctx.quadraticCurveTo(mx, my - dir * wBase * 0.35, tx, ty);
    ctx.quadraticCurveTo(mx + wBase * 0.15, my, bx + wBase * 0.1, by);
    ctx.closePath();
    ctx.fillStyle = colLit;
    ctx.fill();
    ctx.strokeStyle = rimCol;
    ctx.lineWidth = 1;
    ctx.stroke();

    // Mitad interior sombreada (cresta 3D central)
    ctx.beginPath();
    ctx.moveTo(bx + wBase * 0.1, by);
    ctx.quadraticCurveTo(mx + wBase * 0.15, my, tx, ty);
    ctx.quadraticCurveTo(mx + wBase * 0.55, my + dir * wBase * 0.25, bx + wBase * 0.55, by);
    ctx.closePath();
    ctx.fillStyle = colDark;
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.75)";
    ctx.lineWidth = 0.9;
    ctx.stroke();
  }

  // Cristal facetado luminoso con reflejo interno
  function drawFacetedCrystal(ctx, pts, cTop, cMid, cBot, rimCol) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    let minY = Infinity, maxY = -Infinity, cx = 0, cy = 0;
    for (const p of pts) {
      if (p[1] < minY) minY = p[1];
      if (p[1] > maxY) maxY = p[1];
      cx += p[0]; cy += p[1];
    }
    cx /= pts.length; cy /= pts.length;
    const g = vGrad(ctx, minY, maxY, [[0, cTop], [0.45, cMid], [1, cBot]]);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = rimCol;
    ctx.lineWidth = 1.1;
    ctx.stroke();

    // Facetas internas
    ctx.strokeStyle = "rgba(255,255,255,0.48)";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    for (let i = 0; i < pts.length; i += 2) {
      ctx.moveTo(pts[i][0], pts[i][1]);
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Gema esférica/ovalada en bisel metálico
  function drawSocketedCore(ctx, x, y, rx, ry, colBright, colMid, colDark, bezelCol) {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(x, y, rx + 3.5, ry + 3.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#0b0d13";
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = bezelCol;
    ctx.stroke();

    const g = ctx.createRadialGradient(x - rx * 0.3, y - ry * 0.35, 1, x, y, Math.max(rx, ry));
    g.addColorStop(0, "#ffffff");
    g.addColorStop(0.28, colBright);
    g.addColorStop(0.7, colMid);
    g.addColorStop(1, colDark);
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();

    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.beginPath();
    ctx.ellipse(x - rx * 0.32, y - ry * 0.32, rx * 0.28, ry * 0.2, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Anillo mecánico 3D cilíndrico con remaches
  function drawMechRing(ctx, x, w, r, palette, rivets = true) {
    const g = vGrad(ctx, CY - r, CY + r, palette);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(x - w * 0.5, CY - r, w, r * 2, 2.5);
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.8)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.fillRect(x - w * 0.4, CY - r + 1.2, w * 0.8, 1.4);
    if (rivets && r >= 8) {
      const dots = [-r * 0.55, 0, r * 0.55];
      for (const dy of dots) {
        ctx.beginPath();
        ctx.arc(x, CY + dy, 1.4, 0, Math.PI * 2);
        ctx.fillStyle = "#090b10";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x - 0.3, CY + dy - 0.3, 0.7, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255,255,255,0.7)";
        ctx.fill();
      }
    }
  }

  // Punta y casquillo agresivo (no cilindro plano)
  function drawCustomTip(ctx, collarStops, finColLit, finColDark, rimCol) {
    // Suela de tiza azul/titanio
    ctx.fillStyle = vGrad(ctx, CY - 4, CY + 4, [[0, "#93c5fd"], [0.4, "#2563eb"], [1, "#0f172a"]]);
    ctx.beginPath();
    ctx.roundRect(X_TIP, CY - 3.6, 8, 7.2, [4, 0, 0, 4]);
    ctx.fill();
    // Casquillo metálico estriado
    ctx.fillStyle = vGrad(ctx, CY - 4.5, CY + 4.5, collarStops);
    ctx.beginPath();
    ctx.roundRect(X_TIP + 8, CY - 4.2, 16, 8.4, 1);
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.7)";
    ctx.lineWidth = 0.8;
    ctx.stroke();
    // Micro-aletas delanteras detrás del casquillo
    drawFacetedBlade(ctx,
      [[X_TIP + 20, CY - 4], [X_TIP + 42, CY - 11], [X_TIP + 48, CY - 4.5]],
      [[X_TIP + 20, CY - 4], [X_TIP + 48, CY - 4.5], [X_TIP + 36, CY - 2]],
      finColLit, finColDark, rimCol
    );
    drawFacetedBlade(ctx,
      [[X_TIP + 20, CY + 4], [X_TIP + 48, CY + 4.5], [X_TIP + 36, CY + 2]],
      [[X_TIP + 20, CY + 4], [X_TIP + 42, CY + 11], [X_TIP + 48, CY + 4.5]],
      finColDark, finColLit, rimCol
    );
  }

  // =====================================================================
  // 1. DRAGON INFERNO: Escamas metálicas, espinas dorsales, cuernos y garras
  // =====================================================================
  function drawDragonInferno(ctx) {
    const goldStop = [[0, "#fef3c7"], [0.22, "#f59e0b"], [0.55, "#b45309"], [0.85, "#451a03"], [1, "#f59e0b"]];
    const crimsonStop = [[0, "#fca5a5"], [0.2, "#dc2626"], [0.55, "#7f1d1d"], [0.88, "#290707"], [1, "#991b1b"]];
    const ironStop = [[0, "#cbd5e1"], [0.2, "#475569"], [0.55, "#1e293b"], [0.9, "#090c12"], [1, "#334155"]];

    // --- Espinas dorsales dentadas en todo el fuste ---
    for (let i = 0; i < 8; i++) {
      const t = 0.1 + i * 0.044;
      const x = xAt(t);
      const r = baseR(t);
      const h = 7 + (i % 3) * 3.5;
      drawFacetedBlade(ctx,
        [[x - 10, CY - r + 1], [x + 8, CY - r - h], [x + 15, CY - r + 1]],
        [[x - 4, CY - r + 1], [x + 8, CY - r - h], [x + 15, CY - r + 1]],
        "#fca5a5", "#7f1d1d", "#fbbf24"
      );
      if (i % 2 === 1) {
        drawFacetedBlade(ctx,
          [[x - 6, CY + r - 1], [x + 10, CY + r + h * 0.85], [x + 14, CY + r - 1]],
          [[x - 6, CY + r - 1], [x + 4, CY + r + h * 0.85], [x + 14, CY + r - 1]],
          "#f59e0b", "#451a03", "#fed7aa"
        );
      }
    }

    // --- Grandes cuernos curvos del puente central (t = 0.45..0.57) ---
    const gx = xAt(0.49);
    drawCurvedHorn(ctx, gx - 18, CY - 10, gx + 10, CY - 46, gx + 54, CY - 58, 22, "#f87171", "#450a0a", "#fde68a");
    drawCurvedHorn(ctx, gx + 18, CY - 10, gx + 48, CY - 34, gx + 78, CY - 38, 14, "#fbbf24", "#78350f", "#fef3c7");
    drawCurvedHorn(ctx, gx - 18, CY + 10, gx + 10, CY + 46, gx + 54, CY + 58, 22, "#dc2626", "#2a0606", "#fb923c");
    drawCurvedHorn(ctx, gx + 18, CY + 10, gx + 48, CY + 34, gx + 78, CY + 38, 14, "#d97706", "#451a03", "#fde68a");

    // --- Garras asimétricas en el cuerpo trasero ---
    for (let i = 0; i < 4; i++) {
      const t = 0.62 + i * 0.062;
      const x = xAt(t);
      const dir = i % 2 === 0 ? -1 : 1;
      drawCurvedHorn(ctx, x - 8, CY + dir * 11, x + 14, CY + dir * (24 + i * 2), x + 36, CY + dir * (28 + i * 2), 12, "#fb923c", "#431407", "#fef08a");
    }

    // --- Corona trasera: Triple Garra de Dragón y Alas de Fuego metálicas ---
    const bx = xAt(0.87);
    drawCurvedHorn(ctx, bx - 6, CY - 12, bx + 44, CY - 54, X_BUTT + 20, CY - 52, 26, "#ef4444", "#450a0a", "#fef08a");
    drawCurvedHorn(ctx, bx - 6, CY + 12, bx + 44, CY + 54, X_BUTT + 20, CY + 52, 26, "#b91c1c", "#2a0606", "#fb923c");
    drawFacetedBlade(ctx,
      [[bx + 24, CY - 14], [X_BUTT + 38, CY], [bx + 24, CY]],
      [[bx + 24, CY], [X_BUTT + 38, CY], [bx + 24, CY + 14]],
      "#fde68a", "#92400e", "#ffffff"
    );

    // --- Cuerpo acorazado base con escamas superpuestas ---
    ctx.fillStyle = vGrad(ctx, CY - 15, CY + 15, ironStop);
    ctx.beginPath();
    ctx.moveTo(xAt(0.03), CY - 4.2);
    ctx.lineTo(xAt(0.92), CY - 14.5);
    ctx.lineTo(xAt(0.92), CY + 14.5);
    ctx.lineTo(xAt(0.03), CY + 4.2);
    ctx.closePath();
    ctx.fill();

    // Ranura incandescente longitudinal de magma
    ctx.fillStyle = vGrad(ctx, CY - 4, CY + 4, [[0, "#ea580c"], [0.5, "#fef08a"], [1, "#dc2626"]]);
    ctx.fillRect(xAt(0.06), CY - 2.3, CUE_LEN * 0.78, 4.6);

    // Escamas metálicas individuales a lo largo del fuste y empuñadura
    for (let t = 0.07; t < 0.84; t += 0.026) {
      const sx = xAt(t);
      const sr = baseR(t) + 1.2;
      const isGold = Math.round(t * 40) % 4 === 0;
      ctx.fillStyle = vGrad(ctx, CY - sr, CY + sr, isGold ? goldStop : crimsonStop);
      ctx.beginPath();
      ctx.moveTo(sx, CY - sr);
      ctx.lineTo(sx + 13, CY - sr * 0.55);
      ctx.lineTo(sx + 18, CY);
      ctx.lineTo(sx + 13, CY + sr * 0.55);
      ctx.lineTo(sx, CY + sr);
      ctx.lineTo(sx + 5, CY);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#180804";
      ctx.lineWidth = 0.9;
      ctx.stroke();
    }

    // Placas blindadas del puente central + gema de magma
    drawPolygon(ctx, [
      [gx - 30, CY - 13], [gx - 8, CY - 19], [gx + 22, CY - 19],
      [gx + 36, CY], [gx + 22, CY + 19], [gx - 8, CY + 19], [gx - 30, CY + 13]
    ], vGrad(ctx, CY - 19, CY + 19, goldStop), "#1f0d04", 1.5);
    drawSocketedCore(ctx, gx + 4, CY, 14, 10, "#fef08a", "#f97316", "#7f1d1d", "#fbbf24");

    // Anillos mecánicos forjados y remaches
    drawMechRing(ctx, xAt(0.42), 10, 12, goldStop);
    drawMechRing(ctx, xAt(0.58), 11, 14, goldStop);
    drawMechRing(ctx, xAt(0.84), 14, 16.5, goldStop);
    drawSocketedCore(ctx, xAt(0.93), CY, 11, 11, "#fff7ed", "#ef4444", "#450a0a", "#fbbf24");

    drawCustomTip(ctx, goldStop, "#f87171", "#7f1d1d", "#fde68a");
  }

  // =====================================================================
  // 2. CRYSTAL BLADE: Cuchillas cristalinas rosa/violeta + chasis cromado
  // =====================================================================
  function drawCrystalBlade(ctx) {
    const chromeStop = [[0, "#ffffff"], [0.2, "#cbd5e1"], [0.48, "#475569"], [0.8, "#0f172a"], [1, "#94a3b8"]];
    const darkMetal = [[0, "#64748b"], [0.25, "#1e293b"], [0.65, "#090d16"], [1, "#334155"]];

    // --- Cuchillas laterales de cristal en todo el fuste ---
    const shaftSpikes = [0.12, 0.21, 0.30, 0.38];
    shaftSpikes.forEach((t, idx) => {
      const x = xAt(t);
      const r = baseR(t);
      const dir = idx % 2 === 0 ? -1 : 1;
      drawFacetedCrystal(ctx, [
        [x - 14, CY + dir * (r - 1)],
        [x + 6, CY + dir * (r + 17 + idx * 2)],
        [x + 26, CY + dir * (r + 6)],
        [x + 12, CY + dir * (r - 1)]
      ], "#fdf4ff", "#e879f9", "#701a75", "#f5d0fe");
      // Aleta opuesta más pequeña (asimetría)
      drawFacetedBlade(ctx,
        [[x - 6, CY - dir * (r - 1)], [x + 10, CY - dir * (r + 9)], [x + 18, CY - dir * (r - 1)]],
        [[x - 6, CY - dir * (r - 1)], [x + 6, CY - dir * (r + 9)], [x + 18, CY - dir * (r - 1)]],
        "#f8fafc", "#334155", "#cbd5e1"
      );
    });

    // --- Grandes alas-cuchilla cristalinas en el puente central ---
    const gx = xAt(0.50);
    // Alas superiores de cristal
    drawFacetedCrystal(ctx, [
      [gx - 28, CY - 10], [gx + 10, CY - 58], [gx + 76, CY - 44], [gx + 34, CY - 12]
    ], "#ffffff", "#f472b6", "#86198f", "#fbcfe8");
    drawFacetedCrystal(ctx, [
      [gx - 12, CY - 10], [gx + 20, CY - 38], [gx + 54, CY - 28], [gx + 22, CY - 10]
    ], "#fae8ff", "#c084fc", "#4c1d95", "#e9d5ff");
    // Alas inferiores de cristal
    drawFacetedCrystal(ctx, [
      [gx - 28, CY + 10], [gx + 34, CY + 12], [gx + 76, CY + 44], [gx + 10, CY + 58]
    ], "#86198f", "#ec4899", "#fdf4ff", "#fbcfe8");
    drawFacetedCrystal(ctx, [
      [gx - 12, CY + 10], [gx + 22, CY + 10], [gx + 54, CY + 28], [gx + 20, CY + 38]
    ], "#4c1d95", "#a855f7", "#fae8ff", "#e9d5ff");

    // --- Espinas de cristal escalonadas en empuñadura trasera ---
    [0.64, 0.72, 0.79].forEach((t, idx) => {
      const x = xAt(t);
      const r = baseR(t);
      drawFacetedCrystal(ctx, [
        [x - 10, CY - r], [x + 14, CY - r - 18 - idx * 3], [x + 28, CY - r]
      ], "#ffffff", "#e879f9", "#6b21a8", "#f0abfc");
      drawFacetedCrystal(ctx, [
        [x - 10, CY + r], [x + 28, CY + r], [x + 14, CY + r + 18 + idx * 3]
      ], "#6b21a8", "#c026d3", "#fdf4ff", "#f0abfc");
    });

    // --- Alabarda doble bifurcada en la corona trasera (silueta icónica!) ---
    const bx = xAt(0.86);
    drawFacetedCrystal(ctx, [
      [bx, CY - 12], [bx + 36, CY - 46], [X_BUTT + 26, CY - 54], [X_BUTT + 4, CY - 24], [bx + 18, CY - 8]
    ], "#ffffff", "#f472b6", "#701a75", "#fbcfe8");
    drawFacetedCrystal(ctx, [
      [bx, CY + 12], [bx + 18, CY + 8], [X_BUTT + 4, CY + 24], [X_BUTT + 26, CY + 54], [bx + 36, CY + 46]
    ], "#701a75", "#ec4899", "#ffffff", "#fbcfe8");

    // --- Chasis cromado de doble riel con canal cristalino central ---
    ctx.fillStyle = vGrad(ctx, CY - 13, CY + 13, darkMetal);
    ctx.beginPath();
    ctx.moveTo(xAt(0.03), CY - 4);
    ctx.lineTo(xAt(0.88), CY - 13);
    ctx.lineTo(xAt(0.88), CY + 13);
    ctx.lineTo(xAt(0.03), CY + 4);
    ctx.closePath();
    ctx.fill();

    // Núcleo de cristal prismático continuo por el eje
    ctx.fillStyle = vGrad(ctx, CY - 5, CY + 5, [[0, "#f5d0fe"], [0.5, "#ffffff"], [1, "#a855f7"]]);
    ctx.fillRect(xAt(0.05), CY - 3.2, CUE_LEN * 0.80, 6.4);

    // Rieles cromados superior e inferior + placas hexagonales
    for (let t = 0.06; t < 0.84; t += 0.055) {
      const px = xAt(t);
      const pr = baseR(t) + 1.5;
      drawPolygon(ctx, [
        [px, CY - pr], [px + 28, CY - pr - 1.5], [px + 38, CY - 3.2], [px + 8, CY - 3.2]
      ], vGrad(ctx, CY - pr - 2, CY - 3, chromeStop), "#0f172a", 1);
      drawPolygon(ctx, [
        [px + 8, CY + 3.2], [px + 38, CY + 3.2], [px + 28, CY + pr + 1.5], [px, CY + pr]
      ], vGrad(ctx, CY + 3, CY + pr + 2, chromeStop), "#0f172a", 1);
    }

    // Reactor cristalino central y diamante flotante trasero
    drawMechRing(ctx, xAt(0.43), 10, 13, chromeStop);
    drawMechRing(ctx, xAt(0.57), 10, 14.5, chromeStop);
    drawFacetedCrystal(ctx, [
      [gx - 22, CY], [gx, CY - 15], [gx + 22, CY], [gx, CY + 15]
    ], "#ffffff", "#f472b6", "#581c87", "#fdf4ff");

    drawMechRing(ctx, xAt(0.85), 14, 16, chromeStop);
    drawFacetedCrystal(ctx, [
      [xAt(0.92), CY], [xAt(0.955), CY - 14], [xAt(0.99), CY], [xAt(0.955), CY + 14]
    ], "#ffffff", "#e879f9", "#4c1d95", "#ffffff");

    drawCustomTip(ctx, chromeStop, "#f5d0fe", "#701a75", "#ffffff");
  }

  // =====================================================================
  // 3. ARCHANGEL: Alas metálicas oro/plata, filigrana y lanza celestial
  // =====================================================================
  function drawArchangel(ctx) {
    const goldStop = [[0, "#fffbeb"], [0.22, "#fbbf24"], [0.55, "#b45309"], [0.85, "#451a03"], [1, "#fde68a"]];
    const silverStop = [[0, "#ffffff"], [0.25, "#e2e8f0"], [0.55, "#64748b"], [0.88, "#1e293b"], [1, "#cbd5e1"]];

    // --- Pequeñas alas de plata a lo largo del fuste ---
    [0.14, 0.27].forEach((t) => {
      const x = xAt(t);
      const r = baseR(t);
      for (let f = 0; f < 2; f++) {
        const ox = x + f * 18;
        drawFacetedBlade(ctx,
          [[ox, CY - r], [ox + 28, CY - r - 18 + f * 5], [ox + 16, CY - r]],
          [[ox, CY - r], [ox + 16, CY - r], [ox + 28, CY - r - 18 + f * 5]],
          "#ffffff", "#64748b", "#fde68a"
        );
        drawFacetedBlade(ctx,
          [[ox, CY + r], [ox + 16, CY + r], [ox + 28, CY + r + 18 - f * 5]],
          [[ox, CY + r], [ox + 28, CY + r + 18 - f * 5], [ox + 16, CY + r]],
          "#64748b", "#ffffff", "#fde68a"
        );
      }
    });

    // --- GRANDES ALAS DE ARCÁNGEL MULTICAPA en el puente (t = 0.42..0.60) ---
    const gx = xAt(0.47);
    for (let tier = 0; tier < 4; tier++) {
      const len = 84 - tier * 15;
      const spanY = 62 - tier * 11;
      const sx = gx + tier * 14;
      const isGold = tier % 2 === 1;
      const lit = isGold ? "#fef3c7" : "#ffffff";
      const dark = isGold ? "#92400e" : "#475569";
      const rim = isGold ? "#fffbeb" : "#fde68a";
      // Ala superior
      drawFacetedBlade(ctx,
        [[sx - 10, CY - 10], [sx + len, CY - spanY], [sx + len * 0.55, CY - spanY * 0.38]],
        [[sx - 10, CY - 10], [sx + len * 0.55, CY - spanY * 0.38], [sx + 16, CY - 8]],
        lit, dark, rim
      );
      // Ala inferior
      drawFacetedBlade(ctx,
        [[sx - 10, CY + 10], [sx + 16, CY + 8], [sx + len * 0.55, CY + spanY * 0.38]],
        [[sx - 10, CY + 10], [sx + len * 0.55, CY + spanY * 0.38], [sx + len, CY + spanY]],
        dark, lit, rim
      );
    }

    // --- Plumas acorazadas en la empuñadura trasera ---
    [0.64, 0.73].forEach((t) => {
      const x = xAt(t);
      const r = baseR(t);
      drawFacetedBlade(ctx,
        [[x - 10, CY - r], [x + 34, CY - r - 22], [x + 22, CY - r]],
        [[x - 10, CY - r], [x + 22, CY - r], [x + 34, CY - r - 22]],
        "#fef3c7", "#92400e", "#ffffff"
      );
      drawFacetedBlade(ctx,
        [[x - 10, CY + r], [x + 22, CY + r], [x + 34, CY + r + 22]],
        [[x - 10, CY + r], [x + 34, CY + r + 22], [x + 22, CY + r]],
        "#92400e", "#fef3c7", "#ffffff"
      );
    });

    // --- Corona trasera celestial: Halo de oro + Tres Cuchillas de Lanza (Godlike) ---
    const bx = xAt(0.86);
    drawFacetedBlade(ctx,
      [[bx, CY - 13], [X_BUTT + 14, CY - 50], [bx + 36, CY - 16]],
      [[bx, CY - 13], [bx + 36, CY - 16], [bx + 18, CY - 8]],
      "#ffffff", "#475569", "#fde68a"
    );
    drawFacetedBlade(ctx,
      [[bx, CY + 13], [bx + 18, CY + 8], [bx + 36, CY + 16]],
      [[bx, CY + 13], [bx + 36, CY + 16], [X_BUTT + 14, CY + 50]],
      "#475569", "#ffffff", "#fde68a"
    );
    drawFacetedBlade(ctx,
      [[bx + 26, CY - 13], [X_BUTT + 44, CY], [bx + 26, CY]],
      [[bx + 26, CY], [X_BUTT + 44, CY], [bx + 26, CY + 13]],
      "#fffbeb", "#b45309", "#ffffff"
    );

    // --- Cuerpo estriado en plata y filigrana de oro ---
    ctx.fillStyle = vGrad(ctx, CY - 14, CY + 14, silverStop);
    ctx.beginPath();
    ctx.moveTo(xAt(0.03), CY - 4);
    ctx.lineTo(xAt(0.90), CY - 14);
    ctx.lineTo(xAt(0.90), CY + 14);
    ctx.lineTo(xAt(0.03), CY + 4);
    ctx.closePath();
    ctx.fill();

    // Canal de energía azul celestial
    ctx.fillStyle = vGrad(ctx, CY - 3, CY + 3, [[0, "#38bdf8"], [0.5, "#e0f2fe"], [1, "#0284c7"]]);
    ctx.fillRect(xAt(0.06), CY - 2.4, CUE_LEN * 0.78, 4.8);

    // Filigrana de oro helicoidal por todo el cuerpo
    for (let t = 0.07; t < 0.84; t += 0.045) {
      const fx = xAt(t);
      const fr = baseR(t) + 1.5;
      drawPolygon(ctx, [
        [fx, CY - fr], [fx + 14, CY - fr], [fx + 26, CY], [fx + 14, CY + fr], [fx, CY + fr], [fx + 10, CY]
      ], vGrad(ctx, CY - fr, CY + fr, goldStop), "#451a03", 0.9);
    }

    // Anillo Halo central y Zafiro celestial
    drawMechRing(ctx, xAt(0.41), 10, 12.5, goldStop);
    drawMechRing(ctx, xAt(0.59), 11, 14.5, goldStop);
    ctx.beginPath();
    ctx.arc(gx + 14, CY, 22, 0, Math.PI * 2);
    ctx.strokeStyle = vGrad(ctx, CY - 22, CY + 22, goldStop);
    ctx.lineWidth = 4;
    ctx.stroke();
    drawSocketedCore(ctx, gx + 14, CY, 13, 10, "#e0f2fe", "#38bdf8", "#0369a1", "#fde68a");

    drawMechRing(ctx, xAt(0.84), 14, 16.5, goldStop);
    drawSocketedCore(ctx, xAt(0.925), CY, 10, 10, "#ffffff", "#0ea5e9", "#0c4a6e", "#fbbf24");

    drawCustomTip(ctx, goldStop, "#ffffff", "#64748b", "#fde68a");
  }

  // =====================================================================
  // 4. DEMON KING: Púas dentadas asimétricas, cuernos de demonio y magma
  // =====================================================================
  function drawDemonKing(ctx) {
    const obsidianStop = [[0, "#71717a"], [0.22, "#27272a"], [0.55, "#09090b"], [0.88, "#000000"], [1, "#3f3f46"]];
    const bloodStop = [[0, "#fca5a5"], [0.22, "#dc2626"], [0.55, "#7f1d1d"], [0.88, "#1a0303"], [1, "#ef4444"]];

    // --- Espinas asimétricas de varios tamaños a lo largo del fuste ---
    const thornT = [0.09, 0.14, 0.20, 0.25, 0.31, 0.37];
    thornT.forEach((t, idx) => {
      const x = xAt(t);
      const r = baseR(t);
      const big = idx % 2 === 0 ? 19 : 11;
      drawCurvedHorn(ctx, x - 6, CY - r + 1, x - 14, CY - r - big * 0.65, x - 24, CY - r - big, 10, "#ef4444", "#18181b", "#fca5a5");
      drawCurvedHorn(ctx, x + 2, CY + r - 1, x + 12, CY + r + (big * 0.8), x + 22, CY + r + big * 0.9, 9, "#71717a", "#09090b", "#ef4444");
    });

    // --- Cuernos Demoníacos del puente central ---
    const gx = xAt(0.49);
    drawCurvedHorn(ctx, gx - 20, CY - 10, gx - 42, CY - 46, gx - 8, CY - 58, 20, "#ef4444", "#18181b", "#fca5a5");
    drawCurvedHorn(ctx, gx + 12, CY - 12, gx + 48, CY - 42, gx + 76, CY - 52, 22, "#a1a1aa", "#09090b", "#ef4444");
    drawCurvedHorn(ctx, gx - 20, CY + 10, gx - 42, CY + 46, gx - 8, CY + 58, 20, "#dc2626", "#09090b", "#fca5a5");
    drawCurvedHorn(ctx, gx + 12, CY + 12, gx + 48, CY + 42, gx + 76, CY + 52, 22, "#71717a", "#09090b", "#ef4444");

    // --- Púas dentadas en el cuerpo trasero ---
    [0.62, 0.69, 0.77].forEach((t, idx) => {
      const x = xAt(t);
      const r = baseR(t);
      drawFacetedBlade(ctx,
        [[x - 10, CY - r], [x + 12, CY - r - 20 - idx * 3], [x + 22, CY - r]],
        [[x - 10, CY - r], [x + 22, CY - r], [x + 12, CY - r - 20 - idx * 3]],
        "#71717a", "#09090b", "#ef4444"
      );
      drawFacetedBlade(ctx,
        [[x - 10, CY + r], [x + 22, CY + r], [x + 12, CY + r + 20 + idx * 3]],
        [[x - 10, CY + r], [x + 12, CY + r + 20 + idx * 3], [x + 22, CY + r]],
        "#09090b", "#71717a", "#ef4444"
      );
    });

    // --- Pomo Demoníaco: Grandes cuernos curvos + púa central de obsidiana ---
    const bx = xAt(0.86);
    drawCurvedHorn(ctx, bx - 4, CY - 12, bx + 48, CY - 62, X_BUTT + 14, CY - 42, 26, "#ef4444", "#18181b", "#fca5a5");
    drawCurvedHorn(ctx, bx - 4, CY + 12, bx + 48, CY + 62, X_BUTT + 14, CY + 42, 26, "#b91c1c", "#09090b", "#fca5a5");
    drawFacetedBlade(ctx,
      [[bx + 26, CY - 11], [X_BUTT + 40, CY], [bx + 26, CY]],
      [[bx + 26, CY], [X_BUTT + 40, CY], [bx + 26, CY + 11]],
      "#a1a1aa", "#09090b", "#ef4444"
    );

    // --- Espina blindada de hierro oscuro ---
    ctx.fillStyle = vGrad(ctx, CY - 15, CY + 15, obsidianStop);
    ctx.beginPath();
    ctx.moveTo(xAt(0.03), CY - 4);
    ctx.lineTo(xAt(0.91), CY - 14.5);
    ctx.lineTo(xAt(0.91), CY + 14.5);
    ctx.lineTo(xAt(0.03), CY + 4);
    ctx.closePath();
    ctx.fill();

    // Vena de sangre infernal brillante
    ctx.fillStyle = vGrad(ctx, CY - 3.5, CY + 3.5, [[0, "#7f1d1d"], [0.5, "#fca5a5"], [1, "#991b1b"]]);
    ctx.fillRect(xAt(0.06), CY - 2.4, CUE_LEN * 0.78, 4.8);

    // Placas blindadas dentadas a lo largo de todo el cuerpo
    for (let t = 0.08; t < 0.84; t += 0.048) {
      const px = xAt(t);
      const pr = baseR(t) + 1.8;
      drawPolygon(ctx, [
        [px, CY - pr], [px + 20, CY - pr + 2], [px + 28, CY], [px + 20, CY + pr - 2], [px, CY + pr], [px + 10, CY]
      ], vGrad(ctx, CY - pr, CY + pr, obsidianStop), "#dc2626", 1);
    }

    // Jaula metálica central + Orbe demoníaco
    drawMechRing(ctx, xAt(0.42), 11, 14, bloodStop);
    drawMechRing(ctx, xAt(0.57), 11, 15.5, bloodStop);
    drawSocketedCore(ctx, gx + 4, CY, 15, 11, "#fecaca", "#ef4444", "#450a0a", "#a1a1aa");
    // Rejas metálicas sobre el orbe
    ctx.strokeStyle = "#d4d4d8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(gx - 4, CY - 11); ctx.lineTo(gx + 12, CY + 11);
    ctx.moveTo(gx + 12, CY - 11); ctx.lineTo(gx - 4, CY + 11);
    ctx.stroke();

    drawMechRing(ctx, xAt(0.84), 15, 17, obsidianStop);
    drawSocketedCore(ctx, xAt(0.92), CY, 11, 11, "#fef08a", "#ef4444", "#450a0a", "#71717a");

    drawCustomTip(ctx, obsidianStop, "#ef4444", "#18181b", "#fca5a5");
  }

  // =====================================================================
  // 5. CYBER PHANTOM: Exoesqueleto mecánico, circuitos cian y rieles railgun
  // =====================================================================
  function drawCyberPhantom(ctx) {
    const tiStop = [[0, "#f8fafc"], [0.22, "#94a3b8"], [0.55, "#334155"], [0.88, "#0f172a"], [1, "#64748b"]];
    const carbonStop = [[0, "#475569"], [0.22, "#1e293b"], [0.55, "#090d16"], [0.9, "#020617"], [1, "#1e293b"]];

    // --- Aletas estabilizadoras mecánicas a lo largo del fuste ---
    [0.13, 0.25, 0.36].forEach((t, idx) => {
      const x = xAt(t);
      const r = baseR(t);
      drawFacetedBlade(ctx,
        [[x - 10, CY - r], [x + 12, CY - r - 14 - idx * 2], [x + 30, CY - r - 10], [x + 24, CY - r]],
        [[x - 10, CY - r], [x + 24, CY - r], [x + 30, CY - r - 10], [x + 10, CY - r - 5]],
        "#e2e8f0", "#1e293b", "#22d3ee"
      );
      drawFacetedBlade(ctx,
        [[x - 10, CY + r], [x + 24, CY + r], [x + 30, CY + r + 10], [x + 10, CY + r + 5]],
        [[x - 10, CY + r], [x + 12, CY + r + 14 + idx * 2], [x + 30, CY + r + 10], [x + 24, CY + r]],
        "#1e293b", "#e2e8f0", "#22d3ee"
      );
    });

    // --- Alas Stealth-Drone del puente mecánico (t = 0.44..0.59) ---
    const gx = xAt(0.48);
    drawPolygon(ctx, [
      [gx - 22, CY - 11], [gx + 16, CY - 54], [gx + 82, CY - 46], [gx + 56, CY - 24], [gx + 70, CY - 14], [gx + 24, CY - 11]
    ], vGrad(ctx, CY - 54, CY - 11, tiStop), "#22d3ee", 1.3);
    drawPolygon(ctx, [
      [gx - 22, CY + 11], [gx + 24, CY + 11], [gx + 70, CY + 14], [gx + 56, CY + 24], [gx + 82, CY + 46], [gx + 16, CY + 54]
    ], vGrad(ctx, CY + 11, CY + 54, tiStop), "#22d3ee", 1.3);

    // Pistones hidráulicos visibles en el puente
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(gx - 8, CY - 15); ctx.lineTo(gx + 34, CY - 28);
    ctx.moveTo(gx - 8, CY + 15); ctx.lineTo(gx + 34, CY + 28);
    ctx.stroke();

    // --- Spoilers tácticos asimétricos en la empuñadura ---
    [0.64, 0.74].forEach((t) => {
      const x = xAt(t);
      const r = baseR(t);
      drawPolygon(ctx, [
        [x - 8, CY - r], [x + 14, CY - r - 20], [x + 42, CY - r - 16], [x + 32, CY - r]
      ], vGrad(ctx, CY - r - 20, CY - r, tiStop), "#38bdf8", 1.1);
      drawPolygon(ctx, [
        [x + 4, CY + r], [x + 38, CY + r], [x + 46, CY + r + 15], [x + 18, CY + r + 18]
      ], vGrad(ctx, CY + r, CY + r + 18, tiStop), "#38bdf8", 1.1);
    });

    // --- Pinzas Railgun Electromagnéticas traseras ---
    const bx = xAt(0.86);
    drawPolygon(ctx, [
      [bx - 4, CY - 12], [bx + 30, CY - 44], [X_BUTT + 34, CY - 34], [X_BUTT + 26, CY - 20], [bx + 32, CY - 22], [bx + 18, CY - 10]
    ], vGrad(ctx, CY - 44, CY - 10, tiStop), "#22d3ee", 1.4);
    drawPolygon(ctx, [
      [bx - 4, CY + 12], [bx + 18, CY + 10], [bx + 32, CY + 22], [X_BUTT + 26, CY + 20], [X_BUTT + 34, CY + 34], [bx + 30, CY + 44]
    ], vGrad(ctx, CY + 10, CY + 44, tiStop), "#22d3ee", 1.4);

    // --- Cuerpo exoesquelético de carbono con circuitos luminosos ---
    ctx.fillStyle = vGrad(ctx, CY - 15, CY + 15, carbonStop);
    ctx.beginPath();
    ctx.moveTo(xAt(0.03), CY - 4);
    ctx.lineTo(xAt(0.90), CY - 14.5);
    ctx.lineTo(xAt(0.90), CY + 14.5);
    ctx.lineTo(xAt(0.03), CY + 4);
    ctx.closePath();
    ctx.fill();

    // Trazos de circuito PCB cian eléctrico a lo largo de todo el eje
    ctx.strokeStyle = "#22d3ee";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(xAt(0.05), CY);
    for (let t = 0.08; t <= 0.85; t += 0.06) {
      const cx = xAt(t);
      const off = (Math.round(t * 20) % 2 === 0) ? -3.5 : 3.5;
      ctx.lineTo(cx - 12, CY + off);
      ctx.lineTo(cx + 12, CY + off);
      ctx.lineTo(cx + 18, CY);
    }
    ctx.stroke();

    // Paneles de blindaje mecanizados + rejillas de ventilación
    for (let t = 0.09; t < 0.83; t += 0.075) {
      const px = xAt(t);
      const pr = baseR(t) + 1.8;
      drawPolygon(ctx, [
        [px, CY - pr], [px + 34, CY - pr - 1], [px + 42, CY - 3.5], [px + 6, CY - 3.5]
      ], vGrad(ctx, CY - pr, CY - 3, tiStop), "#020617", 1);
      drawPolygon(ctx, [
        [px + 6, CY + 3.5], [px + 42, CY + 3.5], [px + 34, CY + pr + 1], [px, CY + pr]
      ], vGrad(ctx, CY + 3, CY + pr, tiStop), "#020617", 1);
      // Rejillas de ventilación
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(px + 14, CY - pr * 0.7, 10, 1.8);
      ctx.fillRect(px + 14, CY + pr * 0.55, 10, 1.8);
    }

    // Servo-anillos hidráulicos + condensador de plasma central + núcleo eléctrico trasero
    drawMechRing(ctx, xAt(0.42), 12, 13.5, tiStop);
    drawMechRing(ctx, xAt(0.58), 12, 15, tiStop);
    drawSocketedCore(ctx, gx + 14, CY, 14, 11, "#ffffff", "#22d3ee", "#0c4a6e", "#94a3b8");

    drawMechRing(ctx, xAt(0.84), 16, 16.5, tiStop);
    drawSocketedCore(ctx, xAt(0.955), CY, 11, 11, "#ffffff", "#38bdf8", "#0369a1", "#22d3ee");

    drawCustomTip(ctx, tiStop, "#38bdf8", "#0f172a", "#a5f3fc");
  }

  // =====================================================================
  // 6. DARK EMPEROR: Acero negro, cheurones oro, guadañas y corona gótica
  // =====================================================================
  function drawDarkEmperor(ctx) {
    const blackSteel = [[0, "#71717a"], [0.22, "#27272a"], [0.55, "#0d0c12"], [0.9, "#030305"], [1, "#3f3f46"]];
    const darkGold = [[0, "#fef3c7"], [0.25, "#d97706"], [0.58, "#78350f"], [0.88, "#291203"], [1, "#fbbf24"]];
    const purpleStop = [[0, "#f3e8ff"], [0.25, "#a855f7"], [0.6, "#581c87"], [0.9, "#1e0736"], [1, "#c084fc"]];

    // --- Espinas góticas imperiales a lo largo del fuste ---
    [0.11, 0.21, 0.31, 0.39].forEach((t, idx) => {
      const x = xAt(t);
      const r = baseR(t);
      drawFacetedBlade(ctx,
        [[x - 8, CY - r], [x + 12, CY - r - 16 - idx * 2], [x + 20, CY - r]],
        [[x - 8, CY - r], [x + 20, CY - r], [x + 12, CY - r - 16 - idx * 2]],
        "#fbbf24", "#18181b", "#fef3c7"
      );
      drawFacetedBlade(ctx,
        [[x - 8, CY + r], [x + 20, CY + r], [x + 12, CY + r + 16 + idx * 2]],
        [[x - 8, CY + r], [x + 12, CY + r + 16 + idx * 2], [x + 20, CY + r]],
        "#18181b", "#fbbf24", "#fef3c7"
      );
    });

    // --- Alas imperiales góticas en el puente central ---
    const gx = xAt(0.49);
    drawCurvedHorn(ctx, gx - 24, CY - 10, gx + 12, CY - 52, gx + 68, CY - 54, 24, "#52525b", "#09090b", "#fbbf24");
    drawCurvedHorn(ctx, gx + 6, CY - 12, gx + 36, CY - 34, gx + 64, CY - 30, 14, "#fbbf24", "#451a03", "#fef3c7");
    drawCurvedHorn(ctx, gx - 24, CY + 10, gx + 12, CY + 52, gx + 68, CY + 54, 24, "#3f3f46", "#050507", "#fbbf24");
    drawCurvedHorn(ctx, gx + 6, CY + 12, gx + 36, CY + 34, gx + 64, CY + 30, 14, "#d97706", "#291203", "#fef3c7");

    // --- Guadañas crecientes asimétricas en la empuñadura ---
    [0.64, 0.74].forEach((t, idx) => {
      const x = xAt(t);
      const dir = idx % 2 === 0 ? -1 : 1;
      drawCurvedHorn(ctx, x - 12, CY + dir * 12, x + 16, CY + dir * 32, x + 46, CY + dir * 24, 15, "#c084fc", "#1e0736", "#fbbf24");
    });

    // --- Corona Imperial de Tres Puntas + Anillo Real trasero ---
    const bx = xAt(0.86);
    drawCurvedHorn(ctx, bx - 4, CY - 13, bx + 42, CY - 56, X_BUTT + 18, CY - 56, 22, "#fbbf24", "#09090b", "#fef3c7");
    drawCurvedHorn(ctx, bx - 4, CY + 13, bx + 42, CY + 56, X_BUTT + 18, CY + 56, 22, "#d97706", "#050507", "#fde68a");
    drawFacetedBlade(ctx,
      [[bx + 24, CY - 14], [X_BUTT + 42, CY], [bx + 24, CY]],
      [[bx + 24, CY], [X_BUTT + 42, CY], [bx + 24, CY + 14]],
      "#e9d5ff", "#3b0764", "#fbbf24"
    );

    // --- Cuerpo principal de acero negro con cheurones dorados e incrustaciones moradas ---
    ctx.fillStyle = vGrad(ctx, CY - 15, CY + 15, blackSteel);
    ctx.beginPath();
    ctx.moveTo(xAt(0.03), CY - 4);
    ctx.lineTo(xAt(0.90), CY - 14.5);
    ctx.lineTo(xAt(0.90), CY + 14.5);
    ctx.lineTo(xAt(0.03), CY + 4);
    ctx.closePath();
    ctx.fill();

    // Canal amatista real longitudinal
    ctx.fillStyle = vGrad(ctx, CY - 3.5, CY + 3.5, purpleStop);
    ctx.fillRect(xAt(0.06), CY - 2.3, CUE_LEN * 0.78, 4.6);

    // Cheurones de oro oscuro e incrustaciones por todo el cuerpo
    for (let t = 0.07; t < 0.84; t += 0.044) {
      const cx = xAt(t);
      const cr = baseR(t) + 1.5;
      drawPolygon(ctx, [
        [cx, CY - cr], [cx + 14, CY - cr], [cx + 26, CY], [cx + 14, CY + cr], [cx, CY + cr], [cx + 10, CY]
      ], vGrad(ctx, CY - cr, CY + cr, darkGold), "#09090b", 1);
      if (Math.round(t * 25) % 2 === 0) {
        drawFacetedCrystal(ctx, [
          [cx + 14, CY], [cx + 22, CY - 4], [cx + 30, CY], [cx + 22, CY + 4]
        ], "#f3e8ff", "#a855f7", "#3b0764", "#fbbf24");
      }
    }

    drawMechRing(ctx, xAt(0.42), 11, 13.5, darkGold);
    drawMechRing(ctx, xAt(0.58), 11, 15, darkGold);
    drawSocketedCore(ctx, gx + 6, CY, 14, 11, "#f3e8ff", "#9333ea", "#2e1065", "#fbbf24");

    drawMechRing(ctx, xAt(0.84), 15, 17, darkGold);
    drawSocketedCore(ctx, xAt(0.92), CY, 11, 11, "#faf5ff", "#a855f7", "#3b0764", "#fbbf24");

    drawCustomTip(ctx, darkGold, "#fbbf24", "#09090b", "#fef3c7");
  }

  function drawSport(ctx,id) {
    const maple = id === "maple", ice = id === "glacier";
    const accent = maple ? "#ffd288" : ice ? "#abfaff" : "#31ceff";
    const base = maple ? "#673619" : ice ? "#204973" : "#111a2b";
    const shaft = vGrad(ctx,CY-9,CY+10,[[0,base],[.35,maple ? "#fff3c6":ice ? "#fff":"#6286b3"],[.58,maple ? "#cc9052":base],[1,"#040717"]]);
    drawPolygon(ctx,[[44,106],[972,94],[972,126],[44,114]],shaft,base);
    ctx.save();
    ctx.translate(0,CY);
    ctx.globalCompositeOperation="source-atop";
    ctx.fillStyle=base;
    ctx.fillRect(493,-18,480,36);
    ctx.strokeStyle=maple ? "#c2834e" : "#94a5bf";
    ctx.globalAlpha=.42;
    for(let x=650;x<865;x+=5){
      ctx.beginPath();
      ctx.moveTo(x,-15);
      ctx.lineTo(x+10,15);
      ctx.stroke();
    }
    ctx.globalAlpha=1;
    for (const x of [57,492,501,634,642,875,886,954]) {
      ctx.fillStyle=vGrad(ctx,-16,16,[[0,base],[.4,"#fff"],[.56,accent],[1,base]]);
      ctx.fillRect(x,-16,5,32);
    }
    ctx.fillStyle="#5386c7";
    ctx.fillRect(44,-5,9,10);
    ctx.restore();
    for (const x of [530,579,918]) {
      const r=ice ? 24 : maple ? 6 : 14;
      drawFacetedCrystal(ctx,[[x-22,CY],[x,CY-r],[x+22,CY],[x,CY+r]],"#fff",accent,base,accent);
    }
    if (id==="nova") {
      ctx.strokeStyle=accent;
      ctx.shadowColor=accent;
      ctx.shadowBlur=6;
      for(const tilt of [-.6,.6]){
        ctx.beginPath();
        ctx.ellipse(920,CY,39,12,tilt,0,Math.PI*2);
        ctx.stroke();
      }
      ctx.shadowBlur=0;
    }
  }

  function buildSprite(cueId) {
    const scale = 2; // Alta resolución 2x para 60 FPS y nitidez AAA
    const c = document.createElement("canvas");
    c.width = BASE_W * scale;
    c.height = BASE_H * scale;
    const ctx = c.getContext("2d");
    ctx.scale(scale, scale);

    if (cueId === "dragon_inferno") drawDragonInferno(ctx);
    else if (cueId === "crystal_blade") drawCrystalBlade(ctx);
    else if (cueId === "archangel") drawArchangel(ctx);
    else if (cueId === "demon_king") drawDemonKing(ctx);
    else if (cueId === "cyber_phantom") drawCyberPhantom(ctx);
    else if (cueId === "dark_emperor") drawDarkEmperor(ctx);
    else drawSport(ctx,cueId);

    // Reflejo longitudinal sobre el barniz, recortado al contorno del taco.
    ctx.globalCompositeOperation = "source-atop";
    ctx.fillStyle = vGrad(ctx, CY - 10, CY + 10, [
      [0, "#ffffff00"], [.32, "#e5faff55"], [.48, "#ffffff00"],
      [.8, "#04081533"], [1, "#04081500"]
    ]);
    ctx.fillRect(X_TIP, CY - 10, CUE_LEN, 20);

    return c;
  }

  function getSprite(cueId) {
    const id = cueId || "dragon_inferno";
    if (!spriteCache.has(id)) spriteCache.set(id, buildSprite(id));
    return spriteCache.get(id);
  }

  // Renderiza el taco en un canvas de estudio oscuro neutro (para tarjetas e inspección 3D)
  function renderShowcase(canvasEl, cueId) {
    if (!canvasEl) return;
    const rect = canvasEl.getBoundingClientRect();
    const w = Math.max(320, Math.floor(rect.width || canvasEl.clientWidth || 700));
    const h = Math.max(100, Math.floor(rect.height || canvasEl.clientHeight || 122));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvasEl.width = w * dpr;
    canvasEl.height = h * dpr;

    const ctx = canvasEl.getContext("2d");
    ctx.save();
    ctx.scale(dpr, dpr);

    // Fondo oscuro neutro de estudio cinematográfico (sin distracciones)
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.45, 20, w * 0.5, h * 0.5, w * 0.65);
    bg.addColorStop(0, "#171b26");
    bg.addColorStop(0.65, "#0b0d13");
    bg.addColorStop(1, "#050609");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Línea sutil de pedestal horizontal y reflexión suave inferior
    const floorY = h * 0.78;
    const floorGrad = ctx.createLinearGradient(w * 0.06, floorY, w * 0.94, floorY);
    floorGrad.addColorStop(0, "rgba(255,255,255,0)");
    floorGrad.addColorStop(0.5, "rgba(255,255,255,0.12)");
    floorGrad.addColorStop(1, "rgba(255,255,255,0)");
    ctx.strokeStyle = floorGrad;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(w * 0.06, floorY);
    ctx.lineTo(w * 0.94, floorY);
    ctx.stroke();

    const sprite = getSprite(cueId);
    const padX = Math.max(12, w * 0.025);
    const availW = w - padX * 2;
    const availH = h * 0.88;
    const fitScale = Math.min(availW / BASE_W, availH / BASE_H);
    const dw = BASE_W * fitScale;
    const dh = BASE_H * fitScale;
    const dx = (w - dw) * 0.5;
    const dy = (h - dh) * 0.48;

    // Sombra suave bajo el taco en vista lateral
    ctx.save();
    ctx.filter = "blur(6px)";
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = "#000000";
    ctx.fillRect(dx + dw * 0.05, dy + dh * 0.62, dw * 0.9, dh * 0.14);
    ctx.restore();

    ctx.drawImage(sprite, dx, dy, dw, dh);
    ctx.restore();
  }

  // Renderiza el taco legendario vivo sobre la mesa de juego (tip en x = gap)
  function drawTableCue(ctx, cueId, gap, cueLen, withShadow) {
    const sprite = getSprite(cueId);
    const spanRatio = CUE_LEN / BASE_W;
    const drawW = cueLen / spanRatio;
    const drawH = drawW * (BASE_H / BASE_W);
    const drawX = gap - drawW * (X_TIP / BASE_W);
    const drawY = -drawH * 0.5;

    if (withShadow) {
      ctx.save();
      ctx.globalAlpha = 0.38;
      ctx.shadowColor = "#000";
      ctx.shadowBlur = 6;
      ctx.translate(4, 7);
      ctx.fillStyle = "#000000";
      ctx.beginPath();
      ctx.moveTo(gap, -2);
      ctx.lineTo(gap + cueLen, -8);
      ctx.lineTo(gap + cueLen, 9);
      ctx.lineTo(gap, 3);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    ctx.drawImage(sprite, drawX, drawY, drawW, drawH);
  }

  return { getSprite, renderShowcase, drawTableCue };
})();
