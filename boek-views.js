'use strict';
// Schermen voor de boekhouding.
const B = require('./boekhouding');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dag = (d) => new Date(d + 'T12:00:00').toLocaleDateString('nl-NL', { day: 'numeric', month: 'short', year: 'numeric' });
const url = (o) => '/intern/boekhouding?' + new URLSearchParams(Object.fromEntries(Object.entries(o).filter(([, v]) => v))).toString();
const meld = (t) => (t ? `<div class="paneel"><b>${esc(t)}</b></div>` : '');
const jsonIn = (o) => JSON.stringify(o).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, '');
const UITLEG_CAT = 'Categorieën zijn een hulpmiddel; de boekhouder of accountant bevestigt de categorisering.';

// Bon toevoegen: foto maken (camera op telefoon) of bestand kiezen (foto of pdf), meerdere mogelijk. De script onderaan verzamelt de keuzes en verkleint grote foto's.
function bonVelden(bonnen = [], scan = false) {
  return `<div class="bonkies" data-bonkies>
  ${scan ? '<label class="knop bonknop">Bon scannen<input type="file" accept="image/*" data-scan hidden></label>' : ''}
  <label class="knop licht bonknop">Foto maken<input type="file" accept="image/*" capture="environment" name="bon" hidden></label>
  <label class="knop licht bonknop">Foto of pdf kiezen<input type="file" accept="image/*,application/pdf" multiple name="bon" hidden></label>
  <input type="file" multiple hidden data-verzamel>
  <ul class="bonlijst" data-bonlijst aria-live="polite"></ul>
  <p class="scanmeld" data-scanmeld aria-live="polite"></p>
  <p class="note" style="margin:6px 0 0">Foto, jpg, png, webp of pdf, tot 15 MB per bestand.${scan ? ' Met <b>Bon scannen</b> leest de AI (Claude van Anthropic) de foto en vult de vakken hierboven in; controleer ze altijd voor je opslaat. De foto wordt ook als bewijs toegevoegd.' : ' De bon dient als bewijs bij de boeking.'}${bonnen.length ? '' : ''}</p></div>`;
}
const bonScript = `<script>
(function () {
  var MAX = 2400, GROOT = 1500000;
  function formatMB(n) { return n >= 1e6 ? (n / 1e6).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(n / 1000)) + ' kB'; }
  function verklein(f) {
    if (!/^image\\/(jpeg|png|webp)/.test(f.type) || f.size < GROOT || !window.createImageBitmap) return Promise.resolve(f);
    return createImageBitmap(f).then(function (bm) {
      var s = Math.min(1, MAX / Math.max(bm.width, bm.height)), c = document.createElement('canvas');
      c.width = Math.round(bm.width * s); c.height = Math.round(bm.height * s);
      c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height);
      return new Promise(function (ok) { c.toBlob(function (b) { ok(b && b.size < f.size ? new File([b], f.name.replace(/\\.[^.]*$/, '') + '.jpg', { type: 'image/jpeg', lastModified: f.lastModified }) : f); }, 'image/jpeg', 0.85); });
    }).catch(function () { return f; });
  }
  function klein(f, max) {
    if (!window.createImageBitmap) return Promise.resolve(f);
    return createImageBitmap(f).then(function (bm) {
      var s = Math.min(1, max / Math.max(bm.width, bm.height)), c = document.createElement('canvas');
      c.width = Math.round(bm.width * s); c.height = Math.round(bm.height * s);
      c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height);
      return new Promise(function (ok) { c.toBlob(function (b) { ok(b || f); }, 'image/jpeg', 0.88); });
    }).catch(function () { return f; });
  }
  document.querySelectorAll('[data-bonkies]').forEach(function (doos) {
    var agg = doos.querySelector('[data-verzamel]'), lijst = doos.querySelector('[data-bonlijst]'), bron = doos.querySelectorAll('input[name=bon]'), files = [];
    try { new DataTransfer(); } catch (e) { return; } // te oud: de gewone velden blijven werken
    agg.name = 'bon'; bron.forEach(function (i) { i.removeAttribute('name'); });
    function teken() {
      var dt = new DataTransfer(); files.forEach(function (f) { dt.items.add(f); }); agg.files = dt.files;
      lijst.innerHTML = ''; files.forEach(function (f, i) { var li = document.createElement('li'); li.textContent = f.name + ' (' + formatMB(f.size) + ') '; var x = document.createElement('button'); x.type = 'button'; x.className = 'bonweg'; x.textContent = 'Weghalen'; x.onclick = function () { files.splice(i, 1); teken(); }; li.appendChild(x); lijst.appendChild(li); });
    }
    var scan = doos.querySelector('[data-scan]'), meld = doos.querySelector('[data-scanmeld]');
    if (scan) scan.addEventListener('change', function () {
      var f = scan.files[0]; scan.value = ''; if (!f) return;
      meld.className = 'scanmeld bezig'; meld.textContent = 'De bon wordt gelezen…';
      klein(f, 1568).then(function (k) {
        verklein(f).then(function (bewijs) { if (!files.some(function (g) { return g.name === bewijs.name && g.size === bewijs.size; })) { files.push(bewijs); teken(); } });
        return fetch('/intern/boekhouding/scan', { method: 'POST', headers: { 'Content-Type': k.type }, body: k }).then(function (r) { return r.json(); });
      }).then(function (j) {
        if (!j.ok) { meld.className = 'scanmeld fout'; meld.textContent = j.fout || 'Het lezen is mislukt.'; return; }
        if (!j.velden.leesbaar && !j.velden.regels.length) { meld.className = 'scanmeld fout'; meld.textContent = 'De bon was niet te lezen. ' + (j.velden.opmerking || 'Vul hem zelf in.'); return; }
        if (window.boekVul) window.boekVul(j.velden);
        meld.className = 'scanmeld ok'; meld.textContent = 'Ingevuld uit de bon. Controleer datum, bedragen, btw en categorie voor je opslaat.' + (j.velden.opmerking ? ' Let op: ' + j.velden.opmerking : '');
      }).catch(function () { meld.className = 'scanmeld fout'; meld.textContent = 'Het lezen is mislukt. Probeer het nog eens of vul de bon zelf in.'; });
    });
    bron.forEach(function (i) { i.addEventListener('change', function () {
      var nieuw = Array.prototype.slice.call(i.files); i.value = '';
      Promise.all(nieuw.map(verklein)).then(function (r) { r.forEach(function (f) { if (!files.some(function (g) { return g.name === f.name && g.size === f.size; })) files.push(f); }); teken(); });
    }); });
  });
  document.querySelectorAll('form[data-eenmalig]').forEach(function (f) { f.addEventListener('submit', function (e) { if (e.defaultPrevented) return; var k = f.querySelector('button[type=submit]'); if (k) { setTimeout(function () { k.disabled = true; k.textContent = 'Bezig met opslaan…'; }, 0); } }); });
})();
</script>`;

