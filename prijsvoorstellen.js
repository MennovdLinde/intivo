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

// Contract uit de gekozen optie en betaalwijze. Is er al een offerte voor die optie, dan komen de prijsregels,
// de naam en de omschrijving daaruit (dat zijn de laatst afgesproken bedragen); anders uit het voorstel.
// R. Cassa heeft een eigen, uitgewerkt contract (soort 'rcassa', geschreven voor Pakket 3); andere klanten krijgen 'platform'.
function contractSoort(p) { return (p.contract && p.contract.soort) || (/r\.?\s*cassa/i.test(p.klant || '') ? 'rcassa' : 'platform'); }
function contractData(p, optieSleutel, betaalSleutel, offerte) {
  const of = offerteData(p, optieSleutel, betaalSleutel), o = p.opties.find((x) => x.sleutel === optieSleutel), taal = of.taal;
  const od = offerte ? offerte.data : null;
  const omschrijving = od ? ((od.artikelen || []).find((a) => /services included|wat u krijgt|what you get|diensten/i.test(a.t || '')) || {}).x || '' : '';
  const vervang = {
    optie: od ? od.titel : o.naam,
    optie_tekst: omschrijving || o.omschrijving || '',
    betaal_tekst: of.artikelen.length ? betaalTekstUit(of) : '',
    voorstel: p.titel, voorstel_datum: p.datumTekst || p.datum || '',
    offerte_ref: od ? (taal === 'en' ? ` and quote ${(od.velden || {}).nummer || ''} ("${od.titel}")` : ` en offerte ${(od.velden || {}).nummer || ''} ("${od.titel}")`) : '',
  };
  return { soort: contractSoort(p), taal, optie: o, vervang, regels: od && (od.regels || []).length ? od.regels : of.regels,
    bron: { voorstel: p.sleutel, optie: o.sleutel, betaalwijze: of.bron.betaalwijze, offerte: offerte ? offerte.id : null, omschrijving: of.bron.omschrijving } };
}
// de betaaltekst die offerteData in het artikel Betaling zette (zonder de zinnen over maandkosten en betaaltermijn)
function betaalTekstUit(of) { const a = of.artikelen.find((x) => /payment|betaling/i.test(x.t || '')); return a ? a.x.split(/ (?:The platform fee|De maandkosten|Het platformabonnement)/)[0].replace(/ Invoices are payable.*$| Facturen zijn te betalen.*$/, '') : ''; }

// R. Cassa: het contract is geschreven voor Pakket 3. Bij een andere keuze worden pakketnaam en bedragen aangepast
// en komt er een aanwijzing [tussen haken] bij de stukken die alleen bij Pakket 3 horen.
// Website (ralphcassa.com) als extra keuze bij het contract van R. Cassa
const RCASSA_WEBSITE = { eenmalig: 750, maand: 40 };
function rcassaWebsite(artikelen) {
  const n = (x) => euro(x, 'nl'), w = RCASSA_WEBSITE;
  return artikelen.map((a) => {
    let x = a.x;
    if (/^Wat Intivo levert/.test(a.t)) x += `\n2.5 Intivo bouwt en beheert ook de website van R. Cassa op ralphcassa.com, met het offerteformulier dat aanvragen doorstuurt naar info@ralphcassa.com. Het websitepakket is alles inclusief: hosting, onderhoud, het beveiligingscertificaat (https), back-ups, technische updates en het domein ralphcassa.com met de mail (info@ en finance@) bij one.com. Intivo betaalt die kosten bij one.com.`;
    if (/^Prijs en betaling/.test(a.t)) {
      x = x.replace('Losse functies of de website die R. Cassa later bijbestelt', 'Losse functies die R. Cassa later bijbestelt');
      x += `\n**Website**\n7.11 Voor de website (artikel 2.5) betaalt R. Cassa eenmalig **${n(w.eenmalig)}** voor de bouw en **${n(w.maand)} per maand**, alles inclusief zoals beschreven in artikel 2.5, vanaf de maand waarin de website online staat. Intivo factureert het eenmalige bedrag na ondertekening. De maandkosten van de website factureert Intivo samen met de maandkosten van het platform (artikel 7.6).`;
    }
    return { ...a, x };
  });
}

function rcassaAanpassen(artikelen, p, optieSleutel, betaalSleutel) {
  const o = p.opties.find((x) => x.sleutel === optieSleutel), bw = (p.betaalwijzen || []).find((x) => x.sleutel === betaalSleutel);
  const prijs = Number(o.prijs) || 0, n = (x) => euro(x, 'nl');
  const bwRegels = (p.betaalwijzen || []).map((b) => { const v = Math.round(prijs * Number(b.vooraf) / 100), rest = prijs - v; return `- ${b.naam} · ${n(v)} · ${Number(b.vooraf) < 100 ? n(Math.round(rest / (Number(b.maanden) || 36))) : '–'}`; }).join('\n');
  const ander = o.sleutel !== 'pakket-3';
  return artikelen.map((a) => {
    let x = a.x;
    if (/^Prijs en betaling/.test(a.t)) x = x.replace(/(?:^- [A-C]\. .*\n?)+/m, bwRegels + '\n');
    if (ander) {
      x = x.replace(/ Normaal is dat € 590 per maand\. Voor wat Pakket 3 toevoegt aan Pakket 2 \(€ 250 per maand\) geldt 100% korting, zodat R\. Cassa hetzelfde betaalt als bij Pakket 2\./, '').replace(/, het pakket met de meeste functies/, '')
        .replace(/€ 22\.000/g, n(prijs)).replace(/€ 73\.333/g, o.normaal ? n(o.normaal) : '€ …').replace(/\*\*€ 340 per maand\*\*/g, `**${n(o.maand)} per maand**`).replace(/Pakket 3/g, o.naam);
      if (/^(Prijs en betaling|Uitgangspunten|Bijlage 1)/.test(a.t)) x = `[Controleer dit artikel: de tekst is geschreven voor Pakket 3 en is aangepast naar ${o.naam}.]\n\n` + x;
    }
    return { ...a, t: ander ? a.t.replace(/Pakket 3/g, o.naam) : a.t, x };
  });
}

module.exports = { RCASSA_WEBSITE, rcassaWebsite, DIR, lijst, vind, pdfPad, pdfBestaat, offerteData, contractData, contractSoort, rcassaAanpassen };
