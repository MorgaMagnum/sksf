// Ultima puntata di ogni programma/podcast su YouTube (voci con yt in data.js) -> puntate.js
// Usa i feed RSS pubblici di YouTube: niente chiavi API.
// yt: "@handle" = canale esatto; yt: true = cerca il canale per titolo (controlla l'output!).
// Uso: node puntate.mjs   (il canale trovato viene ricordato; --rifai-canali per ricercarli)
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const DIR = fileURLToPath(new URL(".", import.meta.url));
const window = {};
new Function("window", fs.readFileSync(DIR + "data.js", "utf8"))(window);
const OUT = DIR + "puntate.js";
if (fs.existsSync(OUT)) new Function("window", fs.readFileSync(OUT, "utf8"))(window);
const VECCHIE = process.argv.includes("--rifai-canali") ? {} : (window.PUNTATE || {});

const H = { "User-Agent": "Mozilla/5.0 (stasera-che-si-fa)", "Accept-Language": "it-IT,it;q=0.9" };
const pausa = ms => new Promise(r => setTimeout(r, ms));
async function testo(u) { await pausa(500); const r = await fetch(u, { headers: H }); if (!r.ok) throw new Error(`${r.status} ${u}`); return r.text(); }
const decodifica = s => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
const ID_CANALE = /channel_id=(UC[\w-]{22})|"(?:externalId|channelId)":"(UC[\w-]{22})"/;

async function canale(i) {
  if (typeof i.yt === "string") {
    try { const m = (await testo(`https://www.youtube.com/${i.yt}`)).match(ID_CANALE); if (m) return m[1] || m[2]; }
    catch { /* handle sbagliato: provo con la ricerca */ }
  }
  const m = (await testo(`https://www.youtube.com/results?search_query=${encodeURIComponent(i.titolo)}&sp=EgIQAg%253D%253D`)).match(ID_CANALE);
  return m && (m[1] || m[2]);
}

function ultima(xml) {
  const nome = decodifica((xml.match(/<title>([^<]*)<\/title>/) || [])[1] || "");
  for (const [, e] of xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
    const url = (e.match(/<link rel="alternate" href="([^"]+)"/) || [])[1] || "";
    const titolo = decodifica((e.match(/<title>([^<]*)<\/title>/) || [])[1] || "");
    if (url.includes("/shorts/") || /#shorts/i.test(titolo)) continue; // solo puntate vere
    return { nomeCanale: nome, titolo, url, data: (e.match(/<published>([^<]+)/) || [])[1]?.slice(0, 10), thumb: (e.match(/<media:thumbnail url="([^"]+)"/) || [])[1] };
  }
  return null;
}

const OUTDATA = {};
for (const i of window.DATA.items.filter(i => i.yt)) {
  try {
    const id = VECCHIE[i.id]?.canale || await canale(i);
    if (!id) { console.log(`--   ${i.id}: canale non trovato (aggiungi yt: "@handle")`); continue; }
    const p = ultima(await testo(`https://www.youtube.com/feeds/videos.xml?channel_id=${id}`));
    if (!p) { console.log(`--   ${i.id}: nessuna puntata nel feed`); continue; }
    OUTDATA[i.id] = { canale: id, ...p };
    console.log(`OK   ${i.id} [${p.nomeCanale}] ${p.data}: ${p.titolo}`);
  } catch (e) { console.log(`ERR  ${i.id}: ${e.message}`); if (VECCHIE[i.id]) OUTDATA[i.id] = VECCHIE[i.id]; }
}
fs.writeFileSync(OUT, `// Generato da puntate.mjs: ultima puntata YouTube per voce. Non modificare a mano.\nwindow.PUNTATE = ${JSON.stringify(OUTDATA, null, 1)};\n`);
console.log(`\n${Object.keys(OUTDATA).length} programmi con ultima puntata.`);
