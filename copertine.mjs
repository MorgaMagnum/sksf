// Trova copertine reali e date di uscita e le scrive in immagini.js.
// Giochi: Steam (copertina verticale + data di uscita). Resto: Wikipedia (en, poi it). Se nulla: miniatura del trailer YouTube.
// Le immagini restano sui loro server: salviamo solo il link.
// Uso: node copertine.mjs            -> solo le voci senza copertina
//      node copertine.mjs --tutte    -> rifà tutto
// Se una voce prende l'immagine sbagliata, aggiungi in data.js il campo cerca: "titolo esatto su Wikipedia/Steam".
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const DIR = fileURLToPath(new URL(".", import.meta.url));
const window = {};
new Function("window", fs.readFileSync(DIR + "data.js", "utf8"))(window);
const OUT = DIR + "immagini.js";
const TUTTE = process.argv.includes("--tutte"); // rifà le ricerche ma tiene le copertine vecchie finché non trova le nuove
if (fs.existsSync(OUT)) new Function("window", fs.readFileSync(OUT, "utf8"))(window);
const IMG = window.IMG || {};
try { new Function("window", fs.readFileSync(DIR + "puntate.js", "utf8"))(window); } catch {}
const PUNTATE = window.PUNTATE || {}; // chi ha già la miniatura dell'ultima puntata non serve

const UA = { "User-Agent": "stasera-che-si-fa/1.0 (app personale)" };
const norm = s => s.toLowerCase().replace(/\(.*?\)/g, "").normalize("NFD").replace(/[^a-z0-9]/g, "");
const simile = (a, b) => { const x = norm(a), y = norm(b); return x.length > 2 && y.length > 2 && (x.includes(y) || y.includes(x)); };
const pausa = ms => new Promise(r => setTimeout(r, ms));
// pausa tra richieste e nuovo tentativo se il server dice "troppe richieste" (429)
async function json(u, tentativi = 4) {
  await pausa(1500);
  const r = await fetch(u, { headers: UA });
  if (r.status === 429 && tentativi > 0) { await pausa(15000); return json(u, tentativi - 1); }
  if (!r.ok) throw new Error(`${r.status} ${u.slice(0, 80)}`);
  return r.json();
}

async function steam(titolo) {
  const r = await json(`https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(titolo)}&cc=IT&l=italian`);
  const trovati = (r.items || []).filter(x => simile(x.name, titolo));
  const g = trovati.find(x => norm(x.name) === norm(titolo)) || trovati[0]; // il nome esatto batte "X Demo"
  if (!g) return null;
  const base = `https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/${g.id}/`;
  const alta = (await fetch(base + "library_600x900.jpg", { method: "HEAD" })).ok;
  const det = (await json(`https://store.steampowered.com/api/appdetails?appids=${g.id}&l=english`))[g.id]?.data;
  const data = det?.release_date?.date ? new Date(det.release_date.date + " UTC") : null;
  return {
    // i giochi nuovi hanno le immagini in una cartella con hash: header_image da appdetails è quello giusto
    url: alta ? base + "library_600x900.jpg" : det?.header_image || base + "header.jpg",
    fonte: `Steam: ${g.name}`,
    uscita: data && !isNaN(data) ? data.toISOString().slice(0, 10) : (det?.release_date?.date || ""),
  };
}

const HINT = { serie: "TV series", cinema: "film", gioco: "video game", animazione: "animated" };
async function wiki(titolo, tipo, lingua) {
  const q = encodeURIComponent(`${titolo} ${lingua === "en" ? HINT[tipo] || "" : ""}`.trim());
  const j = await json(`https://${lingua}.wikipedia.org/w/api.php?action=query&format=json&generator=search&gsrsearch=${q}&gsrlimit=3&prop=pageimages&piprop=thumbnail&pithumbsize=600&pilicense=any`);
  const p = Object.values(j.query?.pages || {}).sort((a, b) => a.index - b.index).find(p => p.thumbnail && simile(p.title, titolo));
  return p ? { url: p.thumbnail.source, fonte: `Wikipedia ${lingua}: ${p.title}` } : null;
}

