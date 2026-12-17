'use strict';
// Schermen voor het klantenbestand (Klanten) en de salespijplijn (Pijplijn, deals).
const R = require('./relaties');
const TDV = require('./todo-views');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const eur = (n) => '€ ' + Number(n || 0).toLocaleString('nl-NL');
const dag = (d) => (d ? new Date(d + 'T12:00:00').toLocaleDateString('nl-NL', { day: 'numeric', month: 'short', year: 'numeric' }) : '');
const moment = (ms) => new Date(ms).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const bedrijfLabel = (b) => `<span class="label ${b === 'Wijntje' ? 'wijntje' : ''}">${esc(b)}</span>`;
const optie = (lijst, gekozen) => lijst.map((x) => `<option ${x === gekozen ? 'selected' : ''}>${esc(x)}</option>`).join('');
const eigenaarOpties = (ctx, gekozen) => `<option value="">–</option>` + ctx.gebruikers.map((u) => `<option value="${u.id}" ${u.id === gekozen ? 'selected' : ''}>${esc(u.naam)}</option>`).join('');
const huidigBedrijf = (ctx, x) => (x && x.bedrijf ? x.bedrijf : ctx.bedrijf === 'Alles' ? 'Intivo' : ctx.bedrijf);
const soortKleur = { Klant: 'groen', Prospect: '', Partner: 'grijs', Leverancier: 'grijs', 'Oud-klant': 'grijs' };
const waarde = (d) => [d.eenmalig ? eur(d.eenmalig) : '', d.maand ? eur(d.maand) + ' p/m' : ''].filter(Boolean).join(' + ') || 'bedrag nog onbekend';
const notities = (actie, notes) => `<form class="rij" method="post" action="${actie}"><textarea name="tekst" placeholder="Schrijf een notitie: wat is besproken, wat is afgesproken…" required></textarea><div><button class="knop klein" type="submit">Plaatsen</button></div></form>`
  + (notes.length ? notes.map((n) => `<div class="notitie"><div class="wie2"><b>${esc(n.naam)}</b> · ${moment(n.aangemaakt)}</div><p>${esc(n.tekst)}</p></div>`).join('') : '<p class="leeg">Nog geen notities.</p>');

// Volgende stap: rood als de datum voorbij is of als er geen stap is
function stapStatus(d, vandaag) {
  if (d.status !== 'open') return { k: '', t: d.status === 'gewonnen' ? 'Gewonnen' : 'Verloren' + (d.reden ? ': ' + d.reden : '') };
  if (!d.stap) return { k: 'laat', t: 'Geen volgende stap' };
  if (!d.stap_datum) return { k: 'geen', t: d.stap + ' · zonder datum' };
  if (d.stap_datum < vandaag) return { k: 'laat', t: d.stap + ' · ' + dag(d.stap_datum) };
  return { k: d.stap_datum === vandaag ? 'vandaag' : '', t: d.stap + ' · ' + (d.stap_datum === vandaag ? 'vandaag' : dag(d.stap_datum)) };
}

