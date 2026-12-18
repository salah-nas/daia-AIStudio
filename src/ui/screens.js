import { reducedMotion } from "../rendering/quality.js";
import { stages, cupResult } from "../game/cup.js";
import { createAcademy } from "./academy.js";
import { setupDialogs } from "./dialogs.js";
import { CONFIG, BALL_COLORS } from "../config.js";
import { AudioEngine } from "../audio/sound.js";
import { Storage } from "../storage/profile.js";
import { Physics } from "../physics/world.js";
import { GameEngine } from "../game/match.js";
import { createShop } from "./shop.js";
import { Renderer } from "../rendering/table.js";
import { Confetti } from "../rendering/confetti.js";

export const UI = (() => {
  let selectedDiff = Storage.get().difficulty;
  const academy = createAcademy();
  let round = null;
  let endModalShown = false;
  let captureHintTimeout = null;

  function createAvatarSvg(isAI) {
    if (isAI) {
      return `<svg width="24" height="24" viewBox="0 0 26 26" fill="none" aria-hidden="true">
        <rect x="4" y="6" width="18" height="14" rx="4" stroke="#E7C270" stroke-width="1.6"/>
        <circle cx="9.5" cy="12.5" r="1.7" fill="#E7C270"/>
        <circle cx="16.5" cy="12.5" r="1.7" fill="#E7C270"/>
        <line x1="9" y1="16.5" x2="17" y2="16.5" stroke="#9AA5B5" stroke-width="1.4" stroke-linecap="round"/>
      </svg>`;
    }
    return `<svg width="24" height="24" viewBox="0 0 26 26" fill="none" aria-hidden="true">
      <circle cx="13" cy="9.5" r="4" stroke="#F4F6F9" stroke-width="1.6"/>
      <path d="M5.5 21C6.5 17 9.5 15.5 13 15.5C16.5 15.5 19.5 17 20.5 21" stroke="#F4F6F9" stroke-width="1.6" stroke-linecap="round"/>
    </svg>`;
  }

  function formatSpaced(n) {
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  }

  function formatHMS(totalSec) {
    const s = Math.max(0, Math.floor(totalSec));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return `${String(h).padStart(2, "0")}h ${String(m).padStart(2, "0")}m ${String(sec).padStart(2, "0")}s`;
  }

  function formatShortDuration(totalSec) {
    const s = Math.max(0, Math.floor(totalSec));
    if (s >= 3600) {
      const h = Math.floor(s / 3600);
      const m = Math.floor((s % 3600) / 60);
      return m > 0 ? `${h}h ${String(m).padStart(2, "0")}m` : `${h} horas`;
    }
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  }

  function syncProfile() {
    const d = Storage.get();
    const nextXp = Storage.xpForNextLevel(d.level);
    const pct = Math.min(100, Math.round((d.xp / nextXp) * 100));
    document.getElementById("prof-level").textContent = d.level;
    document.getElementById("prof-xp").textContent = `${d.xp} / ${nextXp}`;
    document.getElementById("xp-fill").style.width = `${pct}%`;
    document.getElementById("prof-coins").textContent = formatSpaced(d.coins);
    document.getElementById("prof-cash").textContent = formatSpaced(d.cash || 0);
    document.getElementById("prof-gems").textContent = d.gems;
    document.getElementById("prof-wins").textContent = d.wins;
    document.getElementById("prof-challenge-best").textContent = `${d.challengeBest || 0} pts`;

    const cueObj = CONFIG.shop.cues.find(c => c.id === d.equippedCue) || CONFIG.shop.cues[0];
    document.getElementById("prof-cue-name").textContent = cueObj.name;

    const cuesCount = d.unlockedCues.length;
    const cuesTotal = CONFIG.shop.cues.length;
    document.getElementById("prof-cues-count").textContent = cuesCount;
    document.getElementById("prof-cues-text").textContent = `${cuesCount} / ${cuesTotal}`;
    document.getElementById("prof-cues-bar").style.width = `${Math.round((cuesCount / cuesTotal) * 100)}%`;

    const sXp = Math.min(220, d.seasonXp || 0);
    document.getElementById("season-val").textContent = `${sXp}/220`;
    document.getElementById("season-fill").style.width = `${Math.round((sXp / 220) * 100)}%`;
    document.getElementById("season-tier").textContent = String(Number(sXp>=40)+Number(sXp>=220));
    const smXp = document.getElementById("season-modal-xp");
    if (smXp) smXp.textContent = `${sXp} / 220 XP`;

    document.getElementById("leaderboard-timer").textContent = d.played + " duelos IA · " + d.wins + " victorias";
    document.getElementById("results").textContent = d.played
      ? d.played + " duelos IA · " + Math.round(100*d.wins/d.played) + "% victorias · Mejor racha " + d.bestStreak
      : "Completa un duelo contra la IA para registrar estadísticas.";
    document.getElementById("offer-timer").textContent = d.offerClaimed ? "Canjear" : "Recoger";
    document.getElementById("achievements").replaceChildren(...[
      [d.cups>0,"Duelo Maestro · Copas ganadas " + d.cups],
      [d.wins>=1,"Primera victoria contra la IA"],
      [d.bestStreak>=3,"Tres victorias consecutivas"],
      [d.challengeBest>0,"Puntuar en el reto de precisión"],
      [cuesCount===cuesTotal,"Coleccionar todos los tacos"]
    ].map(([earned,title]) => {
      const row = document.createElement("div");
      row.className = "club-row" + (earned ? " highlight" : "");
      row.textContent = (earned ? "✓ " : "Pendiente · ") + title;
      return row;
    }));
    document.getElementById("save-warning").hidden = Storage.canSave();
    const readyChests = (d.chests || []).filter(c => c.status === "ready" || (c.status === "unlocking" && Date.now() >= c.unlockEnd)).length;
    const rewardsCount = readyChests + (Storage.canClaimDaily() ? 1 : 0);
    const rwBadge = document.getElementById("prof-rewards-badge");
    rwBadge.textContent = rewardsCount;
    rwBadge.classList.toggle("hidden", rewardsCount === 0);

    const mailBadge = document.getElementById("mail-badge");
    mailBadge.classList.toggle("hidden", !!d.mailRead);

    document.getElementById("btn-daily-gift").classList.toggle("gift-ready", Storage.canClaimDaily());
    renderChests();
  }

  let activeChestIdx = 0;
  const chestCities = Storage.cities;

  function getChestSvg(tier, isReady) {
    const trim = tier === "Oro" ? "#f6d365" : (tier === "Plata" ? "#38bdf8" : "#10b981");
    const body = tier === "Oro" ? "#261f12" : (tier === "Plata" ? "#111c2b" : "#0e1e1c");
    return `<svg width="62" height="52" viewBox="0 0 64 54" fill="none" aria-hidden="true">
      ${isReady ? '<circle cx="32" cy="27" r="24" fill="rgba(52,211,153,0.18)"/>' : ''}
      <path d="M10 18C10 12 16 8 32 8C48 8 54 12 54 18V42C54 45 51 47 48 47H16C13 47 10 45 10 42V18Z" fill="${body}" stroke="${trim}" stroke-width="2.2"/>
      <path d="M10 24H54" stroke="#070a0f" stroke-width="3.2"/>
      <path d="M10 22H54" stroke="${trim}" stroke-width="1.4"/>
      <rect x="25" y="18" width="14" height="14" rx="4" fill="#0b0f17" stroke="${trim}" stroke-width="1.8"/>
      <circle cx="32" cy="25" r="4.5" fill="#f8fafc"/>
      <text x="32" y="27.5" text-anchor="middle" font-size="6.8" font-weight="900" fill="#0b0f17">8</text>
    </svg>`;
  }

  function renderChests() {
    const container = document.getElementById("chest-slots");
    if (!container) return;
    const d = Storage.get();
    const now = Date.now();
    let changed = false;

    container.innerHTML = d.chests.map((c, idx) => {
      if (c.status === "unlocking" && now >= c.unlockEnd) {
        c.status = "ready";
        changed = true;
      }
      const isReady = c.status === "ready";
      const isUnlocking = c.status === "unlocking";
      const remSec = isUnlocking ? Math.max(0, Math.ceil((c.unlockEnd - now) / 1000)) : c.durationSec;
      const pillText = isReady ? "¡Abrir!" : (isUnlocking ? "Abrir ya" : "Desbloquear");
      const timeText = isReady ? "¡Listo!" : formatShortDuration(remSec);
      const cls = isReady ? "chest-card chest-ready" : (isUnlocking ? "chest-card chest-unlocking" : "chest-card");
      return `
        <button type="button" class="${cls}" data-chest-idx="${idx}">
          <span class="chest-top-pill">${pillText}</span>
          ${getChestSvg(c.tier, isReady)}
          <div style="display:flex;flex-direction:column;gap:1px;">
            <span class="chest-city">${c.city}</span>
            <span class="chest-time tabular">${timeText}</span>
          </div>
        </button>
      `;
    }).join("");

    if (changed) Storage.save();

    container.querySelectorAll("[data-chest-idx]").forEach(btn => {
      btn.addEventListener("click", () => {
        AudioEngine.playUiTick(700);
        openChestModal(Number(btn.dataset.chestIdx));
      });
    });
  }

  function openChestModal(idx) {
    const d = Storage.get();
    const c = d.chests[idx];
    if (!c) return;
    activeChestIdx = idx;

    const now = Date.now();
    if (c.status === "unlocking" && now >= c.unlockEnd) {
      c.status = "ready";
      Storage.save();
    }

    const title = document.getElementById("chest-modal-title");
    const desc = document.getElementById("chest-modal-desc");
    const reward = document.getElementById("chest-reward-text");
    const actBtn = document.getElementById("btn-action-chest");

    const baseCoins = c.tier === "Oro" ? 240 : (c.tier === "Plata" ? 160 : 110);
    const baseXp = c.tier === "Oro" ? 50 : 30;
    title.textContent = `Cofre ${c.tier} · ${c.city}`;
    reward.textContent = `+${baseCoins} monedas · +${baseXp} XP · +2 billetes · +1 gema`;

    if (c.status === "ready") {
      desc.textContent = "¡Este cofre ya está desbloqueado! Ábrelo ahora para recoger tu botín.";
      actBtn.textContent = "Abrir cofre";
    } else if (c.status === "unlocking") {
      const rem = Math.max(0, Math.ceil((c.unlockEnd - now) / 1000));
      desc.textContent = `Desbloqueándose (${formatShortDuration(rem)} restantes). Puedes abrirlo al instante con 3 billetes.`;
      actBtn.textContent = "Abrir al instante (3 Billetes)";
    } else {
      desc.textContent = "Inicia la cuenta atrás gratuita de 3 horas para desbloquear este cofre.";
      actBtn.textContent = "Iniciar desbloqueo (3h)";
    }
    document.getElementById("chests-modal").classList.remove("hidden");
  }

  function handleChestAction() {
    const d = Storage.get();
    const c = d.chests[activeChestIdx];
    if (!c) return;

    const grantAndCycle = () => {
      const baseCoins = c.tier === "Oro" ? 240 : (c.tier === "Plata" ? 160 : 110);
      const baseXp = c.tier === "Oro" ? 50 : 30;
      AudioEngine.playChestOpen();
      const tiers = ["Bronce", "Plata", "Oro"];
      d.chests[activeChestIdx] = {
        id: c.id,
        city: chestCities[(chestCities.indexOf(c.city) + 1) % chestCities.length],
        tier: tiers[(tiers.indexOf(c.tier) + 1) % tiers.length],
        durationSec: 10800,
        status: "locked",
        unlockEnd: 0
      };
      Storage.addReward(baseCoins, baseXp, false, 1, 2);
      document.getElementById("chests-modal").classList.add("hidden");
      syncProfile();
    };

    if (c.status === "ready" || (c.status === "unlocking" && Date.now() >= c.unlockEnd)) {
      grantAndCycle();
    } else if (c.status === "unlocking") {
      if (d.cash >= 3) {
        d.cash -= 3;
        grantAndCycle();
      } else {
        AudioEngine.playFoul();
        document.getElementById("chest-modal-desc").textContent = "No tienes suficientes billetes (necesitas 3).";
      }
    } else {
      c.status = "unlocking";
      c.unlockEnd = Date.now() + c.durationSec * 1000;
      Storage.save();
      AudioEngine.playUiTick(780);
      document.getElementById("chests-modal").classList.add("hidden");
      syncProfile();
    }
  }

  function syncQualityButtons() {
    const q = Storage.get().quality;
    document.querySelectorAll("[data-quality]").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.quality === q);
    });
  }

  function syncMuteButtons() {
    const muted = AudioEngine.isMuted();
    const btnHud = document.getElementById("btn-mute");
    btnHud.classList.toggle("muted", muted);
    btnHud.textContent = muted ? "Mudo" : "Audio";

    const btnOpt = document.getElementById("btn-opt-mute");
    if (btnOpt) btnOpt.textContent = muted ? "Silenciado" : "Activo";
  }

  function setQuality(q) {
    if (!CONFIG.graphics.presets[q]) return;
    Storage.get().quality = q;
    Storage.save();
    syncQualityButtons();
    Renderer.invalidateCache();
    if (GameEngine.state.screen === "GAME") Renderer.resize();
  }

  function syncSpinDot() {
    const st = GameEngine.state;
    const dot = document.getElementById("spin-dot");
    dot.style.left = `${50 + st.spinX * 48}%`;
    dot.style.top = `${50 + st.spinY * 48}%`;
  }

  function syncPowerMeter() {
    const pct = Math.round(GameEngine.state.power * 100);
    document.getElementById("power-fill").style.height = `${pct}%`;
    document.getElementById("power-pct").textContent = `${pct}%`;
    document.getElementById("power-meter").classList.toggle("charged", pct >= 15);
  }

  function renderBallRack(containerId, playerNum) {
    const el = document.getElementById(containerId);
    const st = GameEngine.state;
    const player = st.players[playerNum];

    if (st.mode === "challenge") {
      if (playerNum === 1) {
        const ids = [1, 2, 3, 4, 5, 8];
        el.innerHTML = ids.map(id => {
          const ball = st.balls.find(b => b.id === id);
          const isPocketed = ball && ball.pocketed;
          const cls = isPocketed ? "mini-ball pocketed-dim" : "mini-ball remaining";
          return `<span class="${cls}" style="background:${BALL_COLORS[id]}; color:${id===8?'#fff':'#111'}">${id}</span>`;
        }).join("");
      } else {
        el.innerHTML = `<span style="font-size:11.5px; color:var(--accent-gold); font-weight:700;">Tiros restantes: ${st.challengeShotsLeft}</span>`;
      }
      return;
    }

    if (st.mode === "practice" && playerNum === 2) { el.innerHTML = ""; return; }
    if (st.mode === "practice" && playerNum === 1) {
      const pocketed = st.balls.filter(b => b.id > 0 && b.pocketed).map(b => b.id);
      el.innerHTML = pocketed.length
        ? pocketed.slice(-9).map(id => `<span class="mini-ball" style="background:${BALL_COLORS[id]}; color:${id===8?'#fff':'#111'}">${id}</span>`).join("")
        : `<span style="font-size:11.5px; color:var(--text-muted);">Mesa libre</span>`;
      return;
    }

    if (!player.group) {
      el.innerHTML = `<span style="font-size:11.5px; color:var(--text-muted);">Mesa abierta</span>`;
      return;
    }

    const ids = player.group === "solids" ? [1,2,3,4,5,6,7] : [9,10,11,12,13,14,15];
    const onEight = GameEngine.isPlayerOnEightBall(playerNum);

    let html = ids.map(id => {
      const ball = st.balls.find(b => b.id === id);
      const isPocketed = ball && ball.pocketed;
      const bg = BALL_COLORS[id];
      const cls = isPocketed ? "mini-ball pocketed-dim" : "mini-ball remaining";
      const stripeStyle = id >= 9 ? `background: linear-gradient(180deg, #f8fafc 22%, ${bg} 23%, ${bg} 77%, #f8fafc 78%);` : `background:${bg};`;
      return `<span class="${cls}" style="${stripeStyle}">${id}</span>`;
    }).join("");

    if (onEight) {
      html += `<span class="mini-ball remaining" style="background:#111317; color:#fff; border:1px solid #d8ae54;">8</span>`;
    }
    el.innerHTML = html;
  }

  let rackKey = "";
  function syncHUD() {
    const st = GameEngine.state;
    academy.update(st);
    const p1El = document.getElementById("hud-p1");
    const p2El = document.getElementById("hud-p2");

    const singleHud = st.mode === "practice" || st.mode === "challenge";
    p1El.classList.toggle("active-turn", st.currentPlayer === 1 && !singleHud);
    p2El.classList.toggle("active-turn", st.currentPlayer === 2 && !singleHud);
    p2El.style.opacity = st.mode === "practice" ? "0.35" : "1";

    document.getElementById("name-p1").textContent = st.players[1].name;
    document.getElementById("name-p2").textContent =
      st.mode === "practice" ? "Entrenamiento" : (st.mode === "challenge" ? "Reto de Precisión" : st.players[2].name);

    const grpText = (g, pNum) => {
      if (st.mode === "practice") return pNum === 1 ? "Práctica libre" : "Sin rival";
      if (st.mode === "challenge") return pNum === 1 ? `Combo x${st.challengeCombo}` : `${st.challengeScore} pts`;
      if (!g) return "Sin asignar";
      if (GameEngine.isPlayerOnEightBall(pNum)) return "Objetivo: Bola 8";
      return g === "solids" ? "Lisas (1–7)" : "Rayadas (9–15)";
    };
    document.getElementById("group-p1").textContent = grpText(st.players[1].group, 1);
    document.getElementById("group-p2").textContent = grpText(st.players[2].group, 2);

    const pocketed = st.balls.reduce((mask,b)=>b.pocketed ? mask | (1 << b.id) : mask,0);
    const key = [st.mode,st.players[1].group,st.players[2].group,st.challengeShotsLeft,pocketed].join("/");
    if (rackKey !== key) {
      rackKey = key;
      renderBallRack("rack-p1", 1);
      renderBallRack("rack-p2", 2);
    }

    const timerEl = document.getElementById("turn-timer");
    const ringEl = document.getElementById("timer-ring-fg");
    const turnEl = document.getElementById("turn-indicator");
    const statusEl = document.getElementById("game-status-text");
    const circ = 113.1;

    if (st.mode === "practice") {
      turnEl.textContent = "Modo Práctica";
      timerEl.textContent = "∞";
      timerEl.classList.remove("urgent");
      ringEl.style.strokeDashoffset = "0";
      ringEl.style.stroke = "#d8ae54";
      statusEl.textContent = "Sin límite de tiempo";
    } else if (st.mode === "challenge") {
      turnEl.textContent = "Reto de Precisión";
      timerEl.textContent = String(st.challengeShotsLeft);
      timerEl.classList.toggle("urgent", st.challengeShotsLeft <= 2);
      const ratio = Math.max(0, Math.min(1, st.challengeShotsLeft / CONFIG.rules.challengeShotsLimit));
      ringEl.style.strokeDashoffset = String(circ * (1 - ratio));
      ringEl.style.stroke = st.challengeShotsLeft <= 2 ? "#ef4444" : "#d8ae54";
      statusEl.textContent = st.phase === "BALL_IN_HAND"
        ? "Falta · Coloca la blanca"
        : `Puntos: ${st.challengeScore} · Combo x${st.challengeCombo}`;
    } else {
      turnEl.textContent = (round === null ? "Turno" : "Ronda " + (round+1) + "/3") + " · " + st.players[st.currentPlayer].name;
      const sec = Math.ceil(st.turnTimer);
      timerEl.textContent = String(sec);
      timerEl.classList.toggle("urgent", sec <= 7);

      const ratio = Math.max(0, Math.min(1, st.turnTimer / CONFIG.rules.turnDurationSec));
      ringEl.style.strokeDashoffset = String(circ * (1 - ratio));
      ringEl.style.stroke = sec <= 7 ? "#ef4444" : (sec <= 14 ? "#eab308" : "#d8ae54");

      if (st.phase === "CHOICE") {
        statusEl.textContent = "Elige cómo seguir";
      } else if (st.phase === "BALL_IN_HAND") {
        statusEl.textContent = st.kitchenOnly ? "Tras la línea · Fija la blanca" : "Bola en mano en toda la mesa";
      } else if (GameEngine.isPlayerOnEightBall(st.currentPlayer)) {
        statusEl.textContent = st.declaredPocket === null ? "Declara tronera para la 8" : `Tronera: ${Physics.pockets[st.declaredPocket].name}`;
      } else if (st.tableOpen) {
        statusEl.textContent = "Mesa abierta";
      } else {
        statusEl.textContent = st.phase === "AI_THINKING" ? "La IA está calculando..." : "Apunta y dispara";
      }
    }

    const toast = document.getElementById("banner-toast");
    if (st.bannerTimer > 0 && st.bannerMessage) {
      if (toast.textContent !== st.bannerMessage) toast.textContent = st.bannerMessage;
      toast.className = `banner-toast visible ${st.bannerType === "foul" ? "foul" : ""}`;
    } else {
      toast.className = "banner-toast";
    }
  }

  function showChoiceModal(title, desc, acceptLabel, rerackLabel) {
    document.getElementById("choice-title").textContent = title;
    document.getElementById("choice-desc").textContent = desc;
    document.getElementById("btn-choice-accept").textContent = acceptLabel;
    document.getElementById("btn-choice-rerack").textContent = rerackLabel;
    document.getElementById("choice-modal").classList.remove("hidden");
  }

  function openDailyModal() {
    const can = Storage.canClaimDaily();
    document.getElementById("daily-desc").textContent = can
      ? "Reclama tu bonificación diaria del club para ampliar tu colección."
      : "Ya reclamaste el premio de hoy. Disponible cada 24 horas desde el último cobro.";
    const claimBtn = document.getElementById("btn-claim-daily");
    claimBtn.disabled = !can;
    claimBtn.style.opacity = can ? "1" : "0.5";
    claimBtn.textContent = can ? "Reclamar premio" : "Ya reclamado";
    document.getElementById("daily-modal").classList.remove("hidden");
  }

  function animateCounter(el, target, suffix = "") {
    const start = performance.now();
    if (reducedMotion()) { el.textContent = target + suffix; return; }
    const dur = 680;
    function step(now) {
      const t = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = `${Math.round(target * eased)}${suffix}`;
      if (t < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function showEndModal() {
    if (endModalShown) return;
    endModalShown = true;
    const st = GameEngine.state;
    const won = st.winner === 1;

    document.getElementById("end-title").textContent =
      st.mode === "challenge"
        ? (won ? "¡Reto Superado!" : "Fin del Reto")
        : (st.mode === "local2p" ? `Victoria de ${st.players[st.winner].name}` : (won ? "¡Victoria!" : "Derrota"));
    const again = document.getElementById("btn-end-again");
    again.textContent = "Jugar de nuevo";
    if (round !== null) {
      const result = cupResult(round,st.winner);
      if (result.champion) Storage.get().cups++;
      document.getElementById("end-title").textContent = result.title;
      again.textContent = result.next ? "Jugar ronda " + (result.next+1) : "Nuevo torneo";
    }
    document.getElementById("end-reason").textContent = st.endReason;

    if (st.mode === "challenge") {
      document.getElementById("stat-p1-label").textContent = "Bolas embocadas";
      document.getElementById("stat-p2-label").textContent = "Puntuación";
      animateCounter(document.getElementById("stat-p1-balls"), st.players[1].pocketed.length);
      animateCounter(document.getElementById("stat-p2-balls"), st.challengeScore);
      if (st.challengeScore > (Storage.get().challengeBest || 0)) {
        Storage.get().challengeBest = st.challengeScore;
        Storage.save();
      }
    } else {
      document.getElementById("stat-p1-label").textContent = `Bolas · ${st.players[1].name}`;
      document.getElementById("stat-p2-label").textContent = `Bolas · ${st.players[2].name}`;
      animateCounter(document.getElementById("stat-p1-balls"), st.players[1].pocketed.length);
      animateCounter(document.getElementById("stat-p2-balls"), st.players[2].pocketed.length);
    }
    document.getElementById("stat-fouls").textContent = `${st.players[1].fouls} / ${st.players[2].fouls}`;

    const mins = String(Math.floor(st.matchTimeSec / 60)).padStart(2, "0");
    const secs = String(Math.floor(st.matchTimeSec % 60)).padStart(2, "0");
    document.getElementById("stat-duration").textContent = `${mins}:${secs}`;

    let coins = 15;
    let xp = 25;
    let gems = 0;
    if (st.mode === "challenge") {
      if (won) {
        coins = 50 + st.challengeShotsLeft * 15;
        xp = 80;
        gems = 5;
      } else {
        coins = 15;
        xp = 25;
        gems = 1;
      }
    } else if (st.mode === "ai" && won) {
      const mult = {easy:1.3, medium:2, hard:3, expert:4}[st.difficulty];
      coins = Math.round(40 * mult);
      xp = Math.round(60 * mult);
      gems = mult >= 3 ? mult : 1;
    } else if (st.mode === "local2p") {
      coins = 25;
      xp = 40;
      gems = 1;
    }
    Storage.recordMatch(st);
    Storage.addReward(coins, xp, st.mode === "ai" && won, gems);
    syncProfile();

    document.getElementById("reward-text").textContent =
      gems > 0 ? `+${coins} monedas · +${gems} gemas · +${xp} XP` : `+${coins} monedas · +${xp} XP`;
    document.getElementById("end-modal").classList.remove("hidden");

    if (won || st.mode === "local2p") {
      Confetti.start();
    }
  }

  function toggleMute() {
    const next = !AudioEngine.isMuted();
    AudioEngine.setMuted(next);
    Storage.get().muted = next;
    Storage.save();
    syncMuteButtons();
  }

  function toggleCaptureMode() {
    const active = document.body.classList.toggle("capture-mode");
    const pill = document.getElementById("capture-pill");
    if (captureHintTimeout) clearTimeout(captureHintTimeout);
    if (active) {
      pill.classList.add("show");
      captureHintTimeout = setTimeout(() => pill.classList.remove("show"), 2200);
    } else {
      pill.classList.remove("show");
    }
    Renderer.resize();
  }

  function togglePause() {
    const st = GameEngine.state;
    if (st.phase === "GAME_OVER" || st.phase === "CHOICE") return;
    st.paused = !st.paused;
    syncQualityButtons();
    document.getElementById("pause-modal").classList.toggle("hidden", !st.paused);
  }

  function hideModals() {
    endModalShown = false;
    Confetti.stop();
    const ids = [
      "pause-modal", "end-modal", "shop-modal", "options-modal",
      "rules-modal", "daily-modal", "choice-modal", "profile-modal",
      "clubs-modal", "leaderboard-modal", "mail-modal", "friends-modal",
      "season-modal", "event-modal", "minigames-modal", "chests-modal",
      "currency-modal", "cue-inspect-modal"
    ];
    for (const id of ids) {
      const el = document.getElementById(id);
      if (el) el.classList.add("hidden");
    }
  }

  let viewTimer = null;
  function switchToView(showId, hideId) {
    if (viewTimer) clearTimeout(viewTimer);
    const showEl = document.getElementById(showId);
    const hideEl = document.getElementById(hideId);
    hideEl.classList.add("view-hidden");
    viewTimer = setTimeout(() => {
      if (hideEl.classList.contains("view-hidden")) hideEl.classList.add("hidden");
    }, reducedMotion() ? 0 : 300);
    showEl.classList.remove("hidden");
    requestAnimationFrame(() => showEl.classList.remove("view-hidden"));
  }

  let startingMatch = false;
  function restart(advance = false) {
    const st = GameEngine.state;
    if (round !== null) round = advance ? cupResult(round,st.winner).next : 0;
    academy.reset(academy.active());
    hideModals();
    GameEngine.startMatch(st.mode, stages[round] || st.difficulty);
    Renderer.canvas.focus({preventScroll:true});
    syncAll();
  }

  function startMode(mode, variant) {
    if (startingMatch) return;
    startingMatch = true;
    round = variant === "cup" ? 0 : null;
    academy.reset(variant === "guide");
    AudioEngine.playUiTick(820);
    document.getElementById("avatar-p2").innerHTML = createAvatarSvg(mode === "ai");
    hideModals();

    const menuEl = document.getElementById("menu-screen");
    menuEl.classList.add("menu-zoom-out");
    setTimeout(() => {
      startingMatch = false;
      switchToView("game-screen", "menu-screen");
      GameEngine.startMatch(mode, stages[round] || selectedDiff);
      Renderer.canvas.focus({preventScroll:true});
      requestAnimationFrame(() => {
        Renderer.resize();
        syncAll();
      });
    }, reducedMotion() ? 0 : 250);
  }

  function returnToMenu() {
    GameEngine.state.screen = "MENU";
    GameEngine.state.paused = false;
    document.body.classList.remove("capture-mode");
    document.getElementById("menu-screen").classList.remove("menu-zoom-out");
    hideModals();
    switchToView("menu-screen", "game-screen");
    syncProfile();
  }

  function syncAll() {
    syncSpinDot();
    syncPowerMeter();
    syncHUD();
  }

  function renderHistory() {
    const list = document.getElementById("leaderboard-list");
    const names = { ai: "Duelo IA", local2p: "Dos jugadores", challenge: "Reto" };
    list.replaceChildren();
    for (const h of Storage.get().history) {
      const row = document.createElement("div");
      row.className = "club-row";
      const outcome = h.mode === "local2p" ? "Gana J" + h.winner :
        h.mode === "challenge" ? h.score + " pts" : h.winner === 1 ? "Victoria" : "Derrota";
      row.textContent = names[h.mode] + " · " + outcome + " · " + formatHMS(h.seconds);
      list.append(row);
    }
    if (!list.childElementCount) list.textContent = "Termina una partida para registrar tu primer resultado.";
  }

  function startMenuTimers() {
    setInterval(() => {
      if (document.hidden || GameEngine.state.screen !== "MENU") return;
      const chests = Storage.get().chests;
      const now = Date.now();
      if (chests.some(c => c.status === "unlocking" && now >= c.unlockEnd)) {
        syncProfile();
        if (!document.getElementById("chests-modal").classList.contains("hidden")) openChestModal(activeChestIdx);
      } else {
        for (const c of chests) {
          if (c.status !== "unlocking") continue;
          const time = document.querySelector('[data-chest-idx="'+c.id+'"] .chest-time');
          time.textContent = formatShortDuration(Math.ceil((c.unlockEnd-now)/1000));
        }
      }
      if (Storage.canClaimDaily() !== document.getElementById("btn-daily-gift").classList.contains("gift-ready")) syncProfile();
    }, 1000);
  }

  function setupCarouselDrag() {
    const track = document.getElementById("carousel-track");
    if (!track) return;
    let isDown = false;
    let startX = 0;
    let scrollLeft = 0;
    let dragged = false;

    track.addEventListener("pointerdown", (e) => {
      if (e.target.closest(".inline-diff-btn")) return;
      isDown = true;
      dragged = false;
      startX = e.clientX;
      scrollLeft = track.scrollLeft;
    });

    window.addEventListener("pointermove", (e) => {
      if (!isDown) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 6) {
        dragged = true;
        track.classList.add("dragging");
        track.scrollLeft = scrollLeft - dx;
      }
    });

    window.addEventListener("pointerup", () => {
      if (!isDown) return;
      isDown = false;
      track.classList.remove("dragging");
      if (dragged) {
        setTimeout(() => { dragged = false; }, 40);
      }
    });

    track.addEventListener("click", (e) => {
      if (dragged) {
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);

    document.getElementById("btn-carousel-left").addEventListener("click", () => {
      AudioEngine.playUiTick(620);
      track.scrollBy({ left: -226, behavior: "smooth" });
    });
    document.getElementById("btn-carousel-right").addEventListener("click", () => {
      AudioEngine.playUiTick(620);
      track.scrollBy({ left: 226, behavior: "smooth" });
    });
  }

  function init() {
    setupDialogs();
    AudioEngine.setMuted(Storage.get().muted);
    document.querySelectorAll("[data-setting]").forEach(input => {
      const field = input.dataset.setting;
      const update = () => {
        input.nextElementSibling.textContent = input.value + "%";
        Storage.get()[field] = Number(input.value);
        AudioEngine.mix();
      };
      input.value = Storage.get()[field];
      update();
      input.addEventListener("input", update);
      input.addEventListener("change", Storage.save);
    });
    syncMuteButtons();

    document.getElementById("avatar-p1").innerHTML = createAvatarSvg(false);
    syncProfile();
    syncQualityButtons();
    setupCarouselDrag();
    startMenuTimers();

    document.querySelectorAll("#menu-screen button, #menu-screen [role='button']").forEach(btn => {
      btn.addEventListener("mouseenter", () => AudioEngine.playUiTick(560));
    });

    const difficultyButtons = document.querySelectorAll("[data-diff]");
    const reflectDifficulty = () => difficultyButtons.forEach(btn => {
      const active = selectedDiff === btn.dataset.diff;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
    reflectDifficulty();
    difficultyButtons.forEach(btn => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        AudioEngine.playUiTick(720);
        selectedDiff = btn.dataset.diff;
        Storage.get().difficulty = selectedDiff;
        Storage.save();
        reflectDifficulty();
      });
    });

    document.querySelectorAll("[data-quality]").forEach(btn => {
      btn.addEventListener("click", () => {
        AudioEngine.playUiTick(740);
        setQuality(btn.dataset.quality);
      });
    });

    // Carrusel principal (5+1 placas 3D)
    document.getElementById("btn-play-ai").addEventListener("click", () => startMode("ai"));
    document.getElementById("btn-play-ai").addEventListener("keydown", (e) => {
      if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); startMode("ai"); }
    });
    document.getElementById("btn-event-card").addEventListener("click", () => {
      AudioEngine.playUiTick(680);
      document.getElementById("event-modal").classList.remove("hidden");
    });
    document.getElementById("btn-play-challenge").addEventListener("click", () => startMode("challenge"));
    document.getElementById("btn-play-minigames").addEventListener("click", () => {
      AudioEngine.playUiTick(700);
      document.getElementById("minigames-modal").classList.remove("hidden");
    });
    document.getElementById("btn-play-2p").addEventListener("click", () => startMode("local2p"));
    document.getElementById("btn-play-practice").addEventListener("click", () => startMode("practice"));

    // Modales de Tienda, Visor 3D y Opciones
    const openShop = createShop(syncProfile);
    const openOptions = () => {
      AudioEngine.playUiTick(680);
      syncQualityButtons();
      syncMuteButtons();
      document.getElementById("options-modal").classList.remove("hidden");
    };

    document.getElementById("btn-top-shop").addEventListener("click", openShop);
    document.getElementById("btn-top-cues").addEventListener("click", openShop);
    document.getElementById("btn-close-shop").addEventListener("click", () => {
      document.getElementById("shop-modal").classList.add("hidden");
    });
    document.getElementById("btn-shop-to-options").addEventListener("click", () => {
      document.getElementById("shop-modal").classList.add("hidden");
      openOptions();
    });

    document.getElementById("btn-top-options").addEventListener("click", openOptions);
    document.getElementById("btn-opt-mute").addEventListener("click", toggleMute);
    document.getElementById("btn-close-options").addEventListener("click", () => {
      document.getElementById("options-modal").classList.add("hidden");
    });
    document.getElementById("btn-options-to-shop").addEventListener("click", () => {
      document.getElementById("options-modal").classList.add("hidden");
      openShop();
    });
    document.getElementById("btn-options-rules").addEventListener("click", () => {
      document.getElementById("options-modal").classList.add("hidden");
      document.getElementById("rules-modal").classList.remove("hidden");
    });
    document.getElementById("btn-close-rules").addEventListener("click", () => {
      document.getElementById("rules-modal").classList.add("hidden");
    });

    // Barra superior + Sub-cabecera + Dock inferior
    document.getElementById("btn-top-clubs").addEventListener("click", () => {
      AudioEngine.playUiTick(680);
      document.getElementById("clubs-modal").classList.remove("hidden");
    });
    document.getElementById("btn-close-clubs").addEventListener("click", () => {
      document.getElementById("clubs-modal").classList.add("hidden");
    });

    document.getElementById("btn-top-profile").addEventListener("click", () => {
      AudioEngine.playUiTick(680);
      syncProfile();
      document.getElementById("profile-modal").classList.remove("hidden");
    });
    document.getElementById("btn-close-profile").addEventListener("click", () => {
      document.getElementById("profile-modal").classList.add("hidden");
    });

    document.getElementById("btn-top-leaderboard").addEventListener("click", () => {
      AudioEngine.playUiTick(700);
      renderHistory();
      document.getElementById("leaderboard-modal").classList.remove("hidden");
    });
    document.getElementById("btn-close-leaderboard").addEventListener("click", () => {
      document.getElementById("leaderboard-modal").classList.add("hidden");
    });

    document.getElementById("btn-top-rewards").addEventListener("click", () => {
      AudioEngine.playUiTick(740);
      const readyIdx = Storage.get().chests.findIndex(c => c.status === "ready");
      if (readyIdx >= 0) openChestModal(readyIdx);
      else openDailyModal();
    });

    document.getElementById("btn-mail").addEventListener("click", () => {
      AudioEngine.playUiTick(700);
      const btnClaim = document.getElementById("btn-claim-mail");
      const read = !!Storage.get().mailRead;
      btnClaim.disabled = read;
      btnClaim.style.opacity = read ? "0.5" : "1";
      btnClaim.textContent = read ? "Recibido" : "+150 Monedas";
      document.getElementById("mail-modal").classList.remove("hidden");
    });
    document.getElementById("btn-claim-mail").addEventListener("click", () => {
      const d = Storage.get();
      if (d.mailRead) return;
      d.mailRead = true;
      Storage.addReward(150, 15, false, 0, 0);
      AudioEngine.playChestOpen();
      syncProfile();
      const btnClaim = document.getElementById("btn-claim-mail");
      btnClaim.disabled = true;
      btnClaim.style.opacity = "0.5";
      btnClaim.textContent = "Recibido";
    });
    document.getElementById("btn-mail-rules").addEventListener("click", () => {
      document.getElementById("mail-modal").classList.add("hidden");
      document.getElementById("rules-modal").classList.remove("hidden");
    });
    document.getElementById("btn-close-mail").addEventListener("click", () => {
      document.getElementById("mail-modal").classList.add("hidden");
    });

    const milestones = [[40,100,2],[220,200,5]];
    function refreshPass() {
      const d = Storage.get();
      const next = milestones[d.seasonTierClaimed];
      const btn = document.getElementById("btn-claim-season");
      btn.disabled = !next || d.seasonXp < next[0];
      btn.textContent = next ? "Reclamar" : "Completado";
      document.getElementById("milestone").textContent = next
        ? next[0]+" XP · "+next[1]+" monedas y "+next[2]+" billetes" : "Todos los hitos cobrados";
    }
    document.getElementById("btn-season-pass").addEventListener("click", () => {
      refreshPass();
      document.getElementById("season-modal").classList.remove("hidden");
    });
    document.getElementById("btn-claim-season").addEventListener("click", () => {
      const d = Storage.get();
      const next = milestones[d.seasonTierClaimed];
      if (!next || d.seasonXp < next[0]) return;
      d.seasonTierClaimed++;
      Storage.addReward(next[1],0,false,0,next[2]);
      AudioEngine.playChestOpen();
      syncProfile();
      refreshPass();
    });
    document.getElementById("btn-close-season").addEventListener("click", () => {
      document.getElementById("season-modal").classList.add("hidden");
    });

    document.getElementById("btn-friends").addEventListener("click", () => {
      AudioEngine.playUiTick(720);
      document.getElementById("friends-modal").classList.remove("hidden");
    });
    document.getElementById("btn-friend-local").addEventListener("click", () => startMode("local2p"));
    document.getElementById("btn-friend-ai").addEventListener("click", () => startMode("ai"));
    document.getElementById("btn-close-friends").addEventListener("click", () => {
      document.getElementById("friends-modal").classList.add("hidden");
    });

    document.getElementById("btn-close-event").addEventListener("click", () => {
      document.getElementById("event-modal").classList.add("hidden");
    });
    document.getElementById("btn-event-practice").addEventListener("click", () => startMode("ai","cup"));
    document.getElementById("btn-tutorial").addEventListener("click", () => startMode("practice","guide"));

    document.getElementById("btn-mini-challenge").addEventListener("click", () => startMode("challenge"));
    document.getElementById("btn-mini-practice").addEventListener("click", () => startMode("practice"));
    document.getElementById("btn-close-minigames").addEventListener("click", () => {
      document.getElementById("minigames-modal").classList.add("hidden");
    });

    document.getElementById("btn-action-chest").addEventListener("click", handleChestAction);
    document.getElementById("btn-close-chest").addEventListener("click", () => {
      document.getElementById("chests-modal").classList.add("hidden");
    });

    const openCurrencyModal = () => {
      AudioEngine.playUiTick(740);
      const claimed = !!Storage.get().offerClaimed;
      const btnOffer = document.getElementById("btn-claim-offer");
      btnOffer.disabled = claimed;
      btnOffer.style.opacity = claimed ? "0.5" : "1";
      btnOffer.textContent = claimed ? "Recogido" : "Recoger";
      document.getElementById("currency-modal").classList.remove("hidden");
    };
    document.getElementById("btn-add-cash").addEventListener("click", openCurrencyModal);
    document.getElementById("btn-add-coins").addEventListener("click", openCurrencyModal);
    document.getElementById("daily-offer-btn").addEventListener("click", openCurrencyModal);

    document.getElementById("btn-claim-offer").addEventListener("click", () => {
      const d = Storage.get();
      if (d.offerClaimed) return;
      d.offerClaimed = true;
      Storage.addReward(250, 20, false, 0, 5);
      AudioEngine.playChestOpen();
      syncProfile();
      openCurrencyModal();
    });
    document.getElementById("btn-swap-cash").addEventListener("click", () => {
      const d = Storage.get();
      if (d.cash >= 5) {
        d.cash -= 5;
        Storage.addReward(200, 0, false, 0, 0);
        AudioEngine.playUiTick(840);
        syncProfile();
      } else {
        AudioEngine.playFoul();
      }
    });
    document.getElementById("btn-close-currency").addEventListener("click", () => {
      document.getElementById("currency-modal").classList.add("hidden");
    });

    // Regalo diario
    document.getElementById("btn-daily-gift").addEventListener("click", () => {
      AudioEngine.playUiTick(740);
      openDailyModal();
    });
    document.getElementById("btn-claim-daily").addEventListener("click", () => {
      if (Storage.claimDaily()) {
        AudioEngine.playChestOpen();
        syncProfile();
        openDailyModal();
      }
    });
    document.getElementById("btn-close-daily").addEventListener("click", () => {
      document.getElementById("daily-modal").classList.add("hidden");
    });

    // Decisión WPA (saque ilegal o bola 8 en el saque)
    document.getElementById("btn-choice-accept").addEventListener("click", () => {
      document.getElementById("choice-modal").classList.add("hidden");
      GameEngine.resolveChoice("accept");
      syncAll();
    });
    document.getElementById("btn-choice-rerack").addEventListener("click", () => {
      document.getElementById("choice-modal").classList.add("hidden");
      GameEngine.resolveChoice("rerack");
      syncAll();
    });

    document.getElementById("btn-pause").addEventListener("click", togglePause);
    document.getElementById("btn-mute").addEventListener("click", toggleMute);
    document.getElementById("btn-restart").addEventListener("click", () => restart());
    document.getElementById("btn-menu").addEventListener("click", returnToMenu);

    document.getElementById("btn-pause-shop").addEventListener("click", openShop);
    document.getElementById("btn-pause-resume").addEventListener("click", togglePause);
    document.getElementById("btn-pause-restart").addEventListener("click", () => restart());
    document.getElementById("btn-pause-menu").addEventListener("click", returnToMenu);

    document.getElementById("btn-end-again").addEventListener("click", () => restart(true));
    document.getElementById("btn-end-menu").addEventListener("click", returnToMenu);

    window.addEventListener("resize", () => {
      if (GameEngine.state.screen === "GAME") Renderer.resize();
    });
  }

  return {
    init, restart, syncProfile, syncSpinDot, syncPowerMeter, syncHUD,
    showChoiceModal, showEndModal, toggleMute, toggleCaptureMode, togglePause, hideModals, returnToMenu, syncAll
  };
})();
