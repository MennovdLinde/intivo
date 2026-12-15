'use strict';
// Klantenbestand (relaties met contactpersonen) en de salespijplijn (deals).
// Eén plek voor bedrijfsgegevens: offertes, contracten en facturen vullen ze vanzelf in.
// Een deal loopt door de fases Lead → Onderhandeling en wordt gewonnen (wordt een project) of verloren (met reden).
const { db } = require('./db');

db.exec(`
CREATE TABLE IF NOT EXISTS relaties (
  id INTEGER PRIMARY KEY, naam TEXT NOT NULL UNIQUE COLLATE NOCASE, bedrijf TEXT NOT NULL DEFAULT 'Intivo', soort TEXT NOT NULL DEFAULT 'Prospect',
  kvk TEXT NOT NULL DEFAULT '', btw TEXT NOT NULL DEFAULT '', adres TEXT NOT NULL DEFAULT '', plaats TEXT NOT NULL DEFAULT '', land TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '', telefoon TEXT NOT NULL DEFAULT '', website TEXT NOT NULL DEFAULT '', branche TEXT NOT NULL DEFAULT '', notities TEXT NOT NULL DEFAULT '',
  aangemaakt INTEGER NOT NULL, gewijzigd INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS contactpersonen (
  id INTEGER PRIMARY KEY, relatie_id INTEGER NOT NULL REFERENCES relaties(id) ON DELETE CASCADE, naam TEXT NOT NULL, functie TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '', telefoon TEXT NOT NULL DEFAULT '', hoofd INTEGER NOT NULL DEFAULT 0, aangemaakt INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS contactpersonen_relatie ON contactpersonen (relatie_id);
CREATE TABLE IF NOT EXISTS deals (
  id INTEGER PRIMARY KEY, relatie_id INTEGER NOT NULL REFERENCES relaties(id), contact_id INTEGER REFERENCES contactpersonen(id) ON DELETE SET NULL,
  titel TEXT NOT NULL, bedrijf TEXT NOT NULL DEFAULT 'Intivo', fase TEXT NOT NULL DEFAULT 'Lead', omschrijving TEXT NOT NULL DEFAULT '',
  eenmalig INTEGER NOT NULL DEFAULT 0, maand INTEGER NOT NULL DEFAULT 0, kans INTEGER, verwacht TEXT NOT NULL DEFAULT '',
  eigenaar_id INTEGER REFERENCES users(id) ON DELETE SET NULL, stap TEXT NOT NULL DEFAULT '', stap_datum TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open', reden TEXT NOT NULL DEFAULT '', project_id INTEGER REFERENCES projects(id) ON DELETE SET NULL,
  bron TEXT NOT NULL DEFAULT '', aangemaakt INTEGER NOT NULL, gewijzigd INTEGER NOT NULL, gesloten INTEGER
);
CREATE INDEX IF NOT EXISTS deals_relatie ON deals (relatie_id);
`);
try { db.exec('ALTER TABLE projects ADD COLUMN relatie_id INTEGER REFERENCES relaties(id) ON DELETE SET NULL'); } catch (e) { /* kolom bestaat al */ }
try { db.exec('ALTER TABLE documenten ADD COLUMN relatie_id INTEGER REFERENCES relaties(id) ON DELETE SET NULL'); } catch (e) { /* kolom bestaat al */ }
// Maandfactuur: vanaf welke datum (leeg = niet) en tot en met welke maand ('JJJJ-MM') er al een factuur is gemaakt
try { db.exec("ALTER TABLE deals ADD COLUMN factuur_start TEXT NOT NULL DEFAULT ''"); } catch (e) { /* kolom bestaat al */ }
try { db.exec("ALTER TABLE deals ADD COLUMN gefactureerd_tot TEXT NOT NULL DEFAULT ''"); } catch (e) { /* kolom bestaat al */ }
try { db.exec('ALTER TABLE ideas ADD COLUMN deal_id INTEGER REFERENCES deals(id) ON DELETE SET NULL'); } catch (e) { /* kolom bestaat al */ } // idee doorgezet naar de pijplijn

