import { CONFIG } from "../config.js";
import { AudioEngine } from "../audio/sound.js";
import { VFX } from "../rendering/effects.js";
import { SideRail } from "../rendering/rail.js";
import { Physics } from "../physics/world.js";
import { AI } from "../ai/opponent.js";

export const GameEngine = (() => {
  let showChoice;
  const T = CONFIG.table;
  const R = CONFIG.physics.ballRadius;

  const state = {
    screen: "MENU",
    mode: "ai",
    difficulty: "medium",
    phase: "IDLE",
    paused: false,
    currentPlayer: 1,
    players: {
      1: { name: "Jugador 1", group: null, pocketed: [], fouls: 0 },
      2: { name: "Club IA",   group: null, pocketed: [], fouls: 0 }
    },
    isBreakShot: true,
    kitchenOnly: true,
    tableOpen: true,
    declaredPocket: null,
    pendingChoice: null,
    balls: [],
    aimAngle: 0,
    power: 0,
    spinX: 0,
    spinY: 0,
    turnTimer: CONFIG.rules.turnDurationSec,
    matchTimeSec: 0,
    challengeShotsLeft: CONFIG.rules.challengeShotsLimit,
    challengeScore: 0,
    challengeCombo: 1,
    shotEvents: {
      firstHitBallId: null, firstHitStep: 0, pocketed: [],
      cushionHits: 0, cushionAfterFirstHit: false,
      breakCushionBalls: new Set(), ballsOffTable: [], doubleHit: false, simTick: 0
    },
    winner: null,
    endReason: "",
    cuePullVisual: 0,
    cueStrikeAnim: 0,
    bannerMessage: "",
    bannerType: "info",
    bannerTimer: 0
  };

  function getGroupOfBall(id) {
    if (id >= 1 && id <= 7) return "solids";
    if (id >= 9 && id <= 15) return "stripes";
    if (id === 8) return "eight";
    return "cue";
  }

  function remainingBallsForGroup(group) {
    return state.balls.filter(b => !b.pocketed && getGroupOfBall(b.id) === group);
  }

  function isPlayerOnEightBall(playerNum) {
    if (state.mode === "practice" || state.mode === "challenge") return false;
    const g = state.players[playerNum].group;
    if (!g) return false;
    return remainingBallsForGroup(g).length === 0;
  }

  function isLegalTarget(playerNum, ballId) {
    if (ballId === 0) return false;
    if (state.mode === "practice" || state.mode === "challenge") return true;
    if (state.tableOpen) return ballId !== 8;
    const g = state.players[playerNum].group;
    if (isPlayerOnEightBall(playerNum)) return ballId === 8;
    return getGroupOfBall(ballId) === g;
  }

  function isValidCuePlacement(x, y, kitchenOnly) {
    const minX = R + 2;
    const maxX = kitchenOnly ? T.headStringX - R : T.width - R - 2;
    const minY = R + 2;
    const maxY = T.height - R - 2;
    if (x < minX || x > maxX || y < minY || y > maxY) return false;
    for (const b of state.balls) {
      if (b.id === 0 || b.pocketed) continue;
      if (Math.hypot(b.x - x, b.y - y) < R * 2 + 1) return false;
    }
    return true;
  }

  function findSafeCuePlacement(kitchenOnly) {
    const startX = kitchenOnly ? T.headStringX - 42 : T.width * 0.25;
    const startY = T.height * 0.5;
    if (isValidCuePlacement(startX, startY, kitchenOnly)) return { x: startX, y: startY };
    for (let r = 10; r < 280; r += 16) {
      for (let a = 0; a < Math.PI * 2; a += Math.PI / 8) {
        const x = startX + Math.cos(a) * r;
        const y = startY + Math.sin(a) * r;
        if (isValidCuePlacement(x, y, kitchenOnly)) return { x, y };
      }
    }
    return { x: kitchenOnly ? 160 : 250, y: 250 };
  }

  function buildRack() {
    const balls = [];
    balls.push(Physics.createBall(0, T.headStringX - 42, T.height / 2));

    const solids = [1, 2, 3, 4, 5, 6, 7].sort(() => Math.random() - 0.5);
    const stripes = [9, 10, 11, 12, 13, 14, 15].sort(() => Math.random() - 0.5);

    const cornerA = solids.pop();
    const cornerB = stripes.pop();
    const pool = [...solids, ...stripes].sort(() => Math.random() - 0.5);

    const order = new Array(15);
    order[4] = 8;
    order[10] = cornerA;
    order[14] = cornerB;
    for (let i = 0; i < 15; i++) {
      if (order[i] === undefined) order[i] = pool.pop();
    }

    // Triángulo bien apretado con separación mínima para dispersión realista
    const gap = CONFIG.physics.rackGap;
    const spacingX = R * Math.sqrt(3) + gap;
    const spacingY = R * 2 + gap;
    let idx = 0;
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col <= row; col++) {
        const x = T.footSpotX + row * spacingX;
        const y = T.footSpotY + (col - row / 2) * spacingY;
        const id = order[idx++];
        balls.push(Physics.createBall(id, x, y));
      }
    }
    return balls;
  }

  function buildChallengeRack() {
    const balls = [];
    balls.push(Physics.createBall(0, 210, 250));
    const spots = [
      [1, 410, 130],
      [2, 540, 355],
      [3, 680, 140],
      [4, 790, 385],
      [5, 860, 175],
      [8, 630, 250]
    ];
    for (const [id, x, y] of spots) {
      balls.push(Physics.createBall(id, x, y));
    }
    return balls;
  }

  function showBanner(msg, type = "info", duration = 2.6) {
    state.bannerMessage = msg;
    state.bannerType = type;
    state.bannerTimer = duration;
  }

  function resetPlayers(mode) {
    state.players = {
      1: { name: "Jugador 1", group: null, pocketed: [], fouls: 0 },
      2: {
        name: mode === "ai" ? `Club IA (${CONFIG.ai.difficulties[state.difficulty].label})` : "Jugador 2",
        group: null, pocketed: [], fouls: 0
      }
    };
  }

  function startMatch(mode, difficulty) {
    state.screen = "GAME";
    state.mode = mode;
    state.difficulty = difficulty || state.difficulty;
    state.paused = false;
    state.currentPlayer = 1;
    resetPlayers(mode);
    SideRail.clear();
    state.declaredPocket = null;
    state.pendingChoice = null;
    state.aimAngle = 0;
    state.power = 0;
    state.spinX = 0;
    state.spinY = 0;
    state.turnTimer = CONFIG.rules.turnDurationSec;
    state.matchTimeSec = 0;
    state.winner = null;
    state.endReason = "";
    state.cuePullVisual = 0;
    state.cueStrikeAnim = 0;
    VFX.resetTableMarks();

    if (mode === "challenge") {
      state.isBreakShot = false;
      state.kitchenOnly = false;
      state.tableOpen = false;
      state.challengeShotsLeft = CONFIG.rules.challengeShotsLimit;
      state.challengeScore = 0;
      state.challengeCombo = 1;
      state.balls = buildChallengeRack();
      state.phase = "AIM";
      showBanner("Reto de Precisión · Emboca las 6 bolas en 8 tiros", "info", 3.2);
    } else {
      state.isBreakShot = true;
      state.kitchenOnly = mode !== "practice";
      state.tableOpen = mode !== "practice";
      state.balls = buildRack();
      state.phase = "BALL_IN_HAND";
      showBanner("Saque inicial · Coloca la blanca tras la línea y dispara", "info", 3.2);
    }
  }

  function reRack(breakerNum) {
    SideRail.clear();
    resetPlayers(state.mode);
    state.isBreakShot = true;
    state.kitchenOnly = state.mode !== "practice";
    state.tableOpen = state.mode !== "practice";
    state.declaredPocket = null;
    state.pendingChoice = null;
    state.balls = buildRack();
    state.currentPlayer = breakerNum;
    state.turnTimer = CONFIG.rules.turnDurationSec;
    state.power = 0;
    state.cuePullVisual = 0;
    VFX.resetTableMarks();

    if (state.mode === "ai" && breakerNum === 2) {
      state.phase = "AI_THINKING";
      AI.placeCueBall(true);
    } else {
      state.phase = "BALL_IN_HAND";
    }
  }

  function executeShot(powerNorm) {
    const cue = state.balls[0];
    if (!cue || cue.pocketed) return;
    const clamped = Math.max(0.05, Math.min(1, powerNorm));
    // Curva no lineal: máximo control en toques cortos, gran potencia al 100%
    const curved = Math.pow(clamped, CONFIG.physics.powerCurveExp);
    const speed = CONFIG.physics.minShotSpeed + curved * (CONFIG.physics.maxShotSpeed - CONFIG.physics.minShotSpeed);

    cue.vx = Math.cos(state.aimAngle) * speed;
    cue.vy = Math.sin(state.aimAngle) * speed;
    cue.shotDirX = Math.cos(state.aimAngle);
    cue.shotDirY = Math.sin(state.aimAngle);
    cue.firstHitDone = false;
    cue.slideTicks = Math.round(clamped * 28);
    cue.spinFollowImpulse = 0;
    cue.spinTop = -state.spinY * speed * CONFIG.physics.spinTopBackFactor;
    cue.spinSide = state.spinX * speed;

    state.shotEvents = {
      isBreak: state.isBreakShot,
      firstHitBallId: null,
      firstHitStep: 0,
      pocketed: [],
      cushionHits: 0,
      cushionAfterFirstHit: false,
      breakCushionBalls: new Set(),
      ballsOffTable: [],
      doubleHit: false,
      simTick: 0
    };
    state.phase = "SIMULATING";
    state.power = 0;
    state.cuePullVisual = 0;
    state.cueStrikeAnim = 1;

    AudioEngine.playCueHit(clamped);
    VFX.onCueStrike(cue, state.aimAngle, clamped);
  }

  function respotBall(ball, x, y, kitchenOnly = false) {
    ball.pocketed = false;
    ball.pocketing = false;
    ball.pocketAnim = null;
    ball.vx = 0;
    ball.vy = 0;
    ball.slideTicks = 0;
    let testX = x;
    while (!isValidCuePlacement(testX, y, kitchenOnly) && testX < T.width - R * 2) {
      testX += R * 2 + 2;
    }
    if (!isValidCuePlacement(testX, y, kitchenOnly)) {
      const safe = findSafeCuePlacement(kitchenOnly);
      testX = safe.x;
      y = safe.y;
    }
    ball.x = testX;
    ball.y = y;
  }

  function finishMatch(winnerNum, reason) {
    state.phase = "GAME_OVER";
    state.winner = winnerNum;
    state.endReason = reason;
    if (winnerNum === 1 || state.mode === "local2p") {
      AudioEngine.playVictory();
    } else {
      AudioEngine.playFoul();
    }
  }

  function resolveChoice(action) {
    const ch = state.pendingChoice;
    if (!ch) return;
    state.pendingChoice = null;

    if (ch.type === "illegalBreak") {
      const incoming = ch.incoming;
      if (action === "accept") {
        state.isBreakShot = false;
        state.kitchenOnly = false;
        state.currentPlayer = incoming;
        state.turnTimer = CONFIG.rules.turnDurationSec;
        state.phase = (state.mode === "ai" && incoming === 2) ? "AI_THINKING" : "AIM";
        showBanner(`${state.players[incoming].name} acepta la mesa abierta`, "info", 2.4);
      } else {
        reRack(incoming);
        showBanner(`Nuevo saque para ${state.players[incoming].name}`, "info", 2.6);
      }
      return;
    }

    if (ch.type === "eightOnBreak") {
      const breaker = ch.breaker;
      const incoming = breaker === 1 ? 2 : 1;
      if (action === "accept") {
        SideRail.removeBall(8);
        const eightBall = state.balls.find(b => b.id === 8);
        if (eightBall) respotBall(eightBall, T.footSpotX, T.footSpotY, false);
        state.isBreakShot = false;
        state.kitchenOnly = false;
        const nextP = ch.legalBreak ? breaker : incoming;
        state.currentPlayer = nextP;
        state.turnTimer = CONFIG.rules.turnDurationSec;
        state.phase = (state.mode === "ai" && nextP === 2) ? "AI_THINKING" : "AIM";
        showBanner("Bola 8 repuesta en el punto de pie", "info", 2.4);
      } else {
        reRack(breaker);
        showBanner(`Nuevo saque para ${state.players[breaker].name}`, "info", 2.6);
      }
    }
  }

  function evaluateChallengeEnd(ev, scratched, objectPockets) {
    const cue = state.balls[0];
    const foul = scratched || ev.firstHitBallId === null || (!ev.cushionAfterFirstHit && ev.pocketed.length === 0) || ev.ballsOffTable.length > 0;
    const eightInfo = ev.pocketed.find(e => e.ballId === 8);
    const totalPottedNow = objectPockets.length + (eightInfo ? 1 : 0);

    state.challengeShotsLeft = Math.max(0, state.challengeShotsLeft - 1);

    if (foul) {
      state.players[1].fouls += 1;
      state.challengeCombo = 1;
      state.challengeShotsLeft = Math.max(0, state.challengeShotsLeft - 1);
      AudioEngine.playFoul();
      if (scratched) {
        const pos = findSafeCuePlacement(false);
        respotBall(cue, pos.x, pos.y, false);
      }
      for (const offId of ev.ballsOffTable) {
        if (offId > 0) {
          const b = state.balls.find(x => x.id === offId);
          if (b) respotBall(b, T.footSpotX, T.footSpotY, false);
        }
      }
      showBanner("Falta en el reto (-1 tiro extra) · Bola en mano", "foul", 2.6);
      if (state.challengeShotsLeft <= 0) {
        finishMatch(2, `Fin del reto · Puntuación: ${state.challengeScore} pts.`);
        return;
      }
      state.phase = "BALL_IN_HAND";
      return;
    }

    if (totalPottedNow > 0) {
      for (let i = 0; i < totalPottedNow; i++) {
        state.players[1].pocketed.push(1);
        state.challengeScore += 100 * state.challengeCombo;
        state.challengeCombo += 1;
      }
      showBanner(`¡Combo x${state.challengeCombo - 1}! +${totalPottedNow * 100} pts base`, "info", 2.2);
    } else {
      state.challengeCombo = 1;
    }

    const remaining = state.balls.filter(b => b.id > 0 && !b.pocketed).length;
    if (remaining === 0) {
      state.challengeScore += state.challengeShotsLeft * 150;
      finishMatch(1, `¡Mesa limpia en el Reto de Precisión! Puntuación: ${state.challengeScore} pts.`);
      return;
    }
    if (state.challengeShotsLeft <= 0) {
      finishMatch(2, `Sin tiros restantes · Embolsaste ${6 - remaining} de 6 bolas (${state.challengeScore} pts).`);
      return;
    }
    state.phase = "AIM";
  }

  function evaluateTurnEnd() {
    const ev = state.shotEvents;
    const pNum = state.currentPlayer;
    const other = pNum === 1 ? 2 : 1;
    const player = state.players[pNum];
    const cue = state.balls[0];

    const scratched = ev.pocketed.some(e => e.ballId === 0) || ev.ballsOffTable.includes(0);
    const eightInfo = ev.pocketed.find(e => e.ballId === 8);
    const eightOffTable = ev.ballsOffTable.includes(8);
    const objectPockets = ev.pocketed.filter(e => e.ballId !== 0 && e.ballId !== 8);

    // 1. Modo Reto de Precisión
    if (state.mode === "challenge") {
      evaluateChallengeEnd(ev, scratched, objectPockets);
      return;
    }

    // 2. Modo Práctica
    if (state.mode === "practice") {
      for (const ep of objectPockets) player.pocketed.push(ep.ballId);
      if (scratched) {
        const pos = findSafeCuePlacement(false);
        respotBall(cue, pos.x, pos.y, false);
        showBanner("Blanca embolsada · Recolocada en la mesa", "foul", 2.0);
      }
      for (const offId of ev.ballsOffTable) {
        if (offId > 0) {
          const b = state.balls.find(x => x.id === offId);
          if (b) respotBall(b, T.footSpotX, T.footSpotY, false);
        }
      }
      if (eightInfo) {
        showBanner("Bola 8 embolsada · Nuevo triángulo listo", "info", 2.4);
        SideRail.clear();
        state.balls = buildRack();
      }
      state.isBreakShot = false;
      state.kitchenOnly = false;
      state.phase = "AIM";
      return;
    }

    // Reponer bolas objetivo que hayan saltado fuera de la mesa (falta)
    for (const offId of ev.ballsOffTable) {
      if (offId !== 0 && offId !== 8) {
        const ob = state.balls.find(x => x.id === offId);
        if (ob) respotBall(ob, T.footSpotX, T.footSpotY, false);
      }
    }

    // Registrar bolas objetivo embolsadas cuando ya existen grupos asignados
    if (!state.tableOpen) {
      for (const ep of objectPockets) {
        const g = getGroupOfBall(ep.ballId);
        if (state.players[1].group === g) state.players[1].pocketed.push(ep.ballId);
        else state.players[2].pocketed.push(ep.ballId);
      }
    }

    // 3. Evaluación del SAQUE INICIAL (normativa WPA / BCA)
    if (state.isBreakShot) {
      const legalBreak = objectPockets.length >= 1 ||
        ev.breakCushionBalls.size >= CONFIG.rules.legalBreakMinCushionBalls;

      if (eightInfo || eightOffTable) {
        if (scratched || eightOffTable) {
          finishMatch(other, `${player.name} perdió al meter la blanca o sacar la 8 en el saque.`);
          return;
        }
        if (state.mode === "ai" && pNum === 2) {
          SideRail.removeBall(8);
          const eb = state.balls.find(b => b.id === 8);
          if (eb) respotBall(eb, T.footSpotX, T.footSpotY, false);
          state.isBreakShot = false;
          state.kitchenOnly = false;
          state.currentPlayer = legalBreak ? 2 : 1;
          state.turnTimer = CONFIG.rules.turnDurationSec;
          state.phase = state.currentPlayer === 2 ? "AI_THINKING" : "AIM";
          showBanner("Bola 8 en el saque · Repuesta en la mesa", "info", 2.6);
          return;
        }
        state.pendingChoice = { type: "eightOnBreak", breaker: pNum, legalBreak };
        state.phase = "CHOICE";
        if (showChoice) {
          showChoice(
            "Bola 8 en el saque",
            "Has embolsado la bola 8 limpiamente en el saque. Según la normativa WPA puedes reponerla y continuar o repetir el saque.",
            "Reponer bola 8 y seguir",
            "Pedir nuevo saque"
          );
        }
        return;
      }

      if (scratched) {
        player.fouls += 1;
        AudioEngine.playFoul();
        state.isBreakShot = false;
        state.kitchenOnly = true;
        const pos = findSafeCuePlacement(true);
        respotBall(cue, pos.x, pos.y, true);
        state.currentPlayer = other;
        state.declaredPocket = null;
        state.turnTimer = CONFIG.rules.turnDurationSec;
        state.phase = (state.mode === "ai" && other === 2) ? "AI_THINKING" : "BALL_IN_HAND";
        if (state.mode === "ai" && other === 2) AI.placeCueBall(true);
        showBanner(`Falta en el saque · Bola en mano tras la línea para ${state.players[other].name}`, "foul", 3.2);
        return;
      }

      if (!legalBreak) {
        player.fouls += 1;
        AudioEngine.playFoul();
        if (state.mode === "ai" && other === 2) {
          const shots = AI.evaluateShots();
          if (shots.length >= 2) {
            state.isBreakShot = false;
            state.kitchenOnly = false;
            state.currentPlayer = 2;
            state.turnTimer = CONFIG.rules.turnDurationSec;
            state.phase = "AI_THINKING";
            showBanner("Saque ilegal · La IA acepta la mesa abierta", "foul", 2.8);
          } else {
            reRack(2);
            showBanner("Saque ilegal · La IA pide nuevo saque", "foul", 2.8);
          }
          return;
        }
        state.pendingChoice = { type: "illegalBreak", incoming: other };
        state.phase = "CHOICE";
        if (showChoice) {
          showChoice(
            "Saque ilegal (WPA)",
            `No tocaron banda al menos ${CONFIG.rules.legalBreakMinCushionBalls} bolas ni cayó ninguna. ${state.players[other].name}, elige si aceptas la mesa o pides un nuevo saque.`,
            "Aceptar la mesa",
            "Pedir nuevo saque"
          );
        }
        return;
      }

      // Saque legal sin bola 8 ni blanca
      state.isBreakShot = false;
      state.kitchenOnly = false;
      const keepOnBreak = objectPockets.length > 0;
      if (!keepOnBreak) state.currentPlayer = other;
      state.declaredPocket = null;
      state.turnTimer = CONFIG.rules.turnDurationSec;
      state.phase = (state.mode === "ai" && state.currentPlayer === 2) ? "AI_THINKING" : "AIM";
      showBanner(
        keepOnBreak ? `Saque legal · Mesa abierta, sigue ${player.name}` : `Saque legal · Mesa abierta, turno de ${state.players[other].name}`,
        "info", 2.6
      );
      return;
    }

    // 4. Evaluación de TIROS POSTERIORES AL SAQUE (normativa WPA / BCA)
    let foulReason = "";
    if (scratched) {
      foulReason = "Falta: bola blanca embolsada";
    } else if (ev.ballsOffTable.some(id => id !== 0)) {
      foulReason = "Falta: bola fuera de la mesa";
    } else if (ev.firstHitBallId === null) {
      foulReason = "Falta: la blanca no tocó ninguna bola";
    } else if (ev.doubleHit) {
      foulReason = "Falta: doble toque en la bola blanca";
    } else if (state.tableOpen && ev.firstHitBallId === 8) {
      foulReason = "Falta: no puedes tocar primero la bola 8 en mesa abierta";
    } else if (!state.tableOpen) {
      const onEight = isPlayerOnEightBall(pNum);
      const hitGroup = getGroupOfBall(ev.firstHitBallId);
      if (onEight && ev.firstHitBallId !== 8) {
        foulReason = "Falta: debías tocar primero la bola 8";
      } else if (!onEight && hitGroup !== player.group) {
        foulReason = "Falta: tocaste primero una bola rival";
      }
    }

    if (!foulReason && !ev.cushionAfterFirstHit && ev.pocketed.length === 0) {
      foulReason = "Falta: ninguna bola tocó banda ni cayó tras el impacto";
    }

    // Resolución de bola 8 fuera del saque
    if (eightInfo || eightOffTable) {
      if (eightOffTable) {
        finishMatch(other, `${player.name} sacó la bola 8 fuera de la mesa.`);
        return;
      }
      const onEight = isPlayerOnEightBall(pNum);
      if (!onEight) {
        finishMatch(other, `${player.name} embolsó la bola 8 antes de limpiar su grupo.`);
        return;
      }
      if (scratched || foulReason) {
        finishMatch(other, `${player.name} cometió falta al embolsar la bola 8.`);
        return;
      }
      if (state.declaredPocket !== null && eightInfo.pocketId !== state.declaredPocket) {
        finishMatch(other, `${player.name} metió la bola 8 en una tronera no declarada.`);
        return;
      }
      finishMatch(pNum, `${player.name} embolsó la bola 8 en la tronera declarada.`);
      return;
    }

    // Aplicar falta (las bolas objetivo embolsadas permanecen en tronera)
    if (foulReason) {
      player.fouls += 1;
      AudioEngine.playFoul();
      state.kitchenOnly = false;
      if (scratched) {
        const pos = findSafeCuePlacement(false);
        respotBall(cue, pos.x, pos.y, false);
      }
      state.currentPlayer = other;
      state.declaredPocket = null;
      state.turnTimer = CONFIG.rules.turnDurationSec;
      state.phase = (state.mode === "ai" && state.currentPlayer === 2) ? "AI_THINKING" : "BALL_IN_HAND";
      if (state.mode === "ai" && state.currentPlayer === 2) AI.placeCueBall(false);
      showBanner(`${foulReason} · Bola en mano para ${state.players[other].name}`, "foul", 3.0);
      return;
    }

    // Tiro limpio: asignar grupos si la mesa estaba abierta y cayó alguna bola
    let keepTurn = false;
    if (state.tableOpen) {
      if (objectPockets.length > 0) {
        const firstPocketedGroup = getGroupOfBall(objectPockets[0].ballId);
        const otherGroup = firstPocketedGroup === "solids" ? "stripes" : "solids";
        state.players[pNum].group = firstPocketedGroup;
        state.players[other].group = otherGroup;
        state.tableOpen = false;
        SideRail.syncGroups(state.players[1].group);

        for (const b of state.balls) {
          if (b.pocketed && b.id > 0 && b.id !== 8) {
            const g = getGroupOfBall(b.id);
            if (state.players[1].group === g && !state.players[1].pocketed.includes(b.id)) {
              state.players[1].pocketed.push(b.id);
            } else if (state.players[2].group === g && !state.players[2].pocketed.includes(b.id)) {
              state.players[2].pocketed.push(b.id);
            }
          }
        }
        keepTurn = true;
        const label = firstPocketedGroup === "solids" ? "Lisas (1–7)" : "Rayadas (9–15)";
        showBanner(`${player.name} juega con ${label}`, "info", 2.6);
      }
    } else {
      keepTurn = objectPockets.some(ep => getGroupOfBall(ep.ballId) === player.group);
    }

    if (!keepTurn) state.currentPlayer = other;
    state.declaredPocket = null;
    state.kitchenOnly = false;
    state.turnTimer = CONFIG.rules.turnDurationSec;

    if (state.mode === "ai" && state.currentPlayer === 2) {
      state.phase = "AI_THINKING";
    } else {
      state.phase = "AIM";
      if (isPlayerOnEightBall(state.currentPlayer)) {
        showBanner("Haz clic sobre una tronera para declarar la bola 8", "info", 2.8);
      }
    }
  }

  function handleTimeout() {
    if (state.mode === "practice" || state.mode === "challenge" || state.phase === "SIMULATING" || state.phase === "GAME_OVER" || state.phase === "CHOICE") return;
    const pNum = state.currentPlayer;
    const other = pNum === 1 ? 2 : 1;
    state.players[pNum].fouls += 1;
    AudioEngine.playFoul();
    state.currentPlayer = other;
    state.declaredPocket = null;
    state.kitchenOnly = false;
    state.turnTimer = CONFIG.rules.turnDurationSec;
    state.phase = state.mode === "ai" && other === 2 ? "AI_THINKING" : "BALL_IN_HAND";
    if (state.mode === "ai" && other === 2) AI.placeCueBall(false);
    showBanner(`Tiempo agotado · Bola en mano para ${state.players[other].name}`, "foul", 2.8);
  }

  return {
    onChoice(fn) { showChoice = fn; },
    state, getGroupOfBall, remainingBallsForGroup, isPlayerOnEightBall,
    isLegalTarget, isValidCuePlacement, findSafeCuePlacement,
    startMatch, reRack, resolveChoice, executeShot, evaluateTurnEnd, handleTimeout, showBanner
  };
})();
