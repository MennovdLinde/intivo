'use strict';
// Minimale IMAP-client zonder pakketten (TLS, poort 993): inloggen, mappen, zoeken, ophalen, markeren, verplaatsen, toevoegen.
const tls = require('node:tls');
const net = require('node:net');

const cfg = () => ({
  host: process.env.IMAP_HOST || 'imap.transip.email',
  port: Number(process.env.IMAP_PORT) || 993,
  user: process.env.IMAP_USER || process.env.SMTP_USER || '',
  pass: process.env.IMAP_PASS || process.env.SMTP_PASS || '',
  zonderTls: process.env.IMAP_TLS === 'none', // alleen voor testen met een nepserver
});
const ingesteld = () => { const c = cfg(); return Boolean(c.user && c.pass); };
const quote = (s) => '"' + String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/[\r\n]/g, '') + '"';

// ---- een antwoordregel (met eventuele literals) omzetten naar tokens
function tokens(tekst, lits) {
  let i = 0;
  const lees = () => {
    while (tekst[i] === ' ') i++;
    const c = tekst[i];
    if (c === '(') { i++; const lijst = []; while (i < tekst.length && tekst[i] !== ')') { lijst.push(lees()); while (tekst[i] === ' ') i++; } i++; return lijst; }
    if (c === '"') { i++; let s = ''; while (i < tekst.length && tekst[i] !== '"') { if (tekst[i] === '\\') i++; s += tekst[i++]; } i++; return s; }
    if (c === '\u0000') { const e = tekst.indexOf('\u0000', i + 1); const n = Number(tekst.slice(i + 1, e)); i = e + 1; return lits[n]; }
    let s = '';
    while (i < tekst.length && tekst[i] !== ' ' && tekst[i] !== ')' && tekst[i] !== '(') {
      if (tekst[i] === '[') { // BODY[HEADER.FIELDS (FROM TO)] bevat spaties en haakjes
        const e = tekst.indexOf(']', i); s += tekst.slice(i, e + 1); i = e + 1;
      } else if (tekst[i] === '<' && s.endsWith(']')) { const e = tekst.indexOf('>', i); s += tekst.slice(i, e + 1); i = e + 1; }
      else s += tekst[i++];
    }
    return s === 'NIL' ? null : s;
  };
  const uit = [];
  while (i < tekst.length) { while (tekst[i] === ' ') i++; if (i >= tekst.length) break; uit.push(lees()); }
  return uit;
}

