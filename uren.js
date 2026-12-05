'use strict';
// Urenregistratie: hulpfuncties (uren lezen en tonen, weken en maanden, csv).
const { geldigeDatum } = require('./agenda');

// "2,5", "2.5", "2:30", "2u30", "1h15", "45m" of "90 min" -> minuten (1 t/m 24 uur), anders null
function leesUren(tekst) {
  const s = String(tekst ?? '').trim().toLowerCase().replace(/\s+/g, '');
  let min = null, m;
  if ((m = s.match(/^(\d{1,2}):([0-5]\d)$/))) min = Number(m[1]) * 60 + Number(m[2]);
  else if ((m = s.match(/^(\d{1,2})[uh](?:([0-5]?\d)m?)?$/))) min = Number(m[1]) * 60 + Number(m[2] || 0);
  else if ((m = s.match(/^(\d+)(?:m|min|minuten)$/))) min = Number(m[1]);
  else if ((m = s.match(/^(\d{1,2})(?:[.,](\d{1,2}))?(?:u|uur|h)?$/))) min = Math.round(Number(m[1] + '.' + (m[2] || '0')) * 60);
  return min && min >= 1 && min <= 1440 ? min : null;
}
const tijd = (min) => `${Math.floor(min / 60)}:${String(min % 60).padStart(2, '0')}`;
const uur = (min) => (min / 60).toFixed(2).replace('.', ',');

const dagStr = (d) => d.toISOString().slice(0, 10);
const plusDagen = (datum, n) => dagStr(new Date(Date.parse(datum + 'T12:00:00Z') + n * 864e5));
function maandag(datum) {
  const d = new Date(datum + 'T12:00:00Z');
  return plusDagen(datum, -((d.getUTCDay() + 6) % 7));
}
const geldigeMaand = (s) => /^\d{4}-(0[1-9]|1[0-2])$/.test(s);

// Leest en controleert het formulier. Geeft { fout } of { waarden }.
function leesRegel(f, schoon) {
  const datum = schoon(f.datum, 10);
  if (!geldigeDatum(datum)) return { fout: 'Kies een geldige datum.' };
  const minuten = leesUren(f.uren);
  if (!minuten) return { fout: 'Vul de uren in, bijvoorbeeld 2,5 of 2:30 (maximaal 24 uur).' };
  return { waarden: { datum, minuten, omschrijving: schoon(f.omschrijving, 500), factureerbaar: f.factureerbaar === '1' ? 1 : 0 } };
}

const csvCel = (x) => { let s = String(x ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[;"\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
function maakCsv(rijen) {
  const kop = ['Datum', 'Wie', 'Bedrijf', 'Project', 'Omschrijving', 'Uren', 'Factureerbaar'];
  const regels = rijen.map((r) => [r.datum, r.wie, r.bedrijf, r.project || '', r.omschrijving, uur(r.minuten), r.factureerbaar ? 'ja' : 'nee'].map(csvCel).join(';'));
  return '﻿' + [kop.join(';'), ...regels].join('\r\n') + '\r\n'; // puntkomma en BOM: opent goed in Excel
}

module.exports = { leesUren, tijd, uur, maandag, plusDagen, geldigeMaand, leesRegel, maakCsv };
