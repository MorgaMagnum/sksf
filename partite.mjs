// Prossime partite/gare vere per le voci sport con campo espn in data.js -> partite.js
// Fonte: calendario pubblico ESPN (niente chiavi). filtro: regex sul nome partita (es. derby).
// Uso: node partite.mjs
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const DIR = fileURLToPath(new URL(".", import.meta.url));
const window = {};
new Function("window", fs.readFileSync(DIR + "data.js", "utf8"))(window);

const GIORNI = 14;
const ymd = d => d.toISOString().slice(0, 10).replace(/-/g, "");
const oggi = new Date();

function partita(ev) {
  const c = ev.competitions?.[0] || {};
  const casa = c.competitors?.find(x => x.homeAway === "home")?.team?.displayName;
  const ospite = c.competitors?.find(x => x.homeAway === "away")?.team?.displayName;
  return {
    nome: casa && ospite && c.competitors.length === 2 ? `${casa} - ${ospite}` : ev.name,
    quando: ev.date,
    dove: c.venue?.fullName || "",
    tv: (c.broadcasts || []).flatMap(b => b.names || []).join(", "),
  };
}

const OUT = {};
for (const i of window.DATA.items.filter(i => i.espn)) {
  try {
    // ESPN accetta un giorno alla volta
    const eventi = new Map();
    for (let g = 0; g <= GIORNI; g++) {
      await new Promise(r => setTimeout(r, 250));
      const r = await fetch(`https://site.api.espn.com/apis/site/v2/sports/${i.espn}/scoreboard?dates=${ymd(new Date(oggi.getTime() + g * 864e5))}`);
      if (!r.ok) throw new Error(r.status);
      for (const e of (await r.json()).events || []) eventi.set(e.id, e);
    }
    const filtro = i.filtro ? new RegExp(i.filtro, "i") : null;
    const lista = [...eventi.values()]
      .filter(e => e.status?.type?.state === "pre")
      .map(partita)
      .filter(p => !filtro || filtro.test(p.nome))
      .sort((a, b) => a.quando.localeCompare(b.quando))
      .slice(0, 12);
    OUT[i.id] = lista;
    console.log(`OK   ${i.id}: ${lista.length} in programma${lista[0] ? `, prossima ${lista[0].nome} (${lista[0].quando})` : ""}`);
  } catch (e) { console.log(`ERR  ${i.id}: ${e.message}`); }
}
fs.writeFileSync(DIR + "partite.js", `// Generato da partite.mjs il ${new Date().toISOString().slice(0, 10)}. Non modificare a mano.\nwindow.PARTITE = ${JSON.stringify(OUT, null, 1)};\n`);
