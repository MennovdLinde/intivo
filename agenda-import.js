'use strict';
// Agenda -> platform: leest de privé iCalendar-link van een eigen agenda (Google, iCloud of Outlook) in en zet de afspraken
// van de komende tijd in de tabel externe_afspraken. Alleen lezen; er worden geen wachtwoorden bewaard.
const ZONE = 'Europe/Amsterdam';
const TOEGESTAAN = /^(calendar\.google\.com|[a-z0-9-]+\.icloud\.com|outlook\.office365\.com|outlook\.live.com|[a-z0-9-]+\.office\.com)$/;

// ---------- tijd
const p2 = (n) => String(n).padStart(2, '0');
const dagVan = (ms) => new Date(ms).toISOString().slice(0, 10);
const naiefMs = (n) => Date.UTC(n.y, n.m - 1, n.d, n.h || 0, n.mi || 0, 0);
const naiefVan = (ms) => { const d = new Date(ms); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), h: d.getUTCHours(), mi: d.getUTCMinutes() }; };
const dtfCache = new Map();
function onderdelen(tz, ms) {
  let f = dtfCache.get(tz);
  if (!f) { f = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }); dtfCache.set(tz, f); }
  const o = {}; for (const x of f.formatToParts(new Date(ms))) o[x.type] = Number(x.value);
  return { y: o.year, m: o.month, d: o.day, h: o.hour, mi: o.minute, s: o.second };
}
const offset = (tz, ms) => { const o = onderdelen(tz, ms); return Date.UTC(o.y, o.m - 1, o.d, o.h, o.mi, o.s) - Math.floor(ms / 1000) * 1000; };
function geldigeZone(tz) { try { new Intl.DateTimeFormat('en-GB', { timeZone: tz }); return true; } catch { return false; } }
// naieve tijd in zone tz -> naieve tijd in Amsterdam
function naarAmsterdam(n, tz) {
  if (!tz || tz === 'floating' || tz === ZONE) return n;
  const gok = naiefMs(n);
  let utc = gok - offset(tz, gok); utc = gok - offset(tz, utc);
  const a = onderdelen(ZONE, utc);
  return { y: a.y, m: a.m, d: a.d, h: a.h, mi: a.mi };
}

