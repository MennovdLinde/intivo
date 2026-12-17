'use strict';
// To-do: losse punten om af te vinken. Voor iemand of voor samen, optioneel met een datum en een klant of deal.
// Open punten met een klant staan ook bij die klant, op de dealpagina en bij afspraken waarin de klant genoemd wordt.
const { db } = require('./db');

db.exec(`
CREATE TABLE IF NOT EXISTS todos (
  id INTEGER PRIMARY KEY, tekst TEXT NOT NULL, bedrijf TEXT NOT NULL DEFAULT 'Intivo',
  voor_id INTEGER REFERENCES users(id) ON DELETE SET NULL, datum TEXT NOT NULL DEFAULT '',
  relatie_id INTEGER REFERENCES relaties(id) ON DELETE SET NULL, deal_id INTEGER REFERENCES deals(id) ON DELETE SET NULL,
  klaar INTEGER NOT NULL DEFAULT 0, klaar_op INTEGER, user_id INTEGER REFERENCES users(id) ON DELETE SET NULL, aangemaakt INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS todos_relatie ON todos (relatie_id);
`);
try { db.exec('ALTER TABLE todos ADD COLUMN prio INTEGER NOT NULL DEFAULT 0'); } catch (e) { /* kolom bestaat al */ } // 0 geen, 1 laag, 2 middel, 3 hoog
const PRIO = { 3: 'Hoog', 2: 'Middel', 1: 'Laag' };
const prioOk = (x) => (PRIO[Number(x)] ? Number(x) : 0);

const q = (sql, ...a) => db.prepare(sql).all(...a);
const q1 = (sql, ...a) => db.prepare(sql).get(...a);
const run = (sql, ...a) => db.prepare(sql).run(...a);
const MAX_TEKST = 2000; // tekens per punt (ruim 300 woorden)
const datumOk = (x) => (/^\d{4}-\d{2}-\d{2}$/.test(String(x || '')) ? String(x) : '');

// Geplakte lijst (WhatsApp, notities) -> losse punten zonder streepjes, bolletjes of nummers
const regels = (tekst) => String(tekst ?? '').split(/\r?\n/)
  .map((r) => r.replace(/[​-‍⁠﻿]/g, '').replace(/^\s*(?:[-–—•*·▪◦]+|\d{1,2}[.)])\s*/, '').trim())
  .filter(Boolean).slice(0, 50).map((r) => r.slice(0, MAX_TEKST));

const zoek = (waar, orde, a) => q(`SELECT t.*, r.naam AS klant, d.titel AS deal, u.naam AS voor, m.naam AS door FROM todos t
  LEFT JOIN relaties r ON r.id = t.relatie_id LEFT JOIN deals d ON d.id = t.deal_id LEFT JOIN users u ON u.id = t.voor_id LEFT JOIN users m ON m.id = t.user_id
  WHERE ${waar} ORDER BY ${orde}`, ...a);
const lijst = (waar = '1=1', ...a) => zoek(waar, "t.klaar, CASE WHEN t.datum = '' THEN 1 ELSE 0 END, t.datum, t.prio DESC, t.id", a);
const gedaan = (waar = '1=1', ...a) => zoek(`t.klaar = 1 AND ${waar}`, 't.klaar_op DESC LIMIT 30', a); // laatst afgevinkt eerst
const vind = (id) => lijst('t.id = ?', Number(id) || 0)[0] || null;
// Open punten voor iemand: van hem of haar, of voor samen
const voorWie = (uid) => ['t.klaar = 0 AND (t.voor_id = ? OR t.voor_id IS NULL)', [uid]];
const teller = (uid, vandaag) => q1("SELECT COUNT(*) AS n FROM todos WHERE klaar = 0 AND (voor_id = ? OR voor_id IS NULL) AND datum != '' AND datum <= ?", uid, vandaag).n;