class Imap {
  constructor(opties) { this.c = { ...cfg(), ...opties }; this.buf = Buffer.alloc(0); this.wachtrij = []; this.wachters = []; this.teller = 0; this.fout = null; this.caps = new Set(); }
  verbind() {
    const c = this.c;
    return new Promise((ok, fout) => {
      const s = this.socket = c.zonderTls ? net.connect(c.port, c.host) : tls.connect({ host: c.host, port: c.port, servername: c.host });
      s.setTimeout(30000, () => s.destroy(new Error('IMAP time-out')));
      s.on('data', (d) => { this.buf = Buffer.concat([this.buf, d]); this.verwerk(); });
      s.on('error', (e) => { this.fout = e; this.wek(); fout(e); });
      s.on('close', () => { this.fout = this.fout || new Error('IMAP-verbinding gesloten'); this.wek(); });
      s.once(c.zonderTls ? 'connect' : 'secureConnect', () => ok());
    }).then(() => this.volgende()).then((groet) => { if (!groet || groet[0] !== '*') throw new Error('Onverwachte begroeting van de mailserver'); });
  }
  wek() { while (this.wachters.length) this.wachters.shift()(); }
  // haalt volledige antwoorden (inclusief literals) uit de buffer
  verwerk() {
    for (;;) {
      let pos = 0; const lits = []; let tekst = '';
      let klaar = false;
      for (;;) {
        const e = this.buf.indexOf('\r\n', pos);
        if (e < 0) break;
        const regel = this.buf.toString('latin1', pos, e);
        const m = regel.match(/\{(\d+)\}$/);
        if (m) {
          const n = Number(m[1]);
          if (this.buf.length < e + 2 + n) break; // literal nog niet binnen
          tekst += regel.slice(0, -m[0].length) + '\u0000' + lits.length + '\u0000';
          lits.push(Buffer.from(this.buf.subarray(e + 2, e + 2 + n)));
          pos = e + 2 + n;
        } else { tekst += regel; pos = e + 2; klaar = true; break; }
      }
      if (!klaar) return;
      this.buf = this.buf.subarray(pos);
      this.wachtrij.push(tekst.startsWith('+') ? ['+', tekst.slice(1).trim()] : tokens(tekst, lits));
      this.wek();
    }
  }
  async volgende() {
    while (!this.wachtrij.length) { if (this.fout) throw this.fout; await new Promise((r) => this.wachters.push(r)); }
    return this.wachtrij.shift();
  }
  // stuurt een opdracht en verzamelt de ongetagde antwoorden tot het getagde antwoord
  async cmd(tekst, literal) {
    const tag = 'A' + String(++this.teller).padStart(3, '0');
    if (literal) {
      this.socket.write(`${tag} ${tekst} {${literal.length}}\r\n`);
      let r = await this.volgende();
      while (r[0] !== '+') { if (r[0] === tag) throw new Error('IMAP: ' + r.slice(1).join(' ')); r = await this.volgende(); }
      this.socket.write(Buffer.concat([literal, Buffer.from('\r\n')]));
    } else this.socket.write(`${tag} ${tekst}\r\n`);
    const ongetagd = [];
    for (;;) {
      const r = await this.volgende();
      if (r[0] === tag) {
        if (r[1] !== 'OK') throw new Error(`IMAP ${tekst.split(' ')[0]} mislukt: ${r.slice(1).filter((x) => typeof x === 'string').join(' ')}`);
        return ongetagd;
      }
      ongetagd.push(r);
    }
  }
  async login() {
    await this.cmd(`LOGIN ${quote(this.c.user)} ${quote(this.c.pass)}`);
    for (const r of await this.cmd('CAPABILITY')) if (r[1] === 'CAPABILITY') r.slice(2).forEach((x) => this.caps.add(String(x).toUpperCase()));
  }
  async mappen() {
    const uit = [];
    for (const r of await this.cmd('LIST "" "*"')) {
      if (r[1] !== 'LIST') continue;
      const attrs = (r[2] || []).map((x) => String(x).toLowerCase());
      if (attrs.includes('\\noselect')) continue;
      uit.push({ naam: r[4], scheiding: r[3], attrs });
    }
    return uit;
  }
  async kies(map) {
    const r = await this.cmd(`SELECT ${quote(map)}`);
    const exists = r.find((x) => x[2] === 'EXISTS');
    return { berichten: exists ? Number(exists[1]) : 0 };
  }
  async zoek(criteria) { // geeft uid's, oplopend
    const r = await this.cmd(`UID SEARCH ${criteria}`);
    const s = r.find((x) => x[1] === 'SEARCH');
    return s ? s.slice(2).map(Number).filter((n) => n > 0).sort((a, b) => a - b) : [];
  }
  // ruwe FETCH-antwoorden naar { uid, flags, grootte, delen: {sectie: Buffer} }
  async haal(uids, items) {
    if (!uids.length) return [];
    const uit = [];
    for (const r of await this.cmd(`UID FETCH ${uids.join(',')} (${items})`)) {
      if (r[2] !== 'FETCH' || !Array.isArray(r[3])) continue;
      const o = { uid: 0, flags: [], grootte: 0, delen: {} }; const l = r[3];
      for (let i = 0; i + 1 < l.length; i += 2) {
        const k = String(l[i]).toUpperCase(), v = l[i + 1];
        if (k === 'UID') o.uid = Number(v); else if (k === 'FLAGS') o.flags = (v || []).map(String); else if (k === 'RFC822.SIZE') o.grootte = Number(v);
        else if (k.startsWith('BODY[')) o.delen[k] = Buffer.isBuffer(v) ? v : Buffer.from(String(v || ''), 'latin1');
      }
      uit.push(o);
    }
    return uit;
  }
  async vlag(uid, vlag, aan) { await this.cmd(`UID STORE ${uid} ${aan ? '+' : '-'}FLAGS.SILENT (${vlag})`); }
  async verplaats(uid, naar) {
    if (this.caps.has('MOVE')) { await this.cmd(`UID MOVE ${uid} ${quote(naar)}`); return; }
    await this.cmd(`UID COPY ${uid} ${quote(naar)}`);
    await this.cmd(`UID STORE ${uid} +FLAGS.SILENT (\\Deleted)`);
    await this.cmd(this.caps.has('UIDPLUS') ? `UID EXPUNGE ${uid}` : 'EXPUNGE');
  }
  async toevoegen(map, bericht, vlaggen = '\\Seen') { await this.cmd(`APPEND ${quote(map)} (${vlaggen})`, bericht); }
  sluit() { try { this.socket.write(`A999 LOGOUT\r\n`); } catch {} setTimeout(() => this.socket && this.socket.destroy(), 300); }
}

// opent een verbinding, voert `werk` uit en sluit altijd netjes
async function sessie(werk) {
  if (!ingesteld()) throw new Error('De mailbox is op de server nog niet ingesteld (IMAP_USER en IMAP_PASS, of SMTP_USER en SMTP_PASS).');
  const i = new Imap();
  try { await i.verbind(); await i.login(); return await werk(i); } finally { i.sluit(); }
}

module.exports = { Imap, sessie, ingesteld, tokens, quote };
