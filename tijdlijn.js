'use strict';
// Tijdlijn per project: feedbackrondes, demoversies, offerteversies en afspraken.
// De demo's tonen altijd de laatste versie; hier staat alleen het logboek (hoeveel versies er waren en wanneer feedback is verwerkt).
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { db } = require('./db');

const ZONE = 'Europe/Amsterdam';
const SOORTEN = { demo: 'Demoversie', feedback: 'Feedback ontvangen', verwerkt: 'Feedback verwerkt', offerte: 'Offerte of voorstel', mijlpaal: 'Afspraak of besluit', notitie: 'Notitie' };
const DATUM = /^\d{4}-\d{2}-\d{2}$/;
const q = (sql, ...a) => db.prepare(sql).all(...a);
const q1 = (sql, ...a) => db.prepare(sql).get(...a);
const run = (sql, ...a) => db.prepare(sql).run(...a);
const vandaag = () => new Date().toLocaleDateString('sv-SE', { timeZone: ZONE });
const dagVan = (ms) => new Date(ms).toLocaleDateString('sv-SE', { timeZone: ZONE });
const nlDatum = (d) => (DATUM.test(d || '') ? d.split('-').reverse().join('-') : '');

function volgendeVersie(projectId, demo) {
  const r = q1("SELECT MAX(versie) AS m FROM project_tijdlijn WHERE project_id = ? AND soort = 'demo' AND demo = ?", projectId, demo || '');
  return (r && r.m ? r.m : 0) + 1;
}

// Eén handmatige of automatische regel toevoegen. Met een 'sleutel' wordt een bestaande regel niet nog eens toegevoegd (null als hij al bestond).
function voegToe(o) {
  const soort = SOORTEN[o.soort] ? o.soort : 'notitie';
  const datum = DATUM.test(o.datum || '') ? o.datum : vandaag();
  const titel = String(o.titel || '').trim().slice(0, 200);
  if (!titel) throw new Error('Titel ontbreekt');
  const demo = String(o.demo || '').slice(0, 60);
  let versie = Number(o.versie);
  versie = Number.isInteger(versie) && versie > 0 ? versie : null;
  if (soort === 'demo' && !versie) versie = volgendeVersie(o.project_id, demo);
  const sleutel = o.sleutel ? String(o.sleutel).slice(0, 120) : null;
  if (sleutel && q1('SELECT 1 AS x FROM project_tijdlijn WHERE sleutel = ?', sleutel)) return null;
  const nu = Date.now();
  return Number(run('INSERT INTO project_tijdlijn (project_id,soort,datum,titel,tekst,versie,demo,bron,sleutel,user_id,aangemaakt,gewijzigd) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',
    o.project_id, soort, datum, titel, String(o.tekst || '').trim().slice(0, 4000), versie, demo, String(o.bron || '').slice(0, 300), sleutel, o.user_id || null, nu, nu).lastInsertRowid);
}

function wijzig(id, o) {
  const r = q1('SELECT * FROM project_tijdlijn WHERE id = ?', id);
  if (!r) return false;
  const soort = SOORTEN[o.soort] ? o.soort : r.soort;
  const titel = String(o.titel || '').trim().slice(0, 200) || r.titel;
  const demo = String(o.demo ?? r.demo).slice(0, 60);
  let versie = Number(o.versie);
  versie = Number.isInteger(versie) && versie > 0 ? versie : null;
  if (soort === 'demo' && !versie) versie = r.soort === 'demo' && r.demo === demo && r.versie ? r.versie : volgendeVersie(r.project_id, demo);
  run('UPDATE project_tijdlijn SET soort=?, datum=?, titel=?, tekst=?, versie=?, demo=?, gewijzigd=? WHERE id=?',
    soort, DATUM.test(o.datum || '') ? o.datum : r.datum, titel, String(o.tekst || '').trim().slice(0, 4000), versie, demo, Date.now(), id);
  return true;
}
const verwijder = (id) => run('DELETE FROM project_tijdlijn WHERE id = ?', id);

