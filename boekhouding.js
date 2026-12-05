'use strict';
// Boekhouding: bedragen lezen en tonen, btw berekenen, perioden en export voor de boekhouder.
const CATEGORIEEN = {
  inkomst: ['Projecten en opdrachten', 'Abonnement en onderhoud', 'Overig'],
  kosten: ['Software en hosting', 'Marketing en website', 'Reiskosten', 'Kantoor en apparatuur', 'Verzekeringen', 'Oprichting en advies', 'Bankkosten', 'Overig'],
};
const BTW = [21, 9, 0];

// "1.234,56", "1234.56", "€ 12,5" -> centen, anders null
function leesBedrag(tekst) {
  let s = String(tekst ?? '').replace(/[€\s]/g, '');
  if (!s || /[^0-9.,]/.test(s)) return null;
  if (s.includes(',') && s.includes('.')) { const dec = Math.max(s.lastIndexOf(','), s.lastIndexOf('.')); s = s.slice(0, dec).replace(/[.,]/g, '') + '.' + s.slice(dec + 1); } // het laatste teken is de komma of punt van de centen
  else if (s.includes(',')) s = s.replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = Number(s);
  if (!Number.isFinite(n) || n <= 0 || n > 10000000) return null;
  return Math.round(n * 100);
}
const euro = (c) => (c < 0 ? '-' : '') + '€ ' + (Math.abs(c) / 100).toLocaleString('nl-NL', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const komma = (c) => (c / 100).toFixed(2).replace('.', ',');
// bedrag incl. btw -> { excl, btw }
// btwCent is alleen gevuld als het btw-bedrag afwijkt van tarief maal bedrag (bijvoorbeeld een bon met meerdere tarieven)
function splits(incl, pct, btwCent) { if (btwCent !== null && btwCent !== undefined && btwCent >= 0 && btwCent <= incl) return { excl: incl - btwCent, btw: btwCent }; const excl = Math.round(incl / (1 + pct / 100)); return { excl, btw: incl - excl }; }

// perioden: "2026-Q4", "2026-12" (maand) of "2026" (jaar)
function periode(p, vandaag) {
  let m;
  if ((m = String(p || '').match(/^(\d{4})-Q([1-4])$/))) { const j = +m[1], k = +m[2], a = (k - 1) * 3 + 1; return { code: p, soort: 'kwartaal', van: `${j}-${String(a).padStart(2, '0')}-01`, tot: `${j}-${String(a + 2).padStart(2, '0')}-31`, titel: `${k}e kwartaal ${j}`, jaar: j, k }; }
  if ((m = String(p || '').match(/^(\d{4})-(0[1-9]|1[0-2])$/))) return { code: p, soort: 'maand', van: p + '-01', tot: p + '-31', titel: new Date(p + '-15T12:00:00').toLocaleDateString('nl-NL', { month: 'long', year: 'numeric' }), jaar: +m[1], m: +m[2] };
  if ((m = String(p || '').match(/^(\d{4})$/))) return { code: p, soort: 'jaar', van: p + '-01-01', tot: p + '-12-31', titel: p, jaar: +p };
  const j = +vandaag.slice(0, 4), k = Math.floor((+vandaag.slice(5, 7) - 1) / 3) + 1;
  return periode(`${j}-Q${k}`, vandaag);
}
function buren(per) { // vorige en volgende periode
  if (per.soort === 'jaar') return [String(per.jaar - 1), String(per.jaar + 1)];
  if (per.soort === 'maand') { const t = per.jaar * 12 + per.m - 1; const f = (x) => `${Math.floor(x / 12)}-${String((x % 12) + 1).padStart(2, '0')}`; return [f(t - 1), f(t + 1)]; }
  const t = per.jaar * 4 + per.k - 1; const f = (x) => `${Math.floor(x / 4)}-Q${(x % 4) + 1}`; return [f(t - 1), f(t + 1)];
}

function totalen(rijen) {
  const t = { inkomst: 0, kosten: 0, btwOntvangen: 0, btwVoor: 0, perTarief: {}, perCategorie: new Map(), openstaand: 0 };
  for (const r of rijen) {
    const { excl, btw } = splits(r.bedrag_incl, r.btw_pct, r.btw_cent);
    if (r.soort === 'inkomst') { t.inkomst += excl; t.btwOntvangen += btw; if (!r.betaald) t.openstaand += r.bedrag_incl; }
    else { t.kosten += excl; t.btwVoor += btw; }
    const tr = (t.perTarief[r.btw_pct] ||= { omzet: 0, btwOnt: 0, kost: 0, btwVoor: 0 });
    if (r.soort === 'inkomst') { tr.omzet += excl; tr.btwOnt += btw; } else { tr.kost += excl; tr.btwVoor += btw; }
    const k = `${r.soort}|${r.categorie || 'Overig'}`; t.perCategorie.set(k, (t.perCategorie.get(k) || 0) + excl);
  }
  t.resultaat = t.inkomst - t.kosten; t.btwSaldo = t.btwOntvangen - t.btwVoor;
  return t;
}

const csvCel = (x) => { let s = String(x ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[;"\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
function maakCsv(rijen) {
  const kop = ['Datum', 'Soort', 'Bedrijf', 'Relatie', 'Omschrijving', 'Categorie', 'Factuurnummer', 'Bedrag excl. btw', 'Btw-tarief', 'Btw', 'Bedrag incl. btw', 'Betaald', 'Project', 'Toegevoegd door', 'Bon of factuur'];
  const regels = rijen.map((r) => { const { excl, btw } = splits(r.bedrag_incl, r.btw_pct, r.btw_cent); return [r.datum, r.soort === 'inkomst' ? 'Inkomst' : 'Kosten', r.bedrijf, r.relatie, r.omschrijving, r.categorie, r.factuurnr, komma(excl), r.btw_pct + '%', komma(btw), komma(r.bedrag_incl), r.betaald ? 'ja' : 'nee', r.project || '', r.wie || '', r.bon_naam || ''].map(csvCel).join(';'); });
  return '﻿' + [kop.join(';'), ...regels].join('\r\n') + '\r\n';
}

// bijlage controleren aan de hand van de eerste bytes
function bonSoort(naam, data) {
  const ext = (String(naam).toLowerCase().match(/\.([a-z0-9]+)$/) || [])[1];
  const h = data.subarray(0, 12);
  if (ext === 'pdf' && h.toString('latin1', 0, 4) === '%PDF') return 'pdf';
  if (ext === 'png' && h[0] === 0x89 && h.toString('latin1', 1, 4) === 'PNG') return 'png';
  if ((ext === 'jpg' || ext === 'jpeg') && h[0] === 0xff && h[1] === 0xd8) return 'jpg';
  if (ext === 'webp' && h.toString('latin1', 0, 4) === 'RIFF' && h.toString('latin1', 8, 12) === 'WEBP') return 'webp';
  return null;
}

module.exports = { CATEGORIEEN, BTW, leesBedrag, euro, komma, splits, periode, buren, totalen, maakCsv, bonSoort };
