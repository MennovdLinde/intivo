'use strict';
// Schermen voor de zakelijke mail in het platform.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const mime = require('./mime');

const tijd = (ms, uitgebreid) => {
  if (!ms) return '';
  const d = new Date(ms), nu = new Date(), zelfde = d.toDateString() === nu.toDateString();
  const o = { timeZone: 'Europe/Amsterdam' };
  if (uitgebreid) return d.toLocaleString('nl-NL', { ...o, dateStyle: 'full', timeStyle: 'short' });
  return zelfde ? d.toLocaleTimeString('nl-NL', { ...o, hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString('nl-NL', { ...o, day: 'numeric', month: 'short', year: d.getFullYear() === nu.getFullYear() ? undefined : 'numeric' });
};
const grootte = (n) => (n < 1024 ? n + ' B' : n < 1048576 ? Math.round(n / 1024) + ' KB' : (n / 1048576).toFixed(1).replace('.', ',') + ' MB');
const wie = (a) => (a && a[0] ? a[0].naam || a[0].adres : '(onbekend)');
const adresRegel = (lijst) => lijst.map((a) => esc(a.naam ? `${a.naam} <${a.adres}>` : a.adres)).join(', ');
const url = (pad, o) => pad + '?' + new URLSearchParams(Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== ''))).toString();
const meldingBlok = (t) => (t ? `<div class="paneel"><b>${esc(t)}</b></div>` : '');

function mapTabs(d) {
  return `<div class="mailtabs">${d.mappen.map((m) => `<a href="${esc(url('/intern/mail', { map: m.naam }))}" class="${m.naam === d.map ? 'actief' : ''}">${esc(m.titel)}</a>`).join('')}</div>`;
}
function lijst(ctx, d, { melding } = {}) {
  const uitgaand = d.map === d.rollen.verzonden || d.map === d.rollen.concepten;
  const rij = (r) => `<a class="mailrij ${r.gelezen ? '' : 'nieuw'}" href="${esc(url('/intern/mail/lees', { map: d.map, uid: r.uid }))}"><div class="mw">${esc(uitgaand ? 'Aan: ' + wie(r.aan) : wie(r.van))}${r.beantwoord ? ' <span title="Beantwoord">↩</span>' : ''}</div><div class="mo"><b>${esc(r.onderwerp || '(geen onderwerp)')}</b></div><div class="mt">${esc(tijd(r.ms))}</div></a>`;
  const nav = (p, t) => `<a class="knop klein licht" href="${esc(url('/intern/mail', { map: d.map, zoek: d.zoek, pagina: p }))}">${t}</a>`;
  return `<div class="kop"><h1>Mail</h1><div style="display:flex;gap:8px"><a class="knop klein licht" href="/intern/mail/adresboek">Adresboek</a><a class="knop klein" href="/intern/mail/nieuw">+ Nieuwe mail</a></div></div>
${meldingBlok(melding)}
${mapTabs(d)}
<form class="mailzoek" method="get" action="/intern/mail"><input type="hidden" name="map" value="${esc(d.map)}"><input type="search" name="zoek" value="${esc(d.zoek)}" placeholder="Zoek op afzender of onderwerp" autocomplete="off"><button class="knop klein licht" type="submit">Zoeken</button></form>
<div class="maillijst">${d.rijen.length ? d.rijen.map(rij).join('') : `<p class="leeg" style="padding:16px">${d.zoek ? 'Niets gevonden.' : 'Geen mails in deze map.'}</p>`}</div>
<div class="mailpag">${d.pagina > 1 ? nav(d.pagina - 1, '‹ Nieuwere') : '<span></span>'}<small>${d.totaal} ${d.totaal === 1 ? 'mail' : 'mails'} · pagina ${d.pagina} van ${d.paginas}</small>${d.pagina < d.paginas ? nav(d.pagina + 1, 'Oudere ›') : '<span></span>'}</div>`;
}

