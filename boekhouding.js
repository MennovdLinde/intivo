'use strict';
// Boekhouding: bedragen lezen en tonen, btw berekenen per regel en tarief, categorieën, perioden en export voor de boekhouder.

// Btw-tarieven. 0, vrijgesteld en verlegd geven alle drie 0 btw maar worden apart bijgehouden voor de aangifte.
const TARIEVEN = [
  { code: '21', label: '21%', pct: 21 }, { code: '9', label: '9%', pct: 9 }, { code: '0', label: '0%', pct: 0 },
  { code: 'vrij', label: 'Vrijgesteld', pct: 0 }, { code: 'verlegd', label: 'Btw verlegd', pct: 0 },
];
const BTW = [21, 9, 0];
const pctVan = (code) => (TARIEVEN.find((t) => t.code === String(code)) || { pct: 0 }).pct;
const tariefLabel = (code) => (TARIEVEN.find((t) => t.code === String(code)) || { label: String(code) + '%' }).label;
const geldigTarief = (code) => TARIEVEN.some((t) => t.code === String(code));

// Categorieën in gangbare boekhoud- en aangifteterminologie. De boekhouder of accountant bevestigt de indeling.
const PRIVE = 'Privé-opname/-storting', OVERIG = 'Overig / nog te bepalen';
const CATEGORIEEN = [
  { n: 'Omzet 21%', s: 'inkomst', u: 'Verkoop waarover 21% btw wordt berekend.' },
  { n: 'Omzet 9%', s: 'inkomst', u: 'Verkoop waarover 9% btw wordt berekend.' },
  { n: 'Omzet 0% / vrijgesteld', s: 'inkomst', u: 'Verkoop zonder btw: 0%-tarief, vrijgesteld of btw verlegd. De boekhouder bevestigt welke van de drie het is.' },
  { n: 'Inkoop en kosten van derden', s: 'kosten', u: 'Inkoop die direct bij een opdracht hoort, zoals een onderaannemer of freelancer.' },
  { n: 'Software en abonnementen', s: 'kosten' },
  { n: 'Hosting en domeinen', s: 'kosten' },
  { n: 'Kantoorkosten', s: 'kosten' },
  { n: 'Reiskosten (zakelijk)', s: 'kosten' },
  { n: 'Telefoon en internet', s: 'kosten' },
  { n: 'Representatiekosten', s: 'kosten', u: 'Zoals zakelijke maaltijden en relatiegeschenken. Hiervoor gelden aftrekbeperkingen; de boekhouder bepaalt wat aftrekbaar is.' },
  { n: 'Verzekeringen', s: 'kosten' },
  { n: 'Advies- en accountantskosten', s: 'kosten' },
  { n: 'Marketing en advertenties', s: 'kosten' },
  { n: 'Afschrijving/investering', s: 'kosten', u: 'Aanschaf van een bedrijfsmiddel dat meerdere jaren meegaat, zoals een laptop. De boekhouder bepaalt of en hoe het wordt afgeschreven.' },
  { n: 'Rente en bankkosten', s: 'kosten' },
  { n: PRIVE, s: 'beide', u: 'Geld dat tussen privé en de zaak gaat. Telt hier niet mee als omzet of kosten. Laat de boekhouder bevestigen hoe het wordt verwerkt.' },
  { n: OVERIG, s: 'beide', u: 'Kies dit als je het niet weet; de boekhouder deelt het in.' },
];
const catVoor = (soort) => CATEGORIEEN.filter((c) => c.s === soort || c.s === 'beide');
const catBestaat = (naam, soort) => catVoor(soort).some((c) => c.n === naam);
// oude categorieën (voor de splitsing per regel) naar de nieuwe indeling
const OUD = { 'Software en hosting': 'Software en abonnementen', 'Marketing en website': 'Marketing en advertenties', 'Reiskosten': 'Reiskosten (zakelijk)', 'Kantoor en apparatuur': 'Kantoorkosten', 'Verzekeringen': 'Verzekeringen', 'Oprichting en advies': 'Advies- en accountantskosten', 'Bankkosten': 'Rente en bankkosten' };
function nieuweCategorie(oud, soort, tarief) {
  if (soort === 'inkomst') return { 21: 'Omzet 21%', 9: 'Omzet 9%' }[String(tarief)] || 'Omzet 0% / vrijgesteld';
  return OUD[oud] || (catBestaat(oud, 'kosten') ? oud : OVERIG);
}