// ---------- ics lezen
const ontsnap = (s) => String(s || '').replace(/\\n/gi, ' ').replace(/\\([,;\\])/g, '$1').trim();
function regelsVan(tekst) { return tekst.replace(/\r?\n[ \t]/g, '').split(/\r?\n/); }
function prop(regel) {
  const i = regel.indexOf(':'); if (i < 0) return null;
  const [naam, ...pars] = regel.slice(0, i).split(';');
  const params = {}; for (const p of pars) { const k = p.indexOf('='); if (k > 0) params[p.slice(0, k).toUpperCase()] = p.slice(k + 1).replace(/"/g, ''); }
  return { naam: naam.toUpperCase(), params, waarde: regel.slice(i + 1) };
}
function leesTijd(p) {
  const m = p.waarde.trim().match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/);
  if (!m) return null;
  const n = { y: +m[1], m: +m[2], d: +m[3], h: +(m[4] || 0), mi: +(m[5] || 0) };
  const hele = m[4] === undefined;
  let tz = 'floating';
  if (m[7]) tz = 'UTC'; else if (p.params.TZID && geldigeZone(p.params.TZID)) tz = p.params.TZID;
  return { n, tz, hele };
}
function leesRrule(w) {
  const r = {}; for (const stuk of w.split(';')) { const [k, v] = stuk.split('='); if (k) r[k.toUpperCase()] = v; }
  return r;
}
const DAGEN = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
const dagnr = (ms) => new Date(ms).getUTCDay();
const plusDagen = (n, k) => naiefVan(naiefMs(n) + k * 864e5);
function plusMaanden(n, k) { const t = n.y * 12 + (n.m - 1) + k; return { ...n, y: Math.floor(t / 12), m: (t % 12) + 1 }; }
const dagenInMaand = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();

// alle voorkomens (naieve starttijden in de eigen zone van de afspraak) tot en met `tot` (naieve ms)
function voorkomens(start, rr, totMs) {
  const uit = []; const MAX = 3000;
  const tel = rr.COUNT ? Number(rr.COUNT) : Infinity;
  let einde = totMs;
  if (rr.UNTIL) { const u = leesTijd({ waarde: rr.UNTIL, params: {} }); if (u) einde = Math.min(einde, u.hele ? naiefMs({ ...u.n, h: 23, mi: 59 }) : naiefMs(u.n) + (u.tz === 'UTC' ? 0 : 0)); }
  const iv = Math.max(1, Number(rr.INTERVAL) || 1);
  const bijv = (n) => { if (naiefMs(n) < naiefMs(start) || naiefMs(n) > einde || uit.length >= tel) return false; uit.push(n); return true; };
  const bydays = rr.BYDAY ? rr.BYDAY.split(',').map((x) => { const m = x.match(/^([+-]?\d+)?([A-Z]{2})$/); return m ? { n: m[1] ? Number(m[1]) : 0, dag: DAGEN.indexOf(m[2]) } : null; }).filter((x) => x && x.dag >= 0) : [];
  const metTijd = (d) => ({ ...d, h: start.h, mi: start.mi });
  if (rr.FREQ === 'DAILY') {
    for (let i = 0, n = start; i < MAX && naiefMs(n) <= einde && uit.length < tel; i++, n = plusDagen(n, iv)) if (!bydays.length || bydays.some((b) => b.dag === dagnr(naiefMs(n)))) bijv(n);
  } else if (rr.FREQ === 'WEEKLY') {
    const dagen = bydays.length ? bydays.map((b) => b.dag) : [dagnr(naiefMs(start))];
    const maandag = plusDagen(start, -((dagnr(naiefMs(start)) + 6) % 7));
    for (let w = 0; w < MAX && uit.length < tel; w++) {
      const wk = plusDagen(maandag, w * 7 * iv);
      if (naiefMs(wk) > einde) break;
      for (const dg of [...dagen].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7))) bijv(metTijd(plusDagen(wk, (dg + 6) % 7)));
    }
  } else if (rr.FREQ === 'MONTHLY') {
    const mdagen = rr.BYMONTHDAY ? rr.BYMONTHDAY.split(',').map(Number) : (bydays.length ? [] : [start.d]);
    for (let k = 0; k < MAX && uit.length < tel; k++) {
      const mnd = plusMaanden({ ...start, d: 1 }, k * iv);
      if (naiefMs(metTijd(mnd)) > einde) break;
      const aantal = dagenInMaand(mnd.y, mnd.m), kand = [];
      for (const d of mdagen) { const dd = d < 0 ? aantal + d + 1 : d; if (dd >= 1 && dd <= aantal) kand.push(dd); }
      for (const b of bydays) {
        const dagen = []; for (let d = 1; d <= aantal; d++) if (dagnr(Date.UTC(mnd.y, mnd.m - 1, d)) === b.dag) dagen.push(d);
        if (!b.n) kand.push(...dagen); else { const d = b.n > 0 ? dagen[b.n - 1] : dagen[dagen.length + b.n]; if (d) kand.push(d); }
      }
      for (const d of [...new Set(kand)].sort((a, b) => a - b)) bijv(metTijd({ y: mnd.y, m: mnd.m, d }));
    }
  } else if (rr.FREQ === 'YEARLY') {
    for (let k = 0; k < 200 && uit.length < tel; k++) {
      const n = { ...start, y: start.y + k * iv };
      if (naiefMs(n) > einde) break;
      if (n.d <= dagenInMaand(n.y, n.m)) bijv(n);
    }
  } else bijv(start);
  return uit;
}

