'use strict';
// Schermen voor de To-do: de lijst, een punt bewerken, het blok bij klant en deal, en de punten bij afspraken.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const kortDag = (d) => new Date(d + 'T12:00:00').toLocaleDateString('nl-NL', { weekday: 'short', day: 'numeric', month: 'short' });

const terugVeld = (terug) => (terug ? `<input type="hidden" name="terug" value="${esc(terug)}">` : '');
function datumLabel(datum, vandaag) {
  if (!datum) return '';
  const k = datum < vandaag ? 'rood' : datum === vandaag ? 'oranje' : 'grijs';
  return `<span class="label ${k}">${datum < vandaag ? 'Was ' + esc(kortDag(datum)) : datum === vandaag ? 'Vandaag' : esc(kortDag(datum))}</span>`;
}

// Eén punt: rondje om af te vinken, tekst (klik = bewerken), klant, datum en voor wie
function item(ctx, t, { vandaag, terug, klant = true } = {}) {
  const wie = t.voor_id === ctx.user.id ? '' : t.voor || 'Samen';
  return `<div class="taak todo ${t.klaar ? 'klaar' : ''}">
    <form method="post" action="/intern/todo/${t.id}/vink">${terugVeld(terug)}<button class="vink" type="submit" aria-label="${t.klaar ? 'Weer openzetten' : 'Afvinken'}">${t.klaar ? '✓' : ''}</button></form>
    <span class="t"><a class="todo-tekst" href="/intern/todo/${t.id}${terug ? '?terug=' + encodeURIComponent(terug) : ''}">${esc(t.tekst)}</a>
      <span class="todo-meta">${klant && t.klant ? `<a class="label" href="${t.deal_id ? '/intern/deals/' + t.deal_id : '/intern/klanten/' + t.relatie_id}">${esc(t.klant)}</a>` : ''}${t.klaar ? '' : datumLabel(t.datum, vandaag)}${wie ? `<span class="label grijs">${esc(wie)}</span>` : ''}</span></span>
    <form method="post" action="/intern/todo/${t.id}/verwijder" onsubmit="return confirm('Dit punt verwijderen?')">${terugVeld(terug)}<button class="weg" type="submit" aria-label="Verwijderen">×</button></form></div>`;
}

const voorOpties = (ctx, gekozen) => `<option value="${ctx.user.id}" ${gekozen === ctx.user.id ? 'selected' : ''}>Mij</option><option value="" ${gekozen == null ? 'selected' : ''}>Samen</option>`
  + ctx.gebruikers.filter((u) => u.id !== ctx.user.id).map((u) => `<option value="${u.id}" ${gekozen === u.id ? 'selected' : ''}>${esc(u.naam)}</option>`).join('');

// Snel invoeren: enter = opslaan, shift+enter = nieuwe regel; een geplakte lijst wordt per regel een punt
function snelForm(ctx, { klanten = [], relatie = null, deal = null, terug = '', focus = false } = {}) {
  return `<form class="todo-snel" method="post" action="/intern/todo">${terugVeld(terug)}${deal ? `<input type="hidden" name="deal_id" value="${deal}">` : ''}${relatie ? `<input type="hidden" name="relatie_id" value="${relatie}">` : ''}
  <textarea name="tekst" rows="1" required placeholder="Nieuw punt…" ${focus ? 'autofocus' : ''}></textarea>
  <div class="todo-opties">
    <label>Voor <select name="voor_id">${voorOpties(ctx, ctx.user.id)}</select></label>
    <label>Datum <input type="date" name="datum"></label>
    ${relatie || deal ? '' : `<label>Klant <input type="text" name="klant" list="todo-klanten" autocomplete="off" placeholder="Optioneel"></label><datalist id="todo-klanten">${klanten.map((k) => `<option value="${esc(k)}">`).join('')}</datalist>`}
    <button class="knop klein" type="submit">Toevoegen</button>
  </div></form>
<script>document.querySelectorAll('.todo-snel textarea').forEach(function(t){function hoog(){t.style.height='auto';t.style.height=t.scrollHeight+2+'px'}t.addEventListener('input',hoog);t.addEventListener('keydown',function(e){if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&t.value.trim()){e.preventDefault();t.form.requestSubmit()}})})</script>`;
}

