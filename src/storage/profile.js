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
    coins: 50000,
    cash: 100,
    gems: 500,
    xp: 0,
    seasonXp: 40,
    seasonTierClaimed: 0,
    level: 10,
    wins: 15,
    challengeBest: 5,
    lastDailyClaim: 0,
    mailRead: false,
    offerClaimed: false,
    chests: createDefaultChests(),
    muted: false,
    quality: "high",
    equippedFelt: "bluefire",
    equippedWood: "carbon_blue",
    equippedCue: "dragon_inferno",
    unlockedFelts: ["emerald", "sapphire", "burgundy", "obsidian", "bluefire", "arctic", "violetstorm", "crimson"],
    unlockedCues: ["classic", "espana", "dragon_inferno", "crystal_blade", "archangel", "demon_king", "cyber_phantom", "dark_emperor"]
  };

  let data = load();

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return { ...defaults, chests: createDefaultChests() };
      const parsed = JSON.parse(raw);
      return {
        ...defaults,
        ...parsed,
        cash: typeof parsed.cash === "number" ? parsed.cash : defaults.cash,
        gems: typeof parsed.gems === "number" ? parsed.gems : defaults.gems,
        seasonXp: typeof parsed.seasonXp === "number" ? parsed.seasonXp : defaults.seasonXp,
        seasonTierClaimed: typeof parsed.seasonTierClaimed === "number" ? parsed.seasonTierClaimed : 0,
        challengeBest: typeof parsed.challengeBest === "number" ? parsed.challengeBest : 0,
        lastDailyClaim: typeof parsed.lastDailyClaim === "number" ? parsed.lastDailyClaim : 0,
        chests: Array.isArray(parsed.chests) && parsed.chests.length === 4 ? parsed.chests : createDefaultChests(),
        quality: CONFIG.graphics.presets[parsed.quality] ? parsed.quality : "high",
        equippedWood: CONFIG.shop.woods.some(w => w.id === parsed.equippedWood) ? parsed.equippedWood : "carbon_blue",
        equippedFelt: CONFIG.shop.felts.some(f => f.id === parsed.equippedFelt) ? parsed.equippedFelt : "emerald",
        equippedCue: CONFIG.shop.cues.some(c => c.id === parsed.equippedCue) ? parsed.equippedCue : "dragon_inferno",
        unlockedFelts: defaults.unlockedFelts,
        unlockedCues: Array.isArray(parsed.unlockedCues)
          ? Array.from(new Set([...parsed.unlockedCues, ...defaults.unlockedCues]))
          : defaults.unlockedCues
      };
    } catch {
      return { ...defaults, chests: createDefaultChests() };
    }
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch {
      // Modo privado o cuota llena
    }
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

  return { get, save, addReward, xpForNextLevel, canClaimDaily, claimDaily, createDefaultChests };
})();