function overzicht(ctx, { per, rijen, t, soort, cat, zoek, vandaag, open, melding }) {
  const [vorig, volg] = B.buren(per);
  const naarSoort = (s) => (s === 'jaar' ? String(per.jaar) : s === 'maand' ? `${per.jaar}-${String(per.m || (per.k - 1) * 3 + 1).padStart(2, '0')}` : `${per.jaar}-Q${per.k || Math.floor(((per.m || 1) - 1) / 3) + 1}`);
  const tab = (s, t2) => `<a href="${esc(url({ p: naarSoort(s), soort, cat, zoek }))}" class="${per.soort === s ? 'actief' : ''}">${t2}</a>`;
  const filter = (s, t2) => `<a href="${esc(url({ p: per.code, soort: s, cat, zoek }))}" class="${(soort || '') === s ? 'actief' : ''}">${t2}</a>`;
  const bt = B.btwOverzicht(t);
  const catLijst = (soortKey) => [...t.perCategorie].filter(([k]) => k.startsWith(soortKey + '|')).sort((a, b) => b[1] - a[1]);
  const rij = (r) => {
    const sm = B.samenvatting(r), bonnen = r.bonnen || [];
    const sub = [r.relatie ? r.omschrijving : '', sm.categorieen.join(', '), r.factuurnr ? 'factuur ' + r.factuurnr : ''].filter(Boolean).join(' · ');
    return `<div class="boekrij"><div class="bd"><b>${esc(dag(r.datum))}</b><small>${r.soort === 'inkomst' ? 'Inkomst' : 'Kosten'}${ctx.bedrijf === 'Alles' ? ' · ' + esc(r.bedrijf) : ''}</small></div>
      <div class="bo"><a class="boeklink" href="/intern/boekhouding/${r.id}"><b>${esc(r.relatie || r.omschrijving || '(geen omschrijving)')}</b></a><small>${esc(sub)}</small></div>
      <div class="bb ${r.soort === 'inkomst' ? 'plus' : ''}"><b>${r.soort === 'inkomst' ? '' : '–'}${esc(B.euro(r.bedrag_incl))}</b><small>excl. ${esc(B.euro(sm.excl))} · btw ${esc(B.euro(sm.btw))} · ${esc(sm.tarieven.join(' + '))}</small></div>
      <div class="ba">${r.soort === 'inkomst' ? (r.betaald ? '<span class="label groen">betaald</span>' : `<form method="post" action="/intern/boekhouding/${r.id}/betaald" style="display:inline"><button class="knop klein licht" type="submit">Markeer als betaald</button></form>`) : ''}${bonnen.length ? ` <a href="/intern/boekhouding/${r.id}#bonnen" title="${esc(bonnen.map((b) => b.naam).join(', '))}">📎 ${bonnen.length === 1 ? 'bon' : bonnen.length + ' bonnen'}</a>` : r.soort === 'kosten' ? ' <span class="label oranje">geen bon</span>' : ''}${r.doc_id ? ` <a href="/intern/documenten/${r.doc_id}">factuur</a>` : ''} <a href="/intern/boekhouding/${r.id}/bewerken">Wijzig</a></div></div>`;
  };
  const kostenCats = B.catVoor('kosten');
  return `<div class="kop"><h1>Boekhouding</h1><div style="display:flex;gap:8px;flex-wrap:wrap"><a class="knop klein" href="/intern/boekhouding/nieuw?soort=kosten">+ Kosten</a><a class="knop klein" href="/intern/boekhouding/nieuw?soort=inkomst">+ Inkomst</a><a class="knop klein licht" href="/intern/boekhouding/export?p=${esc(per.code)}">Download voor de boekhouder (Excel)</a></div></div>
${meld(melding)}
<form class="paneel scanbox" method="post" enctype="multipart/form-data" action="/intern/boekhouding" data-eenmalig>
  <input type="hidden" name="soort" value="kosten"><input type="hidden" name="betaald" value="1"><input type="hidden" name="modus" value="incl"><input type="hidden" name="bedrijf" value="${esc(ctx.bedrijf === 'Alles' ? 'Intivo' : ctx.bedrijf)}"><input type="hidden" name="snel" value="1">
  <div class="snel-kop"><h2 style="margin:0">Kosten toevoegen</h2><a href="/intern/boekhouding/nieuw?soort=kosten">Meer opties (btw splitsen, meerdere regels)</a></div>
  <div class="snel-velden">
    <div><label for="sn-bedrag">Bedrag incl. btw</label><input type="text" id="sn-bedrag" name="r0_b" inputmode="decimal" placeholder="36,30" required></div>
    <div class="breed"><label for="sn-omschr">Waarvoor?</label><input type="text" id="sn-omschr" name="omschrijving" maxlength="300" placeholder="Bijvoorbeeld domein en server december" required></div>
    <div><label for="sn-datum">Datum</label><input type="date" id="sn-datum" name="datum" value="${esc(vandaag)}" required></div>
    <div><label for="sn-btw">Btw</label><select id="sn-btw" name="r0_t"><option value="21">21%</option><option value="9">9%</option><option value="0">0%</option></select></div>
    <div class="breed"><label for="sn-cat">Categorie</label><select id="sn-cat" name="r0_c"><option value="${esc(B.OVERIG)}">Kies later (de boekhouder deelt in)</option>${kostenCats.filter((c) => c.n !== B.OVERIG).map((c) => `<option>${esc(c.n)}</option>`).join('')}</select></div>
    <div class="breed"><label>Bon of factuur (foto of pdf, meerdere mogen)</label>${bonVelden()}</div>
    <div class="snel-knop"><button class="knop" type="submit">Opslaan</button></div>
  </div>
  <p class="note" style="margin:8px 0 0">Staat er meer dan één btw-tarief op de bon (bijvoorbeeld 9% en 21%)? Kies dan "Meer opties" en splits de bon in regels.</p>
</form>
<div class="mailtabs"><span style="display:contents">${tab('kwartaal', 'Kwartaal')}${tab('maand', 'Maand')}${tab('jaar', 'Jaar')}</span></div>
<div class="weekbalk" style="margin:6px 0 14px"><a href="${esc(url({ p: vorig, soort, cat, zoek }))}">‹ Vorige</a><h2 style="margin:0">${esc(per.titel)}</h2><a href="${esc(url({ p: volg, soort, cat, zoek }))}">Volgende ›</a></div>
<div class="uurkpi"><div class="kpi"><b>${esc(B.euro(t.inkomst))}</b><span>Omzet excl. btw</span></div><div class="kpi"><b>${esc(B.euro(t.kosten))}</b><span>Kosten excl. btw</span></div><div class="kpi"><b>${esc(B.euro(t.resultaat))}</b><span>Resultaat</span></div><div class="kpi"><b>${esc(B.euro(Math.abs(t.btwSaldo)))}</b><span>Btw ${bt.tebetalen ? 'te betalen' : 'terug te vragen'}</span></div><div class="kpi"><b>${esc(B.euro(open.totaal))}</b><span>Nog te ontvangen${open.aantal ? ` (${open.aantal})` : ''}</span></div></div>
<div class="paneel"><h2 style="margin-top:0">Btw-overzicht ${esc(per.titel)}</h2><div class="tabelrand"><table class="uren-tabel"><thead><tr><th>Tarief</th><th>Omzet excl.</th><th>Btw over omzet</th><th>Kosten excl.</th><th>Voorbelasting</th></tr></thead><tbody>${bt.rijen.map((x) => `<tr><td>${esc(x.label)}</td><td>${esc(B.euro(x.omzet))}</td><td>${esc(B.euro(x.btwOnt))}</td><td>${esc(B.euro(x.kost))}</td><td>${esc(B.euro(x.btwVoor))}</td></tr>`).join('')}</tbody><tfoot><tr><td>Totaal</td><td>${esc(B.euro(t.inkomst))}</td><td>${esc(B.euro(t.btwOntvangen))}</td><td>${esc(B.euro(t.kosten))}</td><td>${esc(B.euro(t.btwVoor))}</td></tr></tfoot></table></div><p class="note" style="margin:10px 0 0"><b>Btw ${bt.tebetalen ? 'te betalen' : 'terug te vragen'}: ${esc(B.euro(Math.abs(t.btwSaldo)))}</b> (btw over omzet min voorbelasting). Alleen ter informatie: dit is geen btw-aangifte. Laat de boekhouder het controleren.${t.prive ? ` Privé-opnamen en -stortingen (netto ${esc(B.euro(t.prive))}) zijn hier niet meegeteld.` : ''}</p></div>
${catLijst('inkomst').length || catLijst('kosten').length ? `<div class="paneel"><h2 style="margin-top:0">Per categorie (excl. btw)</h2><div class="cols2">${[['inkomst', 'Omzet'], ['kosten', 'Kosten']].map(([k, titel]) => `<div><h3 style="font-size:15px;margin:0 0 6px">${titel}</h3>${catLijst(k).map(([key, v]) => `<a class="catrij" href="${esc(url({ p: per.code, soort: k, cat: key.split('|')[1] }))}"><span>${esc(key.split('|')[1])}</span><b>${esc(B.euro(v))}</b></a>`).join('') || '<p class="leeg" style="margin:0">–</p>'}</div>`).join('')}</div><p class="note" style="margin:10px 0 0">${esc(UITLEG_CAT)}</p></div>` : ''}
<div class="mailtabs">${filter('', 'Alles')}${filter('inkomst', 'Inkomsten')}${filter('kosten', 'Kosten')}</div>
<form class="mailzoek" method="get" action="/intern/boekhouding"><input type="hidden" name="p" value="${esc(per.code)}"><input type="hidden" name="soort" value="${esc(soort)}"><input type="search" name="zoek" value="${esc(zoek)}" placeholder="Zoek op relatie, omschrijving of factuurnummer" autocomplete="off"><select name="cat" aria-label="Categorie" onchange="this.form.submit()"><option value="">Alle categorieën</option>${B.CATEGORIEEN.map((c) => `<option ${c.n === cat ? 'selected' : ''}>${esc(c.n)}</option>`).join('')}</select><button class="knop klein licht" type="submit">Zoeken</button></form>
<div class="maillijst">${rijen.length ? rijen.map(rij).join('') : '<p class="leeg" style="padding:16px">Geen boekingen gevonden. Voeg kosten of een inkomst toe met de knoppen bovenaan.</p>'}</div>
${bonScript}`;
}