// Fases met de standaardkans (%) die geldt zolang er geen eigen kans is ingevuld
const FASES = [['Lead', 10], ['Kennismaking', 20], ['Demo', 40], ['Prijsvoorstel', 60], ['Onderhandeling', 80]];
const FASE_NAMEN = FASES.map((f) => f[0]);
const SOORTEN = ['Prospect', 'Klant', 'Partner', 'Leverancier', 'Oud-klant'];
const standaardKans = (fase) => (FASES.find((f) => f[0] === fase) || [0, 10])[1];
const kansVan = (d) => (d.status === 'gewonnen' ? 100 : d.status === 'verloren' ? 0 : d.kans == null ? standaardKans(d.fase) : d.kans);
const gewogen = (d) => Math.round((d.eenmalig + 12 * d.maand) * kansVan(d) / 100); // eenmalig plus een jaar maandbedrag

const q = (sql, ...a) => db.prepare(sql).all(...a);
const q1 = (sql, ...a) => db.prepare(sql).get(...a);
const run = (sql, ...a) => db.prepare(sql).run(...a);
const t = (s, max = 200) => String(s ?? '').trim().slice(0, max);
const GEEN_NAAM = /^(naam volgt|onbekend|-|\?)$/i;

const vind = (id) => q1('SELECT * FROM relaties WHERE id = ?', Number(id) || 0) || null;
const vindNaam = (naam) => (t(naam) ? q1('SELECT * FROM relaties WHERE naam = ? COLLATE NOCASE', t(naam)) || null : null);
const namen = () => q('SELECT naam FROM relaties ORDER BY naam COLLATE NOCASE').map((r) => r.naam);
const contacten = (rid) => q('SELECT * FROM contactpersonen WHERE relatie_id = ? ORDER BY hoofd DESC, id', rid);
const hoofdContact = (rid) => contacten(rid)[0] || null;

