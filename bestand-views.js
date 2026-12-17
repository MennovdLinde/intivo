'use strict';
// Schermen voor Bestanden: overzicht met uploaden, en een blok op de klantkaart.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const moment = (ms) => new Date(ms).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Amsterdam' });
const grootte = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(n / 1000)) + ' kB');

// Uploadformulier; met relatie vast (op de klantkaart) of met een keuzelijst
function uploadForm({ klanten = [], relatie = null, terug = '/intern/bestanden' }) {
  return `<form class="rij bestandform" method="post" action="/intern/bestanden" enctype="multipart/form-data">
  <input type="hidden" name="terug" value="${esc(terug)}">
  <div><label for="bestand">Bestand(en)</label><input type="file" id="bestand" name="bestand" multiple required></div>
  ${relatie ? `<input type="hidden" name="relatie_id" value="${relatie.id}">` : `<div><label for="relatie_id">Bij klant (optioneel)</label><select id="relatie_id" name="relatie_id"><option value="">Geen klant</option>${klanten.map((k) => `<option value="${k.id}">${esc(k.naam)}</option>`).join('')}</select></div>`}
  <div><label for="omschrijving">Omschrijving (optioneel)</label><input type="text" id="omschrijving" name="omschrijving" maxlength="300" placeholder="Bijvoorbeeld: getekend arbeidscontract, kopie ID"></div>
  <div><button class="knop" type="submit">Uploaden</button> <span class="hulp">Pdf, foto, Word, Excel en dergelijke, samen tot 25 MB. Wordt versleuteld opgeslagen op onze eigen server.</span></div>
</form>`;
}

const rij = (b, { klant = true, terug }) => `<div class="taak"><span class="t"><a href="/intern/bestanden/${b.id}" target="_blank" rel="noopener"><b>${esc(b.naam)}</b></a>${b.omschrijving ? ` <small style="color:var(--zacht)">· ${esc(b.omschrijving)}</small>` : ''}<br>
  <small>${[klant && b.klant ? `<a href="/intern/klanten/${b.relatie_id}">${esc(b.klant)}</a>` : '', grootte(b.grootte), esc(b.door || ''), moment(b.aangemaakt)].filter(Boolean).join(' · ')} · <a href="/intern/bestanden/${b.id}?dl=1">Downloaden</a></small></span>
  <form method="post" action="/intern/bestanden/${b.id}/verwijder" onsubmit="return confirm('${esc(b.naam.replace(/'/g, ''))} definitief verwijderen? Dit kan niet ongedaan worden.')"><input type="hidden" name="terug" value="${esc(terug)}"><button class="weg" type="submit" aria-label="Verwijderen" title="Verwijderen">×</button></form></div>`;

function pagina(ctx, rijen, { klanten, fout, ok }) {
  return `<div class="kop"><div><h1>Bestanden</h1><p class="hulp" style="margin:0">Contracten, kopieën en andere stukken met persoonsgegevens. Zet ze hier in plaats van ze te mailen. Alleen te openen na inloggen.</p></div></div>
${fout ? `<div class="paneel waarschuw">${esc(fout)}</div>` : ok ? `<div class="paneel" style="padding:12px 18px">${esc(ok)}</div>` : ''}
<div class="paneel"><h2>Uploaden</h2>${uploadForm({ klanten })}</div>
<div class="paneel"><h2>Alle bestanden${rijen.length ? ` <span class="teller grijs">${rijen.length}</span>` : ''}</h2>${rijen.length ? rijen.map((b) => rij(b, { terug: '/intern/bestanden' })).join('') : '<p class="leeg" style="margin:0">Nog geen bestanden.</p>'}</div>`;
}

// Blok op de klantkaart
function paneel(rijen, relatie) {
  const terug = `/intern/klanten/${relatie.id}#bestanden`;
  return `<div class="paneel" id="bestanden"><h2>Bestanden${rijen.length ? ` <span class="teller grijs">${rijen.length}</span>` : ''}</h2>
${rijen.length ? rijen.map((b) => rij(b, { klant: false, terug })).join('') : '<p class="leeg" style="margin:0 0 6px">Nog geen bestanden. Contracten en andere stukken met persoonsgegevens zet je hier, niet in de mail.</p>'}
<details class="kplus"><summary>+ Bestand uploaden</summary><div style="margin-top:10px">${uploadForm({ relatie, terug })}</div></details></div>`;
}

module.exports = { pagina, paneel };
