'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { db, init, controleerWachtwoord, zetWachtwoord } = require('./db');
const v = require('./views');
const taalEn = require('./taal-en');
const U = require('./uren');
const BH = require('./boekhouding');
const CT = require('./contract');
const DOCS = require('./docs');
const boekViews = require('./boek-views');
const mail = require('./mail');
const agenda = require('./agenda');
const TL = require('./tijdlijn');
const PV = require('./prijsvoorstellen');
const SCAN = require('./bonscan');
const PDF = require('./pdf');
const tlViews = require('./tijdlijn-views');
const REL = require('./relaties');
const relViews = require('./relatie-views');
const KVK = require('./kvk');
const TD = require('./todo');
const tdViews = require('./todo-views');
const BST = require('./bestanden');
const bstViews = require('./bestand-views');

// Wachtwoord wijzigen: node server.js zet-wachtwoord <naam> <nieuw wachtwoord>
if (process.argv[2] === 'zet-wachtwoord') {
  zetWachtwoord(process.argv[3], process.argv[4]);
  console.log('Wachtwoord gewijzigd voor ' + process.argv[3]);
  process.exit(0);
}
// Idee uit een bestand toevoegen (zonder het bestand zelf in het platform te zetten): node server.js idee-toevoegen <bestand.json>
if (process.argv[2] === 'idee-toevoegen') {
  init();
  const o = JSON.parse(fs.readFileSync(process.argv[3], 'utf8'));
  const gebruiker = db.prepare('SELECT id FROM users WHERE naam = ? COLLATE NOCASE').get(o.eigenaar || 'Menno');
  if (!gebruiker) { console.error('Onbekende eigenaar: ' + o.eigenaar); process.exit(1); }
  const nu = Date.now();
  const id = db.prepare('INSERT INTO ideas (bedrijf,titel,samenvatting,fase,probleem,doelgroep,verdienmodel,volgende_stap,eigenaar_id,aangemaakt,gewijzigd) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
    .run(['Intivo', 'Wijntje'].includes(o.bedrijf) ? o.bedrijf : 'Intivo', String(o.titel).slice(0, 200), o.samenvatting || '', ['Nieuw', 'Gestart', 'Geparkeerd'].includes(o.fase) ? o.fase : 'Nieuw', o.probleem || '', o.doelgroep || '', o.verdienmodel || '', o.volgende_stap || '', gebruiker.id, nu, nu).lastInsertRowid;
  (o.notities || []).forEach((tekst, i) => db.prepare("INSERT INTO notes (soort,ref_id,user_id,tekst,aangemaakt) VALUES ('idea',?,?,?,?)").run(id, gebruiker.id, String(tekst), nu + i));
  console.log(`Idee toegevoegd (nummer ${id}) met ${(o.notities || []).length} notities.`);
  process.exit(0);
}
init();
REL.migreer();
REL.projectenNaarDeals();
// Klanten en deals uit een bestand (niet in git): node server.js deals-seed <bestand.json> [eigenaar]
if (process.argv[2] === 'deals-seed') {
  try { const r = REL.seed(JSON.parse(fs.readFileSync(process.argv[3], 'utf8')), process.argv[4]); console.log(`Deals: ${r.nieuw} toegevoegd, ${r.bestond} bestonden al.`); } catch (e) { console.error('Mislukt: ' + e.message); process.exit(1); }
  process.exit(0);
}
// To-do-punten uit een bestand (niet in git): node server.js todo-seed <bestand.json>
if (process.argv[2] === 'todo-seed') {
  try { const r = TD.seed(JSON.parse(fs.readFileSync(process.argv[3], 'utf8'))); console.log(`To-do: ${r.nieuw} toegevoegd, ${r.bestond} bestonden al.`); } catch (e) { console.error('Mislukt: ' + e.message); process.exit(1); }
  process.exit(0);
}

const PORT = Number(process.env.PORT) || 3100;
const HOST = process.env.HOST || '127.0.0.1';
const PUBLIC = path.join(__dirname, 'public');
// Demo's die alleen na inloggen te zien zijn. De bestanden staan in de datamap (niet in git) en worden op de server gezet.
const DEMODIR = path.join(process.env.INTIVO_DATA || path.join(__dirname, 'data'), 'demo');
const BONNEN = path.join(process.env.INTIVO_DATA || path.join(__dirname, 'data'), 'bonnen'); // bonnen en facturen bij boekingen (niet in git)
// Salesdecks per branche (pdf en gespreksnotities), niet in git
const SALESDIR = path.join(process.env.INTIVO_DATA || path.join(__dirname, 'data'), 'salesdecks');
const SALESDECKS = [
  { sleutel: 'facilitaire-diensten', naam: 'Facilitaire diensten', tekst: 'Schoonmaak en andere facilitaire dienstverlening: planning, medewerkers, klantportaal en marge.' },
  { sleutel: 'flex-en-detachering', naam: 'Flex en detachering', tekst: 'Uitzend- en detacheringsbureaus: bezetting, documenten, uren van opdrachtgevers en marge.' },
  { sleutel: 'bouw-en-groenvoorziening', naam: 'Bouw en groenvoorziening', tekst: 'Bouw en hoveniers: projecten tegenover begroting, meerwerk, bouwplaats-app en klantportaal.' },
  { sleutel: 'vakantieverhuur', naam: 'Vakantieverhuur', tekst: 'Beheer van vakantiewoningen: boekingen over alle kanalen, eigenaarsportaal en schoonmaak.' },
];
const DEMOS = {
  skillmatrix: { naam: 'Skill matrix', bestand: 'skillmatrix.html', css: 'header,.banner,footer{display:none!important}.shell{padding-top:0}', tabs: { start: 'Start', zoek: 'Zoeken', plan: 'Plannen', dag: 'Dagplanning', dek: 'Dekking', over: 'Overzicht' }, rollen: {} },
  workforce: { naam: 'Flexstand', bestand: 'workforce.html', tabs: { dash: 'Dashboard', mens: 'Medewerkers', klant: 'Klanten en projecten', docs: 'Documenten en compliance', plan: 'Planning', oper: 'Wagenparkbeheer', fin: 'Finance', mail: 'Mail', rapp: 'Rapportage en analyse', beheer: 'Instellingen en beheer', mijn: 'Mijn werk', teken: 'Contracten (klant)' }, rollen: { admin: 'Manager', beheer: 'Administratie', mw: 'Medewerker', acc: 'Accountant', klant: 'Klant' }, css: 'footer{display:none!important}header{position:static!important}' },
  // R. Cassa intern draait sinds 15-12 op intern.ralphcassa.com (eigen service, zie R. Cassa/8 Platform intern); hier blijft alleen de sleutel voor feedback en tijdlijn
  rcassa: { naam: 'R. Cassa intern', live: true, verhuisd: 'https://intern.ralphcassa.com', bestand: 'rcassa.html', knop: 'aside button.nav.on', rolKnop: '#modeSeg button.on', alleenRol: ['portal', 'app'], tabs: { dash: 'Dashboard', plan: 'Planning', bus: 'Voertuigplanning', inbox: 'Berichten', taken: 'Taken', pa: 'Assistent', klant: 'Klanten', opdr: 'Opdrachten', kaart2: 'Locaties', team: 'Medewerkers', verlof: 'Verlof', chk: 'Checklists', werk: 'Werkorders', uren: 'Uren en marge', zones: 'Wie deed wat', fin: 'Offertes en facturen', fact: 'Factuurontwerp', inkoop: 'Inkoop en mail', sal: 'Salaris', bk: 'Boekhouding', rap: 'Rapporten', mid: 'Middelen', stock: 'Voorraad', rollen: 'Rollen en rechten', inst: 'Instellingen' }, rollen: { office: 'Kantoor', portal: 'Klantportaal', app: 'Medewerker-app' }, css: '' },
  // standaard schoonmaakdemo voor prospects, op 14-12 gemaakt uit de R. Cassa-demo (bron: Intivo/4 Website en platform/Demo's/Schoonmaakplatform)
  schoonmaak: { naam: 'Schoonmaakplatform', bestand: 'schoonmaak.html', knop: 'aside button.nav.on', rolKnop: '#modeSeg button.on', alleenRol: ['portal', 'app'], tabs: { dash: 'Dashboard', plan: 'Planning', bus: 'Voertuigplanning', inbox: 'Berichten', taken: 'Taken', pa: 'Assistent', klant: 'Klanten', opdr: 'Opdrachten', kaart2: 'Locaties', team: 'Medewerkers', verlof: 'Verlof', chk: 'Checklists', werk: 'Werkorders', uren: 'Uren en marge', zones: 'Wie deed wat', fin: 'Offertes en facturen', fact: 'Factuurontwerp', inkoop: 'Inkoop en mail', sal: 'Salaris', bk: 'Boekhouding', rap: 'Rapporten', mid: 'Middelen', stock: 'Voorraad', rollen: 'Rollen en rechten', inst: 'Instellingen' }, rollen: { office: 'Kantoor', portal: 'Klantportaal', app: 'Medewerker-app' }, css: '' },
};
const DEMO_SLEUTELS = Object.keys(DEMOS).join('|');
// Meldt het scherm waar je in de demo op staat aan het platform, zodat feedback daar automatisch aan gekoppeld wordt
const onderdeelScript = (d) => `<script>(function(){var T=${JSON.stringify(d.tabs)},R=${JSON.stringify(d.rollen)},K=${JSON.stringify(d.knop || '#tabs button.on,#zij button.on')},RK=${JSON.stringify(d.rolKnop || '')},AR=${JSON.stringify(d.alleenRol || [])},laatste='';function lees(){var b=document.querySelector(K);var m=b&&(b.getAttribute('onclick')||'').match(/\\('([a-z0-9]+)'\\)/);var naam=m&&T[m[1]]?T[m[1]]:(b?b.textContent.trim():'');var r=document.querySelector('select.rol');if(r&&R[r.value])naam=R[r.value]+' · '+naam;var k=RK&&document.querySelector(RK);if(k&&R[k.dataset.m])naam=AR.indexOf(k.dataset.m)>=0?R[k.dataset.m]:R[k.dataset.m]+' · '+naam;if(naam&&naam!==laatste){laatste=naam;try{parent.postMessage({intivoOnderdeel:naam},location.origin)}catch(e){}}}new MutationObserver(lees).observe(document.body,{childList:true,subtree:true});lees()})()</script>`;
// Tijdlijn: demo's en salesdecks die aan een project gekoppeld kunnen worden (demo_feedback.demo = deze sleutel)
const demoNamen = () => ({ ...Object.fromEntries(Object.entries(DEMOS).map(([k, d]) => [k, d.naam])), ...Object.fromEntries(SALESDECKS.map((d) => ['deck-' + d.sleutel, 'salesdeck ' + d.naam])) });
const alleDemos = () => { const k = TL.koppelingen(); return Object.entries(demoNamen()).map(([sleutel, naam]) => ({ sleutel, naam, projectId: k[sleutel] ? k[sleutel].project_id : null, projectNaam: k[sleutel] ? k[sleutel].naam : '' })); };
const kiesDemo = (d) => (Object.keys(demoNamen()).includes(d) ? d : '');
// Standaardkoppeling (alleen als de demo nog bij geen enkel project hoort). Nieuwe demo's koppel je op de projectpagina onder "Gekoppelde demo's".
// Klant bij een prijsvoorstel: eerst die van het gekoppelde project, anders op naam (ook korte naam), anders een nieuwe
function voorstelRelatie(p, klant) {
  const pr = p.project ? TL.vindProject(p.project) : null;
  const rid = pr ? (q1('SELECT relatie_id FROM projects WHERE id = ?', pr.id) || {}).relatie_id : null;
  return (rid && REL.vind(rid)) || REL.vindOfMaak(klant, 'Intivo');
}
const STANDAARD_KOPPELING = [['skillmatrix', 'Skill matrix Intersnack'], ['workforce', 'Flexstand'], ['rcassa', 'R. Cassa platform']];

// Tijdlijn-opdrachten voor de opdrachtregel (zie README):
//   node server.js demo-versie <demo> "<omschrijving van de wijziging>" [--toch]
//   node server.js tijdlijn-toevoegen <bestand.json of json-tekst>
//   node server.js tijdlijn-seed          (geschiedenis tot nu toe, veilig om vaker te draaien)
//   node server.js ideeen-seed            (nieuwe ideeën, veilig om vaker te draaien)
if (process.argv[2] === 'demo-versie') {
  try {
    if (!process.argv[3] || !process.argv[4]) throw new Error('Gebruik: node server.js demo-versie <demo> "<omschrijving van de wijziging>"');
    const r = TL.logDemoVersie(DEMOS, DEMODIR, process.argv[3], process.argv[4], process.argv.includes('--toch'));
    console.log(r.aangevuld ? `Omschrijving toegevoegd aan demoversie ${r.versie}.` : `Demoversie ${r.versie} gelogd.`);
  } catch (e) { console.error(e.message); process.exit(1); }
  process.exit(0);
}
if (process.argv[2] === 'tijdlijn-toevoegen') {
  try {
    const bron = process.argv[3] || '';
    const r = TL.voegToeUitJson(JSON.parse(fs.existsSync(bron) ? fs.readFileSync(bron, 'utf8') : bron));
    console.log(`Tijdlijn: ${r.nieuw} toegevoegd, ${r.bestond} bestonden al${r.overgeslagen.length ? ', project niet gevonden: ' + r.overgeslagen.join(', ') : ''}.`);
  } catch (e) { console.error('Mislukt: ' + e.message); process.exit(1); }
  process.exit(0);
}
if (process.argv[2] === 'tijdlijn-seed') { require('./seed-tijdlijn').draai({ DEMOS, DEMODIR, STANDAARD_KOPPELING }); process.exit(0); }
if (process.argv[2] === 'ideeen-seed') { require('./seed-ideeen').draai(); process.exit(0); }
const DEMO_PAD = new RegExp('^/intern/(' + DEMO_SLEUTELS + ')(/|$)');
const TYPES = { '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };
const BEDRIJVEN = ['Intivo', 'Wijntje'];
const FASEN = ['Nieuw', 'Gestart', 'Geparkeerd'];
const STATUSSEN = ['Verkennen', 'Lopend', 'Wacht op klant', 'Gepauzeerd', 'Afgerond'];

const q = (sql, ...a) => db.prepare(sql).all(...a);
const q1 = (sql, ...a) => db.prepare(sql).get(...a);
const run = (sql, ...a) => db.prepare(sql).run(...a);

function cookies(req) {
  const uit = {};
  for (const stuk of (req.headers.cookie || '').split(';')) {
    const i = stuk.indexOf('=');
    if (i > 0) uit[stuk.slice(0, i).trim()] = decodeURIComponent(stuk.slice(i + 1).trim());
  }
  return uit;
}
function leesBody(req) {
  return new Promise((ok, fout) => {
    let s = '';
    req.on('data', (d) => { s += d; if (s.length > 200000) { fout(new Error('te groot')); req.destroy(); } });
    req.on('end', () => ok(Object.fromEntries(new URLSearchParams(s))));
    req.on('error', fout);
  });
}
function stuur(res, status, body, headers = {}) {
  res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin', 'X-Frame-Options': 'DENY', 'X-Robots-Tag': 'noindex', ...(SECURE ? { 'Strict-Transport-Security': 'max-age=31536000' } : {}), ...headers });
  res.end(body);
}
const naar = (res, url, headers = {}) => { res.writeHead(303, { Location: url, ...headers }); res.end(); };
const SECURE = process.env.SECURE === '1'; // achter https (productie)
const TRUST_PROXY = process.env.TRUST_PROXY === '1'; // achter Caddy: echt IP uit X-Forwarded-For
const sessieCookie = (token, secs) => `sessie=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${secs}${SECURE ? '; Secure' : ''}`;
const clientIp = (req) => (TRUST_PROXY && req.headers['x-forwarded-for'] ? String(req.headers['x-forwarded-for']).split(',')[0].trim() : req.socket.remoteAddress) || '';

const pogingen = new Map(); // eenvoudige rem tegen gokken op wachtwoorden
function teVeelPogingen(ip) {
  const nu = Date.now();
  const lijst = (pogingen.get(ip) || []).filter((t) => nu - t < 10 * 60 * 1000);
  pogingen.set(ip, lijst);
  return lijst.length >= 8;
}

function gebruiker(req) {
  const token = cookies(req).sessie;
  if (!token) return null;
  return q1('SELECT u.id, u.naam FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ? AND s.verloopt > ?', token, Date.now()) || null;
}

const schoon = (s, max = 4000) => String(s ?? '').trim().slice(0, max);
const kies = (waarde, opties, standaard) => (opties.includes(waarde) ? waarde : standaard);
// Terug naar een pagina in het platform (alleen eigen adressen onder /intern)
const terugNaar = (x, standaard) => (/^\/intern(?:[/?#]|$)/.test(String(x || '')) && !/[\\\s]|\/\//.test(String(x)) ? String(x) : standaard);


// ---- Contactformulier van de website (intivo.nl) -> opslaan + mail naar info@intivo.nl
const TOEGESTANE_ORIGINS = ['https://intivo.nl', 'http://intivo.nl', 'https://www.intivo.nl', 'http://www.intivo.nl', 'https://mennovdlinde.github.io',
  ...String(process.env.EXTRA_ORIGINS || '').split(',').map((x) => x.trim()).filter(Boolean)];
const aanvraagPogingen = new Map();
const json = (res, status, obj, headers = {}) => { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers }); res.end(JSON.stringify(obj)); };
const geldigeMail = (m) => /^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]{2,}$/.test(m) && m.length <= 200;

async function aanvraag(req, res) {
  const origin = req.headers.origin || '';
  const cors = TOEGESTANE_ORIGINS.includes(origin) ? { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' } : {};
  if (req.method === 'OPTIONS') { res.writeHead(204, { ...cors, 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '600' }); return res.end(); }
  if (req.method !== 'POST') return json(res, 405, { ok: false, fout: 'Niet toegestaan.' }, cors);
  if (!cors['Access-Control-Allow-Origin']) return json(res, 403, { ok: false, fout: 'Niet toegestaan.' });

  const ip = clientIp(req);
  const nu = Date.now();
  const lijst = (aanvraagPogingen.get(ip) || []).filter((t) => nu - t < 60 * 60 * 1000);
  if (lijst.length >= 5) return json(res, 429, { ok: false, fout: 'Te veel aanvragen vanaf dit adres. Probeer het later opnieuw of mail naar info@intivo.nl.' }, cors);

  const f = await leesBody(req);
  if (schoon(f.website)) return json(res, 200, { ok: true }, cors); // verborgen veld ingevuld: een bot, stil negeren
  const sinds = nu - Number(f.ts);
  if (!(sinds > 2500 && sinds < 24 * 3600 * 1000)) return json(res, 400, { ok: false, fout: 'Het versturen duurde te kort of de pagina was te lang open. Probeer het opnieuw.' }, cors);

  const bedrijf = schoon(f.bedrijf, 200), naam = schoon(f.naam, 200), email = schoon(f.mail, 200), tel = schoon(f.tel, 50), bericht = schoon(f.bericht, 3000);
  if (!bedrijf || !naam) return json(res, 400, { ok: false, fout: 'Vul uw bedrijfsnaam en naam in.' }, cors);
  if (!geldigeMail(email)) return json(res, 400, { ok: false, fout: 'Dit e-mailadres lijkt niet te kloppen.' }, cors);

  lijst.push(nu); aanvraagPogingen.set(ip, lijst);
  const id = run('INSERT INTO aanvragen (bedrijf,naam,mail,tel,bericht,aangemaakt) VALUES (?,?,?,?,?,?)', bedrijf, naam, email, tel, bericht, nu).lastInsertRowid;
  json(res, 200, { ok: true }, cors); // bewaard: de bezoeker hoeft niet op de mail te wachten
  push.naarIedereen({ titel: 'Nieuwe aanvraag via de website', tekst: bedrijf + ' · ' + naam, url: '/intern/aanvragen', tag: 'aanvraag-' + id }).catch(pushFout);

  const tekst = ['Nieuwe aanvraag via intivo.nl', '', `Bedrijfsnaam: ${bedrijf}`, `Contactpersoon: ${naam}`, `E-mailadres: ${email}`, `Telefoonnummer: ${tel || '-'}`, '', 'Bericht:', bericht || '-', '', 'Deze aanvraag staat ook in het interne platform onder Aanvragen.'].join('\n');
  if (!mail.ingesteld()) { run("UPDATE aanvragen SET mail_status = 'niet ingesteld' WHERE id = ?", id); return; }
  mail.verstuur({ onderwerp: `Aanvraag via website: ${bedrijf}`, tekst, replyTo: email })
    .then(() => run("UPDATE aanvragen SET mail_status = 'ok' WHERE id = ?", id))
    .catch((e) => { console.error('Mail aanvraag ' + id + ' mislukt:', e.message); run("UPDATE aanvragen SET mail_status = 'mislukt' WHERE id = ?", id); });
}

// ---- Offerteformulier van ralphcassa.com (Caddy stuurt /api/aanvraag van dat domein door naar /api/rcassa-aanvraag)
// Eerst bewaren in data/rcassa-aanvragen.jsonl (gaat nooit verloren), dan mail naar R. Cassa (RCASSA_MAIL, standaard info@ralphcassa.com).
const RCASSA_ORIGINS = ['https://ralphcassa.com', 'https://www.ralphcassa.com', 'https://mennovdlinde.github.io', ...String(process.env.RCASSA_ORIGINS || '').split(',').map((x) => x.trim()).filter(Boolean)];
const RCASSA_DIENST = { vve: 'VvE en portiek', kantoor: 'Kantoren en praktijken', horeca: 'Horeca schoonmaak', glas: 'Glasbewassing', deepclean: 'Sanitair en deepclean', terras: 'Terrasopbouw', onderhoud: 'Klein technisch onderhoud', graffiti: 'Graffiti verwijderen', events: 'Evenementen', anders: 'Iets anders' };
const rcassaPogingen = new Map();
async function rcassaAanvraag(req, res) {
  const origin = req.headers.origin || '';
  // het formulier kan vanaf ralphcassa.com (via Caddy) of vanaf GitHub Pages rechtstreeks naar intern.intivo.nl posten
  const cors = RCASSA_ORIGINS.includes(origin) ? { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' } : {};
  if (req.method === 'OPTIONS') { res.writeHead(204, { ...cors, 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '600' }); return res.end(); }
  const jsonC = (st, obj) => json(res, st, obj, cors);
  if (req.method !== 'POST') return jsonC(405, { ok: false, fout: 'Niet toegestaan.' });
  if (origin && !cors['Access-Control-Allow-Origin']) return jsonC(403, { ok: false, fout: 'Niet toegestaan.' });
  const ip = clientIp(req), nu = Date.now();
  const lijst = (rcassaPogingen.get(ip) || []).filter((t) => nu - t < 60 * 60 * 1000);
  if (lijst.length >= 5) return jsonC(429, { ok: false, fout: 'Te veel aanvragen vanaf dit adres.' });
  const f = await leesBody(req);
  if (schoon(f.website)) return jsonC(200, { ok: true }); // verborgen veld ingevuld: een bot
  const sinds = nu - Number(f.ts);
  if (!(sinds > 2500 && sinds < 24 * 3600 * 1000)) return jsonC(400, { ok: false, fout: 'Het versturen ging te snel of de pagina stond te lang open.' });
  const a = { tijd: new Date(nu).toISOString(), naam: schoon(f.naam, 200), bedrijf: schoon(f.bedrijf, 200), mail: schoon(f.mail, 200), tel: schoon(f.tel, 50), dienst: RCASSA_DIENST[f.dienst] || 'Onbekend', bericht: schoon(f.bericht, 3000), taal: f.taal === 'en' ? 'en' : 'nl' };
  if (!a.naam) return jsonC(400, { ok: false, fout: 'Vul uw naam in.' });
  if (!geldigeMail(a.mail)) return jsonC(400, { ok: false, fout: 'Dit e-mailadres lijkt niet te kloppen.' });
  lijst.push(nu); rcassaPogingen.set(ip, lijst);
  const bestand = path.join(process.env.INTIVO_DATA || path.join(__dirname, 'data'), 'rcassa-aanvragen.jsonl');
  try { fs.appendFileSync(bestand, JSON.stringify(a) + '\n', { mode: 0o600 }); } catch (e) { console.error('R. Cassa aanvraag bewaren mislukt:', e.message); return jsonC(500, { ok: false, fout: 'Er ging iets mis.' }); }
  jsonC(200, { ok: true });
  const tekst = ['Nieuwe aanvraag via ralphcassa.com', '', `Naam: ${a.naam}`, `Bedrijf of VvE: ${a.bedrijf || '-'}`, `E-mailadres: ${a.mail}`, `Telefoon: ${a.tel || '-'}`, `Dienst: ${a.dienst}`, `Taal: ${a.taal === 'en' ? 'Engels' : 'Nederlands'}`, '', 'Vraag:', a.bericht || '-', '', 'Beantwoorden kan direct op deze mail.'].join('\n');
  if (!mail.ingesteld()) return console.error('R. Cassa aanvraag bewaard, maar SMTP is niet ingesteld.');
  mail.verstuur({ onderwerp: `Aanvraag via website: ${a.bedrijf || a.naam} (${a.dienst})`, tekst, replyTo: a.mail, aan: process.env.RCASSA_MAIL || 'info@ralphcassa.com', afzender: 'Website R. Cassa' })
    .then(() => console.log('R. Cassa aanvraag gemaild:', a.tijd))
    .catch((e) => console.error('Mail R. Cassa aanvraag mislukt (wel bewaard in rcassa-aanvragen.jsonl):', e.message));
}

// Geheime link voor het agenda-abonnement (Google/Apple kunnen niet inloggen). Wordt bij het eerste gebruik aangemaakt.
function agendaToken() {
  let r = q1("SELECT waarde FROM instellingen WHERE sleutel = 'agenda_token'");
  if (!r) { run("INSERT INTO instellingen (sleutel, waarde) VALUES ('agenda_token', ?)", crypto.randomBytes(24).toString('hex')); r = q1("SELECT waarde FROM instellingen WHERE sleutel = 'agenda_token'"); }
  return r.waarde;
}
// Voor wie is een afspraak? Leeg = voor allebei, anders de gekozen gebruikers (komma-gescheiden id's).
const doetMee = (a, uid) => { const d = String(a.deelnemers || '').split(',').filter(Boolean).map(Number); return !d.length || d.includes(uid); };
function leesDeelnemers(f, gebruikers) { const g = gebruikers.filter((u) => f['deel_' + u.id] === '1').map((u) => u.id); return { n: g.length, tekst: g.length === 0 || g.length === gebruikers.length ? '' : g.join(',') }; }
function agendaFeed(req, res, token) {
  const echt = Buffer.from(agendaToken()), kandidaat = Buffer.from(token);
  if (echt.length !== kandidaat.length || !crypto.timingSafeEqual(echt, kandidaat)) return stuur(res, 404, 'Niet gevonden');
  const voor = Number(new URL(req.url, 'http://x').searchParams.get('voor')) || 0; // eigen link: alleen afspraken waar je bij hoort
  const rijen = q('SELECT * FROM afspraken ORDER BY datum, begin').filter((a) => !voor || doetMee(a, voor));
  const basis = `${SECURE ? 'https' : 'http'}://${req.headers.host || 'localhost'}`;
  for (const d of REL.deals("d.status = 'open' AND d.stap != '' AND d.stap_datum != ''").filter((x) => !voor || !x.eigenaar_id || x.eigenaar_id === voor)) {
    rijen.push({ uid: `deal-${d.id}-${d.stap_datum}`, gewijzigd: d.gewijzigd, datum: d.stap_datum, begin: '', eind: '', titel: `Deal: ${d.stap} (${d.klant})`, locatie: '', notities: `${d.titel}\n${basis}/intern/deals/${d.id}`, bedrijf: d.bedrijf });
  }
  const body = agenda.maakIcs(rijen);
  res.writeHead(200, { 'Content-Type': 'text/calendar; charset=utf-8', 'Cache-Control': 'no-cache', 'X-Robots-Tag': 'noindex', 'X-Content-Type-Options': 'nosniff', ...(SECURE ? { 'Strict-Transport-Security': 'max-age=31536000' } : {}) });
  res.end(req.method === 'HEAD' ? '' : body);
}

// ---- Meldingen per mail (adres per gebruiker, ingesteld in het platform; staat dus niet in de code of in git)
const instelling = (k) => (q1('SELECT waarde FROM instellingen WHERE sleutel = ?', k) || {}).waarde || '';
const zetInstelling = (k, w) => (w ? run('INSERT INTO instellingen (sleutel, waarde) VALUES (?, ?) ON CONFLICT(sleutel) DO UPDATE SET waarde = excluded.waarde', k, w) : run('DELETE FROM instellingen WHERE sleutel = ?', k));
const meldAdres = (uid) => (instelling('meld_aan_' + uid) === '0' ? '' : instelling('meld_mail_' + uid));
const push = require('./push').maak({ q, q1, run, instelling, zetInstelling, badgeVoor: (uid) => { const u = q1('SELECT id, naam FROM users WHERE id = ?', uid); return u ? aandacht(u).filter((x) => x.niveau !== 'laag').length : 0; } });
const mailbox = require('./mailbox').maak({ push, instelling, zetInstelling });
const mailViews = require('./mail-views');
const mailLees = require('./mailbox').leesMultipart;
const agImp = require('./agenda-import').maak({ db, q, q1, run, instelling, zetInstelling, vandaag: agenda.vandaag });
const pushFout = (e) => console.error('Push mislukt:', e.message);
function meld(van, req, onderwerp, regels, pad) {
  push.naarAnderen(van.id, { titel: 'Intivo', tekst: onderwerp, url: pad, tag: pad }).catch(pushFout);
  if (!mail.ingesteld()) return;
  const basis = `${SECURE ? 'https' : 'http'}://${req.headers.host || 'localhost'}`;
  const tekst = [...regels, '', 'Bekijk het in het platform:', basis + pad, '', 'Meldingen aan of uit zetten kan onder Meldingen, rechtsboven in het platform.'].join('\n');
  for (const u of q('SELECT id, naam FROM users WHERE id != ?', van.id)) {
    const aan = meldAdres(u.id);
    if (aan) mail.verstuur({ onderwerp, tekst: `Hoi ${u.naam},\n\n` + tekst, aan, afzender: 'Intivo intern' }).catch((e) => console.error('Melding aan ' + u.naam + ' mislukt:', e.message));
  }
}
const kort = (s, n = 300) => { const x = String(s || '').trim(); return x.length > n ? x.slice(0, n) + '…' : x; };

const NOTE_SOORT = { idea: ['Bij een idee', '/intern/ideeen/'], project: ['Bij een project', '/intern/projecten/'], deal: ['Bij een deal', '/intern/deals/'], relatie: ['Bij een klant', '/intern/klanten/'] };
// "Wat vraagt aandacht": één lijst met wat nu actie nodig heeft, op volgorde van belang.
function aandacht(user) {
  const vandaag = agenda.vandaag(), morgen = U.plusDagen(vandaag, 1), over7 = U.plusDagen(vandaag, 7);
  const lijst = [];
  const gezienSleutel = 'gezien_' + user.id, gezien = Number(instelling(gezienSleutel)) || 0;
  const nieuweAanvragen = q("SELECT bedrijf, naam, aangemaakt FROM aanvragen WHERE status = 'Nieuw' ORDER BY aangemaakt");
  if (nieuweAanvragen.length) {
    const dagen = Math.floor((Date.now() - nieuweAanvragen[0].aangemaakt) / 864e5);
    lijst.push({ niveau: 'hoog', tekst: `${nieuweAanvragen.length} nieuwe ${nieuweAanvragen.length === 1 ? 'aanvraag' : 'aanvragen'} via de website`, sub: nieuweAanvragen.slice(0, 3).map((a) => a.bedrijf || a.naam).join(', ') + (dagen >= 1 ? ` · oudste wacht al ${dagen} ${dagen === 1 ? 'dag' : 'dagen'}` : ''), href: '/intern/aanvragen' });
  }
  for (const a of q('SELECT id, titel, datum, begin, deelnemers FROM afspraken WHERE datum IN (?, ?) ORDER BY datum, begin', vandaag, morgen).filter((x) => doetMee(x, user.id))) {
    lijst.push({ niveau: a.datum === vandaag ? 'hoog' : 'normaal', tekst: `${a.datum === vandaag ? 'Vandaag' : 'Morgen'}${a.begin ? ' ' + a.begin : ''}: ${a.titel}`, sub: 'Afspraak', href: `/intern/agenda/${a.id}/bewerken` });
  }
  for (const pr of q("SELECT id, naam, deadline FROM projects WHERE status != 'Afgerond' AND deadline != '' AND deadline <= ? ORDER BY deadline", over7)) {
    const d = Math.round((Date.parse(pr.deadline + 'T12:00:00Z') - Date.parse(vandaag + 'T12:00:00Z')) / 864e5);
    lijst.push({ niveau: d < 0 ? 'hoog' : 'normaal', tekst: `${pr.naam}: ${d < 0 ? `deadline ${-d} ${-d === 1 ? 'dag' : 'dagen'} verstreken` : d === 0 ? 'deadline is vandaag' : `deadline over ${d} ${d === 1 ? 'dag' : 'dagen'}`}`, sub: 'Project', href: '/intern/projecten/' + pr.id });
  }
  // To-do-punten met een datum van vandaag of eerder
  const todoNu = TD.lijst(`${TD.voorWie(user.id)[0]} AND t.datum != '' AND t.datum <= ?`, user.id, vandaag);
  if (todoNu.length <= 2) for (const t of todoNu) lijst.push({ niveau: t.datum < vandaag ? 'hoog' : 'normaal', tekst: `${t.datum < vandaag ? 'To-do over datum' : 'To-do vandaag'}: ${kort(t.tekst, 90)}`, sub: t.klant ? 'To-do · ' + t.klant : 'To-do', href: '/intern/todo' });
  else lijst.push({ niveau: todoNu.some((t) => t.datum < vandaag) ? 'hoog' : 'normaal', tekst: `${todoNu.length} to-do-punten voor vandaag${todoNu.some((t) => t.datum < vandaag) ? ' of eerder' : ''}`, sub: kort(todoNu.map((t) => t.tekst).join(' · '), 140), href: '/intern/todo' });
  // Klaargezette maandfacturen die nog in concept staan
  const conceptMaand = q("SELECT id, klant, titel FROM documenten WHERE soort = 'factuur' AND status = 'concept' AND json_extract(data, '$.periode') IS NOT NULL ORDER BY aangemaakt");
  if (conceptMaand.length) lijst.push({ niveau: 'normaal', tekst: `${conceptMaand.length} ${conceptMaand.length === 1 ? 'maandfactuur staat' : 'maandfacturen staan'} klaar om te controleren en te versturen`, sub: conceptMaand.slice(0, 3).map((x) => x.klant).join(', '), href: conceptMaand.length === 1 ? '/intern/documenten/' + conceptMaand[0].id : '/intern/documenten?groep=Financieel' });
  // Deals van jou (of zonder eigenaar) zonder volgende stap, met een verlopen stap of een stap voor vandaag
  for (const d of REL.deals("d.status = 'open' AND (d.eigenaar_id = ? OR d.eigenaar_id IS NULL) AND (d.stap = '' OR d.stap_datum <= ?)", user.id, vandaag).slice(0, 6)) {
    const st = relViews.stapStatus(d, vandaag);
    lijst.push({ niveau: st.k === 'laat' ? 'hoog' : 'normaal', tekst: `${d.titel} (${d.klant}): ${st.k === 'laat' && !d.stap ? 'geen volgende stap' : st.k === 'laat' ? 'volgende stap verlopen' : 'vandaag'}`, sub: d.stap ? 'Deal · ' + d.stap : 'Deal · plan een volgende stap', href: '/intern/deals/' + d.id });
  }
  if (gezien) {
    for (const n of q("SELECT n.soort, n.ref_id, n.tekst, u.naam FROM notes n JOIN users u ON u.id = n.user_id WHERE n.user_id != ? AND n.aangemaakt > ? ORDER BY n.aangemaakt DESC LIMIT 5", user.id, gezien)) {
      lijst.push({ niveau: 'normaal', tekst: `Nieuwe reactie van ${n.naam}: ${kort(n.tekst, 90)}`, sub: NOTE_SOORT[n.soort] ? NOTE_SOORT[n.soort][0] : 'Bij een project', href: (NOTE_SOORT[n.soort] ? NOTE_SOORT[n.soort][1] : '/intern/projecten/') + n.ref_id });
    }
    for (const i of q('SELECT i.id, i.titel, u.naam FROM ideas i JOIN users u ON u.id = i.eigenaar_id WHERE i.eigenaar_id != ? AND i.aangemaakt > ? ORDER BY i.aangemaakt DESC LIMIT 3', user.id, gezien)) lijst.push({ niveau: 'normaal', tekst: `Nieuw idee van ${i.naam}: ${i.titel}`, sub: 'Idee', href: '/intern/ideeen/' + i.id });
    for (const pr of q('SELECT p.id, p.naam, u.naam AS wie FROM projects p JOIN users u ON u.id = p.eigenaar_id WHERE p.eigenaar_id != ? AND p.aangemaakt > ? ORDER BY p.aangemaakt DESC LIMIT 3', user.id, gezien)) lijst.push({ niveau: 'normaal', tekst: `Nieuw project van ${pr.wie}: ${pr.naam}`, sub: 'Project', href: '/intern/projecten/' + pr.id });
  }
  if (mailbox.status.ongelezen > 0) lijst.push({ niveau: 'normaal', tekst: `${mailbox.status.ongelezen} ongelezen ${mailbox.status.ongelezen === 1 ? 'mail' : 'mails'} in info@intivo.nl`, sub: 'Mail', href: '/intern/mail' });
  const nuAms = new Date(new Date().toLocaleString('en-US', { timeZone: agenda.ZONE }));
  const werkdag = nuAms.getDay() >= 1 && nuAms.getDay() <= 5;
  const fb = q1("SELECT COUNT(*) AS n FROM demo_feedback WHERE parent_id IS NULL AND status = 'open' AND user_id != ?", user.id);
  if (fb && fb.n) lijst.push({ niveau: 'normaal', tekst: `${fb.n} ${fb.n === 1 ? 'opmerking' : 'opmerkingen'} van de ander wachten op afhandeling`, sub: 'Feedback', href: '/intern/alle-feedback' });
  const oud = q1("SELECT COUNT(*) AS n FROM boekingen WHERE soort = 'inkomst' AND betaald = 0 AND datum <= ?", U.plusDagen(vandaag, -30));
  if (oud && oud.n) lijst.push({ niveau: 'normaal', tekst: `${oud.n} ${oud.n === 1 ? 'factuur staat' : 'facturen staan'} al meer dan 30 dagen open`, sub: 'Boekhouding', href: '/intern/boekhouding?soort=inkomst' });
  const doelUren = Number(instelling('uren_doel_' + user.id)) || 0;
  if (doelUren && (nuAms.getDay() === 4 || nuAms.getDay() === 5) && nuAms.getHours() >= 12) {
    const st = U.maandag(vandaag), gew = (q1('SELECT COALESCE(SUM(minuten),0) AS m FROM uren WHERE user_id = ? AND datum >= ? AND datum <= ?', user.id, st, U.plusDagen(st, 6)) || {}).m || 0;
    if (gew < doelUren * 60) lijst.push({ niveau: 'normaal', tekst: `Je zit op ${U.tijd(gew)} van ${doelUren} uur deze week`, sub: 'Uren', href: '/intern/uren/week' });
  }
  if (werkdag && nuAms.getHours() >= 16 && !q1('SELECT 1 AS x FROM uren WHERE user_id = ? AND datum = ?', user.id, vandaag)) lijst.push({ niveau: 'normaal', tekst: 'Je hebt vandaag nog geen uren geschreven', sub: 'Uren', href: '/intern/uren' });
  if (!instelling('meld_mail_' + user.id)) lijst.push({ niveau: 'laag', tekst: 'Wil je een mail bij een nieuw idee of project?', sub: 'Vul je e-mailadres in onder Meldingen', href: '/intern/meldingen' });
  const w = { hoog: 0, normaal: 1, laag: 2 };
  return lijst.sort((a, b) => w[a.niveau] - w[b.niveau]);
}

const DOC_NAMEN = { menno: 'Menno van de Linde', cj: 'C.J. Kam' };
const docHand = (id) => { const h = {}; for (const r of q('SELECT * FROM doc_handtekeningen WHERE doc_id = ?', id)) h[r.partij] = { png: r.png, tijd: r.tijd, naam: r.naam, ip: r.ip, hash: r.hash }; return h; };
// Afdrukversie van een document; voor de pdf (file://) wijzen de plaatjes naar de map public
const docAfdruk = (d, data, hand, voorPdf = false) => {
  const doc = DOCS.rendeer(d, data, hand);
  const html = `<!doctype html><html lang="${data.taal}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${v.esc(data.titel)}</title><meta name="robots" content="noindex"><style>${v.contractCss}${v.docCss}</style></head><body class="afdruk"><main class="papier">${doc.html}</main></body></html>`;
  return voorPdf ? html.replace(/src="\/public\//g, `src="file://${PUBLIC}/`) : html;
};
const docPdf = async (id) => {
  const d = q1('SELECT * FROM documenten WHERE id = ?', Number(id) || 0);
  if (!d || !DOCS.SOORTEN[d.soort]) throw new Error('Document niet gevonden.');
  const data = JSON.parse(d.data);
  return { naam: String(data.titel || 'document').replace(/[\\/:*?"<>|]+/g, '-').slice(0, 120) + '.pdf', type: 'application/pdf', data: await PDF.maak(docAfdruk(d, data, docHand(d.id), true)) };
};
const pngOk = (png) => /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(png) && png.length <= 150000 && Buffer.from(png.slice(22), 'base64').subarray(0, 4).toString('latin1') === '\x89PNG';
const docStatusLabel = (d, h) => (d.status === 'ondertekend' ? { k: 'groen', t: 'ondertekend' } : d.status === 'definitief' ? { k: 'groen', t: 'definitief' } : d.status === 'verstuurd' ? { k: 'oranje', t: 'verstuurd, wacht op klant' } : (h.menno || h.cj) ? { k: 'oranje', t: 'door Intivo getekend' } : { k: 'grijs', t: 'concept' });
const bedrijfsgegevens = () => { let o = {}; try { o = JSON.parse(instelling('bedrijfsgegevens') || '{}'); } catch (e) { o = {}; } return Object.fromEntries(DOCS.BEDRIJF_VELDEN.map((x) => [x.key, String(o[x.key] ?? x.standaard ?? '')])); };
// Documentnummer per soort en per jaar: hoogste bestaande nummer + 1 (blijft kloppen als een concept wordt verwijderd)
const NR_VOORVOEGSEL = { platform: 'OVK-', rcassa: 'OVK-', offerte: '', factuur: '', creditnota: 'CN-', herinnering: 'HR-', opdrachtbevestiging: 'OB-', samenwerking: 'SO-', verwerkers: 'VW-' };
const volgnummer = (soort, jaar) => {
  const pre = soort in NR_VOORVOEGSEL ? NR_VOORVOEGSEL[soort] : 'DOC-';
  let max = 0;
  for (const x of q('SELECT data FROM documenten WHERE soort = ?', soort)) { let n = ''; try { n = String((JSON.parse(x.data).velden || {}).nummer || ''); } catch (e) { n = ''; } const mm = n.match(/^(.*?)(\d{4})-(\d+)$/); if (mm && mm[1] === pre && Number(mm[2]) === jaar) max = Math.max(max, Number(mm[3])); }
  return pre + jaar + '-' + String(max + 1).padStart(3, '0');
};

// Maandfactuur (concept) voor een gewonnen deal met een maandbedrag; jullie controleren en versturen hem zelf
function maakMaandfactuur(d, periode, userId) {
  const r = REL.vind(d.relatie_id);
  const vorige = q1("SELECT data FROM documenten WHERE relatie_id = ? ORDER BY gewijzigd DESC LIMIT 1", d.relatie_id);
  let taal = 'nl'; try { if (vorige && JSON.parse(vorige.data).taal === 'en') taal = 'en'; } catch (e) { /* standaard nl */ }
  const data = DOCS.maak('factuur', taal, r.naam, volgnummer('factuur', Number(DOCS.vandaag().slice(0, 4))), bedrijfsgegevens());
  REL.vulDocument(data, r, REL.hoofdContact(r.id), 'factuur');
  const maandTekst = REL.periodeNaam(periode, taal);
  data.titel = (taal === 'en' ? 'Invoice ' : 'Factuur ') + maandTekst;
  data.velden.referentie = d.titel;
  data.regels = [{ o: (taal === 'en' ? 'Monthly platform fee ' : 'Maandelijkse platformkosten ') + maandTekst + ' (' + d.titel + ')', aantal: '1', eenheid: taal === 'en' ? 'month' : 'maand', prijs: String(d.maand), soort: 'eenmalig', btw: '21' }];
  data.deal_id = d.id; data.periode = periode;
  const did = Number(run('INSERT INTO documenten (soort,titel,klant,data,relatie_id,aangemaakt,gewijzigd) VALUES (?,?,?,?,?,?,?)', 'factuur', data.titel, data.klant, JSON.stringify(data), r.id, Date.now(), Date.now()).lastInsertRowid);
  run('UPDATE deals SET gefactureerd_tot = CASE WHEN gefactureerd_tot < ? THEN ? ELSE gefactureerd_tot END WHERE id = ?', periode, periode, d.id);
  dealNotitie(d.id, userId || d.eigenaar_id, `Maandfactuur ${maandTekst} klaargezet (concept ${data.velden.nummer})`);
  return did;
}
// Eén keer per dag: concept-maandfacturen voor de deals waarvan de maand nog niet gefactureerd is
function maandfacturen() {
  const vandaag = agenda.vandaag();
  if (instelling('maandfacturen_dag') === vandaag) return;
  zetInstelling('maandfacturen_dag', vandaag);
  for (const d of REL.teFactureren(vandaag)) {
    try {
      const did = maakMaandfactuur(d, REL.periodeVan(vandaag), null);
      push.naarIedereen({ titel: 'Maandfactuur klaar om te controleren', tekst: `${d.klant}: ${REL.periodeNaam(REL.periodeVan(vandaag))}`, url: '/intern/documenten/' + did, tag: 'maandfactuur-' + did }).catch(pushFout);
    } catch (e) { console.error('Maandfactuur voor deal ' + d.id + ' mislukt:', e.message); }
  }
}

// ---- Deals bijwerken vanuit andere onderdelen (documenten)
const dealNotitie = (dealId, userId, tekst) => run("INSERT INTO notes (soort,ref_id,user_id,tekst,aangemaakt) VALUES ('deal',?,?,?,?)", dealId, userId || q1('SELECT MIN(id) AS id FROM users').id, tekst, Date.now());
// Deal gewonnen: status, klant wordt Klant, eventueel een project met een regel in de tijdlijn. Geeft het project-id terug.
function winDeal(d, { userId, project, notitie }) {
  const nu = Date.now();
  let pid = d.project_id;
  if (!pid && project) pid = Number(run('INSERT INTO projects (bedrijf,naam,klant,status,omschrijving,eigenaar_id,relatie_id,aangemaakt,gewijzigd) VALUES (?,?,?,?,?,?,?,?,?)', d.bedrijf, d.titel, d.klant, 'Lopend', d.omschrijving, d.eigenaar_id || userId || null, d.relatie_id, nu, nu).lastInsertRowid);
  run("UPDATE deals SET status = 'gewonnen', stap = '', stap_datum = '', project_id = ?, gesloten = ?, gewijzigd = ? WHERE id = ?", pid || null, nu, nu, d.id);
  if (pid) run("UPDATE projects SET status = 'Lopend', relatie_id = COALESCE(relatie_id, ?), gewijzigd = ? WHERE id = ? AND status = 'Verkennen'", d.relatie_id, nu, pid);
  run("UPDATE relaties SET soort = 'Klant', gewijzigd = ? WHERE id = ? AND soort IN ('Prospect', 'Oud-klant')", nu, d.relatie_id);
  dealNotitie(d.id, userId || d.eigenaar_id, (notitie || 'Deal gewonnen') + (d.stap ? ` (open stap was: ${d.stap})` : ''));
  if (pid) { try { TL.voegToe({ project_id: pid, soort: 'mijlpaal', titel: 'Deal gewonnen: ' + d.titel, tekst: [notitie || '', d.eenmalig ? 'Eenmalig € ' + d.eenmalig.toLocaleString('nl-NL') : '', d.maand ? '€ ' + d.maand.toLocaleString('nl-NL') + ' per maand' : ''].filter(Boolean).join('. '), bron: '/intern/deals/' + d.id, user_id: userId || null }); } catch (e) { console.error('Tijdlijn bijwerken mislukt:', e.message); } }
  return pid;
}
// Een offerte of contract is verstuurd of door de klant getekend: de deal schuift mee
function dealNaDocument(doc, data, wat, userId) {
  try {
    if (!REL.WIN_SOORTEN.includes(doc.soort)) return;
    const dl = REL.dealVoorDoc(doc, data);
    if (!dl) return;
    const nu = Date.now(), vandaag = agenda.vandaag(), titel = data.titel || 'document';
    if (wat === 'verstuurd') {
      const doel = REL.FASE_BIJ_VERSTUREN[doc.soort];
      if (REL.FASE_NAMEN.indexOf(doel) > REL.FASE_NAMEN.indexOf(dl.fase)) { run('UPDATE deals SET fase = ?, gewijzigd = ? WHERE id = ?', doel, nu, dl.id); dealNotitie(dl.id, userId, `Fase: ${dl.fase} → ${doel} (${titel} verstuurd)`); }
      else dealNotitie(dl.id, userId, `${titel} verstuurd ter ondertekening`);
      if (!dl.stap || !dl.stap_datum || dl.stap_datum <= vandaag) {
        if (dl.stap) dealNotitie(dl.id, userId, `Stap vervangen (was: ${dl.stap})`);
        run('UPDATE deals SET stap = ?, stap_datum = ?, gewijzigd = ? WHERE id = ?', `Reactie op ${doc.soort === 'offerte' ? 'de offerte' : titel} navragen`, U.plusDagen(vandaag, 5), nu, dl.id);
      }
    } else if (wat === 'ondertekend') {
      const t = DOCS.totalen(data);
      if (['offerte', 'platform', 'opdrachtbevestiging'].includes(doc.soort) && (t.een || t.mnd)) { run('UPDATE deals SET eenmalig = ?, maand = ? WHERE id = ?', Math.round(t.een), Math.round(t.mnd), dl.id); dl.eenmalig = Math.round(t.een); dl.maand = Math.round(t.mnd); }
      winDeal(dl, { userId, project: true, notitie: `Gewonnen: ${data.klant || dl.klant} heeft ${titel} ondertekend` });
      push.naarIedereen({ titel: 'Deal gewonnen: ' + dl.titel, tekst: `${data.klant || dl.klant} heeft ${titel} ondertekend. Het project staat klaar.`, url: '/intern/deals/' + dl.id, tag: 'deal-' + dl.id }).catch(pushFout);
    }
  } catch (e) { console.error('Deal bijwerken mislukt:', e.message); }
}

// Ondertekenen door de klant via de geheime link (zonder inloggen)
async function ondertekenPubliek(req, res, token) {
  const d = q1("SELECT * FROM documenten WHERE token = ? AND token != ''", token);
  if (!d) return stuur(res, 404, v.website404());
  const data = JSON.parse(d.data), hand = docHand(d.id);
  const pagina = (fout) => stuur(res, fout ? 400 : 200, v.publiekDocument(d, data, hand, { fout }), { 'Cache-Control': 'no-store' });
  if (req.method === 'GET') return pagina('');
  if (req.method !== 'POST') return stuur(res, 405, 'Niet toegestaan');
  const taalNl = data.taal !== 'en';
  if (hand.klant) return pagina(taalNl ? 'Dit document is al ondertekend.' : 'This document has already been signed.');
  const f = await leesBody(req), naam = schoon(f.naam, 80), png = String(f.png || '');
  if (naam.length < 2) return pagina(taalNl ? 'Vul je naam in.' : 'Please enter your name.');
  if (f.akkoord !== '1') return pagina(taalNl ? 'Vink aan dat je akkoord gaat.' : 'Please confirm that you agree.');
  if (!pngOk(png)) return pagina(taalNl ? 'De handtekening is niet gelukt. Teken opnieuw.' : 'The signature failed. Please sign again.');
  const eerste = hand.menno || hand.cj, doc = DOCS.rendeer(d, data, hand);
  if (!eerste || eerste.hash !== doc.hash || String(f.hash || '') !== doc.hash) return pagina(taalNl ? 'Het document is gewijzigd. Vraag Intivo om een nieuwe link.' : 'The document has changed. Please ask Intivo for a new link.');
  run('INSERT INTO doc_handtekeningen (doc_id,partij,naam,png,tijd,ip,agent,hash) VALUES (?,?,?,?,?,?,?,?)', d.id, 'klant', naam, png, Date.now(), clientIp(req), String(req.headers['user-agent'] || '').slice(0, 200), doc.hash);
  run("UPDATE documenten SET status = 'ondertekend', hash = ?, gewijzigd = ? WHERE id = ?", doc.hash, Date.now(), d.id);
  dealNaDocument(d, data, 'ondertekend', null);
  push.naarIedereen({ titel: `${data.klant || naam} heeft ${data.titel} ondertekend`, tekst: `Ondertekend door ${naam}. Open het document in het platform.`, url: '/intern/documenten/' + d.id, tag: 'doc-' + d.id }).catch(pushFout);
  return naar(res, '/ondertekenen/' + token);
}

// Bestanden van een demo-map serveren (in het platform met feedbackscript, via de deellink zonder)
const DEMO_SOORT = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8', '.ico': 'image/x-icon' };
function serveerDemoMap(res, url, demo, restRuw, inPlatform) {
  const basis = path.join(DEMODIR, demo.map);
  if (!restRuw) return naar(res, url.pathname + '/' + url.search);
  let rest; try { rest = decodeURIComponent(restRuw); } catch (e) { return stuur(res, 400, 'Ongeldig pad'); }
  let bestand = path.join(basis, path.normalize(rest).replace(/^(\.\.[/\\])+/, ''));
  if (!bestand.startsWith(basis + path.sep) && bestand !== basis) return stuur(res, 404, 'Niet gevonden');
  if (fs.existsSync(bestand) && fs.statSync(bestand).isDirectory()) {
    if (!rest.endsWith('/')) return naar(res, url.pathname + '/' + url.search);
    bestand = path.join(bestand, 'index.html');
  }
  if (!fs.existsSync(bestand) || !fs.statSync(bestand).isFile()) return stuur(res, 404, inPlatform ? 'Deze pagina staat niet in de demo.' : v.website404());
  const soort = DEMO_SOORT[path.extname(bestand).toLowerCase()] || 'application/octet-stream';
  let body = fs.readFileSync(bestand);
  if (soort.startsWith('text/html')) {
    body = body.toString('utf8');
    body = inPlatform ? body.replace('</head>', `<style>${demo.css}</style></head>`).replace('</body>', onderdeelScript(demo) + '</body>') : body.replace('</head>', '<meta name="robots" content="noindex, nofollow"></head>');
  }
  res.writeHead(200, { 'Content-Type': soort, 'X-Frame-Options': 'SAMEORIGIN', 'X-Content-Type-Options': 'nosniff', 'X-Robots-Tag': 'noindex, nofollow', 'Referrer-Policy': 'no-referrer', 'Cache-Control': inPlatform ? 'no-cache' : 'no-store' });
  return res.end(body);
}
// Geheime deellink: /voorbeeld/<token>/... toont een demo-map zonder inloggen (token per demo in de instellingen, in te trekken in het platform)
function deellink(res, url, token, rest) {
  const sleutel = Object.keys(DEMOS).find((k) => DEMOS[k].map && instelling('deellink_' + k) && instelling('deellink_' + k) === token);
  if (!sleutel) return stuur(res, 404, v.website404(), { 'X-Robots-Tag': 'noindex' });
  return serveerDemoMap(res, url, DEMOS[sleutel], rest, false);
}

async function intern(req, res, url, user) {
  const methode = req.method;
  const pad = url.pathname;
  const ck = cookies(req);
  const bedrijf = BEDRIJVEN.includes(ck.bedrijf) ? ck.bedrijf : 'Alles';
  const gebruikers = q('SELECT id, naam FROM users ORDER BY id');
  const ctx = { user, bedrijf, gebruikers, pad, geenMeldadres: !instelling('meld_mail_' + user.id), BEDRIJVEN, FASEN, STATUSSEN, nieuweAanvragen: q1("SELECT COUNT(*) AS n FROM aanvragen WHERE status = 'Nieuw'").n, vandaag: agenda.vandaag() };
  if (pad === '/intern' || (methode === 'GET' && !DEMO_PAD.test(pad))) ctx.aandacht = aandacht(user).filter((x) => x.niveau !== 'laag').length;
  ctx.mailNaam = mailbox.NAMEN[user.naam] || user.naam; ctx.mailOngelezen = mailbox.status.ongelezen;
  ctx.feedbackOpen = q1("SELECT COUNT(*) AS n FROM demo_feedback WHERE parent_id IS NULL AND status = 'open'").n;
  ctx.todoTeller = TD.teller(user.id, ctx.vandaag);
  const filter = bedrijf === 'Alles' ? ['1=1', []] : ['bedrijf = ?', [bedrijf]];
  const pagina = (titel, inhoud) => stuur(res, 200, v.app(ctx, titel, inhoud));
  let m;

  if (pad === '/intern/bedrijf' && methode === 'GET') {
    const b = url.searchParams.get('b');
    const terug = (req.headers.referer && new URL(req.headers.referer).pathname.startsWith('/intern') && !DEMO_PAD.test(new URL(req.headers.referer).pathname)) ? new URL(req.headers.referer).pathname : '/intern';
    return naar(res, terug, { 'Set-Cookie': `bedrijf=${encodeURIComponent(BEDRIJVEN.includes(b) ? b : 'Alles')}; SameSite=Strict; Path=/; Max-Age=31536000${SECURE ? '; Secure' : ''}` });
  }

  if (pad === '/intern' && methode === 'GET') {
    const ideeen = q(`SELECT * FROM ideas WHERE ${filter[0]} AND fase NOT IN ('Gestart','Geparkeerd') ORDER BY gewijzigd DESC LIMIT 8`, ...filter[1]);
    const taken = q(`SELECT t.*, p.naam AS project FROM tasks t JOIN projects p ON p.id = t.project_id WHERE t.klaar = 0 AND t.eigenaar_id = ? AND ${filter[0].replace('bedrijf', 'p.bedrijf')} ORDER BY t.id`, user.id, ...filter[1]);
    const notes = q('SELECT n.*, u.naam FROM notes n JOIN users u ON u.id = n.user_id ORDER BY n.aangemaakt DESC LIMIT 6');
    const eigen = q(`SELECT * FROM afspraken WHERE datum >= ? AND ${filter[0]} ORDER BY datum, begin LIMIT 20`, agenda.vandaag(), ...filter[1]).filter((x) => doetMee(x, user.id)).slice(0, 6);
    const ext = bedrijf === 'Alles' ? q('SELECT e.*, u.naam AS wie FROM externe_afspraken e JOIN users u ON u.id = e.user_id WHERE e.datum >= ? ORDER BY e.datum, e.begin LIMIT 6', agenda.vandaag()).map((e) => ({ ...e, extern: true, bedrijf: '' })) : [];
    const afspraken = [...eigen, ...ext].sort((a, b) => (a.datum + (a.begin || '00:00')).localeCompare(b.datum + (b.begin || '00:00'))).slice(0, 5);
    const urenWeek = q('SELECT user_id, SUM(minuten) AS minuten FROM uren WHERE datum >= ? AND datum <= ? GROUP BY user_id', U.maandag(agenda.vandaag()), U.plusDagen(U.maandag(agenda.vandaag()), 6));
    const aandachtLijst = aandacht(user);
    zetInstelling('gezien_' + user.id, String(Date.now())); // volgende keer: wat is er nieuw sinds nu
    const sales = REL.cijfers(filter[0].replace('bedrijf', 'd.bedrijf'), filter[1], agenda.vandaag());
    const stappen = REL.deals(`d.status = 'open' AND ${filter[0].replace('bedrijf', 'd.bedrijf')}`, ...filter[1]).sort((a, b) => (a.stap_datum || '0').localeCompare(b.stap_datum || '0')).slice(0, 6);
    const todos = TD.lijst(`${TD.voorWie(user.id)[0]} AND ${filter[0].replace('bedrijf', 't.bedrijf')}`, user.id, ...filter[1]).slice(0, 8);
    return pagina('Overzicht', v.dashboard(ctx, { ideeen, taken, todos, notes, afspraken, urenWeek, aandachtLijst, sales, stappen }));
  }

  // Agenda
  if (pad === '/intern/agenda' && methode === 'GET') {
    const alle = url.searchParams.get('alle') === '1';
    const vandaag = agenda.vandaag();
    const afspraken = q(`SELECT * FROM afspraken WHERE ${alle ? '1=1' : 'datum >= ?'} AND ${filter[0]} ORDER BY datum ${alle ? 'DESC' : ''}, begin`, ...(alle ? [] : [vandaag]), ...filter[1]);
    const host = req.headers.host || 'localhost';
    const feedUrl = `${SECURE ? 'https' : 'http'}://${host}/agenda/${agendaToken()}.ics?voor=${user.id}`;
    const extern = bedrijf === 'Alles' ? q(`SELECT e.*, u.naam AS wie FROM externe_afspraken e JOIN users u ON u.id = e.user_id WHERE e.datum ${alle ? '<' : '>='} ? ORDER BY e.datum ${alle ? 'DESC' : ''}, e.begin`, vandaag) : [];
    const dealStappen = alle ? [] : REL.deals(`d.status = 'open' AND d.stap != '' AND d.stap_datum >= ? AND ${filter[0].replace('bedrijf', 'd.bedrijf')}`, vandaag, ...filter[1]).map((d) => ({ datum: d.stap_datum, titel: d.stap, deal: true, id: d.id, sub: `${d.titel} · ${d.klant}${d.eigenaar ? ' · ' + d.eigenaar : ''}` }));
    return pagina('Agenda', v.agendaLijst(ctx, afspraken, { dealStappen, punten: alle ? {} : TD.bijAfspraken(afspraken), alle, feedUrl, webcalUrl: feedUrl.replace(/^https?:/, 'webcal:'), vandaag, extern, bron: agImp.status(user.id), bronMelding: url.searchParams.get('bron') }));
  }

  // Eigen agenda (Google, iCloud, Outlook) inlezen via de privé-link
  if (pad === '/intern/agenda/bron' && methode === 'POST') {
    const f = await leesBody(req);
    if (!agImp.bewaar(user.id, f.url, f.modus)) return naar(res, '/intern/agenda?bron=link');
    await agImp.ververs(user.id);
    return naar(res, '/intern/agenda?bron=' + (agImp.status(user.id).fout ? 'fout' : 'ok'));
  }
  if (pad === '/intern/agenda/bron/ververs' && methode === 'POST') { await agImp.ververs(user.id); return naar(res, '/intern/agenda?bron=' + (agImp.status(user.id).fout ? 'fout' : 'ok')); }
  if (pad === '/intern/agenda/bron/verwijder' && methode === 'POST') { agImp.verwijder(user.id); return naar(res, '/intern/agenda?bron=weg'); }
  if (pad === '/intern/agenda/nieuw' && methode === 'GET') return pagina('Nieuwe afspraak', v.afspraakForm(ctx, null));
  if (pad === '/intern/agenda/nieuwe-link' && methode === 'POST') {
    run('DELETE FROM instellingen WHERE sleutel = ?', 'agenda_token');
    return naar(res, '/intern/agenda');
  }
  if (pad === '/intern/agenda' && methode === 'POST') {
    const f = await leesBody(req);
    const r = agenda.leesAfspraak(f, schoon), dl = leesDeelnemers(f, gebruikers);
    if (r.fout || !dl.n) return stuur(res, 400, v.app(ctx, 'Nieuwe afspraak', v.afspraakForm(ctx, { ...f, deelnemers: dl.tekst }, r.fout || 'Kies voor wie de afspraak is.')));
    const nu = Date.now(), w = r.waarden;
    run('INSERT INTO afspraken (uid,titel,datum,begin,eind,locatie,notities,bedrijf,deelnemers,user_id,aangemaakt,gewijzigd) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',
      crypto.randomUUID(), w.titel, w.datum, w.begin, w.eind, w.locatie, w.notities, kies(f.bedrijf, BEDRIJVEN, 'Intivo'), dl.tekst, user.id, nu, nu);
    push.naarGebruikers(gebruikers.filter((u) => u.id !== user.id && doetMee({ deelnemers: dl.tekst }, u.id)).map((u) => u.id), { titel: 'Nieuwe afspraak van ' + user.naam, tekst: `${w.titel} · ${w.datum}${w.begin ? ' ' + w.begin : ''}`, url: '/intern/agenda' }).catch(pushFout);
    return naar(res, '/intern/agenda');
  }
  if ((m = pad.match(/^\/intern\/agenda\/(\d+)\/(bewerken|verwijder)$/))) {
    const id = Number(m[1]);
    const a = q1('SELECT * FROM afspraken WHERE id = ?', id);
    if (!a) return stuur(res, 404, v.app(ctx, 'Niet gevonden', '<p>Deze afspraak bestaat niet (meer).</p>'));
    if (methode === 'GET' && m[2] === 'bewerken') return pagina('Afspraak bewerken', v.afspraakForm(ctx, a));
    if (methode === 'POST') {
      if (m[2] === 'verwijder') run('DELETE FROM afspraken WHERE id = ?', id);
      else {
        const f = await leesBody(req);
        const r = agenda.leesAfspraak(f, schoon);
        const dl = leesDeelnemers(f, gebruikers);
        if (r.fout || !dl.n) return stuur(res, 400, v.app(ctx, 'Afspraak bewerken', v.afspraakForm(ctx, { ...a, ...f, id, deelnemers: dl.tekst }, r.fout || 'Kies voor wie de afspraak is.')));
        const w = r.waarden;
        run('UPDATE afspraken SET titel=?, datum=?, begin=?, eind=?, locatie=?, notities=?, bedrijf=?, deelnemers=?, gewijzigd=? WHERE id=?',
          w.titel, w.datum, w.begin, w.eind, w.locatie, w.notities, kies(f.bedrijf, BEDRIJVEN, a.bedrijf), dl.tekst, Date.now(), id);
      }
      return naar(res, '/intern/agenda');
    }
  }


  // Zakelijke mail (info@intivo.nl)
  if (pad === '/intern/mail' || pad.startsWith('/intern/mail/')) {
    const toon = (titel, html, status = 200) => stuur(res, status, v.app(ctx, titel, html));
    if (pad === '/intern/mail/adresboek' && methode === 'GET') return toon('Adresboek', mailViews.adresboek(ctx, REL.adresboek()));
    if (!mailbox.ingesteld()) return toon('Mail', mailViews.probleem(ctx, 'De mailbox is op de server nog niet ingesteld.'), 503);
    const sp = url.searchParams;
    // gekozen mailopmaak (per gebruiker onthouden): 'kop' (logo bovenin) of 'handtekening' (handtekening met logo onderin)
    const stijlKeuze = (x) => (mailbox.STIJLEN.includes(x) ? x : '');
    const mijnStijl = stijlKeuze(instelling('mail_stijl_' + user.id)) || 'kop';
    const voorbeelden = (tekst, knoppen) => Object.fromEntries(mailbox.STIJLEN.map((st) => [st, mailbox.mooiHtml(tekst, knoppen, { stijl: st, naam: ctx.mailNaam })]));
    const handtekening = `Met vriendelijke groet,\n\n${ctx.mailNaam}\nIntivo\nAutomatisering · Innovatie · AI\ninfo@intivo.nl | intivo.nl`;
    // Mail bij een document (offerte, overeenkomst): tekst klaarzetten met de pdf's als bijlage
    // (dit document en de andere open documenten van dezelfde soort voor dezelfde klant) en per document met een
    // ondertekenlink een knop "bekijken en ondertekenen" (de regel met de link wordt in de mail een knop)
    const docMail = (id) => {
      const d = q1('SELECT * FROM documenten WHERE id = ?', Number(id) || 0);
      if (!d || !DOCS.SOORTEN[d.soort]) return null;
      const data = JSON.parse(d.data), en = data.taal === 'en', offerte = d.soort === 'offerte', contact = String((data.velden || {}).contact || '').trim();
      const basis = `${SECURE ? 'https' : 'http'}://${req.headers.host}/ondertekenen/`;
      const kort = (t) => (String(t).match(/^((?:proposal|offerte|option|optie|quote)\s*\d+)/i) || [])[1] || t;
      const pdfs = q('SELECT * FROM documenten WHERE klant = ? ORDER BY id', d.klant).filter((x) => DOCS.SOORTEN[x.soort]).map((x) => {
        const titel = JSON.parse(x.data).titel || x.titel, link = x.token && x.status !== 'ondertekend' ? basis + x.token : '';
        return { id: x.id, titel, link, knop: link ? { url: link, tekst: (en ? 'View and sign ' : 'Bekijken en ondertekenen: ') + kort(titel) } : null, aan: x.id === d.id || (x.soort === d.soort && x.status !== 'ondertekend') };
      });
      const mee = pdfs.filter((x) => x.aan), meer = mee.length > 1, lijst = mee.map((x) => '- ' + x.titel).join('\n'), links = mee.filter((x) => x.link);
      const wat = en ? (offerte ? (meer ? 'our proposals' : 'our proposal') : (meer ? 'the documents' : 'the document')) : (offerte ? (meer ? 'onze offertes' : 'onze offerte') : (meer ? 'de documenten' : 'het document'));
      const knopTekst = links.length ? (en
        ? `${meer ? 'You can also read the proposals online and digitally sign the option of your choice with the matching button below.' : 'You can also read it online and sign it digitally with the button below.'} No account is needed.\n\n${links.map((x) => x.link).join('\n')}`
        : `${meer ? 'U kunt de offertes ook online lezen en de optie van uw keuze digitaal ondertekenen met de bijbehorende knop hieronder.' : 'U kunt het ook online lezen en digitaal ondertekenen met de knop hieronder.'} U hebt daarvoor geen account nodig.\n\n${links.map((x) => x.link).join('\n')}`)
        : (en ? (meer ? 'Once you have chosen the option that suits you best, just let us know. We will then send you the proposal for digital signing.' : 'If you agree, just let us know and we will send it to you for digital signing.')
          : (meer ? 'Laat u ons weten welke optie het beste bij u past? Dan sturen wij u die toe om digitaal te ondertekenen.' : 'Gaat u akkoord, laat het ons dan weten. Dan sturen wij het u toe om digitaal te ondertekenen.'));
      const tekst = en
        ? `${contact ? 'Dear ' + contact : 'Dear Sir or Madam'},\n\nThank you for your time and the pleasant conversation. As agreed, please find attached ${wat}${meer ? ':\n\n' + lijst : ' "' + data.titel + '".'}\n\n${knopTekst}\n\nDo you have any questions, or would you like to go through ${meer ? 'them' : 'it'} together? Simply reply to this e-mail. We look forward to working with you.\n\nKind regards,\n\n${ctx.mailNaam}\nIntivo\nAutomation · Innovation · AI\ninfo@intivo.nl | intivo.nl`
        : `${contact ? 'Beste ' + contact : 'Geachte heer, mevrouw'},\n\nBedankt voor uw tijd en het prettige gesprek. Zoals afgesproken vindt u in de bijlage ${wat}${meer ? ':\n\n' + lijst : ' "' + data.titel + '".'}\n\n${knopTekst}\n\nHebt u vragen of wilt u het samen doornemen? Beantwoord dan gewoon deze mail. Wij kijken uit naar de samenwerking.\n\n${handtekening}`;
      const onderwerp = meer ? `${en ? (offerte ? 'Proposals' : 'Documents') : (offerte ? 'Offertes' : 'Documenten')} ${d.klant} | Intivo` : (offerte && !/proposal|offerte|quot/i.test(data.titel) ? (en ? 'Proposal: ' : 'Offerte: ') : '') + data.titel + ' | Intivo';
      return { knoppen: pdfs.filter((x) => x.knop).map((x) => x.knop), vb: { aan: data.email || '', cc: '', onderwerp, tekst, soort: '', doc: d.id, pdfs } };
    };
    try {
      if (pad === '/intern/mail' && methode === 'GET') {
        const d = await mailbox.lijst({ map: sp.get('map'), zoek: sp.get('zoek'), pagina: sp.get('pagina') });
        return toon('Mail', mailViews.lijst(ctx, d, { melding: sp.get('verstuurd') ? 'Je mail is verstuurd.' : sp.get('concept') ? 'Je concept is opgeslagen. Open het hier om verder te schrijven of te versturen.' : '' }));
      }
      if (pad === '/intern/mail/lees' && methode === 'GET') {
        const d = await mailbox.lees({ map: sp.get('map'), uid: sp.get('uid') });
        if (!d) return toon('Mail', mailViews.probleem(ctx, 'Deze mail bestaat niet meer (misschien is hij verplaatst of verwijderd).'), 404);
        return toon(d.bericht.onderwerp || 'Mail', mailViews.lezen(ctx, d, { beeld: sp.get('beeld') === '1' }));
      }
      if (pad === '/intern/mail/html' && methode === 'GET') {
        const h = await mailbox.htmlDeel({ map: sp.get('map'), uid: sp.get('uid') });
        if (h === null) return stuur(res, 404, 'Niet gevonden');
        const doc = `<!doctype html><meta charset="utf-8"><meta name="referrer" content="no-referrer"><base target="_blank"><style>body{font:15px/1.5 -apple-system,"Segoe UI",Arial,sans-serif;color:#111;margin:14px;overflow-wrap:anywhere}img{max-width:100%;height:auto}</style>${h}`;
        return stuur(res, 200, doc, { 'X-Frame-Options': 'SAMEORIGIN', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'Content-Security-Policy': `default-src 'none'; img-src data:${sp.get('beeld') === '1' ? ' https: http:' : ''}; style-src 'unsafe-inline'; font-src data:; form-action 'none'; frame-ancestors 'self'; sandbox allow-popups allow-popups-to-escape-sandbox` });
      }
      if (pad === '/intern/mail/bijlage' && methode === 'GET') {
        const b = await mailbox.bijlage({ map: sp.get('map'), uid: sp.get('uid'), n: sp.get('n') });
        if (!b) return stuur(res, 404, 'Niet gevonden');
        res.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(b.naam).replace(/['()]/g, escape)}`, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store', 'Content-Length': b.data.length });
        return res.end(b.data);
      }
      if (pad === '/intern/mail/nieuw' && methode === 'GET') {
        if (sp.get('soort') === 'concept') { // opgeslagen concept verder schrijven
          const c = await mailbox.concept({ uid: sp.get('uid') });
          if (!c) return toon('Mail', mailViews.probleem(ctx, 'Dit concept bestaat niet meer (misschien is het al verstuurd of verwijderd).'), 404);
          return toon('Concept', mailViews.opstellen(ctx, { ...c, soort: '', stijl: mijnStijl }, { handtekening, adresboek: REL.adresboek(), voorbeelden: voorbeelden(c.tekst), pdfOk: PDF.beschikbaar() }));
        }
        const soort = ['antwoord', 'allen', 'doorsturen'].includes(sp.get('soort')) ? sp.get('soort') : '';
        const dm = !soort && sp.get('doc') ? docMail(sp.get('doc')) : null;
        if (!soort && sp.get('doc') && !dm) return toon('Mail', mailViews.probleem(ctx, 'Dit document is niet gevonden.'), 404);
        const vb = soort ? await mailbox.voorbeeld({ map: sp.get('map'), uid: sp.get('uid'), soort, handtekening }) : dm ? dm.vb : { aan: schoon(sp.get('aan'), 200), cc: '', onderwerp: schoon(sp.get('onderwerp'), 300), tekst: '', soort: '' };
        if (!vb) return toon('Mail', mailViews.probleem(ctx, 'De oorspronkelijke mail is niet gevonden.'), 404);
        return toon('Nieuwe mail', mailViews.opstellen(ctx, { ...vb, stijl: mijnStijl }, { handtekening, adresboek: REL.adresboek(), voorbeelden: voorbeelden(vb.tekst || `\n\n${handtekening}`, dm && dm.knoppen), pdfOk: PDF.beschikbaar() }));
      }
      // voorbeeld van de mail in Intivo-opmaak terwijl je typt
      if (pad === '/intern/mail/voorbeeld' && methode === 'POST') {
        const f = await leesBody(req);
        const dm = f.doc ? docMail(f.doc) : null;
        return json(res, 200, voorbeelden(String(f.tekst || ''), dm && dm.knoppen));
      }
      if (pad === '/intern/mail/verstuur' && methode === 'POST') {
        const { velden: f, bestanden } = await mailLees(req);
        const totaal = bestanden.reduce((a, b) => a + b.data.length, 0);
        const terug = { aan: f.aan, cc: f.cc, onderwerp: f.onderwerp, tekst: f.tekst, inReplyTo: f.inreplyto, references: f.references, antwoordMap: f.antwoord_map, antwoordUid: f.antwoord_uid, soort: '', doc: f.doc, stijl: stijlKeuze(f.stijl) || mijnStijl };
        // pdf's van de aangevinkte documenten als bijlage
        const pdfIds = Object.keys(f).filter((k) => /^pdf_\d+$/.test(k) && f[k] === '1').map((k) => Number(k.slice(4)));
        const dm = f.doc ? docMail(f.doc) : null;
        if (dm) terug.pdfs = dm.vb.pdfs.map((x) => ({ ...x, aan: pdfIds.includes(x.id) }));
        // bijlagen van een opgeslagen concept gaan mee (versturen of opnieuw opslaan)
        const conceptUid = Number(f.concept_uid) || 0, vorig = conceptUid ? await mailbox.concept({ uid: conceptUid }) : null;
        if (vorig) { bestanden.push(...vorig.conceptBijlagen); terug.conceptUid = conceptUid; terug.conceptBijlagen = vorig.conceptBijlagen; }
        if (f.actie === 'concept') {
          try {
            if (dm) for (const id of pdfIds) if (dm.vb.pdfs.some((x) => x.id === id)) bestanden.push(await docPdf(id));
            if (bestanden.reduce((a, b) => a + b.data.length, 0) > 15e6) throw new Error('De bijlagen zijn samen groter dan 15 MB.');
            const map = await mailbox.bewaarConcept({ gebruiker: user.naam, aan: f.aan, cc: f.cc, onderwerp: f.onderwerp, tekst: f.tekst, bijlagen: bestanden, inReplyTo: f.inreplyto, references: f.references, vorige: vorig ? conceptUid : 0 });
            return naar(res, '/intern/mail?concept=1&map=' + encodeURIComponent(map));
          } catch (e) { return toon('Nieuwe mail', mailViews.opstellen(ctx, terug, { fout: 'Opslaan is niet gelukt: ' + e.message, handtekening, adresboek: REL.adresboek(), voorbeelden: voorbeelden(String(f.tekst || ''), dm && dm.knoppen), pdfOk: PDF.beschikbaar() }), 400); }
        }
        try {
          if (dm) for (const id of pdfIds) if (dm.vb.pdfs.some((x) => x.id === id)) bestanden.push(await docPdf(id));
          if (bestanden.reduce((a, b) => a + b.data.length, 0) > 15e6) throw new Error('De bijlagen zijn samen groter dan 15 MB.');
          await mailbox.verstuur({ gebruiker: user.naam, aan: f.aan, cc: f.cc, onderwerp: f.onderwerp, tekst: f.tekst, bijlagen: bestanden, inReplyTo: f.inreplyto, references: f.references, antwoordMap: f.antwoord_map, antwoordUid: f.antwoord_uid, stijl: terug.stijl, knop: dm && dm.knoppen });
          zetInstelling('mail_stijl_' + user.id, terug.stijl);
          if (vorig) await mailbox.verwijderConcept(conceptUid).catch((e) => console.error('Concept opruimen mislukt:', e.message)); // verstuurd: concept weg
        } catch (e) { return toon('Nieuwe mail', mailViews.opstellen(ctx, terug, { fout: 'Versturen is niet gelukt: ' + e.message, handtekening, adresboek: REL.adresboek(), voorbeelden: voorbeelden(String(f.tekst || ''), dm && dm.knoppen), pdfOk: PDF.beschikbaar() }), 400); }
        return naar(res, '/intern/mail?verstuurd=1');
      }
      if (pad === '/intern/mail/actie' && methode === 'POST') {
        const f = await leesBody(req);
        if (!['gelezen', 'ongelezen', 'spam', 'verwijder'].includes(f.wat)) return stuur(res, 400, 'Onbekende actie');
        await mailbox.actie({ map: f.map, uid: f.uid, wat: f.wat });
        mailbox.status.laatst = 0; // teller direct vernieuwen
        return naar(res, '/intern/mail?map=' + encodeURIComponent(f.wat === 'verwijder' || f.wat === 'spam' ? f.map : f.map));
      }
    } catch (e) {
      console.error('Mail:', e.message);
      return toon('Mail', mailViews.probleem(ctx, e.message), 502);
    }
  }

  // Salesdecks (pdf's en gespreksnotities voor gesprekken met klanten)
  if (pad === '/intern/salesdecks' && methode === 'GET') {
    const lijst = SALESDECKS.map((d) => ({ ...d, pdf: fs.existsSync(path.join(SALESDIR, d.sleutel + '.pdf')), notities: fs.existsSync(path.join(SALESDIR, d.sleutel + '.md')) ? fs.readFileSync(path.join(SALESDIR, d.sleutel + '.md'), 'utf8') : '' }));
    return pagina('Salesdecks', v.salesdecks(ctx, lijst));
  }
  if ((m = pad.match(/^\/intern\/salesdecks\/([a-z-]+)\/(bekijk|download)$/)) && methode === 'GET') {
    const d = SALESDECKS.find((x) => x.sleutel === m[1]), f = d ? path.join(SALESDIR, d.sleutel + '.pdf') : '';
    if (!d || !fs.existsSync(f)) return stuur(res, 404, v.app(ctx, 'Niet gevonden', '<p>Dit salesdeck staat nog niet op de server.</p><p><a href="/intern/salesdecks">Terug naar de salesdecks</a></p>'));
    const data = fs.readFileSync(f);
    res.writeHead(200, { 'Content-Type': 'application/pdf', 'Content-Disposition': `${m[2] === 'download' ? 'attachment' : 'inline'}; filename*=UTF-8''${encodeURIComponent('Salesdeck Intivo - ' + d.naam.toLowerCase() + '.pdf')}`, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, no-cache', 'Content-Length': data.length });
    return res.end(data);
  }

  // Boekhouding: inkomsten en kosten met btw per regel (21, 9, 0, vrijgesteld, verlegd), categorieën, meerdere bonnen per boeking, export voor de boekhouder
  const boekSql = 'SELECT b.*, p.naam AS project, u.naam AS wie FROM boekingen b LEFT JOIN projects p ON p.id = b.project_id LEFT JOIN users u ON u.id = b.user_id';
  const bFilter = filter[0].replace('bedrijf', 'b.bedrijf');
  const boekProjecten = () => q("SELECT id, naam FROM projects ORDER BY naam");
  const BOEKSOORT = (x) => (x === 'inkomst' ? 'inkomst' : 'kosten');
  const BON_MAX = 15e6, BON_TOTAAL = 40e6, BON_AANTAL = 8; // per bestand, per keer opslaan, per boeking
  // regels en bonnen bij een lijst boekingen
  const boekLaad = (rijen) => {
    if (!rijen.length) return rijen;
    const ids = rijen.map((r) => Number(r.id)).join(','), rg = new Map(), bn = new Map();
    for (const x of q(`SELECT * FROM boeking_regels WHERE boeking_id IN (${ids}) ORDER BY boeking_id, volgorde, id`)) (rg.get(x.boeking_id) || rg.set(x.boeking_id, []).get(x.boeking_id)).push(x);
    for (const x of q(`SELECT * FROM boeking_bonnen WHERE boeking_id IN (${ids}) ORDER BY id`)) (bn.get(x.boeking_id) || bn.set(x.boeking_id, []).get(x.boeking_id)).push(x);
    for (const r of rijen) { r.regels = rg.get(r.id) || []; r.bonnen = bn.get(r.id) || []; }
    return rijen;
  };
  const boekEen = (id) => { const r = q1(`${boekSql} WHERE b.id = ?`, id); return r ? boekLaad([r])[0] : null; };
  const ruweRegels = (f) => { const l = []; for (let i = 0; i < 12; i++) if (f['r' + i + '_b'] || f['r' + i + '_o']) l.push({ b: String(f['r' + i + '_b'] ?? ''), t: String(f['r' + i + '_t'] ?? '21'), c: String(f['r' + i + '_c'] ?? ''), o: String(f['r' + i + '_o'] ?? '') }); return l; };
  // Regels uit het formulier lezen en op de cent uitrekenen
  const leesRegels = (f, soort) => {
    const modus = f.modus === 'excl' ? 'excl' : 'incl', regels = [];
    for (let i = 0; i < 12; i++) {
      const ruw = String(f['r' + i + '_b'] ?? '').trim();
      if (!ruw) continue;
      const bedrag = BH.leesBedrag(ruw, { neg: true });
      if (bedrag === null) return { fout: `Regel ${regels.length + 1}: "${ruw.slice(0, 30)}" is geen geldig bedrag. Gebruik bijvoorbeeld 121,00.` };
      const tarief = BH.geldigTarief(f['r' + i + '_t']) ? String(f['r' + i + '_t']) : '21';
      let categorie = schoon(f['r' + i + '_c'], 60);
      if (!BH.catBestaat(categorie, soort)) categorie = soort === 'inkomst' ? BH.nieuweCategorie('', 'inkomst', tarief) : BH.OVERIG;
      const x = BH.regelCenten(bedrag, tarief, modus);
      regels.push({ tarief, excl: x.excl, btw: x.btw, categorie, omschrijving: schoon(f['r' + i + '_o'], 120) });
    }
    if (!regels.length) return { fout: 'Vul minstens één bedrag in, bijvoorbeeld 121,00.' };
    return { regels, modus };
  };
  // Alles uit het formulier controleren. Bestanden worden hier alleen gecontroleerd, niet opgeslagen.
  function leesBoeking(f, bestanden, bestaand) {
    const datum = schoon(f.datum, 10), soort = BOEKSOORT(f.soort);
    if (!agenda.geldigeDatum(datum)) return { fout: 'Kies een geldige datum.' };
    const rr = leesRegels(f, soort);
    if (rr.fout) return rr;
    const pr = Number(f.project_id) ? q1('SELECT id FROM projects WHERE id = ?', Number(f.project_id)) : null;
    const nieuweBons = [];
    for (const bon of bestanden.filter((x) => x.data.length)) {
      if (bon.data.length > BON_MAX) return { fout: `"${bon.naam.slice(0, 60)}" is groter dan 15 MB. Maak een kleinere foto of kies een kleinere pdf.` };
      const ext = BH.bonSoort(bon.data);
      if (ext === 'heic') return { fout: `"${bon.naam.slice(0, 60)}" is een HEIC-foto. Kies de foto opnieuw via "Foto maken" of "Foto of pdf kiezen" (de telefoon zet hem dan om naar jpg), of stel de camera in op "Meest compatibel".` };
      if (!ext) return { fout: `"${bon.naam.slice(0, 60)}" is geen foto of pdf die we kunnen bewaren. Gebruik een pdf, jpg, png of webp.` };
      nieuweBons.push({ data: bon.data, ext, naam: path.basename(bon.naam).slice(0, 120).replace(/[\r\n"]/g, '') || 'bon.' + ext });
    }
    const w = { datum, soort, bedrijf: kies(f.bedrijf, BEDRIJVEN, bestaand ? bestaand.bedrijf : 'Intivo'), relatie: schoon(f.relatie, 120), omschrijving: schoon(f.omschrijving, 300), factuurnr: schoon(f.factuurnr, 60), betaald: f.betaald === '1' ? 1 : 0, project_id: pr ? pr.id : null };
    return { w, regels: rr.regels, modus: rr.modus, nieuweBons };
  }
  // Boeking met regels opslaan, en bonnen toevoegen of weghalen. Alles in één transactie; bestanden worden pas na het slagen weggehaald.
  function bewaarBoeking(r, bestaand, wegIds, extra = {}) {
    const incl = r.regels.reduce((t, x) => t + x.excl + x.btw, 0), cats = [...new Set(r.regels.map((x) => x.categorie))], w = r.w, nu = Date.now();
    const kopCat = cats.length > 1 ? 'Meerdere categorieën' : cats[0], pct = BH.pctVan(r.regels[0].tarief);
    const geschreven = [], weg = [];
    fs.mkdirSync(BONNEN, { recursive: true });
    try {
      for (const bon of r.nieuweBons) { const naam = crypto.randomBytes(12).toString('hex') + '.' + bon.ext; fs.writeFileSync(path.join(BONNEN, naam), bon.data, { mode: 0o600 }); geschreven.push({ pad: naam, naam: bon.naam }); }
      db.exec('BEGIN');
      let id;
      if (bestaand) {
        id = bestaand.id;
        run('UPDATE boekingen SET datum=?, soort=?, bedrijf=?, relatie=?, omschrijving=?, categorie=?, factuurnr=?, bedrag_incl=?, btw_pct=?, btw_cent=NULL, betaald=?, project_id=?, gewijzigd=? WHERE id=?', w.datum, w.soort, w.bedrijf, w.relatie, w.omschrijving, kopCat, w.factuurnr, incl, pct, w.betaald, w.project_id, nu, id);
        run('DELETE FROM boeking_regels WHERE boeking_id = ?', id);
        for (const bid of wegIds) { const bn = q1('SELECT * FROM boeking_bonnen WHERE id = ? AND boeking_id = ?', bid, id); if (bn) { weg.push(bn.pad); run('DELETE FROM boeking_bonnen WHERE id = ?', bid); } }
      } else {
        id = Number(run('INSERT INTO boekingen (datum,soort,bedrijf,relatie,omschrijving,categorie,factuurnr,bedrag_incl,btw_pct,betaald,project_id,bon_pad,bon_naam,doc_id,user_id,aangemaakt,gewijzigd) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)', w.datum, w.soort, w.bedrijf, w.relatie, w.omschrijving, kopCat, w.factuurnr, incl, pct, w.betaald, w.project_id, '', '', extra.doc_id || null, extra.user_id || null, nu, nu).lastInsertRowid);
      }
      r.regels.forEach((x, i) => run('INSERT INTO boeking_regels (boeking_id,volgorde,tarief,excl,btw,categorie,omschrijving) VALUES (?,?,?,?,?,?,?)', id, i, x.tarief, x.excl, x.btw, x.categorie, x.omschrijving || ''));
      for (const g of geschreven) run('INSERT INTO boeking_bonnen (boeking_id,pad,naam,aangemaakt) VALUES (?,?,?,?)', id, g.pad, g.naam, nu);
      const eerste = q1('SELECT pad, naam FROM boeking_bonnen WHERE boeking_id = ? ORDER BY id LIMIT 1', id) || { pad: '', naam: '' };
      run('UPDATE boekingen SET bon_pad = ?, bon_naam = ? WHERE id = ?', eerste.pad, eerste.naam, id); // oude kolommen blijven bijgewerkt
      db.exec('COMMIT');
      for (const pd of weg) fs.rmSync(path.join(BONNEN, path.basename(pd)), { force: true });
      return { id, bonnen: geschreven.length };
    } catch (e) {
      try { db.exec('ROLLBACK'); } catch (e2) { /* geen transactie open */ }
      for (const g of geschreven) fs.rmSync(path.join(BONNEN, g.pad), { force: true });
      throw e;
    }
  }
  if (pad === '/intern/boekhouding' && methode === 'GET') {
    const vandaag = agenda.vandaag(), per = BH.periode(url.searchParams.get('p'), vandaag);
    const soort = url.searchParams.get('soort') === 'inkomst' ? 'inkomst' : url.searchParams.get('soort') === 'kosten' ? 'kosten' : '';
    const zoek = schoon(url.searchParams.get('zoek'), 80), cat = BH.CATEGORIEEN.some((c) => c.n === url.searchParams.get('cat')) ? url.searchParams.get('cat') : '';
    const alle = boekLaad(q(`${boekSql} WHERE b.datum >= ? AND b.datum <= ? AND ${bFilter} ORDER BY b.datum DESC, b.id DESC`, per.van, per.tot, ...filter[1]));
    const rijen = alle.filter((r) => (!soort || r.soort === soort) && (!cat || BH.regelsVan(r).some((x) => x.categorie === cat)) && (!zoek || [r.relatie, r.omschrijving, r.factuurnr, ...BH.regelsVan(r).map((x) => x.categorie + ' ' + (x.omschrijving || ''))].join(' ').toLowerCase().includes(zoek.toLowerCase())));
    const openR = q(`SELECT COUNT(*) AS aantal, COALESCE(SUM(bedrag_incl),0) AS totaal FROM boekingen b WHERE b.soort = 'inkomst' AND b.betaald = 0 AND ${bFilter}`, ...filter[1])[0];
    return pagina('Boekhouding', boekViews.overzicht(ctx, { per, rijen, t: BH.totalen(alle), soort, cat, zoek, vandaag, open: openR, melding: url.searchParams.get('ok') === '1' ? 'Opgeslagen.' : '' }));
  }
  if (pad === '/intern/boekhouding/export' && methode === 'GET') {
    const per = BH.periode(url.searchParams.get('p'), agenda.vandaag());
    const rijen = boekLaad(q(`${boekSql} WHERE b.datum >= ? AND b.datum <= ? AND ${bFilter} ORDER BY b.datum, b.id`, per.van, per.tot, ...filter[1]));
    res.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="boekhouding-${per.code}.csv"`, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    return res.end(BH.maakCsv(rijen));
  }
  // bon of foto bekijken (in de pagina) of downloaden
  if ((m = pad.match(/^\/intern\/boekhouding\/bon\/(\d+)$/)) && methode === 'GET') {
    const bn = q1('SELECT * FROM boeking_bonnen WHERE id = ?', Number(m[1])), f = bn ? path.join(BONNEN, path.basename(bn.pad)) : '';
    if (!bn || !fs.existsSync(f)) return stuur(res, 404, v.app(ctx, 'Niet gevonden', '<p>Deze bon staat niet (meer) op de server.</p><p><a href="/intern/boekhouding">Terug naar de boekhouding</a></p>'));
    const data = fs.readFileSync(f), ext = path.extname(f).slice(1), dl = url.searchParams.get('dl') === '1';
    res.writeHead(200, { 'Content-Type': BH.BON_MIME[ext] || 'application/octet-stream', 'Content-Disposition': `${dl || !BH.BON_MIME[ext] ? 'attachment' : 'inline'}; filename*=UTF-8''${encodeURIComponent(bn.naam || 'bon').replace(/['()]/g, escape)}`, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, max-age=300', 'Content-Length': data.length, ...(ext === 'pdf' ? {} : { 'Content-Security-Policy': "default-src 'none'; sandbox" }) });
    return res.end(data);
  }
  if ((m = pad.match(/^\/intern\/boekhouding\/bonbeeld\/([0-9a-f]{24})\.(png|jpg|webp)$/)) && methode === 'GET') { // oude link
    const bn = q1('SELECT id FROM boeking_bonnen WHERE pad = ?', m[1] + '.' + m[2]);
    return bn ? naar(res, '/intern/boekhouding/bon/' + bn.id) : stuur(res, 404, 'Niet gevonden');
  }
  // Bon scannen: foto naar de AI, voorstel voor de vakken terug (er wordt niets opgeslagen)
  if (pad === '/intern/boekhouding/scan' && methode === 'POST') {
    const type = String(req.headers['content-type'] || '').split(';')[0].trim();
    const delen = []; let n = 0, teGroot = false;
    for await (const d of req) { n += d.length; if (n > 15e6) { teGroot = true; break; } delen.push(d); }
    if (teGroot) return json(res, 413, { ok: false, fout: 'Het bestand is te groot om te lezen (maximaal 15 MB).' });
    return json(res, 200, await SCAN.lees(Buffer.concat(delen), type));
  }
  if (pad === '/intern/boekhouding/nieuw' && methode === 'GET') return pagina('Nieuwe boeking', boekViews.formulier(ctx, null, { projecten: boekProjecten(), soort: BOEKSOORT(url.searchParams.get('soort')), vandaag: agenda.vandaag(), scan: SCAN.aan() }));
  const teGroot = (soort) => stuur(res, 413, v.app(ctx, 'Boeking', boekViews.formulier(ctx, null, { fout: 'De bestanden zijn samen te groot (maximaal 40 MB per keer). Er is niets opgeslagen. Kies minder of kleinere bonnen, of voeg ze in meerdere keren toe.', projecten: boekProjecten(), soort })));
  if (pad === '/intern/boekhouding' && methode === 'POST') {
    const { velden: f, bestanden, teGroot: groot } = await mailLees(req, BON_TOTAAL, true);
    if (groot) return teGroot('kosten');
    const r = leesBoeking(f, bestanden, null);
    if (r.fout) return stuur(res, 400, v.app(ctx, 'Nieuwe boeking', boekViews.formulier(ctx, { ...f, betaald: f.betaald === '1' ? 1 : 0 }, { fout: r.fout + (bestanden.some((x) => x.data.length) ? ' Kies de bon(nen) daarna opnieuw.' : ''), projecten: boekProjecten(), soort: BOEKSOORT(f.soort), regels: ruweRegels(f), modus: f.modus === 'excl' ? 'excl' : 'incl' })));
    if (r.nieuweBons.length > BON_AANTAL) return stuur(res, 400, v.app(ctx, 'Nieuwe boeking', boekViews.formulier(ctx, { ...f, betaald: f.betaald === '1' ? 1 : 0 }, { fout: `Je kunt maximaal ${BON_AANTAL} bonnen per boeking toevoegen. Kies de bonnen opnieuw.`, projecten: boekProjecten(), soort: BOEKSOORT(f.soort), regels: ruweRegels(f), modus: r.modus })));
    const o = bewaarBoeking(r, null, [], { user_id: user.id });
    return naar(res, `/intern/boekhouding/${o.id}?ok=nieuw&bons=${o.bonnen}`);
  }
  if ((m = pad.match(/^\/intern\/boekhouding\/(\d+)(?:\/(bewerken|verwijder|betaald|bon))?$/))) {
    const id = Number(m[1]), b = boekEen(id);
    if (!b) return stuur(res, 404, v.app(ctx, 'Niet gevonden', '<p>Deze boeking bestaat niet (meer).</p><p><a href="/intern/boekhouding">Terug naar de boekhouding</a></p>'));
    const rawVan = (x) => BH.regelsVan(x).map((l) => ({ b: BH.komma(l.excl + l.btw), t: l.tarief, c: l.categorie, o: l.omschrijving || '' }));
    const docTitel = b.doc_id ? (q1('SELECT titel, klant FROM documenten WHERE id = ?', b.doc_id) || {}).titel || 'Document' : '';
    if (m[2] === 'bon' && methode === 'GET') return b.bonnen.length ? naar(res, '/intern/boekhouding/bon/' + b.bonnen[0].id) : stuur(res, 404, 'Geen bon');
    if (!m[2] && methode === 'GET') return pagina(b.relatie || 'Boeking', boekViews.detail(ctx, b, { ok: url.searchParams.get('ok'), bonnenToegevoegd: Number(url.searchParams.get('bons')) || 0, doc: docTitel }));
    if (m[2] === 'bewerken' && methode === 'GET') return pagina('Boeking wijzigen', boekViews.formulier(ctx, b, { projecten: boekProjecten(), regels: rawVan(b), modus: 'incl', bonnen: b.bonnen }));
    if (methode === 'POST') {
      if (m[2] === 'betaald') { run('UPDATE boekingen SET betaald = 1, gewijzigd = ? WHERE id = ?', Date.now(), id); return naar(res, '/intern/boekhouding?ok=1&p=' + BH.kwartaalVan(b.datum)); }
      if (m[2] === 'verwijder') { const pads = b.bonnen.map((x) => x.pad).concat(b.bon_pad ? [b.bon_pad] : []); run('DELETE FROM boekingen WHERE id = ?', id); for (const pd of new Set(pads)) fs.rmSync(path.join(BONNEN, path.basename(pd)), { force: true }); return naar(res, '/intern/boekhouding?ok=1&p=' + BH.kwartaalVan(b.datum)); }
      if (m[2] === 'bewerken') {
        const { velden: f, bestanden, teGroot: groot } = await mailLees(req, BON_TOTAAL, true);
        if (groot) return stuur(res, 413, v.app(ctx, 'Boeking wijzigen', boekViews.formulier(ctx, b, { fout: 'De bestanden zijn samen te groot (maximaal 40 MB per keer). Er is niets gewijzigd.', projecten: boekProjecten(), regels: rawVan(b), bonnen: b.bonnen })));
        const wegIds = b.bonnen.filter((x) => f['bonweg_' + x.id] === '1').map((x) => x.id), r = leesBoeking(f, bestanden, b);
        const terug = (fout) => stuur(res, 400, v.app(ctx, 'Boeking wijzigen', boekViews.formulier(ctx, { ...b, ...f, id, betaald: f.betaald === '1' ? 1 : 0, project_id: Number(f.project_id) || null }, { fout, projecten: boekProjecten(), regels: ruweRegels(f), modus: f.modus === 'excl' ? 'excl' : 'incl', bonnen: b.bonnen })));
        if (r.fout) return terug(r.fout + (bestanden.some((x) => x.data.length) ? ' Kies de bon(nen) daarna opnieuw.' : ''));
        if (b.bonnen.length - wegIds.length + r.nieuweBons.length > BON_AANTAL) return terug(`Een boeking kan maximaal ${BON_AANTAL} bonnen hebben.`);
        const o = bewaarBoeking(r, b, wegIds);
        return naar(res, `/intern/boekhouding/${id}?ok=bewerkt&bons=${o.bonnen}`);
      }
    }
  }

  // Contracten: invullen via velden, bekijken en afdrukken als pdf, en ondertekenen door beide aandeelhouders
  const SIGKEY = { Menno: 'menno', 'C.J.': 'cj' };
  const contractHand = (cid) => { const h = {}; for (const r of q('SELECT h.*, u.naam FROM handtekeningen h JOIN users u ON u.id = h.user_id WHERE h.contract_id = ?', cid)) if (SIGKEY[r.naam]) h[SIGKEY[r.naam]] = { png: r.png, tijd: r.tijd, ip: r.ip, hash: r.hash, naam: r.naam, user_id: r.user_id }; return h; };
  // Bedrijfsgegevens (één plek): naam, adres, KvK, btw, IBAN. Documenten nemen er bij het maken een kopie van.
  // Documentenbibliotheek: sjablonen om te starten, daaronder alles wat er is (documenten en het contract tussen de oprichters). /intern/contracten blijft werken.
  if ((pad === '/intern/contracten' || pad === '/intern/documenten') && methode === 'GET') {
    if (pad === '/intern/contracten') return naar(res, '/intern/documenten' + url.search);
    if (CT.sjabloonBestaat() && !q1("SELECT 1 AS x FROM contracten WHERE sleutel = 'samenwerking'")) run("INSERT INTO contracten (sleutel,titel,velden,aangemaakt,gewijzigd) VALUES ('samenwerking','Samenwerkingsovereenkomst Intivo B.V.',?,?,?)", JSON.stringify(CT.standaardVelden()), Date.now(), Date.now());
    const items = [];
    for (const c of q('SELECT c.*, (SELECT COUNT(*) FROM handtekeningen h WHERE h.contract_id = c.id) AS getekend FROM contracten c')) items.push({ href: '/intern/contracten/' + c.id, titel: c.titel, soort: 'Samenwerking (oprichters)', groep: 'Overeenkomsten', gewijzigd: c.gewijzigd, status: c.status === 'ondertekend' ? { k: 'groen', t: 'ondertekend door beiden' } : c.status === 'in ondertekening' ? { k: 'oranje', t: c.getekend + ' van 2 handtekeningen' } : { k: 'grijs', t: 'concept' } });
    const geboekt = new Set(q('SELECT doc_id FROM boekingen WHERE doc_id IS NOT NULL').map((x) => x.doc_id));
    for (const d of q('SELECT * FROM documenten')) { const S = DOCS.SOORTEN[d.soort]; items.push({ href: '/intern/documenten/' + d.id, titel: d.titel + (d.klant ? ' · ' + d.klant : ''), soort: S ? S.label : d.soort, groep: S ? S.groep || 'Brieven en overig' : 'Brieven en overig', gewijzigd: d.gewijzigd, status: docStatusLabel(d, docHand(d.id)), geboekt: geboekt.has(d.id), nummer: (JSON.parse(d.data).velden || {}).nummer || '' }); }
    items.sort((x, y) => y.gewijzigd - x.gewijzigd);
    const groep = DOCS.GROEPEN.includes(url.searchParams.get('groep')) ? url.searchParams.get('groep') : '', zoek = schoon(url.searchParams.get('zoek'), 80).toLowerCase();
    const lijst = items.filter((x) => (!groep || x.groep === groep) && (!zoek || [x.titel, x.soort, x.nummer].join(' ').toLowerCase().includes(zoek)));
    return pagina('Documenten', v.documentenOverzicht(ctx, { items: lijst, groep, zoek, aantalTotaal: items.length, missend: DOCS.bedrijfMissend(bedrijfsgegevens()), sjabloonBestaat: CT.sjabloonBestaat(), voorstellen: voorstellenMetOffertes() }));
  }
  if (pad === '/intern/documenten/bedrijfsgegevens') {
    if (methode === 'GET') return pagina('Bedrijfsgegevens', v.bedrijfsPagina(ctx, bedrijfsgegevens(), { ok: url.searchParams.get('ok') }));
    if (methode === 'POST') {
      const f = await leesBody(req), nieuw = {};
      for (const x of DOCS.BEDRIJF_VELDEN) nieuw[x.key] = schoon(f[x.key], 120).replace(/[{}§<>]/g, '');
      nieuw.iban = nieuw.iban.replace(/\s/g, '').toUpperCase();
      if (!DOCS.ibanGeldig(nieuw.iban)) return stuur(res, 400, v.app(ctx, 'Bedrijfsgegevens', v.bedrijfsPagina(ctx, { ...bedrijfsgegevens(), ...nieuw }, { fout: 'Het IBAN lijkt niet te kloppen (de controlecijfers kloppen niet). Controleer het nummer.' })));
      zetInstelling('bedrijfsgegevens', JSON.stringify(nieuw));
      return naar(res, '/intern/documenten/bedrijfsgegevens?ok=1');
    }
  }
  if ((m = pad.match(/^\/intern\/contracten\/(\d+)(?:\/(document|velden|artikel|teken|wis))?$/))) {
    const cid = Number(m[1]), c = q1('SELECT * FROM contracten WHERE id = ?', cid);
    if (!c || !CT.sjabloonBestaat()) return stuur(res, 404, v.app(ctx, 'Niet gevonden', '<p>Dit contract bestaat niet of het sjabloon staat niet op de server.</p><p><a href="/intern/contracten">Terug naar de contracten</a></p>'));
    const velden = JSON.parse(c.velden || '{}'), hand = contractHand(cid);
    const klaar = hand.menno && hand.cj;
    const toon = (fout) => stuur(res, fout ? 400 : 200, v.app(ctx, c.titel, v.contractPagina(ctx, c, { velden, velddef: CT.VELDEN, doc: CT.rendeer(velden, hand, c.bron), secties: CT.secties(c.bron).map((t, i) => ({ nr: i, naam: CT.sectieNaam(t, i), tekst: t.replace(/\s+$/, '') })), hand, ik: SIGKEY[user.naam] || '', fout, klaar: Boolean(klaar), ok: url.searchParams.get('ok') })));
    if (!m[2] && methode === 'GET') return toon('');
    if (m[2] === 'document' && methode === 'GET') {
      const doc = CT.rendeer(velden, hand, c.bron);
      const html = `<!doctype html><html lang="nl"><head><meta charset="utf-8"><title>${v.esc(c.titel)}</title><meta name="robots" content="noindex"><style>${v.contractCss}</style></head><body class="afdruk"><main class="papier">${doc.html}</main>${url.searchParams.get('print') === '1' ? '<script>window.onload=function(){setTimeout(function(){window.print()},300)}</script>' : ''}</body></html>`;
      return stuur(res, 200, html, { 'Cache-Control': 'no-store' });
    }
    if (m[2] === 'artikel' && methode === 'POST') {
      if (Object.keys(hand).length || c.status === 'ondertekend') return toon('Er is al een handtekening gezet. Wis eerst de handtekeningen om de tekst te wijzigen.');
      const f = await leesBody(req), nr = Number(f.nr);
      const bronNu = c.bron || CT.sjabloon();
      const tekst = f.herstel === '1' ? (CT.secties(CT.sjabloon())[nr] || '') : String(f.tekst || '').slice(0, 20000);
      const r = CT.wijzigSectie(bronNu, nr, tekst);
      if (r.fout) return toon(r.fout);
      run('UPDATE contracten SET bron = ?, gewijzigd = ? WHERE id = ?', r.bron === CT.sjabloon() ? '' : r.bron, Date.now(), cid);
      return naar(res, `/intern/contracten/${cid}?ok=${f.herstel === '1' ? 'hersteld' : 'artikel'}#art${nr}`);
    }
    if (m[2] === 'velden' && methode === 'POST') {
      if (Object.keys(hand).length || c.status === 'ondertekend') return toon('Er is al een handtekening gezet. Wis eerst de handtekeningen om de gegevens te wijzigen.');
      const f = await leesBody(req), nieuw = {};
      for (const d of CT.VELDEN) nieuw[d.key] = schoon(f[d.key], 120).replace(/[{}§]/g, '');
      run('UPDATE contracten SET velden = ?, gewijzigd = ? WHERE id = ?', JSON.stringify(nieuw), Date.now(), cid);
      return naar(res, `/intern/contracten/${cid}?ok=opgeslagen`);
    }
    if (m[2] === 'wis' && methode === 'POST') {
      if (c.status === 'ondertekend') return toon('Dit contract is volledig ondertekend en kan niet meer worden gewijzigd. Maak een nieuw contract voor een wijziging.');
      run('DELETE FROM handtekeningen WHERE contract_id = ?', cid); run("UPDATE contracten SET status = 'concept', hash = '', gewijzigd = ? WHERE id = ?", Date.now(), cid);
      return naar(res, `/intern/contracten/${cid}?ok=gewist`);
    }
    if (m[2] === 'teken' && methode === 'POST') {
      const sk = SIGKEY[user.naam];
      if (!sk) return toon('Alleen Menno en C.J. kunnen dit contract ondertekenen.');
      if (hand[sk]) return toon('Je hebt dit contract al ondertekend.');
      const f = await leesBody(req), png = String(f.png || '');
      if (f.akkoord !== '1') return toon('Vink aan dat je de overeenkomst hebt gelezen en wilt ondertekenen.');
      if (!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(png) || png.length > 150000 || Buffer.from(png.slice(22), 'base64').subarray(0, 4).toString('latin1') !== '\x89PNG') return toon('De handtekening is niet gelukt. Teken opnieuw.');
      const leeg = CT.VELDEN.filter((d) => !String(velden[d.key] || '').trim());
      if (leeg.length) return toon('Vul eerst alle gegevens in: ' + leeg.map((d) => d.label).join(', ') + '.');
      const doc = CT.rendeer(velden, hand, c.bron);
      run('INSERT INTO handtekeningen (contract_id,user_id,png,tijd,ip,agent,hash) VALUES (?,?,?,?,?,?,?)', cid, user.id, png, Date.now(), clientIp(req), String(req.headers['user-agent'] || '').slice(0, 200), doc.hash);
      const nu2 = contractHand(cid);
      if (nu2.menno && nu2.cj) run("UPDATE contracten SET status = 'ondertekend', hash = ?, gewijzigd = ? WHERE id = ?", doc.hash, Date.now(), cid);
      else run("UPDATE contracten SET status = 'in ondertekening', gewijzigd = ? WHERE id = ?", Date.now(), cid);
      const ander = gebruikers.find((u) => u.id !== user.id);
      if (ander) meld(user, req, `${user.naam} heeft ${c.titel} ondertekend`, [`${user.naam} heeft de ${c.titel} ondertekend in het platform.${nu2.menno && nu2.cj ? ' Beide handtekeningen staan er nu op.' : ' Jouw handtekening ontbreekt nog.'}`], `/intern/contracten/${cid}`);
      return naar(res, `/intern/contracten/${cid}?ok=getekend`);
    }
  }

  // Nieuw document (+ op de contractenpagina): offerte, overeenkomst, geheimhouding, leeg document
  // Documentnummer per soort en per jaar: hoogste bestaande nummer + 1 (blijft kloppen als een concept wordt verwijderd)
  // klantnamen uit eerdere documenten, projecten en boekingen als keuzelijst
  const klantenLijst = () => [...new Set([...q('SELECT naam AS n FROM relaties'), ...q("SELECT klant AS n FROM documenten WHERE klant != ''"), ...q("SELECT klant AS n FROM projects WHERE klant != ''"), ...q("SELECT relatie AS n FROM boekingen WHERE soort = 'inkomst' AND relatie != ''")].map((x) => x.n))].sort((x, y) => x.localeCompare(y, 'nl'));
  // Prijsvoorstellen (pdf in data/prijsvoorstellen) en offertes die daaruit gemaakt zijn
  function voorstellenMetOffertes() {
    const docs = q("SELECT id, titel, klant, status, data, gewijzigd FROM documenten WHERE soort = 'offerte' ORDER BY gewijzigd DESC").map((d) => { let b = null; try { b = JSON.parse(d.data).bron || null; } catch (e) { b = null; } return { ...d, bron: b }; });
    const contracten = q("SELECT id, titel, status, data, gewijzigd FROM documenten WHERE soort IN ('platform', 'rcassa') ORDER BY gewijzigd DESC").map((d) => { let b = null; try { b = JSON.parse(d.data).bron || null; } catch (e) { b = null; } return { ...d, bron: b }; });
    const uit = (lijst, p) => lijst.filter((d) => d.bron && d.bron.voorstel === p.sleutel).map((d) => ({ id: d.id, titel: d.titel, status: d.status, keuze: d.bron.omschrijving || '', gewijzigd: d.gewijzigd }));
    return PV.lijst().map((p) => ({ ...p, pdfOk: PV.pdfBestaat(p), offertes: uit(docs, p), contracten: uit(contracten, p) }));
  }
  if ((m = pad.match(/^\/intern\/documenten\/prijsvoorstellen\/([a-z0-9-]+)(?:\/(pdf|offerte|contract))?$/))) {
    const p = PV.vind(m[1]);
    if (!p) return stuur(res, 404, v.app(ctx, 'Niet gevonden', '<p>Dit prijsvoorstel staat niet op de server.</p><p><a href="/intern/documenten">Terug naar de documenten</a></p>'));
    if (!m[2] && methode === 'GET') return pagina(p.titel, v.prijsvoorstelPagina(ctx, voorstellenMetOffertes().find((x) => x.sleutel === p.sleutel), { fout: url.searchParams.get('fout') || '', maak: ['offerte', 'contract'].includes(url.searchParams.get('maak')) ? url.searchParams.get('maak') : '' }));
    if (m[2] === 'pdf' && methode === 'GET') {
      if (!PV.pdfBestaat(p)) return stuur(res, 404, v.app(ctx, 'Niet gevonden', '<p>De pdf van dit prijsvoorstel staat niet op de server.</p>'));
      const data = fs.readFileSync(PV.pdfPad(p));
      res.writeHead(200, { 'Content-Type': 'application/pdf', 'Content-Disposition': `${url.searchParams.get('download') === '1' ? 'attachment' : 'inline'}; filename*=UTF-8''${encodeURIComponent(p.pdf)}`, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, no-cache', 'Content-Length': data.length });
      return res.end(data);
    }
    if (m[2] === 'offerte' && methode === 'POST') {
      const f = await leesBody(req);
      let o;
      try { o = PV.offerteData(p, String(f.optie || ''), String(f.betaalwijze || '')); } catch (e) { return naar(res, `/intern/documenten/prijsvoorstellen/${p.sleutel}?fout=${encodeURIComponent(e.message)}`); }
      const klant = schoon(p.klant, 120).replace(/[{}§]/g, '');
      const data = DOCS.maak('offerte', o.taal, klant, volgnummer('offerte', Number(DOCS.vandaag().slice(0, 4))), bedrijfsgegevens());
      const rel = voorstelRelatie(p, klant);
      if (rel) REL.vulDocument(data, rel, REL.hoofdContact(rel.id), 'offerte');
      data.titel = o.titel; data.regels = o.regels; data.bron = o.bron;
      if (o.artikelen.length) data.artikelen = o.artikelen;
      for (const [k, w] of Object.entries(o.velden)) if (k in data.velden && k !== 'nummer' && k !== 'datum') data.velden[k] = String(w);
      const info = run('INSERT INTO documenten (soort,titel,klant,data,relatie_id,aangemaakt,gewijzigd) VALUES (?,?,?,?,?,?,?)', 'offerte', data.titel, data.klant, JSON.stringify(data), rel ? rel.id : null, Date.now(), Date.now());
      const did = Number(info.lastInsertRowid);
      // in de tijdlijn van het project (als het voorstel bij een project hoort)
      const pr = p.project ? TL.vindProject(p.project) : null;
      if (pr) { try { TL.voegToe({ project_id: pr.id, soort: 'offerte', titel: `Offerte ${data.velden.nummer} gemaakt`, tekst: `Gemaakt uit ${o.bron.omschrijving}. Concept, nog niet verstuurd.`, bron: '/intern/documenten/' + did, user_id: user.id }); } catch (e) { console.error('Tijdlijn bijwerken mislukt:', e.message); } }
      return naar(res, `/intern/documenten/${did}?ok=uitvoorstel`);
    }
    // Contract maken uit het voorstel: gekozen optie en betaalwijze; prijsregels uit de offerte van die optie als die er is
    if (m[2] === 'contract' && methode === 'POST') {
      const f = await leesBody(req), optie = String(f.optie || ''), betaal = String(f.betaalwijze || '');
      const offertes = q("SELECT id, status, data, gewijzigd FROM documenten WHERE soort = 'offerte' ORDER BY gewijzigd DESC").map((d) => ({ ...d, data: JSON.parse(d.data) })).filter((d) => d.data.bron && d.data.bron.voorstel === p.sleutel && d.data.bron.optie === optie);
      const offerte = offertes.find((d) => d.status === 'ondertekend') || offertes[0] || null;
      let c;
      try { c = PV.contractData(p, optie, betaal, offerte); } catch (e) { return naar(res, `/intern/documenten/prijsvoorstellen/${p.sleutel}?fout=${encodeURIComponent(e.message)}`); }
      const klant = schoon(p.klant, 120).replace(/[{}§]/g, '');
      const data = DOCS.maak(c.soort, c.taal, klant, volgnummer(c.soort, Number(DOCS.vandaag().slice(0, 4))), bedrijfsgegevens());
      // KvK, adres en vertegenwoordiger uit het klantenbestand
      const rel = voorstelRelatie(p, klant);
      if (rel) REL.vulDocument(data, rel, REL.hoofdContact(rel.id), c.soort);
      const vul = (x) => String(x || '').replace(/\{\{(\w+)\}\}/g, (mm, k) => (k in c.vervang ? c.vervang[k] : mm));
      if (c.soort === 'rcassa') {
        data.artikelen = PV.rcassaAanpassen(data.artikelen, p, optie, betaal);
        if (f.website === '1') { data.artikelen = PV.rcassaWebsite(data.artikelen); if ('one_com' in data.velden) data.velden.one_com = 'Intivo (inbegrepen in het websitepakket, artikel 7.11)'; c.bron.website = true; c.bron.omschrijving += ', met website'; }
        const bw = (p.betaalwijzen || []).find((x) => x.sleutel === betaal);
        if (bw && 'betaalwijze' in data.velden) data.velden.betaalwijze = bw.naam;
      } else {
        data.artikelen = data.artikelen.map((a) => ({ ...a, t: vul(a.t), x: vul(a.x) }));
        data.regels = c.regels;
      }
      if (offerte) { const ov = offerte.data.velden || {}; for (const k of ['contact', 'btw', 'betaal_dagen']) if (ov[k] && k in data.velden && !(k === 'contact' && (c.soort === 'rcassa' || data.velden.contact))) data.velden[k] = String(ov[k]); if (offerte.data.email && !data.email) data.email = offerte.data.email; }
      data.bron = c.bron;
      const info = run('INSERT INTO documenten (soort,titel,klant,data,relatie_id,aangemaakt,gewijzigd) VALUES (?,?,?,?,?,?,?)', c.soort, data.titel, data.klant, JSON.stringify(data), rel ? rel.id : null, Date.now(), Date.now());
      const did = Number(info.lastInsertRowid);
      const pr = p.project ? TL.vindProject(p.project) : null;
      if (pr) { try { TL.voegToe({ project_id: pr.id, soort: 'offerte', titel: `Contract ${data.velden.nummer || ''} gemaakt`.replace('  ', ' '), tekst: `Gemaakt uit ${c.bron.omschrijving}${offerte ? ' (prijzen uit offerte ' + ((offerte.data.velden || {}).nummer || '') + ')' : ''}. Concept.`, bron: '/intern/documenten/' + did, user_id: user.id }); } catch (e) { console.error('Tijdlijn bijwerken mislukt:', e.message); } }
      return naar(res, `/intern/documenten/${did}?ok=contractuitvoorstel`);
    }
    return stuur(res, 404, v.app(ctx, 'Niet gevonden', '<p>Deze pagina bestaat niet.</p>'));
  }

  if ((pad === '/intern/contracten/nieuw' || pad === '/intern/documenten/nieuw') && methode === 'GET') return pagina('Nieuw document', v.nieuwDocument(ctx, url.searchParams.get('soort') || '', { klanten: klantenLijst(), klant: schoon(url.searchParams.get('klant'), 120), deal: Number(url.searchParams.get('deal')) || 0, missend: DOCS.bedrijfMissend(bedrijfsgegevens()) }));
  if ((pad === '/intern/contracten/nieuw' || pad === '/intern/documenten/nieuw') && methode === 'POST') {
    const f = await leesBody(req), soort = kies(f.soort, Object.keys(DOCS.SOORTEN).filter((k) => !DOCS.SOORTEN[k].verborgen), 'vrij'), taal = f.taal === 'en' ? 'en' : 'nl', klant = schoon(f.klant, 120).replace(/[{}§]/g, '');
    if (!klant) return naar(res, '/intern/documenten/nieuw?soort=' + soort);
    const data = DOCS.maak(soort, taal, klant, volgnummer(soort, Number(DOCS.vandaag().slice(0, 4))), bedrijfsgegevens());
    // gegevens uit het klantenbestand (een nieuwe naam komt erin, behalve bij een brief of leeg document aan iemand die geen klant is)
    const rel = ['brief', 'vrij'].includes(soort) ? REL.vindNaam(klant) : REL.vindOfMaak(klant, ctx.bedrijf === 'Wijntje' ? 'Wijntje' : 'Intivo');
    if (rel) REL.vulDocument(data, rel, REL.hoofdContact(rel.id), soort);
    const vanDeal = REL.deal(f.deal);
    if (vanDeal && rel && vanDeal.relatie_id === rel.id) data.deal_id = vanDeal.id; // versturen en tekenen werken de deal bij
    // wat het klantenbestand nog niet heeft: uit het laatste document voor dezelfde klant
    const eerder = q('SELECT data FROM documenten WHERE klant = ? COLLATE NOCASE ORDER BY gewijzigd DESC LIMIT 1', data.klant)[0];
    if (eerder) { try { const o = JSON.parse(eerder.data); for (const k of ['contact', 'klant_adres', 'klant_plaats', 'klant_btw']) if (o.velden && o.velden[k] && k in data.velden && !data.velden[k]) data.velden[k] = o.velden[k]; if (o.email && !data.email) data.email = o.email; } catch (e) { /* oud document zonder bruikbare gegevens */ } }
    const info = run('INSERT INTO documenten (soort,titel,klant,data,relatie_id,aangemaakt,gewijzigd) VALUES (?,?,?,?,?,?,?)', soort, data.titel, data.klant, JSON.stringify(data), rel ? rel.id : null, Date.now(), Date.now());
    return naar(res, '/intern/documenten/' + Number(info.lastInsertRowid));
  }
  if ((m = pad.match(/^\/intern\/documenten\/(\d+)(?:\/(document|pdf|opslaan|regels|artikelen|teken|versturen|concept|verwijder|dupliceer|definitief|boek|klantgegevens))?$/))) {
    const did = Number(m[1]), d = q1('SELECT * FROM documenten WHERE id = ?', did);
    if (!d || !DOCS.SOORTEN[d.soort]) return stuur(res, 404, v.app(ctx, 'Niet gevonden', '<p>Dit document bestaat niet.</p><p><a href="/intern/documenten">Terug naar de documenten</a></p>'));
    const S = DOCS.SOORTEN[d.soort], hand = docHand(did), vergrendeld = Object.keys(hand).length > 0 || d.status === 'definitief' || d.status === 'ondertekend', ik = SIGKEY[user.naam] || '';
    let data = JSON.parse(d.data);
    // zolang het document niet vergrendeld is, volgt het de actuele bedrijfsgegevens (instellingen)
    if (!vergrendeld) { const bg = bedrijfsgegevens(); if (JSON.stringify(data.bedrijf || {}) !== JSON.stringify(bg)) { data = { ...data, bedrijf: bg }; run('UPDATE documenten SET data = ? WHERE id = ?', JSON.stringify(data), did); } }
    const boeking = q1('SELECT id FROM boekingen WHERE doc_id = ?', did);
    const link = d.token ? `${SECURE ? 'https' : 'http'}://${req.headers.host}/ondertekenen/${d.token}` : '';
    const missend = S.bedrijfNodig ? DOCS.bedrijfMissend(data.bedrijf) : S.kop ? DOCS.bedrijfMissend(data.bedrijf, ['naam', 'adres', 'plaats']) : [];
    const toon = (fout) => stuur(res, fout ? 400 : 200, v.app(ctx, data.titel, v.documentPagina(ctx, d, { ...data }, { hand, ik, fout, link, ok: url.searchParams.get('ok'), boeking: boeking ? boeking.id : 0, missend, vergrendeld })));
    const live = req.headers['x-live'] === '1';
    const bewaar = (nieuw, ok) => {
      run('UPDATE documenten SET titel = ?, klant = ?, data = ?, relatie_id = (SELECT id FROM relaties WHERE naam = ? COLLATE NOCASE), gewijzigd = ? WHERE id = ?', nieuw.titel, nieuw.klant, JSON.stringify(nieuw), nieuw.klant, Date.now(), did);
      if (live) return json(res, 200, { ok: true, html: DOCS.rendeer(d, nieuw, hand, { bewerk: true }).html });
      return naar(res, `/intern/documenten/${did}?ok=${ok}`);
    };
    const net = (x, max) => schoon(x, max).replace(/[{}§]/g, '');
    if (!m[2] && methode === 'GET') return toon('');
    if (m[2] === 'pdf' && methode === 'GET') {
      try { const p = await docPdf(did); res.writeHead(200, { 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(p.naam)}`, 'Cache-Control': 'no-store', 'Content-Length': p.data.length }); return res.end(p.data); } catch (e) { return toon('De pdf kon niet worden gemaakt: ' + e.message); }
    }
    if (m[2] === 'document' && methode === 'GET') {
      const html = docAfdruk(d, data, hand).replace('</body>', `${url.searchParams.get('print') === '1' ? '<script>window.onload=function(){setTimeout(function(){window.print()},300)}</script>' : ''}</body>`);
      return stuur(res, 200, html, { 'Cache-Control': 'no-store' });
    }
    if (methode !== 'POST' || !m[2]) return stuur(res, 404, v.app(ctx, 'Niet gevonden', '<p>Deze pagina bestaat niet.</p>'));
    if (['opslaan', 'regels', 'artikelen', 'klantgegevens'].includes(m[2]) && vergrendeld) return live ? json(res, 409, { ok: false }) : toon(d.status === 'definitief' ? 'Dit document is definitief. Ga terug naar concept om het aan te passen.' : 'Er staat al een handtekening onder dit document. Ga terug naar concept om het aan te passen.');
    if (m[2] === 'opslaan') {
      const f = await leesBody(req), nieuw = { ...data, velden: { ...data.velden } };
      nieuw.titel = net(f.titel, 160) || data.titel; nieuw.klant = net(f.klant, 120); nieuw.email = net(f.email, 120);
      for (const x of S.velden) { let w = net(f[x.key], 120); if (x.type === 'date' && w && !/^\d{4}-\d{2}-\d{2}$/.test(w)) w = ''; nieuw.velden[x.key] = w; }
      return bewaar(nieuw, 'opgeslagen');
    }
    if (m[2] === 'klantgegevens') {
      await leesBody(req);
      const rel = REL.vindOfMaak(data.klant, 'Intivo');
      if (!rel) return toon('Vul eerst de naam van de klant in.');
      const nieuw = REL.vulDocument({ ...data, velden: { ...data.velden } }, rel, REL.hoofdContact(rel.id), d.soort);
      return bewaar(nieuw, 'klantgegevens');
    }
    if (m[2] === 'regels') {
      const f = await leesBody(req), regels = [];
      for (let i = 0; i < 40; i++) { const o = net(String(f['r' + i + '_o'] ?? '').replace(/\r\n?/g, '\n'), 300); if (!o) continue; regels.push({ o, aantal: net(f['r' + i + '_n'], 20), eenheid: net(f['r' + i + '_e'], 40), prijs: net(f['r' + i + '_p'], 20), soort: kies(f['r' + i + '_s'], ['eenmalig', 'maandelijks', 'variabel'], 'eenmalig'), ...(S.factuur ? { btw: kies(f['r' + i + '_b'], DOCS.FACT_BTW.map((x) => x.code), '21') } : {}) }); }
      return bewaar({ ...data, regels }, 'regels');
    }
    if (m[2] === 'artikelen') {
      const f = await leesBody(req); let art = [];
      for (let i = 0; i < 40 && f['a' + i + '_t'] !== undefined; i++) art.push({ i, weg: f['a' + i + '_d'] === '1', t: net(f['a' + i + '_t'], 160), x: String(f['a' + i + '_x'] || '').replace(/\r\n?/g, '\n').replace(/§/g, '').slice(0, 6000), type: ['prijs', 'los'].includes(f['a' + i + '_y']) ? f['a' + i + '_y'] : '' });
      art = art.filter((a) => !a.weg);
      const act = String(f.actie || ''), mm = act.match(/^(up|down)(\d+)$/);
      if (mm) { const pos = art.findIndex((a) => a.i === Number(mm[2])), nw = pos + (mm[1] === 'up' ? -1 : 1); if (pos >= 0 && nw >= 0 && nw < art.length) [art[pos], art[nw]] = [art[nw], art[pos]]; }
      if (act === 'nieuw') art.push({ i: 99, t: 'Nieuw artikel', x: '', type: '' });
      return bewaar({ ...data, artikelen: art.map(({ t, x, type }) => ({ t, x, type })) }, 'artikelen');
    }
    if (m[2] === 'dupliceer') {
      // kopie als nieuw concept: nieuw nummer, datum van vandaag, zonder handtekeningen en link
      const kopie = JSON.parse(JSON.stringify(data));
      kopie.bedrijf = bedrijfsgegevens(); kopie.velden = { ...kopie.velden };
      if ('nummer' in kopie.velden) kopie.velden.nummer = volgnummer(d.soort, Number(DOCS.vandaag().slice(0, 4)));
      if ('datum' in kopie.velden) kopie.velden.datum = DOCS.vandaag();
      const info = run('INSERT INTO documenten (soort,titel,klant,data,aangemaakt,gewijzigd) VALUES (?,?,?,?,?,?)', d.soort, kopie.titel, kopie.klant, JSON.stringify(kopie), Date.now(), Date.now());
      return naar(res, `/intern/documenten/${Number(info.lastInsertRowid)}?ok=gedupliceerd`);
    }
    if (m[2] === 'definitief') {
      if (S.tekenen !== false) return toon('Dit document wordt ondertekend; het wordt vastgelegd door te ondertekenen.');
      if (d.status === 'definitief') return naar(res, `/intern/documenten/${did}`);
      const missen = DOCS.leeg(d, data);
      if (missen.length) return toon('Vul eerst alles in: ' + missen.join(', ') + '.');
      if (S.bedrijfNodig) { const mb = DOCS.bedrijfMissend(data.bedrijf); if (mb.length) return toon('Vul eerst de bedrijfsgegevens in (zie Bedrijfsgegevens): ' + mb.join(', ') + '.'); }
      const doc = DOCS.rendeer(d, data, {});
      run("UPDATE documenten SET status = 'definitief', hash = ?, gewijzigd = ? WHERE id = ?", doc.hash, Date.now(), did);
      return naar(res, `/intern/documenten/${did}?ok=definitief`);
    }
    if (m[2] === 'boek') {
      // Boek als inkomst: één regel per btw-tarief uit de factuur (creditnota: negatief), categorie Omzet volgens het tarief
      if (!S.factuur) return toon('Alleen een factuur of creditnota kan als inkomst worden geboekt.');
      if (d.status !== 'definitief') return toon('Maak de factuur eerst definitief, daarna kun je hem boeken.');
      if (boeking) return naar(res, `/intern/boekhouding/${boeking.id}`);
      const ft = DOCS.factuurTotalen(data), teken = d.soort === 'creditnota' ? -1 : 1, regels = [];
      for (const x of DOCS.FACT_BTW) if (ft.per[x.code] && (ft.per[x.code].excl || ft.per[x.code].btw)) regels.push({ tarief: x.code, excl: teken * ft.per[x.code].excl, btw: teken * ft.per[x.code].btw, categorie: BH.nieuweCategorie('', 'inkomst', x.code), omschrijving: '' });
      if (!regels.length) return toon('De factuur heeft geen bedragen om te boeken.');
      const vl = data.velden || {};
      const w = { datum: vl.datum, soort: 'inkomst', bedrijf: ctx.bedrijf === 'Alles' ? 'Intivo' : ctx.bedrijf, relatie: data.klant, omschrijving: (d.soort === 'creditnota' ? 'Creditnota' : 'Factuur') + (vl.nummer ? ' ' + vl.nummer : '') + (d.soort === 'creditnota' && vl.factuur_nr ? ' (betreft ' + vl.factuur_nr + ')' : ''), factuurnr: vl.nummer || '', betaald: 0, project_id: null };
      const o = bewaarBoeking({ w, regels, nieuweBons: [] }, null, [], { doc_id: did, user_id: user.id });
      return naar(res, `/intern/boekhouding/${o.id}?ok=nieuw&bons=0`);
    }
    if (m[2] === 'teken') {
      if (S.tekenen === false) return toon('Dit document hoeft niet ondertekend te worden. Gebruik "Definitief maken".');
      if (!ik) return toon('Alleen Menno en C.J. kunnen namens Intivo ondertekenen.');
      if (hand[ik]) return toon('Je hebt dit document al ondertekend.');
      const f = await leesBody(req), png = String(f.png || '');
      if (f.akkoord !== '1') return toon('Vink aan dat je het document hebt gelezen en wilt ondertekenen.');
      if (!pngOk(png)) return toon('De handtekening is niet gelukt. Teken opnieuw.');
      const missen = DOCS.leeg(d, data);
      if (missen.length) return toon('Vul eerst alles in: ' + missen.join(', ') + '.');
      const doc = DOCS.rendeer(d, data, {});
      run('INSERT INTO doc_handtekeningen (doc_id,partij,naam,png,tijd,ip,agent,hash) VALUES (?,?,?,?,?,?,?,?)', did, ik, DOC_NAMEN[ik], png, Date.now(), clientIp(req), String(req.headers['user-agent'] || '').slice(0, 200), doc.hash);
      run('UPDATE documenten SET hash = ?, gewijzigd = ? WHERE id = ?', doc.hash, Date.now(), did);
      const ander = gebruikers.find((u) => u.id !== user.id);
      if (ander) meld(user, req, `${user.naam} heeft ${data.titel} ondertekend`, [`${user.naam} heeft ${data.titel} (${data.klant}) ondertekend namens Intivo.`], `/intern/documenten/${did}`);
      // "Ondertekenen en verzenden": meteen de link maken en de mail openen in intern (nog niet versturen)
      if (f.na === 'mail') { run("UPDATE documenten SET token = ?, status = 'verstuurd', gewijzigd = ? WHERE id = ?", d.token || crypto.randomBytes(16).toString('hex'), Date.now(), did); if (d.status !== 'verstuurd') dealNaDocument(d, data, 'verstuurd', user.id); return naar(res, '/intern/mail/nieuw?doc=' + did); }
      return naar(res, `/intern/documenten/${did}?ok=getekend`);
    }
    if (m[2] === 'versturen') {
      if (S.tekenen === false) return toon('Dit document hoeft niet ondertekend te worden.');
      if (!(hand.menno || hand.cj)) return toon('Onderteken eerst namens Intivo, daarna maak je de link.');
      const missen = DOCS.leeg(d, data);
      if (missen.length) return toon('Vul eerst alles in: ' + missen.join(', ') + '.');
      run("UPDATE documenten SET token = ?, status = 'verstuurd', gewijzigd = ? WHERE id = ?", d.token || crypto.randomBytes(16).toString('hex'), Date.now(), did);
      if (d.status !== 'verstuurd') dealNaDocument(d, data, 'verstuurd', user.id);
      if ((await leesBody(req)).na === 'mail') return naar(res, '/intern/mail/nieuw?doc=' + did);
      return naar(res, `/intern/documenten/${did}?ok=verstuurd`);
    }
    if (m[2] === 'concept') {
      if (d.status === 'ondertekend') return toon('Dit document is door beide partijen ondertekend en kan niet meer worden gewijzigd. Maak een nieuw document voor een wijziging.');
      if (boeking) return toon('Dit document staat al in de boekhouding. Verwijder eerst die boeking als je het wilt aanpassen, of maak een creditnota.');
      run('DELETE FROM doc_handtekeningen WHERE doc_id = ?', did); run("UPDATE documenten SET status = 'concept', token = '', hash = '', gewijzigd = ? WHERE id = ?", Date.now(), did);
      return naar(res, `/intern/documenten/${did}?ok=concept`);
    }
    if (m[2] === 'verwijder') {
      if (vergrendeld || d.status !== 'concept') return toon('Alleen een concept zonder handtekeningen kan worden verwijderd.');
      run('DELETE FROM documenten WHERE id = ?', did);
      return naar(res, '/intern/documenten');
    }
  }

  // Urenregistratie
  const urenSql = 'SELECT u.*, us.naam AS wie, p.naam AS project FROM uren u JOIN users us ON us.id = u.user_id LEFT JOIN projects p ON p.id = u.project_id';
  const urenProjecten = () => q(`SELECT id, naam, bedrijf FROM projects WHERE status != 'Afgerond' AND ${filter[0]} ORDER BY naam`, ...filter[1]);
  const urenWaarden = (f, r, bestaand) => {
    const pr = Number(f.project_id) ? q1('SELECT id, bedrijf FROM projects WHERE id = ?', Number(f.project_id)) : null;
    return { ...r.waarden, project_id: pr ? pr.id : null, bedrijf: pr ? pr.bedrijf : kies(f.bedrijf, BEDRIJVEN, bestaand ? bestaand.bedrijf : 'Intivo') };
  };

  // Hele week uren in één keer invullen
  if (pad === '/intern/uren/week' && methode === 'GET') {
    const vandaag = agenda.vandaag(), wk = url.searchParams.get('week');
    const start = U.maandag(wk && agenda.geldigeDatum(wk) ? wk : vandaag);
    const week = q('SELECT u.*, p.naam AS project FROM uren u LEFT JOIN projects p ON p.id = u.project_id WHERE u.user_id = ? AND u.datum >= ? AND u.datum <= ? ORDER BY u.id', user.id, start, U.plusDagen(start, 6));
    const vorige = url.searchParams.get('kopieer') === '1' ? q('SELECT * FROM uren WHERE user_id = ? AND datum >= ? AND datum <= ? ORDER BY id', user.id, U.plusDagen(start, -7), U.plusDagen(start, -1)) : [];
    const dagen = Array.from({ length: 7 }, (_, i) => {
      const datum = U.plusDagen(start, i), eerder = vorige.filter((x) => x.datum === U.plusDagen(datum, -7));
      return { datum, bestaand: week.filter((x) => x.datum === datum), voor: eerder.length ? { minuten: eerder.reduce((a, x) => a + x.minuten, 0), project_id: eerder[0].project_id, omschrijving: eerder[0].omschrijving } : null };
    });
    return pagina('Hele week invullen', v.urenWeek(ctx, { start, dagen, projecten: urenProjecten(), doel: Number(instelling('uren_doel_' + user.id)) || 0, bestaandMin: week.reduce((a, x) => a + x.minuten, 0), vandaag }));
  }
  if (pad === '/intern/uren/week' && methode === 'POST') {
    const f = await leesBody(req);
    const start = U.maandag(agenda.geldigeDatum(f.week) ? f.week : agenda.vandaag()), nu = Date.now(), nieuw = [];
    for (let i = 0; i < 7; i++) {
      if (!schoon(f['u' + i], 20)) continue;
      const r = U.leesRegel({ datum: U.plusDagen(start, i), uren: f['u' + i], omschrijving: f['o' + i], factureerbaar: '' }, schoon);
      if (r.fout) return stuur(res, 400, v.app(ctx, 'Hele week invullen', '<div class="kop"><h1>Hele week invullen</h1></div><div class="paneel"><b>' + ['Maandag', 'Dinsdag', 'Woensdag', 'Donderdag', 'Vrijdag', 'Zaterdag', 'Zondag'][i] + ': ' + r.fout + '</b><p style="margin:8px 0 0"><a href="/intern/uren/week?week=' + start + '">Terug naar de week</a></p></div>'));
      nieuw.push({ ...urenWaarden({ project_id: f['p' + i], bedrijf: '' }, r, null), i });
    }
    const doel = Math.max(0, Math.min(80, parseInt(f.doel, 10) || 0));
    zetInstelling('uren_doel_' + user.id, doel ? String(doel) : '');
    for (const w of nieuw) run('INSERT INTO uren (user_id,datum,minuten,bedrijf,project_id,omschrijving,factureerbaar,aangemaakt,gewijzigd) VALUES (?,?,?,?,?,?,?,?,?)', user.id, w.datum, w.minuten, w.bedrijf, w.project_id, w.omschrijving, 0, nu, nu);
    return naar(res, '/intern/uren?week=' + start);
  }
  if (pad === '/intern/uren' && methode === 'GET') {
    const vandaag = agenda.vandaag();
    const wk = url.searchParams.get('week');
    const start = U.maandag(wk && agenda.geldigeDatum(wk) ? wk : vandaag), einde = U.plusDagen(start, 6);
    const mq = url.searchParams.get('maand');
    const maand = U.geldigeMaand(mq) ? mq : U.plusDagen(start, 3).slice(0, 7);
    const rijen = q(`${urenSql} WHERE u.datum >= ? AND u.datum <= ? AND ${filter[0].replace('bedrijf', 'u.bedrijf')} ORDER BY u.datum DESC, u.id DESC`, start, einde, ...filter[1]);
    const maandRijen = q(`${urenSql} WHERE u.datum >= ? AND u.datum <= ? AND ${filter[0].replace('bedrijf', 'u.bedrijf')}`, maand + '-01', maand + '-31', ...filter[1]);
    return pagina('Uren', v.urenOverzicht(ctx, { start, einde, rijen, projecten: urenProjecten(), maand, maandRijen, vandaag, doel: Number(instelling('uren_doel_' + user.id)) || 0 }));
  }
  if (pad === '/intern/uren/export' && methode === 'GET') {
    const mq = url.searchParams.get('maand');
    const maand = U.geldigeMaand(mq) ? mq : agenda.vandaag().slice(0, 7);
    const rijen = q(`${urenSql} WHERE u.datum >= ? AND u.datum <= ? AND ${filter[0].replace('bedrijf', 'u.bedrijf')} ORDER BY u.datum, u.id`, maand + '-01', maand + '-31', ...filter[1]);
    res.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="uren-${maand}.csv"`, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    return res.end(U.maakCsv(rijen));
  }
  if (pad === '/intern/uren' && methode === 'POST') {
    const f = await leesBody(req);
    const r = U.leesRegel(f, schoon);
    if (r.fout) return stuur(res, 400, v.app(ctx, 'Uren', v.urenForm(ctx, urenProjecten(), { ...f }, r.fout, agenda.vandaag())));
    const w = urenWaarden(f, r, null), nu = Date.now();
    run('INSERT INTO uren (user_id,datum,minuten,bedrijf,project_id,omschrijving,factureerbaar,aangemaakt,gewijzigd) VALUES (?,?,?,?,?,?,?,?,?)', user.id, w.datum, w.minuten, w.bedrijf, w.project_id, w.omschrijving, w.factureerbaar, nu, nu);
    return naar(res, '/intern/uren?week=' + w.datum);
  }
  if ((m = pad.match(/^\/intern\/uren\/(\d+)\/(bewerken|verwijder)$/))) {
    const id = Number(m[1]);
    const x = q1('SELECT * FROM uren WHERE id = ?', id);
    if (!x) return stuur(res, 404, v.app(ctx, 'Niet gevonden', '<p>Deze regel bestaat niet (meer).</p>'));
    if (x.user_id !== user.id) return stuur(res, 403, v.app(ctx, 'Uren', '<p>Je kunt alleen je eigen uren wijzigen.</p><p><a href="/intern/uren">Terug naar de uren</a></p>'));
    if (methode === 'GET' && m[2] === 'bewerken') return pagina('Uren wijzigen', '<div class="kop"><h1>Uren wijzigen</h1></div>' + v.urenForm(ctx, urenProjecten(), x));
    if (methode === 'POST') {
      if (m[2] === 'verwijder') run('DELETE FROM uren WHERE id = ?', id);
      else {
        const f = await leesBody(req);
        const r = U.leesRegel(f, schoon);
        if (r.fout) return stuur(res, 400, v.app(ctx, 'Uren wijzigen', '<div class="kop"><h1>Uren wijzigen</h1></div>' + v.urenForm(ctx, urenProjecten(), { ...x, ...f, id, minuten: 0 }, r.fout)));
        const w = urenWaarden(f, r, x);
        run('UPDATE uren SET datum=?, minuten=?, bedrijf=?, project_id=?, omschrijving=?, factureerbaar=?, gewijzigd=? WHERE id=?', w.datum, w.minuten, w.bedrijf, w.project_id, w.omschrijving, w.factureerbaar, Date.now(), id);
      }
      return naar(res, '/intern/uren?week=' + x.datum);
    }
  }

  if (pad === '/intern/teller' && methode === 'GET') return stuur(res, 200, JSON.stringify({ n: aandacht(user).filter((x) => x.niveau !== 'laag').length }), { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  // Pushmeldingen op de telefoon of computer
  const PUSH_HOSTS = /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9.-]+\.push\.apple\.com|[a-z0-9.-]+\.notify\.windows\.com)$/;
  if (pad === '/intern/push/sleutel' && methode === 'GET') return stuur(res, 200, JSON.stringify({ pub: push.publiek() }), { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  if (pad === '/intern/push/abonneer' && methode === 'POST') {
    const f = await leesBody(req);
    let ep; try { ep = new URL(f.endpoint); } catch { ep = null; }
    if (!ep || ep.protocol !== 'https:' || !PUSH_HOSTS.test(ep.hostname) || String(f.endpoint).length > 1000 || Buffer.from(String(f.p256dh), 'base64url').length !== 65 || Buffer.from(String(f.auth), 'base64url').length !== 16) return stuur(res, 400, 'Ongeldig abonnement');
    const apparaat = /iPhone|iPad/.test(req.headers['user-agent'] || '') ? 'iPhone of iPad' : /Android/.test(req.headers['user-agent'] || '') ? 'Android' : /Mac/.test(req.headers['user-agent'] || '') ? 'Mac' : 'Computer';
    run('INSERT INTO push_abonnementen (user_id,endpoint,p256dh,auth,apparaat,aangemaakt) VALUES (?,?,?,?,?,?) ON CONFLICT(endpoint) DO UPDATE SET user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth', user.id, ep.href, f.p256dh, f.auth, apparaat, Date.now());
    return stuur(res, 200, 'ok', { 'Content-Type': 'text/plain' });
  }
  if (pad === '/intern/push/stop' && methode === 'POST') {
    const f = await leesBody(req);
    run('DELETE FROM push_abonnementen WHERE endpoint = ? AND user_id = ?', String(f.endpoint || ''), user.id);
    return stuur(res, 200, 'ok', { 'Content-Type': 'text/plain' });
  }
  if (pad === '/intern/push/test' && methode === 'POST') {
    const n = q1('SELECT COUNT(*) AS n FROM push_abonnementen WHERE user_id = ?', user.id).n;
    if (n) await push.naarGebruikers([user.id], { titel: 'Testmelding', tekst: 'Pushmeldingen werken op dit apparaat.', url: '/intern/meldingen', tag: 'test' });
    return naar(res, '/intern/meldingen?push=' + (n ? 'test' : 'geen'));
  }

  // Meldingen: eigen e-mailadres en testmail
  if (pad === '/intern/meldingen' && methode === 'GET') {
    return pagina('Meldingen', v.meldingen(ctx, { mail: instelling('meld_mail_' + user.id), aan: instelling('meld_aan_' + user.id) !== '0', smtp: mail.ingesteld(), test: url.searchParams.get('test'), pushTest: url.searchParams.get('push'), apparaten: q('SELECT apparaat, aangemaakt FROM push_abonnementen WHERE user_id = ?', user.id), opgeslagen: url.searchParams.get('ok') === '1' }));
  }
  if (pad === '/intern/meldingen' && methode === 'POST') {
    const f = await leesBody(req);
    const adres = schoon(f.mail, 200);
    if (adres && !geldigeMail(adres)) return stuur(res, 400, v.app(ctx, 'Meldingen', v.meldingen(ctx, { mail: adres, aan: f.aan === '1', smtp: mail.ingesteld(), fout: 'Dit e-mailadres lijkt niet te kloppen.' })));
    zetInstelling('meld_mail_' + user.id, adres);
    zetInstelling('meld_aan_' + user.id, f.aan === '1' ? '1' : '0');
    return naar(res, '/intern/meldingen?ok=1');
  }
  if (pad === '/intern/meldingen/test' && methode === 'POST') {
    const adres = instelling('meld_mail_' + user.id);
    if (!adres) return naar(res, '/intern/meldingen?test=geenadres');
    try {
      await mail.verstuur({ onderwerp: 'Testmelding van Intivo intern', tekst: `Hoi ${user.naam},\n\nDit is een testmail van het interne platform. Komt deze aan, dan werken de meldingen.`, aan: adres, afzender: 'Intivo intern' });
      return naar(res, '/intern/meldingen?test=ok');
    } catch (e) { console.error('Testmail mislukt:', e.message); return naar(res, '/intern/meldingen?test=mislukt'); }
  }

  // Alle feedback bij elkaar (demo's en salesdecks)
  if (pad === '/intern/alle-feedback' && methode === 'GET') {
    const sp = url.searchParams, status = ['open', 'klaar'].includes(sp.get('status')) ? sp.get('status') : sp.get('status') === 'alle' ? 'alle' : 'open';
    const bron = sp.get('bron') || '', wie = Number(sp.get('wie')) || 0;
    const alle = q('SELECT f.*, u.naam AS wie FROM demo_feedback f JOIN users u ON u.id = f.user_id ORDER BY f.aangemaakt');
    const bronnen = [...new Set(alle.map((f) => f.demo))].map((k) => ({ sleutel: k, naam: (DEMOS[k] ? DEMOS[k].naam : ((SALESDECKS.find((d) => 'deck-' + d.sleutel === k) || {}).naam || k)), soort: DEMOS[k] ? 'Demo' : 'Salesdeck', pad: DEMOS[k] ? '/intern/' + k : '/intern/salesdecks' }));
    const info = Object.fromEntries(bronnen.map((b) => [b.sleutel, b]));
    const tops = alle.filter((f) => !f.parent_id);
    const tel = { open: tops.filter((f) => f.status === 'open').length, klaar: tops.filter((f) => f.status !== 'open').length, alle: tops.length };
    const items = tops.filter((f) => (status === 'alle' || (status === 'open') === (f.status === 'open')) && (!bron || f.demo === bron) && (!wie || f.user_id === wie)).reverse()
      .map((f) => ({ id: f.id, bron: info[f.demo], onderdeel: f.onderdeel, wie: f.wie, mijn: f.user_id === user.id, tekst: f.tekst, status: f.status, tijd: f.aangemaakt, reacties: alle.filter((x) => x.parent_id === f.id).map((x) => ({ id: x.id, wie: x.wie, mijn: x.user_id === user.id, tekst: x.tekst, tijd: x.aangemaakt })) }));
    return pagina('Feedback', v.feedbackOverzicht(ctx, { items, status, bron, wie, bronnen, tel }));
  }

  // Feedback bij de demo's (opmerkingen per onderdeel, met reacties en "afgehandeld")
  // Feedback kan bij een demo (sleutel = naam van de demo) en bij een salesdeck (sleutel = 'deck-' en de naam van het deck)
  const feedbackDoel = (k) => (DEMOS[k] ? { naam: 'de demo ' + DEMOS[k].naam, pad: '/intern/' + k } : (/^deck-/.test(k) && SALESDECKS.find((d) => 'deck-' + d.sleutel === k)) ? { naam: 'het salesdeck ' + SALESDECKS.find((d) => 'deck-' + d.sleutel === k).naam, pad: '/intern/salesdecks' } : null);
  const feedbackLijst = (demoSleutel) => q('SELECT f.*, u.naam AS wie FROM demo_feedback f JOIN users u ON u.id = f.user_id WHERE f.demo = ? ORDER BY f.aangemaakt', demoSleutel).map((f) => ({ id: f.id, onderdeel: f.onderdeel, wie: f.wie, mijn: f.user_id === user.id, tekst: f.tekst, status: f.status, parent: f.parent_id, tijd: f.aangemaakt }));
  const jsonUit = (data, status = 200) => stuur(res, status, JSON.stringify(data), { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  if (pad === '/intern/feedback' && methode === 'GET') {
    const d = url.searchParams.get('demo');
    if (!feedbackDoel(d)) return jsonUit({ fout: 'Onbekend onderdeel' }, 400);
    return jsonUit(feedbackLijst(d));
  }
  if (pad === '/intern/feedback' && methode === 'POST') {
    const f = await leesBody(req);
    const doel = feedbackDoel(f.demo);
    if (!doel) return jsonUit({ fout: 'Onbekend onderdeel' }, 400);
    const tekst = schoon(f.tekst, 3000), onderdeel = schoon(f.onderdeel, 80);
    if (!tekst) return jsonUit({ fout: 'Schrijf eerst wat er moet veranderen.' }, 400);
    let parent = null, ond = onderdeel;
    if (f.parent_id) { const p = q1('SELECT id, demo, onderdeel FROM demo_feedback WHERE id = ? AND parent_id IS NULL', Number(f.parent_id)); if (!p || p.demo !== f.demo) return jsonUit({ fout: 'Opmerking niet gevonden' }, 404); parent = p.id; ond = p.onderdeel; }
    const nu = Date.now();
    run('INSERT INTO demo_feedback (demo,onderdeel,user_id,tekst,parent_id,aangemaakt,gewijzigd) VALUES (?,?,?,?,?,?,?)', f.demo, ond, user.id, tekst, parent, nu, nu);
    meld(user, req, `${parent ? 'Reactie' : 'Feedback'} van ${user.naam} op ${doel.naam}${ond ? ' (' + ond + ')' : ''}`, [`${user.naam} schreef ${parent ? 'een reactie' : 'feedback'} bij ${doel.naam}${ond ? ', onderdeel ' + ond : ''}:`, '', kort(tekst)], doel.pad);
    return jsonUit(feedbackLijst(f.demo));
  }
  if ((m = pad.match(/^\/intern\/feedback\/(\d+)\/(status|verwijder)$/)) && methode === 'POST') {
    const fb = q1('SELECT * FROM demo_feedback WHERE id = ?', Number(m[1]));
    if (!fb) return jsonUit({ fout: 'Niet gevonden' }, 404);
    if (m[2] === 'status') run('UPDATE demo_feedback SET status = ?, gewijzigd = ? WHERE id = ?', fb.status === 'open' ? 'klaar' : 'open', Date.now(), fb.id);
    else { if (fb.user_id !== user.id) return jsonUit({ fout: 'Je kunt alleen je eigen opmerkingen verwijderen.' }, 403); run('DELETE FROM demo_feedback WHERE id = ?', fb.id); }
    return jsonUit(feedbackLijst(fb.demo));
  }

  // Demo's (skill matrix, Flexstand, R. Cassa): eigen onderdeel naast Intivo en Wijntje, zonder de rest van het platform
  // Demo met meerdere pagina's (map): /intern/<demo>/demo/<pad> serveert de bestanden uit data/demo/<map>/
  const dmap = pad.match(new RegExp('^/intern/(' + DEMO_SLEUTELS + ')/demo(/.*)?$'));
  if (dmap && methode === 'GET' && DEMOS[dmap[1]].map) return serveerDemoMap(res, url, DEMOS[dmap[1]], dmap[2], true);
  // Geheime deellink voor een demo-map maken of intrekken (om te laten zien buiten het platform)
  if ((m = pad.match(new RegExp('^/intern/(' + DEMO_SLEUTELS + ')/deellink$'))) && methode === 'POST' && DEMOS[m[1]].map) {
    const f = await leesBody(req);
    zetInstelling('deellink_' + m[1], f.actie === 'intrekken' ? '' : crypto.randomBytes(16).toString('hex'));
    return naar(res, '/intern/' + m[1] + '?deellink=' + (f.actie === 'intrekken' ? 'ingetrokken' : 'nieuw'));
  }
  const dm = pad.match(new RegExp('^/intern/(' + DEMO_SLEUTELS + ')(/demo)?$'));
  if (dm && methode === 'GET') {
    const demo = DEMOS[dm[1]], bestand = path.join(DEMODIR, demo.bestand);
    if (demo.verhuisd) return naar(res, demo.verhuisd);
    if (!dm[2]) { ctx.modus = dm[1]; const token = demo.map ? instelling('deellink_' + dm[1]) : ''; return pagina(demo.naam, v.demo(ctx, dm[1], demo.naam, demo.bestand, fs.existsSync(bestand), TL.versieInfo(dm[1]), Boolean(demo.map), { link: token ? `${SECURE ? 'https' : 'http'}://${req.headers.host}/voorbeeld/${token}/` : '', melding: url.searchParams.get('deellink') || '', live: Boolean(demo.live) })); }
    if (!fs.existsSync(bestand)) return stuur(res, 404, 'De demo staat niet op deze server.');
    let html = fs.readFileSync(bestand, 'utf8');
    if (url.searchParams.get('ingebed') === '1') html = html.replace('</head>', `<style>${demo.css}</style></head>`).replace('</body>', onderdeelScript(demo) + '</body>');
    return stuur(res, 200, html, { 'X-Frame-Options': 'SAMEORIGIN', 'Cache-Control': 'no-cache' });
  }

  // Aanvragen via de website
  if (pad === '/intern/aanvragen' && methode === 'GET') {
    const dealVan = Object.fromEntries(q("SELECT id, bron FROM deals WHERE bron LIKE 'aanvraag:%'").map((d) => [d.bron.slice(9), d.id]));
    return pagina('Aanvragen', v.aanvragenLijst(ctx, q('SELECT * FROM aanvragen ORDER BY (status = \'Nieuw\') DESC, aangemaakt DESC'), dealVan));
  }
  if ((m = pad.match(/^\/intern\/aanvragen\/(\d+)\/(status|verwijder)$/)) && methode === 'POST') {
    if (m[2] === 'status') run("UPDATE aanvragen SET status = CASE status WHEN 'Nieuw' THEN 'Afgehandeld' ELSE 'Nieuw' END WHERE id = ?", Number(m[1]));
    else run('DELETE FROM aanvragen WHERE id = ?', Number(m[1]));
    return naar(res, '/intern/aanvragen');
  }

  // KvK: zoeken (gratis) en basisprofiel (€ 0,02 per keer) voor het klantenformulier
  if (pad === '/intern/kvk/zoek' && methode === 'GET') {
    if (!KVK.ingesteld()) return json(res, 503, { ok: false, fout: 'De KvK-koppeling is niet ingesteld.' });
    try { return json(res, 200, { ok: true, test: KVK.test(), resultaten: await KVK.zoek(url.searchParams.get('q')) }); } catch (e) { return json(res, 502, { ok: false, fout: e.message }); }
  }
  if (pad === '/intern/kvk/profiel' && methode === 'GET') {
    if (!KVK.ingesteld()) return json(res, 503, { ok: false, fout: 'De KvK-koppeling is niet ingesteld.' });
    try { const p = await KVK.profiel(url.searchParams.get('nr')); return p ? json(res, 200, { ok: true, profiel: p }) : json(res, 404, { ok: false, fout: 'Dit KvK-nummer is niet gevonden.' }); } catch (e) { return json(res, 502, { ok: false, fout: e.message }); }
  }

  // Klanten (klantenbestand)
  ctx.kvkAan = KVK.ingesteld(); ctx.kvkTest = KVK.test();
  const relDocs = (rid) => q('SELECT id, soort, titel, status, gewijzigd FROM documenten WHERE relatie_id = ? ORDER BY gewijzigd DESC', rid).map((d) => ({ ...d, soortLabel: DOCS.SOORTEN[d.soort] ? DOCS.SOORTEN[d.soort].label : d.soort }));
  const relNotes = (soort, id) => q('SELECT n.*, u.naam FROM notes n JOIN users u ON u.id = n.user_id WHERE soort = ? AND ref_id = ? ORDER BY n.aangemaakt DESC', soort, id);
  const relVelden = (f) => ({ naam: schoon(f.naam, 120).replace(/[{}§]/g, ''), soort: kies(f.soort, REL.SOORTEN, 'Prospect'), bedrijf: kies(f.bedrijf, BEDRIJVEN, 'Intivo'), kvk: schoon(f.kvk, 30), btw: schoon(f.btw, 30), adres: schoon(f.adres, 200), plaats: schoon(f.plaats, 200), land: schoon(f.land, 60), email: schoon(f.email, 200), telefoon: schoon(f.telefoon, 50), website: schoon(f.website, 200), branche: schoon(f.branche, 80), notities: schoon(f.notities) });
  // Bestanden: uploaden, openen en verwijderen (versleuteld op de server, alleen na inloggen)
  const bstTerug = (t) => (/^\/intern\/(bestanden|klanten\/\d+)(#bestanden)?$/.test(String(t || '')) ? String(t) : '/intern/bestanden');
  if (pad === '/intern/bestanden' && methode === 'GET') {
    const melding = { ok: url.searchParams.get('ok') === '1' ? 'Opgeslagen.' : url.searchParams.get('ok') === 'weg' ? 'Verwijderd.' : '', fout: schoon(url.searchParams.get('fout'), 300) };
    return pagina('Bestanden', bstViews.pagina(ctx, BST.lijst(), { klanten: q('SELECT id, naam FROM relaties ORDER BY naam COLLATE NOCASE'), ...melding }));
  }
  if (pad === '/intern/bestanden' && methode === 'POST') {
    const { velden: f, bestanden, teGroot: groot } = await mailLees(req, BST.MAX + 1e6, true);
    const terug = bstTerug(f.terug), met = (k, w) => terug.replace(/(#.*)?$/, (h) => `${terug.includes('?') ? '&' : '?'}${k}=${encodeURIComponent(w)}${h}`);
    if (groot) return naar(res, met('fout', 'Te groot: maximaal 25 MB per keer. Er is niets opgeslagen.'));
    const rel = f.relatie_id ? REL.vind(f.relatie_id) : null;
    const o = BST.bewaar(bestanden, { relatieId: rel ? rel.id : null, omschrijving: f.omschrijving, userId: user.id });
    if (o.fout) return naar(res, met('fout', o.fout));
    console.log(`Bestand(en) geüpload door ${user.naam}: ${o.ids.length}${rel ? ' bij ' + rel.naam : ''}`);
    return naar(res, met('ok', '1'));
  }
  if ((m = pad.match(/^\/intern\/bestanden\/(\d+)(\/verwijder)?$/))) {
    const b = BST.vind(m[1]);
    if (!b) return stuur(res, 404, v.app(ctx, 'Niet gevonden', '<p>Dit bestand staat niet (meer) in het platform.</p><p><a href="/intern/bestanden">Naar de bestanden</a></p>'));
    if (m[2] && methode === 'POST') {
      const f = await leesBody(req), terug = bstTerug(f.terug);
      BST.verwijder(b);
      console.log(`Bestand verwijderd door ${user.naam}: #${b.id}`);
      return naar(res, terug.replace(/(#.*)?$/, (h) => `${terug.includes('?') ? '&' : '?'}ok=weg${h}`));
    }
    if (!m[2] && methode === 'GET') {
      let x;
      try { x = BST.open(b); } catch (e) { console.error('Bestand openen mislukt:', b.id, e.message); x = null; }
      if (!x) return stuur(res, 500, v.app(ctx, 'Bestand', '<p>Dit bestand kan niet worden geopend.</p><p><a href="/intern/bestanden">Naar de bestanden</a></p>'));
      const dl = url.searchParams.get('dl') === '1' || !x.tonen;
      res.writeHead(200, { 'Content-Type': x.type, 'Content-Length': x.data.length, 'Content-Disposition': `${dl ? 'attachment' : 'inline'}; filename*=UTF-8''${encodeURIComponent(b.naam).replace(/['()]/g, escape)}`,
        'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store, private', 'X-Robots-Tag': 'noindex', 'Referrer-Policy': 'same-origin' });
      return res.end(x.data);
    }
  }
  if (pad === '/intern/klanten' && methode === 'GET') {
    const zoek = schoon(url.searchParams.get('zoek'), 100), z = '%' + zoek + '%';
    const rijen = q(`SELECT r.*, (SELECT naam FROM contactpersonen c WHERE c.relatie_id = r.id ORDER BY hoofd DESC, id LIMIT 1) AS contact,
      (SELECT COUNT(*) FROM deals d WHERE d.relatie_id = r.id AND d.status = 'open') AS open, (SELECT COUNT(*) FROM projects p WHERE p.relatie_id = r.id) AS projecten,
      (SELECT COALESCE(SUM(maand), 0) FROM deals d WHERE d.relatie_id = r.id AND d.status = 'gewonnen') AS maand,
      (SELECT COALESCE(SUM(eenmalig), 0) FROM deals d WHERE d.relatie_id = r.id AND d.status = 'open') AS open_eenmalig,
      (SELECT COALESCE(SUM(maand), 0) FROM deals d WHERE d.relatie_id = r.id AND d.status = 'open') AS open_maand,
      (SELECT fase FROM deals d WHERE d.relatie_id = r.id AND d.status = 'open' ORDER BY d.gewijzigd DESC LIMIT 1) AS fase,
      (SELECT COUNT(*) FROM documenten x WHERE x.relatie_id = r.id) AS documenten FROM relaties r
      WHERE ${filter[0].replace('bedrijf', 'r.bedrijf')} AND (? = '' OR r.naam LIKE ? OR r.plaats LIKE ? OR r.branche LIKE ? OR REPLACE(r.kvk, ' ', '') LIKE REPLACE(?, ' ', '') OR EXISTS (SELECT 1 FROM contactpersonen c WHERE c.relatie_id = r.id AND c.naam LIKE ?))
      ORDER BY (open > 0) DESC, (r.soort = 'Klant') DESC, r.naam COLLATE NOCASE`, ...filter[1], zoek, z, z, z, z, z);
    return pagina('Klanten', relViews.klantenLijst(ctx, rijen, zoek, url.searchParams.get('groep')));
  }
  if (pad === '/intern/klanten/nieuw' && methode === 'GET') return pagina('Nieuwe klant', relViews.klantForm(ctx, { naam: schoon(url.searchParams.get('naam'), 120), soort: 'Prospect' }));
  if (pad === '/intern/klanten' && methode === 'POST') {
    const f = await leesBody(req), w = relVelden(f);
    if (!w.naam) return pagina('Nieuwe klant', relViews.klantForm(ctx, w, 'Vul een bedrijfsnaam in.'));
    const al = REL.vindNaam(w.naam);
    if (al) return pagina('Nieuwe klant', relViews.klantForm(ctx, w, `${al.naam} staat al in het klantenbestand.`));
    const r = REL.maak(w);
    if (schoon(f.c_naam)) REL.voegContactToe(r.id, { naam: f.c_naam, functie: f.c_functie, email: f.c_email, telefoon: f.c_tel });
    REL.koppelOpNaam();
    return naar(res, '/intern/klanten/' + r.id);
  }
  if ((m = pad.match(/^\/intern\/klanten\/(\d+)(?:\/(bewerken|contact|notitie|verwijder|mails|kvk)|\/contact\/(\d+)\/(hoofd|verwijder))?$/))) {
    const r = REL.vind(m[1]);
    if (!r) return stuur(res, 404, v.app(ctx, 'Niet gevonden', '<p>Deze klant bestaat niet (meer).</p><p><a href="/intern/klanten">Naar de klanten</a></p>'));
    if (methode === 'GET' && !m[2] && !m[3]) {
      ctx.kvkFout = schoon(url.searchParams.get('fout'), 200);
      return pagina(r.naam, relViews.klantDetail(ctx, r, { ok: url.searchParams.get('ok'), contacten: REL.contacten(r.id), deals: REL.deals('d.relatie_id = ?', r.id), projecten: q('SELECT id, naam, status FROM projects WHERE relatie_id = ? ORDER BY gewijzigd DESC', r.id), documenten: relDocs(r.id), notes: relNotes('relatie', r.id), todos: TD.lijst('t.relatie_id = ? AND t.klaar = 0', r.id), bestanden: bstViews.paneel(BST.lijst(r.id), r), melding: { ok: url.searchParams.get('ok'), fout: url.searchParams.get('ok') === 'kvkfout' ? '' : schoon(url.searchParams.get('fout'), 300) } }));
    }
    if (methode === 'GET' && m[2] === 'bewerken') { ctx.kvkZoek = schoon(url.searchParams.get('kvk'), 100); return pagina('Klant bewerken', relViews.klantForm(ctx, r)); }
    if (methode === 'GET' && m[2] === 'mails') { // los geladen op de klant- en dealpagina (de mailserver kan even duren)
      const termen = REL.mailTermen(r.id), hoofd = REL.hoofdContact(r.id), aan = (hoofd && hoofd.email) || r.email || '';
      if (!mailbox.ingesteld() || !termen.length) return stuur(res, 200, relViews.mailFragment([], { termen, ingesteld: mailbox.ingesteld(), aan, rid: r.id }), { 'Cache-Control': 'no-store' });
      try { return stuur(res, 200, relViews.mailFragment(await mailbox.metAdressen(termen, 12), { termen, ingesteld: true, aan, rid: r.id }), { 'Cache-Control': 'no-store' }); } catch (e) { return stuur(res, 200, relViews.mailFragment([], { termen, ingesteld: true, aan, rid: r.id, fout: e.message }), { 'Cache-Control': 'no-store' }); }
    }
    if (methode !== 'POST') return stuur(res, 404, v.app(ctx, 'Niet gevonden', '<p>Deze pagina bestaat niet.</p>'));
    const f = await leesBody(req), nu = Date.now();
    if (m[3]) {
      const c = q1('SELECT * FROM contactpersonen WHERE id = ? AND relatie_id = ?', Number(m[3]), r.id);
      if (c && m[4] === 'hoofd') { run('UPDATE contactpersonen SET hoofd = (id = ?) WHERE relatie_id = ?', c.id, r.id); }
      if (c && m[4] === 'verwijder') { run('DELETE FROM contactpersonen WHERE id = ?', c.id); if (c.hoofd) run('UPDATE contactpersonen SET hoofd = 1 WHERE id = (SELECT MIN(id) FROM contactpersonen WHERE relatie_id = ?)', r.id); }
      return naar(res, '/intern/klanten/' + r.id);
    }
    if (m[2] === 'kvk') { // gegevens bijwerken uit het Handelsregister: adres altijd, branche en website alleen als ze leeg zijn
      if (!r.kvk) return naar(res, `/intern/klanten/${r.id}/bewerken?kvk=${encodeURIComponent(r.naam)}`);
      let p;
      try { p = await KVK.profiel(r.kvk); } catch (e) { return naar(res, `/intern/klanten/${r.id}?ok=kvkfout&fout=${encodeURIComponent(e.message)}`); }
      if (!p) return naar(res, `/intern/klanten/${r.id}?ok=kvkfout&fout=${encodeURIComponent('KvK-nummer ' + r.kvk + ' is niet gevonden.')}`);
      run('UPDATE relaties SET kvk = ?, adres = ?, plaats = ?, land = ?, branche = CASE WHEN branche = \'\' THEN ? ELSE branche END, website = CASE WHEN website = \'\' THEN ? ELSE website END, gewijzigd = ? WHERE id = ?',
        p.kvk, p.adres || r.adres, p.plaats || r.plaats, p.land, p.branche, p.website, nu, r.id);
      run("INSERT INTO notes (soort,ref_id,user_id,tekst,aangemaakt) VALUES ('relatie',?,?,?,?)", r.id, user.id, `Gegevens bijgewerkt uit KvK: ${p.naam} (${p.rechtsvorm || 'rechtsvorm onbekend'}), ${[p.adres, p.plaats].filter(Boolean).join(', ')}${p.test ? ' [testomgeving]' : ''}`, nu);
      return naar(res, `/intern/klanten/${r.id}?ok=kvk`);
    }
    if (m[2] === 'bewerken') {
      const w = relVelden(f);
      if (!w.naam) return pagina('Klant bewerken', relViews.klantForm(ctx, { ...w, id: r.id }, 'Vul een bedrijfsnaam in.'));
      const al = REL.vindNaam(w.naam);
      if (al && al.id !== r.id) return pagina('Klant bewerken', relViews.klantForm(ctx, { ...w, id: r.id }, `${al.naam} staat al in het klantenbestand.`));
      REL.hernoem(r, w.naam);
      run('UPDATE relaties SET naam=?, soort=?, bedrijf=?, kvk=?, btw=?, adres=?, plaats=?, land=?, email=?, telefoon=?, website=?, branche=?, notities=?, gewijzigd=? WHERE id=?',
        w.naam, w.soort, w.bedrijf, w.kvk, w.btw, w.adres, w.plaats, w.land, w.email, w.telefoon, w.website, w.branche, w.notities, nu, r.id);
    } else if (m[2] === 'contact') {
      REL.voegContactToe(r.id, f);
    } else if (m[2] === 'notitie') {
      if (schoon(f.tekst)) { run("INSERT INTO notes (soort,ref_id,user_id,tekst,aangemaakt) VALUES ('relatie',?,?,?,?)", r.id, user.id, schoon(f.tekst), nu); run('UPDATE relaties SET gewijzigd = ? WHERE id = ?', nu, r.id); }
    } else if (m[2] === 'verwijder') {
      const vast = q1('SELECT (SELECT COUNT(*) FROM deals WHERE relatie_id = ?) + (SELECT COUNT(*) FROM projects WHERE relatie_id = ?) + (SELECT COUNT(*) FROM documenten WHERE relatie_id = ?) AS n', r.id, r.id, r.id).n;
      if (vast) return stuur(res, 400, v.app(ctx, r.naam, `<div class="paneel waarschuw">${v.esc(r.naam)} heeft nog deals, projecten of documenten en kan daarom niet weg.</div><p><a href="/intern/klanten/${r.id}">Terug naar de klant</a></p>`));
      run("DELETE FROM notes WHERE soort = 'relatie' AND ref_id = ?", r.id);
      run('DELETE FROM relaties WHERE id = ?', r.id);
      return naar(res, '/intern/klanten');
    }
    return naar(res, '/intern/klanten/' + r.id);
  }

  // Pijplijn en deals
  if (pad === '/intern/pijplijn' && methode === 'GET') {
    const toon = url.searchParams.get('toon') === 'gesloten' ? 'gesloten' : 'open', fd = filter[0].replace('bedrijf', 'd.bedrijf');
    return pagina('Traject', relViews.pijplijn(ctx, REL.deals(`d.status = 'open' AND ${fd}`, ...filter[1]), toon === 'gesloten' ? REL.deals(`d.status != 'open' AND ${fd}`, ...filter[1]) : [], { toon, vandaag: ctx.vandaag }));
  }
  // Klant en contactpersoon uit het dealformulier: bestaande op naam, anders nieuw in het klantenbestand
  const dealUitForm = (f) => {
    const bedrijfD = kies(f.bedrijf, BEDRIJVEN, 'Intivo'), r = REL.vindOfMaak(schoon(f.klant, 120).replace(/[{}§]/g, ''), bedrijfD);
    if (!r) return { fout: 'Vul een klant in.' };
    const contact_id = schoon(f.contact) ? REL.voegContactToe(r.id, { naam: f.contact, email: f.contact_email }) : null;
    return { relatie_id: r.id, contact_id, titel: schoon(f.titel, 200), bedrijf: bedrijfD, fase: kies(f.fase, REL.FASE_NAMEN, 'Lead'), omschrijving: schoon(f.omschrijving), eenmalig: REL.bedrag(f.eenmalig), maand: REL.bedrag(f.maand),
      kans: REL.kansUit(f.kans), verwacht: REL.datumOk(f.verwacht), eigenaar_id: Number(f.eigenaar_id) || null, stap: schoon(f.stap, 200), stap_datum: REL.datumOk(f.stap_datum), bron: schoon(f.bron, 60) };
  };
  const notitieBijDeal = (id, tekst) => dealNotitie(id, user.id, tekst);
  if (pad === '/intern/deals/nieuw' && methode === 'GET') {
    const r = REL.vind(url.searchParams.get('relatie'));
    return pagina('Nieuwe deal', relViews.dealForm(ctx, r ? { klant: r.naam, bedrijf: r.bedrijf, contact: (REL.hoofdContact(r.id) || {}).naam || '' } : null, { klanten: REL.namen(), contacten: r ? REL.contacten(r.id) : [] }));
  }
  if (pad === '/intern/deals' && methode === 'POST') {
    const f = await leesBody(req), w = dealUitForm(f);
    if (w.fout || !w.titel) return pagina('Nieuwe deal', relViews.dealForm(ctx, { ...f, eenmalig: REL.bedrag(f.eenmalig), maand: REL.bedrag(f.maand) }, { klanten: REL.namen(), fout: w.fout || 'Vul een titel in.' }));
    const id = REL.maakDeal(w);
    meld(user, req, `Nieuwe deal van ${user.naam}: ${w.titel}`, [`${user.naam} heeft een nieuwe deal toegevoegd: ${w.titel} (${REL.vind(w.relatie_id).naam}).`], '/intern/deals/' + id);
    return naar(res, '/intern/deals/' + id);
  }
  if ((m = pad.match(/^\/intern\/deals\/(\d+)(?:\/(bewerken|fase|stap|gewonnen|verloren|heropen|notitie|verwijder|facturatie|maandfactuur|uitvoering))?$/))) {
    const d = REL.deal(m[1]);
    if (!d) return stuur(res, 404, v.app(ctx, 'Niet gevonden', '<p>Deze deal bestaat niet (meer).</p><p><a href="/intern/pijplijn">Naar Traject</a></p>'));
    if (methode === 'GET' && !m[2]) {
      const project = d.project_id ? q1('SELECT p.*, u.naam AS eigenaar FROM projects p LEFT JOIN users u ON u.id = p.eigenaar_id WHERE p.id = ?', d.project_id) : null;
      let uitvoering = null;
      if (project) {
        const tlFilter = Object.keys(TL.SOORTEN).includes(url.searchParams.get('tl')) ? url.searchParams.get('tl') : '';
        uitvoering = {
          taken: q('SELECT t.*, u.naam AS eigenaar FROM tasks t LEFT JOIN users u ON u.id = t.eigenaar_id WHERE project_id = ? ORDER BY klaar, t.id', project.id),
          tijdlijn: tlViews.tijdlijnPaneel(ctx, project, TL.regels(project.id, demoNamen()), { filter: tlFilter, volgorde: url.searchParams.get('volg') === 'oud' ? 'oud' : 'nieuw', demos: TL.demosVan(project.id), alleDemos: alleDemos() }),
        };
      }
      const facturen = q("SELECT id, titel, status, data FROM documenten WHERE relatie_id = ? AND soort = 'factuur' ORDER BY gewijzigd DESC", d.relatie_id).filter((x) => { try { return JSON.parse(x.data).deal_id === d.id; } catch (e) { return false; } }).map(({ data, ...x }) => x);
      // notities van de deal en (van vroeger) van het project samen
      const notes = relNotes('deal', d.id).concat(project ? relNotes('project', project.id) : []).sort((a, b) => b.aangemaakt - a.aangemaakt);
      return pagina(d.titel, relViews.dealDetail(ctx, d, { contacten: REL.contacten(d.relatie_id), documenten: relDocs(d.relatie_id), notes, project, uitvoering, facturen, todos: TD.lijst('t.relatie_id = ? AND t.klaar = 0', d.relatie_id), vandaag: ctx.vandaag, ok: url.searchParams.get('ok') }));
    }
    if (methode === 'GET' && m[2] === 'bewerken') return pagina('Deal bewerken', relViews.dealForm(ctx, d, { klanten: REL.namen(), contacten: REL.contacten(d.relatie_id) }));
    if (methode !== 'POST') return stuur(res, 404, v.app(ctx, 'Niet gevonden', '<p>Deze pagina bestaat niet.</p>'));
    const f = await leesBody(req), nu = Date.now();
    let ok = 'opgeslagen';
    if (m[2] === 'bewerken') {
      const w = dealUitForm(f);
      if (w.fout || !w.titel) return pagina('Deal bewerken', relViews.dealForm(ctx, { ...d, ...f, id: d.id }, { klanten: REL.namen(), contacten: REL.contacten(d.relatie_id), fout: w.fout || 'Vul een titel in.' }));
      run('UPDATE deals SET relatie_id=?, contact_id=?, titel=?, bedrijf=?, fase=?, omschrijving=?, eenmalig=?, maand=?, kans=?, verwacht=?, eigenaar_id=?, stap=?, stap_datum=?, gewijzigd=? WHERE id=?',
        w.relatie_id, w.contact_id, w.titel, w.bedrijf, w.fase, w.omschrijving, w.eenmalig, w.maand, w.kans, w.verwacht, w.eigenaar_id, w.stap, w.stap_datum, nu, d.id);
      if (w.fase !== d.fase) notitieBijDeal(d.id, `Fase: ${d.fase} → ${w.fase}`);
    } else if (m[2] === 'fase') {
      const fase = kies(f.fase, REL.FASE_NAMEN, d.fase);
      if (fase !== d.fase && d.status === 'open') { run('UPDATE deals SET fase = ?, gewijzigd = ? WHERE id = ?', fase, nu, d.id); notitieBijDeal(d.id, `Fase: ${d.fase} → ${fase}`); }
      if (req.headers['x-live'] === '1') return json(res, 200, { ok: true });
    } else if (m[2] === 'stap') {
      if (schoon(f.stap)) {
        if (d.stap) notitieBijDeal(d.id, `Gedaan: ${d.stap}`);
        run('UPDATE deals SET stap = ?, stap_datum = ?, gewijzigd = ? WHERE id = ?', schoon(f.stap, 200), REL.datumOk(f.stap_datum), nu, d.id);
      }
      ok = 'stap';
    } else if (m[2] === 'gewonnen' && d.status === 'open') {
      winDeal(d, { userId: user.id, project: true });
      meld(user, req, `Deal gewonnen: ${d.titel}`, [`${user.naam} heeft de deal "${d.titel}" (${d.klant}) op gewonnen gezet.`], '/intern/deals/' + d.id);
      ok = 'gewonnen';
    } else if (m[2] === 'verloren' && d.status === 'open') {
      const reden = schoon(f.reden, 200);
      run("UPDATE deals SET status = 'verloren', reden = ?, gesloten = ?, gewijzigd = ? WHERE id = ?", reden, nu, nu, d.id);
      notitieBijDeal(d.id, 'Deal verloren' + (reden ? ': ' + reden : ''));
      ok = 'verloren';
    } else if (m[2] === 'heropen' && d.status !== 'open') {
      run("UPDATE deals SET status = 'open', reden = '', gesloten = NULL, gewijzigd = ? WHERE id = ?", nu, d.id);
      notitieBijDeal(d.id, 'Deal weer opengezet');
      ok = 'heropend';
    } else if (m[2] === 'uitvoering' && !d.project_id) { // taken en tijdlijn al voor het winnen (bijv. een demo)
      const pid = Number(run('INSERT INTO projects (bedrijf,naam,klant,status,omschrijving,eigenaar_id,relatie_id,aangemaakt,gewijzigd) VALUES (?,?,?,?,?,?,?,?,?)', d.bedrijf, d.titel, d.klant, d.status === 'gewonnen' ? 'Lopend' : 'Verkennen', d.omschrijving, d.eigenaar_id || user.id, d.relatie_id, nu, nu).lastInsertRowid);
      run('UPDATE deals SET project_id = ?, gewijzigd = ? WHERE id = ?', pid, nu, d.id);
      return naar(res, `/intern/deals/${d.id}#uitvoering`);
    } else if (m[2] === 'facturatie' && d.status === 'gewonnen') {
      const start = REL.datumOk(f.factuur_start);
      run('UPDATE deals SET factuur_start = ?, maand = ?, gewijzigd = ? WHERE id = ?', start, f.maand !== undefined ? REL.bedrag(f.maand) : d.maand, nu, d.id);
      notitieBijDeal(d.id, start ? `Maandfactuur aan vanaf ${start.split('-').reverse().join('-')}` : 'Maandfactuur uitgezet');
      ok = 'facturatie';
    } else if (m[2] === 'maandfactuur' && d.status === 'gewonnen' && d.maand > 0) {
      const did = maakMaandfactuur(d, REL.periodeVan(ctx.vandaag), user.id);
      return naar(res, '/intern/documenten/' + did);
    } else if (m[2] === 'notitie') {
      if (schoon(f.tekst)) { notitieBijDeal(d.id, schoon(f.tekst)); run('UPDATE deals SET gewijzigd = ? WHERE id = ?', nu, d.id);
        meld(user, req, `Notitie van ${user.naam} bij deal: ${d.titel.slice(0, 100)}`, [`${user.naam} heeft een notitie toegevoegd bij de deal "${d.titel}":`, '', kort(f.tekst)], '/intern/deals/' + d.id); }
      return naar(res, '/intern/deals/' + d.id);
    } else if (m[2] === 'verwijder') {
      run("DELETE FROM notes WHERE soort = 'deal' AND ref_id = ?", d.id);
      run('DELETE FROM deals WHERE id = ?', d.id);
      return naar(res, '/intern/pijplijn');
    }
    return naar(res, `/intern/deals/${d.id}?ok=${ok}`);
  }
  // Aanvraag van de website omzetten naar een deal (klant en contactpersoon komen in het klantenbestand)
  if ((m = pad.match(/^\/intern\/aanvragen\/(\d+)\/deal$/)) && methode === 'POST') {
    const a = q1('SELECT * FROM aanvragen WHERE id = ?', Number(m[1]));
    if (!a) return naar(res, '/intern/aanvragen');
    const al = q1('SELECT id FROM deals WHERE bron = ?', 'aanvraag:' + a.id);
    if (al) return naar(res, '/intern/deals/' + al.id);
    const r = REL.vindOfMaak(a.bedrijf || a.naam, 'Intivo');
    const cid = REL.voegContactToe(r.id, { naam: a.naam, email: a.mail, telefoon: a.tel });
    const id = REL.maakDeal({ relatie_id: r.id, contact_id: cid, titel: 'Aanvraag via de website', bedrijf: r.bedrijf, fase: 'Lead', omschrijving: a.bericht, eigenaar_id: user.id, stap: 'Contact opnemen', stap_datum: U.plusDagen(agenda.vandaag(), 1), bron: 'aanvraag:' + a.id });
    run("UPDATE aanvragen SET status = 'Afgehandeld' WHERE id = ?", a.id);
    return naar(res, '/intern/deals/' + id);
  }

  // To-do
  if (pad === '/intern/todo' && methode === 'GET') {
    const toon = url.searchParams.get('toon') === 'alle' ? 'alle' : '';
    const wie = toon ? ['t.klaar = 0', []] : TD.voorWie(user.id), bf = filter[0].replace('bedrijf', 't.bedrijf');
    const open = TD.lijst(`${wie[0]} AND ${bf}`, ...wie[1], ...filter[1]);
    const gedaan = TD.gedaan(`${toon ? '1=1' : '(t.voor_id = ? OR t.voor_id IS NULL)'} AND ${bf}`, ...(toon ? [] : [user.id]), ...filter[1]);
    const taken = q(`SELECT t.*, p.naam AS project, u.naam AS eigenaar, d.id AS deal_id, COALESCE(d.relatie_id, p.relatie_id) AS relatie_id, r.naam AS klant FROM tasks t JOIN projects p ON p.id = t.project_id LEFT JOIN users u ON u.id = t.eigenaar_id
      LEFT JOIN deals d ON d.id = (SELECT x.id FROM deals x WHERE x.project_id = p.id ORDER BY x.id LIMIT 1) LEFT JOIN relaties r ON r.id = COALESCE(d.relatie_id, p.relatie_id)
      WHERE t.klaar = 0 AND ${toon ? '1=1' : 't.eigenaar_id = ?'} AND ${filter[0].replace('bedrijf', 'p.bedrijf')} ORDER BY t.id`, ...(toon ? [] : [user.id]), ...filter[1]);
    return pagina('To-do', tdViews.pagina(ctx, { open, gedaan, taken, toon, klanten: REL.namen(), vandaag: ctx.vandaag, focus: url.searchParams.get('snel') === '1' }));
  }
  if (pad === '/intern/todo' && methode === 'POST') {
    const f = await leesBody(req);
    const relatie = f.relatie_id ? REL.vind(f.relatie_id) : schoon(f.klant, 120) ? REL.vindOfMaak(schoon(f.klant, 120), bedrijf === 'Alles' ? 'Intivo' : bedrijf) : null;
    const n = TD.voegToe({ tekst: f.tekst, voor_id: f.voor_id, datum: f.datum, prio: f.prio, relatie_id: relatie && relatie.id, deal_id: Number(f.deal_id) || null, bedrijf: relatie ? relatie.bedrijf : bedrijf === 'Alles' ? '' : bedrijf, user_id: user.id });
    const ander = Number(f.voor_id) && Number(f.voor_id) !== user.id ? Number(f.voor_id) : 0;
    if (n && ander) push.naarGebruikers([ander], { titel: `${user.naam} zette ${n === 1 ? 'een punt' : n + ' punten'} op je to-do`, tekst: kort(TD.regels(f.tekst).join(' · '), 140), url: '/intern/todo' }).catch(pushFout);
    return naar(res, terugNaar(f.terug, '/intern/todo'));
  }
  if ((m = pad.match(/^\/intern\/todo\/(\d+)(?:\/(vink|prio|verwijder))?$/))) {
    const t = TD.vind(m[1]);
    if (!t) return stuur(res, 404, v.app(ctx, 'Niet gevonden', '<p>Dit punt bestaat niet (meer).</p><p><a href="/intern/todo">Naar To-do</a></p>'));
    if (methode === 'GET' && !m[2]) return pagina('Punt bewerken', tdViews.form(ctx, t, { klanten: REL.namen(), terug: terugNaar(url.searchParams.get('terug'), '/intern/todo') }));
    if (methode !== 'POST') return stuur(res, 404, v.app(ctx, 'Niet gevonden', '<p>Deze pagina bestaat niet.</p>'));
    const f = await leesBody(req);
    if (m[2] === 'vink') TD.vink(t.id);
    else if (m[2] === 'prio') TD.volgendePrio(t.id);
    else if (m[2] === 'verwijder') TD.verwijder(t.id);
    else if (schoon(f.tekst)) {
      const relatie = schoon(f.klant, 120) ? REL.vindOfMaak(schoon(f.klant, 120), t.bedrijf) : null;
      TD.bewaar(t.id, { tekst: schoon(f.tekst, TD.MAX_TEKST), voor_id: f.voor_id, datum: f.datum, prio: f.prio, relatie_id: relatie && relatie.id });
    }
    return naar(res, terugNaar(f.terug, '/intern/todo'));
  }

  // Ideeën
  if (pad === '/intern/ideeen' && methode === 'GET') {
    const ideeen = q(`SELECT i.*, u.naam AS eigenaar, (SELECT COUNT(*) FROM notes n WHERE n.soort = 'idea' AND n.ref_id = i.id) AS notities, d.titel AS deal_titel, d.status AS deal_status, r.naam AS deal_klant
      FROM ideas i LEFT JOIN users u ON u.id = i.eigenaar_id LEFT JOIN deals d ON d.id = i.deal_id LEFT JOIN relaties r ON r.id = d.relatie_id WHERE ${filter[0].replace('bedrijf', 'i.bedrijf')} ORDER BY i.gewijzigd DESC`, ...filter[1]);
    const toon = ['nieuw', 'pijplijn', 'geparkeerd'].includes(url.searchParams.get('f')) ? url.searchParams.get('f') : '';
    ctx.snel = url.searchParams.get('snel') === '1';
    return pagina('Ideeën', v.ideeenLijst(ctx, ideeen, { toon, zoek: schoon(url.searchParams.get('zoek'), 100), nieuw: Number(url.searchParams.get('nieuw')) || 0 }));
  }
  if (pad === '/intern/ideeen/nieuw' && methode === 'GET') return pagina('Nieuw idee', v.ideeForm(ctx, null));
  if (pad === '/intern/ideeen' && methode === 'POST') {
    const f = await leesBody(req);
    if (!schoon(f.titel)) return naar(res, f.snel === '1' ? '/intern/ideeen' : '/intern/ideeen/nieuw');
    const nu = Date.now();
    const id = run('INSERT INTO ideas (bedrijf,titel,samenvatting,fase,probleem,doelgroep,verdienmodel,volgende_stap,eigenaar_id,aangemaakt,gewijzigd) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
      kies(f.bedrijf, BEDRIJVEN, 'Intivo'), schoon(f.titel, 200), schoon(f.samenvatting), 'Nieuw', schoon(f.probleem), schoon(f.doelgroep), schoon(f.verdienmodel), schoon(f.volgende_stap), user.id, nu, nu).lastInsertRowid;
    meld(user, req, `Nieuw idee van ${user.naam}: ${schoon(f.titel, 120)}`, [`${user.naam} heeft een nieuw idee toegevoegd (${kies(f.bedrijf, BEDRIJVEN, 'Intivo')}):`, '', schoon(f.titel, 200), ...(schoon(f.samenvatting) ? ['', kort(f.samenvatting)] : [])], '/intern/ideeen/' + id);
    return naar(res, f.snel === '1' ? '/intern/ideeen?nieuw=' + id : '/intern/ideeen/' + id);
  }
  if ((m = pad.match(/^\/intern\/ideeen\/(\d+)(?:\/(bewerken|notitie|project|verwijder|deal|fase))?$/))) {
    const id = Number(m[1]);
    const idee = q1('SELECT i.*, u.naam AS eigenaar, d.titel AS deal_titel, d.status AS deal_status, d.fase AS deal_fase, r.naam AS deal_klant FROM ideas i LEFT JOIN users u ON u.id = i.eigenaar_id LEFT JOIN deals d ON d.id = i.deal_id LEFT JOIN relaties r ON r.id = d.relatie_id WHERE i.id = ?', id);
    if (!idee) return stuur(res, 404, v.app(ctx, 'Niet gevonden', '<p>Dit idee bestaat niet (meer).</p>'));
    if (methode === 'GET' && !m[2]) {
      const notes = q("SELECT n.*, u.naam FROM notes n JOIN users u ON u.id = n.user_id WHERE soort = 'idea' AND ref_id = ? ORDER BY n.aangemaakt DESC", id);
      return pagina(idee.titel, v.ideeDetail(ctx, idee, notes, REL.namen()));
    }
    if (methode === 'GET' && m[2] === 'bewerken') return pagina('Idee bewerken', v.ideeForm(ctx, idee));
    if (methode === 'POST') {
      const f = await leesBody(req);
      const nu = Date.now();
      if (m[2] === 'bewerken') {
        run('UPDATE ideas SET bedrijf=?, titel=?, samenvatting=?, fase=?, probleem=?, doelgroep=?, verdienmodel=?, volgende_stap=?, eigenaar_id=?, gewijzigd=? WHERE id=?',
          kies(f.bedrijf, BEDRIJVEN, idee.bedrijf), schoon(f.titel, 200) || idee.titel, schoon(f.samenvatting), kies(f.fase, FASEN, idee.fase), schoon(f.probleem), schoon(f.doelgroep), schoon(f.verdienmodel), schoon(f.volgende_stap), Number(f.eigenaar_id) || null, nu, id);
      } else if (m[2] === 'notitie') {
        if (schoon(f.tekst)) { run("INSERT INTO notes (soort,ref_id,user_id,tekst,aangemaakt) VALUES ('idea',?,?,?,?)", id, user.id, schoon(f.tekst), nu); run('UPDATE ideas SET gewijzigd=? WHERE id=?', nu, id);
          meld(user, req, `Reactie van ${user.naam} bij idee: ${idee.titel.slice(0, 100)}`, [`${user.naam} heeft gereageerd bij het idee "${idee.titel}":`, '', kort(f.tekst)], '/intern/ideeen/' + id); }
      } else if (m[2] === 'deal' && !idee.deal_id) { // klant gevonden: door naar de pijplijn
        const r = REL.vindOfMaak(schoon(f.klant, 120).replace(/[{}§]/g, ''), idee.bedrijf);
        if (!r) return naar(res, '/intern/ideeen/' + id + '?fout=klant');
        const cid = schoon(f.contact) ? REL.voegContactToe(r.id, { naam: f.contact, email: f.contact_email }) : (REL.hoofdContact(r.id) || {}).id;
        const tekst = [idee.samenvatting, idee.probleem ? 'Probleem: ' + idee.probleem : '', idee.verdienmodel ? 'Verdienmodel: ' + idee.verdienmodel : ''].filter(Boolean).join('\n\n');
        const did = REL.maakDeal({ relatie_id: r.id, contact_id: cid, titel: idee.titel, bedrijf: idee.bedrijf, fase: 'Lead', omschrijving: tekst, eigenaar_id: idee.eigenaar_id || user.id, stap: idee.volgende_stap || 'Kennismaking plannen', stap_datum: U.plusDagen(agenda.vandaag(), 2), bron: 'idee:' + id });
        run("UPDATE ideas SET deal_id = ?, fase = 'Gestart', gewijzigd = ? WHERE id = ?", did, nu, id);
        run("INSERT INTO notes (soort,ref_id,user_id,tekst,aangemaakt) VALUES ('deal',?,?,?,?)", did, user.id, `Komt uit het idee "${idee.titel}"`, nu);
        meld(user, req, `Idee naar Traject: ${idee.titel.slice(0, 100)}`, [`${user.naam} heeft voor het idee "${idee.titel}" een klant gevonden: ${r.naam}. Het staat nu als deal in Traject.`], '/intern/deals/' + did);
        return naar(res, '/intern/deals/' + did);
      } else if (m[2] === 'fase') {
        run('UPDATE ideas SET fase = ?, gewijzigd = ? WHERE id = ?', kies(f.fase, FASEN, idee.fase), nu, id);
      } else if (m[2] === 'project') {
        const pid = run('INSERT INTO projects (bedrijf,naam,klant,status,omschrijving,eigenaar_id,aangemaakt,gewijzigd) VALUES (?,?,?,?,?,?,?,?)',
          idee.bedrijf, idee.titel, '', 'Verkennen', idee.samenvatting, idee.eigenaar_id || user.id, nu, nu).lastInsertRowid;
        if (idee.volgende_stap) run('INSERT INTO tasks (project_id,titel,eigenaar_id) VALUES (?,?,?)', pid, idee.volgende_stap, idee.eigenaar_id || user.id);
        run("UPDATE ideas SET fase='Gestart', gewijzigd=? WHERE id=?", nu, id);
        return naar(res, '/intern/projecten/' + pid);
      } else if (m[2] === 'verwijder') {
        run('DELETE FROM notes WHERE soort = ? AND ref_id = ?', 'idea', id);
        run('DELETE FROM ideas WHERE id = ?', id);
        return naar(res, '/intern/ideeen');
      }
      return naar(res, '/intern/ideeen/' + id);
    }
  }

  // Tijdlijnregels wijzigen of verwijderen
  if ((m = pad.match(/^\/intern\/tijdlijn\/(\d+)\/(bewerken|verwijder)$/))) {
    const rg = q1('SELECT * FROM project_tijdlijn WHERE id = ?', Number(m[1]));
    if (!rg) return stuur(res, 404, v.app(ctx, 'Niet gevonden', '<p>Deze tijdlijnregel bestaat niet (meer).</p>'));
    const pr = q1('SELECT * FROM projects WHERE id = ?', rg.project_id);
    if (methode === 'GET' && m[2] === 'bewerken') return pagina('Tijdlijnregel wijzigen', tlViews.tijdlijnForm(ctx, rg, pr, TL.demosVan(rg.project_id).map((s) => ({ sleutel: s, naam: demoNamen()[s] || s }))));
    if (methode === 'POST') {
      const f = await leesBody(req);
      if (m[2] === 'bewerken') TL.wijzig(rg.id, { soort: f.soort, datum: schoon(f.datum, 10), titel: f.titel, tekst: f.tekst, versie: f.versie, demo: kiesDemo(f.demo) });
      else TL.verwijder(rg.id);
      return naar(res, '/intern/projecten/' + rg.project_id + '#tijdlijn');
    }
  }

  // Projecten
  // Projecten staat niet meer in het menu: de deal is de plek voor taken en tijdlijn (uitvoering)
  if (pad === '/intern/projecten' && methode === 'GET') return naar(res, '/intern/pijplijn');
  if (pad === '/intern/projecten/nieuw' && methode === 'GET') return naar(res, '/intern/deals/nieuw');
  if ((m = pad.match(/^\/intern\/projecten\/(\d+)$/)) && methode === 'GET' && url.searchParams.get('los') !== '1') {
    const dl = REL.dealVanProject(m[1]);
    if (dl) return naar(res, '/intern/deals/' + dl.id + url.search);
  }
  if (pad === '/intern/projecten' && methode === 'POST') {
    const f = await leesBody(req);
    if (!schoon(f.naam)) return naar(res, '/intern/projecten/nieuw');
    const nu = Date.now();
    const rel = REL.vindNaam(f.klant);
    const id = run('INSERT INTO projects (bedrijf,naam,klant,status,omschrijving,deadline,eigenaar_id,relatie_id,aangemaakt,gewijzigd) VALUES (?,?,?,?,?,?,?,?,?,?)',
      kies(f.bedrijf, BEDRIJVEN, 'Intivo'), schoon(f.naam, 200), rel ? rel.naam : schoon(f.klant, 200), kies(f.status, STATUSSEN, 'Verkennen'), schoon(f.omschrijving), schoon(f.deadline, 10), Number(f.eigenaar_id) || user.id, rel ? rel.id : null, nu, nu).lastInsertRowid;
    meld(user, req, `Nieuw project van ${user.naam}: ${schoon(f.naam, 120)}`, [`${user.naam} heeft een nieuw project toegevoegd (${kies(f.bedrijf, BEDRIJVEN, 'Intivo')}):`, '', schoon(f.naam, 200), ...(schoon(f.klant, 200) ? ['Klant: ' + schoon(f.klant, 200)] : []), ...(schoon(f.omschrijving) ? ['', kort(f.omschrijving)] : [])], '/intern/projecten/' + id);
    return naar(res, '/intern/projecten/' + id);
  }
  if ((m = pad.match(/^\/intern\/projecten\/(\d+)(?:\/(bewerken|notitie|taak|tijdlijn|koppeling|verwijder))?$/))) {
    const id = Number(m[1]);
    const pr = q1('SELECT p.*, u.naam AS eigenaar FROM projects p LEFT JOIN users u ON u.id = p.eigenaar_id WHERE p.id = ?', id);
    if (!pr) return stuur(res, 404, v.app(ctx, 'Niet gevonden', '<p>Dit project bestaat niet (meer).</p>'));
    if (methode === 'GET' && !m[2]) {
      const taken = q('SELECT t.*, u.naam AS eigenaar FROM tasks t LEFT JOIN users u ON u.id = t.eigenaar_id WHERE project_id = ? ORDER BY klaar, t.id', id);
      const notes = q("SELECT n.*, u.naam FROM notes n JOIN users u ON u.id = n.user_id WHERE soort = 'project' AND ref_id = ? ORDER BY n.aangemaakt DESC", id);
      const filter = Object.keys(TL.SOORTEN).includes(url.searchParams.get('tl')) ? url.searchParams.get('tl') : '';
      const tijdlijn = tlViews.tijdlijnPaneel(ctx, pr, TL.regels(id, demoNamen()), { filter, volgorde: url.searchParams.get('volg') === 'oud' ? 'oud' : 'nieuw', demos: TL.demosVan(id), alleDemos: alleDemos() });
      return pagina(pr.naam, v.projectDetail(ctx, pr, taken, notes, tijdlijn));
    }
    if (methode === 'GET' && m[2] === 'bewerken') { ctx.klanten = REL.namen(); return pagina('Project bewerken', v.projectForm(ctx, pr)); }
    if (methode === 'POST') {
      const f = await leesBody(req);
      const nu = Date.now();
      if (m[2] === 'bewerken') {
        const rel = REL.vindNaam(f.klant);
        run('UPDATE projects SET bedrijf=?, naam=?, klant=?, status=?, omschrijving=?, deadline=?, eigenaar_id=?, relatie_id=?, gewijzigd=? WHERE id=?',
          kies(f.bedrijf, BEDRIJVEN, pr.bedrijf), schoon(f.naam, 200) || pr.naam, rel ? rel.naam : schoon(f.klant, 200), kies(f.status, STATUSSEN, pr.status), schoon(f.omschrijving), schoon(f.deadline, 10), Number(f.eigenaar_id) || null, rel ? rel.id : null, nu, id);
      } else if (m[2] === 'notitie') {
        if (schoon(f.tekst)) { run("INSERT INTO notes (soort,ref_id,user_id,tekst,aangemaakt) VALUES ('project',?,?,?,?)", id, user.id, schoon(f.tekst), nu); run('UPDATE projects SET gewijzigd=? WHERE id=?', nu, id);
          meld(user, req, `Reactie van ${user.naam} bij project: ${pr.naam.slice(0, 100)}`, [`${user.naam} heeft een notitie toegevoegd bij het project "${pr.naam}":`, '', kort(f.tekst)], '/intern/projecten/' + id); }
      } else if (m[2] === 'taak') {
        if (schoon(f.titel)) { run('INSERT INTO tasks (project_id,titel,eigenaar_id) VALUES (?,?,?)', id, schoon(f.titel, 300), Number(f.eigenaar_id) || null); run('UPDATE projects SET gewijzigd=? WHERE id=?', nu, id); }
      } else if (m[2] === 'tijdlijn') {
        if (schoon(f.titel)) { TL.voegToe({ project_id: id, soort: f.soort, datum: schoon(f.datum, 10), titel: f.titel, tekst: f.tekst, versie: f.versie, demo: kiesDemo(f.demo), bron: 'handmatig', user_id: user.id }); run('UPDATE projects SET gewijzigd=? WHERE id=?', nu, id); }
        return naar(res, '/intern/projecten/' + id + '#tijdlijn');
      } else if (m[2] === 'koppeling') {
        TL.zetKoppelingen(id, alleDemos().filter((d) => f['d_' + d.sleutel]).map((d) => d.sleutel));
        return naar(res, '/intern/projecten/' + id + '#tijdlijn');
      } else if (m[2] === 'verwijder') {
        run('DELETE FROM notes WHERE soort = ? AND ref_id = ?', 'project', id);
        run('DELETE FROM projects WHERE id = ?', id);
        return naar(res, '/intern/projecten');
      }
      return naar(res, '/intern/projecten/' + id);
    }
  }
  if ((m = pad.match(/^\/intern\/taken\/(\d+)\/(vink|verwijder)$/)) && methode === 'POST') {
    const taak = q1('SELECT * FROM tasks WHERE id = ?', Number(m[1])), f = await leesBody(req);
    if (taak) {
      if (m[2] === 'vink') run('UPDATE tasks SET klaar = 1 - klaar WHERE id = ?', taak.id);
      else run('DELETE FROM tasks WHERE id = ?', taak.id);
      run('UPDATE projects SET gewijzigd = ? WHERE id = ?', Date.now(), taak.project_id);
      return naar(res, terugNaar(f.terug, '/intern/projecten/' + taak.project_id));
    }
  }
  return stuur(res, 404, v.app(ctx, 'Niet gevonden', '<p>Deze pagina bestaat niet.</p>'));
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    const pad = url.pathname;

    if (pad === '/api/aanvraag') return await aanvraag(req, res);
    if (pad === '/api/rcassa-aanvraag') return await rcassaAanvraag(req, res);

    let ag;
    if ((ag = pad.match(/^\/agenda\/([a-f0-9]{48})\.ics$/)) && (req.method === 'GET' || req.method === 'HEAD')) return agendaFeed(req, res, ag[1]);

    if (req.method === 'POST') { // alleen verzoeken vanaf onze eigen pagina's
      const o = req.headers.origin;
      if (o && new URL(o).host !== req.headers.host) return stuur(res, 403, 'Niet toegestaan');
    }

    let ot;
    if ((ot = pad.match(/^\/ondertekenen\/([a-f0-9]{32})$/))) return await ondertekenPubliek(req, res, ot[1]);
    let vb;
    if ((vb = pad.match(/^\/voorbeeld\/([a-f0-9]{32})(\/.*)?$/)) && (req.method === 'GET' || req.method === 'HEAD')) return deellink(res, url, vb[1], vb[2]);

    if (pad === '/intern-sw.js') {
      res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Service-Worker-Allowed': '/intern', 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' });
      return res.end(fs.readFileSync(path.join(PUBLIC, 'sw.js')));
    }
    if (pad.startsWith('/public/')) {
      const bestand = path.join(PUBLIC, path.normalize(pad.slice(8)).replace(/^(\.\.[/\\])+/, ''));
      if (!bestand.startsWith(PUBLIC) || !fs.existsSync(bestand) || !fs.statSync(bestand).isFile()) return stuur(res, 404, 'Niet gevonden');
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(bestand)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
      return res.end(fs.readFileSync(bestand));
    }
    if (pad === '/en' || pad === '/en/') return stuur(res, 200, require('./branches').zetOverzicht(taalEn.vertaal(v.website()), 'en'));
    { const bp = !(req.headers.host || '').startsWith('intern.') && require('./branches').zoek(pad); // branchepagina's van de website
      if (bp) return bp.pad === pad ? stuur(res, 200, require('./branches').pagina(bp.b, bp.taal)) : naar(res, bp.pad); }
    if (pad === '/') {
      if ((req.headers.host || '').startsWith('intern.')) return naar(res, '/intern'); // intern.intivo.nl = alleen het platform
      return stuur(res, 200, v.website());
    }

    if (pad === '/intern/inloggen') {
      if (req.method === 'POST') {
        const ip = clientIp(req);
        if (teVeelPogingen(ip)) return stuur(res, 429, v.inlog('Te veel pogingen. Probeer het over tien minuten opnieuw.'));
        const f = await leesBody(req);
        const u = q1('SELECT * FROM users WHERE naam = ? COLLATE NOCASE', schoon(f.naam, 50));
        if (u && controleerWachtwoord(String(f.wachtwoord || ''), u.hash)) {
          const token = crypto.randomBytes(32).toString('hex');
          run('DELETE FROM sessions WHERE verloopt < ?', Date.now());
          run('INSERT INTO sessions (token, user_id, verloopt) VALUES (?,?,?)', token, u.id, Date.now() + 30 * 864e5);
          return naar(res, '/intern', { 'Set-Cookie': sessieCookie(token, 30 * 86400) });
        }
        pogingen.get(ip).push(Date.now());
        return stuur(res, 401, v.inlog('Naam of wachtwoord klopt niet.'));
      }
      return stuur(res, 200, v.inlog());
    }
    if (pad === '/intern/uitloggen' && req.method === 'POST') {
      const token = cookies(req).sessie;
      if (token) run('DELETE FROM sessions WHERE token = ?', token);
      return naar(res, '/', { 'Set-Cookie': sessieCookie('', 0) });
    }
    if (pad === '/intern' || pad.startsWith('/intern/')) {
      const user = gebruiker(req);
      if (!user) return naar(res, '/intern/inloggen');
      return await intern(req, res, url, user);
    }
    stuur(res, 404, v.website404());
  } catch (e) {
    console.error(e);
    if (!res.headersSent) stuur(res, 500, 'Er ging iets mis.');
  }
});

// Elke minuut: herinneringen per push (afspraak over minder dan 30 minuten, en uren schrijven om 17:00)
function tik() {
  mailbox.controleer();
  try {
    agImp.periodiek();
    maandfacturen();
    const nu = new Date(new Date().toLocaleString('en-US', { timeZone: agenda.ZONE }));
    const vandaag = agenda.vandaag(), min = nu.getHours() * 60 + nu.getMinutes();
    run("DELETE FROM instellingen WHERE sleutel LIKE 'gepusht_%' AND sleutel NOT LIKE ?", '%' + vandaag + '%');
    for (const a of q("SELECT * FROM afspraken WHERE datum = ? AND begin != ''", vandaag)) {
      const [h, m] = a.begin.split(':').map(Number), d = h * 60 + m - min, k = `gepusht_afspraak_${a.id}_${a.begin}_${vandaag}`;
      if (d > 0 && d <= 30 && !instelling(k)) { zetInstelling(k, '1'); push.naarGebruikers(q('SELECT id FROM users').map((u) => u.id).filter((id) => doetMee(a, id)), { titel: `Over ${d} ${d === 1 ? 'minuut' : 'minuten'}: ${a.titel}`, tekst: a.locatie || a.bedrijf, url: `/intern/agenda/${a.id}/bewerken`, tag: 'afspraak-' + a.id }).catch(pushFout); }
    }
    if (nu.getDay() >= 1 && nu.getDay() <= 5 && min >= 17 * 60 && min < 17 * 60 + 30) {
      for (const u of q('SELECT id FROM users')) {
        const k = `gepusht_uren_${u.id}_${vandaag}`;
        if (!instelling(k) && !q1('SELECT 1 AS x FROM uren WHERE user_id = ? AND datum = ?', u.id, vandaag)) { zetInstelling(k, '1'); push.naarGebruikers([u.id], { titel: 'Uren schrijven', tekst: 'Je hebt vandaag nog geen uren geschreven.', url: '/intern/uren', tag: 'uren' }).catch(pushFout); }
      }
    }
  } catch (e) { console.error('Herinneringen mislukt:', e.message); }
}

try { TL.controleerDemoVersies(DEMOS, DEMODIR, (t) => console.log(t)); } catch (e) { console.error('Demoversies controleren mislukt:', e.message); }
server.listen(PORT, HOST, () => {
  setInterval(tik, 60 * 1000).unref();
  setTimeout(() => mailbox.controleer(), 5000).unref();
  console.log(`Intivo draait op http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}  (intern: /intern)`);
});
