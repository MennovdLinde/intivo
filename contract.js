'use strict';
// Contract met invulvelden: sjabloon (markdown met {{velden}}) omzetten naar een nette pagina, en een controlecijfer (hash) van de tekst.
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const MAP = path.join(process.env.INTIVO_DATA || path.join(__dirname, 'data'), 'contracten');
// Velden die aangepast kunnen worden. De namen in {{...}} staan in het sjabloon; de standaardwaarden zijn de huidige afspraken.
const VELDEN = [
  { groep: 'Menno van de Linde', key: 'menno_adres', label: 'Adres', standaard: 'Molweg 4 te Terschuur' },
  { groep: 'Menno van de Linde', key: 'menno_geboortedatum', label: 'Geboortedatum', standaard: '16-11-1993' },
  { groep: 'Cun Jin Kam (C.J.)', key: 'cj_adres', label: 'Adres', standaard: 'Sint Jacobstraat 14 te Alkmaar' },
  { groep: 'Cun Jin Kam (C.J.)', key: 'cj_geboortedatum', label: 'Geboortedatum', standaard: '13-03-1990' },
  { groep: 'Intivo B.V.', key: 'intivo_adres', label: 'Vestigingsadres', standaard: 'Molweg 4 te Terschuur' },
  { groep: 'Afspraken', key: 'startdatum', label: 'Startdatum van de samenwerking (voor rechten en vesting)', standaard: '04-12-2026' },
  { groep: 'Afspraken', key: 'limiet_keer', label: 'Eén bestuurder mag uitgeven tot, per keer', standaard: '€ 1.000' },
  { groep: 'Afspraken', key: 'limiet_kwartaal', label: 'Eén bestuurder mag uitgeven tot, per kwartaal', standaard: '€ 5.000' },
  { groep: 'Afspraken', key: 'rente', label: 'Rente op een lening van een aandeelhouder', standaard: '8%' },
  { groep: 'Ondertekening', key: 'plaats', label: 'Plaats van ondertekening', standaard: 'Haarlem' },
];
const standaardVelden = () => Object.fromEntries(VELDEN.map((v) => [v.key, v.standaard]));
const sjabloonBestaat = () => fs.existsSync(path.join(MAP, 'samenwerkingsovereenkomst.md'));
const sjabloon = () => fs.readFileSync(path.join(MAP, 'samenwerkingsovereenkomst.md'), 'utf8');

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const inline = (t) => esc(t).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\*([^*]+)\*/g, '<i>$1</i>');

// markdown (het soort dat in het sjabloon staat) naar html
function naarHtml(md) {
  const regels = md.split('\n'); let i = 0, titel = '', sub = '';
  if (regels[0].trim() === '---') { i = 1; while (regels[i].trim() !== '---') { const m = regels[i].match(/^(title|subtitle):\s*"(.*)"\s*$/); if (m) (m[1] === 'title' ? (titel = m[2]) : (sub = m[2])); i++; } i++; }
  let uit = `<h1>${inline(titel)}</h1><p class="sub">${inline(sub)}</p>`; let lijst = null;
  const sluit = () => { if (lijst) { uit += `</${lijst}>`; lijst = null; } };
  for (; i < regels.length; i++) {
    const t = regels[i].trim();
    if (!t) { sluit(); continue; }
    if (t === '\\newpage') { sluit(); uit += '<div class="pagina"></div>'; continue; }
    if (t.startsWith('### ')) { sluit(); uit += `<h3>${inline(t.slice(4))}</h3>`; continue; }
    if (t.startsWith('## ')) { sluit(); uit += `<h2>${inline(t.slice(3))}</h2>`; continue; }
    if (t.startsWith('|')) {
      sluit(); const blok = [];
      while (i < regels.length && regels[i].trim().startsWith('|')) { blok.push(regels[i].trim()); i++; }
      i--;
      const cel = blok.map((r) => r.replace(/^\|/, '').replace(/\|\s*$/, '').split('|').map((c) => c.trim()));
      const kop = cel[0], body = cel.slice(2);
      uit += `<table><thead><tr>${kop.map((c) => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${body.map((r) => `<tr>${r.map((c, k) => (k === 0 ? `<th class="rk">${inline(c)}</th>` : `<td>${/§HAND_/.test(c) ? c : inline(c)}</td>`)).join('')}</tr>`).join('')}</tbody></table>`;
      continue;
    }
    if (t.startsWith('- ')) { if (lijst !== 'ul') { sluit(); uit += '<ul>'; lijst = 'ul'; } uit += `<li>${inline(t.slice(2))}</li>`; continue; }
    const num = t.match(/^(\d+)\.\s+(.*)$/);
    if (num) { if (lijst !== 'ol') { sluit(); uit += '<ol>'; lijst = 'ol'; } uit += `<li>${inline(num[2])}</li>`; continue; }
    sluit();
    const cl = t.match(/^(\d+\.\d+)\s+(.*)$/), lt = t.match(/^([A-E])\.\s+(.*)$/);
    if (cl) uit += `<p class="cl"><b>${cl[1]}</b><span>${inline(cl[2])}</span></p>`;
    else if (lt && !t.startsWith('**')) uit += `<p class="cl"><b>${lt[1]}.</b><span>${inline(lt[2])}</span></p>`;
    else uit += `<p>${inline(t)}</p>`;
  }
  sluit();
  return uit;
}

