'use strict';
// Minimale SMTP-client (zonder pakketten): verstuurt een tekstmail via TLS (poort 465) met AUTH LOGIN.
// Instellingen komen uit de omgeving (zie deploy/): SMTP_USER, SMTP_PASS, optioneel SMTP_HOST, SMTP_PORT, MAIL_TO.
const tls = require('node:tls');
const net = require('node:net');
const crypto = require('node:crypto');

const cfg = () => ({
  host: process.env.SMTP_HOST || 'smtp.transip.email',
  port: Number(process.env.SMTP_PORT) || 465,
  user: process.env.SMTP_USER || '',
  pass: process.env.SMTP_PASS || '',
  to: process.env.MAIL_TO || process.env.SMTP_USER || '',
  zonderTls: process.env.SMTP_TLS === 'none', // alleen voor testen met een nepserver
});
const ingesteld = () => { const c = cfg(); return Boolean(c.user && c.pass && c.to); };

const schoon = (s) => String(s ?? '').replace(/[\r\n]+/g, ' ').trim();
const b64 = (s) => Buffer.from(s, 'utf8').toString('base64');
const kopTekst = (s) => (/^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${b64(s)}?=`);

function verstuur({ onderwerp, tekst, replyTo, aan, afzender }) {
  const c = cfg();
  if (aan) c.to = schoon(aan); // andere ontvanger dan MAIL_TO (meldingen aan Menno of C.J.)
  if (!ingesteld()) return Promise.reject(new Error('SMTP niet ingesteld'));
  const kopregels = [
    `From: ${kopTekst(afzender || 'Intivo website')} <${c.user}>`,
    `To: <${c.to}>`,
    ...(replyTo ? [`Reply-To: <${schoon(replyTo)}>`] : []),
    `Subject: ${kopTekst(schoon(onderwerp))}`,
    `Date: ${new Date().toUTCString()}`,
    `Message-ID: <${crypto.randomUUID()}@intivo.nl>`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
  ];
  const lichaam = b64(tekst).replace(/(.{76})/g, '$1\r\n');
  const bericht = kopregels.join('\r\n') + '\r\n\r\n' + lichaam + '\r\n';

  return smtp(c, [c.to], bericht);
}

// Eén SMTP-sessie: verstuurt een kant-en-klaar bericht (tekst met CRLF) naar één of meer ontvangers
function smtp(c, ontvangers, bericht) {
  return new Promise((ok, fout) => {
    const socket = c.zonderTls
      ? net.connect(c.port, c.host)
      : tls.connect({ host: c.host, port: c.port, servername: c.host });
    let buf = '';
    let wacht = null;
    let klaar = false;
    const einde = (err) => { if (klaar) return; klaar = true; clearTimeout(timer); socket.destroy(); err ? fout(err) : ok(); };
    const timer = setTimeout(() => einde(new Error('SMTP time-out')), 60000);
    socket.setEncoding('utf8');
    socket.on('error', einde);
    socket.on('close', () => einde(new Error('SMTP verbinding gesloten')));
    socket.on('data', (d) => {
      buf += d;
      // een antwoord is klaar als de laatste regel "123 tekst" is (geen streepje na de code)
      const regels = buf.split('\r\n');
      if (regels.length > 1 && /^\d{3} /.test(regels[regels.length - 2] || '') ) {
        const antwoord = buf; buf = '';
        if (wacht) { const w = wacht; wacht = null; w(antwoord); }
      }
    });
    const lees = () => new Promise((r) => { wacht = r; });
    const stuur = (regel) => socket.write(regel + '\r\n');
    const verwacht = async (code) => {
      const a = await lees();
      if (!a.startsWith(String(code)) && !new RegExp(`(^|\\r\\n)${code}[ -]`).test(a)) throw new Error('SMTP verwachtte ' + code + ', kreeg: ' + a.slice(0, 120).trim());
    };
    (async () => {
      await verwacht(220);
      stuur('EHLO intern.intivo.nl'); await verwacht(250);
      stuur('AUTH LOGIN'); await verwacht(334);
      stuur(b64(c.user)); await verwacht(334);
      stuur(b64(c.pass)); await verwacht(235);
      stuur(`MAIL FROM:<${c.user}>`); await verwacht(250);
      for (const r of ontvangers) { stuur(`RCPT TO:<${r}>`); await verwacht(250); }
      stuur('DATA'); await verwacht(354);
      socket.write(bericht.replace(/\r\n\./g, '\r\n..') + '\r\n.\r\n'); await verwacht(250);
      stuur('QUIT');
      einde();
    })().catch(einde);
  });
}

// Verstuurt een volledig opgebouwd bericht (Buffer, alleen ASCII) vanaf de zakelijke mailbox
function verstuurRuw(raw, ontvangers) {
  const c = cfg();
  if (!ingesteld()) return Promise.reject(new Error('SMTP niet ingesteld'));
  const geldig = ontvangers.map(schoon).filter((x) => /^[^\s<>@,;]+@[^\s<>@,;]+\.[^\s<>@,;]+$/.test(x));
  if (!geldig.length) return Promise.reject(new Error('Geen geldige ontvanger'));
  return smtp(c, geldig, raw.toString('latin1'));
}

module.exports = { verstuur, verstuurRuw, ingesteld };