// ---- Koppeling tussen demo's (en salesdecks) en projecten: tabel demo_projecten (demo is de sleutel uit demo_feedback.demo)
const demosVan = (projectId) => q('SELECT demo FROM demo_projecten WHERE project_id = ? ORDER BY demo', projectId).map((r) => r.demo);
const koppelingen = () => Object.fromEntries(q('SELECT d.demo, d.project_id, p.naam FROM demo_projecten d JOIN projects p ON p.id = d.project_id').map((r) => [r.demo, r]));
function zetKoppelingen(projectId, demos) {
  run('DELETE FROM demo_projecten WHERE project_id = ?', projectId);
  for (const d of demos) run('INSERT OR REPLACE INTO demo_projecten (demo, project_id) VALUES (?,?)', d, projectId);
}
function koppelStandaard(paren) { // [[demo, projectnaam]]; bestaande koppelingen blijven staan
  const uit = [];
  for (const [demo, naam] of paren) {
    const p = q1('SELECT id FROM projects WHERE naam = ? COLLATE NOCASE', naam);
    if (p && !q1('SELECT 1 AS x FROM demo_projecten WHERE demo = ?', demo)) { run('INSERT INTO demo_projecten (demo, project_id) VALUES (?,?)', demo, p.id); uit.push(demo + ' -> ' + naam); }
  }
  return uit;
}

// ---- Alle regels van een project: opgeslagen regels plus feedbackrondes afgeleid uit demo_feedback.
// Per demo en per dag vormen de reacties één feedbackronde; reacties die op 'klaar' zijn gezet vormen per dag een 'verwerkt'-regel.
// Heb je zelf al een feedback- of verwerkt-regel op dezelfde dag gezet, dan blijft de automatische regel weg (geen dubbele regels).
function regels(projectId, namen = {}) {
  const eigen = q('SELECT * FROM project_tijdlijn WHERE project_id = ?', projectId).map((r) => ({ ...r, auto: false }));
  const uit = [...eigen];
  const heeft = (soort, datum) => eigen.some((r) => r.soort === soort && r.datum === datum);
  for (const demo of demosVan(projectId)) {
    const naam = namen[demo] || demo;
    const fb = q('SELECT f.*, u.naam AS wie FROM demo_feedback f JOIN users u ON u.id = f.user_id WHERE f.demo = ? ORDER BY f.aangemaakt', demo);
    const rondes = new Map(), klaar = new Map();
    for (const f of fb) {
      const d = dagVan(f.aangemaakt);
      if (!rondes.has(d)) rondes.set(d, []);
      rondes.get(d).push(f);
      if (f.status === 'klaar') { const k = dagVan(f.gewijzigd); if (!klaar.has(k)) klaar.set(k, []); klaar.get(k).push(f); }
    }
    let nr = 0;
    for (const [d, lijst] of [...rondes].sort()) {
      nr++;
      if (heeft('feedback', d)) continue;
      const wie = {}; for (const f of lijst) wie[f.wie] = (wie[f.wie] || 0) + 1;
      const onderdelen = [...new Set(lijst.map((f) => f.onderdeel).filter(Boolean))];
      uit.push({ id: 'fb-' + demo + '-' + d, auto: true, project_id: projectId, soort: 'feedback', datum: d, versie: null, demo, bron: 'automatisch uit de feedback bij ' + naam,
        titel: `Feedbackronde ${nr} op ${naam}`,
        tekst: `${lijst.length} ${lijst.length === 1 ? 'reactie' : 'reacties'} (${Object.entries(wie).map(([n, a]) => `${n}: ${a}`).join(', ')})${onderdelen.length ? '. Onderdelen: ' + onderdelen.join(', ') : ''}.` });
    }
    for (const [d, lijst] of [...klaar].sort()) {
      if (heeft('verwerkt', d)) continue;
      uit.push({ id: 'vw-' + demo + '-' + d, auto: true, project_id: projectId, soort: 'verwerkt', datum: d, versie: null, demo, bron: 'automatisch uit de feedback bij ' + naam,
        titel: `Feedback verwerkt op ${naam}`, tekst: `${lijst.length} ${lijst.length === 1 ? 'reactie' : 'reacties'} op afgehandeld gezet.` });
    }
  }
  return uit;
}

