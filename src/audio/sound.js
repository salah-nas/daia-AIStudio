import { Storage } from "../storage/profile.js";

export const AudioEngine = (() => {
  let ctx = null;
  let muted = false;

  let master, sfx, ambient;
  function mix() {
    if (!ctx) return;
    const settings = Storage.get();
    const now = ctx.currentTime;
    master.gain.setTargetAtTime(muted || document.hidden ? 0 : settings.master / 100, now,.03);
    sfx.gain.setTargetAtTime(settings.sounds / 100, now,.03);
    ambient.gain.setTargetAtTime(settings.music / 100, now,.12);
  }

  // Capa ambiental opcional, con osciladores modulados lentamente.
  function setupMix() {
    master = ctx.createGain();
    master.connect(ctx.destination);
    sfx = ctx.createGain();
    sfx.connect(master);
    ambient = ctx.createGain();
    ambient.gain.value = master.gain.value = 0;
    ambient.connect(master);
    for (const [i,hz] of [110,164.81,220.3,261.63,329.63].entries()) {
      const voice = ctx.createOscillator(), swell = ctx.createOscillator();
      const depth = ctx.createGain(), envelope = ctx.createGain();
      voice.frequency.value = hz;
      swell.frequency.value = .045+.023*i;
      envelope.gain.value = depth.gain.value = .014;
      swell.connect(depth).connect(envelope.gain);
      voice.connect(envelope).connect(ambient);
      swell.start();
      voice.start();
    }
    document.addEventListener("visibilitychange", mix);
    mix();
  }

  function ensureCtx() {
    if (muted || typeof window === "undefined") return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return null;
      ctx = new AudioCtx();
      setupMix();
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function setMuted(val) { muted = !!val; mix(); }
  function isMuted() { return muted; }

  function playUiTick(pitch = 660) {
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(pitch * 1.18, now + 0.03);
    gain.gain.setValueAtTime(0.03, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
    osc.connect(gain).connect(sfx);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  function playCueHit(powerRatio) {
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime;
    const vol = Math.min(0.65, 0.14 + powerRatio * 0.5);
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(220 + powerRatio * 140, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.055);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain).connect(sfx);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  let lastBallSoundAt = 0;
  function playBallHit(impactSpeed) {
    const ac = ensureCtx();
    if (!ac) return;
    const strength = Math.min(1, impactSpeed / 22);
    if (strength < 0.02) return;
    const now = ac.currentTime;
    if (now - lastBallSoundAt < 0.016) return;
    lastBallSoundAt = now;

    const f1 = 1550 + Math.random() * 220;
    const f2 = 2850 + Math.random() * 350;
    const o1 = ac.createOscillator();
    const o2 = ac.createOscillator();
    const g = ac.createGain();
    o1.type = "sine";
    o2.type = "sine";
    o1.frequency.setValueAtTime(f1, now);
    o2.frequency.setValueAtTime(f2, now);
    o1.frequency.exponentialRampToValueAtTime(750, now + 0.032);
    o2.frequency.exponentialRampToValueAtTime(1100, now + 0.025);
    g.gain.setValueAtTime(0.45 * strength, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.042);
    o1.connect(g);
    o2.connect(g);
    g.connect(sfx);
    o1.start(now);
    o2.start(now);
    o1.stop(now + 0.045);
    o2.stop(now + 0.045);
  }

  function playCushionHit(speed) {
    const ac = ensureCtx();
    if (!ac) return;
    const strength = Math.min(1, speed / 18);
    if (strength < 0.03) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.075);
    gain.gain.setValueAtTime(0.3 * strength, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain).connect(sfx);
    osc.start(now);
    osc.stop(now + 0.085);
  }

  function playPocketDrop(isEightBall) {
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(isEightBall ? 190 : 165, now);
    osc.frequency.exponentialRampToValueAtTime(62, now + 0.16);
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    osc.connect(gain).connect(sfx);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  function playRailClack(speed) {
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime;
    const str = Math.min(0.18, speed * 0.028);
    if (str < 0.02) return;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(920, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.024);
    gain.gain.setValueAtTime(str, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.028);
    osc.connect(gain).connect(sfx);
    osc.start(now);
    osc.stop(now + 0.03);
  }

  function playFoul() {
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.linearRampToValueAtTime(125, now + 0.22);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain).connect(sfx);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  function playVictory() {
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + i * 0.09);
      gain.gain.setValueAtTime(0.14, now + i * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.32);
      osc.connect(gain).connect(sfx);
      osc.start(now + i * 0.09);
      osc.stop(now + i * 0.09 + 0.35);
    });
  }

  function playChestOpen() {
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime;
    [392.0, 523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = i % 2 === 0 ? "triangle" : "sine";
      osc.frequency.setValueAtTime(freq, now + i * 0.055);
      gain.gain.setValueAtTime(0.11, now + i * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.28);
      osc.connect(gain).connect(sfx);
      osc.start(now + i * 0.055);
      osc.stop(now + i * 0.055 + 0.3);
    });
  }

  return { mix, setMuted, isMuted, playUiTick, playCueHit, playBallHit, playCushionHit, playPocketDrop, playRailClack, playFoul, playVictory, playChestOpen };
})();
