// Voto Rotten Tomatoes (Tomatometer) di film e serie, letto dalla pagina Wikipedia inglese della voce
// (quella trovata da copertine.mjs, o cerca: "wiki:..."). Scrive voti.js. Rotten Tomatoes non ha API pubbliche.
// Uso: node voti.mjs            -> solo le voci senza voto
//      node voti.mjs --tutte    -> rifà tutto
//      node voti.mjs --test     -> controlla il riconoscimento del voto
import fs from "node:fs";
import { fileURLToPath } from "node:url";

// "On Rotten Tomatoes, the film holds an approval rating of 93% based on..." -> 93
const tomatometer = testo => {
  const m = (testo || "").match(/Rotten Tomatoes[^%]{0,250}?\b(\d{1,3})%/);
  return m && +m[1] <= 100 ? +m[1] : null;
};

if (process.argv.includes("--test")) {
  const ok = (c, msg) => { if (!c) throw new Error("TEST FALLITO: " + msg); };
  ok(tomatometer("On Rotten Tomatoes, the film holds an approval rating of 93% based on 300 reviews") === 93, "frase tipica");
  ok(tomatometer("Rotten Tomatoes reported that 100% of 50 critics") === 100, "100%");
  ok(tomatometer("Metacritic gave it 80%") === null, "niente Rotten Tomatoes");
  console.log("test ok");
  process.exit(0);
}

const DIR = fileURLToPath(new URL(".", import.meta.url));
const window = {};
for (const f of ["data.js", "immagini.js"]) new Function("window", fs.readFileSync(DIR + f, "utf8"))(window);
const OUT = DIR + "voti.js";
if (fs.existsSync(OUT)) new Function("window", fs.readFileSync(OUT, "utf8"))(window);
const VOTI = window.VOTI || {};
const FATTI = new Set(process.argv.includes("--tutte") ? [] : Object.keys(VOTI)); // --tutte tiene i voti vecchi finché non li aggiorna

const UA = { "User-Agent": "stasera-che-si-fa/1.0 (app personale)" };
const pausa = ms => new Promise(r => setTimeout(r, ms));
const GUARDABILI = new Set(["cinema", "serie", "animazione", "mistero", "video", "talk"]);

async function pagina(titolo, tentativi = 4) {
  await pausa(2500);
  const u = `https://en.wikipedia.org/w/api.php?action=query&format=json&prop=extracts&explaintext=1&redirects=1&titles=${encodeURIComponent(titolo)}`;
  const r = await fetch(u, { headers: UA });
  if (r.status === 429 && tentativi > 0) { await pausa(20000); return pagina(titolo, tentativi - 1); } // troppe richieste: aspetta e riprova
  if (!r.ok) throw new Error(`${r.status} wikipedia`);
  return Object.values((await r.json()).query?.pages || {})[0]?.extract || "";
}

const salva = () => fs.writeFileSync(OUT, `// Generato da voti.mjs: voto Rotten Tomatoes da Wikipedia. Non modificare a mano.\nwindow.VOTI = ${JSON.stringify(VOTI, null, 1)};\n`);

let nuovi = 0;
for (const i of window.DATA.items) {
  if (!GUARDABILI.has(i.tipo) || FATTI.has(i.id)) continue;
  const titolo = i.cerca?.startsWith?.("wiki:") ? i.cerca.slice(5) : window.IMG?.[i.id]?.fonte?.match(/^Wikipedia en: (.+)$/)?.[1];
  if (!titolo) continue;
  try {
    const rt = tomatometer(await pagina(titolo));
    if (rt === null) continue;
    VOTI[i.id] = { rt, fonte: `Wikipedia en: ${titolo}` };
    nuovi++;
    salva();
    console.log(`OK   ${i.id} <- ${rt}% (${titolo})`);
  } catch (e) { console.error(`ERR  ${i.id}: ${e.message}`); }
}
salva();
console.log(`\n${Object.keys(VOTI).length} voti (${nuovi} nuovi).`);