// "1.234,56", "1234.56", "€ 12,5" -> centen, anders null. Met { neg: true } mag er een minteken voor (bijvoorbeeld een creditnota).
function leesBedrag(tekst, opt = {}) {
  let s = String(tekst ?? '').replace(/[€\s]/g, ''), teken = 1;
  if (opt.neg && /^[-−]/.test(s)) { teken = -1; s = s.slice(1); }
  if (!s || /[^0-9.,]/.test(s)) return null;
  if (s.includes(',') && s.includes('.')) { const dec = Math.max(s.lastIndexOf(','), s.lastIndexOf('.')); s = s.slice(0, dec).replace(/[.,]/g, '') + '.' + s.slice(dec + 1); } // het laatste teken is de komma of punt van de centen
  else if (s.includes(',')) s = s.replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = Number(s);
  if (!Number.isFinite(n) || n <= 0 || n > 10000000) return null;
  return teken * Math.round(n * 100);
}
const euro = (c) => (c < 0 ? '-' : '') + '€ ' + (Math.abs(c) / 100).toLocaleString('nl-NL', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const komma = (c) => (c < 0 ? '-' : '') + (Math.abs(c) / 100).toFixed(2).replace('.', ',');

// Eén regel uitrekenen op de cent. modus 'incl': bedrag is inclusief btw; 'excl': exclusief btw. Afronden naar boven op de halve cent, per regel.
function regelCenten(bedrag, tarief, modus) {
  const pct = pctVan(tarief), s = bedrag < 0 ? -1 : 1, a = Math.abs(bedrag);
  let excl, btw;
  if (modus === 'excl') { excl = a; btw = Math.floor((2 * a * pct + 100) / 200); }
  else { excl = Math.floor((200 * a + 100 + pct) / (2 * (100 + pct))); btw = a - excl; }
  return { excl: s * excl, btw: s * btw, incl: s * (excl + btw) };
}
// oude manier (een boeking = een tarief, eventueel met afwijkend btw-bedrag) voor boekingen zonder regels
function splits(incl, pct, btwCent) { if (btwCent !== null && btwCent !== undefined && btwCent >= 0 && btwCent <= incl) return { excl: incl - btwCent, btw: btwCent }; const excl = Math.round(incl / (1 + pct / 100)); return { excl, btw: incl - excl }; }
// regels van een boeking; bestaat er geen regel (zou na de migratie niet voorkomen), dan wordt die uit de oude velden afgeleid
function regelsVan(r) {
  if (r.regels && r.regels.length) return r.regels;
  const { excl, btw } = splits(r.bedrag_incl, r.btw_pct, r.btw_cent);
  return [{ tarief: String(r.btw_pct), excl, btw, categorie: nieuweCategorie(r.categorie, r.soort, r.btw_pct), omschrijving: '' }];
}
// samenvatting van een boeking voor de lijst
function samenvatting(r) {
  const rg = regelsVan(r);
  return { tarieven: [...new Set(rg.map((x) => tariefLabel(x.tarief)))], categorieen: [...new Set(rg.map((x) => x.categorie))], excl: rg.reduce((s, x) => s + x.excl, 0), btw: rg.reduce((s, x) => s + x.btw, 0) };
}

// perioden: "2026-Q4", "2026-12" (maand) of "2026" (jaar)
function periode(p, vandaag) {
  let m;
  if ((m = String(p || '').match(/^(\d{4})-Q([1-4])$/))) { const j = +m[1], k = +m[2], a = (k - 1) * 3 + 1; return { code: p, soort: 'kwartaal', van: `${j}-${String(a).padStart(2, '0')}-01`, tot: `${j}-${String(a + 2).padStart(2, '0')}-31`, titel: `${k}e kwartaal ${j}`, jaar: j, k }; }
  if ((m = String(p || '').match(/^(\d{4})-(0[1-9]|1[0-2])$/))) return { code: p, soort: 'maand', van: p + '-01', tot: p + '-31', titel: new Date(p + '-15T12:00:00').toLocaleDateString('nl-NL', { month: 'long', year: 'numeric' }), jaar: +m[1], m: +m[2] };
  if ((m = String(p || '').match(/^(\d{4})$/))) return { code: p, soort: 'jaar', van: p + '-01-01', tot: p + '-12-31', titel: p, jaar: +p };
  const j = +vandaag.slice(0, 4), k = Math.floor((+vandaag.slice(5, 7) - 1) / 3) + 1;
  return periode(`${j}-Q${k}`, vandaag);
}
const kwartaalVan = (datum) => datum.slice(0, 4) + '-Q' + (Math.floor((Number(datum.slice(5, 7)) - 1) / 3) + 1);
function buren(per) { // vorige en volgende periode
  if (per.soort === 'jaar') return [String(per.jaar - 1), String(per.jaar + 1)];
  if (per.soort === 'maand') { const t = per.jaar * 12 + per.m - 1; const f = (x) => `${Math.floor(x / 12)}-${String((x % 12) + 1).padStart(2, '0')}`; return [f(t - 1), f(t + 1)]; }
  const t = per.jaar * 4 + per.k - 1; const f = (x) => `${Math.floor(x / 4)}-Q${(x % 4) + 1}`; return [f(t - 1), f(t + 1)];
}

// Totalen over een periode, per regel: omzet en kosten excl. btw, btw per tarief, per categorie. Privé telt niet mee in resultaat en btw.
function totalen(rijen) {
  const t = { inkomst: 0, kosten: 0, btwOntvangen: 0, btwVoor: 0, perTarief: {}, perCategorie: new Map(), openstaand: 0, prive: 0 };
  for (const r of rijen) {
    if (r.soort === 'inkomst' && !r.betaald) t.openstaand += r.bedrag_incl;
    for (const x of regelsVan(r)) {
      if (x.categorie === PRIVE) { t.prive += r.soort === 'inkomst' ? x.excl + x.btw : -(x.excl + x.btw); continue; }
      const tr = (t.perTarief[x.tarief] ||= { omzet: 0, btwOnt: 0, kost: 0, btwVoor: 0 });
      if (r.soort === 'inkomst') { t.inkomst += x.excl; t.btwOntvangen += x.btw; tr.omzet += x.excl; tr.btwOnt += x.btw; }
      else { t.kosten += x.excl; t.btwVoor += x.btw; tr.kost += x.excl; tr.btwVoor += x.btw; }
      const k = `${r.soort}|${x.categorie || OVERIG}`; t.perCategorie.set(k, (t.perCategorie.get(k) || 0) + x.excl);
    }
  }
  t.resultaat = t.inkomst - t.kosten; t.btwSaldo = t.btwOntvangen - t.btwVoor;
  return t;
}
// btw-overzicht: een rij per tarief (21 en 9 altijd, de rest alleen met bedragen), plus totaal en saldo. Informatief, geen aangifte.
function btwOverzicht(t) {
  const rijen = TARIEVEN.map((x) => ({ code: x.code, label: x.label, ...(t.perTarief[x.code] || { omzet: 0, btwOnt: 0, kost: 0, btwVoor: 0 }) })).filter((x) => x.omzet || x.kost || x.btwOnt || x.btwVoor || x.code === '21' || x.code === '9');
  return { rijen, saldo: t.btwSaldo, tebetalen: t.btwSaldo >= 0 };
}

// Spreadsheetprogramma's zien een cel die met = + - @ begint als formule: tekst krijgt daarom een apostrof ervoor. Getallen blijven getallen.
const csvCel = (x) => { let s = String(x ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[;"\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
const csvGetal = (c) => komma(c);
// Eén rij per boekingsregel, met kolommen per btw-tarief en per categorie. Puntkomma en BOM, opent goed in Excel.
function maakCsv(rijen) {
  const kop = ['Boeking', 'Datum', 'Soort', 'Bedrijf', 'Relatie', 'Omschrijving', 'Factuurnummer', 'Regel', 'Categorie', 'Regelomschrijving', 'Btw-tarief', 'Bedrag excl. btw', 'Btw', 'Bedrag incl. btw', 'Excl. 21%', 'Btw 21%', 'Excl. 9%', 'Btw 9%', 'Excl. 0%', 'Excl. vrijgesteld', 'Excl. verlegd', 'Betaald', 'Project', 'Toegevoegd door', 'Aantal bonnen', 'Bonnen'];
  const regels = [];
  for (const r of rijen) {
    regelsVan(r).forEach((x, i) => {
      const per = (code, veld) => (x.tarief === code ? csvGetal(veld) : '');
      const tekst = [r.id, r.datum, r.soort === 'inkomst' ? 'Inkomst' : 'Kosten', r.bedrijf, r.relatie, r.omschrijving, r.factuurnr, i + 1, x.categorie, x.omschrijving || '', tariefLabel(x.tarief)].map(csvCel);
      const getallen = [csvGetal(x.excl), csvGetal(x.btw), csvGetal(x.excl + x.btw), per('21', x.excl), per('21', x.btw), per('9', x.excl), per('9', x.btw), per('0', x.excl), per('vrij', x.excl), per('verlegd', x.excl)];
      const staart = [r.betaald ? 'ja' : 'nee', r.project || '', r.wie || '', (r.bonnen || []).length, (r.bonnen || []).map((b) => b.naam).join(' | ')].map(csvCel);
      regels.push([...tekst, ...getallen, ...staart].join(';'));
    });
  }
  return '﻿' + [kop.join(';'), ...regels].join('\r\n') + '\r\n';
}

// Bijlage controleren aan de hand van de eerste bytes (de bestandsnaam doet er niet toe: een foto van een telefoon heet soms anders dan hij is).
function bonSoort(data) {
  const h = data.subarray(0, 16);
  if (h.toString('latin1', 0, 4) === '%PDF') return 'pdf';
  if (h[0] === 0x89 && h.toString('latin1', 1, 4) === 'PNG') return 'png';
  if (h[0] === 0xff && h[1] === 0xd8) return 'jpg';
  if (h.toString('latin1', 0, 4) === 'RIFF' && h.toString('latin1', 8, 12) === 'WEBP') return 'webp';
  if (h.toString('latin1', 4, 8) === 'ftyp' && /^(heic|heix|hevc|mif1|msf1|heim|heis)/.test(h.toString('latin1', 8, 12))) return 'heic';
  return null;
}
const BON_MIME = { pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp' };

module.exports = { TARIEVEN, BTW, pctVan, tariefLabel, geldigTarief, CATEGORIEEN, PRIVE, OVERIG, catVoor, catBestaat, nieuweCategorie, leesBedrag, euro, komma, regelCenten, splits, regelsVan, samenvatting, periode, kwartaalVan, buren, totalen, btwOverzicht, maakCsv, bonSoort, BON_MIME };
