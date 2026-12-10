'use strict';
// Geschiedenis tot nu toe in de tijdlijnen zetten: node server.js tijdlijn-seed
// De regels staan in seed/tijdlijn.json (niet in git, want de repo is openbaar; zie README). Elke regel heeft een vaste 'sleutel':
// wat al bestaat wordt overgeslagen, dus je kunt dit veilig vaker draaien. Projecten worden op naam gezocht; wat niet bestaat wordt overgeslagen.
const fs = require('node:fs');
const path = require('node:path');
const { db } = require('./db');
const T = require('./tijdlijn');

function draai({ DEMOS, DEMODIR, STANDAARD_KOPPELING } = {}) {
  const bestand = path.join(__dirname, 'seed', 'tijdlijn.json');
  if (!fs.existsSync(bestand)) { console.error('Bestand ontbreekt: ' + bestand + ' (zie README, "Tijdlijnen en ideeën zaaien").'); process.exitCode = 1; return; }
  const data = JSON.parse(fs.readFileSync(bestand, 'utf8'));
  db.exec('BEGIN');
  try {
    const gekoppeld = STANDAARD_KOPPELING ? T.koppelStandaard(STANDAARD_KOPPELING) : [];
    gekoppeld.forEach((g) => console.log('Koppeling gezet: ' + g));
    for (const blok of data.projecten) {
      const pr = T.vindProject(blok.project);
      if (!pr) { console.log(`Project "${blok.project}" bestaat niet, overgeslagen.`); continue; }
      let nieuw = 0, bestond = 0;
      for (const r of blok.regels) { if (T.voegToe({ ...r, project_id: pr.id }) === null) bestond++; else nieuw++; }
      console.log(`${pr.naam}: ${nieuw} regels toegevoegd, ${bestond} bestonden al.`);
    }
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  // Het demobestand dat nu staat is de laatste versie uit de seed (geen nieuwe versie loggen bij de eerstvolgende start)
  if (DEMOS && DEMODIR) T.controleerDemoVersies(DEMOS, DEMODIR, (t) => console.log(t));
}
module.exports = { draai };
