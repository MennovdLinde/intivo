'use strict';
// Weergave van de tijdlijn op de projectpagina en het formulier om een regel te wijzigen.
const T = require('./tijdlijn');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const KLEUR = { demo: 'tlj-demo', feedback: 'tlj-feedback', verwerkt: 'tlj-verwerkt', offerte: 'tlj-offerte', mijlpaal: 'tlj-mijlpaal', notitie: 'tlj-notitie' };
const SOORT_KORT = { demo: 'Demo', feedback: 'Feedback', verwerkt: 'Verwerkt', offerte: 'Voorstel', mijlpaal: 'Afspraak', notitie: 'Notitie' };

const soortOpties = (gekozen) => Object.entries(T.SOORTEN).map(([k, n]) => `<option value="${k}" ${k === gekozen ? 'selected' : ''}>${esc(n)}</option>`).join('');
const demoOpties = (demos, gekozen) => `<option value="">Geen demo</option>` + demos.map((d) => `<option value="${esc(d.sleutel)}" ${d.sleutel === gekozen ? 'selected' : ''}>${esc(d.naam)}</option>`).join('');

function regelFormVelden(r, demos) {
  return `<div class="twee"><div><label for="tl_soort">Soort</label><select id="tl_soort" name="soort">${soortOpties(r ? r.soort : 'mijlpaal')}</select></div>
    <div><label for="tl_datum">Datum</label><input type="date" id="tl_datum" name="datum" value="${esc(r ? r.datum : T.vandaag())}" required></div></div>
  <div><label for="tl_titel">Titel</label><input type="text" id="tl_titel" name="titel" value="${esc(r?.titel)}" maxlength="200" required></div>
  <div><label for="tl_tekst">Toelichting (optioneel)</label><textarea id="tl_tekst" name="tekst" rows="3">${esc(r?.tekst)}</textarea></div>
  <div class="twee"><div><label for="tl_versie">Versienummer (optioneel)</label><input type="text" id="tl_versie" name="versie" inputmode="numeric" value="${esc(r && r.versie ? r.versie : '')}" placeholder="leeg = automatisch bij een demoversie"></div>
    <div><label for="tl_demo">Hoort bij demo (voor versienummers)</label><select id="tl_demo" name="demo">${demoOpties(demos, r?.demo)}</select></div></div>`;
}