function samenvatting(lijst) {
  const demoGroepen = new Map();
  for (const r of lijst.filter((x) => x.soort === 'demo')) { const g = demoGroepen.get(r.demo) || { n: 0, max: 0 }; g.n++; g.max = Math.max(g.max, r.versie || 0); demoGroepen.set(r.demo, g); }
  const aantalDemo = [...demoGroepen.values()].reduce((s, g) => s + Math.max(g.n, g.max), 0);
  const rondes = lijst.filter((x) => x.soort === 'feedback').length;
  const laatste = (soort) => lijst.filter((x) => x.soort === soort).map((x) => x.datum).sort().pop();
  const maxOfferte = Math.max(0, ...lijst.filter((x) => x.soort === 'offerte').map((x) => x.versie || 0));
  const delen = [];
  if (aantalDemo) delen.push(`${aantalDemo} ${aantalDemo === 1 ? 'demoversie' : 'demoversies'}`);
  if (maxOfferte) delen.push(`voorstel t/m versie ${maxOfferte}`);
  if (rondes) delen.push(`${rondes} ${rondes === 1 ? 'feedbackronde' : 'feedbackrondes'}`);
  if (laatste('demo')) delen.push('laatste demoversie ' + nlDatum(laatste('demo')));
  if (laatste('verwerkt')) delen.push('laatste feedback verwerkt ' + nlDatum(laatste('verwerkt')));
  return delen.join(', ');
}

// ---- Demoversies: hash van het bestand in data/demo/ vergelijken met de laatst gelogde hash
const hashBestand = (pad) => crypto.createHash('sha256').update(fs.readFileSync(pad)).digest('hex');
const demoStand = (demo) => q1('SELECT * FROM demo_hash WHERE demo = ?', demo) || null;

function controleerDemoVersies(DEMOS, DEMODIR, log = () => {}) {
  const gedaan = [];
  for (const [sleutel, d] of Object.entries(DEMOS)) {
    const bestand = path.join(DEMODIR, d.bestand);
    if (!fs.existsSync(bestand)) continue;
    const hash = hashBestand(bestand), stand = demoStand(sleutel), nu = Date.now();
    const hoogste = (q1("SELECT MAX(versie) AS m FROM project_tijdlijn WHERE soort = 'demo' AND demo = ?", sleutel) || {}).m || 0;
    if (!stand) { // eerste keer: alleen vastleggen, geen nieuwe versie loggen
      const versie = hoogste || 1;
      run('INSERT INTO demo_hash (demo, hash, versie, bijgewerkt) VALUES (?,?,?,?)', sleutel, hash, versie, nu);
      log(`Demo ${sleutel}: huidige bestand vastgelegd als versie ${versie}.`);
      gedaan.push({ demo: sleutel, versie, nieuw: false });
    } else if (stand.hash !== hash) {
      const versie = Math.max(stand.versie, hoogste) + 1;
      run('UPDATE demo_hash SET hash = ?, versie = ?, bijgewerkt = ? WHERE demo = ?', hash, versie, nu, sleutel);
      const p = q1('SELECT project_id FROM demo_projecten WHERE demo = ?', sleutel);
      if (p) voegToe({ project_id: p.project_id, soort: 'demo', datum: vandaag(), titel: `${d.naam}: demoversie ${versie}`, tekst: 'Het demobestand is bijgewerkt. Wat er veranderd is staat hier nog niet; vul dat zo nodig aan.', versie, demo: sleutel, bron: 'automatisch (verschil in sha256 van het demobestand)' });
      log(`Demo ${sleutel}: bestand gewijzigd, nu versie ${versie}${p ? '' : ' (geen project gekoppeld, geen tijdlijnregel)'}.`);
      gedaan.push({ demo: sleutel, versie, nieuw: true });
    } else if (hoogste > stand.versie) run('UPDATE demo_hash SET versie = ? WHERE demo = ?', hoogste, sleutel);
  }
  return gedaan;
}