function pagina(ctx, { open, gedaan, taken, toon, klanten, vandaag, focus }) {
  const terug = '/intern/todo' + (toon === 'alle' ? '?toon=alle' : '');
  const groepen = [['Te laat', open.filter((t) => t.datum && t.datum < vandaag)], ['Vandaag', open.filter((t) => t.datum === vandaag)], ['Gepland', open.filter((t) => t.datum > vandaag)], ['Zonder datum', open.filter((t) => !t.datum)]].filter((g) => g[1].length);
  return `<div class="kop"><div><h1>To-do</h1><p class="hulp" style="margin:0">Losse punten om af te vinken. Plak je een lijstje, dan wordt elke regel een eigen punt. Met een klant erbij staan ze ook bij die klant, de deal en afspraken met die klant.</p></div>
<div class="schakel"><a href="/intern/todo" class="${toon === 'alle' ? '' : 'actief'}">Voor mij</a><a href="/intern/todo?toon=alle" class="${toon === 'alle' ? 'actief' : ''}">Alles</a></div></div>
<div class="paneel">${snelForm(ctx, { klanten, terug, focus })}</div>
${groepen.length ? groepen.map(([naam, rijen]) => `<div class="paneel"><h2>${naam} <span class="teller grijs">${rijen.length}</span></h2>${rijen.map((t) => item(ctx, t, { vandaag, terug })).join('')}</div>`).join('') : '<div class="paneel"><p class="leeg" style="margin:0">Niets open. Fijn.</p></div>'}
${taken.length ? `<div class="paneel"><h2>Taken bij deals</h2>${taken.map((t) => `<div class="taak"><form method="post" action="/intern/taken/${t.id}/vink">${terugVeld(terug)}<button class="vink" type="submit" aria-label="Afvinken"></button></form>
  <span class="t">${esc(t.titel)}<span class="todo-meta"><a class="label" href="${t.deal_id ? '/intern/deals/' + t.deal_id + '#uitvoering' : '/intern/projecten/' + t.project_id}">${esc(t.project)}</a>${toon === 'alle' && t.eigenaar ? `<span class="label grijs">${esc(t.eigenaar)}</span>` : ''}</span></span></div>`).join('')}</div>` : ''}
${gedaan.length ? `<details class="paneel"><summary><b>Gedaan</b> <span class="hulp">(laatste ${gedaan.length})</span></summary>${gedaan.map((t) => item(ctx, t, { vandaag, terug })).join('')}</details>` : ''}`;
}

function form(ctx, t, { klanten, terug }) {
  return `<div class="kop"><h1>Punt bewerken</h1></div>
<form class="paneel rij" method="post" action="/intern/todo/${t.id}">${terugVeld(terug)}
  <div><label for="tekst">Wat</label><textarea id="tekst" name="tekst" required maxlength="300">${esc(t.tekst)}</textarea></div>
  <div class="twee">
    <div><label for="voor_id">Voor</label><select id="voor_id" name="voor_id">${voorOpties(ctx, t.voor_id)}</select></div>
    <div><label for="datum">Datum</label><input type="date" id="datum" name="datum" value="${esc(t.datum)}"></div>
  </div>
  <div><label for="klant">Klant</label><input type="text" id="klant" name="klant" value="${esc(t.klant)}" list="todo-klanten" autocomplete="off" placeholder="Optioneel"><datalist id="todo-klanten">${klanten.map((k) => `<option value="${esc(k)}">`).join('')}</datalist>
    ${t.deal ? `<p class="hulp" style="margin:6px 0 0">Hoort bij de deal <a href="/intern/deals/${t.deal_id}">${esc(t.deal)}</a>.</p>` : ''}</div>
  <p class="hulp" style="margin:0">Toegevoegd door ${esc(t.door || 'onbekend')} op ${esc(new Date(t.aangemaakt).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', timeZone: 'Europe/Amsterdam' }))}${t.klaar && t.klaar_op ? ', afgevinkt op ' + esc(new Date(t.klaar_op).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', timeZone: 'Europe/Amsterdam' })) : ''}.</p>
  <div><button class="knop" type="submit">Opslaan</button> <a class="knop licht" href="${esc(terug || '/intern/todo')}">Annuleren</a></div>
</form>`;
}

// Blok op de klant- en dealpagina
function paneel(ctx, todos, { relatie, deal, terug, vandaag, naam }) {
  return `<div class="paneel" id="todo"><h2>To-do${naam ? ' voor ' + esc(naam) : ''}${todos.length ? ` <span class="teller grijs">${todos.length}</span>` : ''}</h2>
${todos.length ? todos.map((t) => item(ctx, t, { vandaag, terug: terug + '#todo', klant: false })).join('') : '<p class="leeg" style="margin:0 0 10px">Geen open punten. Iets om te bespreken of te regelen? Zet het hier.</p>'}
<div style="margin-top:10px">${snelForm(ctx, { relatie, deal, terug: terug + '#todo' })}</div></div>`;
}

// Onder een afspraak in de agenda: de open punten van de klant die erin genoemd wordt
const bijAfspraak = (klanten) => klanten.map((k) => `<div class="todo-bij"><small>Te bespreken met <a href="/intern/klanten/${k.id}#todo">${esc(k.naam)}</a>:</small><ul>${k.punten.slice(0, 8).map((p) => `<li>${esc(p.tekst)}</li>`).join('')}${k.punten.length > 8 ? `<li><a href="/intern/klanten/${k.id}#todo">en nog ${k.punten.length - 8}</a></li>` : ''}</ul></div>`).join('');

module.exports = { item, snelForm, pagina, form, paneel, bijAfspraak, datumLabel };
