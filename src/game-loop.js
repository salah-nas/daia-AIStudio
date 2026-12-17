import { AudioEngine } from "./audio/sound.js";
import { VFX } from "./rendering/effects.js";
import { SideRail } from "./rendering/rail.js";
import { Physics } from "./physics/world.js";
import { GameEngine } from "./game/match.js";
import { AI } from "./ai/opponent.js";
import { Renderer } from "./rendering/table.js";
import { Confetti } from "./rendering/confetti.js";
import { Input } from "./input/controls.js";
import { UI } from "./ui/screens.js";

GameEngine.onChoice(UI.showChoiceModal);
UI.init();
Input.init();

const FIXED_DT = 1 / 60;
let lastTime = performance.now();
let accumulator = 0;
let hudAccumulator = 0;

const impacts = {
  onTray(id) {
    const st = GameEngine.state;
    const slot = id === 8 ? (st.currentPlayer === 1 ? "upper" : "lower") : null;
    SideRail.addBall(id, st.players[1].group, slot);
  },
  onPocket(b, pk) {
    AudioEngine.playPocketDrop(b.id === 8);
    VFX.onPocketDrop(b, pk);
  },
  onHit(a, b, impact) {
    AudioEngine.playBallHit(impact);
    VFX.onBallCollision(a, b, impact);
  },
  onCushion(b, nx, ny, speed) {
    AudioEngine.playCushionHit(speed);
    VFX.onCushionHit(b, nx, ny, speed);
  },
  onStop: VFX.onBallStopGlint
};

new ResizeObserver(() => {
  if (GameEngine.state.screen === "GAME") Renderer.resize();
}).observe(document.getElementById("table-stage"));
document.addEventListener("visibilitychange", () => {
  lastTime = performance.now();
  const st = GameEngine.state;
  if (document.hidden && st.screen === "GAME" && !st.paused && st.phase !== "CHOICE") UI.togglePause();
});

function mainLoop(now) {
  if (document.hidden) return requestAnimationFrame(mainLoop);
  const frameTime = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;

  const st = GameEngine.state;
  if (st.screen === "GAME") {
    if (!st.paused) {
      accumulator += frameTime;
      while (accumulator >= FIXED_DT) {
        Input.processHeldKeys(FIXED_DT);
        VFX.update(FIXED_DT, st.balls);
        SideRail.update(FIXED_DT);

        if (st.bannerTimer > 0) {
          st.bannerTimer = Math.max(0, st.bannerTimer - FIXED_DT);
        }

        if (st.phase !== "GAME_OVER" && st.phase !== "CHOICE") {
          st.matchTimeSec += FIXED_DT;
        }

        if (st.phase === "SIMULATING") {
          const moving = Physics.step(st.balls, st.shotEvents, impacts);
          if (!moving) {
            GameEngine.evaluateTurnEnd();
            UI.syncSpinDot();
            UI.syncHUD();
            if (st.phase === "GAME_OVER") UI.showEndModal();
          }
        } else if (st.phase === "AI_THINKING") {
          AI.update(FIXED_DT * 1000);
        } else if ((st.phase === "AIM" || st.phase === "BALL_IN_HAND" || st.phase === "SHOOTING") && st.mode !== "practice" && st.mode !== "challenge") {
          st.turnTimer -= FIXED_DT;
          if (st.turnTimer <= 0) {
            Input.cancel();
            GameEngine.handleTimeout();
            UI.syncPowerMeter();
            UI.syncHUD();
          }
        }

        accumulator -= FIXED_DT;
      }

      hudAccumulator += frameTime;
      if (hudAccumulator >= 0.12) {
        hudAccumulator = 0;
        UI.syncHUD();
      }
    }
    Renderer.render();
    Confetti.tick();
  }

  requestAnimationFrame(mainLoop);
}

requestAnimationFrame(mainLoop);

// Do not install an offline worker on authenticated Cloud previews or the Vite dev server.
if (import.meta.env.PROD && 'serviceWorker' in navigator && window.isSecureContext &&
    !location.hostname.endsWith('.preview.chatgpt.site')) {
  const prepareOffline = () => {
    navigator.serviceWorker.register('./sw.js', { updateViaCache:'none' })
      .catch(()=>console.warn('El juego sigue disponible en línea. No se pudo preparar la copia sin conexión.'));
  };
  if (document.readyState === 'complete') prepareOffline();
  else window.addEventListener('load',prepareOffline,{once:true});
}