// Voor de regel "Versie N, bijgewerkt <datum>" bij de demo
function versieInfo(demo) {
  const s = demoStand(demo);
  if (!s) return '';
  const r = q1("SELECT datum FROM project_tijdlijn WHERE soort = 'demo' AND demo = ? AND versie = ? ORDER BY datum DESC LIMIT 1", demo, s.versie);
  return `Versie ${s.versie}, bijgewerkt ${nlDatum(r ? r.datum : dagVan(s.bijgewerkt))}`;
}

// CLI: node server.js demo-versie <demo> "<omschrijving>" [--toch]
function logDemoVersie(DEMOS, DEMODIR, demo, omschrijving, toch) {
  const d = DEMOS[demo];
  if (!d) throw new Error('Onbekende demo: ' + demo + ' (kies uit: ' + Object.keys(DEMOS).join(', ') + ')');
  const bestand = path.join(DEMODIR, d.bestand);
  if (!fs.existsSync(bestand)) throw new Error('Demobestand ontbreekt: ' + bestand);
  const p = q1('SELECT project_id FROM demo_projecten WHERE demo = ?', demo);
  if (!p) throw new Error(`Demo ${demo} is nog niet aan een project gekoppeld (zie "Gekoppelde demo's" op de projectpagina).`);
  const hash = hashBestand(bestand), stand = demoStand(demo), nu = Date.now();
  const hoogste = (q1("SELECT MAX(versie) AS m FROM project_tijdlijn WHERE soort = 'demo' AND demo = ?", demo) || {}).m || 0;
  if (stand && stand.hash === hash) { // het bestand is al gelogd, bijvoorbeeld door het herstarten van de server: vul de omschrijving aan
    const laatste = q1("SELECT * FROM project_tijdlijn WHERE soort = 'demo' AND demo = ? AND versie = ? AND bron LIKE 'automatisch%'", demo, stand.versie);
    if (laatste) { run('UPDATE project_tijdlijn SET tekst = ?, bron = ?, gewijzigd = ? WHERE id = ?', omschrijving, 'logboek (demo-versie)', nu, laatste.id); return { versie: stand.versie, aangevuld: true }; }
    if (!toch) throw new Error(`Het demobestand is niet veranderd sinds versie ${stand.versie}. Gebruik --toch om toch een nieuwe versie te loggen.`);
  }
  const versie = Math.max(stand ? stand.versie : 0, hoogste) + 1;
  voegToe({ project_id: p.project_id, soort: 'demo', datum: vandaag(), titel: `${d.naam}: demoversie ${versie}`, tekst: omschrijving, versie, demo, bron: 'logboek (demo-versie)' });
  run('INSERT INTO demo_hash (demo, hash, versie, bijgewerkt) VALUES (?,?,?,?) ON CONFLICT(demo) DO UPDATE SET hash = excluded.hash, versie = excluded.versie, bijgewerkt = excluded.bijgewerkt', demo, hash, versie, nu);
  return { versie, aangevuld: false };
}

// CLI: node server.js tijdlijn-toevoegen <json> met een object of lijst: { project: "naam of nummer", soort, datum, titel, tekst, versie, demo, bron, sleutel }
function vindProject(p) {
  if (/^\d+$/.test(String(p))) return q1('SELECT id, naam FROM projects WHERE id = ?', Number(p));
  return q1('SELECT id, naam FROM projects WHERE naam = ? COLLATE NOCASE', String(p)) || q1('SELECT id, naam FROM projects WHERE naam LIKE ? COLLATE NOCASE ORDER BY id', '%' + String(p) + '%');
}
function voegToeUitJson(invoer) {
  const lijst = Array.isArray(invoer) ? invoer : [invoer];
  let nieuw = 0, bestond = 0, overgeslagen = [];
  for (const o of lijst) {
    const pr = vindProject(o.project);
    if (!pr) { overgeslagen.push(String(o.project)); continue; }
    if (voegToe({ ...o, project_id: pr.id }) === null) bestond++; else nieuw++;
  }
  return { nieuw, bestond, overgeslagen };
}

module.exports = { SOORTEN, vandaag, nlDatum, voegToe, wijzig, verwijder, regels, samenvatting, demosVan, koppelingen, zetKoppelingen, koppelStandaard, controleerDemoVersies, versieInfo, logDemoVersie, voegToeUitJson, vindProject, volgendeVersie, demoStand, hashBestand };
