// Ultimi 30 giochi multiplayer usciti su Steam (solo giochi, con recensioni) -> steam-nuovi.js
// Fonte: ricerca pubblica dello store Steam, ordinata per data di uscita. Niente chiavi.
// Uso: node steam-nuovi.mjs
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const DIR = fileURLToPath(new URL(".", import.meta.url));
const QUANTI = 30, PAGINA = 100, MAX_PAGINE = 15;
const unesc = s => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").trim();
const campo = (r, re) => unesc((r.match(re) || [])[1] || "");

const giochi = [];
for (let p = 0; p < MAX_PAGINE && giochi.length < QUANTI; p++) {
  await new Promise(r => setTimeout(r, 800));
  // category1=998: solo giochi (niente DLC); category3=1: multigiocatore
  const r = await fetch(`https://store.steampowered.com/search/results/?sort_by=Released_DESC&category1=998&category3=1&infinite=1&start=${p * PAGINA}&count=${PAGINA}&cc=IT&l=italian`);
  if (!r.ok) throw new Error(`Steam ${r.status}`);
  const html = (await r.json()).results_html || "";
  for (const riga of html.split('<a href="https://store.steampowered.com/app/').slice(1)) {
    const recensioni = campo(riga, /data-tooltip-html="([^"]*)"/).split("&lt;br&gt;")[0].split("<br>")[0];
    if (!recensioni) continue; // senza recensioni: troppo presto per dire se vale
    const appid = (riga.match(/^(\d+)/) || [])[1];
    giochi.push({
      appid,
      titolo: campo(riga, /<span class="title">([^<]*)<\/span>/),
      data: campo(riga, /search_released[^>]*>([^<]*)</),
      prezzo: campo(riga, /discount_final_price[^>]*>([^<]*)</) || "",
      recensioni,
      url: `https://store.steampowered.com/app/${appid}/`,
      img: `https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/${appid}/header.jpg`,
    });
    if (giochi.length >= QUANTI) break;
  }
}
fs.writeFileSync(DIR + "steam-nuovi.js", `// Generato da steam-nuovi.mjs il ${new Date().toISOString().slice(0, 10)}. Non modificare a mano.\nwindow.STEAM_NUOVI = ${JSON.stringify(giochi, null, 1)};\n`);
giochi.forEach(g => console.log(`${g.data.padEnd(12)} ${g.titolo} · ${g.prezzo} · ${g.recensioni}`));
console.log(`\n${giochi.length} giochi.`);