function parseIcs(tekst, van, tot) {
  const regels = regelsVan(String(tekst));
  const events = []; let huidig = null, diep = 0;
  for (const r of regels) {
    if (r === 'BEGIN:VEVENT') { huidig = { props: [] }; diep = 0; continue; }
    if (!huidig) continue;
    if (r.startsWith('BEGIN:')) { diep++; continue; }
    if (r === 'END:VEVENT') { events.push(huidig); huidig = null; continue; }
    if (r.startsWith('END:')) { diep--; continue; }
    if (diep > 0) continue;
    const p = prop(r); if (p) huidig.props.push(p);
  }
  const get = (e, n) => e.props.find((p) => p.naam === n);
  const vanMs = Date.parse(van + 'T00:00:00Z'), totMs = Date.parse(tot + 'T23:59:00Z');
  const overschreven = new Map(); // uid -> set van 'datum|begin' die vervangen zijn
  const sleutel = (n) => `${n.y}-${p2(n.m)}-${p2(n.d)}|${p2(n.h)}:${p2(n.mi)}`;
  const info = events.map((e) => {
    const uid = (get(e, 'UID') || {}).waarde || Math.random().toString(36).slice(2);
    const st = get(e, 'DTSTART'); if (!st) return null;
    const s = leesTijd(st); if (!s) return null;
    const en = get(e, 'DTEND'), dur = get(e, 'DURATION');
    let minuten;
    if (en) { const t = leesTijd(en); if (t) minuten = Math.round((naiefMs(t.n) - naiefMs(s.n)) / 6e4) - (t.tz !== s.tz && t.tz !== 'floating' && s.tz !== 'floating' ? Math.round((offset(t.tz === 'UTC' ? 'UTC' : t.tz, naiefMs(t.n)) - offset(s.tz === 'UTC' ? 'UTC' : s.tz, naiefMs(s.n))) / 6e4) : 0); }
    if (minuten === undefined && dur) { const m = dur.waarde.match(/^P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?)?$/); if (m) minuten = (+m[1] || 0) * 10080 + (+m[2] || 0) * 1440 + (+m[3] || 0) * 60 + (+m[4] || 0); }
    if (minuten === undefined || minuten < 0) minuten = s.hele ? 1440 : 0;
    const rid = get(e, 'RECURRENCE-ID');
    const status = ((get(e, 'STATUS') || {}).waarde || '').toUpperCase();
    return { e, uid, s, minuten, rid: rid ? leesTijd(rid) : null, rrule: get(e, 'RRULE') ? leesRrule(get(e, 'RRULE').waarde) : null, uitgezonderd: e.props.filter((p) => p.naam === 'EXDATE').flatMap((p) => p.waarde.split(',').map((w) => leesTijd({ waarde: w, params: p.params })).filter(Boolean)), titel: ontsnap((get(e, 'SUMMARY') || {}).waarde), locatie: ontsnap((get(e, 'LOCATION') || {}).waarde), geannuleerd: status === 'CANCELLED' };
  }).filter(Boolean);
  for (const x of info) if (x.rid) { if (!overschreven.has(x.uid)) overschreven.set(x.uid, new Set()); overschreven.get(x.uid).add(sleutel(naarAmsterdam(x.rid.n, x.rid.tz === 'floating' ? x.s.tz : x.rid.tz))); }
  const uit = [];
  for (const x of info) {
    if (/@intivo\.nl$/i.test(x.uid)) continue; // onze eigen afspraken die via de feed terugkomen
    let starts;
    if (x.rid || !x.rrule) starts = [x.s.n];
    else starts = voorkomens(x.s.n, x.rrule, totMs + 2 * 864e5);
    const weg = new Set(x.uitgezonderd.map((t) => sleutel(naarAmsterdam(t.n, t.tz === 'floating' ? x.s.tz : t.tz))));
    for (const n of starts) {
      const a = x.s.hele ? n : naarAmsterdam(n, x.s.tz);
      const sl = sleutel(a);
      if (!x.rid && (weg.has(sl) || (overschreven.get(x.uid) || new Set()).has(sl))) continue;
      if (x.geannuleerd) continue;
      const dagMs = Date.UTC(a.y, a.m - 1, a.d);
      if (x.s.hele) {
        const dagen = Math.max(1, Math.round(x.minuten / 1440));
        for (let k = 0; k < Math.min(dagen, 14); k++) { const ms = dagMs + k * 864e5; if (ms >= vanMs && ms <= totMs) uit.push({ uid: `${x.uid}|${dagVan(ms)}`, titel: x.titel, datum: dagVan(ms), begin: '', eind: '', locatie: x.locatie }); }
      } else {
        if (dagMs < vanMs || dagMs > totMs) continue;
        const begMin = a.h * 60 + a.mi, eindMin = begMin + x.minuten;
        const eind = eindMin >= 1440 ? '23:59' : `${p2(Math.floor(eindMin / 60))}:${p2(eindMin % 60)}`;
        uit.push({ uid: `${x.uid}|${sleutel(a)}`, titel: x.titel, datum: dagVan(dagMs), begin: `${p2(a.h)}:${p2(a.mi)}`, eind: x.minuten ? eind : '', locatie: x.locatie });
      }
    }
  }
  return uit.sort((a, b) => (a.datum + a.begin).localeCompare(b.datum + b.begin));
}