// Mails met deze klant (los geladen, zodat de pagina niet op de mailserver wacht)
const mailPaneel = (rid) => `<div class="paneel"><h2>Mail</h2><div data-mails="/intern/klanten/${rid}/mails"><p class="leeg" style="margin:0">Mails ophalen…</p></div></div>
<script>(function(){var b=document.querySelector('[data-mails]');if(!b)return;fetch(b.dataset.mails,{credentials:'same-origin'}).then(function(r){if(!r.ok)throw new Error();return r.text()}).then(function(h){b.innerHTML=h}).catch(function(){b.innerHTML='<p class="leeg" style="margin:0">Mail ophalen is niet gelukt.</p>'})})();</script>`;
function mailFragment(rijen, { termen, ingesteld, aan, rid, fout }) {
  const nieuw = aan ? `<p style="margin:10px 0 0"><a class="knop klein" href="/intern/mail/nieuw?aan=${encodeURIComponent(aan)}">Mail sturen aan ${esc(aan)}</a></p>` : '';
  if (!ingesteld) return '<p class="leeg" style="margin:0">De mailbox is niet ingesteld.</p>';
  if (!termen.length) return `<p class="leeg" style="margin:0">Nog geen e-mailadres bij deze klant. Voeg het toe bij de <a href="/intern/klanten/${rid}">contactpersonen</a>, dan verschijnen de mails hier.</p>`;
  const wie = (lijst) => (lijst || []).map((x) => x.naam || x.adres).join(', ');
  const tijd = (ms) => (ms ? new Date(ms).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/Amsterdam' }) : '');
  const lijst = rijen.map((m) => `<a class="item" href="/intern/mail/lees?map=${encodeURIComponent(m.map)}&uid=${m.uid}"><b>${m.gelezen || m.verzonden ? '' : '● '}${esc(m.onderwerp || '(geen onderwerp)')}</b><small>${m.verzonden ? 'Aan ' + esc(wie(m.aan)) : 'Van ' + esc(wie(m.van))} · ${tijd(m.ms)}</small></a>`).join('');
  return (fout ? `<p class="leeg" style="margin:0">Mail ophalen is niet gelukt: ${esc(fout)}</p>` : lijst || '<p class="leeg" style="margin:0">Nog geen mails met deze klant in info@intivo.nl.</p>')
    + `<p class="hulp" style="margin:8px 0 0">Gezocht op ${esc(termen.join(', '))}, in Postvak IN en Verzonden.</p>` + nieuw;
}

// Cijfers op Vandaag
function salesPaneel(c) {
  const blok = (label, waarde, sub, kl = '') => `<div><small>${label}</small><b class="${kl}">${waarde}</b>${sub ? `<span class="hulp" style="display:block;margin:0">${sub}</span>` : ''}</div>`;
  return `<div class="paneel"><h2>Verkoop</h2><div class="pijp-tot" style="padding:0;box-shadow:none;background:none;border:0">
    ${blok('Open trajecten', esc(eur(c.openEenmalig)), `${c.open} ${c.open === 1 ? 'deal' : 'deals'}${c.openMaand ? ' · + ' + esc(eur(c.openMaand)) + ' p/m' : ''}`)}
    ${blok('Gewogen (1e jaar)', esc(eur(c.gewogen)), 'naar kans per fase')}
    ${blok('Gewonnen dit kwartaal', String(c.kwartaal), c.kwartaal ? esc(eur(c.kwartaalEenmalig)) + (c.kwartaalMaand ? ' + ' + esc(eur(c.kwartaalMaand)) + ' p/m' : '') : '')}
    ${blok('Vaste maandomzet', esc(eur(c.mrrLoopt)), c.mrr > c.mrrLoopt ? `plus ${esc(eur(c.mrr - c.mrrLoopt))} p/m die op de startdatum wacht` : 'uit gewonnen deals')}
    ${blok('Stap verlopen of ontbreekt', String(c.laat), '', c.laat ? 'rood' : '')}
  </div><p style="margin:10px 0 0"><a href="/intern/pijplijn">Naar Traject</a>${c.winst !== null ? ` · ${c.winst}% gewonnen (${c.gewonnen} van ${c.gewonnen + c.verloren} afgeronde deals)` : ''}</p></div>`;
}

// ---- Klanten
// Gekleurd rondje met initialen, zoals in het R. Cassa-platform
const AV_KLEUR = ['#0034FD', '#0a8ca3', '#7a3cc8', '#c2410c', '#12804a', '#b3261e', '#061638', '#a16207'];
const initialen = (naam) => String(naam || '?').replace(/[^\p{L}\p{N} ]/gu, ' ').trim().split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '?';
const avatar = (naam, id, groot) => `<span class="av${groot ? ' groot' : ''}" style="background:${AV_KLEUR[(Number(id) || 0) % AV_KLEUR.length]}" aria-hidden="true">${esc(initialen(naam))}</span>`;
// Fases in de klantenlijst: gescheiden, zodat oude relaties en leveranciers niet in de weg zitten
const GROEPEN = [['klant', 'Klanten', ['Klant']], ['prospect', 'Prospects', ['Prospect']], ['overig', 'Partners en leveranciers', ['Partner', 'Leverancier']], ['oud', 'Oud', ['Oud-klant']], ['alle', 'Alle', null]];
const groepVan = (soort) => (GROEPEN.find((g) => g[2] && g[2].includes(soort)) || GROEPEN[1])[0];
const kiesGroep = (rijen, gevraagd) => (GROEPEN.some((g) => g[0] === gevraagd) ? gevraagd : (GROEPEN.find((g) => g[2] && rijen.some((r) => g[2].includes(r.soort))) || GROEPEN[4])[0]);

function klantenLijst(ctx, rijen, zoek, gevraagd) {
  const groep = zoek ? 'alle' : kiesGroep(rijen, gevraagd);
  const tel = (g) => (g[2] ? rijen.filter((r) => g[2].includes(r.soort)).length : rijen.length);
  const tabs = GROEPEN.filter((g) => g[0] === 'klant' || g[0] === 'prospect' || g[0] === 'alle' || tel(g)).map((g) => `<a class="${g[0] === groep ? 'aan' : ''}" href="/intern/klanten?groep=${g[0]}">${g[1]} · ${tel(g)}</a>`).join('');
  const zichtbaar = groep === 'alle' ? rijen : rijen.filter((r) => groepVan(r.soort) === groep);
  const bedrag = (r) => (r.maand ? `<b>${esc(eur(r.maand))}</b><small>per maand</small>` : r.open_eenmalig || r.open_maand ? `<b>${esc(eur(r.open_eenmalig || r.open_maand))}</b><small>${r.open_eenmalig ? 'open' : 'p/m open'}${r.open_eenmalig && r.open_maand ? ' + ' + esc(eur(r.open_maand)) + ' p/m' : ''}</small>` : '');
  const status = (r) => (r.soort === 'Prospect' && r.fase ? `<span class="label oranje">${esc(r.fase)}</span>` : `<span class="label ${soortKleur[r.soort] || ''}">${esc(r.soort)}</span>`);
  const rij = (r) => `<a class="krij" href="/intern/klanten/${r.id}" data-zoek="${esc([r.naam, r.plaats, r.branche, r.contact, r.kvk].join(' ').toLowerCase())}">${avatar(r.naam, r.id)}
  <span class="knaam"><b>${esc(r.naam)}</b><small>${[r.branche, r.plaats, r.contact].filter(Boolean).map(esc).join(' · ') || (r.documenten ? r.documenten + ' ' + (r.documenten === 1 ? 'document' : 'documenten') : 'Nog geen gegevens')}</small></span>
  <span class="kgeld">${bedrag(r)}</span><span class="kstatus">${status(r)}${ctx.bedrijf === 'Alles' && r.bedrijf !== 'Intivo' ? bedrijfLabel(r.bedrijf) : ''}</span></a>`;
  return `<div class="kop"><div><h1>Klanten</h1><p class="hulp" style="margin:0">Gescheiden per fase, zodat oude relaties je niet in de weg zitten. Offertes, contracten en facturen vullen de gegevens vanzelf in.</p></div><a class="knop" href="/intern/klanten/nieuw">+ Nieuwe klant</a></div>
<div class="klant-balk"><nav class="seg">${tabs}</nav><form method="get" action="/intern/klanten"><input type="search" id="klantzoek" name="zoek" value="${esc(zoek)}" placeholder="Zoek op naam, plaats, branche of contactpersoon" autocomplete="off"></form></div>
<div class="paneel klantlijst">${zichtbaar.length ? zichtbaar.map(rij).join('') : ''}<p class="leeg" id="klantleeg" style="margin:8px 6px;${zichtbaar.length ? 'display:none' : ''}">${zoek ? 'Niets gevonden.' : rijen.length ? 'Geen klanten in deze fase.' : 'Nog geen klanten.'}</p></div>
<script>(function(){var z=document.getElementById('klantzoek'),l=document.getElementById('klantleeg');if(!z)return;z.addEventListener('input',function(){var q=z.value.trim().toLowerCase(),n=0;document.querySelectorAll('.klantlijst .krij').forEach(function(a){var t=!q||a.dataset.zoek.indexOf(q)>-1;a.style.display=t?'':'none';if(t)n++});l.style.display=n?'none':'';l.textContent='Niets gevonden in deze fase. Druk op Enter om in alle klanten te zoeken.'})})();</script>`;
}

// Zoeken in het Handelsregister en het formulier invullen met het basisprofiel (adres, postcode en plaats, branche, website)
function kvkZoeker(ctx, begin) {
  return `<div class="paneel kvk-zoek"><h2 style="margin:0 0 4px">Ophalen bij de KvK</h2>
  <p class="hulp" style="margin:0 0 10px">Zoek op naam of KvK-nummer en kies het bedrijf; adres, plaats, branche en website worden ingevuld. Het btw-nummer staat niet in het Handelsregister.${ctx.kvkTest ? ' <b>Testomgeving: alleen nepbedrijven van de KvK.</b>' : ''}</p>
  <div class="kvk-rij"><input type="search" id="kvkq" value="${esc(begin)}" placeholder="Bedrijfsnaam of KvK-nummer" autocomplete="off"><button type="button" class="knop klein" id="kvkzoek">Zoeken</button></div>
  <div id="kvkuit" class="kvk-uit"></div></div>
<script>
(function () {
  var q = document.getElementById('kvkq'), uit = document.getElementById('kvkuit');
  function e(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function zet(naam, w, alleenLeeg) { var v = document.querySelector('#klantform [name="' + naam + '"]'); if (v && w && (!alleenLeeg || !v.value)) { v.value = w; v.classList.add('kvk-nieuw'); } }
  function zoek() {
    if (q.value.trim().length < 2) return;
    uit.innerHTML = '<p class="leeg">Zoeken…</p>';
    fetch('/intern/kvk/zoek?q=' + encodeURIComponent(q.value), { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (j) {
      if (!j.ok) { uit.innerHTML = '<p class="leeg">' + e(j.fout) + '</p>'; return; }
      if (!j.resultaten.length) { uit.innerHTML = '<p class="leeg">Niets gevonden. Probeer een deel van de naam of het KvK-nummer.</p>'; return; }
      uit.innerHTML = j.resultaten.map(function (x) { return '<button type="button" class="item kvk-keuze" data-kvk="' + e(x.kvk) + '"><b>' + e(x.naam) + '</b><small>KvK ' + e(x.kvk) + (x.plaats ? ' · ' + e([x.straat, x.plaats].filter(Boolean).join(', ')) : '') + '</small></button>'; }).join('');
    }).catch(function () { uit.innerHTML = '<p class="leeg">Zoeken bij de KvK is niet gelukt.</p>'; });
  }
  document.getElementById('kvkzoek').onclick = zoek;
  q.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); zoek(); } });
  uit.addEventListener('click', function (ev) {
    var b = ev.target.closest('.kvk-keuze'); if (!b) return;
    uit.innerHTML = '<p class="leeg">Gegevens ophalen…</p>';
    fetch('/intern/kvk/profiel?nr=' + encodeURIComponent(b.dataset.kvk), { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (j) {
      if (!j.ok) { uit.innerHTML = '<p class="leeg">' + e(j.fout) + '</p>'; return; }
      var p = j.profiel;
      zet('naam', p.naam, true); zet('kvk', p.kvk); zet('adres', p.adres); zet('plaats', p.plaats); zet('land', p.land); zet('branche', p.branche, true); zet('website', p.website, true);
      uit.innerHTML = '<p style="margin:0"><b>' + e(p.naam) + '</b> (' + e(p.rechtsvorm || 'rechtsvorm onbekend') + ') is ingevuld. De gewijzigde velden zijn gemarkeerd; controleer ze en klik op Opslaan.</p>';
    }).catch(function () { uit.innerHTML = '<p class="leeg">Gegevens ophalen is niet gelukt.</p>'; });
  });
  if (q.value) zoek();
})();
</script>`;
}

function klantForm(ctx, r, fout) {
  const veld = (k, label, type = 'text', extra = '') => `<div><label for="${k}">${label}</label><input type="${type}" id="${k}" name="${k}" value="${esc(r ? r[k] : '')}" ${extra}></div>`;
  return `<div class="kop"><h1>${r && r.id ? 'Klant bewerken' : 'Nieuwe klant'}</h1></div>
${fout ? `<div class="paneel waarschuw">${esc(fout)}</div>` : ''}
${ctx.kvkAan ? kvkZoeker(ctx, ctx.kvkZoek || (r && !r.kvk ? r.naam : '')) : ''}
<form class="paneel rij" id="klantform" method="post" action="${r && r.id ? `/intern/klanten/${r.id}/bewerken` : '/intern/klanten'}">
  ${veld('naam', 'Bedrijfsnaam', 'text', 'required maxlength="120" autofocus')}
  <div class="twee">
    <div><label for="soort">Soort</label><select id="soort" name="soort">${optie(R.SOORTEN, r ? r.soort : 'Prospect')}</select></div>
    <div><label for="bedrijf">Hoort bij</label><select id="bedrijf" name="bedrijf">${optie(ctx.BEDRIJVEN, huidigBedrijf(ctx, r))}</select></div>
  </div>
  <div class="twee">${veld('kvk', 'KvK-nummer')}${veld('btw', 'Btw-nummer')}</div>
  <div class="twee">${veld('adres', 'Adres (straat en huisnummer)')}${veld('plaats', 'Postcode en plaats')}</div>
  <div class="twee">${veld('email', 'E-mail (algemeen of facturen)', 'email')}${veld('telefoon', 'Telefoon', 'tel')}</div>
  <div class="twee">${veld('website', 'Website')}${veld('branche', 'Branche')}</div>
  ${veld('land', 'Land (leeg = Nederland)')}
  <div><label for="notities">Notities over deze klant</label><textarea id="notities" name="notities">${esc(r ? r.notities : '')}</textarea></div>
  ${r && r.id ? '' : `<h3 style="font-size:15px;margin:8px 0 0">Contactpersoon (optioneel)</h3>
  <div class="twee"><div><label for="c_naam">Naam</label><input type="text" id="c_naam" name="c_naam"></div><div><label for="c_functie">Functie</label><input type="text" id="c_functie" name="c_functie"></div></div>
  <div class="twee"><div><label for="c_email">E-mail</label><input type="email" id="c_email" name="c_email"></div><div><label for="c_tel">Telefoon</label><input type="tel" id="c_tel" name="c_tel"></div></div>`}
  <div><button class="knop" type="submit">Opslaan</button> <a class="knop licht" href="${r && r.id ? '/intern/klanten/' + r.id : '/intern/klanten'}">Annuleren</a></div>
</form>`;
}

function klantDetail(ctx, r, { ok, contacten, deals, projecten, documenten, notes, todos = [], bestanden = '', melding = {} }) {
  const regel = (label, w, href) => (w ? `<p style="margin:0 0 4px"><span class="hulp" style="display:inline-block;min-width:130px;margin:0">${label}</span> ${href ? `<a href="${esc(href)}">${esc(w)}</a>` : esc(w)}</p>` : '');
  const website = r.website ? (/^https?:\/\//.test(r.website) ? r.website : 'https://' + r.website) : '';
  const gegevens = regel('KvK', r.kvk) + regel('Btw', r.btw) + regel('Adres', [r.adres, r.plaats, r.land].filter(Boolean).join(', ')) + regel('E-mail', r.email, r.email ? 'mailto:' + r.email : '')
    + regel('Telefoon', r.telefoon, r.telefoon ? 'tel:' + r.telefoon : '') + regel('Website', r.website, website) + regel('Branche', r.branche);
  const contactHtml = contacten.length ? contacten.map((c) => `<div class="taak"><span class="t"><b>${esc(c.naam)}</b>${c.functie ? ` <small style="color:var(--zacht)">· ${esc(c.functie)}</small>` : ''}${c.hoofd ? ' <span class="label">hoofdcontact</span>' : ''}<br><small>${[c.email ? `<a href="mailto:${esc(c.email)}">${esc(c.email)}</a>` : '', c.telefoon ? `<a href="tel:${esc(c.telefoon)}">${esc(c.telefoon)}</a>` : ''].filter(Boolean).join(' · ')}</small></span>
    ${c.hoofd ? '' : `<form method="post" action="/intern/klanten/${r.id}/contact/${c.id}/hoofd"><button class="knop klein licht" type="submit" title="Wordt gebruikt in offertes en contracten">Hoofdcontact</button></form>`}
    <form method="post" action="/intern/klanten/${r.id}/contact/${c.id}/verwijder" onsubmit="return confirm('Deze contactpersoon verwijderen?')"><button class="weg" type="submit" aria-label="Verwijderen">×</button></form></div>`).join('') : '<p class="leeg">Nog geen contactpersonen.</p>';
  const open = deals.filter((d) => d.status === 'open'), dicht = deals.filter((d) => d.status !== 'open'), gewonnen = deals.filter((d) => d.status === 'gewonnen');
  const dealItem = (d) => `<a class="item" href="/intern/deals/${d.id}"><b>${esc(d.titel)}</b><span class="label ${d.status === 'gewonnen' ? 'groen' : d.status === 'verloren' ? 'grijs' : ''}">${esc(d.status === 'open' ? d.fase : d.status)}</span><small>${esc(waarde(d))}</small></a>`;
  // Cijfers bovenaan, zoals op de klantkaart van R. Cassa
  const som = (l, k) => l.reduce((x, d) => x + (d[k] || 0), 0);
  const maand = som(gewonnen, 'maand'), openEen = som(open, 'eenmalig'), openMaand = som(open, 'maand');
  const wacht = documenten.filter((d) => d.status === 'verstuurd').length, getekend = documenten.filter((d) => d.status === 'ondertekend' || d.status === 'definitief').length;
  const laat = todos.filter((x) => x.datum && x.datum < (ctx.vandaag || '')).length;
  const kpi = (label, w, sub, kl = '') => `<div class="paneel kkpi"><small>${label}</small><b>${w}</b><span class="${kl}">${sub}</span></div>`;
  const kpis = `<div class="kkpis">
  ${kpi('Vaste maandomzet', esc(eur(maand)), gewonnen.length ? `uit ${gewonnen.length} gewonnen ${gewonnen.length === 1 ? 'deal' : 'deals'}` : 'nog geen gewonnen deal')}
  ${kpi('Open trajecten', openEen || !openMaand ? esc(eur(openEen)) : esc(eur(openMaand)) + '<small> p/m</small>', open.length ? `${open.length} ${open.length === 1 ? 'deal' : 'deals'}${openEen && openMaand ? ' · + ' + esc(eur(openMaand)) + ' p/m' : ''}` : 'geen open deals')}
  ${kpi('Documenten', String(documenten.length), wacht ? `${wacht} wacht op de klant` : getekend ? `${getekend} getekend of definitief` : documenten.length ? 'alleen concepten' : 'nog geen', wacht ? 'oranje' : getekend ? 'groen' : '')}
  ${kpi('Open to-do', String(todos.length), laat ? `${laat} over de datum` : todos.length ? 'alles op tijd' : 'niets open', laat ? 'rood' : todos.length ? 'groen' : '')}
</div>`;
  const mailAan = (contacten.find((c) => c.email) || {}).email || r.email;
  const sub = [r.branche, r.plaats, 'in het platform sinds ' + new Date(r.aangemaakt).toLocaleDateString('nl-NL', { month: 'short', year: 'numeric' })].filter(Boolean).map(esc).join(' · ');
  return `<a class="knop klein licht terug" href="/intern/klanten?groep=${groepVan(r.soort)}">← Alle klanten</a>
<div class="kop"><div class="khoofd">${avatar(r.naam, r.id, true)}<div><h1>${esc(r.naam)}</h1><p class="hulp" style="margin:0 0 6px">${sub}</p><span class="label ${soortKleur[r.soort] || ''}">${esc(r.soort)}</span>${bedrijfLabel(r.bedrijf)}</div></div>
<div style="display:flex;gap:8px;flex-wrap:wrap">${ctx.kvkAan ? `<form method="post" action="/intern/klanten/${r.id}/kvk"><button class="knop klein licht" type="submit" title="${r.kvk ? 'Adres en gegevens opnieuw ophalen bij de KvK (kost € 0,02)' : 'Eerst het bedrijf zoeken bij de KvK'}">${r.kvk ? 'Bijwerken uit KvK' : 'Zoeken bij KvK'}</button></form>` : ''}${mailAan ? `<a class="knop klein licht" href="/intern/mail/nieuw?aan=${encodeURIComponent(mailAan)}">Mail</a>` : ''}<a class="knop klein licht" href="/intern/documenten/nieuw?klant=${encodeURIComponent(r.naam)}">+ Document</a><a class="knop klein licht" href="/intern/klanten/${r.id}/bewerken">Bewerken</a><a class="knop klein" href="/intern/deals/nieuw?relatie=${r.id}">+ Deal</a></div></div>
${ok === 'kvk' ? '<div class="paneel" style="padding:12px 18px">De gegevens zijn bijgewerkt uit het Handelsregister.</div>' : ok === 'kvkfout' ? `<div class="paneel waarschuw">Ophalen bij de KvK is niet gelukt${ctx.kvkFout ? ': ' + esc(ctx.kvkFout) : ''}.</div>` : ''}
${melding.fout ? `<div class="paneel waarschuw">${esc(melding.fout)}</div>` : melding.ok === '1' ? '<div class="paneel" style="padding:12px 18px">Het bestand is opgeslagen.</div>' : melding.ok === 'weg' ? '<div class="paneel" style="padding:12px 18px">Het bestand is verwijderd.</div>' : ''}
${kpis}
<div class="kkaart">
  <div>
    <div class="paneel"><h2>Deals</h2>${open.length || dicht.length ? open.concat(dicht).map(dealItem).join('') : '<p class="leeg">Nog geen deals.</p>'}<p style="margin:8px 0 0"><a href="/intern/deals/nieuw?relatie=${r.id}">+ Nieuwe deal voor ${esc(r.naam)}</a></p></div>
    <div class="paneel"><h2>Documenten</h2>${documenten.length ? documenten.map((d) => `<a class="item" href="/intern/documenten/${d.id}"><b>${esc(d.titel)}</b><span class="label ${d.status === 'ondertekend' || d.status === 'definitief' ? 'groen' : d.status === 'verstuurd' ? 'oranje' : 'grijs'}">${esc(d.status)}</span><small>${esc(d.soortLabel)} · ${moment(d.gewijzigd)}</small></a>`).join('') : '<p class="leeg">Nog geen documenten.</p>'}<p style="margin:8px 0 0"><a href="/intern/documenten/nieuw?klant=${encodeURIComponent(r.naam)}">+ Nieuw document</a></p></div>
    ${bestanden}
    ${TDV.paneel(ctx, todos, { relatie: r.id, terug: '/intern/klanten/' + r.id, vandaag: ctx.vandaag })}
    ${mailPaneel(r.id)}
  </div>
  <div>
    <div class="paneel"><h2>Gegevens <a class="klein-link" href="/intern/klanten/${r.id}/bewerken">Bewerken</a></h2>${gegevens || '<p class="leeg">Nog geen gegevens. <a href="/intern/klanten/' + r.id + '/bewerken">Vul ze in</a>, dan staan ze straks vanzelf in offertes, contracten en facturen.</p>'}${r.notities ? `<p style="margin:10px 0 0;white-space:pre-wrap">${esc(r.notities)}</p>` : ''}</div>
    <div class="paneel"><h2>Contactpersonen</h2>${contactHtml}
      <details class="kplus"><summary>+ Contactpersoon toevoegen</summary><form class="rij" style="margin-top:10px" method="post" action="/intern/klanten/${r.id}/contact">
        <div class="twee"><input type="text" name="naam" placeholder="Naam" required><input type="text" name="functie" placeholder="Functie"></div>
        <div class="twee"><input type="email" name="email" placeholder="E-mail"><input type="tel" name="telefoon" placeholder="Telefoon"></div>
        <div><button class="knop klein" type="submit">Toevoegen</button></div></form></details></div>
    <div class="paneel"><h2>Notities</h2>${notities(`/intern/klanten/${r.id}/notitie`, notes)}</div>
  </div>
</div>
<div class="paneel"><form method="post" action="/intern/klanten/${r.id}/verwijder" onsubmit="return confirm('Deze klant en de contactpersonen verwijderen?')"><button class="knop klein licht" type="submit">Klant verwijderen</button> <span class="hulp">Kan alleen zolang er geen deals of documenten aan hangen.</span></form></div>`;
}

// ---- Pijplijn
function pijplijn(ctx, open, gesloten, { toon, vandaag }) {
  const som = (l, f) => l.reduce((s, d) => s + f(d), 0);
  const kaart = (d) => { const s = stapStatus(d, vandaag); return `<a class="item deal" href="/intern/deals/${d.id}" draggable="true" data-id="${d.id}"><b>${esc(d.titel)}</b>
    <small class="deal-klant">${esc(d.klant)}${ctx.bedrijf === 'Alles' && d.bedrijf !== 'Intivo' ? ' · ' + esc(d.bedrijf) : ''}</small>
    <span class="deal-geld">${esc(waarde(d))}</span>
    <span class="dstap ${s.k}">${esc(s.t)}</span>
    <small>${esc(d.eigenaar || 'geen eigenaar')} · ${R.kansVan(d)}%</small></a>`; };
  const kolommen = R.FASE_NAMEN.map((f) => {
    const l = open.filter((d) => d.fase === f);
    return `<div class="kolom" data-fase="${esc(f)}"><h3>${esc(f)}<span>${l.length}</span></h3><p class="kolom-som">${esc(som(l, (d) => d.eenmalig + d.maand) ? waarde({ eenmalig: som(l, (d) => d.eenmalig), maand: som(l, (d) => d.maand) }) : '')}</p>${l.map(kaart).join('')}</div>`;
  }).join('');
  const laat = open.filter((d) => stapStatus(d, vandaag).k === 'laat').length;
  const tot = `<div class="paneel pijp-tot">
    <div><small>Open deals</small><b>${open.length}</b></div>
    <div><small>Eenmalig</small><b>${eur(som(open, (d) => d.eenmalig))}</b></div>
    <div><small>Per maand</small><b>${eur(som(open, (d) => d.maand))}</b></div>
    <div><small title="Eenmalig plus een jaar maandbedrag, maal de kans">Gewogen (1e jaar)</small><b>${eur(som(open, R.gewogen))}</b></div>
    <div><small>Stap verlopen of ontbreekt</small><b class="${laat ? 'rood' : ''}">${laat}</b></div></div>`;
  const gew = gesloten.filter((d) => d.status === 'gewonnen'), ver = gesloten.filter((d) => d.status === 'verloren');
  const redenen = {}; for (const d of ver) { const k = (d.reden || 'geen reden').toLowerCase(); redenen[k] = (redenen[k] || 0) + 1; }
  const geslotenHtml = `${gew.length + ver.length ? `<div class="paneel pijp-tot"><div><small>Gewonnen</small><b>${Math.round(100 * gew.length / (gew.length + ver.length))}%</b></div><div><small>Gewonnen eenmalig</small><b>${eur(som(gew, (d) => d.eenmalig))}</b></div><div><small>Gewonnen per maand</small><b>${eur(som(gew, (d) => d.maand))}</b></div><div><small>Meest genoemde reden verloren</small><b style="font-size:16px">${esc(Object.entries(redenen).sort((a, b) => b[1] - a[1]).map(([k, n]) => k + ' (' + n + ')')[0] || '–')}</b></div></div>` : ''}<div class="twee" style="align-items:start">
    <div class="paneel"><h2>Gewonnen <span class="label groen">${gew.length}</span></h2>${gew.length ? gew.map((d) => `<a class="item" href="/intern/deals/${d.id}"><b>${esc(d.titel)}</b><small>${esc(d.klant)} · ${esc(waarde(d))}${d.gesloten ? ' · ' + moment(d.gesloten) : ''}</small></a>`).join('') : '<p class="leeg">Nog geen gewonnen deals.</p>'}</div>
    <div class="paneel"><h2>Verloren <span class="label grijs">${ver.length}</span></h2>${ver.length ? ver.map((d) => `<a class="item" href="/intern/deals/${d.id}"><b>${esc(d.titel)}</b><small>${esc(d.klant)}${d.reden ? ' · ' + esc(d.reden) : ''}</small></a>`).join('') : '<p class="leeg">Nog geen verloren deals.</p>'}</div></div>`;
  return `<div class="kop"><div><h1>Traject</h1><p class="hulp" style="margin:0">Sleep een deal naar de volgende fase. Elke deal heeft een volgende stap met een datum; is die er niet of verlopen, dan kleurt hij rood.</p></div>
<div style="display:flex;gap:8px;flex-wrap:wrap"><div class="schakel"><a href="/intern/pijplijn" class="${toon === 'open' ? 'actief' : ''}">Open</a><a href="/intern/pijplijn?toon=gesloten" class="${toon === 'gesloten' ? 'actief' : ''}">Gewonnen en verloren</a></div><a class="knop" href="/intern/deals/nieuw">+ Nieuwe deal</a></div></div>
${toon === 'gesloten' ? geslotenHtml : tot + `<div class="kanban pijp">${kolommen}</div>
<script>
(function () {
  var sleep = null;
  document.querySelectorAll('.pijp .deal').forEach(function (k) {
    k.addEventListener('dragstart', function (e) { sleep = k; k.classList.add('sleept'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', k.dataset.id); });
    k.addEventListener('dragend', function () { k.classList.remove('sleept'); document.querySelectorAll('.pijp .kolom').forEach(function (c) { c.classList.remove('drop'); }); });
  });
  document.querySelectorAll('.pijp .kolom').forEach(function (kol) {
    kol.addEventListener('dragover', function (e) { if (!sleep) return; e.preventDefault(); kol.classList.add('drop'); });
    kol.addEventListener('dragleave', function () { kol.classList.remove('drop'); });
    kol.addEventListener('drop', function (e) {
      e.preventDefault(); kol.classList.remove('drop');
      if (!sleep || sleep.parentNode === kol) return;
      var id = sleep.dataset.id; kol.appendChild(sleep);
      fetch('/intern/deals/' + id + '/fase', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'X-Live': '1' }, body: 'fase=' + encodeURIComponent(kol.dataset.fase) })
        .then(function (r) { if (!r.ok) throw new Error(); location.reload(); }).catch(function () { alert('Verplaatsen is niet gelukt.'); location.reload(); });
    });
  });
})();
</script>`}`;
}

function dealForm(ctx, d, { klanten, contacten = [], fout } = {}) {
  const bewerk = d && d.id;
  return `<div class="kop"><h1>${bewerk ? 'Deal bewerken' : 'Nieuwe deal'}</h1></div>
${fout ? `<div class="paneel waarschuw">${esc(fout)}</div>` : ''}
<form class="paneel rij" method="post" action="${bewerk ? `/intern/deals/${d.id}/bewerken` : '/intern/deals'}">
  ${d && d.bron ? `<input type="hidden" name="bron" value="${esc(d.bron)}">` : ''}
  <div><label for="titel">Titel</label><input type="text" id="titel" name="titel" value="${esc(d?.titel)}" required maxlength="200" placeholder="Bijvoorbeeld: Workforce-platform" ${bewerk ? '' : 'autofocus'}></div>
  <div class="twee">
    <div><label for="klant">Klant</label><input type="text" id="klant" name="klant" value="${esc(d?.klant)}" required maxlength="120" list="klantlijst" autocomplete="off"><datalist id="klantlijst">${klanten.map((k) => `<option value="${esc(k)}">`).join('')}</datalist><div class="hulp">Kies een bestaande klant of typ een nieuwe naam; die komt dan in het klantenbestand.</div></div>
    <div><label for="bedrijf">Hoort bij</label><select id="bedrijf" name="bedrijf">${optie(ctx.BEDRIJVEN, huidigBedrijf(ctx, d))}</select></div>
  </div>
  <div class="twee">
    <div><label for="contact">Contactpersoon</label><input type="text" id="contact" name="contact" value="${esc(d?.contact)}" maxlength="120" list="contactlijst" autocomplete="off"><datalist id="contactlijst">${contacten.map((c) => `<option value="${esc(c.naam)}">`).join('')}</datalist></div>
    <div><label for="contact_email">E-mail contactpersoon (bij een nieuwe)</label><input type="email" id="contact_email" name="contact_email" value="${esc(d?.contact_email)}"></div>
  </div>
  <div class="twee">
    <div><label for="fase">Fase</label><select id="fase" name="fase">${optie(R.FASE_NAMEN, d?.fase || 'Lead')}</select></div>
    <div><label for="kans">Kans (%)</label><input type="number" id="kans" name="kans" min="0" max="100" value="${d && d.kans != null ? d.kans : ''}" placeholder="leeg = volgens fase"></div>
  </div>
  <div class="twee">
    <div><label for="eenmalig">Eenmalig bedrag (€, excl. btw)</label><input type="text" id="eenmalig" name="eenmalig" inputmode="numeric" value="${d && d.eenmalig ? d.eenmalig : ''}"></div>
    <div><label for="maand">Per maand (€, excl. btw)</label><input type="text" id="maand" name="maand" inputmode="numeric" value="${d && d.maand ? d.maand : ''}"></div>
  </div>
  <div class="twee">
    <div><label for="stap">Volgende stap</label><input type="text" id="stap" name="stap" value="${esc(d?.stap)}" maxlength="200" placeholder="Bijvoorbeeld: bellen over de offerte"></div>
    <div><label for="stap_datum">Wanneer</label><input type="date" id="stap_datum" name="stap_datum" value="${esc(d?.stap_datum)}"></div>
  </div>
  <div class="twee">
    <div><label for="verwacht">Verwachte sluitdatum</label><input type="date" id="verwacht" name="verwacht" value="${esc(d?.verwacht)}"></div>
    <div><label for="eigenaar_id">Eigenaar</label><select id="eigenaar_id" name="eigenaar_id">${eigenaarOpties(ctx, d && d.eigenaar_id !== undefined ? d.eigenaar_id : ctx.user.id)}</select></div>
  </div>
  <div><label for="omschrijving">Omschrijving</label><textarea id="omschrijving" name="omschrijving">${esc(d?.omschrijving)}</textarea></div>
  <div><button class="knop" type="submit">Opslaan</button> <a class="knop licht" href="${bewerk ? '/intern/deals/' + d.id : '/intern/pijplijn'}">Annuleren</a></div>
</form>`;
}

function factuurPaneel(d, facturen, vandaag) {
  const periode = R.periodeVan(vandaag), loopt = d.factuur_start && d.factuur_start <= vandaag, gedaan = d.gefactureerd_tot >= periode;
  const status = !d.maand ? 'Er staat geen maandbedrag bij deze deal.' : !d.factuur_start ? 'Staat uit. Vul de startdatum in, bijvoorbeeld de datum waarop het platform live gaat.'
    : !loopt ? `Start op ${dag(d.factuur_start)}. Vanaf dan staat er elke maand een concept-factuur klaar.` : `Loopt. Elke maand op de 1e staat er een concept-factuur klaar${d.gefactureerd_tot ? '; laatst gemaakt voor ' + R.periodeNaam(d.gefactureerd_tot) : ''}.`;
  return `<div class="paneel"><h2>Maandfactuur</h2><p style="margin:0 0 12px">${esc(status)}</p>
  <form class="stapform" method="post" action="/intern/deals/${d.id}/facturatie">
    <div><label for="maand">Bedrag per maand (€, excl. btw)</label><input type="text" id="maand" name="maand" inputmode="numeric" value="${d.maand || ''}"></div>
    <div><label for="factuur_start">Factureren vanaf</label><input type="date" id="factuur_start" name="factuur_start" value="${esc(d.factuur_start)}"></div>
    <div><button class="knop klein" type="submit">Opslaan</button></div>
  </form>
  <p class="hulp" style="margin:8px 0 0">Het platform maakt alleen een concept met de klantgegevens, één regel en 21% btw. Jullie controleren, maken hem definitief en versturen hem zelf. Datum leegmaken zet het uit.</p>
  ${d.maand ? `<form method="post" action="/intern/deals/${d.id}/maandfactuur" style="margin-top:10px" ${gedaan ? `onsubmit="return confirm('Voor ${esc(R.periodeNaam(periode))} is al een factuur gemaakt. Toch nog een?')"` : ''}><button class="knop klein licht" type="submit">Nu een factuur maken voor ${esc(R.periodeNaam(periode))}</button></form>` : ''}
  ${facturen.length ? `<h3 style="font-size:15px;margin:16px 0 6px">Maandfacturen</h3>${facturen.map((x) => `<a class="item" href="/intern/documenten/${x.id}"><b>${esc(x.titel)}</b><span class="label ${x.status === 'definitief' ? 'groen' : 'grijs'}">${esc(x.status)}</span></a>`).join('')}` : ''}</div>`;
}

// Uitvoering (voorheen Projecten): taken en de tijdlijn met demoversies en feedback, op de dealpagina
function uitvoeringPaneel(ctx, d, p, u) {
  if (!p) return `<div class="paneel" id="uitvoering"><h2>Uitvoering</h2><p class="leeg" style="margin:0 0 10px">${d.status === 'open' ? 'Nog niet gestart. Wordt automatisch aangemaakt als de deal gewonnen is.' : 'Er zijn geen taken of tijdlijn bij deze deal.'}</p>
    <form method="post" action="/intern/deals/${d.id}/uitvoering"><button class="knop klein licht" type="submit">Taken en tijdlijn nu al starten</button> <span class="hulp">bijvoorbeeld voor een demo met feedbackrondes</span></form></div>`;
  const taken = u.taken.length ? u.taken.map((t) => `<div class="taak ${t.klaar ? 'klaar' : ''}">
    <form method="post" action="/intern/taken/${t.id}/vink"><button class="vink" type="submit" aria-label="Afvinken">${t.klaar ? '✓' : ''}</button></form>
    <span class="t">${esc(t.titel)}${t.eigenaar ? ` <small style="color:var(--zacht)">· ${esc(t.eigenaar)}</small>` : ''}</span>
    <form method="post" action="/intern/taken/${t.id}/verwijder"><button class="weg" type="submit" aria-label="Verwijderen">×</button></form></div>`).join('') : '<p class="leeg">Nog geen taken.</p>';
  return `<div class="paneel" id="uitvoering"><h2>Uitvoering <span class="label grijs" style="vertical-align:middle">${esc(p.status)}</span>${p.deadline ? ` <small style="color:var(--zacht);font-size:14px;font-weight:400">deadline ${dag(p.deadline)}</small>` : ''}</h2>
  <h3 style="font-size:15px;margin:4px 0 8px">Taken</h3>${taken}
  <form class="taakform" method="post" action="/intern/projecten/${p.id}/taak">
    <input type="text" name="titel" placeholder="Nieuwe taak…" required><select name="eigenaar_id" aria-label="Eigenaar">${eigenaarOpties(ctx, ctx.user.id)}</select><button class="knop klein" type="submit">Toevoegen</button></form>
  <p style="margin:10px 0 0"><a href="/intern/projecten/${p.id}/bewerken">Status en deadline wijzigen</a></p></div>
${u.tijdlijn}`;
}

function dealDetail(ctx, d, { contacten, documenten, notes, project, uitvoering, facturen = [], todos = [], vandaag, ok }) {
  const s = stapStatus(d, vandaag), open = d.status === 'open';
  const fasen = R.FASE_NAMEN.map((f, i) => { const nu = d.fase === f, voorbij = R.FASE_NAMEN.indexOf(d.fase) > i;
    return open && !nu ? `<form method="post" action="/intern/deals/${d.id}/fase"><input type="hidden" name="fase" value="${esc(f)}"><button type="submit" class="fase-knop ${voorbij ? 'voorbij' : ''}">${esc(f)}</button></form>` : `<span class="fase-knop ${nu ? 'nu' : 'voorbij'}">${esc(f)}</span>`; }).join('');
  const meld = { facturatie: 'Maandfactuur bijgewerkt.', opgeslagen: 'Opgeslagen.', stap: 'Volgende stap bijgewerkt.', gewonnen: 'Gewonnen! Het project staat klaar.', verloren: 'Deal op verloren gezet.', heropend: 'Deal is weer open.' }[ok];
  const contact = d.contact ? `<p style="margin:0 0 4px"><b>${esc(d.contact)}</b></p><p style="margin:0">${[d.contact_email ? `<a href="mailto:${esc(d.contact_email)}">${esc(d.contact_email)}</a>` : '', d.contact_tel ? `<a href="tel:${esc(d.contact_tel)}">${esc(d.contact_tel)}</a>` : ''].filter(Boolean).join(' · ')}</p>` : '<p class="leeg" style="margin:0">Geen contactpersoon gekozen.</p>';
  return `<div class="kop"><div><h1>${esc(d.titel)}</h1><a href="/intern/klanten/${d.relatie_id}" class="label">${esc(d.klant)}</a><span class="label ${d.status === 'gewonnen' ? 'groen' : d.status === 'verloren' ? 'grijs' : 'oranje'}">${esc(open ? d.fase : d.status)}</span>${bedrijfLabel(d.bedrijf)}
  <small style="color:var(--zacht)"> ${esc(waarde(d))} · kans ${R.kansVan(d)}%${d.verwacht ? ' · verwacht rond ' + dag(d.verwacht) : ''}${d.eigenaar ? ' · ' + esc(d.eigenaar) : ''}</small></div>
<div><a class="knop klein licht" href="/intern/deals/${d.id}/bewerken">Bewerken</a></div></div>
${meld ? `<div class="paneel" style="padding:12px 18px">${esc(meld)}</div>` : ''}
<div class="paneel fase-balk">${fasen}</div>
${d.status === 'gewonnen' ? factuurPaneel(d, facturen, vandaag) : ''}
${open ? `<div class="paneel"><h2>Volgende stap</h2><p class="dstap groot ${s.k}" style="margin:0 0 12px">${esc(s.t)}</p>
  <form class="stapform" method="post" action="/intern/deals/${d.id}/stap">
    <div><label for="stap">Nieuwe volgende stap</label><input type="text" id="stap" name="stap" required maxlength="200" placeholder="Wat is de volgende actie?"></div>
    <div><label for="stap_datum">Wanneer</label><input type="date" id="stap_datum" name="stap_datum" value="${esc(vandaag)}" required></div>
    <div><button class="knop klein" type="submit">${d.stap ? 'Vorige stap gedaan, deze plannen' : 'Plannen'}</button></div>
  </form>${d.stap ? '<p class="hulp" style="margin:8px 0 0">De vorige stap komt als notitie in de geschiedenis.</p>' : ''}</div>` : ''}
<div class="twee" style="align-items:start">
  <div>
    ${d.omschrijving ? `<div class="paneel"><h2>Omschrijving</h2><p style="margin:0;white-space:pre-wrap">${esc(d.omschrijving)}</p></div>` : ''}
    <div class="paneel"><h2>Contact</h2>${contact}${contacten.length > 1 ? `<p class="hulp" style="margin:8px 0 0">Meer contactpersonen op de <a href="/intern/klanten/${d.relatie_id}">klantpagina</a>.</p>` : ''}</div>
  </div>
  <div>
    <div class="paneel"><h2>Documenten van ${esc(d.klant)}</h2>${documenten.length ? documenten.map((x) => `<a class="item" href="/intern/documenten/${x.id}"><b>${esc(x.titel)}</b><span class="label ${x.status === 'ondertekend' ? 'groen' : x.status === 'verstuurd' ? 'oranje' : 'grijs'}">${esc(x.status)}</span><small>${esc(x.soortLabel)}</small></a>`).join('') : '<p class="leeg">Nog geen documenten.</p>'}
      <p style="margin:8px 0 0"><a href="/intern/documenten/nieuw?soort=offerte&klant=${encodeURIComponent(d.klant)}&deal=${d.id}">Offerte maken</a> · <a href="/intern/documenten/nieuw?klant=${encodeURIComponent(d.klant)}&deal=${d.id}">Ander document</a> · <a href="/intern/documenten">Prijsvoorstellen</a></p>
      ${open ? '<p class="hulp" style="margin:8px 0 0">Verstuur je een offerte of contract, dan schuift deze deal mee naar de goede fase. Tekent de klant, dan staat hij vanzelf op gewonnen en komt er een project.</p>' : ''}</div>
  </div>
</div>
${TDV.paneel(ctx, todos, { deal: d.id, terug: '/intern/deals/' + d.id, vandaag, naam: d.klant })}
${uitvoeringPaneel(ctx, d, project, uitvoering)}
${mailPaneel(d.relatie_id)}
<div class="paneel"><h2>Geschiedenis en notities</h2>${notities(`/intern/deals/${d.id}/notitie`, notes)}</div>
<div class="paneel" style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end">
  ${open ? `<form method="post" action="/intern/deals/${d.id}/gewonnen" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><button class="knop klein" type="submit">Gewonnen</button></form>
  <form method="post" action="/intern/deals/${d.id}/verloren" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><input type="text" name="reden" placeholder="Reden (bijv. te duur, andere partij)" maxlength="200" required style="min-width:240px"><button class="knop klein licht" type="submit">Verloren</button></form>`
    : `<form method="post" action="/intern/deals/${d.id}/heropen"><button class="knop klein licht" type="submit">Weer openzetten</button></form>`}
  <form method="post" action="/intern/deals/${d.id}/verwijder" onsubmit="return confirm('Deze deal en de notities verwijderen?')" style="margin-left:auto"><button class="knop klein licht" type="submit">Verwijderen</button></form>
</div>`;
}

module.exports = { salesPaneel, mailFragment, klantenLijst, klantForm, klantDetail, pijplijn, dealForm, dealDetail, stapStatus };
