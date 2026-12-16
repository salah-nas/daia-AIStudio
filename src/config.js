
export const CONFIG = {
  table: {
    width: 1000,
    height: 500,
    railMargin: 60,
    headStringX: 250,
    footSpotX: 750,
    footSpotY: 250,
    cornerPocketRadius: 24,
    sidePocketRadius: 22
  },
  // --- PARÁMETROS PRINCIPALES DE FÍSICA (AJUSTABLES) ---
  physics: {
    ballRadius: 13.5,
    maxShotSpeed: 36.0,          // Fuerza máx. realista y controlada (sin rebotes exagerados ni ping-pong)
    minShotSpeed: 1.5,           // Toque mínimo suave al 5%
    powerCurveExp: 1.45,         // Curva no lineal para precisión milimétrica en baja potencia
    restitutionBall: 0.95,       // Elasticidad natural bola-bola
    restitutionCushion: 0.78,    // Rebote absorbente y realista en banda (evita rebotes infinitos)
    cushionHighSpeedLoss: 0.0025,// Pérdida de energía en impactos de alta velocidad con cojines
    slidingFriction: 0.12,       // Fricción durante la fase inicial de deslizamiento
    rollingFriction: 0.07,       // Fricción de rodadura natural
    stopThreshold: 0.035,        // Umbral bajo de parada limpia
    minSubSteps: 10,             // Sub-stepping adaptativo mínimo
    maxSubSteps: 35,             // Sub-stepping adaptativo máximo
    collisionRelaxPasses: 3,     // 3 pasadas de relajación para estabilidad absoluta
    rackGap: 0.04,               // Separación milimétrica en el triángulo de saque
    spinTopBackFactor: 0.60,     // Intensidad de topspin / backspin
    spinSideCushionFactor: 0.40, // Efecto lateral al rebotar en banda
    spinDecay: 0.985             // Decaimiento progresivo del efecto lateral en rodadura
  },
  rules: {
    turnDurationSec: 30,
    legalBreakMinCushionBalls: 4,
    challengeShotsLimit: 8,
    challengeTargetBalls: 6
  },
  sideRail: {
    gap: 16,                     // Separación entre marco de mesa y bandeja lateral
    width: 92,                   // Ancho total de la bandeja externa
    padY: 22,                    // Margen vertical respecto al borde del canvas
    ballRadius: 12.0,            // Radio visual de las bolas dentro del canal
    gravity: 0.36,               // Aceleración de caída por la canaleta inclinada
    restitution: 0.36,           // Pequeño rebote al chocar entre sí o con el tope
    damping: 0.985
  },
  ai: {
    thinkTimeMs: 750,
    difficulties: {
      easy:   { label: "Fácil",   angleJitter: 0.085, powerJitter: 0.22, pickTopN: 4, bankChance: 0.05 },
      medium: { label: "Medio",   angleJitter: 0.032, powerJitter: 0.11, pickTopN: 2, bankChance: 0.25 },
      hard:   { label: "Difícil", angleJitter: 0.008, powerJitter: 0.04, pickTopN: 1, bankChance: 0.55 }
    }
  },
  // --- PARÁMETROS VISUALES Y PREAJUSTES DE CALIDAD ---
  graphics: {
    shadowOpacity: 0.42,
    shadowBlur: 5.5,
    ambientOcclusionAlpha: 0.42,
    specularIntensity: 0.82,
    envReflectionIntensity: 0.28,
    lampLightIntensity: 0.18,
    vignetteStrength: 0.42,
    particleScale: 1.0,
    shakeIntensity: 1.0,
    zoomOnEightPocket: 1.075,
    contrastBoost: 1.04,
    saturationBoost: 1.08,
    presets: {
      low: {
        label: "Baja", dprCap: 1, shadows: false, ambientOcclusion: false,
        ballReflections: false, motionBlur: false, particles: false, dustMotes: false,
        chalkMarks: false, cameraShake: false, postFx: false, roomBg: false, maxParticles: 0
      },
      medium: {
        label: "Media", dprCap: 1.5, shadows: true, ambientOcclusion: true,
        ballReflections: false, motionBlur: false, particles: true, dustMotes: false,
        chalkMarks: true, cameraShake: true, postFx: false, roomBg: true, maxParticles: 55
      },
      high: {
        label: "Alta", dprCap: 2, shadows: true, ambientOcclusion: true,
        ballReflections: false, motionBlur: true, particles: true, dustMotes: true,
        chalkMarks: true, cameraShake: true, postFx: true, roomBg: true, maxParticles: 110
      },
      ultra: {
        label: "Ultra", dprCap: 2.5, shadows: true, ambientOcclusion: true,
        ballReflections: true, motionBlur: true, particles: true, dustMotes: true,
        chalkMarks: true, cameraShake: true, postFx: true, roomBg: true, maxParticles: 180
      }
    }
  },
  shop: {
    felts: [
      { id: "emerald",  name: "Verde Clásico", light: "#1b7f50", mid: "#115e3b", dark: "#093c25" },
      { id: "sapphire", name: "Azul Torneo",   light: "#1f69a1", mid: "#144973", dark: "#0a2a45" },
      { id: "burgundy", name: "Rojo Burdeos",  light: "#8e2739", mid: "#661826", dark: "#3e0b15" },
      { id: "obsidian", name: "Negro Carbón",  light: "#303844", mid: "#1f252e", dark: "#12161c" },
      { id: "bluefire", name: "Blue Fire Arena", light: "#249cff", mid: "#0759b8", dark: "#06254f" },
      { id: "arctic", name: "Arctic Ice", light: "#67e8f9", mid: "#0e7490", dark: "#083344" },
      { id: "violetstorm", name: "Violet Storm", light: "#a78bfa", mid: "#6d28d9", dark: "#2e1065" },
      { id: "crimson", name: "Crimson Night", light: "#f87171", mid: "#991b1b", dark: "#450a0a" }
    ],
    woods: [
      { id: "oak", name: "Roble", light: "#8b5e34", mid: "#694221", dark: "#432811", grain: "rgba(25,12,4,0.22)" },
      { id: "walnut", name: "Nogal", light: "#5d351c", mid: "#422411", dark: "#271408", grain: "rgba(12,5,2,0.28)" },
      { id: "ebony", name: "Ébano", light: "#2c2a2e", mid: "#1b1a1d", dark: "#0f0e11", grain: "rgba(255,255,255,0.05)" },
      { id: "carbon_blue", name: "Carbono Azul", light: "#315b85", mid: "#142b48", dark: "#071426", grain: "rgba(125,211,252,0.12)" },
      { id: "brushed_silver", name: "Acero Plateado", light: "#cbd5e1", mid: "#64748b", dark: "#1e293b", grain: "rgba(255,255,255,0.16)" },
      { id: "midnight_chrome", name: "Cromo Midnight", light: "#52647b", mid: "#202d40", dark: "#080d17", grain: "rgba(96,165,250,0.12)" }
    ],
    cues: [
      { id: "dragon_inferno", name: "Dragon Inferno", category: "surprise", tier: "Legendary Level MAX", price: 380, fragments: 1, maxFragments: 1, force: 5, aim: 5, spin: 5, time: 5, butt: "#7c2d12", shaft: "#fef08a", ring: "#ef4444", wrap: "#c2410c", accent: "#fbbf24", theme: "fire", lore: "Escamas metálicas forjadas a fuego, espinas dorsales dentadas, cuernos curvos de dragón en el puente y una triple garra trasera aprisionando un núcleo de magma." },
      { id: "crystal_blade", name: "Crystal Blade", category: "surprise", tier: "Legendary Level MAX", price: 370, fragments: 1, maxFragments: 1, force: 5, aim: 5, spin: 4, time: 5, butt: "#831843", shaft: "#f472b6", ring: "#ec4899", wrap: "#500724", accent: "#e879f9", theme: "crystal", lore: "Chasis cromado de doble riel con cuchillas de cristal facetado magenta/violeta sobresaliendo lateralmente y doble alabarda cristalina en el remate." },
      { id: "archangel", name: "Archangel", category: "victory", tier: "Legendary Level MAX", price: 360, fragments: 1, maxFragments: 1, force: 5, aim: 4, spin: 5, time: 5, butt: "#b45309", shaft: "#f59e0b", ring: "#fbbf24", wrap: "#78350f", accent: "#38bdf8", theme: "celestial", lore: "Alas metálicas celestiales multicapa en plata bruñida y oro de 24k, filigrana helicoidal a lo largo del fuste, anillo halo y corona de lanza alada." },
      { id: "demon_king", name: "Demon King", category: "surprise", tier: "Legendary Level MAX", price: 350, fragments: 1, maxFragments: 1, force: 5, aim: 5, spin: 4, time: 4, butt: "#18181b", shaft: "#ef4444", ring: "#dc2626", wrap: "#27272a", accent: "#f97316", theme: "demonic", lore: "Espina de hierro oscuro erizada de púas demoníacas asimétricas, placas blindadas remachadas y enormes cuernos curvos en el puente y en el pomo." },
      { id: "cyber_phantom", name: "Cyber Phantom", category: "surprise", tier: "Legendary Level MAX", price: 340, fragments: 1, maxFragments: 1, force: 4, aim: 5, spin: 5, time: 5, butt: "#090d16", shaft: "#38bdf8", ring: "#0284c7", wrap: "#1e293b", accent: "#22d3ee", theme: "cyber", lore: "Exoesqueleto mecanizado de titanio y carbono con aletas estabilizadoras, servo-anillos hidráulicos, canales de circuito cian y pinzas de riel electromagnético." },
      { id: "dark_emperor", name: "Dark Emperor", category: "victory", tier: "Legendary Level MAX", price: 330, fragments: 1, maxFragments: 1, force: 5, aim: 5, spin: 5, time: 4, butt: "#0f0e13", shaft: "#c084fc", ring: "#a855f7", wrap: "#2e1065", accent: "#fbbf24", theme: "emperor", lore: "Acero negro martillado con cheurones de oro oscuro, guadañas imperiales asimétricas, incrustaciones amatista y corona gótica de tres puntas con anillo real." }
    ]
  }
};

export const BALL_COLORS = {
  0:  "#f8fafc",
  1:  "#eab308",
  2:  "#2563eb",
  3:  "#dc2626",
  4:  "#7c3aed",
  5:  "#ea580c",
  6:  "#16a34a",
  7:  "#7f1d1d",
  8:  "#111317",
  9:  "#eab308",
  10: "#2563eb",
  11: "#dc2626",
  12: "#7c3aed",
  13: "#ea580c",
  14: "#16a34a",
  15: "#7f1d1d"
};
