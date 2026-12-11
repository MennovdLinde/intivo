'use strict';
// Koppeling met het KVK Handelsregister (developers.kvk.nl): zoeken op naam of KvK-nummer (gratis) en het basisprofiel
// ophalen (€ 0,02 per keer, plus het abonnement). Sleutel in /etc/intivo.env: KVK_API_KEY=...
// Zonder sleutel en met KVK_TEST=1 wordt de openbare testomgeving van KVK gebruikt (nepbedrijven, alleen om te proberen).
const TEST_SLEUTEL = 'l7xx1f2691f2520d487b902f4e0b57a0b197'; // openbaar gepubliceerd door KVK voor de testomgeving
const test = () => !process.env.KVK_API_KEY && process.env.KVK_TEST === '1';
const ingesteld = () => Boolean(process.env.KVK_API_KEY) || test();
const basis = () => (test() ? 'https://api.kvk.nl/test/api' : 'https://api.kvk.nl/api');

async function haal(pad) {
  const r = await fetch(basis() + pad, { headers: { apikey: process.env.KVK_API_KEY || TEST_SLEUTEL, Accept: 'application/json' }, signal: AbortSignal.timeout(10000) });
  if (r.status === 404) return null;
  const j = await r.json().catch(() => null);
  if (!r.ok) throw new Error((j && j.fout && j.fout[0] && j.fout[0].omschrijving) || 'KVK gaf foutcode ' + r.status);
  return j;
}

const postcode = (p) => String(p || '').replace(/^(\d{4})\s*([A-Za-z]{2})$/, '$1 $2');
const straat = (a) => [a.straatnaam, [a.huisnummer, a.huisletter, a.huisnummerToevoeging].filter(Boolean).join(' ')].filter(Boolean).join(' ') || (a.postbusnummer ? 'Postbus ' + a.postbusnummer : '');

// Zoeken: 8 cijfers = KvK-nummer, anders op naam. Alleen hoofdvestigingen en rechtspersonen, max. 10.
async function zoek(term) {
  const t = String(term || '').trim().slice(0, 100);
  if (t.length < 2) return [];
  const nr = t.replace(/\s/g, '');
  const j = await haal('/v2/zoeken?' + new URLSearchParams(/^\d{8}$/.test(nr) ? { kvkNummer: nr } : { naam: t, resultatenPerPagina: '10' }));
  const gezien = new Set();
  return ((j && j.resultaten) || []).filter((x) => x.type !== 'nevenvestiging' && !gezien.has(x.kvkNummer) && gezien.add(x.kvkNummer)).map((x) => {
    const a = (x.adres && x.adres.binnenlandsAdres) || {};
    return { kvk: x.kvkNummer, naam: x.naam, plaats: a.plaats || '', straat: a.straatnaam || '', type: x.type };
  });
}

// Basisprofiel: naam, rechtsvorm, bezoekadres van de hoofdvestiging (anders het eerste adres), hoofdactiviteit, website
async function profiel(kvkNummer) {
  const nr = String(kvkNummer || '').replace(/\s/g, '');
  if (!/^\d{8}$/.test(nr)) throw new Error('Een KvK-nummer heeft 8 cijfers.');
  const j = await haal('/v1/basisprofielen/' + nr + '?geoData=false');
  if (!j) return null;
  const hv = (j._embedded && j._embedded.hoofdvestiging) || {};
  const adressen = hv.adressen || [];
  const a = adressen.find((x) => x.type === 'bezoekadres') || adressen[0] || {};
  const sbi = (j.sbiActiviteiten || []).find((x) => x.indHoofdactiviteit === 'Ja') || (j.sbiActiviteiten || [])[0];
  const site = (hv.websites || j.websites || [])[0] || '';
  return {
    kvk: j.kvkNummer, naam: j.naam || j.statutaireNaam || '', rechtsvorm: ((j._embedded && j._embedded.eigenaar) || {}).rechtsvorm || '',
    adres: a.indAfgeschermd === 'Ja' ? '' : straat(a), plaats: [postcode(a.postcode), a.plaats].filter(Boolean).join(' '), land: a.land && a.land !== 'Nederland' ? a.land : '',
    branche: sbi ? sbi.sbiOmschrijving : '', website: site, medewerkers: j.totaalWerkzamePersonen || hv.totaalWerkzamePersonen || null, test: test(),
  };
}

module.exports = { ingesteld, test, zoek, profiel };
