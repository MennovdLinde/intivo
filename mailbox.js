'use strict';
// Zakelijke mail (gedeelde mailbox info@intivo.nl) in het platform: lijst, lezen, beantwoorden, versturen, verwijderen.
const imap = require('./imap');
const mime = require('./mime');
const mail = require('./mail');

const PER_PAGINA = 25;
// Standaardtekst onder elke verstuurde mail (op verzoek van C.J., 5 december)
const DISCLAIMER = 'This e-mail and any attachment is for authorised use by the intended recipient(s) only. It may contain proprietary material, confidential information and/or be subject to legal privilege. It should not be copied, disclosed to, retained or used by, any other party. If you are not an intended recipient then please promptly delete this e-mail and any attachment and all copies and inform the sender. Thank you.';
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// Mail in Intivo-opmaak, twee stijlen:
// - 'kop': donkere kop met logo bovenin, witte kaart met de tekst, voettekst en disclaimer;
// - 'handtekening': rustige witte mail met onderaan een e-mailhandtekening met logo (naam, Intivo, contact).
// Een regel die precies een knop-link is, wordt een knop (bijv. de ondertekenlink van een offerte; ook meerdere knoppen).
const LOGO = 'https://intivo.nl/public/logo-wit.png', LOGO_DONKER = 'https://intivo.nl/public/logo-donker.png';
const STIJLEN = ['kop', 'handtekening'];
const linkjes = (h) => h.replace(/(https?:\/\/[^\s<]+[^\s<.,;:!?)])/g, '<a href="$1" style="color:#0034FD">$1</a>');
// in de handtekening-stijl vervangt de opgemaakte handtekening de getypte (naam, Intivo, slogan en contactregel onderaan)
const HANDTEKENING_REGELS = ['intivo', 'automatisering · innovatie · ai', 'automation · innovation · ai', 'info@intivo.nl | intivo.nl', 'menno van de linde', 'c.j. kam'];
const mooiHtml = (tekst, knoppen, { stijl = 'kop', naam = '' } = {}) => {
  const knopVan = new Map([].concat(knoppen || []).filter((k) => k && k.url).map((k) => [k.url, k]));
  const F = 'font-family:Arial,Helvetica,sans-serif;', hand = stijl === 'handtekening';
  let regels = String(tekst).split(/\r?\n/), plek = -1;
  if (hand) {
    // de getypte handtekening (naam, Intivo, ...) wordt op dezelfde plek de opgemaakte handtekening, ook boven een citaat
    const weg = new Set([...HANDTEKENING_REGELS, naam.toLowerCase()]), is = (r) => weg.has(String(r || '').trim().toLowerCase());
    const start = regels.findIndex((r, i) => r.trim().toLowerCase() === naam.toLowerCase() && is(regels[i + 1]));
    if (start >= 0) { let eind = start; while (eind < regels.length && is(regels[eind])) eind++; regels.splice(start, eind - start, '\u0000'); plek = start; }
  }
  const knopHtml = (k) => `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:22px 0"><tr><td style="border-radius:8px;background:#0034FD"><a href="${esc(k.url)}" style="${F}display:inline-block;padding:13px 26px;font-size:15px;font-weight:bold;color:#ffffff;text-decoration:none;border-radius:8px">${esc(k.tekst)}</a></td></tr></table>`;
  const delen = []; let blok = [];
  const klaar = () => { const t = blok.join('\n').replace(/^\s*\n|\n\s*$/g, ''); if (t.trim()) delen.push(`<div style="white-space:pre-wrap">${linkjes(esc(t))}</div>`); blok = []; };
  for (const r of regels) { if (r === '\u0000') { klaar(); delen.push('\u0000'); } else if (knopVan.has(r.trim())) { klaar(); delen.push(knopHtml(knopVan.get(r.trim()))); } else blok.push(r); }
  klaar();
  const kop = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>';
  const disclaimer = `<p style="${F}font-size:10.5px;line-height:1.4;color:#8a8f9c;max-width:600px;margin:14px auto 0;text-align:left">${esc(DISCLAIMER)}</p>`;
  if (hand) {
    const handtekening = `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-top:26px"><tr>
<td style="padding-right:18px;vertical-align:middle"><img src="${LOGO_DONKER}" width="130" alt="Intivo" style="display:block;width:130px;max-width:130px;height:auto;border:0;${F}font-size:20px;font-weight:bold;color:#010E35"></td>
<td style="border-left:3px solid #02F9FE;padding-left:16px;vertical-align:middle;${F}font-size:13.5px;line-height:1.55;color:#1d2433"><b style="font-size:15px;color:#010E35">${esc(naam || 'Intivo')}</b><br>Intivo<br><a href="mailto:info@intivo.nl" style="color:#0034FD;text-decoration:none">info@intivo.nl</a> · <a href="https://intivo.nl" style="color:#0034FD;text-decoration:none">intivo.nl</a></td>
</tr></table>`;
    return `${kop}<body style="margin:0;padding:0;background:#ffffff">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" style="padding:24px 16px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px">
<tr><td style="${F}font-size:15px;line-height:1.6;color:#1d2433">${plek >= 0 ? delen.join('').replace('\u0000', handtekening) : delen.join('') + handtekening}</td></tr>
<tr><td style="padding-top:18px;border-bottom:1px solid #e3e7f1;font-size:0;line-height:0">&nbsp;</td></tr>
</table>${disclaimer}
</td></tr></table></body></html>`;
  }
  return `${kop}<body style="margin:0;padding:0;background:#f2f4f9">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f2f4f9"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e3e7f1">
<tr><td style="background:#010E35;padding:22px 32px"><img src="${LOGO}" width="150" alt="Intivo" style="display:block;width:150px;max-width:150px;height:auto;border:0;${F}font-size:22px;font-weight:bold;color:#ffffff"></td></tr>
<tr><td style="height:4px;line-height:4px;font-size:0;background:#0034FD">&nbsp;</td></tr>
<tr><td style="padding:30px 32px 26px;${F}font-size:15px;line-height:1.6;color:#1d2433">${delen.join('')}</td></tr>
<tr><td style="padding:16px 32px;background:#f7f8fc;border-top:1px solid #e3e7f1;${F}font-size:12px;line-height:1.5;color:#5d6a8c">Intivo · Automatisering · Innovatie · AI · <a href="https://intivo.nl" style="color:#0034FD;text-decoration:none">intivo.nl</a> · <a href="mailto:info@intivo.nl" style="color:#0034FD;text-decoration:none">info@intivo.nl</a></td></tr>
</table>
${disclaimer}
</td></tr></table></body></html>`;
};
const NAMEN = { Menno: 'Menno van de Linde', 'C.J.': 'C.J. Kam' };
const adresRe = /^[^\s<>@,;"]+@[^\s<>@,;"]+\.[^\s<>@,;"]+$/;
const kopSectie = (o) => Object.entries(o.delen).find(([k]) => k.startsWith('BODY[HEADER'));

// Welke map is Verzonden, Prullenbak enzovoort (op basis van de vlaggen van de server, anders op naam)
function rollen(mappen) {
  const vind = (attr, re) => (mappen.find((m) => m.attrs.includes(attr)) || mappen.find((m) => re.test(m.naam)) || {}).naam || '';
  return {
    inbox: (mappen.find((m) => m.naam.toUpperCase() === 'INBOX') || { naam: 'INBOX' }).naam,
    verzonden: vind('\\sent', /^(sent|verzonden)/i), prullenbak: vind('\\trash', /^(trash|prullenbak|deleted)/i),
    spam: vind('\\junk', /^(spam|junk)/i), concepten: vind('\\drafts', /^(drafts|concepten)/i),
  };
}
const MAPNAAM = (r, naam) => (naam === r.inbox ? 'Postvak IN' : naam === r.verzonden ? 'Verzonden' : naam === r.prullenbak ? 'Prullenbak' : naam === r.spam ? 'Spam' : naam === r.concepten ? 'Concepten' : naam);

function maak({ push, instelling, zetInstelling }) {
  const status = { ongelezen: null, fout: '', laatst: 0 };
  let verstuurd = []; // tijdstippen, tegen misbruik

  async function metMappen(werk) {
    return imap.sessie(async (i) => { const mappen = await i.mappen(); return werk(i, mappen, rollen(mappen)); });
  }
  const geldigeMap = (mappen, naam) => (mappen.some((m) => m.naam === naam) ? naam : null);

  async function lijst({ map, zoek, pagina }) {
    return metMappen(async (i, mappen, r) => {
      const kies = geldigeMap(mappen, map) || r.inbox;
      await i.kies(kies);
      const q = String(zoek || '').trim().slice(0, 100).replace(/["\\\r\n]/g, ' ');
      const crit = q ? `${/[^\x20-\x7e]/.test(q) ? 'CHARSET UTF-8 ' : ''}OR OR FROM "${q}" TO "${q}" SUBJECT "${q}"` : 'ALL';
      const alle = (await i.zoek(crit)).reverse(); // nieuwste eerst
      const p = Math.max(1, Number(pagina) || 1);
      const uids = alle.slice((p - 1) * PER_PAGINA, p * PER_PAGINA);
      const rijen = (await i.haal(uids, 'UID FLAGS RFC822.SIZE BODY.PEEK[HEADER.FIELDS (FROM TO CC SUBJECT DATE MESSAGE-ID)]')).map((o) => {
        const k = kopSectie(o); const h = k ? mime.leesKopBericht(k[1]) : { van: [], aan: [], onderwerp: '', datum: '' };
        return { uid: o.uid, gelezen: o.flags.includes('\\Seen'), beantwoord: o.flags.includes('\\Answered'), grootte: o.grootte, ...h, ms: Date.parse(h.datum) || 0 };
      }).sort((a, b) => b.uid - a.uid);
      return { map: kies, mappen: mappen.map((m) => ({ naam: m.naam, titel: MAPNAAM(r, m.naam) })).filter((m) => [r.inbox, r.verzonden, r.concepten, r.spam, r.prullenbak].includes(m.naam)), rollen: r, rijen, totaal: alle.length, pagina: p, paginas: Math.max(1, Math.ceil(alle.length / PER_PAGINA)), zoek: q };
    });
  }

  async function haalBericht(i, uid) {
    const o = (await i.haal([uid], 'UID FLAGS BODY.PEEK[]'))[0];
    if (!o || !o.delen['BODY[]']) return null;
    return { o, b: mime.leesBericht(o.delen['BODY[]']) };
  }

  async function lees({ map, uid }) {
    return metMappen(async (i, mappen, r) => {
      const kies = geldigeMap(mappen, map) || r.inbox;
      await i.kies(kies);
      const x = await haalBericht(i, Number(uid));
      if (!x) return null;
      if (!x.o.flags.includes('\\Seen')) { await i.vlag(Number(uid), '\\Seen', true); status.ongelezen = Math.max(0, (status.ongelezen || 1) - 1); }
      return { map: kies, uid: Number(uid), bericht: x.b, gelezen: true, rollen: r, mappen };
    });
  }

  // html voor het iframe: cid-plaatjes inline, geen scripts (de CSP en sandbox vangen de rest af)
  async function htmlDeel({ map, uid }) {
    return metMappen(async (i, mappen, r) => {
      await i.kies(geldigeMap(mappen, map) || r.inbox);
      const x = await haalBericht(i, Number(uid));
      if (!x || !x.b.html) return null;
      let h = x.b.html.replace(/<meta[^>]+http-equiv\s*=\s*["']?refresh[^>]*>/gi, '');
      h = h.replace(/<script[\s\S]*?<\/script\s*>/gi, '').replace(/<\/?(?:iframe|object|embed|form)\b[^>]*>/gi, ''); // extra zekerheid naast CSP en sandbox
      for (const bl of x.b.bijlagen) if (bl.cid && /^image\//.test(bl.type) && bl.grootte < 3e6) h = h.split('cid:' + bl.cid).join(`data:${bl.type};base64,${bl.data.toString('base64')}`);
      return h;
    });
  }
  async function bijlage({ map, uid, n }) {
    return metMappen(async (i, mappen, r) => {
      await i.kies(geldigeMap(mappen, map) || r.inbox);
      const x = await haalBericht(i, Number(uid));
      return x ? x.b.bijlagen.find((b) => b.n === Number(n)) || null : null;
    });
  }

  async function actie({ map, uid, wat }) {
    return metMappen(async (i, mappen, r) => {
      const kies = geldigeMap(mappen, map) || r.inbox;
      await i.kies(kies); uid = Number(uid);
      if (wat === 'gelezen') await i.vlag(uid, '\\Seen', true);
      else if (wat === 'ongelezen') await i.vlag(uid, '\\Seen', false);
      else if (wat === 'spam' && r.spam && kies !== r.spam) await i.verplaats(uid, r.spam);
      else if (wat === 'verwijder') {
        if (r.prullenbak && kies !== r.prullenbak) await i.verplaats(uid, r.prullenbak);
        else { await i.vlag(uid, '\\Deleted', true); await i.cmd(i.caps.has('UIDPLUS') ? `UID EXPUNGE ${uid}` : 'EXPUNGE'); }
      }
    });
  }

  // voorbereiding van het opstelscherm (beantwoorden, allen beantwoorden, doorsturen)
  async function voorbeeld({ map, uid, soort, ik, handtekening }) {
    const eigen = (process.env.SMTP_USER || '').toLowerCase();
    const l = await lees({ map, uid });
    if (!l) return null;
    const b = l.bericht;
    const wie = (b.antwoordAan[0] || b.van[0] || { adres: '' });
    const datum = b.datum ? new Date(b.datum).toLocaleString('nl-NL', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Europe/Amsterdam' }) : '';
    const citaat = (b.tekst || b.html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')).split(/\r?\n/).map((r) => '> ' + r).join('\n');
    const kop = `\n\n${handtekening}\n\n${soort === 'doorsturen' ? `---------- Doorgestuurd bericht ----------\nVan: ${(b.van[0] ? mime.adresTekst(b.van[0]) : '')}\nDatum: ${datum}\nOnderwerp: ${b.onderwerp}\nAan: ${b.aan.map(mime.adresTekst).join(', ')}\n\n${b.tekst || ''}` : `Op ${datum} schreef ${b.van[0] ? b.van[0].naam || b.van[0].adres : 'de afzender'}:\n${citaat}`}`;
    const metRe = (o) => (/^(re|aw)\s*:/i.test(o) ? o : 'Re: ' + o), metFwd = (o) => (/^(fwd?|doorgestuurd)\s*:/i.test(o) ? o : 'Fwd: ' + o);
    const anderen = [...b.aan, ...b.cc].filter((a) => a.adres.toLowerCase() !== eigen && a.adres.toLowerCase() !== wie.adres.toLowerCase());
    return {
      aan: soort === 'doorsturen' ? '' : wie.adres, cc: soort === 'allen' ? anderen.map((a) => a.adres).join(', ') : '',
      onderwerp: soort === 'doorsturen' ? metFwd(b.onderwerp) : metRe(b.onderwerp), tekst: kop,
      inReplyTo: soort === 'doorsturen' ? '' : b.messageId, references: soort === 'doorsturen' ? '' : [b.references, b.messageId].filter(Boolean).join(' ').trim(),
      antwoordMap: l.map, antwoordUid: l.uid, soort,
    };
  }

  async function verstuur({ gebruiker, aan, cc, onderwerp, tekst, bijlagen, inReplyTo, references, antwoordMap, antwoordUid, knop, stijl }) {
    const nu = Date.now(); verstuurd = verstuurd.filter((t) => nu - t < 3600e3);
    if (verstuurd.length >= 40) throw new Error('Er zijn het afgelopen uur al veel mails verstuurd. Probeer het later opnieuw.');
    const lijst = (s) => mime.leesAdressen(String(s || '').replace(/[\r\n]+/g, ','));
    const naar = lijst(aan), kopie = lijst(cc);
    if (!naar.length) throw new Error('Vul een geldig e-mailadres in bij Aan.');
    if ([...naar, ...kopie].some((a) => !adresRe.test(a.adres)) || naar.length + kopie.length > 20) throw new Error('Een e-mailadres lijkt niet te kloppen (of er zijn meer dan 20 ontvangers).');
    if (!String(onderwerp || '').trim() && !String(tekst || '').trim()) throw new Error('Schrijf een onderwerp of een bericht.');
    const afzender = { naam: `${NAMEN[gebruiker] || gebruiker} (Intivo)`, adres: process.env.SMTP_USER };
    const tekstBericht = String(tekst || '');
    const raw = mime.maakBericht({ van: afzender, aan: naar, cc: kopie, onderwerp: String(onderwerp || '').slice(0, 300), tekst: tekstBericht + '\n\n-- \n' + DISCLAIMER, html: mooiHtml(tekstBericht, knop, { stijl, naam: NAMEN[gebruiker] || gebruiker }), bijlagen, inReplyTo, references });
    await mail.verstuurRuw(raw, [...naar, ...kopie].map((a) => a.adres));
    verstuurd.push(nu);
    // kopie in Verzonden en markeren als beantwoord (mislukt dit, dan is de mail wel verstuurd)
    try {
      await metMappen(async (i, mappen, r) => {
        if (r.verzonden) await i.toevoegen(r.verzonden, raw, '\\Seen');
        if (antwoordUid) { const m = geldigeMap(mappen, antwoordMap); if (m) { await i.kies(m); await i.vlag(Number(antwoordUid), '\\Answered', true); } }
      });
    } catch (e) { console.error('Kopie in Verzonden mislukt:', e.message); }
  }

  // Concept: opslaan in de map Concepten (alleen tekst, met bijlagen; ook te zien in andere mailprogramma's).
  // Een eerder opgeslagen concept (vorige = uid) wordt vervangen, zodat er maar één versie blijft staan.
  const conceptMap = async (i, r) => { if (r.concepten) return r.concepten; await i.cmd(`CREATE ${imap.quote('Drafts')}`); return 'Drafts'; };
  async function bewaarConcept({ gebruiker, aan, cc, onderwerp, tekst, bijlagen = [], inReplyTo, references, vorige }) {
    const lijst = (x) => mime.leesAdressen(String(x || '').replace(/[\r\n]+/g, ',')).filter((a) => adresRe.test(a.adres)).slice(0, 20);
    if (!String(aan || '').trim() && !String(onderwerp || '').trim() && !String(tekst || '').trim()) throw new Error('Er staat nog niets in om op te slaan.');
    const raw = mime.maakBericht({ van: { naam: `${NAMEN[gebruiker] || gebruiker} (Intivo)`, adres: process.env.SMTP_USER }, aan: lijst(aan), cc: lijst(cc), onderwerp: String(onderwerp || '').slice(0, 300), tekst: String(tekst || ''), bijlagen, inReplyTo, references });
    return metMappen(async (i, mappen, r) => {
      const map = await conceptMap(i, r);
      await i.toevoegen(map, raw, '\\Draft \\Seen');
      if (vorige) await weg(i, map, vorige);
      return map;
    });
  }
  async function weg(i, map, uid) { await i.kies(map); await i.vlag(Number(uid), '\\Deleted', true); await i.cmd(i.caps.has('UIDPLUS') ? `UID EXPUNGE ${Number(uid)}` : 'EXPUNGE'); }
  // Een concept openen om verder te schrijven (ook concepten die in een ander mailprogramma zijn gemaakt)
  async function concept({ uid }) {
    return metMappen(async (i, mappen, r) => {
      if (!r.concepten) return null;
      await i.kies(r.concepten);
      const x = await haalBericht(i, Number(uid));
      if (!x) return null;
      const b = x.b, adressen = (l) => l.map((a) => a.adres).join(', ');
      return { aan: adressen(b.aan), cc: adressen(b.cc), onderwerp: b.onderwerp, tekst: b.tekst || b.html.replace(/<br\s*\/?>/gi, '\n').replace(/<\/p>/gi, '\n\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim(),
        inReplyTo: b.inReplyTo || '', references: b.references || '', conceptUid: Number(uid), conceptBijlagen: b.bijlagen.filter((y) => !(y.cid && y.inline)).map((y) => ({ naam: y.naam, type: y.type, data: y.data, grootte: y.grootte })) };
    });
  }
  async function verwijderConcept(uid) { return metMappen(async (i, mappen, r) => { if (r.concepten) await weg(i, r.concepten, uid); }); }

  // Mails van en naar bepaalde adressen of domeinen (voor de klant- en dealpagina), uit Postvak IN en Verzonden, nieuwste eerst
  async function metAdressen(termen, max = 12) {
    const ts = [...new Set(termen.map((t) => String(t || '').trim().toLowerCase().replace(/["\\\r\n]/g, '')).filter((t) => t.length >= 4))].slice(0, 8);
    if (!ts.length) return [];
    const een = (t) => `OR FROM "${t}" TO "${t}"`;
    const crit = ts.reduceRight((rest, t) => (rest ? `OR ${een(t)} ${rest}` : een(t)), '');
    return metMappen(async (i, mappen, r) => {
      const uit = [];
      for (const map of [r.inbox, r.verzonden].filter(Boolean)) {
        await i.kies(map);
        const uids = (await i.zoek(crit)).slice(-max);
        if (!uids.length) continue;
        for (const o of await i.haal(uids, 'UID FLAGS BODY.PEEK[HEADER.FIELDS (FROM TO SUBJECT DATE)]')) {
          const k = kopSectie(o); const h = k ? mime.leesKopBericht(k[1]) : { van: [], aan: [], onderwerp: '', datum: '' };
          uit.push({ map, uid: o.uid, verzonden: map === r.verzonden, gelezen: o.flags.includes('\\Seen'), ...h, ms: Date.parse(h.datum) || 0 });
        }
      }
      return uit.sort((a, b) => b.ms - a.ms).slice(0, max);
    });
  }

  // elke paar minuten: aantal ongelezen mails en een pushmelding bij nieuwe mail
  let bezig = false;
  async function controleer() {
    if (bezig || !imap.ingesteld() || Date.now() - status.laatst < 110e3) return;
    bezig = true; status.laatst = Date.now();
    try {
      await imap.sessie(async (i) => {
        const mappen = await i.mappen(); const r = rollen(mappen);
        await i.kies(r.inbox);
        status.ongelezen = (await i.zoek('UNSEEN')).length; status.fout = '';
        const laatste = Number(instelling('mail_laatste_uid')) || 0;
        const nieuw = (await i.zoek(laatste ? `UID ${laatste + 1}:*` : 'ALL')).filter((u) => u > laatste);
        if (!nieuw.length) return;
        zetInstelling('mail_laatste_uid', String(Math.max(...nieuw)));
        if (!laatste) return; // eerste keer: alleen het beginpunt vastleggen
        for (const o of await i.haal(nieuw.slice(-3), 'UID BODY.PEEK[HEADER.FIELDS (FROM SUBJECT)]')) {
          const k = kopSectie(o); const h = k ? mime.leesKopBericht(k[1]) : { van: [], onderwerp: '' };
          if (/^Aanvraag via website:/i.test(h.onderwerp)) continue; // heeft al een eigen pushmelding
          const van = h.van[0] ? h.van[0].naam || h.van[0].adres : 'onbekend';
          push.naarIedereen({ titel: 'Nieuwe mail van ' + van, tekst: h.onderwerp || '(geen onderwerp)', url: `/intern/mail/lees?map=${encodeURIComponent(r.inbox)}&uid=${o.uid}`, tag: 'mail-' + o.uid }).catch(() => {});
        }
      });
    } catch (e) { status.fout = e.message; console.error('Mailcontrole mislukt:', e.message); } finally { bezig = false; }
  }

  return { status, lijst, lees, htmlDeel, bijlage, actie, voorbeeld, verstuur, bewaarConcept, concept, verwijderConcept, controleer, metAdressen, ingesteld: imap.ingesteld, NAMEN, mooiHtml, STIJLEN };
}

// ---- formulier met bijlagen (multipart/form-data) lezen, zonder pakketten
function leesRuw(req, max, zacht) {
  return new Promise((ok, fout) => {
    const delen = []; let n = 0, groot = false;
    // zacht: een te groot bericht wordt weggelezen (tot 3x de grens) zodat de pagina een nette melding kan tonen in plaats van een afgebroken verbinding
    req.on('data', (d) => { n += d.length; if (n > max) { if (zacht && n <= max * 3) { groot = true; return; } fout(new Error('Het bericht is te groot (maximaal 15 MB aan bijlagen).')); req.destroy(); return; } delen.push(d); });
    req.on('end', () => ok(groot ? null : Buffer.concat(delen)));
    req.on('error', fout);
  });
}
async function leesMultipart(req, max = 16e6, zacht = false) {
  const m = String(req.headers['content-type'] || '').match(/boundary=(?:"([^"]+)"|([^;]+))/i);
  const velden = {}, bestanden = [];
  if (!m) { const body = await leesRuw(req, 2e5); return { velden: Object.fromEntries(new URLSearchParams(body.toString('utf8'))), bestanden }; }
  const buf = await leesRuw(req, max, zacht);
  if (!buf) return { velden, bestanden, teGroot: true };
  const grens = Buffer.from('--' + (m[1] || m[2]));
  let pos = buf.indexOf(grens);
  while (pos >= 0) {
    const start = pos + grens.length;
    if (buf.toString('latin1', start, start + 2) === '--') break;
    const kopEind = buf.indexOf('\r\n\r\n', start); if (kopEind < 0) break;
    const kop = buf.toString('utf8', start, kopEind);
    const volgende = buf.indexOf(grens, kopEind + 4); if (volgende < 0) break;
    const data = buf.subarray(kopEind + 4, volgende - 2); // zonder de CRLF voor de grens
    const naam = (kop.match(/name="([^"]*)"/) || [])[1], bestand = (kop.match(/filename="([^"]*)"/) || [])[1];
    const type = (kop.match(/Content-Type:\s*([^\r\n;]+)/i) || [])[1];
    if (bestand !== undefined) { if (bestand && data.length) bestanden.push({ naam: bestand, type: type || 'application/octet-stream', data: Buffer.from(data) }); }
    else if (naam) velden[naam] = data.toString('utf8');
    pos = volgende;
  }
  return { velden, bestanden };
}

module.exports = { maak, leesMultipart, rollen, NAMEN, DISCLAIMER, mooiHtml };
