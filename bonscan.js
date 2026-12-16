'use strict';
// Bon scannen: een foto of pdf van een bon of factuur laten lezen door Claude (Anthropic API) en de vakken van de boeking voorstellen.
// Geen pakketten: een directe aanroep van de Messages API met fetch. De sleutel staat alleen in /etc/intivo.env (ANTHROPIC_API_KEY).
// Er wordt niets opgeslagen: de server geeft een voorstel terug en de gebruiker controleert en slaat zelf op.
const B = require('./boekhouding');

const MODEL = process.env.INTIVO_AI_MODEL || 'claude-haiku-4-5';
// Haiku 4.5 kent geen effort en geen server-side fallback; de nieuwere modellen (Opus 5.5, Sonnet 5.5) wel
const NIEUW = /^claude-(opus-5|sonnet-5-5|fable)/.test(MODEL);
const aan = () => Boolean(process.env.ANTHROPIC_API_KEY);
const TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf'];

const schema = () => ({
  type: 'object',
  properties: {
    leesbaar: { type: 'boolean', description: 'false als de foto geen bon of factuur is of niet te lezen is' },
    leverancier: { type: 'string', description: 'naam van de winkel, het restaurant of de leverancier zoals in het logo, de koptekst, het adres of de website op de bon' },
    datum: { type: 'string', description: 'datum van de bon als JJJJ-MM-DD, leeg als onbekend' },
    bonnummer: { type: 'string', description: 'alleen een echt bon-, kassabon- of factuurnummer; een tafelnummer, kassanummer, aantal couverts of bediening is GEEN bonnummer. Leeg als er geen is' },
    omschrijving: { type: 'string', description: 'korte omschrijving in het Nederlands van wat er gekocht is, maximaal 8 woorden' },
    regels: {
      type: 'array',
      description: 'één regel per btw-tarief uit de btw-specificatie op de bon',
      items: {
        type: 'object',
        properties: {
          tarief: { type: 'string', enum: B.TARIEVEN.map((t) => t.code) },
          bedrag_excl: { type: 'number', description: 'bedrag exclusief btw (omzet, netto, excl.) voor dit tarief zoals op de bon, 0 als het er niet staat' },
          btw_bedrag: { type: 'number', description: 'btw-bedrag voor dit tarief zoals op de bon, 0 als het er niet staat' },
          bedrag_incl: { type: 'number', description: 'bedrag inclusief btw (incl., bruto) voor dit tarief zoals op de bon, 0 als het er niet staat' },
          categorie: { type: 'string', enum: B.catVoor('kosten').map((c) => c.n) },
        },
        required: ['tarief', 'bedrag_excl', 'btw_bedrag', 'bedrag_incl', 'categorie'],
        additionalProperties: false,
      },
    },
    totaal_incl: { type: 'number', description: 'totaalbedrag inclusief btw zoals op de bon' },
    opmerking: { type: 'string', description: 'alleen invullen als de gebruiker iets moet controleren omdat het onzeker is of ontbreekt (bijvoorbeeld geen btw-specificatie of een onleesbaar bedrag); kort, in het Nederlands. Geen opmerkingen over wat goed ging of wat je bewust leeg liet. Meestal leeg.' },
  },
  required: ['leesbaar', 'leverancier', 'datum', 'bonnummer', 'omschrijving', 'regels', 'totaal_incl', 'opmerking'],
  additionalProperties: false,
});

