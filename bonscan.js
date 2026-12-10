'use strict';
// Bon scannen: een foto van een bon of factuur laten lezen door Claude (Anthropic API) en de vakken van de boeking voorstellen.
// Geen pakketten: een directe aanroep van de Messages API met fetch. De sleutel staat alleen in /etc/intivo.env (ANTHROPIC_API_KEY).
// Er wordt niets opgeslagen: de server geeft een voorstel terug en de gebruiker controleert en slaat zelf op.
const B = require('./boekhouding');

const MODEL = process.env.INTIVO_AI_MODEL || 'claude-haiku-4-5';
// Haiku 4.5 kent geen effort en geen server-side fallback; de nieuwere modellen (Opus 5.5, Sonnet 5.5) wel
const NIEUW = /^claude-(opus-5|sonnet-5-5|fable)/.test(MODEL);
const aan = () => Boolean(process.env.ANTHROPIC_API_KEY);
const TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

const schema = () => ({
  type: 'object',
  properties: {
    leesbaar: { type: 'boolean', description: 'false als de foto geen bon of factuur is of niet te lezen is' },
    leverancier: { type: 'string', description: 'naam van de winkel of leverancier, zonder rechtsvorm als dat niet nodig is' },
    datum: { type: 'string', description: 'datum van de bon als JJJJ-MM-DD, leeg als onbekend' },
    bonnummer: { type: 'string', description: 'bon- of factuurnummer, leeg als er geen is' },
    omschrijving: { type: 'string', description: 'korte omschrijving in het Nederlands van wat er gekocht is, maximaal 8 woorden' },
    regels: {
      type: 'array',
      description: 'één regel per btw-tarief op de bon',
      items: {
        type: 'object',
        properties: {
          bedrag_incl: { type: 'number', description: 'bedrag inclusief btw voor dit tarief, in euro' },
          tarief: { type: 'string', enum: B.TARIEVEN.map((t) => t.code) },
          categorie: { type: 'string', enum: B.catVoor('kosten').map((c) => c.n) },
          omschrijving: { type: 'string', description: 'korte omschrijving van wat onder dit tarief valt, mag leeg' },
        },
        required: ['bedrag_incl', 'tarief', 'categorie', 'omschrijving'],
        additionalProperties: false,
      },
    },
    totaal_incl: { type: 'number', description: 'totaalbedrag inclusief btw zoals op de bon' },
    opmerking: { type: 'string', description: 'korte opmerking in het Nederlands als iets onzeker is (bijvoorbeeld geen btw-specificatie of onleesbaar), anders leeg' },
  },
  required: ['leesbaar', 'leverancier', 'datum', 'bonnummer', 'omschrijving', 'regels', 'totaal_incl', 'opmerking'],
  additionalProperties: false,
});

const OPDRACHT = `Lees deze bon of factuur voor de boekhouding van een Nederlands bedrijf.
- Gebruik de btw-specificatie op de bon: maak per btw-tarief één regel met het bedrag inclusief btw voor dat tarief. De regels samen zijn het totaal van de bon.
- Staat er geen btw-specificatie op, maak dan één regel met het totaal en het meest waarschijnlijke tarief, en zeg dat in de opmerking.
- Kies per regel de best passende categorie uit de lijst. Twijfel je, kies dan "${B.OVERIG}".
- Neem bedragen en de datum precies over van de bon. Verzin niets: wat je niet kunt lezen laat je leeg.`;

// Leest de foto en geeft { ok, velden } of { ok: false, fout } terug
async function lees(buf, type) {
  if (!aan()) return { ok: false, fout: 'Bon scannen staat niet aan: de sleutel voor de AI ontbreekt op de server (ANTHROPIC_API_KEY in /etc/intivo.env).' };
  if (!TYPES.includes(type)) return { ok: false, fout: 'Kies een foto (jpg, png of webp).' };
  let r;
  try {
    r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', ...(NIEUW ? { 'anthropic-beta': 'server-side-fallback-2026-07-01' } : {}) },
      body: JSON.stringify({
        model: MODEL, max_tokens: 16000, ...(NIEUW ? { fallbacks: 'default' } : {}),
        output_config: { ...(NIEUW ? { effort: 'low' } : {}), format: { type: 'json_schema', schema: schema() } },
        messages: [{ role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: type, data: buf.toString('base64') } }, { type: 'text', text: OPDRACHT }] }],
      }),
      signal: AbortSignal.timeout(120000),
    });
  } catch (e) { return { ok: false, fout: 'De AI is niet bereikbaar. Probeer het later nog eens of vul de bon zelf in.' }; }
  let j = null;
  try { j = await r.json(); } catch (e) { j = null; }
  if (!r.ok || !j) { console.error('Bon scannen mislukt:', r.status, j && j.error ? j.error.type + ': ' + j.error.message : ''); return { ok: false, fout: r.status === 429 ? 'De AI is even te druk. Probeer het over een minuut nog eens.' : 'Het lezen van de bon is mislukt. Vul hem zelf in.' }; }
  if (j.usage) console.log(`Bon gescand (${j.model}): ${j.usage.input_tokens} in, ${j.usage.output_tokens} uit`);
  if (j.stop_reason === 'refusal') return { ok: false, fout: 'De AI wilde deze foto niet lezen. Vul de bon zelf in.' };
  if (j.stop_reason === 'max_tokens') return { ok: false, fout: 'Het antwoord van de AI was onvolledig. Probeer het nog eens.' };
  const tekst = (j.content || []).find((b) => b.type === 'text');
  let o;
  try { o = JSON.parse(tekst ? tekst.text : ''); } catch (e) { return { ok: false, fout: 'Het antwoord van de AI was niet te lezen. Probeer het nog eens.' }; }
  return { ok: true, velden: schoon(o) };
}

// Alleen geldige waarden doorgeven aan het formulier
function schoon(o) {
  const str = (s, max) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, max);
  const komma = (n) => (Number.isFinite(n) && n > 0 && n < 1e7 ? n.toFixed(2).replace('.', ',') : '');
  const regels = (Array.isArray(o.regels) ? o.regels : []).slice(0, 12)
    .map((r) => ({ b: komma(Number(r.bedrag_incl)), t: B.TARIEVEN.some((t) => t.code === r.tarief) ? r.tarief : '21', c: B.catBestaat(r.categorie, 'kosten') ? r.categorie : B.OVERIG, o: str(r.omschrijving, 120) }))
    .filter((r) => r.b);
  const totaal = Number(o.totaal_incl), som = regels.reduce((s, r) => s + Number(r.b.replace(',', '.')), 0);
  const opm = [str(o.opmerking, 300)];
  if (Number.isFinite(totaal) && totaal > 0 && regels.length && Math.abs(som - totaal) > 0.02) opm.push(`De regels (€ ${som.toFixed(2).replace('.', ',')}) wijken af van het totaal op de bon (€ ${totaal.toFixed(2).replace('.', ',')}).`);
  return {
    leesbaar: o.leesbaar !== false, relatie: str(o.leverancier, 120), datum: /^\d{4}-\d{2}-\d{2}$/.test(o.datum || '') ? o.datum : '',
    factuurnr: str(o.bonnummer, 60), omschrijving: str(o.omschrijving, 300), regels, opmerking: opm.filter(Boolean).join(' '),
  };
}

module.exports = { aan, lees, TYPES };
