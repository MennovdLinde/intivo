'use strict';
// Agenda: hulpfuncties en de iCalendar-feed (.ics) die Google Agenda en Apple Agenda kunnen abonneren.
// Tijden worden bewaard als lokale tijd in Europe/Amsterdam (datum 'JJJJ-MM-DD', begin/eind 'UU:MM').

const ZONE = 'Europe/Amsterdam';
const vandaag = () => new Date().toLocaleDateString('sv-SE', { timeZone: ZONE });

function geldigeDatum(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + 'T12:00:00Z');
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}
const geldigeTijd = (s) => /^([01]\d|2[0-3]):[0-5]\d$/.test(s);

// Leest en controleert het formulier. Geeft { fout } of { waarden }.
function leesAfspraak(f, schoon) {
  const titel = schoon(f.titel, 200), datum = schoon(f.datum, 10);
  if (!titel) return { fout: 'Geef de afspraak een titel.' };
  if (!geldigeDatum(datum)) return { fout: 'Kies een geldige datum.' };
  let begin = schoon(f.begin, 5), eind = schoon(f.eind, 5);
  if (f.hele_dag === '1' || !begin) { begin = ''; eind = ''; } // zonder tijd = hele dag
  else {
    if (!geldigeTijd(begin)) return { fout: 'Kies een geldige begintijd.' };
    if (!eind) { const m = Math.min(23 * 60 + 59, Number(begin.slice(0, 2)) * 60 + Number(begin.slice(3)) + 60); eind = String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); }
    if (!geldigeTijd(eind) || eind < begin) return { fout: 'De eindtijd moet na de begintijd liggen.' };
  }
  return { waarden: { titel, datum, begin, eind, locatie: schoon(f.locatie, 200), notities: schoon(f.notities, 2000) } };
}

const icsTekst = (s) => String(s ?? '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
function vouw(regel) { // regels van maximaal 75 bytes, vervolgregels beginnen met een spatie
  const uit = []; let huidig = ''; let bytes = 0;
  for (const ch of regel) {
    const b = Buffer.byteLength(ch);
    if (bytes + b > (uit.length ? 74 : 75)) { uit.push(huidig); huidig = ch; bytes = b; } else { huidig += ch; bytes += b; }
  }
  uit.push(huidig);
  return uit.join('\r\n ');
}
const lokaal = (datum, tijd) => datum.replaceAll('-', '') + 'T' + tijd.replace(':', '') + '00';
const utc = (ms) => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, '');
const volgendeDag = (datum) => new Date(Date.parse(datum + 'T12:00:00Z') + 864e5).toISOString().slice(0, 10).replaceAll('-', '');

const TIJDZONE = ['BEGIN:VTIMEZONE', 'TZID:' + ZONE,
  'BEGIN:DAYLIGHT', 'TZOFFSETFROM:+0100', 'TZOFFSETTO:+0200', 'TZNAME:CEST', 'DTSTART:19700329T020000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU', 'END:DAYLIGHT',
  'BEGIN:STANDARD', 'TZOFFSETFROM:+0200', 'TZOFFSETTO:+0100', 'TZNAME:CET', 'DTSTART:19701025T030000', 'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'END:STANDARD',
  'END:VTIMEZONE'];

function maakIcs(afspraken) {
  const r = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Intivo//Agenda//NL', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'X-WR-CALNAME:Intivo', 'X-WR-TIMEZONE:' + ZONE, 'REFRESH-INTERVAL;VALUE=DURATION:PT1H', 'X-PUBLISHED-TTL:PT1H', ...TIJDZONE];
  for (const a of afspraken) {
    r.push('BEGIN:VEVENT', `UID:${a.uid}@intivo.nl`, 'DTSTAMP:' + utc(a.gewijzigd), 'LAST-MODIFIED:' + utc(a.gewijzigd), 'SEQUENCE:' + Math.floor(a.gewijzigd / 1000));
    if (a.begin) r.push(`DTSTART;TZID=${ZONE}:${lokaal(a.datum, a.begin)}`, `DTEND;TZID=${ZONE}:${lokaal(a.datum, a.eind || a.begin)}`);
    else r.push('DTSTART;VALUE=DATE:' + a.datum.replaceAll('-', ''), 'DTEND;VALUE=DATE:' + volgendeDag(a.datum));
    r.push('SUMMARY:' + icsTekst(a.titel));
    if (a.locatie) r.push('LOCATION:' + icsTekst(a.locatie));
    const omschr = [a.notities, a.bedrijf ? 'Bedrijf: ' + a.bedrijf : ''].filter(Boolean).join('\n');
    if (omschr) r.push('DESCRIPTION:' + icsTekst(omschr));
    r.push('CATEGORIES:' + icsTekst(a.bedrijf || 'Intivo'), 'TRANSP:' + (a.begin ? 'OPAQUE' : 'TRANSPARENT'));
    if (a.begin) r.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsTekst(a.titel), 'TRIGGER:-PT30M', 'END:VALARM');
    r.push('END:VEVENT');
  }
  r.push('END:VCALENDAR');
  return r.map(vouw).join('\r\n') + '\r\n';
}

module.exports = { ZONE, vandaag, leesAfspraak, maakIcs, geldigeDatum };