const vandaag = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Amsterdam' });
const opdracht = () => `Lees deze bon of factuur (foto of pdf) voor de boekhouding van een Nederlands bedrijf (Intivo). Vandaag is het ${vandaag()}; bonnen zijn meestal van de afgelopen weken.
- Neem de datum exact over van de bon, inclusief het jaartal zoals het er staat.
- Neem de btw-specificatie over: per btw-tarief één regel met de bedragen zoals ze op de bon staan. Let goed op welke kolom wat is: "omzet", "netto" en "excl." zijn bedragen zonder btw, "incl." en "bruto" met btw. Vul een bedrag dat niet op de bon staat in als 0.
- Bedragen zonder btw (bijvoorbeeld onbelaste verschotten, leges, KvK- of kadasterkosten, statiegeld) staan vaak onder of naast de btw-specificatie. Neem die op als aparte regel met tarief 0 en dat bedrag als bedrag_excl en bedrag_incl. Alle regels samen moeten optellen tot het totaal van de bon of factuur.
- Staat er geen btw-specificatie op, maak dan één regel met het totaal als bedrag inclusief btw en het meest waarschijnlijke tarief, en zeg dat in de opmerking.
- Een tafelnummer, kassanummer of het aantal couverts is geen bonnummer.
- Kies per regel de best passende categorie. Toelichting: ${B.catVoor('kosten').filter((c) => c.u).map((c) => c.n + ': ' + c.u).join(' ')} Eten en drinken in een restaurant of café is Representatiekosten, tenzij het duidelijk om iets anders gaat. Twijfel je, kies dan "${B.OVERIG}".
- Heeft de factuur meerdere pagina's, neem dan de btw-specificatie en het totaal van de hele factuur.
- Is Intivo zelf de afzender (een verkoopfactuur van Intivo), zet dan bij leverancier de naam van de klant aan wie de factuur gericht is.
- Verzin niets: wat je niet kunt lezen laat je leeg.`;

// Leest de foto of pdf en geeft { ok, velden } of { ok: false, fout } terug
async function lees(buf, type) {
  if (!aan()) return { ok: false, fout: 'Bon scannen staat niet aan: de sleutel voor de AI ontbreekt op de server (ANTHROPIC_API_KEY in /etc/intivo.env).' };
  if (!TYPES.includes(type)) return { ok: false, fout: 'Kies een foto (jpg, png of webp) of een pdf.' };
  const bestand = type === 'application/pdf' ? { type: 'document', source: { type: 'base64', media_type: type, data: buf.toString('base64') } } : { type: 'image', source: { type: 'base64', media_type: type, data: buf.toString('base64') } };
  let r;
  try {
    r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', ...(NIEUW ? { 'anthropic-beta': 'server-side-fallback-2026-07-01' } : {}) },
      body: JSON.stringify({
        model: MODEL, max_tokens: 16000, ...(NIEUW ? { fallbacks: 'default' } : {}),
        output_config: { ...(NIEUW ? { effort: 'low' } : {}), format: { type: 'json_schema', schema: schema() } },
        messages: [{ role: 'user', content: [bestand, { type: 'text', text: opdracht() }] }],
      }),
      signal: AbortSignal.timeout(120000),
    });
  } catch (e) { return { ok: false, fout: 'De AI is niet bereikbaar. Probeer het later nog eens of vul de bon zelf in.' }; }
  let j = null;
  try { j = await r.json(); } catch (e) { j = null; }
  if (!r.ok || !j) { console.error('Bon scannen mislukt:', r.status, j && j.error ? j.error.type + ': ' + j.error.message : ''); return { ok: false, fout: r.status === 429 ? 'De AI is even te druk. Probeer het over een minuut nog eens.' : 'Het lezen van de bon is mislukt. Vul hem zelf in.' }; }
  if (j.usage) console.log(`Bon gescand (${j.model}): ${j.usage.input_tokens} in, ${j.usage.output_tokens} uit`);
  if (j.stop_reason === 'refusal') return { ok: false, fout: 'De AI wilde dit bestand niet lezen. Vul de bon zelf in.' };
  if (j.stop_reason === 'max_tokens') return { ok: false, fout: 'Het antwoord van de AI was onvolledig. Probeer het nog eens.' };
  const tekst = (j.content || []).find((b) => b.type === 'text');
  let o;
  try { o = JSON.parse(tekst ? tekst.text : ''); } catch (e) { return { ok: false, fout: 'Het antwoord van de AI was niet te lezen. Probeer het nog eens.' }; }
  return { ok: true, velden: schoon(o) };
}