// Eén boeking bekijken, met regels per tarief, bonnen en acties.
function detail(ctx, b, { ok, nieuw, bonnenToegevoegd, doc }) {
  const rg = B.regelsVan(b), bonnen = b.bonnen || [], sm = B.samenvatting(b);
  const melding = { nieuw: `Boeking opgeslagen: ${B.euro(b.bedrag_incl)} incl. btw${bonnenToegevoegd ? `, ${bonnenToegevoegd} ${bonnenToegevoegd === 1 ? 'bon' : 'bonnen'} bijgevoegd` : ', zonder bon'}.`, bewerkt: 'Wijzigingen opgeslagen.' }[ok];
  const perTarief = B.TARIEVEN.map((t) => ({ label: t.label, excl: rg.filter((x) => x.tarief === t.code).reduce((s, x) => s + x.excl, 0), btw: rg.filter((x) => x.tarief === t.code).reduce((s, x) => s + x.btw, 0), n: rg.filter((x) => x.tarief === t.code).length })).filter((x) => x.n);
  return `<div class="kop"><div><h1>${esc(b.relatie || b.omschrijving || 'Boeking')}</h1><span class="label grijs">${b.soort === 'inkomst' ? 'Inkomst' : 'Kosten'}</span> ${b.betaald ? '<span class="label groen">betaald</span>' : '<span class="label oranje">nog niet betaald</span>'}</div><div style="display:flex;gap:8px;flex-wrap:wrap"><a class="knop klein" href="/intern/boekhouding/${b.id}/bewerken">Wijzig</a><a class="knop klein licht" href="/intern/boekhouding?p=${esc(B.kwartaalVan(b.datum))}">Naar het overzicht</a></div></div>
${melding ? `<div class="paneel bevestig"><b>✓ ${esc(melding)}</b><p style="margin:8px 0 0;display:flex;gap:8px;flex-wrap:wrap"><a class="knop klein" href="/intern/boekhouding/nieuw?soort=${b.soort}">Nog een boeking toevoegen</a><a class="knop klein licht" href="/intern/boekhouding/${b.id}/bewerken">Bon toevoegen of wijzigen</a></p></div>` : ''}
<div class="paneel"><div class="twee"><div><small>Datum</small><br><b>${esc(dag(b.datum))}</b></div><div><small>Bedrijf</small><br><b>${esc(b.bedrijf)}</b></div></div>
<div class="twee" style="margin-top:10px"><div><small>${b.soort === 'inkomst' ? 'Klant' : 'Leverancier'}</small><br><b>${esc(b.relatie || '–')}</b></div><div><small>Factuurnummer</small><br><b>${esc(b.factuurnr || '–')}</b></div></div>
${b.omschrijving ? `<p style="margin:10px 0 0"><small>Omschrijving</small><br>${esc(b.omschrijving)}</p>` : ''}${b.project ? `<p style="margin:10px 0 0"><small>Project</small><br>${esc(b.project)}</p>` : ''}${doc ? `<p style="margin:10px 0 0"><small>Gemaakt uit</small><br><a href="/intern/documenten/${b.doc_id}">${esc(doc)}</a></p>` : ''}</div>
<div class="paneel"><h2 style="margin-top:0">Regels</h2><div class="tabelrand"><table class="uren-tabel"><thead><tr><th>Categorie</th><th>Tarief</th><th>Excl. btw</th><th>Btw</th><th>Incl. btw</th></tr></thead><tbody>${rg.map((x) => `<tr><td>${esc(x.categorie)}${x.omschrijving ? `<br><small>${esc(x.omschrijving)}</small>` : ''}</td><td>${esc(B.tariefLabel(x.tarief))}</td><td>${esc(B.euro(x.excl))}</td><td>${esc(B.euro(x.btw))}</td><td>${esc(B.euro(x.excl + x.btw))}</td></tr>`).join('')}</tbody><tfoot><tr><td colspan="2">Totaal</td><td>${esc(B.euro(sm.excl))}</td><td>${esc(B.euro(sm.btw))}</td><td>${esc(B.euro(b.bedrag_incl))}</td></tr></tfoot></table></div>
${perTarief.length > 1 ? `<p class="note" style="margin:10px 0 0">Per tarief: ${perTarief.map((x) => `${esc(x.label)}: btw ${esc(B.euro(x.btw))} over ${esc(B.euro(x.excl))}`).join(' · ')}</p>` : ''}<p class="note" style="margin:10px 0 0">${esc(UITLEG_CAT)}</p></div>
<div class="paneel" id="bonnen"><h2 style="margin-top:0">Bon of factuur</h2>${bonnen.length ? `<div class="bonnen">${bonnen.map((n) => `<div class="bonkaart">${/\.(png|jpg|webp)$/.test(n.pad) ? `<a href="/intern/boekhouding/bon/${n.id}" target="_blank" rel="noopener"><img class="bonbeeld" src="/intern/boekhouding/bon/${n.id}" alt="${esc(n.naam)}" loading="lazy"></a>` : `<a class="knop klein licht" href="/intern/boekhouding/bon/${n.id}" target="_blank" rel="noopener">pdf openen</a>`}<small>${esc(n.naam)}</small><a href="/intern/boekhouding/bon/${n.id}?dl=1">Downloaden</a></div>`).join('')}</div>` : `<p class="leeg" style="margin:0">Er is nog geen bon bij deze boeking. ${b.soort === 'kosten' ? 'Voeg een foto of pdf toe via Wijzig.' : ''}</p>`}</div>
<div class="paneel"><form method="post" action="/intern/boekhouding/${b.id}/verwijder" onsubmit="return confirm('Deze boeking en de bijbehorende bonnen verwijderen? Dit kan niet ongedaan worden gemaakt.')"><button class="knop klein licht" type="submit">Boeking verwijderen</button></form></div>`;
}

