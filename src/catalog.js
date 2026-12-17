import { CONFIG } from './config.js';

// id, display name, cloth, frame, trim, motif, rarity, coin price, description
export const tables = [
  ['bluefire','Blue Fire Arena','bluefire','carbon_blue','#41cfff','wave','Épica',0,'Ondas de luz sobre fibra azul y acero.'],
  ['emerald','Emerald Elite','emerald','walnut','#f0bf69','leaf','Rara',0,'Nogal con hojas doradas y paño inglés.'],
  ['arctic','Arctic Ice','arctic','brushed_silver','#baf8ff','ice','Épica',0,'Cristales de hielo y acero cepillado.'],
  ['inferno','Crimson Inferno','crimson','midnight_chrome','#ff6f32','flame','Épica',0,'Cromo ahumado y reflejos de brasas.'],
  ['violet','Violet Storm','violetstorm','carbon_blue','#d6a4ff','pulse','Rara',0,'Electropulsos de amatista sobre carbono.'],
  ['classic','Classic Tournament','burgundy','oak','#edc184','line','Común',0,'Roble al aceite y paño burdeos.'],
  ['royal','Royal Gold','sapphire','walnut','#ffcd57','crown','Legendaria',350,'Coronas de oro pulido sobre nogal oscuro.'],
  ['diamond','Black Diamond','obsidian','brushed_silver','#ecfbff','diamond','Épica',250,'Acero tallado con incrustaciones de diamante.'],
  ['neon','Cyberpunk Neon','violetstorm','ebony','#15ffdb','circuit','Legendaria',420,'Circuitos verde plasma sobre ébano.'],
  ['racing','Carbon Racing','crimson','carbon_blue','#f9faff','race','Rara',160,'Tejido de carbono con franjas de competición.'],
  ['dragon','Dragon Flame','emerald','ebony','#ff9141','scale','Mítica',780,'Escamas de cobre bruñido y paño de jade.'],
  ['galaxy','Galaxy Edition','bluefire','midnight_chrome','#bd92ff','orbit','Mítica',850,'Órbitas de titanio sobre un cielo azul profundo.'],
  ['midnight','Midnight Luxury','obsidian','walnut','#e6ac87','fan','Legendaria',460,'Abanicos de oro rosa con nogal lacado.'],
  ['thunder','Electric Thunder','sapphire','carbon_blue','#fff34f','bolt','Épica',300,'Rayos de neón amarillo en carbono azul.'],
  ['obsidian','Obsidian Elite','obsidian','ebony','#fa535f','hex','Rara',180,'Panal negro con filos de rubí.'],
  ['phoenix','Golden Phoenix','burgundy','midnight_chrome','#ffca53','wing','Mítica',900,'Plumas de oro sobre cromo y paño granate.']
].map(([id,name,felt,wood,tint,motif,tier,price,lore])=>({id,name,felt,wood,tint,motif,tier,price,lore}));

export function equip(profile,kind,id,confirmed=false) {
  const table = kind === 'table';
  if (!table && kind !== 'cue') return false;
  const item = (table ? tables : CONFIG.shop.cues).find(c=>c.id === id);
  const owned = table ? profile.unlockedTables : profile.unlockedCues;
  if (!item) return false;
  if (!owned.includes(id)) {
    if (!confirmed || !Number.isSafeInteger(profile.coins) || profile.coins < item.price) return false;
    profile.coins -= item.price;
    owned.push(id);
  }
  if (table) {
    profile.equippedTable = id;
    profile.equippedFelt = item.felt;
    profile.equippedWood = item.wood;
  } else profile.equippedCue = id;
  return true;
}