function voegToe(o) {
  const deal = o.deal_id ? q1('SELECT id, relatie_id, bedrijf FROM deals WHERE id = ?', Number(o.deal_id)) : null;
  const relatie = deal ? deal.relatie_id : Number(o.relatie_id) || null;
  const bedrijf = o.bedrijf || (deal && deal.bedrijf) || (relatie && (q1('SELECT bedrijf FROM relaties WHERE id = ?', relatie) || {}).bedrijf) || 'Intivo';
  const nu = Date.now(), punten = regels(o.tekst);
  punten.forEach((tekst, i) => run('INSERT INTO todos (tekst,bedrijf,voor_id,datum,prio,relatie_id,deal_id,user_id,aangemaakt) VALUES (?,?,?,?,?,?,?,?,?)',
    tekst, bedrijf, Number(o.voor_id) || null, datumOk(o.datum), prioOk(o.prio), relatie, deal ? deal.id : null, o.user_id || null, nu + i));
  return punten.length;
}
function bewaar(id, o) {
  const relatie = Number(o.relatie_id) || null, oud = vind(id);
  run('UPDATE todos SET tekst = ?, voor_id = ?, datum = ?, prio = ?, relatie_id = ?, deal_id = ? WHERE id = ?', String(o.tekst).trim().slice(0, MAX_TEKST), Number(o.voor_id) || null, datumOk(o.datum), prioOk(o.prio), relatie,
    oud && oud.relatie_id === relatie ? oud.deal_id : null, id);
}
const vink = (id) => run('UPDATE todos SET klaar = 1 - klaar, klaar_op = CASE WHEN klaar = 0 THEN ? ELSE NULL END WHERE id = ?', Date.now(), Number(id));
// Prio rondklikken: geen → hoog → middel → laag → geen
const volgendePrio = (id) => run('UPDATE todos SET prio = CASE prio WHEN 0 THEN 3 ELSE prio - 1 END WHERE id = ?', Number(id));
const verwijder = (id) => run('DELETE FROM todos WHERE id = ?', Number(id));

// Bij welke afspraken horen open punten? Een afspraak hoort bij een klant als de klantnaam, de achternaam van het bedrijf
// (bijv. "Cassa") of de naam of voornaam van een contactpersoon in de titel, locatie of notities staat.
const zoekterm = (s) => new RegExp(`(^|[^a-z0-9à-ÿ])${s.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^a-z0-9à-ÿ])`);
function bijAfspraken(afspraken) {
  const open = q("SELECT t.id, t.tekst, t.relatie_id, r.naam FROM todos t JOIN relaties r ON r.id = t.relatie_id WHERE t.klaar = 0 ORDER BY t.datum = '', t.datum, t.id");
  if (!open.length || !afspraken.length) return {};
  const perKlant = new Map();
  for (const t of open) { if (!perKlant.has(t.relatie_id)) perKlant.set(t.relatie_id, { id: t.relatie_id, naam: t.naam, punten: [] }); perKlant.get(t.relatie_id).punten.push(t); }
  for (const k of perKlant.values()) {
    const woorden = [k.naam, k.naam.split(/\s+/).pop()];
    for (const c of q('SELECT naam FROM contactpersonen WHERE relatie_id = ?', k.id)) woorden.push(c.naam, c.naam.split(/\s+/)[0]);
    k.termen = [...new Set(woorden.map((w) => w.trim()).filter((w) => w.length >= 4))].map(zoekterm);
  }
  const uit = {};
  for (const a of afspraken) {
    const tekst = [a.titel, a.locatie, a.notities].join(' ').toLowerCase();
    const bij = [...perKlant.values()].filter((k) => k.termen.some((re) => re.test(tekst)));
    if (bij.length) uit[a.id] = bij;
  }
  return uit;
}

// Punten uit een bestand (niet in git): node server.js todo-seed <bestand.json>
// [{ "tekst": "...", "voor": "C.J." (leeg = samen), "klant": "R. Cassa", "datum": "2026-12-14" }]
function seed(punten) {
  let nieuw = 0, bestond = 0;
  for (const p of punten) {
    const voor = p.voor ? q1('SELECT id FROM users WHERE naam = ? COLLATE NOCASE', p.voor) : null;
    if (p.voor && !voor) throw new Error('Onbekende gebruiker: ' + p.voor);
    const relatie = p.klant ? q1('SELECT id FROM relaties WHERE naam = ? COLLATE NOCASE', p.klant) : null;
    if (p.klant && !relatie) console.log(`Let op: klant "${p.klant}" niet gevonden, punt staat er zonder klant in.`);
    if (q1('SELECT id FROM todos WHERE tekst = ?', String(p.tekst).trim())) { bestond++; continue; }
    nieuw += voegToe({ tekst: p.tekst, voor_id: voor && voor.id, datum: p.datum, relatie_id: relatie && relatie.id, user_id: voor && voor.id });
  }
  return { nieuw, bestond };
}

module.exports = { MAX_TEKST, PRIO, volgendePrio, regels, lijst, gedaan, vind, voorWie, teller, voegToe, bewaar, vink, verwijder, bijAfspraken, seed };
