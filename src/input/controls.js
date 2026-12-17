import { Storage } from "../storage/profile.js";
import { CONFIG } from "../config.js";
import { Physics } from "../physics/world.js";
import { GameEngine } from "../game/match.js";
import { Renderer } from "../rendering/table.js";
import { UI } from "../ui/screens.js";

export const Input = (() => {
  let pullingShot = false;
  let pullOrigin = { x: 0, y: 0 };
  let draggingSpin = false;
  let draggingPowerBar = false;
  const keysHeld = new Set();

  let activePointer = null;

  function cancel() {
    keysHeld.clear();
    activePointer = null;
    const st = GameEngine.state;
    if (st.phase === "SHOOTING") st.phase = "AIM";
    if (pullingShot || draggingPowerBar) {
      st.power = st.cuePullVisual = 0;
      UI.syncPowerMeter();
    }
    pullingShot = draggingPowerBar = draggingSpin = false;
  }

  function canHumanInteract() {
    const st = GameEngine.state;
    if (st.screen !== "GAME" || st.paused) return false;
    if (st.mode === "ai" && st.currentPlayer === 2) return false;
    return st.phase === "AIM" || st.phase === "SHOOTING" || st.phase === "BALL_IN_HAND";
  }

  function updateSpinFromClient(clientX, clientY) {
    const widget = document.getElementById("spin-widget");
    const rect = widget.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = (clientX - cx) / (rect.width / 2);
    let dy = (clientY - cy) / (rect.height / 2);
    setSpin(dx,dy);
  }

  function setSpin(dx,dy) {
    const len = Math.hypot(dx, dy);
    if (len > 0.84) { dx = (dx / len) * 0.84; dy = (dy / len) * 0.84; }
    GameEngine.state.spinX = dx;
    GameEngine.state.spinY = dy;
    UI.syncSpinDot();
  }

  function updatePowerBarFromClient(clientY) {
    const meter = document.getElementById("power-meter");
    const rect = meter.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (rect.bottom - clientY) / rect.height));
    GameEngine.state.power = ratio;
    GameEngine.state.cuePullVisual = ratio;
    UI.syncPowerMeter();
  }

  function needsPocketDeclaration(st) {
    return st.mode !== "practice" && st.mode !== "challenge" && GameEngine.isPlayerOnEightBall(st.currentPlayer);
  }

  function init() {
    const canvas = Renderer.canvas;
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("blur", cancel);
    document.addEventListener("visibilitychange", cancel);
    for (const id of ["btn-pause","btn-menu","btn-restart"]) {
      document.getElementById(id).addEventListener("click",cancel,true);
    }

    canvas.addEventListener("pointerdown", (e) => {
      if (!canHumanInteract()) return;
      const st = GameEngine.state;
      const pos = Renderer.clientToTable(e.clientX, e.clientY);

      if (e.button === 2) {
        pullingShot = false;
        st.power = 0;
        st.cuePullVisual = 0;
        if (st.phase === "SHOOTING") st.phase = "AIM";
        UI.syncPowerMeter();
        return;
      }
      if (e.button !== 0 || !e.isPrimary || activePointer !== null) return;

      if (st.phase === "BALL_IN_HAND") {
        const cue = st.balls[0];
        if (GameEngine.isValidCuePlacement(pos.x, pos.y, st.kitchenOnly)) {
          cue.x = pos.x;
          cue.y = pos.y;
          st.phase = "AIM";
          if (needsPocketDeclaration(st)) {
            GameEngine.showBanner("Haz clic en una tronera para declarar la bola 8", "info", 2.4);
          }
        }
        return;
      }

      if (needsPocketDeclaration(st)) {
        for (const pk of Physics.pockets) {
          if (Math.hypot(pos.x - pk.x, pos.y - pk.y) <= pk.r + 14) {
            st.declaredPocket = pk.id;
            GameEngine.showBanner(`Tronera declarada: ${pk.name}`, "info", 2.0);
            return;
          }
        }
        if (st.declaredPocket === null) {
          GameEngine.showBanner("Primero declara una tronera haciendo clic en ella", "foul", 2.2);
          return;
        }
      }

      if (e.pointerType !== "mouse") {
        const cue = st.balls[0];
        if (Math.hypot(pos.y-cue.y,pos.x-cue.x) > CONFIG.physics.ballRadius)
          st.aimAngle = Math.atan2(pos.y-cue.y,pos.x-cue.x);
      }
      activePointer = e.pointerId;
      pullingShot = true;
      st.phase = "SHOOTING";
      pullOrigin = { x: pos.x, y: pos.y };
      canvas.setPointerCapture(e.pointerId);
    });

    canvas.addEventListener("contextmenu", (e) => e.preventDefault());

    window.addEventListener("pointermove", (e) => {
      if (activePointer !== null && activePointer !== e.pointerId) return;
      if (!canHumanInteract()) return;
      if (activePointer === null && e.target !== canvas) return;
      if (draggingSpin) { updateSpinFromClient(e.clientX, e.clientY); return; }
      if (draggingPowerBar) { updatePowerBarFromClient(e.clientY); return; }
      const st = GameEngine.state;
      const pos = Renderer.clientToTable(e.clientX, e.clientY);
      const cue = st.balls[0];

      if (st.phase === "BALL_IN_HAND") {
        const R = CONFIG.physics.ballRadius;
        const maxX = st.kitchenOnly ? CONFIG.table.headStringX - R : CONFIG.table.width - R - 2;
        cue.x = Math.max(R + 2, Math.min(maxX, pos.x));
        cue.y = Math.max(R + 2, Math.min(CONFIG.table.height - R - 2, pos.y));
        return;
      }

      if (pullingShot && st.phase === "SHOOTING") {
        const dx = pos.x - pullOrigin.x;
        const dy = pos.y - pullOrigin.y;
        const backDist = -(dx * Math.cos(st.aimAngle) + dy * Math.sin(st.aimAngle));
        const ratio = Math.max(0, Math.min(1, backDist / 160));
        st.power = ratio;
        st.cuePullVisual = ratio;
        UI.syncPowerMeter();
      } else if (st.phase === "AIM") {
        st.aimAngle = Math.atan2(pos.y - cue.y, pos.x - cue.x);
      }
    });

    window.addEventListener("pointerup", (e) => {
      if (activePointer !== e.pointerId) return;
      activePointer = null;
      if (!canHumanInteract()) return cancel();
      if (draggingSpin) { draggingSpin = false; return; }
      if (draggingPowerBar) {
        draggingPowerBar = false;
        const st = GameEngine.state;
        if (canHumanInteract() && st.power >= 0.05) {
          if (needsPocketDeclaration(st) && st.declaredPocket === null) {
            GameEngine.showBanner("Declara una tronera antes de golpear la bola 8", "foul", 2.2);
            st.power = 0; st.cuePullVisual = 0; UI.syncPowerMeter();
            return;
          }
          GameEngine.executeShot(st.power);
        } else {
          st.power = st.cuePullVisual = 0;
        }
        UI.syncPowerMeter();
        return;
      }

      if (!pullingShot) return;
      pullingShot = false;
      try { Renderer.canvas.releasePointerCapture(e.pointerId); } catch {}

      const st = GameEngine.state;
      if (st.phase === "SHOOTING") {
        if (st.power >= 0.05) GameEngine.executeShot(st.power);
        else { st.phase = "AIM"; st.power = 0; st.cuePullVisual = 0; }
        UI.syncPowerMeter();
      }
    });

    window.addEventListener("wheel", (e) => {
      if (!canHumanInteract() || GameEngine.state.phase !== "AIM") return;
      const st = GameEngine.state;
      const delta = e.deltaY < 0 ? 0.06 : -0.06;
      st.power = Math.max(0, Math.min(1, st.power + delta));
      st.cuePullVisual = st.power;
      UI.syncPowerMeter();
    }, { passive: true });

    const spinWidget = document.getElementById("spin-widget");
    spinWidget.addEventListener("pointerdown", (e) => {
      if (!canHumanInteract() || GameEngine.state.phase !== "AIM" || !e.isPrimary ||
          activePointer !== null || e.button !== 0) return;
      activePointer = e.pointerId;
      e.currentTarget.setPointerCapture(e.pointerId);
      e.preventDefault();
      draggingSpin = true;
      updateSpinFromClient(e.clientX, e.clientY);
    });
    document.getElementById("btn-reset-spin").addEventListener("click", () => {
      GameEngine.state.spinX = 0;
      GameEngine.state.spinY = 0;
      UI.syncSpinDot();
    });

    const powerMeter = document.getElementById("power-meter");
    powerMeter.addEventListener("pointerdown", (e) => {
      if (!canHumanInteract() || GameEngine.state.phase !== "AIM" || !e.isPrimary ||
          activePointer !== null || e.button !== 0) return;
      activePointer = e.pointerId;
      e.currentTarget.setPointerCapture(e.pointerId);
      if (!canHumanInteract() || GameEngine.state.phase !== "AIM") return;
      e.preventDefault();
      draggingPowerBar = true;
      updatePowerBarFromClient(e.clientY);
    });

    window.addEventListener("keydown", (e) => {
      if (document.querySelector("dialog[open]")) return;
      const key = e.key.toLowerCase();
      if (e.altKey || e.ctrlKey || e.metaKey || (e.target.matches("input") && key !== "escape")) return;
      const st = GameEngine.state;
      if (e.target === canvas && canHumanInteract()) {
        const direction = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.code];
        if (direction && st.phase === "BALL_IN_HAND") {
          e.preventDefault();
          const cue = st.balls[0];
          const step = e.shiftKey ? 1 : 8;
          const x = cue.x + direction[0]*step;
          const y = cue.y + direction[1]*step;
          if (GameEngine.isValidCuePlacement(x,y,st.kitchenOnly)) Object.assign(cue,{x,y});
          return;
        }
        const spin = {a:[-1,0],d:[1,0],w:[0,-1],s:[0,1]}[key];
        if (st.phase === "AIM" && (spin || key === "0")) {
          e.preventDefault();
          if (spin) setSpin(st.spinX+spin[0]*.1,st.spinY+spin[1]*.1);
          else setSpin(0,0);
          return;
        }
      }
      if (e.code === "ShiftLeft" || e.code === "ArrowLeft" || e.code === "ArrowRight" || e.code === "ArrowUp" || e.code === "ArrowDown") {
        keysHeld.add(e.code);
      }

      if (["p","r","escape"].includes(key)) cancel();
      if (["p","r","f"].includes(key) && document.querySelector(".modal-backdrop:not(.hidden):not(#pause-modal)")) return;
      if (e.code === "Enter" && canHumanInteract() && GameEngine.state.phase === "BALL_IN_HAND" && !e.target.matches("button")) {
        const st = GameEngine.state;
        const cue = st.balls[0];
        if (GameEngine.isValidCuePlacement(cue.x,cue.y,st.kitchenOnly)) st.phase = "AIM";
      }
      if (/^[1-6]$/.test(key) && canHumanInteract() && needsPocketDeclaration(GameEngine.state))
        GameEngine.state.declaredPocket = Number(key)-1;
      if (key === "m") {
        UI.toggleMute();
      } else if (key === "f" && GameEngine.state.screen === "GAME") {
        UI.toggleCaptureMode();
      } else if (key === "p" && GameEngine.state.screen === "GAME") {
        UI.togglePause();
      } else if (key === "r" && GameEngine.state.screen === "GAME") {
        UI.restart();
      } else if (e.key === "Escape") {
        const inspectModal = document.getElementById("cue-inspect-modal");
        if (inspectModal && !inspectModal.classList.contains("hidden")) {
          inspectModal.classList.add("hidden");
          return;
        }
        const closeable = [
          "shop-modal", "options-modal", "rules-modal", "daily-modal",
          "profile-modal", "clubs-modal", "leaderboard-modal", "mail-modal",
          "friends-modal", "season-modal", "event-modal", "minigames-modal",
          "chests-modal", "currency-modal"
        ];
        let closed = false;
        for (const id of closeable) {
          const el = document.getElementById(id);
          if (el && !el.classList.contains("hidden")) {
            el.classList.add("hidden");
            closed = true;
          }
        }
        if (closed) return;
        if (!document.getElementById("pause-modal").classList.contains("hidden")) {
          UI.togglePause();
        } else if (document.body.classList.contains("capture-mode")) {
          UI.toggleCaptureMode();
        } else if (GameEngine.state.screen === "GAME") {
          UI.returnToMenu();
        }
      } else if (e.code === "Space" && canHumanInteract()) {
        const st = GameEngine.state;
        if (st.phase === "AIM" && st.power >= 0.05) {
          e.preventDefault();
          if (needsPocketDeclaration(st) && st.declaredPocket === null) {
            GameEngine.showBanner("Haz clic en una tronera para declarar la bola 8", "foul", 2.2);
            return;
          }
          GameEngine.executeShot(st.power);
          UI.syncPowerMeter();
        }
      }
    });

    window.addEventListener("keyup", (e) => { keysHeld.delete(e.code); });
  }

  function processHeldKeys(dtSec) {
    if (!canHumanInteract() || GameEngine.state.phase !== "AIM") return;
    const speed = 0.75 * dtSec * Storage.get().sensitivity / 100 * (keysHeld.has("ShiftLeft") ? .15 : 1);
    if (keysHeld.has("ArrowLeft")) GameEngine.state.aimAngle -= speed;
    if (keysHeld.has("ArrowRight")) GameEngine.state.aimAngle += speed;
    if (keysHeld.has("ArrowUp")) {
      GameEngine.state.power = Math.min(1, GameEngine.state.power + 0.65 * dtSec);
      GameEngine.state.cuePullVisual = GameEngine.state.power;
      UI.syncPowerMeter();
    }
    if (keysHeld.has("ArrowDown")) {
      GameEngine.state.power = Math.max(0, GameEngine.state.power - 0.65 * dtSec);
      GameEngine.state.cuePullVisual = GameEngine.state.power;
      UI.syncPowerMeter();
    }
  }

  return { init, cancel, processHeldKeys };
})();