// Vult de velden in en maakt de pagina. `hand`: { menno: {png, tijd}, cj: {...} }
function rendeer(velden, hand = {}, bron = '') {
  const v = { ...standaardVelden(), ...velden };
  const datum = (ms) => new Date(ms).toLocaleDateString('nl-NL', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Europe/Amsterdam' }).replace(/\//g, '-');
  const laatste = Math.max(0, ...Object.values(hand).map((h) => h.tijd));
  const alle = hand.menno && hand.cj;
  let md = bron || sjabloon();
  md = md.replace(/\{\{(\w+)\}\}/g, (m, k) => (k === 'datum_ondertekening' ? (alle ? datum(laatste) : '____________________') : k === 'status_tekst' ? (alle ? 'Ondertekend in het platform op ' + datum(laatste) : 'Concept, nog niet volledig ondertekend') : (v[k] !== undefined && String(v[k]).trim() ? String(v[k]).replace(/\n/g, ' ') : '____________________')));
  // tekstversie voor het controlecijfer: zonder de handtekeningen zelf
  const tekst = md.replace(/§\w+§/g, '').replace(/Ondertekend in het platform op [\d-]+|Concept, nog niet volledig ondertekend/g, '').replace(/ondertekend te (.*?) op (?:[\d-]+|_+)\./g, 'ondertekend te $1.');
  let html = naarHtml(md);
  const sig = (h, naam) => (h ? `<img class="hand" src="${esc(h.png)}" alt="Handtekening ${esc(naam)}">` : '');
  html = html.replace('§HAND_MENNO§', sig(hand.menno, 'Menno')).replace('§HAND_CJ§', sig(hand.cj, 'C.J.')).replace('§DATUM_MENNO§', hand.menno ? datum(hand.menno.tijd) : '__-__-____').replace('§DATUM_CJ§', hand.cj ? datum(hand.cj.tijd) : '__-__-____');
  return { html, hash: crypto.createHash('sha256').update(tekst.replace(/\s+/g, ' ').trim()).digest('hex') };
}

// Artikelen: de bron wordt gesplitst bij elke regel die met ### begint. Sectie 0 is de titelkop.
const secties = (bron) => (bron || sjabloon()).split(/^(?=### )/m);
const sectieNaam = (t, i) => (i === 0 ? 'Titel en ondertitel' : (t.match(/^### (.*)$/m) || [, 'Onderdeel ' + i])[1]);
// Zet de nieuwe tekst van één artikel in de bron. Geeft { bron } of { fout }.
function wijzigSectie(bron, nr, tekst) {
  const delen = secties(bron);
  if (!(nr >= 0 && nr < delen.length)) return { fout: 'Dit artikel bestaat niet.' };
  tekst = String(tekst || '').replace(/\r\n?/g, '\n').replace(/\s+$/, '') + '\n\n';
  if (tekst.length > 20000) return { fout: 'De tekst is te lang.' };
  if (nr === 0 && !/^---\n[\s\S]*?\n---\n/.test(tekst)) return { fout: 'De titelkop moet tussen twee regels --- blijven staan.' };
  if (nr > 0 && (!tekst.startsWith('### ') || /\n### /.test(tekst))) return { fout: 'Een artikel begint met één kopregel die met ### begint, en bevat geen tweede kopregel met ###.' };
  const oud = delen[nr]; delen[nr] = nr === 0 ? tekst : tekst;
  const nieuw = delen.join('');
  for (const tk of ['§HAND_MENNO§', '§HAND_CJ§', '§DATUM_MENNO§', '§DATUM_CJ§']) if (nieuw.split(tk).length !== 2) return { fout: `De code ${tk} voor de handtekeningen moet precies één keer in het contract blijven staan.` };
  const onbekend = [...nieuw.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]).filter((k) => !VELDEN.some((d) => d.key === k) && !['datum_ondertekening', 'status_tekst'].includes(k));
  if (onbekend.length) return { fout: `Onbekend veld {{${onbekend[0]}}}. Gebruik alleen velden uit het lijstje.` };
  return { bron: nieuw, gewijzigd: oud.trim() !== tekst.trim() };
}

module.exports = { VELDEN, standaardVelden, sjabloonBestaat, sjabloon, rendeer, secties, sectieNaam, wijzigSectie };
