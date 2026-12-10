'use strict';
// Nieuwe ideeën toevoegen: node server.js ideeen-seed
// De ideeën staan in seed/ideeen.json (niet in git). Een idee dat al bestaat (zelfde titel en bedrijf) wordt overgeslagen, dus veilig om vaker te draaien.
const fs = require('node:fs');
const path = require('node:path');
const { db } = require('./db');

const BEDRIJVEN = ['Intivo', 'Wijntje'], FASEN = ['Nieuw', 'Uitwerken', 'Valideren', 'Gestart', 'Geparkeerd'];

function draai() {
  const bestand = path.join(__dirname, 'seed', 'ideeen.json');
  if (!fs.existsSync(bestand)) { console.error('Bestand ontbreekt: ' + bestand + ' (zie README, "Tijdlijnen en ideeën zaaien").'); process.exitCode = 1; return; }
  const { ideeen } = JSON.parse(fs.readFileSync(bestand, 'utf8'));
  let nieuw = 0, bestond = 0;
  db.exec('BEGIN');
  try {
    for (const o of ideeen) {
      const bedrijf = BEDRIJVEN.includes(o.bedrijf) ? o.bedrijf : 'Intivo';
      const titel = String(o.titel).trim().slice(0, 200);
      if (db.prepare('SELECT 1 AS x FROM ideas WHERE titel = ? COLLATE NOCASE AND bedrijf = ?').get(titel, bedrijf)) { bestond++; console.log('Bestaat al: ' + titel); continue; }
      const eigenaar = db.prepare('SELECT id FROM users WHERE naam = ? COLLATE NOCASE').get(o.eigenaar || 'C.J.');
      if (!eigenaar) throw new Error('Onbekende eigenaar: ' + o.eigenaar);
      const nu = Date.now();
      db.prepare('INSERT INTO ideas (bedrijf,titel,samenvatting,fase,probleem,doelgroep,verdienmodel,volgende_stap,eigenaar_id,aangemaakt,gewijzigd) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
        .run(bedrijf, titel, o.samenvatting || '', FASEN.includes(o.fase) ? o.fase : 'Nieuw', o.probleem || '', o.doelgroep || '', o.verdienmodel || '', o.volgende_stap || '', eigenaar.id, nu, nu);
      nieuw++; console.log('Toegevoegd: ' + titel);
    }
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  console.log(`Ideeën: ${nieuw} toegevoegd, ${bestond} bestonden al.`);
}
module.exports = { draai };
