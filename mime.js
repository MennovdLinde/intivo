'use strict';
// Mail lezen en maken zonder pakketten: kopregels, tekencodering, multipart, bijlagen, adressen.
const crypto = require('node:crypto');

function decodeerTekst(buf, charset) {
  const cs = String(charset || 'utf-8').toLowerCase().replace(/^"|"$/g, '');
  try { return new TextDecoder(cs === 'us-ascii' ? 'utf-8' : cs).decode(buf); } catch { return Buffer.from(buf).toString('utf8'); }
}
function qpBytes(s, kop) {
  let t = kop ? s.replace(/_/g, ' ') : s.replace(/=\r?\n/g, '');
  const uit = []; const b = Buffer.from(t, 'latin1');
  for (let i = 0; i < b.length; i++) {
    if (b[i] === 0x3d && i + 2 < b.length + 0 && /^[0-9A-Fa-f]{2}$/.test(b.toString('latin1', i + 1, i + 3))) { uit.push(parseInt(b.toString('latin1', i + 1, i + 3), 16)); i += 2; } else uit.push(b[i]);
  }
  return Buffer.from(uit);
}
// =?utf-8?B?...?= en =?iso-8859-1?Q?...?= in kopregels
function kopTekst(s) {
  const gek = String(s || '').replace(/(=\?[^?]+\?[bBqQ]\?[^?]*\?=)\s+(?==\?[^?]+\?[bBqQ]\?)/g, '$1');
  return gek.replace(/=\?([^?]+)\?([bBqQ])\?([^?]*)\?=/g, (m, cs, enc, tekst) => {
    try { return decodeerTekst(enc.toLowerCase() === 'b' ? Buffer.from(tekst, 'base64') : qpBytes(tekst, true), cs.split('*')[0]); } catch { return m; }
  });
}
function splitsKop(buf) {
  const s = buf.toString('latin1');
  let i = s.indexOf('\r\n\r\n'), l = 4;
  const j = s.indexOf('\n\n');
  if (i < 0 || (j >= 0 && j < i)) { i = j; l = 2; }
  if (i < 0) return { kop: s, lichaam: Buffer.alloc(0) };
  return { kop: s.slice(0, i), lichaam: buf.subarray(i + l) };
}
function leesKop(tekst) {
  const kop = new Map();
  for (const regel of tekst.replace(/\r?\n[ \t]+/g, ' ').split(/\r?\n/)) {
    const i = regel.indexOf(':'); if (i <= 0) continue;
    const k = regel.slice(0, i).toLowerCase(), w = regel.slice(i + 1).trim();
    if (!kop.has(k)) kop.set(k, []);
    kop.get(k).push(w);
  }
  return kop;
}
const eerste = (kop, k) => (kop.get(k) || [''])[0];
function paramLijst(waarde) {
  const delen = []; let huidig = '', q = false;
  for (const ch of String(waarde)) { if (ch === '"') q = !q; if (ch === ';' && !q) { delen.push(huidig); huidig = ''; } else huidig += ch; }
  delen.push(huidig);
  const hoofd = delen.shift().trim().toLowerCase(), params = {};
  const ruw = {};
  for (const d of delen) { const k = d.indexOf('='); if (k > 0) ruw[d.slice(0, k).trim().toLowerCase()] = d.slice(k + 1).trim().replace(/^"|"$/g, ''); }
  for (const [k, v] of Object.entries(ruw)) {
    let m;
    if ((m = k.match(/^(.+?)\*(\d+)\*?$/))) continue; // vervolgstukken: hieronder
    if (k.endsWith('*')) { const mm = v.match(/^([^']*)'[^']*'(.*)$/); params[k.slice(0, -1)] = mm ? decodeerTekst(Buffer.from(decodeURIComponent(mm[2].replace(/%(?![0-9A-Fa-f]{2})/g, '%25')), 'latin1').length ? Buffer.from(mm[2].replace(/%([0-9A-Fa-f]{2})/g, (x, h) => String.fromCharCode(parseInt(h, 16))), 'latin1') : Buffer.alloc(0), mm[1]) : v; } else params[k] = kopTekst(v);
  }
  const stukken = {};
  for (const [k, v] of Object.entries(ruw)) { const m = k.match(/^(.+?)\*(\d+)(\*?)$/); if (m) { (stukken[m[1]] ||= []).push({ n: +m[2], v, enc: m[3] === '*' }); } }
  for (const [naam, lijst] of Object.entries(stukken)) {
    lijst.sort((a, b) => a.n - b.n);
    let cs = 'utf-8', tekst = '';
    lijst.forEach((s, idx) => { let w = s.v; if (idx === 0 && s.enc) { const mm = w.match(/^([^']*)'[^']*'(.*)$/); if (mm) { cs = mm[1] || 'utf-8'; w = mm[2]; } } tekst += s.enc ? w : w.replace(/%/g, '%25'); });
    params[naam] = decodeerTekst(Buffer.from(tekst.replace(/%([0-9A-Fa-f]{2})/g, (x, h) => String.fromCharCode(parseInt(h, 16))), 'latin1'), cs);
  }
  return { hoofd, params };
}
function decodeerInhoud(buf, enc) {
  enc = String(enc || '').toLowerCase().trim();
  if (enc === 'base64') return Buffer.from(buf.toString('latin1').replace(/[^A-Za-z0-9+/=]/g, ''), 'base64');
  if (enc === 'quoted-printable') return qpBytes(buf.toString('latin1'), false);
  return buf;
}

// ---------- adressen
function leesAdressen(s) {
  const uit = []; const tekst = kopTekst(s);
  let huidig = '', q = false, hoek = false;
  const sluit = () => {
    const t = huidig.trim(); huidig = '';
    if (!t) return;
    const m = t.match(/^(.*?)<([^<>]+)>\s*$/);
    if (m) uit.push({ naam: m[1].trim().replace(/^"|"$/g, '').replace(/\\(.)/g, '$1'), adres: m[2].trim() });
    else if (/@/.test(t)) uit.push({ naam: '', adres: t.replace(/^"|"$/g, '') });
  };
  for (const ch of tekst) {
    if (ch === '"') q = !q;
    if (!q && ch === '<') hoek = true;
    if (!q && ch === '>') hoek = false;
    if ((ch === ',' || ch === ';') && !q && !hoek) sluit(); else huidig += ch;
  }
  sluit();
  return uit;
}
const adresTekst = (a) => (a.naam ? `${a.naam} <${a.adres}>` : a.adres);

// ---------- bericht lezen
function leesDeel(buf, uit, pad) {
  const { kop: kt, lichaam } = splitsKop(buf);
  const kop = leesKop(kt);
  const ct = paramLijst(eerste(kop, 'content-type') || 'text/plain; charset=us-ascii');
  const cd = paramLijst(eerste(kop, 'content-disposition') || '');
  const type = ct.hoofd;
  if (type.startsWith('multipart/') && ct.params.boundary) {
    const grens = '--' + ct.params.boundary, s = lichaam.toString('latin1');
    const delen = []; let pos = s.indexOf(grens);
    while (pos >= 0) {
      const na = pos + grens.length;
      if (s.startsWith('--', na)) break;
      const start = s.indexOf('\n', na) + 1;
      let eind = s.indexOf('\n' + grens, start);
      if (eind < 0) eind = s.length;
      let stuk = s.slice(start, eind); if (stuk.endsWith('\r')) stuk = stuk.slice(0, -1);
      delen.push(Buffer.from(stuk, 'latin1'));
      pos = s.indexOf(grens, eind);
      if (pos < 0) break;
    }
    delen.forEach((d, i) => leesDeel(d, uit, pad + '.' + (i + 1)));
    return;
  }
  const inhoud = decodeerInhoud(lichaam, eerste(kop, 'content-transfer-encoding'));
  const naam = cd.params.filename || ct.params.name || '';
  const cid = eerste(kop, 'content-id').replace(/^<|>$/g, '');
  const alsBijlage = cd.hoofd === 'attachment' || Boolean(naam) || (!type.startsWith('text/') && type !== 'message/delivery-status') || type === 'message/rfc822';
  if (!alsBijlage && type === 'text/plain') uit.tekst.push(decodeerTekst(inhoud, ct.params.charset));
  else if (!alsBijlage && type === 'text/html') uit.html.push(decodeerTekst(inhoud, ct.params.charset));
  else if (!alsBijlage && type.startsWith('text/')) uit.tekst.push(decodeerTekst(inhoud, ct.params.charset));
  else uit.bijlagen.push({ n: uit.bijlagen.length, naam: naam || (type === 'message/rfc822' ? 'doorgestuurd-bericht.eml' : 'bijlage'), type, grootte: inhoud.length, cid, inline: cd.hoofd === 'inline' || Boolean(cid), data: inhoud });
}
function leesBericht(buf) {
  const { kop: kt } = splitsKop(buf);
  const kop = leesKop(kt);
  const uit = { tekst: [], html: [], bijlagen: [] };
  leesDeel(buf, uit, '1');
  const adressen = (k) => (kop.get(k) || []).flatMap(leesAdressen);
  return {
    van: adressen('from'), aan: adressen('to'), cc: adressen('cc'), antwoordAan: adressen('reply-to'),
    onderwerp: kopTekst(eerste(kop, 'subject')), datum: eerste(kop, 'date'), messageId: eerste(kop, 'message-id'),
    inReplyTo: eerste(kop, 'in-reply-to'), references: eerste(kop, 'references'),
    tekst: uit.tekst.join('\n\n'), html: uit.html.join('\n'), bijlagen: uit.bijlagen,
  };
}
// alleen de kop (voor lijsten)
function leesKopBericht(buf) {
  const kop = leesKop(splitsKop(buf).kop);
  const adressen = (k) => (kop.get(k) || []).flatMap(leesAdressen);
  return { van: adressen('from'), aan: adressen('to'), cc: adressen('cc'), onderwerp: kopTekst(eerste(kop, 'subject')), datum: eerste(kop, 'date'), messageId: eerste(kop, 'message-id') };
}

// ---------- bericht maken
const schoon = (s) => String(s ?? '').replace(/[\r\n]+/g, ' ').trim();
const kopCodering = (s) => (/^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${Buffer.from(s, 'utf8').toString('base64')}?=`);
const adresKop = (a) => (a.naam ? `${/^[\x20-\x7e]*$/.test(a.naam) && !/[",<>()@]/.test(a.naam) ? a.naam : kopCodering(a.naam)} <${a.adres}>` : `<${a.adres}>`);
const b64Regels = (buf) => buf.toString('base64').replace(/(.{76})/g, '$1\r\n');
function maakBericht({ van, aan, cc = [], onderwerp, tekst, html, bijlagen = [], inReplyTo, references, domein = 'intivo.nl' }) {
  const kop = [
    `From: ${adresKop(van)}`, `To: ${aan.map(adresKop).join(', ')}`, ...(cc.length ? [`Cc: ${cc.map(adresKop).join(', ')}`] : []),
    `Subject: ${kopCodering(schoon(onderwerp))}`, `Date: ${new Date().toUTCString().replace('GMT', '+0000')}`, `Message-ID: <${crypto.randomUUID()}@${domein}>`,
    ...(inReplyTo ? [`In-Reply-To: ${schoon(inReplyTo)}`] : []), ...(references ? [`References: ${schoon(references)}`] : []), 'MIME-Version: 1.0',
  ];
  const tekstDeel = `Content-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n${b64Regels(Buffer.from(String(tekst).replace(/\r?\n/g, '\r\n'), 'utf8'))}\r\n`;
  let hoofd = tekstDeel; // het berichtdeel: alleen tekst, of tekst en html naast elkaar
  if (html) {
    const ga = '=_alt_' + crypto.randomBytes(12).toString('hex');
    hoofd = `Content-Type: multipart/alternative; boundary="${ga}"\r\n\r\n--${ga}\r\n${tekstDeel}--${ga}\r\nContent-Type: text/html; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n${b64Regels(Buffer.from(String(html), 'utf8'))}\r\n--${ga}--\r\n`;
  }
  if (!bijlagen.length) return Buffer.from(kop.join('\r\n') + '\r\n' + hoofd, 'latin1');
  const g = '=_intivo_' + crypto.randomBytes(12).toString('hex');
  let uit = kop.join('\r\n') + `\r\nContent-Type: multipart/mixed; boundary="${g}"\r\n\r\n--${g}\r\n${hoofd}`;
  for (const b of bijlagen) {
    const naam = schoon(b.naam).replace(/"/g, '') || 'bijlage';
    uit += `--${g}\r\nContent-Type: ${schoon(b.type || 'application/octet-stream')}; name="${kopCodering(naam)}"\r\nContent-Disposition: attachment; filename="${kopCodering(naam)}"\r\nContent-Transfer-Encoding: base64\r\n\r\n${b64Regels(b.data)}\r\n`;
  }
  return Buffer.from(uit + `--${g}--\r\n`, 'latin1');
}

module.exports = { leesBericht, leesKopBericht, leesAdressen, adresTekst, kopTekst, maakBericht, decodeerTekst };
