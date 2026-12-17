'use strict';
// Veilige kopie van de database. Gebruik: node backup.js [doelbestand]
// Zonder doel komt de kopie in data/backups/ (de laatste 14 blijven bewaard).
const fs = require('node:fs');
const path = require('node:path');
const { db } = require('./db');

let doel = process.argv[2];
if (!doel) {
  const map = path.join(__dirname, 'data', 'backups');
  fs.mkdirSync(map, { recursive: true });
  doel = path.join(map, 'intivo-' + new Date().toISOString().slice(0, 10) + '.db');
  const oud = fs.readdirSync(map).filter((f) => f.endsWith('.db')).sort().slice(0, -13);
  for (const f of oud) fs.rmSync(path.join(map, f));
}
fs.rmSync(doel, { force: true });
db.exec(`VACUUM INTO '${doel.replace(/'/g, "''")}'`);
// bonnetjes en facturen (bijlagen bij boekingen) worden mee bewaard
const bonnen = path.join(process.env.INTIVO_DATA || path.join(__dirname, 'data'), 'bonnen');
if (fs.existsSync(bonnen)) fs.cpSync(bonnen, path.join(path.dirname(doel), 'bonnen'), { recursive: true, force: false });
// geüploade bestanden (versleuteld; de sleutel staat los, in /etc/intivo.env of data/bestanden.sleutel)
const bestanden = path.join(process.env.INTIVO_DATA || path.join(__dirname, 'data'), 'bestanden');
if (fs.existsSync(bestanden)) fs.cpSync(bestanden, path.join(path.dirname(doel), 'bestanden'), { recursive: true, force: false });
console.log('Back-up gemaakt: ' + doel);
