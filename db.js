'use strict';
const { DatabaseSync } = require('node:sqlite');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const DATA = process.env.INTIVO_DATA || path.join(__dirname, 'data');
fs.mkdirSync(DATA, { recursive: true });
const db = new DatabaseSync(path.join(DATA, 'intivo.db'));
db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY, naam TEXT UNIQUE NOT NULL, hash TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, verloopt INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS ideas (
  id INTEGER PRIMARY KEY, bedrijf TEXT NOT NULL, titel TEXT NOT NULL, samenvatting TEXT DEFAULT '',
  fase TEXT NOT NULL DEFAULT 'Nieuw', probleem TEXT DEFAULT '', doelgroep TEXT DEFAULT '',
  verdienmodel TEXT DEFAULT '', volgende_stap TEXT DEFAULT '', eigenaar_id INTEGER REFERENCES users(id),
  aangemaakt INTEGER NOT NULL, gewijzigd INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS projects (
  id INTEGER PRIMARY KEY, bedrijf TEXT NOT NULL, naam TEXT NOT NULL, klant TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Verkennen', omschrijving TEXT DEFAULT '', deadline TEXT DEFAULT '',
  eigenaar_id INTEGER REFERENCES users(id), aangemaakt INTEGER NOT NULL, gewijzigd INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS tasks (
  id INTEGER PRIMARY KEY, project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  titel TEXT NOT NULL, eigenaar_id INTEGER REFERENCES users(id), klaar INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS aanvragen (
  id INTEGER PRIMARY KEY, bedrijf TEXT DEFAULT '', naam TEXT NOT NULL, mail TEXT NOT NULL, tel TEXT DEFAULT '',
  bericht TEXT DEFAULT '', status TEXT NOT NULL DEFAULT 'Nieuw', mail_status TEXT NOT NULL DEFAULT 'wacht', aangemaakt INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS afspraken (
  id INTEGER PRIMARY KEY, uid TEXT UNIQUE NOT NULL, titel TEXT NOT NULL, datum TEXT NOT NULL, begin TEXT NOT NULL DEFAULT '', eind TEXT NOT NULL DEFAULT '',
  locatie TEXT DEFAULT '', notities TEXT DEFAULT '', bedrijf TEXT NOT NULL DEFAULT 'Intivo', user_id INTEGER REFERENCES users(id), aangemaakt INTEGER NOT NULL, gewijzigd INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS instellingen (sleutel TEXT PRIMARY KEY, waarde TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS uren (
  id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, datum TEXT NOT NULL, minuten INTEGER NOT NULL,
  bedrijf TEXT NOT NULL DEFAULT 'Intivo', project_id INTEGER REFERENCES projects(id) ON DELETE SET NULL, omschrijving TEXT DEFAULT '',
  factureerbaar INTEGER NOT NULL DEFAULT 0, aangemaakt INTEGER NOT NULL, gewijzigd INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS push_abonnementen (
  id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, endpoint TEXT UNIQUE NOT NULL,
  p256dh TEXT NOT NULL, auth TEXT NOT NULL, apparaat TEXT DEFAULT '', aangemaakt INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS externe_afspraken (
  id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, ext_uid TEXT NOT NULL,
  titel TEXT NOT NULL, datum TEXT NOT NULL, begin TEXT NOT NULL DEFAULT '', eind TEXT NOT NULL DEFAULT '', locatie TEXT DEFAULT '',
  UNIQUE (user_id, ext_uid)
);
CREATE TABLE IF NOT EXISTS demo_feedback (
  id INTEGER PRIMARY KEY, demo TEXT NOT NULL, onderdeel TEXT NOT NULL DEFAULT '', user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  tekst TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'open', parent_id INTEGER REFERENCES demo_feedback(id) ON DELETE CASCADE, aangemaakt INTEGER NOT NULL, gewijzigd INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS demo_feedback_demo ON demo_feedback (demo);
CREATE TABLE IF NOT EXISTS boekingen (
  id INTEGER PRIMARY KEY, datum TEXT NOT NULL, soort TEXT NOT NULL, bedrijf TEXT NOT NULL DEFAULT 'Intivo', relatie TEXT DEFAULT '', omschrijving TEXT DEFAULT '',
  categorie TEXT DEFAULT '', factuurnr TEXT DEFAULT '', bedrag_incl INTEGER NOT NULL, btw_pct INTEGER NOT NULL DEFAULT 21, betaald INTEGER NOT NULL DEFAULT 1,
  project_id INTEGER REFERENCES projects(id) ON DELETE SET NULL, bon_pad TEXT DEFAULT '', bon_naam TEXT DEFAULT '',
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL, aangemaakt INTEGER NOT NULL, gewijzigd INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS boekingen_datum ON boekingen (datum);
CREATE TABLE IF NOT EXISTS contracten (
  id INTEGER PRIMARY KEY, sleutel TEXT UNIQUE NOT NULL, titel TEXT NOT NULL, velden TEXT NOT NULL DEFAULT '{}', status TEXT NOT NULL DEFAULT 'concept',
  hash TEXT DEFAULT '', aangemaakt INTEGER NOT NULL, gewijzigd INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS handtekeningen (
  id INTEGER PRIMARY KEY, contract_id INTEGER NOT NULL REFERENCES contracten(id) ON DELETE CASCADE, user_id INTEGER NOT NULL REFERENCES users(id),
  png TEXT NOT NULL, tijd INTEGER NOT NULL, ip TEXT DEFAULT '', agent TEXT DEFAULT '', hash TEXT NOT NULL, UNIQUE (contract_id, user_id)
);
CREATE TABLE IF NOT EXISTS documenten (
  id INTEGER PRIMARY KEY, soort TEXT NOT NULL, titel TEXT NOT NULL, klant TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'concept',
  data TEXT NOT NULL DEFAULT '{}', token TEXT DEFAULT '', hash TEXT DEFAULT '', aangemaakt INTEGER NOT NULL, gewijzigd INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS doc_handtekeningen (
  id INTEGER PRIMARY KEY, doc_id INTEGER NOT NULL REFERENCES documenten(id) ON DELETE CASCADE, partij TEXT NOT NULL, naam TEXT NOT NULL,
  png TEXT NOT NULL, tijd INTEGER NOT NULL, ip TEXT DEFAULT '', agent TEXT DEFAULT '', hash TEXT NOT NULL, UNIQUE (doc_id, partij)
);
CREATE TABLE IF NOT EXISTS boeking_regels (
  id INTEGER PRIMARY KEY, boeking_id INTEGER NOT NULL REFERENCES boekingen(id) ON DELETE CASCADE, volgorde INTEGER NOT NULL DEFAULT 0,
  tarief TEXT NOT NULL DEFAULT '21', excl INTEGER NOT NULL, btw INTEGER NOT NULL DEFAULT 0, categorie TEXT NOT NULL DEFAULT '', omschrijving TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS boeking_regels_boeking ON boeking_regels (boeking_id);
CREATE TABLE IF NOT EXISTS boeking_bonnen (
  id INTEGER PRIMARY KEY, boeking_id INTEGER NOT NULL REFERENCES boekingen(id) ON DELETE CASCADE, pad TEXT NOT NULL, naam TEXT NOT NULL DEFAULT '', aangemaakt INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS boeking_bonnen_boeking ON boeking_bonnen (boeking_id);
CREATE INDEX IF NOT EXISTS uren_datum ON uren (datum);
CREATE TABLE IF NOT EXISTS project_tijdlijn (
  id INTEGER PRIMARY KEY, project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE, soort TEXT NOT NULL, datum TEXT NOT NULL,
  titel TEXT NOT NULL, tekst TEXT NOT NULL DEFAULT '', versie INTEGER, demo TEXT NOT NULL DEFAULT '', bron TEXT NOT NULL DEFAULT '',
  sleutel TEXT UNIQUE, user_id INTEGER REFERENCES users(id) ON DELETE SET NULL, aangemaakt INTEGER NOT NULL, gewijzigd INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS project_tijdlijn_project ON project_tijdlijn (project_id, datum);
CREATE TABLE IF NOT EXISTS demo_projecten (
  demo TEXT PRIMARY KEY, project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS demo_hash (
  demo TEXT PRIMARY KEY, hash TEXT NOT NULL, versie INTEGER NOT NULL DEFAULT 1, bijgewerkt INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS notes (
  id INTEGER PRIMARY KEY, soort TEXT NOT NULL, ref_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL REFERENCES users(id), tekst TEXT NOT NULL, aangemaakt INTEGER NOT NULL
);
`);

try { db.exec("ALTER TABLE afspraken ADD COLUMN deelnemers TEXT NOT NULL DEFAULT ''"); } catch (e) { /* kolom bestaat al */ }
try { db.exec('ALTER TABLE boekingen ADD COLUMN btw_cent INTEGER'); } catch (e) { /* kolom bestaat al */ }
try { db.exec('ALTER TABLE boekingen ADD COLUMN doc_id INTEGER'); } catch (e) { /* kolom bestaat al */ } // factuur (document) waaruit de boeking is gemaakt
try { db.exec("ALTER TABLE contracten ADD COLUMN bron TEXT NOT NULL DEFAULT ''"); } catch (e) { /* kolom bestaat al */ }
db.exec("UPDATE ideas SET fase = 'Nieuw' WHERE fase IN ('Uitwerken', 'Valideren')"); // fasen Uitwerken en Valideren bestaan niet meer

// Boekhouding: elke bestaande boeking wordt één regel (zelfde bedrag en tarief, categorie naar de nieuwe indeling) en elke bon komt in boeking_bonnen.
// De oude kolommen in boekingen blijven ongewijzigd staan. Veilig om vaker te draaien: alleen wat nog ontbreekt wordt toegevoegd, alles in één transactie.
function migreerBoekingen() {
  const BH = require('./boekhouding');
  const zonder = db.prepare('SELECT * FROM boekingen b WHERE NOT EXISTS (SELECT 1 FROM boeking_regels r WHERE r.boeking_id = b.id)').all();
  const bonZonder = db.prepare("SELECT id, bon_pad, bon_naam FROM boekingen b WHERE bon_pad != '' AND NOT EXISTS (SELECT 1 FROM boeking_bonnen n WHERE n.boeking_id = b.id AND n.pad = b.bon_pad)").all();
  if (!zonder.length && !bonZonder.length) return;
  db.exec('BEGIN');
  try {
    const rg = db.prepare('INSERT INTO boeking_regels (boeking_id, volgorde, tarief, excl, btw, categorie, omschrijving) VALUES (?,?,?,?,?,?,?)');
    for (const b of zonder) { const { excl, btw } = BH.splits(b.bedrag_incl, b.btw_pct, b.btw_cent); rg.run(b.id, 0, String(b.btw_pct), excl, btw, BH.nieuweCategorie(b.categorie, b.soort, b.btw_pct), ''); }
    const bn = db.prepare('INSERT INTO boeking_bonnen (boeking_id, pad, naam, aangemaakt) VALUES (?,?,?,?)');
    for (const b of bonZonder) bn.run(b.id, b.bon_pad, b.bon_naam || 'bon', Date.now());
    db.exec('COMMIT');
    console.log(`Boekhouding bijgewerkt: ${zonder.length} boeking(en) naar regels, ${bonZonder.length} bon(nen) overgenomen.`);
  } catch (e) { db.exec('ROLLBACK'); throw e; }
}
migreerBoekingen();

function hashWachtwoord(ww) {
  const salt = crypto.randomBytes(16);
  const h = crypto.scryptSync(ww, salt, 64);
  return salt.toString('hex') + ':' + h.toString('hex');
}
function controleerWachtwoord(ww, opgeslagen) {
  const [salt, h] = opgeslagen.split(':');
  const nieuw = crypto.scryptSync(ww, Buffer.from(salt, 'hex'), 64);
  return crypto.timingSafeEqual(nieuw, Buffer.from(h, 'hex'));
}
function nieuwWachtwoord() {
  const letters = 'abcdefghjkmnpqrstuvwxyz23456789';
  let s = '';
  for (const b of crypto.randomBytes(14)) s += letters[b % letters.length];
  return s.slice(0, 4) + '-' + s.slice(4, 8) + '-' + s.slice(8, 12) + '-' + s.slice(12);
}

function zetWachtwoord(naam, ww) {
  const bestaat = db.prepare('SELECT id FROM users WHERE naam = ? COLLATE NOCASE').get(naam);
  if (!bestaat) throw new Error('Onbekende gebruiker: ' + naam);
  db.prepare('UPDATE users SET hash = ? WHERE id = ?').run(hashWachtwoord(ww), bestaat.id);
  db.prepare('DELETE FROM sessions WHERE user_id = ?').run(bestaat.id);
}

// Eerste start: twee gebruikers met een willekeurig wachtwoord, bewaard in data/
function init() {
  if (db.prepare('SELECT COUNT(*) AS n FROM users').get().n === 0) {
    const regels = [];
    for (const naam of ['Menno', 'C.J.']) {
      const ww = nieuwWachtwoord();
      db.prepare('INSERT INTO users (naam, hash) VALUES (?, ?)').run(naam, hashWachtwoord(ww));
      regels.push(`${naam}: ${ww}`);
    }
    const bestand = path.join(DATA, 'wachtwoorden.txt');
    fs.writeFileSync(bestand, regels.join('\n') + '\n\nWijzigen: node server.js zet-wachtwoord <naam> <nieuw wachtwoord>\n', { mode: 0o600 });
    console.log('Eerste start: wachtwoorden staan in ' + bestand);
    seed();
  }
}

function seed() {
  const nu = Date.now();
  const menno = db.prepare("SELECT id FROM users WHERE naam = 'Menno'").get().id;
  const cj = db.prepare("SELECT id FROM users WHERE naam = 'C.J.'").get().id;
  const p = db.prepare('INSERT INTO projects (bedrijf,naam,klant,status,omschrijving,eigenaar_id,aangemaakt,gewijzigd) VALUES (?,?,?,?,?,?,?,?)');
  const t = db.prepare('INSERT INTO tasks (project_id,titel,eigenaar_id) VALUES (?,?,?)');
  const r1 = p.run('Intivo', 'R. Cassa platform', 'R. Cassa', 'Lopend', 'Platform voor schoonmaakbedrijf R. Cassa. Eerste klant. Voorstel in de maak, akkoord van Ralph volgt.', menno, nu, nu).lastInsertRowid;
  t.run(r1, 'Open punten voorstel na feedback C.J. verwerken', menno);
  t.run(r1, 'Akkoord van Ralph afwachten', cj);
  const r2 = p.run('Intivo', 'Skill matrix Intersnack', 'Intersnack', 'Verkennen', 'Mogelijke klus via Erik. Afspraak in Lelystad na 3 december.', menno, nu, nu).lastInsertRowid;
  t.run(r2, 'Afspraak Lelystad plannen', cj);
  const r3 = p.run('Intivo', 'Vakantieverhuur buren/vrienden (Prism)', 'Naam volgt', 'Verkennen', 'Via C.J.: buren/vrienden hebben een eigen bedrijf met 250 overgenomen Belvilla/Airbnb-accounts, partner van de Indiase groep Prism (volgens C.J. dezelfde groep die Van der Valk kocht).', cj, nu, nu).lastInsertRowid;
  t.run(r3, 'Vragen welk systeem zij gebruiken voor hun eigen accounts', cj);
  t.run(r3, 'Vragen hoe de communicatie met huiseigenaren verloopt', cj);
  const i = db.prepare('INSERT INTO ideas (bedrijf,titel,samenvatting,fase,probleem,doelgroep,eigenaar_id,aangemaakt,gewijzigd) VALUES (?,?,?,?,?,?,?,?,?)');
  i.run('Wijntje', 'Overzicht voor wijnhandelaren rond Haarlem', 'Bij meerdere klanten tegelijk overzicht houden, in dezelfde tool als ons eigen overzicht.', 'Nieuw', 'Wijnhandelaren houden hun klanten en bestellingen nu los bij elkaar.', 'Wijnhandelaren in de regio Haarlem', cj, nu, nu);
}

module.exports = { db, init, controleerWachtwoord, zetWachtwoord, hashWachtwoord };
