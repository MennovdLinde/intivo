'use strict';
// Webpush zonder pakketten: VAPID (RFC 8292) en versleuteling van de melding (RFC 8291, aes128gcm).
const crypto = require('node:crypto');

const b64 = (buf) => Buffer.from(buf).toString('base64url');
const van64 = (s) => Buffer.from(String(s), 'base64url');

function nieuweSleutels() {
  const e = crypto.createECDH('prime256v1');
  e.generateKeys();
  return { priv: b64(e.getPrivateKey()), pub: b64(e.getPublicKey()) };
}
function ondertekenSleutel(k) {
  const pub = van64(k.pub);
  return crypto.createPrivateKey({ key: { kty: 'EC', crv: 'P-256', x: b64(pub.subarray(1, 33)), y: b64(pub.subarray(33, 65)), d: k.priv }, format: 'jwk' });
}
function vapidKop(endpoint, k, sub) {
  const aud = new URL(endpoint).origin;
  const deel = (o) => b64(JSON.stringify(o));
  const kopStuk = deel({ typ: 'JWT', alg: 'ES256' }) + '.' + deel({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub });
  const sig = crypto.sign('sha256', Buffer.from(kopStuk), { key: ondertekenSleutel(k), dsaEncoding: 'ieee-p1363' });
  return `vapid t=${kopStuk}.${b64(sig)}, k=${k.pub}`;
}

// Versleutelt de lading voor één abonnement. `vast` is alleen voor de test met de voorbeeldwaarden uit de RFC.
function versleutel(abo, tekst, vast) {
  const uaPub = van64(abo.p256dh), auth = van64(abo.auth);
  const as = crypto.createECDH('prime256v1');
  if (vast) as.setPrivateKey(van64(vast.priv)); else as.generateKeys();
  const asPub = as.getPublicKey();
  const geheim = as.computeSecret(uaPub);
  const ikm = Buffer.from(crypto.hkdfSync('sha256', geheim, auth, Buffer.concat([Buffer.from('WebPush: info\0'), uaPub, asPub]), 32));
  const salt = vast ? van64(vast.salt) : crypto.randomBytes(16);
  const cek = Buffer.from(crypto.hkdfSync('sha256', ikm, salt, Buffer.from('Content-Encoding: aes128gcm\0'), 16));
  const nonce = Buffer.from(crypto.hkdfSync('sha256', ikm, salt, Buffer.from('Content-Encoding: nonce\0'), 12));
  const c = crypto.createCipheriv('aes-128-gcm', cek, nonce);
  const cipher = Buffer.concat([c.update(Buffer.concat([Buffer.from(tekst), Buffer.from([2])])), c.final(), c.getAuthTag()]);
  const kop = Buffer.alloc(21); salt.copy(kop, 0); kop.writeUInt32BE(4096, 16); kop[20] = asPub.length;
  return Buffer.concat([kop, asPub, cipher]);
}

function maak({ q, q1, run, instelling, zetInstelling, badgeVoor, onderwerp = 'mailto:info@intivo.nl' }) {
  function sleutels() {
    const priv = instelling('vapid_priv'), pub = instelling('vapid_pub');
    if (priv && pub) return { priv, pub };
    const k = nieuweSleutels();
    zetInstelling('vapid_priv', k.priv); zetInstelling('vapid_pub', k.pub);
    return k;
  }
  async function stuurNaar(abo, lading0) {
    const k = sleutels();
    let lading = lading0;
    try { if (badgeVoor) lading = { ...lading0, badge: badgeVoor(abo.user_id) }; } catch (e) { /* zonder getal op het icoon */ }
    try {
      const r = await fetch(abo.endpoint, {
        method: 'POST',
        headers: { Authorization: vapidKop(abo.endpoint, k, onderwerp), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '86400', Urgency: 'normal' },
        body: versleutel(abo, JSON.stringify(lading)),
        signal: AbortSignal.timeout(10000),
      });
      if (r.status === 404 || r.status === 410) { run('DELETE FROM push_abonnementen WHERE id = ?', abo.id); return false; } // apparaat heeft zich afgemeld
      if (!r.ok) { console.error('Push mislukt (' + r.status + '):', (await r.text()).slice(0, 200)); return false; }
      return true;
    } catch (e) { console.error('Push mislukt:', e.message); return false; }
  }
  const naarGebruikers = (ids, lading) => Promise.all(ids.flatMap((id) => q('SELECT * FROM push_abonnementen WHERE user_id = ?', id).map((a) => stuurNaar(a, lading))));
  const naarAnderen = (vanId, lading) => naarGebruikers(q('SELECT id FROM users WHERE id != ?', vanId).map((u) => u.id), lading);
  const naarIedereen = (lading) => naarGebruikers(q('SELECT id FROM users').map((u) => u.id), lading);
  return { sleutels, publiek: () => sleutels().pub, stuurNaar, naarGebruikers, naarAnderen, naarIedereen };
}

module.exports = { maak, versleutel, vapidKop, nieuweSleutels };