function maak(o) {
  const nu = Date.now();
  return vind(run(`INSERT INTO relaties (naam,bedrijf,soort,kvk,btw,adres,plaats,land,email,telefoon,website,branche,notities,aangemaakt,gewijzigd) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    t(o.naam, 120), o.bedrijf || 'Intivo', SOORTEN.includes(o.soort) ? o.soort : 'Prospect', t(o.kvk, 30), t(o.btw, 30), t(o.adres), t(o.plaats), t(o.land, 60),
    t(o.email), t(o.telefoon, 50), t(o.website), t(o.branche, 80), t(o.notities, 4000), nu, nu).lastInsertRowid);
}
// Bestaande relatie op naam, of een nieuwe (alleen de naam) als hij er nog niet is
// Korte naam (bijv. "R. Cassa") bij precies één klant met de volledige naam ("R. Cassa Schoonmaak- en ...") of andersom
function vindKortOfLang(naam) {
  const n = t(naam).toLowerCase();
  if (n.length < 3) return null;
  const treffers = q('SELECT * FROM relaties').filter((r) => { const x = r.naam.toLowerCase(); return x.startsWith(n + ' ') || n.startsWith(x + ' '); });
  return treffers.length === 1 ? treffers[0] : null;
}
const vindOfMaak = (naam, bedrijf) => vindNaam(naam) || vindKortOfLang(naam) || (t(naam) && !GEEN_NAAM.test(t(naam)) ? maak({ naam, bedrijf }) : null);

function voegContactToe(rid, o) {
  const naam = t(o.naam, 120);
  if (!naam) return null;
  const al = q1('SELECT * FROM contactpersonen WHERE relatie_id = ? AND naam = ? COLLATE NOCASE', rid, naam);
  if (al) { // aanvullen wat nog leeg is
    run('UPDATE contactpersonen SET functie = CASE WHEN functie = \'\' THEN ? ELSE functie END, email = CASE WHEN email = \'\' THEN ? ELSE email END, telefoon = CASE WHEN telefoon = \'\' THEN ? ELSE telefoon END WHERE id = ?', t(o.functie, 120), t(o.email), t(o.telefoon, 50), al.id);
    return al.id;
  }
  const eerste = !q1('SELECT 1 AS x FROM contactpersonen WHERE relatie_id = ?', rid);
  return Number(run('INSERT INTO contactpersonen (relatie_id,naam,functie,email,telefoon,hoofd,aangemaakt) VALUES (?,?,?,?,?,?,?)', rid, naam, t(o.functie, 120), t(o.email), t(o.telefoon, 50), eerste ? 1 : 0, Date.now()).lastInsertRowid);
}

// Klantgegevens in een nieuw document zetten (alleen velden die het sjabloon kent). Facturen gaan naar het algemene/factuuradres.
const FACTUURSOORTEN = ['factuur', 'creditnota', 'herinnering'];
function vulDocument(data, r, c, soort) {
  if (!r) return data;
  data.klant = r.naam;
  const v = data.velden || (data.velden = {});
  const zet = (k, w) => { if (k in v && w) v[k] = w; };
  if (c) zet('contact', c.naam + (c.functie && !FACTUURSOORTEN.includes(soort) ? ', ' + c.functie : ''));
  zet('klant_adres', r.adres); zet('klant_plaats', r.plaats); zet('klant_btw', r.btw); zet('kvk_klant', r.kvk);
  if (r.adres) zet('adres_klant', [r.adres, r.plaats].filter(Boolean).join(', '));
  const mail = FACTUURSOORTEN.includes(soort) ? r.email || (c && c.email) : (c && c.email) || r.email;
  if (mail) data.email = mail;
  return data;
}

// Projecten en documenten zonder relatie koppelen op klantnaam (draait bij elke start; goedkoop)
function koppelOpNaam() {
  run("UPDATE projects SET relatie_id = (SELECT r.id FROM relaties r WHERE r.naam = projects.klant COLLATE NOCASE) WHERE relatie_id IS NULL AND klant != ''");
  run("UPDATE documenten SET relatie_id = (SELECT r.id FROM relaties r WHERE r.naam = documenten.klant COLLATE NOCASE) WHERE relatie_id IS NULL AND klant != ''");
}

// Eenmalig: klantnamen die al in documenten, projecten en boekingen staan worden relaties, met adres en contactpersoon uit het laatste document.
function migreer() {
  if (q1("SELECT 1 AS x FROM instellingen WHERE sleutel = 'relaties_migratie_v1'")) return koppelOpNaam();
  db.exec('BEGIN');
  try {
    const bron = [...q("SELECT klant AS n, 'Intivo' AS b FROM documenten WHERE klant != ''"), ...q("SELECT klant AS n, bedrijf AS b FROM projects WHERE klant != ''"), ...q("SELECT relatie AS n, bedrijf AS b FROM boekingen WHERE soort = 'inkomst' AND relatie != ''")];
    let nieuw = 0;
    for (const { n, b } of bron) {
      if (GEEN_NAAM.test(t(n)) || vindNaam(n)) continue;
      const r = maak({ naam: n, bedrijf: b === 'Wijntje' ? 'Wijntje' : 'Intivo' }); nieuw++;
      for (const d of q('SELECT data FROM documenten WHERE klant = ? COLLATE NOCASE ORDER BY gewijzigd DESC', n)) {
        let o; try { o = JSON.parse(d.data); } catch (e) { continue; }
        const v = o.velden || {}, x = vind(r.id);
        const vul = { adres: x.adres || v.klant_adres || '', plaats: x.plaats || v.klant_plaats || '', kvk: x.kvk || v.kvk_klant || '', btw: x.btw || v.klant_btw || '' };
        if (!vul.adres && v.adres_klant) vul.adres = v.adres_klant;
        run('UPDATE relaties SET adres = ?, plaats = ?, kvk = ?, btw = ? WHERE id = ?', t(vul.adres), t(vul.plaats), t(vul.kvk, 30), t(vul.btw, 30), r.id);
        if (v.contact) { const [naam, ...functie] = String(v.contact).split(','); voegContactToe(r.id, { naam, functie: functie.join(',').trim(), email: o.email || '' }); }
      }
    }
    run("INSERT INTO instellingen (sleutel, waarde) VALUES ('relaties_migratie_v1', ?)", String(Date.now()));
    db.exec('COMMIT');
    if (nieuw) console.log(`Klantenbestand: ${nieuw} klant(en) overgenomen uit documenten, projecten en boekingen.`);
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  koppelOpNaam();
}

// Eenmalig (12-12): Projecten staat niet meer in het menu; elk project zonder deal krijgt er een, zodat alles via de pijplijn te vinden is
const PROJECT_NAAR_DEAL = { Lopend: ['gewonnen', 'Onderhandeling'], Afgerond: ['gewonnen', 'Onderhandeling'], Gepauzeerd: ['verloren', 'Kennismaking'], 'Wacht op klant': ['open', 'Onderhandeling'], Verkennen: ['open', 'Kennismaking'] };
function projectenNaarDeals() {
  if (q1("SELECT 1 AS x FROM instellingen WHERE sleutel = 'projecten_naar_deals_v1'")) return;
  let n = 0;
  for (const p of q('SELECT * FROM projects p WHERE NOT EXISTS (SELECT 1 FROM deals d WHERE d.project_id = p.id)')) {
    const r = (p.relatie_id && vind(p.relatie_id)) || vindOfMaak(!p.klant || GEEN_NAAM.test(p.klant) ? p.naam : p.klant, p.bedrijf);
    if (!r) continue;
    const [status, fase] = PROJECT_NAAR_DEAL[p.status] || ['open', 'Kennismaking'];
    const id = maakDeal({ relatie_id: r.id, contact_id: (hoofdContact(r.id) || {}).id, titel: p.naam, bedrijf: p.bedrijf, fase, omschrijving: p.omschrijving, eigenaar_id: p.eigenaar_id, project_id: p.id, bron: 'project' });
    if (status !== 'open') run('UPDATE deals SET status = ?, reden = ?, gesloten = ? WHERE id = ?', status, status === 'verloren' ? 'Project stond op gepauzeerd' : '', p.gewijzigd, id);
    run("UPDATE projects SET relatie_id = ?, klant = CASE WHEN klant = '' OR klant = 'Naam volgt' THEN ? ELSE klant END WHERE id = ?", r.id, r.naam, p.id);
    n++;
  }
  run("INSERT INTO instellingen (sleutel, waarde) VALUES ('projecten_naar_deals_v1', ?)", String(Date.now()));
  if (n) console.log(`Pijplijn: ${n} project(en) zonder deal omgezet naar een deal.`);
}
const dealVanProject = (pid) => q1('SELECT id FROM deals WHERE project_id = ? ORDER BY id LIMIT 1', Number(pid) || 0) || null;

// Nieuwe naam: projecten en documenten die nog niet getekend of definitief zijn gaan mee
function hernoem(r, naam) {
  if (!naam || naam === r.naam) return;
  run('UPDATE projects SET klant = ? WHERE relatie_id = ?', naam, r.id);
  for (const d of q("SELECT id, data FROM documenten WHERE relatie_id = ? AND status = 'concept' AND NOT EXISTS (SELECT 1 FROM doc_handtekeningen h WHERE h.doc_id = documenten.id)", r.id)) {
    let o; try { o = JSON.parse(d.data); } catch (e) { continue; }
    o.klant = naam;
    run('UPDATE documenten SET klant = ?, data = ? WHERE id = ?', naam, JSON.stringify(o), d.id);
  }
}

// ---- Deals
const deal = (id) => q1(`SELECT d.*, r.naam AS klant, c.naam AS contact, c.email AS contact_email, c.telefoon AS contact_tel, u.naam AS eigenaar
  FROM deals d JOIN relaties r ON r.id = d.relatie_id LEFT JOIN contactpersonen c ON c.id = d.contact_id LEFT JOIN users u ON u.id = d.eigenaar_id WHERE d.id = ?`, Number(id) || 0) || null;
const deals = (waar = '1=1', ...a) => q(`SELECT d.*, r.naam AS klant, c.naam AS contact, u.naam AS eigenaar FROM deals d JOIN relaties r ON r.id = d.relatie_id
  LEFT JOIN contactpersonen c ON c.id = d.contact_id LEFT JOIN users u ON u.id = d.eigenaar_id WHERE ${waar} ORDER BY d.gewijzigd DESC`, ...a);
const bedrag = (x) => Math.max(0, Math.min(1e9, Math.round(Number(String(x ?? '').replace(/[€\s.]/g, '').replace(',', '.')) || 0)));
const kansUit = (x) => (String(x ?? '').trim() === '' ? null : Math.max(0, Math.min(100, Math.round(Number(x) || 0))));
const datumOk = (x) => (/^\d{4}-\d{2}-\d{2}$/.test(String(x || '')) ? String(x) : '');

function maakDeal(o) {
  const nu = Date.now();
  return Number(run(`INSERT INTO deals (relatie_id,contact_id,titel,bedrijf,fase,omschrijving,eenmalig,maand,kans,verwacht,eigenaar_id,stap,stap_datum,bron,project_id,aangemaakt,gewijzigd)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`, o.relatie_id, o.contact_id || null, t(o.titel), o.bedrijf || 'Intivo', FASE_NAMEN.includes(o.fase) ? o.fase : 'Lead', t(o.omschrijving, 4000),
    bedrag(o.eenmalig), bedrag(o.maand), kansUit(o.kans), datumOk(o.verwacht), o.eigenaar_id || null, t(o.stap), datumOk(o.stap_datum), t(o.bron, 60), o.project_id || null, nu, nu).lastInsertRowid);
}

// Zoektermen voor mail: alle e-mailadressen van de klant en het domein als dat van het bedrijf zelf is (niet gmail, hotmail enz.)
const GENERIEK = /^(gmail|googlemail|hotmail|outlook|live|msn|icloud|me|mac|yahoo|ziggo|kpnmail|kpnplanet|planet|hetnet|home|xs4all|casema|chello|telfort|tele2|online|upcmail|gmx|proton|protonmail|aol|intivo)\./i;
function mailTermen(rid) {
  const r = vind(rid);
  if (!r) return [];
  const adressen = [r.email, ...contacten(rid).map((c) => c.email)].map((x) => String(x || '').trim().toLowerCase()).filter((x) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x));
  const domeinen = adressen.map((x) => x.split('@')[1]).filter((dm) => !GENERIEK.test(dm));
  const termen = [...new Set(domeinen)];
  for (const a of adressen) if (!termen.some((dm) => a.endsWith('@' + dm))) termen.push(a);
  return termen;
}

// Documenten die een deal verder brengen: versturen zet de deal in de goede fase, tekenen door de klant maakt hem gewonnen
const WIN_SOORTEN = ['offerte', 'opdrachtbevestiging', 'overeenkomst', 'platform', 'rcassa'];
const FASE_BIJ_VERSTUREN = { offerte: 'Prijsvoorstel', opdrachtbevestiging: 'Onderhandeling', overeenkomst: 'Onderhandeling', platform: 'Onderhandeling', rcassa: 'Onderhandeling' };
// De deal bij een document: de deal waaruit het gemaakt is, anders de enige open deal van die klant
function dealVoorDoc(doc, data) {
  const eigen = data && data.deal_id ? q1("SELECT id FROM deals WHERE id = ? AND status = 'open'", Number(data.deal_id)) : null;
  if (eigen) return deal(eigen.id);
  if (!doc.relatie_id) return null;
  const open = q("SELECT id FROM deals WHERE relatie_id = ? AND status = 'open'", doc.relatie_id);
  return open.length === 1 ? deal(open[0].id) : null;
}

// ---- Maandfacturen en cijfers
const periodeVan = (datum) => String(datum || '').slice(0, 7);
const periodeNaam = (periode, taal) => new Date(periode + '-15T12:00:00Z').toLocaleDateString(taal === 'en' ? 'en-GB' : 'nl-NL', { month: 'long', year: 'numeric', timeZone: 'UTC' });
// Gewonnen deals met een maandbedrag waarvoor de factuur van deze maand nog gemaakt moet worden
const teFactureren = (vandaag) => deals("d.status = 'gewonnen' AND d.maand > 0 AND d.factuur_start != '' AND d.factuur_start <= ? AND d.gefactureerd_tot < ?", vandaag, periodeVan(vandaag));
// Cijfers voor Vandaag en de pijplijn (waar = filter op bedrijf)
function cijfers(waar, args, vandaag) {
  const alle = deals(waar, ...args), open = alle.filter((d) => d.status === 'open'), gewonnen = alle.filter((d) => d.status === 'gewonnen'), verloren = alle.filter((d) => d.status === 'verloren');
  const m = Number(vandaag.slice(5, 7)), kwartaalStart = Date.parse(`${vandaag.slice(0, 4)}-${String(m - ((m - 1) % 3)).padStart(2, '0')}-01T00:00:00`);
  const som = (l, f) => l.reduce((x, d) => x + f(d), 0);
  const kwartaal = gewonnen.filter((d) => (d.gesloten || 0) >= kwartaalStart);
  const loopt = gewonnen.filter((d) => d.maand > 0 && d.factuur_start && d.factuur_start <= vandaag);
  return {
    open: open.length, openEenmalig: som(open, (d) => d.eenmalig), openMaand: som(open, (d) => d.maand), gewogen: som(open, gewogen),
    laat: open.filter((d) => !d.stap || (d.stap_datum && d.stap_datum < vandaag)).length,
    kwartaal: kwartaal.length, kwartaalEenmalig: som(kwartaal, (d) => d.eenmalig), kwartaalMaand: som(kwartaal, (d) => d.maand),
    mrr: som(gewonnen, (d) => d.maand), mrrLoopt: som(loopt, (d) => d.maand), mrrWacht: gewonnen.filter((d) => d.maand > 0 && !(d.factuur_start && d.factuur_start <= vandaag)).length,
    winst: gewonnen.length + verloren.length ? Math.round(100 * gewonnen.length / (gewonnen.length + verloren.length)) : null, gewonnen: gewonnen.length, verloren: verloren.length,
  };
}

// Seed uit een json-bestand (niet in git): [{ klant: { naam, ..., contacten: [] }, deal: { titel, fase, ... }, project: 'naam van bestaand project' }]
function seed(lijst, eigenaarNaam) {
  const eig = q1('SELECT id FROM users WHERE naam = ? COLLATE NOCASE', eigenaarNaam || 'Menno');
  let n = 0, al = 0;
  for (const x of lijst) {
    const k = x.klant || {};
    let r = vindNaam(k.naam);
    if (!r) r = maak(k);
    else run(`UPDATE relaties SET soort = CASE WHEN ? != '' THEN ? ELSE soort END, kvk = CASE WHEN kvk = '' THEN ? ELSE kvk END, adres = CASE WHEN adres = '' THEN ? ELSE adres END,
      plaats = CASE WHEN plaats = '' THEN ? ELSE plaats END, land = CASE WHEN land = '' THEN ? ELSE land END, email = CASE WHEN email = '' THEN ? ELSE email END,
      website = CASE WHEN website = '' THEN ? ELSE website END, branche = CASE WHEN branche = '' THEN ? ELSE branche END WHERE id = ?`,
    t(k.soort), t(k.soort), t(k.kvk, 30), t(k.adres), t(k.plaats), t(k.land, 60), t(k.email), t(k.website), t(k.branche, 80), r.id);
    const cids = (k.contacten || []).map((c) => voegContactToe(r.id, c));
    if (!x.deal) continue;
    if (q1('SELECT 1 AS x FROM deals WHERE relatie_id = ? AND titel = ? COLLATE NOCASE', r.id, t(x.deal.titel))) { al++; continue; }
    const pr = x.project ? q1('SELECT id FROM projects WHERE naam = ? COLLATE NOCASE', x.project) : null;
    if (pr && dealVanProject(pr.id)) { al++; continue; } // project heeft al een deal (omgezet)
    if (pr) run("UPDATE projects SET relatie_id = ?, klant = CASE WHEN klant = '' THEN ? ELSE klant END WHERE id = ?", r.id, r.naam, pr.id);
    maakDeal({ ...x.deal, relatie_id: r.id, bedrijf: r.bedrijf, contact_id: cids[0] || null, eigenaar_id: eig ? eig.id : null, project_id: pr ? pr.id : null, bron: 'seed' });
    n++;
  }
  return { nieuw: n, bestond: al };
}

// Adresboek voor de mail: contactpersonen met een e-mailadres, en het algemene adres van de klant
const adresboek = () => {
  const uit = q(`SELECT r.id AS relatie_id, r.naam AS klant, r.soort, c.naam, c.functie, c.email, c.hoofd FROM contactpersonen c JOIN relaties r ON r.id = c.relatie_id
    WHERE c.email != '' ORDER BY r.naam COLLATE NOCASE, c.hoofd DESC, c.naam COLLATE NOCASE`);
  for (const r of q("SELECT id AS relatie_id, naam AS klant, soort, email FROM relaties WHERE email != '' ORDER BY naam COLLATE NOCASE")) {
    if (!uit.some((x) => x.relatie_id === r.relatie_id && x.email.toLowerCase() === r.email.toLowerCase())) uit.push({ ...r, naam: '', functie: 'Algemeen adres', hoofd: 0 });
  }
  return uit.sort((a, b) => a.klant.localeCompare(b.klant, 'nl') || b.hoofd - a.hoofd || (a.naam ? 0 : 1) - (b.naam ? 0 : 1));
};
module.exports = { adresboek, projectenNaarDeals, dealVanProject, periodeVan, periodeNaam, teFactureren, cijfers, WIN_SOORTEN, FASE_BIJ_VERSTUREN, dealVoorDoc, mailTermen, FASES, FASE_NAMEN, SOORTEN, standaardKans, kansVan, gewogen, vind, vindNaam, vindOfMaak, namen, contacten, hoofdContact, maak, voegContactToe, vulDocument, migreer, koppelOpNaam, hernoem, deal, deals, maakDeal, bedrag, kansUit, datumOk, seed };