// ---------- ophalen
function veiligeUrl(invoer) {
  let u = String(invoer || '').trim().replace(/^webcals?:\/\//i, 'https://');
  try { const x = new URL(u); if (x.protocol !== 'https:' || !TOEGESTAAN.test(x.hostname) || u.length > 1500) return null; return x.href; } catch { return null; }
}
async function haalOp(url) {
  let huidig = url;
  for (let i = 0; i < 4; i++) {
    if (!veiligeUrl(huidig)) throw new Error('Deze link wijst naar een onbekende server.');
    const r = await fetch(huidig, { redirect: 'manual', signal: AbortSignal.timeout(15000), headers: { 'User-Agent': 'Intivo-agenda/1.0', Accept: 'text/calendar' } });
    if (r.status >= 300 && r.status < 400 && r.headers.get('location')) { huidig = new URL(r.headers.get('location'), huidig).href; continue; }
    if (!r.ok) throw new Error(`De agenda gaf foutcode ${r.status}. Klopt de link nog?`);
    const t = await r.text();
    if (t.length > 8e6) throw new Error('De agenda is te groot.');
    if (!/BEGIN:VCALENDAR/.test(t)) throw new Error('Dit lijkt geen agenda-link (iCal) te zijn.');
    return t;
  }
  throw new Error('Te veel doorverwijzingen.');
}

function maak({ db, q, q1, run, instelling, zetInstelling, vandaag }) {
  const sl = (k, uid) => `agenda_bron_${k}_${uid}`;
  const bezig = new Set();
  async function ververs(uid) {
    const url = instelling(sl('url', uid));
    if (!url || bezig.has(uid)) return;
    bezig.add(uid);
    try {
      const van = (() => { const d = vandaag(); return dagVan(Date.parse(d + 'T12:00:00Z') - 7 * 864e5); })();
      const tot = dagVan(Date.parse(vandaag() + 'T12:00:00Z') + 120 * 864e5);
      const lijst = parseIcs(await haalOp(url), van, tot);
      const verberg = instelling(sl('modus', uid)) !== 'titel';
      db.exec('BEGIN');
      try {
        run('DELETE FROM externe_afspraken WHERE user_id = ?', uid);
        const ins = db.prepare('INSERT OR IGNORE INTO externe_afspraken (user_id,ext_uid,titel,datum,begin,eind,locatie) VALUES (?,?,?,?,?,?,?)');
        for (const a of lijst) ins.run(uid, a.uid, verberg ? 'Bezet' : (a.titel || '(geen titel)'), a.datum, a.begin, a.eind, verberg ? '' : a.locatie);
        db.exec('COMMIT');
      } catch (e) { db.exec('ROLLBACK'); throw e; }
      zetInstelling(sl('laatst', uid), String(Date.now())); zetInstelling(sl('fout', uid), '');
      return lijst.length;
    } catch (e) {
      zetInstelling(sl('fout', uid), e.message.slice(0, 200)); zetInstelling(sl('laatst', uid), String(Date.now()));
      console.error('Agenda inlezen mislukt voor gebruiker ' + uid + ': ' + e.message);
    } finally { bezig.delete(uid); }
  }
  const status = (uid) => ({ url: instelling(sl('url', uid)), modus: instelling(sl('modus', uid)) === 'titel' ? 'titel' : 'bezet', laatst: Number(instelling(sl('laatst', uid))) || 0, fout: instelling(sl('fout', uid)), aantal: q1('SELECT COUNT(*) AS n FROM externe_afspraken WHERE user_id = ?', uid).n });
  function bewaar(uid, url, modus) {
    const u = veiligeUrl(url);
    if (!u) return false;
    zetInstelling(sl('url', uid), u); zetInstelling(sl('modus', uid), modus === 'titel' ? 'titel' : 'bezet'); zetInstelling(sl('fout', uid), ''); zetInstelling(sl('laatst', uid), '');
    return true;
  }
  function verwijder(uid) { for (const k of ['url', 'modus', 'laatst', 'fout']) zetInstelling(sl(k, uid), ''); run('DELETE FROM externe_afspraken WHERE user_id = ?', uid); }
  // elke 15 minuten voor iedereen met een link
  function periodiek() { for (const u of q('SELECT id FROM users')) { const s = status(u.id); if (s.url && Date.now() - s.laatst > 15 * 60 * 1000) ververs(u.id); } }
  return { ververs, status, bewaar, verwijder, periodiek };
}

module.exports = { parseIcs, veiligeUrl, haalOp, maak };
