'use strict';
// Bestanden (contracten, kopieën en andere stukken met persoonsgegevens) veilig in het platform in plaats van via de mail.
// Elk bestand wordt versleuteld opgeslagen (AES-256-GCM) in data/bestanden/ met een willekeurige naam; alleen te openen na inloggen.
// De sleutel komt uit INTIVO_BESTANDEN_SLEUTEL (64 hex-tekens, in /etc/intivo.env) of anders uit data/bestanden.sleutel,
// die bij de eerste upload vanzelf wordt gemaakt. Zonder die sleutel zijn de bestanden (ook in een back-up) niet te lezen.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { db } = require('./db');

const DATA = process.env.INTIVO_DATA || path.join(__dirname, 'data');
const DIR = path.join(DATA, 'bestanden');
const SLEUTELBESTAND = path.join(DATA, 'bestanden.sleutel');
const MAX = 25e6; // per keer
const VERBODEN = /\.(exe|bat|cmd|com|msi|scr|js|mjs|vbs|ps1|sh|jar|html?|svg|xhtml)$/i; // geen uitvoerbare of in de browser actieve bestanden
const TONEN = { pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp' }; // mogen in de browser open

db.exec(`CREATE TABLE IF NOT EXISTS bestanden (
  id INTEGER PRIMARY KEY, relatie_id INTEGER REFERENCES relaties(id) ON DELETE SET NULL, naam TEXT NOT NULL, pad TEXT NOT NULL UNIQUE,
  type TEXT NOT NULL DEFAULT '', grootte INTEGER NOT NULL DEFAULT 0, omschrijving TEXT NOT NULL DEFAULT '',
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL, aangemaakt INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS bestanden_relatie ON bestanden (relatie_id);`);

let sleutelCache = null;
function sleutel() {
  if (sleutelCache) return sleutelCache;
  const env = String(process.env.INTIVO_BESTANDEN_SLEUTEL || '').trim();
  if (/^[0-9a-f]{64}$/i.test(env)) return (sleutelCache = Buffer.from(env, 'hex'));
  if (!fs.existsSync(SLEUTELBESTAND)) { fs.mkdirSync(DATA, { recursive: true }); fs.writeFileSync(SLEUTELBESTAND, crypto.randomBytes(32).toString('hex'), { mode: 0o600, flag: 'wx' }); }
  const h = fs.readFileSync(SLEUTELBESTAND, 'utf8').trim();
  if (!/^[0-9a-f]{64}$/i.test(h)) throw new Error('De sleutel voor bestanden is ongeldig (' + SLEUTELBESTAND + ').');
  return (sleutelCache = Buffer.from(h, 'hex'));
}
// opbouw van een versleuteld bestand: 'IVB1' + nonce (12) + tag (16) + versleutelde inhoud
function versleutel(data) {
  const nonce = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', sleutel(), nonce);
  const uit = Buffer.concat([c.update(data), c.final()]);
  return Buffer.concat([Buffer.from('IVB1'), nonce, c.getAuthTag(), uit]);
}
function ontsleutel(buf) {
  if (buf.toString('latin1', 0, 4) !== 'IVB1') throw new Error('Onbekend bestandsformaat.');
  const d = crypto.createDecipheriv('aes-256-gcm', sleutel(), buf.subarray(4, 16));
  d.setAuthTag(buf.subarray(16, 32));
  return Buffer.concat([d.update(buf.subarray(32)), d.final()]);
}

const q = (sql, ...a) => db.prepare(sql).all(...a);
const q1 = (sql, ...a) => db.prepare(sql).get(...a);
const run = (sql, ...a) => db.prepare(sql).run(...a);
const schoonNaam = (n) => String(n || 'bestand').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').trim().slice(0, 150) || 'bestand';
const ext = (n) => (String(n).match(/\.([a-z0-9]{1,8})$/i) || [])[1]?.toLowerCase() || '';

const SELECT = 'SELECT b.*, r.naam AS klant, u.naam AS door FROM bestanden b LEFT JOIN relaties r ON r.id = b.relatie_id LEFT JOIN users u ON u.id = b.user_id';
const lijst = (relatieId) => (relatieId ? q(`${SELECT} WHERE b.relatie_id = ? ORDER BY b.aangemaakt DESC`, relatieId) : q(`${SELECT} ORDER BY b.aangemaakt DESC`));
const vind = (id) => q1(`${SELECT} WHERE b.id = ?`, Number(id) || 0) || null;

// Controleert alles eerst; schrijft pas als alle bestanden in orde zijn. Geeft { fout } of { ids }.
function bewaar(bestanden, { relatieId, omschrijving, userId }) {
  const lijstIn = bestanden.filter((b) => b.data && b.data.length);
  if (!lijstIn.length) return { fout: 'Kies eerst een bestand.' };
  const fout = lijstIn.find((b) => VERBODEN.test(b.naam));
  if (fout) return { fout: `${schoonNaam(fout.naam)} kan niet: dit soort bestand mag niet in het platform. Kies bijvoorbeeld een pdf, foto, Word- of Excel-bestand.` };
  fs.mkdirSync(DIR, { recursive: true, mode: 0o700 });
  const geschreven = [], ids = [];
  try {
    for (const b of lijstIn) {
      const pad = crypto.randomBytes(16).toString('hex') + '.bin';
      fs.writeFileSync(path.join(DIR, pad), versleutel(b.data), { mode: 0o600 });
      geschreven.push(pad);
      ids.push(Number(run('INSERT INTO bestanden (relatie_id,naam,pad,type,grootte,omschrijving,user_id,aangemaakt) VALUES (?,?,?,?,?,?,?,?)',
        relatieId || null, schoonNaam(b.naam), pad, String(b.type || '').slice(0, 100), b.data.length, String(omschrijving || '').trim().slice(0, 300), userId || null, Date.now()).lastInsertRowid));
    }
  } catch (e) {
    for (const p of geschreven) { fs.rmSync(path.join(DIR, p), { force: true }); run('DELETE FROM bestanden WHERE pad = ?', p); }
    throw e;
  }
  return { ids };
}
// Inhoud en hoe de browser hem moet krijgen
function open(b) {
  const f = path.join(DIR, path.basename(b.pad));
  if (!fs.existsSync(f)) return null;
  const e = ext(b.naam);
  return { data: ontsleutel(fs.readFileSync(f)), type: TONEN[e] || 'application/octet-stream', tonen: Boolean(TONEN[e]) };
}
function verwijder(b) {
  run('DELETE FROM bestanden WHERE id = ?', b.id);
  fs.rmSync(path.join(DIR, path.basename(b.pad)), { force: true });
}
const verplaats = (b, relatieId) => run('UPDATE bestanden SET relatie_id = ? WHERE id = ?', relatieId || null, b.id);

module.exports = { MAX, DIR, lijst, vind, bewaar, open, verwijder, verplaats, schoonNaam };