function tijdlijnPaneel(ctx, p, lijstAlles, opt) {
  const { filter, volgorde, demos, alleDemos } = opt;
  const basis = `/intern/projecten/${p.id}`;
  const link = (f, v) => `${basis}?${f ? 'tl=' + f : ''}${f && v ? '&' : ''}${v ? 'volg=' + v : ''}#tijdlijn`.replace('?#', '#');
  const tel = {};
  for (const r of lijstAlles) tel[r.soort] = (tel[r.soort] || 0) + 1;
  const zichtbaar = lijstAlles.filter((r) => !filter || r.soort === filter).sort((a, b) => (a.datum === b.datum ? (a.versie || 0) - (b.versie || 0) || String(a.id).localeCompare(String(b.id), 'nl', { numeric: true }) : a.datum < b.datum ? -1 : 1));
  if (volgorde !== 'oud') zichtbaar.reverse();
  const chip = (f, tekst, n) => `<a class="tlj-chip ${((filter || '') === f) ? 'aan' : ''}" href="${link(f, volgorde === 'oud' ? 'oud' : '')}">${esc(tekst)}${n !== undefined ? ` <span>${n}</span>` : ''}</a>`;
  const filters = chip('', 'Alles', lijstAlles.length) + Object.keys(T.SOORTEN).filter((k) => tel[k]).map((k) => chip(k, SOORT_KORT[k], tel[k])).join('');
  const rij = (r) => `<li class="tlj-rij ${KLEUR[r.soort]}" id="tlj-${esc(r.id)}"><span class="tlj-punt" aria-hidden="true"></span>
    <div class="tlj-inhoud"><div class="tlj-kop"><span class="tlj-datum">${esc(T.nlDatum(r.datum))}</span><span class="tlj-soort">${esc(SOORT_KORT[r.soort])}</span>${r.versie ? `<span class="tlj-versie">v${r.versie}</span>` : ''}${r.auto ? '<span class="tlj-auto">automatisch</span>' : ''}</div>
      <b class="tlj-titel">${esc(r.titel)}</b>${r.tekst ? `<p class="tlj-tekst">${esc(r.tekst)}</p>` : ''}
      <div class="tlj-voet">${r.bron ? `<small>${esc(r.bron)}</small>` : ''}${r.auto ? '' : `<a href="/intern/tijdlijn/${r.id}/bewerken">Wijzig</a>`}</div></div></li>`;
  const omschakel = volgorde === 'oud' ? `<a class="tlj-chip" href="${link(filter, '')}">Nieuwste bovenaan</a>` : `<a class="tlj-chip" href="${link(filter, 'oud')}">Oudste bovenaan</a>`;
  const koppelHtml = alleDemos.length ? `<details class="tl-uitklap"><summary>Gekoppelde demo's${demos.length ? ` (${demos.length})` : ''}</summary>
    <form method="post" action="${basis}/koppeling" class="rij"><p class="hulp" style="margin-top:0">De feedback bij de gekoppelde demo's komt hier vanzelf als feedbackronde (per dag) en als "verwerkt" (zodra reacties op afgehandeld staan). Een demo hoort bij één project.</p>
    ${alleDemos.map((d) => `<label class="tl-vink"><input type="checkbox" name="d_${esc(d.sleutel)}" value="1" ${d.projectId === p.id ? 'checked' : ''}> ${esc(d.naam)}${d.projectId && d.projectId !== p.id ? ` <small>(nu bij ${esc(d.projectNaam)})</small>` : ''}</label>`).join('')}
    <div><button class="knop klein" type="submit">Koppeling opslaan</button></div></form></details>` : '';
  const sam = T.samenvatting(lijstAlles);
  return `<div class="paneel" id="tijdlijn"><h2>Tijdlijn</h2>
  <p class="tlj-sam">${sam ? esc(sam) : 'Nog geen regels. Voeg hieronder de eerste toe.'}</p>
  ${lijstAlles.length ? `<div class="tlj-filters">${filters}${omschakel}</div>` : ''}
  ${zichtbaar.length ? `<ol class="tlj">${zichtbaar.map(rij).join('')}</ol>` : (lijstAlles.length ? '<p class="leeg">Geen regels van deze soort.</p>' : '')}
  <details class="tl-uitklap"><summary>+ Regel toevoegen</summary>
    <form method="post" action="${basis}/tijdlijn" class="rij">${regelFormVelden(null, demos.map((s) => alleDemos.find((d) => d.sleutel === s) || { sleutel: s, naam: s }))}
    <div><button class="knop klein" type="submit">Toevoegen</button></div></form></details>
  ${koppelHtml}</div>`;
}

function tijdlijnForm(ctx, r, p, demos) {
  return `<div class="kop"><h1>Tijdlijnregel wijzigen</h1></div>
<form class="paneel rij" method="post" action="/intern/tijdlijn/${r.id}/bewerken">
  <p class="hulp" style="margin:0">Project: <a href="/intern/projecten/${p.id}#tijdlijn">${esc(p.naam)}</a>${r.bron ? ` · bron: ${esc(r.bron)}` : ''}</p>
  ${regelFormVelden(r, demos)}
  <div><button class="knop" type="submit">Opslaan</button> <a class="knop licht" href="/intern/projecten/${p.id}#tijdlijn">Annuleren</a></div>
</form>
<div class="paneel"><form method="post" action="/intern/tijdlijn/${r.id}/verwijder" onsubmit="return confirm('Deze regel verwijderen uit de tijdlijn?')"><button class="knop klein licht" type="submit">Regel verwijderen</button></form></div>`;
}

module.exports = { tijdlijnPaneel, tijdlijnForm };
