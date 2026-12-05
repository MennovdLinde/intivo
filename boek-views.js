'use strict';
// Schermen voor de boekhouding.
const B = require('./boekhouding');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dag = (d) => new Date(d + 'T12:00:00').toLocaleDateString('nl-NL', { day: 'numeric', month: 'short', year: 'numeric' });
const url = (o) => '/intern/boekhouding?' + new URLSearchParams(Object.fromEntries(Object.entries(o).filter(([, v]) => v))).toString();
const meld = (t) => (t ? `<div class="paneel"><b>${esc(t)}</b></div>` : '');

function overzicht(ctx, { per, rijen, t, soort, zoek, vandaag, open, melding }) {
  const [vorig, volg] = B.buren(per);
  const naarSoort = (s) => (s === 'jaar' ? String(per.jaar) : s === 'maand' ? `${per.jaar}-${String(per.m || (per.k - 1) * 3 + 1).padStart(2, '0')}` : `${per.jaar}-Q${per.k || Math.floor(((per.m || 1) - 1) / 3) + 1}`);
  const tab = (s, t2) => `<a href="${esc(url({ p: naarSoort(s), soort, zoek }))}" class="${per.soort === s ? 'actief' : ''}">${t2}</a>`;
  const filter = (s, t2) => `<a href="${esc(url({ p: per.code, soort: s, zoek }))}" class="${(soort || '') === s ? 'actief' : ''}">${t2}</a>`;
  const tarieven = B.BTW.map((p) => ({ p, ...(t.perTarief[p] || { omzet: 0, btwOnt: 0, kost: 0, btwVoor: 0 }) })).filter((x) => x.omzet || x.kost || x.p !== 0);
  const cat = (soortKey) => [...t.perCategorie].filter(([k]) => k.startsWith(soortKey + '|')).sort((a, b) => b[1] - a[1]);
  const rij = (r) => {
    const { excl, btw } = B.splits(r.bedrag_incl, r.btw_pct, r.btw_cent);
    return `<div class="boekrij"><div class="bd"><b>${esc(dag(r.datum))}</b><small>${r.soort === 'inkomst' ? 'Inkomst' : 'Kosten'}${ctx.bedrijf === 'Alles' ? ' · ' + esc(r.bedrijf) : ''}</small></div>
      <div class="bo"><b>${esc(r.relatie || r.omschrijving || '(geen omschrijving)')}</b><small>${esc([r.relatie ? r.omschrijving : '', r.categorie, r.factuurnr ? 'factuur ' + r.factuurnr : ''].filter(Boolean).join(' · '))}</small></div>
      <div class="bb ${r.soort === 'inkomst' ? 'plus' : ''}"><b>${r.soort === 'inkomst' ? '' : '–'}${esc(B.euro(r.bedrag_incl))}</b><small>excl. ${esc(B.euro(excl))} · btw ${r.btw_pct}%</small></div>
      <div class="ba">${r.soort === 'inkomst' ? (r.betaald ? '<span class="label groen">betaald</span>' : `<form method="post" action="/intern/boekhouding/${r.id}/betaald" style="display:inline"><button class="knop klein licht" type="submit">Markeer als betaald</button></form>`) : ''}${r.bon_naam ? ` <a href="/intern/boekhouding/${r.id}/bon" title="${esc(r.bon_naam)}">📎 bon</a>` : ''} <a href="/intern/boekhouding/${r.id}/bewerken">Wijzig</a></div></div>`;
  };
  return `<div class="kop"><h1>Boekhouding</h1><div style="display:flex;gap:8px;flex-wrap:wrap"><a class="knop klein" href="/intern/boekhouding/nieuw?soort=kosten">+ Kosten</a><a class="knop klein" href="/intern/boekhouding/nieuw?soort=inkomst">+ Inkomst</a><a class="knop klein licht" href="/intern/boekhouding/export?p=${esc(per.code)}">Download voor de boekhouder (Excel)</a></div></div>
${meld(melding)}
<form class="paneel scanbox" method="post" enctype="multipart/form-data" action="/intern/boekhouding">
  <input type="hidden" name="soort" value="kosten"><input type="hidden" name="betaald" value="1"><input type="hidden" name="bedrijf" value="${esc(ctx.bedrijf === 'Alles' ? 'Intivo' : ctx.bedrijf)}">
  <div class="snel-kop"><h2 style="margin:0">Kosten toevoegen</h2><a href="/intern/boekhouding/nieuw?soort=kosten">Meer opties</a></div>
  <div class="snel-velden">
    <div><label for="sn-bedrag">Bedrag incl. btw</label><input type="text" id="sn-bedrag" name="bedrag" inputmode="decimal" placeholder="36,30" required></div>
    <div class="breed"><label for="sn-omschr">Waarvoor?</label><input type="text" id="sn-omschr" name="omschrijving" maxlength="300" placeholder="Bijvoorbeeld domein en server december" required></div>
    <div><label for="sn-datum">Datum</label><input type="date" id="sn-datum" name="datum" value="${esc(vandaag)}" required></div>
    <div><label for="sn-btw">Btw</label><select id="sn-btw" name="btw_pct"><option value="21">21%</option><option value="9">9%</option><option value="0">0%</option></select></div>
    <div class="breed"><label for="sn-bon">Bon of factuur (foto of pdf)</label><input type="file" id="sn-bon" name="bon" accept="image/*,application/pdf,.pdf" required></div>
    <div class="snel-knop"><button class="knop" type="submit">Opslaan</button></div>
  </div>
</form>
<div class="mailtabs"><span style="display:contents">${tab('kwartaal', 'Kwartaal')}${tab('maand', 'Maand')}${tab('jaar', 'Jaar')}</span></div>
<div class="weekbalk" style="margin:6px 0 14px"><a href="${esc(url({ p: vorig, soort, zoek }))}">‹ Vorige</a><h2 style="margin:0">${esc(per.titel)}</h2><a href="${esc(url({ p: volg, soort, zoek }))}">Volgende ›</a></div>
<div class="uurkpi"><div class="kpi"><b>${esc(B.euro(t.inkomst))}</b><span>Inkomsten excl. btw</span></div><div class="kpi"><b>${esc(B.euro(t.kosten))}</b><span>Kosten excl. btw</span></div><div class="kpi"><b>${esc(B.euro(t.resultaat))}</b><span>Resultaat</span></div><div class="kpi"><b>${esc(B.euro(t.btwSaldo))}</b><span>Btw ${t.btwSaldo >= 0 ? 'af te dragen' : 'terug te vragen'}</span></div><div class="kpi"><b>${esc(B.euro(open.totaal))}</b><span>Nog te ontvangen${open.aantal ? ` (${open.aantal})` : ''}</span></div></div>
<div class="paneel"><h2 style="margin-top:0">Btw-overzicht</h2><div class="tabelrand"><table class="uren-tabel"><thead><tr><th>Tarief</th><th>Omzet excl.</th><th>Btw ontvangen</th><th>Kosten excl.</th><th>Voorbelasting</th></tr></thead><tbody>${tarieven.map((x) => `<tr><td>${x.p}%</td><td>${esc(B.euro(x.omzet))}</td><td>${esc(B.euro(x.btwOnt))}</td><td>${esc(B.euro(x.kost))}</td><td>${esc(B.euro(x.btwVoor))}</td></tr>`).join('')}</tbody><tfoot><tr><td>Totaal</td><td>${esc(B.euro(t.inkomst))}</td><td>${esc(B.euro(t.btwOntvangen))}</td><td>${esc(B.euro(t.kosten))}</td><td>${esc(B.euro(t.btwVoor))}</td></tr></tfoot></table></div><p class="note" style="margin:10px 0 0">Btw ${t.btwSaldo >= 0 ? 'af te dragen' : 'terug te vragen'}: <b>${esc(B.euro(Math.abs(t.btwSaldo)))}</b> (ontvangen btw min voorbelasting). Dit is een hulpmiddel bij de btw-aangifte; laat de boekhouder het controleren.</p></div>
${cat('inkomst').length || cat('kosten').length ? `<div class="paneel"><h2 style="margin-top:0">Per categorie (excl. btw)</h2><div class="cols2">${[['inkomst', 'Inkomsten'], ['kosten', 'Kosten']].map(([k, titel]) => `<div><h3 style="font-size:15px;margin:0 0 6px">${titel}</h3>${cat(k).map(([key, v]) => `<div class="catrij"><span>${esc(key.split('|')[1])}</span><b>${esc(B.euro(v))}</b></div>`).join('') || '<p class="leeg" style="margin:0">–</p>'}</div>`).join('')}</div></div>` : ''}
<div class="mailtabs">${filter('', 'Alles')}${filter('inkomst', 'Inkomsten')}${filter('kosten', 'Kosten')}</div>
<form class="mailzoek" method="get" action="/intern/boekhouding"><input type="hidden" name="p" value="${esc(per.code)}"><input type="hidden" name="soort" value="${esc(soort)}"><input type="search" name="zoek" value="${esc(zoek)}" placeholder="Zoek op relatie, omschrijving of factuurnummer" autocomplete="off"><button class="knop klein licht" type="submit">Zoeken</button></form>
<div class="maillijst">${rijen.length ? rijen.map(rij).join('') : '<p class="leeg" style="padding:16px">Geen boekingen in deze periode. Voeg kosten of een inkomst toe met de knoppen bovenaan.</p>'}</div>`;
}

