import { tables } from "../catalog.js";
import { CONFIG } from "../config.js";

export const Storage = (() => {
  const KEY = "salon_ocho_save_v1";
  function createDefaultChests() {
    return [
      { id: 0, city: "Madrid",      tier: "Oro",    durationSec: 10800, status: "ready",     unlockEnd: 0 },
      { id: 1, city: "Las Vegas",   tier: "Plata",  durationSec: 10800, status: "locked",    unlockEnd: 0 },
      { id: 2, city: "Montecarlo",  tier: "Plata",  durationSec: 10800, status: "locked",    unlockEnd: 0 },
      { id: 3, city: "Tokio",       tier: "Bronce", durationSec: 10800, status: "locked",    unlockEnd: 0 }
    ];
  }
  const defaults = {
    version: 2,
    cups: 0, played: 0, streak: 0, bestStreak: 0, history: [],
    master: 80, sounds: 80, music: 0, sensitivity: 100,
    coins: 500,
    cash: 5,
    gems: 0,
    xp: 0,
    seasonXp: 0,
    seasonTierClaimed: 0,
    level: 1,
    wins: 0,
    challengeBest: 0,
    lastDailyClaim: 0,
    mailRead: false,
    offerClaimed: false,
    chests: createDefaultChests(),
    muted: false,
    quality: "high", difficulty: "medium",
    equippedFelt: "bluefire",
    equippedWood: "carbon_blue",
    equippedCue: "dragon_inferno",
    unlockedFelts: ["emerald", "sapphire", "burgundy", "obsidian", "bluefire", "arctic", "violetstorm", "crimson"],
    unlockedCues: ["dragon_inferno","maple"],
    equippedTable: "bluefire",
    unlockedTables: tables.filter(t=>!t.price).map(t=>t.id)
  };

  const cities = ["Madrid", "Las Vegas", "Montecarlo", "Tokio", "París", "Roma"];
  const count = (n, fallback = 0, max = 1e9) =>
    Number.isSafeInteger(n) && n >= 0 && n <= max ? n : fallback;

  function normalize(raw) {
    const d = structuredClone(defaults);
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return d;
    for (const key of ["coins","gems","cash","seasonXp","challengeBest"]) d[key] = count(raw[key]);
    d.level = Math.max(1, count(raw.level, 1, 100000));
    d.xp = count(raw.xp, 0, xpForNextLevel(d.level)-1);
    d.seasonTierClaimed = count(raw.seasonTierClaimed, 0, 2);
    d.lastDailyClaim = count(raw.lastDailyClaim, 0, Date.now());
    for (const key of ["mailRead","offerClaimed","muted"]) d[key] = raw[key] === true;
    for (const key of ["master","music","sounds"]) d[key] = count(raw[key], d[key], 100);
    d.sensitivity = Math.max(10,count(raw.sensitivity,100,200));
    if (typeof raw.quality === "string" && Object.hasOwn(CONFIG.graphics.presets,raw.quality)) d.quality = raw.quality;
    if (typeof raw.difficulty === "string" && Object.hasOwn(CONFIG.ai.difficulties,raw.difficulty)) d.difficulty = raw.difficulty;
    const valid = (items,id) => items.some(item => item.id === id);
    if (valid(CONFIG.shop.felts, raw.equippedFelt)) d.equippedFelt = raw.equippedFelt;
    if (valid(CONFIG.shop.woods, raw.equippedWood)) d.equippedWood = raw.equippedWood;
    const owned = Array.isArray(raw.unlockedCues) ? raw.unlockedCues : [];
    d.unlockedCues = CONFIG.shop.cues.filter(c => defaults.unlockedCues.includes(c.id) || owned.includes(c.id)).map(c => c.id);
    if (d.unlockedCues.includes(raw.equippedCue)) d.equippedCue = raw.equippedCue;
    d.unlockedTables = tables.filter(t=>!t.price || (Array.isArray(raw.unlockedTables) && raw.unlockedTables.includes(t.id))).map(t=>t.id);
    const match = tables.find(t=>t.felt===d.equippedFelt && t.wood===d.equippedWood && d.unlockedTables.includes(t.id));
    d.equippedTable = match && (raw.equippedTable === undefined || match.id === raw.equippedTable) ? match.id : null;
    for (const c of d.chests) {
      const entry = raw.chests?.[c.id];
      if (!entry || !["ready","locked","unlocking"].includes(entry.status)) continue;
      if (cities.includes(entry.city)) c.city = entry.city;
      if (["Oro","Plata","Bronce"].includes(entry.tier)) c.tier = entry.tier;
      c.status = entry.status;
      c.unlockEnd = count(entry.unlockEnd, 0, Date.now()+c.durationSec*1000);
      if (c.status === "unlocking" && !c.unlockEnd) c.status = "locked";
    }
    // v1 seeded 15 wins and a score of 5. Preserve raw totals separately.
    d.legacyWins = count(raw.version === 2 ? raw.legacyWins : raw.wins);
    if (raw.version !== 2 && d.challengeBest === 5) d.challengeBest = 0;
    if (raw.version === 2) {
      d.played = count(raw.played);
      d.cups = count(raw.cups,0,Math.floor(d.played/3));
      d.wins = count(raw.wins,0,d.played);
      d.bestStreak = count(raw.bestStreak,0,d.wins);
      d.streak = count(raw.streak,0,d.bestStreak);
      if (Array.isArray(raw.history)) d.history = raw.history.slice(0,20)
        .filter(h => h && ["ai","local2p","challenge"].includes(h.mode) && [1,2].includes(h.winner))
        .map(h => ({mode:h.mode,winner:h.winner,seconds:count(h.seconds),score:count(h.score)}));
    }
    return d;
  }

  let writable = true;
  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return normalize(null);
      const parsed = JSON.parse(raw);
      if (parsed?.version > 2) writable = false;
      return normalize(parsed);
    } catch {
      writable = false;
      return normalize(null);
    }
  }

  const data = load();
  function save() {
    if (!writable) return false;
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
      return true;
    } catch {
      writable = false;
      if (typeof document !== "undefined") document.getElementById("save-warning")?.removeAttribute("hidden");
      return false;
    }
  }

  function recordMatch(st) {
    if (st.mode === "ai") {
      data.played++;
      data.streak = st.winner === 1 ? data.streak+1 : 0;
      data.bestStreak = Math.max(data.streak, data.bestStreak);
    }
    data.history.unshift({mode:st.mode,winner:st.winner,seconds:Math.floor(st.matchTimeSec),score:st.challengeScore});
    data.history.length = Math.min(20,data.history.length);
  }

  function xpForNextLevel(level) { return level * 100; }

  function addReward(coinsEarned, xpEarned, won, gemsEarned = 0, cashEarned = 0) {
    data.coins += coinsEarned;
    data.gems += gemsEarned;
    data.cash += cashEarned;
    data.xp += xpEarned;
    data.seasonXp = (data.seasonXp || 0) + xpEarned;
    if (won) data.wins += 1;
    while (data.xp >= xpForNextLevel(data.level)) {
      data.xp -= xpForNextLevel(data.level);
      data.level += 1;
    }
    save();
  }

  function canClaimDaily() {
    return Date.now() - (data.lastDailyClaim || 0) >= 24 * 60 * 60 * 1000;
  }

  function claimDaily() {
    if (!canClaimDaily()) return false;
    data.lastDailyClaim = Date.now();
    addReward(60, 20, false, 4, 2);
    return true;
  }

  function get() { return data; }

  return { normalize, recordMatch, cities, canSave: () => writable, get, save, addReward, xpForNextLevel, canClaimDaily, claimDaily, createDefaultChests };
})();