const linkify = (t) => esc(t).replace(/(https?:\/\/[^\s<]+[^\s<.,;:!?)])/g, '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>');
function lezen(ctx, d, { beeld } = {}) {
  const b = d.bericht, k = { map: d.map, uid: d.uid };
  const knop = (soort, t) => `<a class="knop klein licht" href="${esc(url('/intern/mail/nieuw', { ...k, soort }))}">${t}</a>`;
  const post = (wat, t, bevestig) => `<form method="post" action="/intern/mail/actie" style="display:inline"${bevestig ? ` onsubmit="return confirm('${bevestig}')"` : ''}><input type="hidden" name="map" value="${esc(d.map)}"><input type="hidden" name="uid" value="${d.uid}"><input type="hidden" name="wat" value="${wat}"><button class="knop klein licht" type="submit">${t}</button></form>`;
  const bijlagen = b.bijlagen.filter((x) => !(x.cid && x.inline && /^image\//.test(x.type)));
  const inhoud = b.html
    ? `<iframe class="mailframe" sandbox="allow-popups allow-popups-to-escape-sandbox" referrerpolicy="no-referrer" src="${esc(url('/intern/mail/html', { ...k, beeld: beeld ? '1' : '' }))}" title="Inhoud van de mail"></iframe>${beeld ? '' : `<p class="note" style="margin:8px 0 0">Afbeeldingen van buiten zijn geblokkeerd (voorkomt dat de afzender ziet dat je de mail las). <a href="${esc(url('/intern/mail/lees', { ...k, beeld: '1' }))}">Afbeeldingen tonen</a></p>`}`
    : `<div class="mailtekst">${linkify(b.tekst || '(leeg bericht)')}</div>`;
  return `<div class="kop"><div><a class="back" href="${esc(url('/intern/mail', { map: d.map }))}" style="font-weight:700;text-decoration:none">‹ Terug naar de lijst</a></div></div>
<div class="paneel">
  <h2 style="margin-top:0">${esc(b.onderwerp || '(geen onderwerp)')}</h2>
  <p style="margin:0 0 4px"><b>Van:</b> ${adresRegel(b.van)}</p>
  <p style="margin:0 0 4px"><b>Aan:</b> ${adresRegel(b.aan)}</p>
  ${b.cc.length ? `<p style="margin:0 0 4px"><b>Cc:</b> ${adresRegel(b.cc)}</p>` : ''}
  <p style="margin:0 0 12px"><small>${esc(tijd(Date.parse(b.datum), true))}</small></p>
  <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px">${d.map === d.rollen.concepten ? `<a class="knop klein" href="${esc(url('/intern/mail/nieuw', { soort: 'concept', uid: d.uid }))}">Verder bewerken</a>` : `${knop('antwoord', 'Beantwoorden')}${knop('allen', 'Allen beantwoorden')}`}${knop('doorsturen', 'Doorsturen')}${post('ongelezen', 'Markeer als ongelezen')}${d.rollen.spam && d.map !== d.rollen.spam ? post('spam', 'Spam') : ''}${post('verwijder', 'Verwijderen', d.map === d.rollen.prullenbak ? 'Deze mail definitief verwijderen? Dit kan niet ongedaan worden.' : '')}</div>
  ${bijlagen.length ? `<div style="margin-bottom:14px">${bijlagen.map((x) => `<a class="label grijs" style="font-size:13px;padding:5px 12px;text-decoration:none" href="${esc(url('/intern/mail/bijlage', { ...k, n: x.n }))}">📎 ${esc(x.naam)} (${grootte(x.grootte)})</a>`).join(' ')}</div>` : ''}
  ${inhoud}
</div>`;
}

function opstellen(ctx, v, { fout, handtekening, voorbeelden, adresboek: ab = [], pdfOk = true } = {}) {
  return `<div class="kop"><h1>${v.conceptUid ? 'Concept' : v.soort === 'doorsturen' ? 'Doorsturen' : v.antwoordUid ? 'Beantwoorden' : 'Nieuwe mail'}</h1></div>
${meldingBlok(fout)}
<form class="paneel rij" method="post" action="/intern/mail/verstuur" enctype="multipart/form-data">
  <p style="margin:0"><small>Afzender: <b>${esc(ctx.mailNaam)} (Intivo)</b> &lt;info@intivo.nl&gt;</small></p>
  <div><label for="aan">Aan</label><input type="text" id="aan" name="aan" value="${esc(v.aan)}" placeholder="naam@bedrijf.nl" autocomplete="off" required ${v.aan ? '' : 'autofocus'}></div>
  <div><label for="cc">Cc (optioneel)</label><input type="text" id="cc" name="cc" value="${esc(v.cc)}" autocomplete="off"></div>
  ${adresKiezer(ab)}
  <div><label for="onderwerp">Onderwerp</label><input type="text" id="onderwerp" name="onderwerp" value="${esc(v.onderwerp)}" maxlength="300"></div>
  <div><label for="tekst">Bericht</label><textarea id="tekst" name="tekst" rows="14" ${v.aan ? 'autofocus' : ''}>${esc(v.tekst || `\n\n${handtekening}`)}</textarea></div>
  ${v.pdfs && v.pdfs.length ? `<div><label>Als pdf meesturen</label>${v.pdfs.map((p) => `<label style="display:flex;gap:8px;align-items:center;font-weight:400;margin:4px 0"><input type="checkbox" name="pdf_${p.id}" value="1" ${p.aan ? 'checked' : ''} style="width:auto"> ${esc(p.titel)}.pdf ${p.link ? '<span class="label groen">met knop om te tekenen</span>' : `<span class="label grijs">geen knop</span> <a href="/intern/documenten/${p.id}" style="font-size:13px">eerst ondertekenen en link maken</a>`}</label>`).join('')}<p class="note" style="margin:4px 0 0">Een knop "bekijken en ondertekenen" kan alleen bij een document dat Intivo al heeft ondertekend en waarvoor een ondertekenlink is gemaakt. De regel met de link in je bericht wordt in de mail een knop; haal die regel weg als je de knop niet wilt.</p>${pdfOk ? '<p class="note" style="margin:4px 0 0">De pdf wordt bij het versturen gemaakt van de actuele versie van het document.</p>' : '<p class="note" style="margin:4px 0 0"><b>Let op:</b> op de server is nog geen Chrome voor pdf\'s geïnstalleerd (zie README, "Pdf als bijlage"). Versturen met een pdf lukt dan niet.</p>'}</div>` : ''}
  <div><label for="bijlage">${v.pdfs && v.pdfs.length ? 'Andere bijlagen' : 'Bijlagen'} (samen maximaal 15 MB)</label><input type="file" id="bijlage" name="bijlage" multiple></div>
  ${v.soort === 'doorsturen' ? '<p class="note" style="margin:0">Bijlagen van de oorspronkelijke mail worden niet meegestuurd. Voeg ze zo nodig opnieuw toe.</p>' : ''}
  <input type="hidden" name="inreplyto" value="${esc(v.inReplyTo)}"><input type="hidden" name="references" value="${esc(v.references)}"><input type="hidden" name="antwoord_map" value="${esc(v.antwoordMap)}"><input type="hidden" name="antwoord_uid" value="${esc(v.antwoordUid)}"><input type="hidden" name="doc" value="${esc(v.doc || '')}">
  <p class="note" style="margin:0">Onder elk bericht komt automatisch de standaard disclaimer (in het klein).</p>
  ${v.conceptBijlagen && v.conceptBijlagen.length ? `<div><label>Bijlagen uit het concept (gaan mee)</label>${v.conceptBijlagen.map((b) => `<span class="label grijs" style="font-size:13px;padding:5px 12px">📎 ${esc(b.naam)}</span>`).join(' ')}</div>` : ''}
  <input type="hidden" name="concept_uid" value="${esc(v.conceptUid || '')}">
  <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><button class="knop" type="submit">Versturen</button> <button class="knop licht" type="submit" name="actie" value="concept" formnovalidate title="Bewaart de mail in Concepten, met bijlagen. Je kunt hem later verder schrijven en versturen.">Opslaan als concept</button> <a class="knop licht" href="${v.doc ? '/intern/documenten/' + esc(v.doc) : '/intern/mail'}">Annuleren</a></div>
<input type="hidden" name="stijl" id="stijlveld" value="${esc(v.stijl || 'kop')}"></form>${voorbeelden ? `<div class="paneel"><h2 style="margin-top:0">Kies de opmaak</h2><p class="note" style="margin:0 0 12px">Klik op het voorbeeld dat je wilt gebruiken. Je keuze wordt onthouden voor je volgende mails. De voorbeelden passen zich aan terwijl je typt; er wordt pas iets verstuurd als je op Versturen klikt.</p>
<div class="mailstijlen">${[['kop', 'Logo bovenin', 'Donkere balk met het logo boven de mail'], ['handtekening', 'Handtekening met logo', 'Rustige mail, onderaan je naam met het logo']].map(([k, t, u]) => `<button type="button" class="mailstijl${(v.stijl || 'kop') === k ? ' gekozen' : ''}" data-stijl="${k}" aria-pressed="${(v.stijl || 'kop') === k}"><span class="mailstijl-kop"><b>${t}</b><small>${u}</small><span class="mailstijl-vink">Gekozen</span></span><iframe title="Voorbeeld: ${t}" sandbox="" tabindex="-1" srcdoc="${esc(voorbeelden[k] || '')}"></iframe></button>`).join('')}</div></div>
<style>.mailstijlen{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:14px}.mailstijl{display:block;text-align:left;padding:0;border:2px solid #dfe5f5;border-radius:12px;background:#fff;cursor:pointer;overflow:hidden;font:inherit;color:inherit}.mailstijl:hover{border-color:#9db0e8}.mailstijl.gekozen{border-color:#0034FD;box-shadow:0 0 0 3px rgba(0,52,253,.12)}.mailstijl-kop{display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;padding:10px 14px;border-bottom:1px solid #eef1f8}.mailstijl-kop small{color:#5d6a8c;flex:1 1 100%}.mailstijl-vink{display:none;margin-left:auto;background:#0034FD;color:#fff;border-radius:999px;padding:2px 10px;font-size:12px;font-weight:700}.mailstijl.gekozen .mailstijl-vink{display:inline-block}.mailstijl iframe{display:block;width:100%;height:600px;border:0;pointer-events:none;background:#f2f4f9}</style>
<script>(function(){var t=document.getElementById('tekst'),veld=document.getElementById('stijlveld'),k=document.querySelectorAll('.mailstijl'),tm;
k.forEach(function(b){b.addEventListener('click',function(){veld.value=b.dataset.stijl;k.forEach(function(x){var aan=x===b;x.classList.toggle('gekozen',aan);x.setAttribute('aria-pressed',aan)})})});
if(t)t.addEventListener('input',function(){clearTimeout(tm);tm=setTimeout(function(){fetch('/intern/mail/voorbeeld',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({tekst:t.value,doc:(document.querySelector('input[name=doc]')||{}).value||''})}).then(function(r){return r.ok?r.json():null}).then(function(h){if(h)k.forEach(function(b){if(h[b.dataset.stijl])b.querySelector('iframe').srcdoc=h[b.dataset.stijl]})})},400)})})()</script>` : ''}`;
}

// ---- Adresboek: klanten en contactpersonen uit Klanten
const perKlant = (ab) => { const m = new Map(); for (const a of ab) { if (!m.has(a.relatie_id)) m.set(a.relatie_id, { id: a.relatie_id, klant: a.klant, soort: a.soort, adressen: [] }); m.get(a.relatie_id).adressen.push(a); } return [...m.values()]; };
const zoekTekst = (a) => esc([a.klant, a.naam, a.functie, a.email].join(' ').toLowerCase());
// Bij het opstellen: suggesties tijdens het typen in Aan en Cc, en het hele adresboek om uit te kiezen
function adresKiezer(ab) {
  if (!ab.length) return '<p class="note" style="margin:0">Het adresboek is nog leeg. Zet e-mailadressen bij de contactpersonen in <a href="/intern/klanten">Klanten</a>.</p>';
  const json = JSON.stringify(ab.map((a) => ({ k: a.klant, n: a.naam, f: a.functie, e: a.email }))).replace(/</g, '\\u003c');
  return `<details class="adresboek"><summary>📇 Adresboek (${ab.length})</summary>
  <input type="search" class="ab-zoek" placeholder="Zoek op klant, naam of e-mail" autocomplete="off" aria-label="Zoek in het adresboek">
  <div class="ab-lijst">${perKlant(ab).map((g) => `<div class="ab-groep"><b>${esc(g.klant)}</b>${g.adressen.map((a) => `<div class="ab-rij" data-zoek="${zoekTekst(a)}"><span>${a.naam ? esc(a.naam) + ' · ' : ''}<small>${esc(a.email)}${a.functie ? ' · ' + esc(a.functie) : ''}</small></span><span><button type="button" class="knop klein" data-voeg="aan" data-e="${esc(a.email)}">Aan</button> <button type="button" class="knop klein licht" data-voeg="cc" data-e="${esc(a.email)}">Cc</button></span></div>`).join('')}</div>`).join('')}</div></details>
<script>(function(){var AB=${json};
function voeg(veld,e){var v=veld.value.replace(/[\\s,;]+$/,'');var al=v.toLowerCase().split(/[,;]/).map(function(x){return x.trim()});if(al.indexOf(e.toLowerCase())<0)veld.value=(v?v+', ':'')+e;veld.dispatchEvent(new Event('input'))}
document.querySelectorAll('.adresboek [data-voeg]').forEach(function(b){b.addEventListener('click',function(){voeg(document.getElementById(b.dataset.voeg),b.dataset.e);b.textContent='✓';setTimeout(function(){b.textContent=b.dataset.voeg==='aan'?'Aan':'Cc'},900)})});
var z=document.querySelector('.ab-zoek');z.addEventListener('input',function(){var t=z.value.trim().toLowerCase();document.querySelectorAll('.ab-rij').forEach(function(r){r.hidden=t&&r.dataset.zoek.indexOf(t)<0});document.querySelectorAll('.ab-groep').forEach(function(g){g.hidden=!g.querySelector('.ab-rij:not([hidden])')})});
['aan','cc'].forEach(function(id){var veld=document.getElementById(id);if(!veld)return;var lijst=document.createElement('div');lijst.className='ab-sugg';lijst.hidden=true;veld.parentNode.style.position='relative';veld.parentNode.appendChild(lijst);var keus=-1,hits=[];
function toon(){var delen=veld.value.split(/[,;]/),t=delen[delen.length-1].trim().toLowerCase();keus=-1;hits=t?AB.filter(function(a){return (a.k+' '+a.n+' '+a.e).toLowerCase().indexOf(t)>=0}).slice(0,8):[];lijst.innerHTML=hits.map(function(a,i){return '<button type="button" data-i="'+i+'"><b></b><small></small></button>'}).join('');lijst.querySelectorAll('button').forEach(function(b,i){var a=hits[i];b.querySelector('b').textContent=a.n||a.k;b.querySelector('small').textContent=(a.n?a.k+' · ':'')+a.e;b.addEventListener('mousedown',function(ev){ev.preventDefault();kies(i)})});lijst.hidden=!hits.length}
function kies(i){var delen=veld.value.split(/[,;]/);delen.pop();var rest=delen.map(function(x){return x.trim()}).filter(Boolean);rest.push(hits[i].e);veld.value=rest.join(', ')+', ';lijst.hidden=true;veld.focus()}
function markeer(){lijst.querySelectorAll('button').forEach(function(b,i){b.classList.toggle('actief',i===keus)})}
veld.addEventListener('input',toon);veld.addEventListener('blur',function(){setTimeout(function(){lijst.hidden=true},150)});
veld.addEventListener('keydown',function(e){if(lijst.hidden)return;if(e.key==='ArrowDown'){keus=Math.min(keus+1,hits.length-1);markeer();e.preventDefault()}else if(e.key==='ArrowUp'){keus=Math.max(keus-1,0);markeer();e.preventDefault()}else if(e.key==='Enter'&&keus>=0){kies(keus);e.preventDefault()}else if(e.key==='Escape'){lijst.hidden=true}})});
})();</script>`;
}
// Losse pagina met alle adressen per klant
function adresboek(ctx, ab) {
  const groepen = perKlant(ab);
  return `<div class="kop"><div><a class="back" href="/intern/mail" style="font-weight:700;text-decoration:none">‹ Terug naar de mail</a><h1>Adresboek</h1><p class="hulp" style="margin:0">De e-mailadressen van klanten en contactpersonen uit <a href="/intern/klanten">Klanten</a>. Een adres toevoegen of wijzigen doe je bij de klant.</p></div></div>
<form class="mailzoek" onsubmit="return false"><input type="search" class="ab-zoek" placeholder="Zoek op klant, naam of e-mail" autocomplete="off" aria-label="Zoek in het adresboek" autofocus></form>
${groepen.length ? `<div class="ab-kaarten">${groepen.map((g) => `<div class="paneel ab-groep"><h2><a href="/intern/klanten/${g.id}">${esc(g.klant)}</a> <span class="label grijs">${esc(g.soort)}</span></h2>
${g.adressen.map((a) => `<div class="ab-rij" data-zoek="${zoekTekst(a)}"><span>${a.naam ? `<b>${esc(a.naam)}</b>${a.hoofd ? ' <span class="label">hoofdcontact</span>' : ''}<br>` : ''}<small>${esc(a.email)}${a.functie ? ' · ' + esc(a.functie) : ''}</small></span><a class="knop klein" href="${esc(url('/intern/mail/nieuw', { aan: a.email }))}">Mail</a></div>`).join('')}</div>`).join('')}</div>`
    : '<div class="paneel"><p class="leeg" style="margin:0">Nog geen adressen. Zet e-mailadressen bij de contactpersonen in <a href="/intern/klanten">Klanten</a>.</p></div>'}
<script>(function(){var z=document.querySelector('.ab-zoek');z.addEventListener('input',function(){var t=z.value.trim().toLowerCase();document.querySelectorAll('.ab-rij').forEach(function(r){r.hidden=t&&r.dataset.zoek.indexOf(t)<0});document.querySelectorAll('.ab-groep').forEach(function(g){g.hidden=!g.querySelector('.ab-rij:not([hidden])')})})})();</script>`;
}

function probleem(ctx, tekst) {
  return `<div class="kop"><h1>Mail</h1></div><div class="paneel"><b>De mail kon niet worden geladen.</b><p style="margin:8px 0 0">${esc(tekst)}</p><p style="margin:8px 0 0"><a href="/intern/mail">Opnieuw proberen</a></p></div>`;
}

module.exports = { lijst, lezen, opstellen, probleem, adresboek };