// Apple/iTunes: locandine di serie, film, podcast e icone app. Pubblico, senza chiavi.
const MEDIA = { serie: "tvShow", cinema: "movie", animazione: "movie", talk: "podcast", video: "podcast", gioco: "software" };
async function itunes(titolo, media) {
  const j = await json(`https://itunes.apple.com/search?term=${encodeURIComponent(titolo)}&media=${media}&country=IT&limit=8`);
  const inizia = (a, b) => norm(a).startsWith(norm(b)) && norm(b).length > 3; // Apple: confronto severo
  const r = (j.results || []).find(x => inizia(x.trackName || x.collectionName || "", titolo) && x.artworkUrl100);
  return r ? { url: r.artworkUrl100.replace(/\d+x\d+bb/, "600x600bb"), fonte: `Apple: ${r.trackName || r.collectionName}` } : null;
}

// ultima spiaggia: miniatura del primo video YouTube "<titolo> trailer" (la fonte riporta il titolo del video, da controllare)
async function youtube(i) {
  await pausa(700);
  const q = i.ytq || `${i.titolo} ${i.yt ? "" : i.tipo === "gioco" || i.tipo === "romance" ? "gameplay trailer" : "trailer"}`.trim();
  const r = await fetch(`https://www.youtube.com/results?search_query=${encodeURIComponent(q)}&hl=it`, { headers: { ...UA, "Accept-Language": "it" } });
  if (!r.ok) throw new Error(`${r.status} youtube`);
  const m = (await r.text()).match(/"videoRenderer":\{"videoId":"([\w-]{11})".*?"title":\{"runs":\[\{"text":"((?:[^"\\]|\\.)*)"/);
  return m ? { url: `https://i.ytimg.com/vi/${m[1]}/hqdefault.jpg`, fonte: `YouTube: ${JSON.parse(`"${m[2]}"`)}` } : null;
}

async function trova(i) {
  if (i.ytq === false) return null; // ancora nessun trailer né pagina: resta la copertina generata
  let t = i.cerca || i.titolo;
  if (i.cerca === false || i.ytq) return youtube(i); // le fonti testuali sbagliavano: solo trailer
  if (t.startsWith("wiki:")) { t = t.slice(5); return (await wiki(t, "", "en")) || (await wiki(t, "", "it")) || youtube(i); }
  if (i.tipo === "gioco" || i.tipo === "romance") return (await steam(t)) || (await itunes(t, "software")) || (await wiki(t, i.tipo, "en")) || (await wiki(t, i.tipo, "it")) || youtube(i);
  return (await wiki(t, i.tipo, "en")) || (await wiki(t, i.tipo, "it"))
    || (MEDIA[i.tipo] && await itunes(t, MEDIA[i.tipo])) || youtube(i);
}
const salva = () => fs.writeFileSync(OUT, `// Generato da copertine.mjs: link a copertine e date di uscita. Non modificare a mano.\nwindow.IMG = ${JSON.stringify(IMG, null, 1)};\n`);

const mancanti = [];
for (const i of window.DATA.items) {
  if ((IMG[i.id] && !TUTTE) || i.img || PUNTATE[i.id]) continue;
  try {
    const r = await trova(i);
    if (r) { IMG[i.id] = r; salva(); console.log(`OK   ${i.id} <- ${r.fonte}${r.uscita ? ` (uscita ${r.uscita})` : ""}`); }
    else mancanti.push(i.id);
  } catch (e) { mancanti.push(i.id); console.error(`ERR  ${i.id}: ${e.message}`); }
}
salva();
console.log(`\n${Object.keys(IMG).length} copertine. Senza copertina (resta quella generata): ${mancanti.join(", ") || "nessuna"}`);