// Alleen geldige waarden doorgeven aan het formulier. Het bedrag incl. btw per tarief rekenen we zelf na:
// staan excl. en btw op de bon, dan is incl. = excl. + btw; we kiezen de reeks die optelt tot het totaal op de bon.
function schoon(o) {
  const str = (s, max) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, max);
  const n = (x) => { const v = Number(x); return Number.isFinite(v) && v > 0 && v < 1e7 ? Math.round(v * 100) : 0; };
  const komma = (c) => (c / 100).toFixed(2).replace('.', ',');
  const ruw = (Array.isArray(o.regels) ? o.regels : []).slice(0, 12).map((r) => ({ t: B.TARIEVEN.some((t) => t.code === r.tarief) ? r.tarief : '21', c: B.catBestaat(r.categorie, 'kosten') ? r.categorie : B.OVERIG, incl: n(r.bedrag_incl), som: n(r.bedrag_excl) && n(r.btw_bedrag) ? n(r.bedrag_excl) + n(r.btw_bedrag) : 0 }));
  const totaal = n(o.totaal_incl), opm = [str(o.opmerking, 300)];
  const reeks = (k) => (ruw.every((r) => r[k]) ? ruw.map((r) => r[k]) : null);
  const optel = (l) => l.reduce((a, b) => a + b, 0);
  const kandidaten = [reeks('som'), reeks('incl')].filter(Boolean);
  let gekozen = kandidaten.find((l) => totaal && Math.abs(optel(l) - totaal) <= 2) || kandidaten[0] || ruw.map((r) => r.incl || r.som);
  if (!gekozen.length && totaal) gekozen = [];
  const regels = ruw.map((r, i) => ({ b: gekozen[i] ? komma(gekozen[i]) : '', t: r.t, c: r.c, o: '' })).filter((r) => r.b);
  if (!regels.length && totaal) regels.push({ b: komma(totaal), t: '21', c: B.OVERIG, o: '' });
  // Komen de regels lager uit dan het totaal, dan is meestal een bedrag zonder btw gemist (bijv. onbelaste verschotten): als regel zonder btw aanvullen
  const tekort = totaal && regels.length ? totaal - optel(gekozen) : 0;
  if (tekort > 2 && tekort < totaal) {
    regels.push({ b: komma(tekort), t: '0', c: regels[0].c, o: 'Zonder btw (verschil met het totaal)' });
    opm.push(`Er is een regel van € ${komma(tekort)} zonder btw toegevoegd, zodat het totaal klopt met de factuur (€ ${komma(totaal)}). Controleer of dat klopt, bijvoorbeeld onbelaste verschotten.`);
  } else if (totaal && regels.length && Math.abs(tekort) > 2) opm.push(`De regels (€ ${komma(optel(gekozen))}) wijken af van het totaal op de bon (€ ${komma(totaal)}).`);
  // datum: in de toekomst of meer dan 4 maanden oud is verdacht (vaak een verkeerd gelezen jaartal)
  let datum = /^\d{4}-\d{2}-\d{2}$/.test(o.datum || '') ? o.datum : '';
  if (datum) { const dagen = (Date.parse(vandaag()) - Date.parse(datum)) / 864e5; if (dagen < -1 || dagen > 120) opm.push(`Controleer de datum: gelezen als ${datum.split('-').reverse().join('-')}.`); }
  return {
    leesbaar: o.leesbaar !== false, relatie: str(o.leverancier, 120), datum,
    factuurnr: str(o.bonnummer, 60), omschrijving: str(o.omschrijving, 300), regels, opmerking: opm.filter(Boolean).join(' '),
  };
}

module.exports = { aan, lees, TYPES };