// Formulier: een of meer regels, elk met bedrag, tarief en categorie. Bedragen incl. of excl. btw (één keuze voor de hele boeking).
// regels: [{ b: bedrag als tekst, t: tarief, c: categorie, o: omschrijving }]
function formulier(ctx, b, { fout, projecten = [], soort, regels, modus = 'incl', bonnen = [], vandaag = '', scan = false } = {}) {
  const nieuw = !b || !b.id, sk = (b && b.soort) || soort || 'kosten';
  const opties = (lijst, gekozen) => lijst.map((x) => `<option ${x === gekozen ? 'selected' : ''}>${esc(x)}</option>`).join('');
  const start = regels && regels.length ? regels : [{ b: '', t: '21', c: '', o: '' }];
  const data = { regels: start, modus, soort: sk, tarieven: B.TARIEVEN.map((t) => ({ code: t.code, label: t.label, pct: t.pct })), cats: { inkomst: B.catVoor('inkomst').map((c) => ({ n: c.n, u: c.u || '' })), kosten: B.catVoor('kosten').map((c) => ({ n: c.n, u: c.u || '' })) }, overig: B.OVERIG };
  return `<div class="kop"><h1>${nieuw ? (sk === 'inkomst' ? 'Nieuwe inkomst' : 'Nieuwe kosten') : 'Boeking wijzigen'}</h1></div>
${meld(fout)}
<form class="paneel rij" method="post" enctype="multipart/form-data" action="${nieuw ? '/intern/boekhouding' : `/intern/boekhouding/${b.id}/bewerken`}" id="boekform" data-eenmalig>
  <div class="seg2"><label><input type="radio" name="soort" value="kosten" ${sk === 'kosten' ? 'checked' : ''}> Kosten</label><label><input type="radio" name="soort" value="inkomst" ${sk === 'inkomst' ? 'checked' : ''}> Inkomst</label></div>
  <div class="twee"><div><label for="datum">Datum</label><input type="date" id="datum" name="datum" value="${esc(b?.datum || vandaag)}" required></div>
  <div><label for="bedrijf">Bedrijf</label><select id="bedrijf" name="bedrijf">${opties(ctx.BEDRIJVEN, b?.bedrijf || (ctx.bedrijf === 'Alles' ? 'Intivo' : ctx.bedrijf))}</select></div></div>
  <div class="twee"><div><label for="relatie">Klant of leverancier</label><input type="text" id="relatie" name="relatie" value="${esc(b?.relatie)}" maxlength="120" autocomplete="off"></div>
  <div><label for="factuurnr">Factuurnummer (optioneel)</label><input type="text" id="factuurnr" name="factuurnr" value="${esc(b?.factuurnr)}" maxlength="60" autocomplete="off"></div></div>
  <div><label for="omschrijving">Omschrijving</label><input type="text" id="omschrijving" name="omschrijving" value="${esc(b?.omschrijving)}" maxlength="300"></div>
  <div><label for="project_id">Project (optioneel)</label><select id="project_id" name="project_id"><option value="">Geen project</option>${projecten.map((p) => `<option value="${p.id}" ${p.id === b?.project_id ? 'selected' : ''}>${esc(p.naam)}</option>`).join('')}</select></div>
  <fieldset class="regelsveld"><legend>Bedragen en btw</legend>
    <div class="seg2" role="radiogroup" aria-label="Hoe vul je de bedragen in?"><span class="seglbl">Bedragen invullen als:</span><label><input type="radio" name="modus" value="incl" ${modus === 'incl' ? 'checked' : ''}> inclusief btw</label><label><input type="radio" name="modus" value="excl" ${modus === 'excl' ? 'checked' : ''}> exclusief btw</label></div>
    <p class="note" style="margin:6px 0 10px">Staan er meerdere tarieven op de bon (bijvoorbeeld 9% en 21%)? Maak per tarief een regel, met het bedrag zoals op de bon staat.</p>
    <div id="regels"></div>
    <p style="margin:8px 0"><button type="button" class="knop klein licht" id="regelplus">+ Regel toevoegen</button></p>
    <div id="totaal" class="regeltotaal" aria-live="polite"></div>
    <p class="note" style="margin:8px 0 0">${esc(UITLEG_CAT)}</p>
  </fieldset>
  <div><label><input type="checkbox" name="betaald" value="1" id="betaald" ${b ? (b.betaald ? 'checked' : '') : sk === 'kosten' ? 'checked' : ''} style="width:auto"> Betaald</label></div>
  <div><label>Bon of factuur toevoegen</label>${bonVelden(bonnen, scan)}</div>
  ${bonnen.length ? `<div><label>Bonnen bij deze boeking</label><div class="bonnen">${bonnen.map((n) => `<div class="bonkaart">${/\.(png|jpg|webp)$/.test(n.pad) ? `<a href="/intern/boekhouding/bon/${n.id}" target="_blank" rel="noopener"><img class="bonbeeld" src="/intern/boekhouding/bon/${n.id}" alt="${esc(n.naam)}" loading="lazy"></a>` : `<a class="knop klein licht" href="/intern/boekhouding/bon/${n.id}" target="_blank" rel="noopener">pdf openen</a>`}<small>${esc(n.naam)}</small><label style="font-size:14px"><input type="checkbox" name="bonweg_${n.id}" value="1" style="width:auto"> Verwijderen</label></div>`).join('')}</div></div>` : ''}
  <div><button class="knop" type="submit">Opslaan</button> <a class="knop licht" href="${nieuw ? '/intern/boekhouding' : `/intern/boekhouding/${b.id}`}">Annuleren</a></div>
</form>
${nieuw ? '' : `<div class="paneel"><form method="post" action="/intern/boekhouding/${b.id}/verwijder" onsubmit="return confirm('Deze boeking en de bijbehorende bonnen verwijderen? Dit kan niet ongedaan worden gemaakt.')"><button class="knop klein licht" type="submit">Boeking verwijderen</button></form></div>`}
<script>
(function () {
  var D = ${jsonIn(data)}, MAXR = 12, form = document.getElementById('boekform'), wrap = document.getElementById('regels');
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function bedrag(v) { v = String(v || '').replace(/[€\\s]/g, ''); var neg = /^[-−]/.test(v); v = v.replace(/^[-−]/, ''); if (!v || /[^0-9.,]/.test(v)) return null; if (v.indexOf(',') >= 0 && v.indexOf('.') >= 0) { var d = Math.max(v.lastIndexOf(','), v.lastIndexOf('.')); v = v.slice(0, d).replace(/[.,]/g, '') + '.' + v.slice(d + 1); } else if (v.indexOf(',') >= 0) v = v.replace(',', '.'); else if (/^\\d{1,3}(\\.\\d{3})+$/.test(v)) v = v.replace(/\\./g, ''); var n = parseFloat(v); return isFinite(n) && n > 0 ? (neg ? -1 : 1) * Math.round(n * 100) : null; }
  function eur(c) { return (c < 0 ? '-' : '') + '€ ' + (Math.abs(c) / 100).toLocaleString('nl-NL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function komma(c) { return (c < 0 ? '-' : '') + (Math.abs(c) / 100).toFixed(2).replace('.', ','); }
  function pct(code) { for (var i = 0; i < D.tarieven.length; i++) if (D.tarieven[i].code === code) return D.tarieven[i].pct; return 0; }
  function label(code) { for (var i = 0; i < D.tarieven.length; i++) if (D.tarieven[i].code === code) return D.tarieven[i].label; return code; }
  function reken(c, code, modus) { var p = pct(code), s = c < 0 ? -1 : 1, a = Math.abs(c), ex, bt; if (modus === 'excl') { ex = a; bt = Math.floor((2 * a * p + 100) / 200); } else { ex = Math.floor((200 * a + 100 + p) / (2 * (100 + p))); bt = a - ex; } return { excl: s * ex, btw: s * bt, incl: s * (ex + bt) }; }
  function soort() { return form.querySelector('input[name=soort]:checked').value; }
  function modus() { return form.querySelector('input[name=modus]:checked').value; }
  function omzetCat(code) { return code === '21' ? 'Omzet 21%' : code === '9' ? 'Omzet 9%' : 'Omzet 0% / vrijgesteld'; }
  function catOpties(gekozen) { var s = soort(), l = D.cats[s], uit = ''; if (!gekozen) gekozen = ''; var ok = l.some(function (c) { return c.n === gekozen; }); for (var i = 0; i < l.length; i++) uit += '<option' + ((ok ? l[i].n === gekozen : false) ? ' selected' : '') + ' title="' + esc(l[i].u) + '">' + esc(l[i].n) + '</option>'; return '<option value=""' + (ok ? '' : ' selected') + '>Kies een categorie…</option>' + uit; }
  function rij(r, i) {
    var el = document.createElement('div'); el.className = 'regelbox'; el.dataset.i = i;
    el.innerHTML = '<div class="regelgrid"><div><label>Bedrag <span class="mdl"></span></label><input type="text" inputmode="decimal" name="r' + i + '_b" value="' + esc(r.b) + '" placeholder="0,00" autocomplete="off"></div>'
      + '<div><label>Btw-tarief</label><select name="r' + i + '_t">' + D.tarieven.map(function (t) { return '<option value="' + t.code + '"' + (t.code === r.t ? ' selected' : '') + '>' + t.label + '</option>'; }).join('') + '</select></div>'
      + '<div class="cat"><label>Categorie</label><select name="r' + i + '_c">' + catOpties(r.c) + '</select></div>'
      + '<div class="oms"><label>Omschrijving van de regel (optioneel)</label><input type="text" name="r' + i + '_o" value="' + esc(r.o) + '" maxlength="120"></div></div>'
      + '<div class="regelres"></div><button type="button" class="regelweg" aria-label="Regel verwijderen">Regel verwijderen</button><p class="uitleg note"></p>';
    return el;
  }
  function allesBij() {
    var rijen = wrap.querySelectorAll('.regelbox'), m = modus(), tot = { excl: 0, btw: 0, incl: 0 }, per = {}, n = 0;
    rijen.forEach(function (el) {
      var i = el.dataset.i, c = bedrag(form['r' + i + '_b'].value), t = form['r' + i + '_t'].value, res = el.querySelector('.regelres'), cs = form['r' + i + '_c'];
      el.querySelector('.mdl').textContent = m === 'excl' ? '(excl. btw)' : '(incl. btw)';
      var u = D.cats[soort()].filter(function (x) { return x.n === cs.value; })[0]; el.querySelector('.uitleg').textContent = u && u.u ? u.u : '';
      el.querySelector('.regelweg').style.display = rijen.length > 1 ? '' : 'none';
      if (c === null) { res.textContent = form['r' + i + '_b'].value ? 'Dit bedrag is niet geldig.' : ''; return; }
      var r = reken(c, t, m); n++; tot.excl += r.excl; tot.btw += r.btw; tot.incl += r.incl; (per[t] = per[t] || { excl: 0, btw: 0 }); per[t].excl += r.excl; per[t].btw += r.btw;
      res.textContent = 'excl. ' + eur(r.excl) + ' · btw ' + eur(r.btw) + ' · incl. ' + eur(r.incl);
    });
    var t = document.getElementById('totaal');
    t.innerHTML = n ? '<b>Totaal: ' + eur(tot.incl) + ' incl. btw</b><br><span>excl. ' + eur(tot.excl) + ' · btw ' + eur(tot.btw) + '</span>' + (Object.keys(per).length > 1 ? '<br><span>' + Object.keys(per).map(function (k) { return label(k) + ': btw ' + eur(per[k].btw) + ' over ' + eur(per[k].excl); }).join(' · ') + '</span>' : '') : '';
    document.getElementById('regelplus').style.display = rijen.length >= MAXR ? 'none' : '';
  }
  function zet(regels) { wrap.innerHTML = ''; regels.forEach(function (r, i) { wrap.appendChild(rij(r, i)); }); allesBij(); }
  function lees() { return Array.prototype.map.call(wrap.querySelectorAll('.regelbox'), function (el) { var i = el.dataset.i; return { b: form['r' + i + '_b'].value, t: form['r' + i + '_t'].value, c: form['r' + i + '_c'].value, o: form['r' + i + '_o'].value }; }); }
  zet(D.regels);
  // Bon scannen: vult de vakken met het voorstel van de AI
  window.boekVul = function (v) {
    ['datum', 'relatie', 'factuurnr', 'omschrijving'].forEach(function (k) { if (v[k]) form[k].value = v[k]; });
    if (v.regels && v.regels.length) { form.querySelector('input[name=modus][value=incl]').checked = true; zet(v.regels.map(function (r) { return { b: r.b, t: r.t, c: soort() === 'kosten' ? r.c : '', o: r.o }; })); }
  };
  document.getElementById('regelplus').onclick = function () { var l = lees(); if (l.length >= MAXR) return; var vorige = l[l.length - 1]; l.push({ b: '', t: vorige && vorige.t === '21' ? '9' : '21', c: '', o: '' }); zet(l); wrap.querySelector('.regelbox:last-child input').focus(); };
  wrap.addEventListener('click', function (e) { if (e.target.classList.contains('regelweg')) { var el = e.target.closest('.regelbox'), l = lees(); l.splice(Array.prototype.indexOf.call(wrap.children, el), 1); zet(l); } });
  wrap.addEventListener('input', allesBij);
  wrap.addEventListener('change', function (e) { var n = e.target.name || ''; if (/_t$/.test(n) && soort() === 'inkomst') { var cs = form[n.replace('_t', '_c')]; if (!cs.value || /^Omzet/.test(cs.value)) { cs.value = omzetCat(e.target.value); } } allesBij(); });
  Array.prototype.forEach.call(form.querySelectorAll('input[name=soort]'), function (i) { i.onchange = function () { var l = lees(); l.forEach(function (r) { if (soort() === 'inkomst' && !r.c) r.c = omzetCat(r.t); }); zet(l); if (${nieuw}) document.getElementById('betaald').checked = this.value === 'kosten'; }; });
  Array.prototype.forEach.call(form.querySelectorAll('input[name=modus]'), function (i) { i.onchange = function () { var nu = this.value, vroeger = nu === 'excl' ? 'incl' : 'excl', l = lees(); l.forEach(function (r) { var c = bedrag(r.b); if (c !== null) { var x = reken(c, r.t, vroeger); r.b = komma(nu === 'excl' ? x.excl : x.incl); } }); zet(l); }; });
  form.addEventListener('submit', function (e) { var n = 0; wrap.querySelectorAll('.regelbox').forEach(function (el) { if (String(form['r' + el.dataset.i + '_b'].value).trim()) n++; }); if (!n) { e.preventDefault(); alert('Vul minstens één bedrag in.'); var k = form.querySelector('button[type=submit]'); if (k) { k.disabled = false; k.textContent = 'Opslaan'; } } });
})();
</script>
${bonScript}`;
}
module.exports = { overzicht, formulier, detail };