function formulier(ctx, b, { fout, projecten = [], soort, scan } = {}) {
  const nieuw = !b || !b.id, sk = (b && b.soort) || soort || 'kosten';
  const opties = (lijst, gekozen) => lijst.map((x) => `<option ${x === gekozen ? 'selected' : ''}>${esc(x)}</option>`).join('');
  return `<div class="kop"><h1>${nieuw ? 'Nieuwe boeking' : 'Boeking wijzigen'}</h1></div>
${meld(fout)}
${scan ? `<div class="paneel scaninfo"><b>${esc(scan.bericht)}</b>${(scan.waarschuwingen || []).map((w) => `<p style="margin:6px 0 0;color:#8a4b00">${esc(w)}</p>`).join('')}${scan.bonNaam ? `<div style="margin-top:12px">${scan.beeld ? `<a href="${esc(scan.beeld)}" target="_blank" rel="noopener"><img class="bonbeeld" src="${esc(scan.beeld)}" alt="De gescande bon"></a>` : `<p style="margin:0">📎 ${esc(scan.bonNaam)} (pdf)</p>`}</div>` : ''}</div>` : ''}
<form class="paneel rij" method="post" enctype="multipart/form-data" action="${nieuw ? '/intern/boekhouding' : `/intern/boekhouding/${b.id}/bewerken`}">
  <div class="seg2"><label><input type="radio" name="soort" value="kosten" ${sk === 'kosten' ? 'checked' : ''}> Kosten</label><label><input type="radio" name="soort" value="inkomst" ${sk === 'inkomst' ? 'checked' : ''}> Inkomst</label></div>
  <div class="twee"><div><label for="datum">Datum</label><input type="date" id="datum" name="datum" value="${esc(b?.datum)}" required></div>
  <div><label for="bedrijf">Bedrijf</label><select id="bedrijf" name="bedrijf">${opties(ctx.BEDRIJVEN, b?.bedrijf || (ctx.bedrijf === 'Alles' ? 'Intivo' : ctx.bedrijf))}</select></div></div>
  <div class="twee"><div><label for="relatie">Klant of leverancier</label><input type="text" id="relatie" name="relatie" value="${esc(b?.relatie)}" maxlength="120" autocomplete="off"></div>
  <div><label for="factuurnr">Factuurnummer (optioneel)</label><input type="text" id="factuurnr" name="factuurnr" value="${esc(b?.factuurnr)}" maxlength="60" autocomplete="off"></div></div>
  <div><label for="omschrijving">Omschrijving</label><input type="text" id="omschrijving" name="omschrijving" value="${esc(b?.omschrijving)}" maxlength="300"></div>
  <div class="twee"><div><label for="categorie">Categorie</label><select id="categorie" name="categorie"><optgroup label="Kosten">${opties(B.CATEGORIEEN.kosten, b?.categorie)}</optgroup><optgroup label="Inkomsten">${opties(B.CATEGORIEEN.inkomst, b?.categorie)}</optgroup></select></div>
  <div><label for="project_id">Project (optioneel)</label><select id="project_id" name="project_id"><option value="">Geen project</option>${projecten.map((p) => `<option value="${p.id}" ${p.id === b?.project_id ? 'selected' : ''}>${esc(p.naam)}</option>`).join('')}</select></div></div>
  <div class="twee"><div><label for="bedrag">Bedrag incl. btw</label><input type="text" id="bedrag" name="bedrag" inputmode="decimal" placeholder="121,00" value="${b && b.bedrag_incl ? esc(B.komma(b.bedrag_incl)) : ''}" required></div>
  <div><label for="btw_pct">Btw-tarief</label><select id="btw_pct" name="btw_pct">${B.BTW.map((p) => `<option value="${p}" ${p === (b ? b.btw_pct : 21) ? 'selected' : ''}>${p}%</option>`).join('')}</select></div></div>
  <div><label for="btw_bedrag">Btw-bedrag (alleen invullen als dat afwijkt, bijvoorbeeld bij meerdere tarieven)</label><input type="text" id="btw_bedrag" name="btw_bedrag" inputmode="decimal" value="${b && b.btw_cent !== null && b.btw_cent !== undefined ? esc(B.komma(b.btw_cent)) : ''}" style="max-width:200px"></div>
  <p id="btwhint" class="note" style="margin:0"></p>
  <div><label><input type="checkbox" name="betaald" value="1" id="betaald" ${b ? (b.betaald ? 'checked' : '') : sk === 'kosten' ? 'checked' : ''} style="width:auto"> Betaald</label></div>
  <div><label for="bon">Bon of factuur (pdf, jpg, png, maximaal 8 MB)${b && b.bon_naam ? ` · nu: ${esc(b.bon_naam)}` : ''}</label><input type="file" id="bon" name="bon" accept=".pdf,.jpg,.jpeg,.png,.webp"></div>
  <div><button class="knop" type="submit">Opslaan</button> <a class="knop licht" href="/intern/boekhouding">Annuleren</a></div>
</form>
${nieuw ? '' : `<div class="paneel"><form method="post" action="/intern/boekhouding/${b.id}/verwijder" onsubmit="return confirm('Deze boeking verwijderen?')"><button class="knop klein licht" type="submit">Boeking verwijderen</button></form></div>`}
<script>
(function () {
  function bedrag(v) { v = String(v || '').replace(/[€\\s]/g, ''); if (!v) return 0; if (v.indexOf(',') >= 0 && v.indexOf('.') >= 0) { var d = Math.max(v.lastIndexOf(','), v.lastIndexOf('.')); v = v.slice(0, d).replace(/[.,]/g, '') + '.' + v.slice(d + 1); } else if (v.indexOf(',') >= 0) v = v.replace(',', '.'); else if (/^\\d{1,3}(\\.\\d{3})+$/.test(v)) v = v.replace(/\\./g, ''); var n = parseFloat(v); return isFinite(n) ? n : 0; }
  function eur(n) { return '€ ' + n.toLocaleString('nl-NL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function toon() { var incl = bedrag(document.getElementById('bedrag').value), p = +document.getElementById('btw_pct').value, eigen = bedrag(document.getElementById('btw_bedrag').value), excl = eigen ? incl - eigen : incl / (1 + p / 100); document.getElementById('btwhint').textContent = incl ? 'Excl. btw ' + eur(excl) + ' · btw ' + eur(incl - excl) : ''; }
  document.getElementById('bedrag').oninput = document.getElementById('btw_bedrag').oninput = document.getElementById('btw_pct').onchange = toon; toon();
  var r = document.getElementsByName('soort'); for (var i = 0; i < r.length; i++) r[i].onchange = function () { if (!${nieuw}) return; document.getElementById('betaald').checked = this.value === 'kosten'; };
})();
</script>`;
}
module.exports = { overzicht, formulier };
