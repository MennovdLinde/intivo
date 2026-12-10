'use strict';
// Prijsvoorstellen (pdf) bij Documenten, met een knop die op basis van het voorstel een offerte maakt.
// De voorstellen staan in data/prijsvoorstellen/ (niet in git: de repo is openbaar en hier staan klantnamen en bedragen):
//   prijsvoorstellen.json  lijst met voorstellen, opties (pakketten), betaalwijzen en de tekst voor de offerte
//   <naam>.pdf             het voorstel zelf
const fs = require('node:fs');
const path = require('node:path');

const DIR = path.join(process.env.INTIVO_DATA || path.join(__dirname, 'data'), 'prijsvoorstellen');

function lijst() {
  const f = path.join(DIR, 'prijsvoorstellen.json');
  if (!fs.existsSync(f)) return [];
  try { const l = JSON.parse(fs.readFileSync(f, 'utf8')); return Array.isArray(l) ? l.filter((p) => p && /^[a-z0-9-]+$/.test(p.sleutel || '')) : []; } catch (e) { console.error('prijsvoorstellen.json is niet te lezen:', e.message); return []; }
}
const vind = (sleutel) => lijst().find((p) => p.sleutel === sleutel) || null;
const pdfPad = (p) => (p && p.pdf && !/[\\/]/.test(p.pdf) ? path.join(DIR, p.pdf) : '');
const pdfBestaat = (p) => Boolean(pdfPad(p)) && fs.existsSync(pdfPad(p));

const T = {
  nl: { ontw: 'Ontwikkeling platform', vooraf: 'deel vooraf', gespreid: 'Gespreid deel ontwikkeling', mnd: 'maanden zonder rente', maand: 'maand', eenmalig: 'eenmalig', maandkosten: 'Maandkosten platform', normaal: 'normaal',
    betaalA: (b) => `U betaalt het eenmalige bedrag van ${b} vooraf, per fase of mijlpaal volgens een schema dat we samen afspreken.`,
    betaalDeel: (pct, b, rest, n, pm) => `U betaalt ${pct}% (${b}) vooraf, per fase of mijlpaal volgens een schema dat we samen afspreken. De overige ${100 - pct}% (${rest}) betaalt u in ${n} maanden zonder rente: ${pm} per maand, bovenop de maandkosten van het platform. Wordt de overeenkomst eerder beëindigd, dan wordt het nog niet betaalde deel afgerekend.`,
    betaalStd: 'Het eenmalige bedrag wordt per fase of mijlpaal betaald, volgens een schema dat we samen afspreken.' },
  en: { ontw: 'Development of the platform', vooraf: 'paid upfront', gespreid: 'Spread part of development', mnd: 'months without interest', maand: 'month', eenmalig: 'one-time', maandkosten: 'Platform fee', normaal: 'normal rate',
    betaalA: (b) => `You pay the one-time amount of ${b} upfront, per phase or milestone, on a schedule we agree together.`,
    betaalDeel: (pct, b, rest, n, pm) => `You pay ${pct}% (${b}) upfront, per phase or milestone, on a schedule we agree together. The remaining ${100 - pct}% (${rest}) is paid over ${n} months without interest: ${pm} per month, on top of the platform fee. If the agreement ends early, the unpaid part is settled.`,
    betaalStd: 'The one-time price is paid per phase or milestone, on a schedule we agree together.' },
};
const euro = (n, taal) => '€ ' + Math.round(n).toLocaleString(taal === 'en' ? 'en-GB' : 'nl-NL');

// Prijsregels en tekst voor de offerte uit de gekozen optie (pakket) en betaalwijze
function offerteData(p, optieSleutel, betaalSleutel) {
  const taal = p.taal === 'en' ? 'en' : 'nl', t = T[taal];
  const o = (p.opties || []).find((x) => x.sleutel === optieSleutel);
  if (!o) throw new Error('Kies een optie uit het prijsvoorstel.');
  const bw = (p.betaalwijzen || []).length ? (p.betaalwijzen.find((x) => x.sleutel === betaalSleutel) || null) : null;
  if ((p.betaalwijzen || []).length && !bw) throw new Error('Kies een betaalwijze.');
  const prijs = Number(o.prijs) || 0, regels = [];
  const ontw = `${o.regel || t.ontw} (${o.naam}${o.normaal ? `, ${t.normaal} ${euro(o.normaal, taal)}` : ''})`;
  let betaalTekst = t.betaalStd;
  if (bw && Number(bw.vooraf) < 100) {
    const pct = Number(bw.vooraf), n = Number(bw.maanden) || 36, vooraf = Math.round(prijs * pct / 100), rest = prijs - vooraf, pm = Math.round(rest / n);
    regels.push({ o: `${ontw}, ${pct}% ${t.vooraf}`, aantal: '1', eenheid: t.eenmalig, prijs: String(vooraf), soort: 'eenmalig' });
    regels.push({ o: `${t.gespreid} (${100 - pct}%, ${n} ${t.mnd})`, aantal: '1', eenheid: `${t.maand}, ${n}×`, prijs: String(pm), soort: 'maandelijks' });
    betaalTekst = t.betaalDeel(pct, euro(vooraf, taal), euro(rest, taal), n, euro(pm, taal));
  } else {
    regels.push({ o: ontw, aantal: '1', eenheid: t.eenmalig, prijs: String(prijs), soort: 'eenmalig' });
    if (bw) betaalTekst = t.betaalA(euro(prijs, taal));
  }
  if (Number(o.maand)) regels.push({ o: o.maandRegel || t.maandkosten, aantal: '1', eenheid: t.maand, prijs: String(o.maand), soort: 'maandelijks' });
  for (const r of o.regels || []) regels.push({ o: String(r.o || ''), aantal: String(r.aantal ?? ''), eenheid: String(r.eenheid || ''), prijs: String(r.prijs ?? ''), soort: ['eenmalig', 'maandelijks', 'variabel'].includes(r.soort) ? r.soort : 'variabel' });
  // vaste waarden uit het voorstel; {{velden}} van het document zelf (klant, geldig_tot...) blijven staan
  const vervang = { optie: o.naam, optie_tekst: o.omschrijving || '', betaalwijze: bw ? bw.naam : '', betaal_tekst: betaalTekst, voorstel: p.titel, voorstel_datum: p.datumTekst || p.datum || '' };
  const vul = (s) => String(s || '').replace(/\{\{(\w+)\}\}/g, (m, k) => (k in vervang ? vervang[k] : m));
  const of = p.offerte || {};
  return {
    taal, titel: vul(of.titel || p.titel), regels,
    artikelen: (of.artikelen || []).map((a) => ({ t: vul(a.t), x: vul(a.x), type: ['prijs', 'los'].includes(a.type) ? a.type : '' })),
    velden: of.velden || {},
    bron: { voorstel: p.sleutel, optie: o.sleutel, betaalwijze: bw ? bw.sleutel : '', omschrijving: `${p.titel}: ${o.naam}${bw ? ', ' + bw.naam : ''}` },
  };
}

module.exports = { DIR, lijst, vind, pdfPad, pdfBestaat, offerteData };
