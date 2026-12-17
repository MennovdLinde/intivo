'use strict';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const datum = (ms) => new Date(ms).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const dag = (d) => (d ? new Date(d + 'T12:00:00').toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' }) : '');
const bedrijfLabel = (b) => `<span class="label ${b === 'Wijntje' ? 'wijntje' : ''}">${esc(b)}</span>`;
const statusKleur = { Lopend: 'groen', 'Wacht op klant': 'oranje', Gepauzeerd: 'grijs', Afgerond: 'grijs', Verkennen: '' };
const statusLabel = (s) => `<span class="label ${statusKleur[s] || ''}">${esc(s)}</span>`;

function kop(titel, beschrijving, indexeerbaar) {
  return `<!doctype html><html lang="nl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titel)}</title>${indexeerbaar ? '' : '<meta name="robots" content="noindex, nofollow">'}${beschrijving ? `<meta name="description" content="${esc(beschrijving)}">` : ''}
<link rel="icon" href="/public/ring.png"><link rel="stylesheet" href="/public/stijl.css"></head>`;
}

// Iconen van de openbare website (ook gebruikt op de branchepagina's)
const siteIco = {
  auto: '<svg viewBox="0 0 24 24"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg>',
  cent: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><circle cx="5" cy="5" r="2"/><circle cx="19" cy="5" r="2"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="19" r="2"/><path d="M7 7l3 3M17 7l-3 3M7 17l3-3M17 17l-3-3"/></svg>',
  opt: '<svg viewBox="0 0 24 24"><path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/></svg>',
  ops: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="7" height="6" rx="1.5"/><rect x="14" y="14" width="7" height="6" rx="1.5"/><path d="M10 7h4a3 3 0 0 1 3 3v4"/></svg>',
  hr: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.5a5 5 0 0 1 5 5"/></svg>',
  fin: '<svg viewBox="0 0 24 24"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h2M12 12h2M8 16h2M12 16h2"/></svg>',
  crm: '<svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
  cog: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/></svg>',
  bi: '<svg viewBox="0 0 24 24"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
  code: '<svg viewBox="0 0 24 24"><path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/></svg>',
  ai: '<svg viewBox="0 0 24 24"><path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/></svg>',
  link: '<svg viewBox="0 0 24 24"><path d="M9 7H7a5 5 0 0 0 0 10h2M15 7h2a5 5 0 0 1 0 10h-2M8 12h8"/></svg>',
  pa: '<svg viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/></svg>',
  grow: '<svg viewBox="0 0 24 24"><path d="M4 20h16M7 20v-5M12 20v-9M17 20V6"/></svg>',
};

function website(apiBase = '') {
  const ico = siteIco;

  const seo = require('./seo');
  const SETS = require('./voorbeeld-dia'); // voorbeeldschermen per branche
  const proces = (i, t, d) => `<div class="proces"><div class="icoon klein">${ico[i]}</div><div><h3>${t}</h3><p>${d}</p></div></div>`;
  return kop(seo.TEKST.nl.titel, seo.TEKST.nl.beschrijving, true).replace('</head>', seo.head('nl') + '</head>') + `<body class="site">
<header class="nav"><div class="wrap"><a href="/"><img src="/public/woordmerk-wit.png" alt="Intivo" width="140" height="28"></a>
  <div class="links"><a href="#aanpak">Wat wij doen</a><a href="#modules">Oplossingen</a><a href="#branches">Branches</a><a href="#werkwijze">Werkwijze</a>
    <details class="menu"><summary>Menu</summary><div class="uitklap" onclick="this.parentNode.removeAttribute('open')"><a href="#aanpak">Wat wij doen</a><a href="#modules">Oplossingen</a><a href="#branches">Branches</a><a href="#werkwijze">Werkwijze</a></div></details>
    <a class="taal" href="/en" hreflang="en" lang="en">EN</a><a class="knop klein" href="#contact">Contact</a></div></div></header>

<main id="inhoud">
<section class="hero"><div class="wrap">
  <div>
    <span class="pil">Automatisering · Innovatie · AI</span>
    <h1>Uw operatie, <em>overzichtelijk</em> op één plek.</h1>
    <p class="lead">Intivo ontwerpt en bouwt software voor organisaties die planning, personeel en administratie samen willen brengen, zonder losse systemen en handwerk.</p>
    <div class="acties"><a class="knop groot" href="#contact">Plan een kennismaking</a><a class="knop glas groot" href="#werkwijze">Onze werkwijze</a></div>
  </div>
  <div class="carrousel" aria-label="Voorbeeldschermen van het platform">
    <div class="branche-kies"><span>Kies uw branche</span>
      <div class="branche-tabs" role="tablist" aria-label="Kies uw branche">${SETS.map((b, i) => `<button type="button" role="tab" aria-selected="${i ? 'false' : 'true'}" data-b="${b.id}" data-naam="${b.naam}">${b.naam}</button>`).join('')}</div></div>
    <div class="spoorbox">
      <button class="pijl links" type="button" aria-label="Vorig voorbeeld" disabled><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>
      ${SETS.map((b, i) => `<div class="spoor" data-b="${b.id}" data-l="${b.labels.join('|')}"${i ? ' hidden' : ''}>${b.slides}</div>`).join('\n      ')}
      <button class="pijl rechts" type="button" aria-label="Volgend voorbeeld"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>
    </div>
    <div class="stippen"><button class="aan" data-i="0" aria-label="Bedrijfsdashboard"></button><button data-i="1" aria-label="Klantenportaal"></button><button data-i="2" aria-label="Medewerkersapp"></button></div>
    <p class="onderschrift">Voorbeeldschermen ter illustratie. <span class="alleen-touch">Veeg om verder te kijken.</span><span class="alleen-muis">Gebruik de pijlen om verder te kijken.</span></p>
  </div>
</div></section>

<div class="balk-modules voordelen"><div class="wrap"><span>Werk uit handen nemen</span><span>De volledige organisatie samenbrengen</span><span>Betere bedrijfsbeslissingen mogelijk maken</span></div></div>

<section class="sectie licht-sectie" id="aanpak"><div class="wrap">
  <div class="kopje"><span class="pil">Wat u ermee kunt</span><h2>Automatiseren, centraliseren en optimaliseren.</h2></div>
  <div class="kolommen">
    <div class="kaart hoog"><div class="icoon">${ico.auto}</div><h3>Automatiseren</h3><p>Terugkerend werk laat u het systeem doen. Automatiseer bedrijfsprocessen, administratie en workflows. Dat bespaart tijd en voorkomt fouten.</p></div>
    <div class="kaart hoog"><div class="icoon">${ico.cent}</div><h3>Centraliseren</h3><p>Breng uw volledige bedrijfsvoering samen in één platform. Van personeel, planning en CRM tot boekhouding, facturatie en salarisadministratie.</p></div>
    <div class="kaart hoog"><div class="icoon">${ico.opt}</div><h3>Optimaliseren</h3><p>Maak betere beslissingen met slimme dashboards, AI-analyses en realtime inzichten. Ontdek kansen, herken knelpunten en verbeter uw bedrijfsresultaten.</p></div>
  </div>
</div></section>

<section class="sectie licht-sectie wit" id="modules"><div class="wrap">
  <div class="kopje"><span class="pil">Bedrijfsprocessen</span><h2>Eén platform. Alle bedrijfsprocessen.</h2><p>Geen losse modules, maar één samenhangend platform. U begint met wat u nodig heeft en breidt later uit.</p></div>
  <div class="processen">
    ${proces('ops', 'Operations &amp; Planning', 'Planning, werkorders en procesbeheer.')}
    ${proces('hr', 'HR &amp; Payroll', 'Personeel, uren, verlof en contracten, inclusief in- en uitklokken met een tag.')}
    ${proces('fin', 'Finance &amp; Accounting', 'Boekhouding, facturatie en financieel beheer.')}
    ${proces('crm', 'CRM &amp; Klantbeheer', 'Klanten, relaties en commerciële processen.')}
    ${proces('cog', 'Business Automation', 'Koppelingen, workflows en terugkerende taken.')}
    ${proces('bi', 'Business Intelligence', 'Dashboards, AI-analyses en realtime inzichten.')}
  </div>
</div></section>

<section class="sectie licht-sectie" id="onderscheid"><div class="wrap">
  <div class="kopje"><span class="pil">Wat ons onderscheidt</span><h2>Software die past bij uw organisatie.</h2></div>
  <div class="processen">
    ${proces('code', 'Maatwerksoftware', 'Gebouwd rond uw werkwijze, niet andersom.')}
    ${proces('ai', 'AI-toepassingen', 'Slimme functies waar ze echt tijd of geld opleveren.')}
    ${proces('link', 'Integraties', 'Koppelingen met de systemen die u al gebruikt.')}
    ${proces('bi', 'Analyses', 'Inzicht in cijfers, marges en prestaties.')}
    ${proces('pa', 'AI-assistent', 'Een persoonlijke assistent voor dagelijkse taken.')}
    ${proces('grow', 'Schaalbaarheid', 'Het platform groeit mee met uw organisatie.')}
  </div>
</div></section>

${require('./branches').overzicht('nl')}

<section class="sectie licht-sectie" id="werkwijze"><div class="wrap">
  <div class="kopje"><span class="pil">Werkwijze</span><h2>Helder van begin tot eind.</h2><p>U weet vooraf wat u krijgt, wat het kost en wanneer het klaar is.</p></div>
  <div class="stappen">
    <div class="stap"><h3>Kennismaken</h3><p>We kijken hoe uw werk nu verloopt en waar de meeste tijd naartoe gaat.</p></div>
    <div class="stap"><h3>Voorstel</h3><p>U ontvangt een duidelijk voorstel met een vaste prijs en een realistische planning.</p></div>
    <div class="stap"><h3>Bouwen</h3><p>We bouwen in stappen. U ziet tussentijds resultaat en stuurt bij waar nodig.</p></div>
    <div class="stap"><h3>Ondersteuning</h3><p>Na oplevering blijven wij beschikbaar voor vragen, onderhoud en doorontwikkeling.</p></div>
  </div>
</div></section>

${seo.faqHtml()}

${contactSectie(apiBase)}
<script>
(function () {
  var tabs = document.querySelectorAll('.branche-tabs button'), sporen = document.querySelectorAll('.spoor'), stippen = document.querySelectorAll('.stippen button');
  var links = document.querySelector('.pijl.links'), rechts = document.querySelector('.pijl.rechts');
  var spoor = sporen[0];
  function huidig() { return Math.round(spoor.scrollLeft / spoor.clientWidth); }
  function toon(i) { spoor.scrollTo({ left: i * spoor.clientWidth, behavior: 'smooth' }); }
  function bijwerken() {
    var i = huidig();
    stippen.forEach(function (s, n) { s.className = n === i ? 'aan' : ''; });
    links.disabled = i <= 0; rechts.disabled = i >= stippen.length - 1;
  }
  function kies(id) {
    tabs.forEach(function (t) { t.setAttribute('aria-selected', t.dataset.b === id ? 'true' : 'false'); });
    sporen.forEach(function (s) { s.hidden = s.dataset.b !== id; if (!s.hidden) spoor = s; });
    spoor.scrollLeft = 0;
    var namen = spoor.dataset.l.split('|');
    stippen.forEach(function (s, n) { s.setAttribute('aria-label', namen[n]); });
    bijwerken();
  }
  sporen.forEach(function (s) { s.addEventListener('scroll', function () { if (s === spoor) bijwerken(); }, { passive: true }); });
  tabs.forEach(function (t) { t.addEventListener('click', function () { window.intivoBranche = t.dataset.naam; kies(t.dataset.b); }); });
  stippen.forEach(function (s) { s.addEventListener('click', function () { toon(+s.dataset.i); }); });
  links.addEventListener('click', function () { toon(Math.max(0, huidig() - 1)); });
  rechts.addEventListener('click', function () { toon(Math.min(stippen.length - 1, huidig() + 1)); });
  bijwerken();
})();
</script>

</main>
<!--voet-->${require('./branches').voet('nl')}<!--/voet-->
</body></html>`;
}

// Contactformulier (homepage en branchepagina's); post naar <apiBase>/api/aanvraag
function contactSectie(apiBase = '') {
  return `<section class="sectie cta" id="contact"><div class="wrap">
  <h2>Neem contact met ons op</h2>
  <p>Laat uw gegevens achter en vertel kort waar u mee bezig bent. Wij nemen binnen enkele werkdagen contact met u op.</p>
  <form class="glaskaart formulier" id="aanvraag" novalidate>
    <div class="velden">
      <div><label for="f-bedrijf">Bedrijfsnaam</label><input id="f-bedrijf" name="bedrijf" autocomplete="organization" required maxlength="200"></div>
      <div><label for="f-naam">Contactpersoon</label><input id="f-naam" name="naam" autocomplete="name" required maxlength="200"></div>
      <div><label for="f-mail">E-mailadres</label><input id="f-mail" name="mail" type="email" autocomplete="email" required maxlength="200"></div>
      <div><label for="f-tel">Telefoonnummer</label><input id="f-tel" name="tel" type="tel" autocomplete="tel" maxlength="50"></div>
      <div class="breed"><label for="f-bericht">Waar kunnen wij u mee helpen? (optioneel)</label><textarea id="f-bericht" name="bericht" maxlength="3000"></textarea></div>
      <div class="hp" aria-hidden="true"><label>Dit veld niet invullen<input name="website" tabindex="-1" autocomplete="off"></label></div>
    </div>
    <input type="hidden" name="ts" value="">
    <div class="melding" id="melding" role="status" aria-live="polite"></div>
    <div class="onder"><small>Wij gebruiken uw gegevens alleen om contact met u op te nemen.</small><button class="knop" type="submit">Verstuur aanvraag</button></div>
  </form>
  <p class="of">Liever direct mailen? <a href="mailto:info@intivo.nl">info@intivo.nl</a></p>
</div></section>
<script>
(function () {
  var API = ${JSON.stringify(apiBase)};
  var form = document.getElementById('aanvraag'), melding = document.getElementById('melding');
  form.elements.ts.value = Date.now();
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    melding.className = 'melding'; melding.textContent = '';
    if (!form.checkValidity()) { melding.className = 'melding fout'; melding.textContent = 'Vul uw bedrijfsnaam, naam en een geldig e-mailadres in.'; form.reportValidity && form.reportValidity(); return; }
    var knop = form.querySelector('button[type=submit]'); knop.disabled = true; knop.textContent = 'Versturen…';
    var gegevens = new URLSearchParams(new FormData(form));
    if (window.intivoBranche) gegevens.set('bericht', (gegevens.get('bericht') + '\\n\\n(Bekeken voorbeeld: ' + window.intivoBranche + ')').trim());
    fetch(API + '/api/aanvraag', { method: 'POST', body: gegevens })
      .then(function (r) { return r.json().catch(function () { return { ok: false }; }); })
      .then(function (d) {
        if (d.ok) { form.innerHTML = '<div class="bedankt"><h3>Bedankt voor uw aanvraag.</h3><p>Wij nemen binnen enkele werkdagen contact met u op.</p></div>'; return; }
        throw new Error(d.fout || '');
      })
      .catch(function (err) {
        knop.disabled = false; knop.textContent = 'Verstuur aanvraag';
        melding.className = 'melding fout';
        melding.textContent = (err && err.message ? err.message + ' ' : 'Het versturen is niet gelukt. ') + 'U kunt ook mailen naar info@intivo.nl.';
      });
  });
})();
</script>`;
}

function website404() {
  return kop('Niet gevonden – Intivo') + `<body><div class="wrap sectie"><h1>Deze pagina bestaat niet</h1><p><a href="/">Naar de voorpagina</a></p></div></body></html>`;
}

function inlog(fout) {
  return kop('Inloggen – Intivo') + `<body class="app"><div class="inlog">
<p style="text-align:center"><img src="/public/woordmerk-donker.png" alt="Intivo" style="height:34px"></p>
<div class="paneel"><h2>Intern overzicht</h2>${fout ? `<div class="fout">${esc(fout)}</div>` : ''}
<form class="rij" method="post" action="/intern/inloggen">
  <div><label for="naam">Naam</label><input type="text" id="naam" name="naam" autocomplete="username" autofocus required></div>
  <div><label for="ww">Wachtwoord</label><input type="password" id="ww" name="wachtwoord" autocomplete="current-password" required></div>
  <button class="knop" type="submit">Inloggen</button>
</form></div></div></body></html>`;
}

const ICO = {
  home: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
  mail: '<path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>',
  agenda: '<rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
  uren: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  todo: '<polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
  aanvragen: '<polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
  projecten: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>',
  ideeen: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
  skill: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  workforce: '<rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
  rcassa: '<path d="M12 2l2.4 5.4L20 8l-4.2 3.9L17 18l-5-2.9L7 18l1.2-6.1L4 8l5.6-.6z"/>',
  bel: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
  meer: '<line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/>',
  vouw: '<polyline points="11 17 6 12 11 7"/><polyline points="18 17 13 12 18 7"/>',
  uit: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
  plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
  deck: '<rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>',
  chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  doc: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
  web: '<circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
  pijp: '<polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/>',
  klant: '<rect x="4" y="2" width="16" height="20" rx="2" ry="2"/><path d="M9 22v-4h6v4"/><line x1="8" y1="6" x2="8.01" y2="6"/><line x1="12" y1="6" x2="12.01" y2="6"/><line x1="16" y1="6" x2="16.01" y2="6"/><line x1="8" y1="10" x2="8.01" y2="10"/><line x1="12" y1="10" x2="12.01" y2="10"/><line x1="16" y1="10" x2="16.01" y2="10"/><line x1="8" y1="14" x2="8.01" y2="14"/><line x1="12" y1="14" x2="12.01" y2="14"/><line x1="16" y1="14" x2="16.01" y2="14"/>',
  bestand: '<rect x="5" y="11" width="14" height="10" rx="2" ry="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  boek: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
};
const ico = (n) => `<svg class="ic" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICO[n]}</svg>`;

function app(ctx, titel, inhoud) {
  const sm = Boolean(ctx.modus);
  const teller = (n) => (n ? `<span class="teller">${n}</span>` : '');
  const actief = (h) => (h === '/intern' ? ctx.pad === h : h === '/intern/documenten' ? /^\/intern\/(documenten|contracten)/.test(ctx.pad) : h === '/intern/pijplijn' ? /^\/intern\/(pijplijn|deals|projecten)/.test(ctx.pad) : ctx.pad === h || ctx.pad.startsWith(h + '/'));
  const item = (h, t, i, n, tip) => `<a href="${h}" class="${actief(h) ? 'actief' : ''}" title="${esc(tip || t)}">${ico(i)}<span class="t">${esc(t)}</span>${teller(n)}</a>`;
  const groepen = [
    [null, [['/intern', 'Vandaag', 'home', ctx.aandacht]]],
    ['Dagelijks', [['/intern/mail', 'Mail', 'mail', ctx.mailOngelezen], ['/intern/agenda', 'Agenda', 'agenda'], ['/intern/todo', 'To-do', 'todo', ctx.todoTeller, 'To-do: punten om af te vinken'], ['/intern/uren', 'Uren', 'uren']]],
    ['Werk', [['/intern/aanvragen', 'Aanvragen', 'aanvragen', ctx.nieuweAanvragen], ['/intern/pijplijn', 'Traject', 'pijp', 0, 'Traject: deals van lead tot contract'], ['/intern/klanten', 'Klanten', 'klant', 0, 'Klanten: bedrijfsgegevens en contactpersonen'], ['/intern/documenten', 'Documenten', 'doc', 0, 'Documenten: sjablonen en zakelijke papieren'], ['/intern/bestanden', 'Bestanden', 'bestand', 0, 'Bestanden: contracten en stukken met persoonsgegevens, veilig in plaats van via de mail'], ['/intern/boekhouding', 'Boekhouding', 'boek'], ['/intern/salesdecks', 'Salesdecks', 'deck'], ['/intern/alle-feedback', 'Feedback', 'chat', ctx.feedbackOpen], ['/intern/ideeen', 'Ideeën', 'ideeen', 0, 'Ideeën: eigen plannen; met een klant erbij door naar Traject']]],
    ["Demo's", [['/intern/skillmatrix', 'Skill matrix', 'skill'], ['/intern/workforce', 'Flexstand', 'workforce'], ['/intern/schoonmaak', 'Schoonmaakplatform', 'rcassa', 0, 'Schoonmaakplatform: standaarddemo voor schoonmaakbedrijven']]],
  ];
  const nav = groepen.map(([naam, lijst]) => `${naam ? `<div class="zij-groep">${esc(naam)}</div>` : ''}${lijst.map((x) => item(...x)).join('')}`).join('');
  const nieuw = [['/intern/todo?snel=1', 'To-do'], ['/intern/uren', 'Uren schrijven'], ['/intern/deals/nieuw', 'Deal'], ['/intern/klanten/nieuw', 'Klant'], ['/intern/ideeen?snel=1', 'Idee'], ['/intern/agenda/nieuw', 'Afspraak'], ['/intern/boekhouding/nieuw', 'Boeking'], ['/intern/documenten/nieuw', 'Document'], ['/intern/mail/nieuw', 'Mail']];
  const bedrijven = ['Alles', ...ctx.BEDRIJVEN];
  const onder = [['/intern', 'Vandaag', 'home', ctx.aandacht], ['/intern/mail', 'Mail', 'mail', ctx.mailOngelezen], ['/intern/agenda', 'Agenda', 'agenda'], ['/intern/todo', 'To-do', 'todo', ctx.todoTeller], ['/intern/uren', 'Uren', 'uren']]
    .map(([h, t, i, n]) => `<a href="${h}" class="${actief(h) ? 'actief' : ''}">${ico(i)}<span>${t}</span>${teller(n)}</a>`).join('');
  return kop(titel + ' – Intivo intern').replace('</head>', '<link rel="manifest" href="/public/manifest.webmanifest"><meta name="theme-color" content="#061638"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Intivo"><link rel="apple-touch-icon" href="/public/ring.png"></head>') + `<body class="app zijbalk${sm ? ' sm' : ''}">
<script>try{if(localStorage.getItem('zij-in')==='1')document.body.className+=' zij-in'}catch(e){}</script>
<aside class="zij" id="zij" aria-label="Hoofdmenu">
  <div class="zij-top"><a href="/intern" class="zij-logo" aria-label="Naar Vandaag"><img class="wm" src="/public/woordmerk-wit.png" alt="Intivo"><img class="ring" src="/public/ring.png" alt="Intivo"></a><button type="button" class="zij-vouw" id="zijvouw" aria-label="Zijbalk in- of uitklappen" title="Zijbalk in- of uitklappen">${ico('vouw')}</button></div>
  <label class="bv" title="Bedrijf: ${esc(ctx.bedrijf)}"><span class="bv-lbl">Bedrijf</span><select id="bvsel" onchange="location.href='/intern/bedrijf?b='+encodeURIComponent(this.value)">${bedrijven.map((b) => `<option ${b === ctx.bedrijf ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select><span class="bv-mini" aria-hidden="true">${esc(ctx.bedrijf.charAt(0))}</span></label>
  <details class="nieuw" id="nieuw"><summary>${ico('plus')}<span class="t">Nieuw</span></summary><div class="nieuw-lijst">${nieuw.map(([h, t]) => `<a href="${h}">${esc(t)}</a>`).join('')}</div></details>
  <nav class="zij-nav">${nav}</nav>
  <div class="zij-voet">
    <a href="/intern/meldingen" class="${ctx.pad.startsWith('/intern/meldingen') ? 'actief' : ''}" title="Meldingen">${ico('bel')}<span class="t">Meldingen</span></a>
    <form method="post" action="/intern/uitloggen"><button type="submit" title="Uitloggen">${ico('uit')}<span class="t">Uitloggen · ${esc(ctx.user.naam)}</span></button></form>
  </div>
</aside>
<div class="zij-schaduw" id="zijschaduw"></div>
<div class="inhoud"><main class="wrap">${inhoud}</main></div>
<nav class="onder" aria-label="Snelmenu">${onder}<button type="button" id="meer">${ico('meer')}<span>Meer</span></button></nav>
<script>
(function () {
  var b = document.body;
  function id(x) { return document.getElementById(x); }
  id('zijvouw').onclick = function () { b.classList.toggle('zij-in'); try { localStorage.setItem('zij-in', b.classList.contains('zij-in') ? '1' : '0'); } catch (e) {} };
  id('meer').onclick = function () { b.classList.toggle('zij-open'); };
  id('zijschaduw').onclick = function () { b.classList.remove('zij-open'); };
  document.querySelector('.bv-mini').onclick = function (e) { e.preventDefault(); b.classList.remove('zij-in'); try { localStorage.setItem('zij-in', '0'); } catch (x) {} };
  function badge(n) { if (!('setAppBadge' in navigator)) return; try { (n > 0 ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(function () {}); } catch (e) {} }
  badge(${Number(ctx.aandacht) || 0});
  function ververs() { fetch('/intern/teller', { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (j && typeof j.n === 'number') badge(j.n); }).catch(function () {}); }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) ververs(); });
  setInterval(function () { if (!document.hidden) ververs(); }, 120000);
  document.addEventListener('click', function (e) { var n = id('nieuw'); if (n && n.open && !n.contains(e.target)) n.open = false; });
})();
</script>
</body></html>`;
}

const notitieLijst = (notes) => notes.length
  ? notes.map((n) => `<div class="notitie"><div class="wie2"><b>${esc(n.naam)}</b> · ${datum(n.aangemaakt)}</div><p>${esc(n.tekst)}</p></div>`).join('')
  : '<p class="leeg">Nog geen notities.</p>';

const notitieForm = (actie) => `<form class="rij" method="post" action="${actie}"><textarea name="tekst" placeholder="Schrijf een notitie of reactie…" required></textarea><div><button class="knop klein" type="submit">Plaatsen</button></div></form>`;

function dashboard(ctx, { ideeen, taken, todos = [], notes, afspraken = [], urenWeek = [], aandachtLijst = [], sales = null, stappen = [] }) {
  const nu = aandachtLijst.filter((x) => x.niveau !== 'laag'), laag = aandachtLijst.filter((x) => x.niveau === 'laag');
  const aandacht = `<div class="paneel aandacht"><h2>Wat vraagt aandacht${nu.length ? ` <span class="teller">${nu.length}</span>` : ''}</h2>${nu.length ? nu.map((x) => `<a class="item ${x.niveau === 'hoog' ? 'hoog' : ''}" href="${esc(x.href)}"><b>${esc(x.tekst)}</b><small>${esc(x.sub)}</small></a>`).join('') : '<p class="leeg" style="margin:0">Niets dat nu aandacht nodig heeft. Fijn.</p>'}${laag.map((x) => `<a class="item" href="${esc(x.href)}"><b>${esc(x.tekst)}</b><small>${esc(x.sub)}</small></a>`).join('')}</div>`;
  return `<div class="kop"><h1>Hallo ${esc(ctx.user.naam)}</h1></div>${aandacht}${sales ? require('./relatie-views').salesPaneel(sales) : ''}
<div class="twee" style="align-items:start">
  <div>
    <div class="paneel"><h2>Volgende stappen in Traject</h2>${stappen.length ? stappen.map((d) => { const st = require('./relatie-views').stapStatus(d, ctx.vandaag); return `<a class="item" href="/intern/deals/${d.id}"><b>${esc(d.titel)}</b><span class="label grijs">${esc(d.fase)}</span>${ctx.bedrijf === 'Alles' ? bedrijfLabel(d.bedrijf) : ''}<small class="deal-klant">${esc(d.klant)}</small><span class="dstap ${st.k}">${esc(st.t)}</span></a>`; }).join('') : '<p class="leeg">Geen open deals.</p>'}<p style="margin:10px 0 0"><a href="/intern/pijplijn">Naar Traject</a></p></div>
    <div class="paneel"><h2>Nieuwe ideeën</h2>${ideeen.length ? ideeen.map((i) => `<a class="item" href="/intern/ideeen/${i.id}"><b>${esc(i.titel)}</b><span class="label grijs">${esc(i.fase)}</span>${ctx.bedrijf === 'Alles' ? bedrijfLabel(i.bedrijf) : ''}</a>`).join('') : '<p class="leeg">Nog geen ideeën.</p>'}</div>
  </div>
  <div>
    <div class="paneel"><h2>Komende afspraken</h2>${afspraken.length ? afspraken.map((a) => a.extern ? `<div class="item extern"><b>${esc(a.titel)}</b><span class="label grijs">Agenda van ${esc(a.wie)}</span><br><small>${afspraakMoment(a)}</small></div>` : `<a class="item" href="/intern/agenda/${a.id}/bewerken"><b>${esc(a.titel)}</b>${ctx.bedrijf === 'Alles' ? bedrijfLabel(a.bedrijf) : ''}<br><small>${afspraakMoment(a)}${a.locatie ? ' · ' + esc(a.locatie) : ''}</small></a>`).join('') : '<p class="leeg">Geen afspraken gepland.</p>'}<p style="margin:10px 0 0"><a href="/intern/agenda">Naar de agenda</a></p></div>
    <div class="paneel"><h2>Uren deze week</h2>${ctx.gebruikers.map((g) => { const x = urenWeek.find((r) => r.user_id === g.id); return `<p style="margin:0 0 4px"><b>${esc(g.naam)}</b>: ${U.tijd(x ? x.minuten : 0)}</p>`; }).join('')}<p style="margin:10px 0 0"><a href="/intern/uren">Uren schrijven</a></p></div>
    <div class="paneel"><h2>To-do</h2>${todos.length ? todos.map((t) => TDV.item(ctx, t, { vandaag: ctx.vandaag, terug: '/intern' })).join('') : '<p class="leeg">Niets open.</p>'}${taken.map((t) => `<a class="item" href="/intern/projecten/${t.project_id}"><b>${esc(t.titel)}</b><small>Taak bij ${esc(t.project)}</small></a>`).join('')}<p style="margin:10px 0 0"><a href="/intern/todo">Naar To-do</a> · <a href="/intern/todo?snel=1">Punt toevoegen</a></p></div>
    <div class="paneel"><h2>Laatste notities</h2>${notes.length ? notes.map((n) => `<div class="notitie"><div class="wie2"><b>${esc(n.naam)}</b> · ${datum(n.aangemaakt)}</div><p>${esc(n.tekst.slice(0, 160))}</p></div>`).join('') : '<p class="leeg">Nog geen notities.</p>'}</div>
  </div>
</div>`;
}

const ideeStatus = (i) => (i.deal_id ? { k: 'groen', t: 'In traject' } : i.fase === 'Geparkeerd' ? { k: 'grijs', t: 'Geparkeerd' } : i.fase === 'Gestart' ? { k: 'groen', t: 'Gestart' } : { k: '', t: 'Nieuw' });
const kortDatum = (ms) => new Date(ms).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short', timeZone: 'Europe/Amsterdam' });
function ideeenLijst(ctx, ideeen, { toon = '', zoek = '', nieuw = 0 } = {}) {
  const groep = (i) => (i.deal_id ? 'pijplijn' : i.fase === 'Geparkeerd' ? 'geparkeerd' : 'nieuw');
  const tel = { '': ideeen.length, nieuw: 0, pijplijn: 0, geparkeerd: 0 };
  for (const i of ideeen) tel[groep(i)]++;
  const z = zoek.toLowerCase();
  const lijst = ideeen.filter((i) => (!toon || groep(i) === toon) && (!z || [i.titel, i.samenvatting, i.probleem, i.doelgroep].join(' ').toLowerCase().includes(z)));
  const chip = (k, t) => `<a href="/intern/ideeen${k ? '?f=' + k : ''}" class="${toon === k ? 'actief' : ''}">${t} <span class="teltje">${tel[k]}</span></a>`;
  const rij = (i) => { const st = ideeStatus(i); return `<a class="idee-rij${i.id === nieuw ? ' net' : ''}" href="/intern/ideeen/${i.id}">
    <div class="idee-tekst"><b>${esc(i.titel)}</b>${i.samenvatting ? `<p>${esc(i.samenvatting)}</p>` : ''}
      <small>${[i.eigenaar, 'bijgewerkt ' + kortDatum(i.gewijzigd), i.notities ? i.notities + (i.notities === 1 ? ' notitie' : ' notities') : '', i.deal_id ? 'deal met ' + (i.deal_klant || '') : i.volgende_stap ? 'volgende stap: ' + i.volgende_stap : ''].filter(Boolean).map(esc).join(' · ')}</small></div>
    <div class="idee-labels"><span class="label ${st.k}">${st.t}</span>${ctx.bedrijf === 'Alles' ? bedrijfLabel(i.bedrijf) : ''}</div></a>`; };
  return `<div class="kop"><div><h1>Ideeën</h1><p class="hulp" style="margin:0">Eigen plannen en productideeën. Vind je er een klant voor, dan zet je het met één knop door naar Traject.</p></div></div>
<form class="paneel idee-snel" method="post" action="/intern/ideeen"><input type="hidden" name="snel" value="1">
  <input type="text" name="titel" placeholder="Nieuw idee: wat is het, in een paar woorden?" maxlength="200" required ${ctx.snel ? 'autofocus' : ''}>
  <textarea name="samenvatting" rows="2" placeholder="Korte uitleg: voor wie, welk probleem, hoe verdienen we eraan (mag leeg)"></textarea>
  <div class="idee-snel-onder"><select name="bedrijf" aria-label="Bedrijf">${optie(ctx.BEDRIJVEN, huidigBedrijf(ctx, null))}</select><button class="knop klein" type="submit">Idee toevoegen</button><a href="/intern/ideeen/nieuw">Uitgebreid invullen</a></div>
</form>
<div class="idee-balk"><div class="schakel">${chip('', 'Alle')}${chip('nieuw', 'Nieuw')}${chip('pijplijn', 'In traject')}${chip('geparkeerd', 'Geparkeerd')}</div>
  <form method="get" action="/intern/ideeen">${toon ? `<input type="hidden" name="f" value="${toon}">` : ''}<input type="search" name="zoek" value="${esc(zoek)}" placeholder="Zoeken in ideeën"></form></div>
<div class="paneel idee-lijst">${lijst.length ? lijst.map(rij).join('') : `<p class="leeg" style="margin:0">${zoek || toon ? 'Geen ideeën gevonden.' : 'Nog geen ideeën. Typ hierboven je eerste.'}</p>`}</div>`;
}

const optie = (lijst, gekozen) => lijst.map((x) => `<option ${x === gekozen ? 'selected' : ''}>${esc(x)}</option>`).join('');
const eigenaarOpties = (ctx, gekozen) => `<option value="">–</option>` + ctx.gebruikers.map((u) => `<option value="${u.id}" ${u.id === gekozen ? 'selected' : ''}>${esc(u.naam)}</option>`).join('');
const huidigBedrijf = (ctx, x) => (x ? x.bedrijf : ctx.bedrijf === 'Alles' ? 'Intivo' : ctx.bedrijf);

function ideeForm(ctx, i) {
  const veld = (naam, label, hulp, waarde) => `<div><label for="${naam}">${label}</label><textarea id="${naam}" name="${naam}">${esc(waarde)}</textarea>${hulp ? `<div class="hulp">${hulp}</div>` : ''}</div>`;
  return `<div class="kop"><h1>${i ? 'Idee bewerken' : 'Nieuw idee'}</h1></div>
<form class="paneel rij" method="post" action="${i ? `/intern/ideeen/${i.id}/bewerken` : '/intern/ideeen'}">
  <div><label for="titel">Titel</label><input type="text" id="titel" name="titel" value="${esc(i?.titel)}" required autofocus></div>
  <div class="twee">
    <div><label for="bedrijf">Bedrijf</label><select id="bedrijf" name="bedrijf">${optie(ctx.BEDRIJVEN, huidigBedrijf(ctx, i))}</select></div>
    ${i ? `<div><label for="fase">Fase</label><select id="fase" name="fase">${optie(ctx.FASEN, i.fase)}</select></div>` : ''}
  </div>
  ${veld('samenvatting', 'In één alinea', 'Wat is het idee?', i?.samenvatting)}
  ${veld('probleem', 'Welk probleem lost het op?', '', i?.probleem)}
  ${veld('doelgroep', 'Voor wie?', '', i?.doelgroep)}
  ${veld('verdienmodel', 'Hoe verdienen we eraan?', 'Prijs, abonnement, eenmalig, marge…', i?.verdienmodel)}
  <div class="twee">
    <div><label for="volgende_stap">Volgende stap</label><input type="text" id="volgende_stap" name="volgende_stap" value="${esc(i?.volgende_stap)}"></div>
    ${i ? `<div><label for="eigenaar_id">Eigenaar</label><select id="eigenaar_id" name="eigenaar_id">${eigenaarOpties(ctx, i.eigenaar_id)}</select></div>` : ''}
  </div>
  <div><button class="knop" type="submit">Opslaan</button> <a class="knop licht" href="${i ? '/intern/ideeen/' + i.id : '/intern/ideeen'}">Annuleren</a></div>
</form>`;
}

function ideeDetail(ctx, i, notes, klanten = []) {
  const st = ideeStatus(i);
  const blok = (t, w) => (w ? `<div class="idee-blok"><h3>${t}</h3><p>${esc(w)}</p></div>` : '');
  const inhoud = blok('Probleem', i.probleem) + blok('Voor wie', i.doelgroep) + blok('Verdienmodel', i.verdienmodel) + blok('Volgende stap', i.volgende_stap);
  const pijplijn = i.deal_id
    ? `<div class="paneel"><h2>In Traject</h2><a class="item" href="/intern/deals/${i.deal_id}"><b>${esc(i.deal_titel || i.titel)}</b><span class="label ${i.deal_status === 'gewonnen' ? 'groen' : i.deal_status === 'verloren' ? 'grijs' : 'oranje'}">${esc(i.deal_status === 'open' ? i.deal_fase : i.deal_status)}</span><small class="deal-klant">${esc(i.deal_klant || '')}</small></a></div>`
    : `<form class="paneel rij" method="post" action="/intern/ideeen/${i.id}/deal"><h2 style="margin:0">Klant gevonden?</h2><p class="hulp" style="margin:0">Zet het idee door naar Traject. Er komt een deal in de fase Lead met de tekst van dit idee.</p>
      <div><label for="klant">Klant</label><input type="text" id="klant" name="klant" required maxlength="120" list="klantlijst" autocomplete="off" placeholder="Bestaande klant of nieuwe naam"><datalist id="klantlijst">${klanten.map((k) => `<option value="${esc(k)}">`).join('')}</datalist></div>
      <div class="twee"><div><label for="contact">Contactpersoon</label><input type="text" id="contact" name="contact" maxlength="120"></div><div><label for="contact_email">E-mail</label><input type="email" id="contact_email" name="contact_email"></div></div>
      <div><button class="knop" type="submit">Door naar Traject</button></div></form>`;
  return `<p style="margin:0 0 8px"><a href="/intern/ideeen">← Alle ideeën</a></p>
<div class="kop"><div><h1>${esc(i.titel)}</h1><span class="label ${st.k}">${st.t}</span>${bedrijfLabel(i.bedrijf)}<small style="color:var(--zacht)"> ${i.eigenaar ? esc(i.eigenaar) + ' · ' : ''}bijgewerkt ${kortDatum(i.gewijzigd)}</small></div>
<div style="display:flex;gap:8px;flex-wrap:wrap"><a class="knop klein licht" href="/intern/ideeen/${i.id}/bewerken">Bewerken</a>${i.deal_id ? '' : `<form method="post" action="/intern/ideeen/${i.id}/fase"><input type="hidden" name="fase" value="${i.fase === 'Geparkeerd' ? 'Nieuw' : 'Geparkeerd'}"><button class="knop klein licht" type="submit">${i.fase === 'Geparkeerd' ? 'Weer oppakken' : 'Parkeren'}</button></form>`}</div></div>
<div class="twee" style="align-items:start">
  <div><div class="paneel">${i.samenvatting ? `<p class="idee-intro">${esc(i.samenvatting)}</p>` : '<p class="leeg" style="margin:0">Nog geen uitleg. <a href="/intern/ideeen/' + i.id + '/bewerken">Vul het idee aan</a>.</p>'}${inhoud}</div></div>
  <div>${pijplijn}</div>
</div>
<div class="paneel"><h2>Notities en reacties</h2>${notitieForm(`/intern/ideeen/${i.id}/notitie`)}${notitieLijst(notes)}</div>
<div class="paneel"><form method="post" action="/intern/ideeen/${i.id}/verwijder" onsubmit="return confirm('Dit idee en de notities definitief verwijderen?')"><button class="knop klein licht" type="submit">Idee verwijderen</button></form></div>`;
}

function projectenLijst(ctx, projecten) {
  const groepen = ctx.STATUSSEN.map((s) => {
    const lijst = projecten.filter((p) => p.status === s);
    return `<div class="kolom"><h3>${s}<span>${lijst.length}</span></h3>${lijst.map((p) => `<a class="item" href="/intern/projecten/${p.id}"><b>${esc(p.naam)}</b>${ctx.bedrijf === 'Alles' ? bedrijfLabel(p.bedrijf) : ''}<small>${p.klant ? esc(p.klant) + ' · ' : ''}${esc(p.eigenaar || '')} · ${p.open} open</small></a>`).join('')}</div>`;
  }).join('');
  return `<div class="kop"><h1>Projecten</h1><a class="knop" href="/intern/projecten/nieuw">+ Nieuw project</a></div><div class="kanban">${groepen}</div>`;
}

function projectForm(ctx, p) {
  return `<div class="kop"><h1>${p ? 'Project bewerken' : 'Nieuw project'}</h1></div>
<form class="paneel rij" method="post" action="${p ? `/intern/projecten/${p.id}/bewerken` : '/intern/projecten'}">
  <div><label for="naam">Naam</label><input type="text" id="naam" name="naam" value="${esc(p?.naam)}" required autofocus></div>
  <div class="twee">
    <div><label for="klant">Klant</label><input type="text" id="klant" name="klant" value="${esc(p?.klant)}" list="klantlijst" autocomplete="off"><datalist id="klantlijst">${(ctx.klanten || []).map((k) => `<option value="${esc(k)}">`).join('')}</datalist></div>
    <div><label for="bedrijf">Bedrijf</label><select id="bedrijf" name="bedrijf">${optie(ctx.BEDRIJVEN, huidigBedrijf(ctx, p))}</select></div>
  </div>
  <div class="twee">
    <div><label for="status">Status</label><select id="status" name="status">${optie(ctx.STATUSSEN, p?.status || 'Verkennen')}</select></div>
    <div><label for="eigenaar_id">Eigenaar</label><select id="eigenaar_id" name="eigenaar_id">${eigenaarOpties(ctx, p ? p.eigenaar_id : ctx.user.id)}</select></div>
  </div>
  <div><label for="deadline">Deadline</label><input type="date" id="deadline" name="deadline" value="${esc(p?.deadline)}"></div>
  <div><label for="omschrijving">Omschrijving</label><textarea id="omschrijving" name="omschrijving">${esc(p?.omschrijving)}</textarea></div>
  <div><button class="knop" type="submit">Opslaan</button> <a class="knop licht" href="${p ? '/intern/projecten/' + p.id : '/intern/projecten'}">Annuleren</a></div>
</form>`;
}

function projectDetail(ctx, p, taken, notes, tijdlijnHtml = '') {
  const takenHtml = taken.length ? taken.map((t) => `<div class="taak ${t.klaar ? 'klaar' : ''}">
    <form method="post" action="/intern/taken/${t.id}/vink"><button class="vink" type="submit" aria-label="Afvinken">${t.klaar ? '✓' : ''}</button></form>
    <span class="t">${esc(t.titel)}${t.eigenaar ? ` <small style="color:var(--zacht)">· ${esc(t.eigenaar)}</small>` : ''}</span>
    <form method="post" action="/intern/taken/${t.id}/verwijder"><button class="weg" type="submit" aria-label="Verwijderen">×</button></form></div>`).join('') : '<p class="leeg">Nog geen taken.</p>';
  return `<div class="kop"><div><h1>${esc(p.naam)}</h1>${statusLabel(p.status)}${bedrijfLabel(p.bedrijf)}<small style="color:var(--zacht)"> ${[p.relatie_id && p.klant ? `<a href="/intern/klanten/${p.relatie_id}">${esc(p.klant)}</a>` : esc(p.klant), p.eigenaar ? 'Eigenaar: ' + esc(p.eigenaar) : '', p.deadline ? 'Deadline: ' + esc(dag(p.deadline)) : ''].filter(Boolean).join(' · ')}</small></div>
<div><a class="knop klein licht" href="/intern/projecten/${p.id}/bewerken">Bewerken</a></div></div>
${p.omschrijving ? `<div class="paneel"><p style="margin:0;white-space:pre-wrap">${esc(p.omschrijving)}</p></div>` : ''}
<div class="paneel"><h2>Taken</h2>${takenHtml}
  <form class="twee" style="margin-top:12px;grid-template-columns:1fr 150px auto" method="post" action="/intern/projecten/${p.id}/taak">
    <input type="text" name="titel" placeholder="Nieuwe taak…" required><select name="eigenaar_id" aria-label="Eigenaar">${eigenaarOpties(ctx, ctx.user.id)}</select><button class="knop klein" type="submit">Toevoegen</button></form></div>
${tijdlijnHtml}
<div class="paneel"><h2>Notities</h2>${notitieForm(`/intern/projecten/${p.id}/notitie`)}${notitieLijst(notes)}</div>
<div class="paneel"><form method="post" action="/intern/projecten/${p.id}/verwijder" onsubmit="return confirm('Dit project met taken en notities definitief verwijderen?')"><button class="knop klein licht" type="submit">Project verwijderen</button></form></div>`;
}

function aanvragenLijst(ctx, rijen, dealVan = {}) {
  const kaart = (r) => `<div class="paneel">
  <div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:flex-start">
    <div><h2 style="margin-bottom:2px">${esc(r.bedrijf)}</h2><span class="label ${r.status === 'Nieuw' ? 'oranje' : 'groen'}">${esc(r.status)}</span><small style="color:var(--zacht)"> ${datum(r.aangemaakt)}</small></div>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      ${dealVan[r.id] ? `<a class="knop klein licht" href="/intern/deals/${dealVan[r.id]}">Naar de deal</a>` : `<form method="post" action="/intern/aanvragen/${r.id}/deal"><button class="knop klein" type="submit" title="Klant en contactpersoon komen in het klantenbestand, de deal in Traject">Maak deal</button></form>`}
      <form method="post" action="/intern/aanvragen/${r.id}/status"><button class="knop klein ${r.status === 'Nieuw' ? '' : 'licht'}" type="submit">${r.status === 'Nieuw' ? 'Markeer als afgehandeld' : 'Opnieuw openen'}</button></form>
      <form method="post" action="/intern/aanvragen/${r.id}/verwijder" onsubmit="return confirm('Deze aanvraag definitief verwijderen?')"><button class="knop klein licht" type="submit">Verwijderen</button></form>
    </div>
  </div>
  <p style="margin:12px 0 4px"><b>${esc(r.naam)}</b> · <a href="mailto:${esc(r.mail)}">${esc(r.mail)}</a>${r.tel ? ` · <a href="tel:${esc(r.tel)}">${esc(r.tel)}</a>` : ''}</p>
  ${r.bericht ? `<p style="white-space:pre-wrap;margin:0">${esc(r.bericht)}</p>` : '<p class="leeg" style="margin:0">Geen bericht.</p>'}
  ${r.mail_status !== 'ok' ? `<p class="hulp" style="margin-top:10px">De mail naar info@intivo.nl is ${r.mail_status === 'mislukt' ? 'niet aangekomen' : r.mail_status === 'wacht' ? 'nog onderweg' : 'nog niet ingesteld'}; deze aanvraag staat wel hier.</p>` : ''}
</div>`;
  return `<div class="kop"><h1>Aanvragen</h1></div>
<p class="hulp" style="margin:-8px 0 18px">Aanvragen via het formulier op intivo.nl. Ze komen ook als mail binnen op info@intivo.nl.</p>
${rijen.length ? rijen.map(kaart).join('') : '<div class="paneel"><p class="leeg" style="margin:0">Nog geen aanvragen.</p></div>'}`;
}


// ---- Agenda
const afspraakMoment = (a) => {
  const d = new Date(a.datum + 'T12:00:00').toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' });
  return d + (a.begin ? ` · ${a.begin}${a.eind && a.eind !== a.begin ? '–' + a.eind : ''}` : ' · hele dag');
};
function agendaLijst(ctx, afspraken, { dealStappen = [], punten = {}, alle, feedUrl, webcalUrl, vandaag, extern = [], bron = {}, bronMelding }) {
  const perDag = new Map();
  for (const a of [...afspraken, ...extern.map((e) => ({ ...e, extern: true })), ...dealStappen]) { if (!perDag.has(a.datum)) perDag.set(a.datum, []); perDag.get(a.datum).push(a); }
  const dagen = [...perDag].sort((x, y) => (alle ? y[0].localeCompare(x[0]) : x[0].localeCompare(y[0])));
  const tijdTekst = (a) => (a.begin ? esc(a.begin) + (a.eind && a.eind !== a.begin ? '–' + esc(a.eind) : '') + ' · ' : '');
  const lijst = dagen.map(([datum, rijen]) => `<div class="paneel"><h2>${datum === vandaag ? 'Vandaag · ' : ''}${esc(new Date(datum + 'T12:00:00').toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}</h2>
    ${rijen.sort((x, y) => (x.begin || '').localeCompare(y.begin || '')).map((a) => a.deal
      ? `<a class="item" href="/intern/deals/${a.id}"><b>${esc(a.titel)}</b><span class="label oranje">Volgende stap deal</span><br><small>${esc(a.sub)}</small></a>`
      : a.extern
      ? `<div class="item extern"><b>${tijdTekst(a)}${esc(a.titel)}</b><span class="label grijs">Agenda van ${esc(a.wie)}</span>${a.locatie ? `<br><small>${esc(a.locatie)}</small>` : ''}</div>`
      : `<a class="item" href="/intern/agenda/${a.id}/bewerken"><b>${tijdTekst(a)}${esc(a.titel)}</b>${ctx.bedrijf === 'Alles' ? bedrijfLabel(a.bedrijf) : ''}${a.deelnemers ? `<span class="label grijs">Alleen ${esc(ctx.gebruikers.filter((u) => String(a.deelnemers).split(',').map(Number).includes(u.id)).map((u) => u.naam).join(' en '))}</span>` : ''}${a.locatie ? `<br><small>${esc(a.locatie)}</small>` : ''}${a.notities ? `<br><small>${esc(a.notities.slice(0, 140))}</small>` : ''}</a>${punten[a.id] ? TDV.bijAfspraak(punten[a.id]) : ''}`).join('')}</div>`).join('');
  const meld = { ok: 'Je agenda is ingelezen.', fout: 'Het inlezen is niet gelukt: ' + (bron.fout || 'onbekende fout'), link: 'Deze link wordt niet herkend. Gebruik de privé-link (iCal) van Google Agenda, iCloud of Outlook.', weg: 'Je agenda is losgekoppeld en de ingelezen afspraken zijn verwijderd.' }[bronMelding];
  const laatst = bron.laatst ? new Date(bron.laatst).toLocaleString('nl-NL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Amsterdam' }) : '';
  return `<div class="kop"><h1>Agenda</h1><div><a class="knop klein" href="/intern/agenda/nieuw">+ Afspraak</a></div></div>
${meld ? `<div class="paneel"><b>${esc(meld)}</b></div>` : ''}
${lijst || `<div class="paneel"><p class="leeg">${alle ? 'Nog geen afspraken.' : 'Geen afspraken gepland.'}</p></div>`}
<p><a href="/intern/agenda${alle ? '' : '?alle=1'}">${alle ? 'Alleen komende afspraken' : 'Ook eerdere afspraken tonen'}</a></p>
<div class="paneel"><h2>Jouw eigen agenda in het platform</h2>
  <p style="margin-top:0">Haal de afspraken uit je eigen Google Agenda, Apple Agenda of Outlook erbij, zodat jullie in het platform in één blik zien wanneer de ander tijd heeft. Het platform leest alleen mee (elk kwartier) en schrijft niets terug naar je agenda. Er worden geen wachtwoorden gebruikt, alleen de geheime agenda-link.</p>
  ${bron.url ? `<p><b>Gekoppeld.</b> ${bron.aantal} ${bron.aantal === 1 ? 'afspraak' : 'afspraken'} ingelezen${laatst ? ', laatst gecontroleerd op ' + esc(laatst) : ''}. ${bron.modus === 'titel' ? 'De ander ziet de titels.' : 'De ander ziet alleen "Bezet".'}${bron.fout ? `<br><span style="color:#8f2a1d">Laatste fout: ${esc(bron.fout)}</span>` : ''}</p>
  <div style="display:flex;gap:10px;flex-wrap:wrap"><form method="post" action="/intern/agenda/bron/ververs"><button class="knop klein licht" type="submit">Nu verversen</button></form><form method="post" action="/intern/agenda/bron/verwijder" onsubmit="return confirm('Je agenda loskoppelen? De ingelezen afspraken verdwijnen uit het platform.')"><button class="knop klein licht" type="submit">Loskoppelen</button></form></div>` : ''}
  <form class="rij" method="post" action="/intern/agenda/bron" style="margin-top:14px">
    <div><label for="bronurl">${bron.url ? 'Andere link gebruiken' : 'Privé-link van je agenda (iCal)'}</label><input type="text" id="bronurl" name="url" placeholder="https://calendar.google.com/calendar/ical/…/basic.ics" autocomplete="off" required></div>
    <div><label for="bronmodus">Wat ziet de ander?</label><select id="bronmodus" name="modus"><option value="bezet" ${bron.modus !== 'titel' ? 'selected' : ''}>Alleen "Bezet" (aanbevolen, privé blijft privé)</option><option value="titel" ${bron.modus === 'titel' ? 'selected' : ''}>Titel en locatie</option></select></div>
    <div><button class="knop klein" type="submit">${bron.url ? 'Opslaan en inlezen' : 'Koppelen'}</button></div>
  </form>
  <h3 style="font-size:15px;margin:16px 0 4px">Google Agenda</h3>
  <p style="margin:0">Open op een computer <b>calendar.google.com</b>, ga naar Instellingen, kies links je agenda, en kopieer onder "Integreer agenda" het <b>Geheime adres in iCal-indeling</b>. Plak dat hierboven. Google werkt die link zelf met enige vertraging bij (soms enkele uren).</p>
  <h3 style="font-size:15px;margin:16px 0 4px">Apple Agenda (iCloud)</h3>
  <p style="margin:0">Maak in de Agenda-app op je Mac of iPhone bij voorkeur een aparte agenda voor werk, kies Delen en zet "Openbare agenda" aan, en kopieer de link. Let op: iCloud maakt dit een openbare link voor iedereen die hem kent. Zet er daarom geen privézaken in. Plak de link hierboven.</p>
</div>
<div class="paneel"><h2>Het platform in je eigen agenda</h2>
  <p style="margin-top:0">Abonneer je agenda op deze link. Nieuwe en gewijzigde afspraken uit het platform komen dan vanzelf in Google Agenda of Apple Agenda.</p>
  <div class="rij"><div><label for="feed">Link voor je agenda (geheim, deel hem alleen met elkaar)</label><input type="text" id="feed" value="${esc(feedUrl)}" readonly onclick="this.select()"></div></div>
  <h3 style="font-size:15px;margin:16px 0 4px">Apple Agenda (iPhone, iPad, Mac)</h3>
  <p style="margin:0">Open op je iPhone <a href="${esc(webcalUrl)}">deze link</a> en kies Abonneren. Of: Agenda, Agenda's, Voeg agenda toe, Voeg agenda-abonnement toe en plak de link. Apple ververst standaard elk uur tot elke 15 minuten.</p>
  <h3 style="font-size:15px;margin:16px 0 4px">Google Agenda</h3>
  <p style="margin:0">Open <b>calendar.google.com</b> op een computer, kies naast Andere agenda's het plusje, dan Via URL, en plak de link. Google ververst dit zelf, meestal binnen enkele uren tot een dag. De agenda verschijnt daarna ook in de Google Agenda-app.</p>
  <form method="post" action="/intern/agenda/nieuwe-link" style="margin-top:16px" onsubmit="return confirm('Een nieuwe link maken? De oude link werkt daarna niet meer en jullie moeten opnieuw abonneren.')"><button class="knop klein licht" type="submit">Nieuwe link maken</button></form>
</div>`;
}
function afspraakForm(ctx, a, fout) {
  return `<div class="kop"><h1>${a ? 'Afspraak bewerken' : 'Nieuwe afspraak'}</h1></div>
${fout ? `<div class="paneel"><b>${esc(fout)}</b></div>` : ''}
<form class="paneel rij" method="post" action="${a ? `/intern/agenda/${a.id}/bewerken` : '/intern/agenda'}">
  <div><label for="titel">Titel</label><input type="text" id="titel" name="titel" value="${esc(a?.titel)}" required autofocus></div>
  <div class="twee">
    <div><label for="datum">Datum</label><input type="date" id="datum" name="datum" value="${esc(a?.datum)}" required></div>
    <div><label for="bedrijf">Bedrijf</label><select id="bedrijf" name="bedrijf">${optie(ctx.BEDRIJVEN, huidigBedrijf(ctx, a))}</select></div>
  </div>
  <div class="twee">
    <div><label for="begin">Van</label><input type="time" id="begin" name="begin" value="${esc(a?.begin)}"></div>
    <div><label for="eind">Tot</label><input type="time" id="eind" name="eind" value="${esc(a?.eind)}"></div>
  </div>
  <div><label><input type="checkbox" name="hele_dag" value="1" ${a && !a.begin ? 'checked' : ''} style="width:auto"> Hele dag (tijden dan leeg laten)</label></div>
  <div><label>Voor wie is deze afspraak?</label><div class="seg2" style="margin-top:6px">${ctx.gebruikers.map((u) => { const d = String(a?.deelnemers || '').split(',').filter(Boolean).map(Number); return `<label><input type="checkbox" name="deel_${u.id}" value="1" ${!d.length || d.includes(u.id) ? 'checked' : ''}> ${esc(u.naam)}</label>`; }).join('')}</div><small style="color:var(--zacht)">Beiden aangevinkt: voor jullie allebei. Alleen één naam: alleen die persoon krijgt de melding en ziet hem op Vandaag.</small></div>
  <div><label for="locatie">Locatie</label><input type="text" id="locatie" name="locatie" value="${esc(a?.locatie)}"></div>
  <div><label for="notities">Notities</label><textarea id="notities" name="notities">${esc(a?.notities)}</textarea></div>
  <div><button class="knop" type="submit">Opslaan</button> <a class="knop licht" href="/intern/agenda">Annuleren</a></div>
</form>
${a ? `<div class="paneel"><form method="post" action="/intern/agenda/${a.id}/verwijder" onsubmit="return confirm('Deze afspraak verwijderen?')"><button class="knop klein licht" type="submit">Afspraak verwijderen</button></form></div>` : ''}`;
}


// ---- Urenregistratie
const U = require('./uren');
const TDV = require('./todo-views');
const kortDag = (d) => new Date(d + 'T12:00:00').toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' });
const projectOpties = (ctx, projecten, gekozen) => `<option value="">Geen project</option>` + projecten.map((p) => `<option value="${p.id}" ${p.id === gekozen ? 'selected' : ''}>${esc(p.naam)}${ctx.bedrijf === 'Alles' ? ' (' + esc(p.bedrijf) + ')' : ''}</option>`).join('');
function urenRegel(ctx, x, vandaag) {
  return `<div class="uurregel"><div class="uur">${U.tijd(x.minuten)}</div><div class="g"><b>${esc(x.project || 'Geen project')}</b>${ctx.bedrijf === 'Alles' ? bedrijfLabel(x.bedrijf) : ''}${x.factureerbaar ? '<span class="label groen">factureerbaar</span>' : ''}${x.omschrijving ? `<br><small>${esc(x.omschrijving)}</small>` : ''}<br><small>${esc(x.wie)}</small></div>${x.user_id === ctx.user.id ? `<a class="knop klein licht" href="/intern/uren/${x.id}/bewerken">Wijzig</a>` : ''}</div>`;
}
function urenForm(ctx, projecten, r, fout, datumStandaard) {
  const nieuw = !r || !r.id;
  return `${fout ? `<div class="paneel"><b>${esc(fout)}</b></div>` : ''}
<form class="paneel rij" method="post" action="${nieuw ? '/intern/uren' : `/intern/uren/${r.id}/bewerken`}">
  ${nieuw ? '<h2 style="margin-top:0">Uren schrijven</h2>' : ''}
  <div class="twee">
    <div><label for="datum">Datum</label><input type="date" id="datum" name="datum" value="${esc(r?.datum || datumStandaard)}" required></div>
    <div><label for="uren">Uren</label><input type="text" id="uren" name="uren" inputmode="decimal" placeholder="2,5 of 2:30" value="${r?.minuten ? esc(U.tijd(r.minuten)) : esc(r?.uren || '')}" required ${nieuw ? '' : 'autofocus'}></div>
  </div>
  <div class="twee">
    <div><label for="project_id">Project</label><select id="project_id" name="project_id">${projectOpties(ctx, projecten, r?.project_id)}</select></div>
    <div><label for="bedrijf">Bedrijf (als er geen project is)</label><select id="bedrijf" name="bedrijf">${optie(ctx.BEDRIJVEN, huidigBedrijf(ctx, r))}</select></div>
  </div>
  <div><label for="omschrijving">Wat heb je gedaan?</label><input type="text" id="omschrijving" name="omschrijving" value="${esc(r?.omschrijving)}" maxlength="500"></div>
  <div><label><input type="checkbox" name="factureerbaar" value="1" ${r?.factureerbaar ? 'checked' : ''} style="width:auto"> Factureerbaar (voor een klant)</label></div>
  <div><button class="knop" type="submit">${nieuw ? 'Opslaan' : 'Wijziging opslaan'}</button>${nieuw ? '' : ' <a class="knop licht" href="/intern/uren">Annuleren</a>'}</div>
</form>
${nieuw ? '' : `<div class="paneel"><form method="post" action="/intern/uren/${r.id}/verwijder" onsubmit="return confirm('Deze regel verwijderen?')"><button class="knop klein licht" type="submit">Regel verwijderen</button></form></div>`}`;
}
function urenWeek(ctx, { start, dagen, projecten, doel, bestaandMin, fout, vandaag }) {
  const namen = ['Maandag', 'Dinsdag', 'Woensdag', 'Donderdag', 'Vrijdag', 'Zaterdag', 'Zondag'];
  const kort = (d) => new Date(d + 'T12:00:00').toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' });
  const rijen = dagen.map((d, i) => `<div class="weekrij ${i >= 5 ? 'weekend' : ''}"><div class="wd"><b>${namen[i]}</b><small>${kort(d.datum)}${d.datum === vandaag ? ' · vandaag' : ''}</small></div>
    <div><input type="text" name="u${i}" inputmode="decimal" placeholder="0:00" value="${esc(d.voor ? U.tijd(d.voor.minuten) : '')}" aria-label="Uren op ${namen[i]}"></div>
    <div><select name="p${i}" aria-label="Project op ${namen[i]}">${projectOpties(ctx, projecten, d.voor && d.voor.project_id)}</select></div>
    <div><input type="text" name="o${i}" maxlength="500" placeholder="Wat heb je gedaan?" value="${esc(d.voor ? d.voor.omschrijving : '')}" aria-label="Omschrijving op ${namen[i]}"></div>
    ${d.bestaand.length ? `<div class="al">Al geschreven: ${d.bestaand.map((x) => `${U.tijd(x.minuten)} ${esc(x.project || 'zonder project')}`).join(', ')}</div>` : ''}</div>`).join('');
  const vorig = U.plusDagen(start, -7), volg = U.plusDagen(start, 7);
  return `<div class="kop"><div><a class="back" href="/intern/uren?week=${start}" style="font-weight:700;text-decoration:none">‹ Terug naar Uren</a><h1 style="margin-top:6px">Hele week invullen</h1></div></div>
${fout ? `<div class="paneel"><b>${esc(fout)}</b></div>` : ''}
<form class="paneel" method="post" action="/intern/uren/week" id="weekform">
  <input type="hidden" name="week" value="${start}">
  <div class="weekbalk"><a href="/intern/uren/week?week=${vorig}">‹ Vorige week</a><h2 style="margin:0">Week van ${esc(kort(start))}</h2><a href="/intern/uren/week?week=${volg}">Volgende week ›</a></div>
  <div class="weekvul"><span>Alle werkdagen (ma–vr):</span><input type="text" id="allu" inputmode="decimal" placeholder="8" aria-label="Uren voor alle werkdagen" style="width:90px"><select id="allp" aria-label="Project voor alle werkdagen">${projectOpties(ctx, projecten, null)}</select><button type="button" class="knop klein licht" id="vulknop">Invullen</button><a class="knop klein licht" href="/intern/uren/week?week=${start}&kopieer=1">Zelfde als vorige week</a></div>
  <div class="weekkop"><span>Dag</span><span>Uren</span><span>Project</span><span>Omschrijving</span></div>
  ${rijen}
  <div class="weektot" id="weektot" data-bestaand="${bestaandMin}" data-doel="${doel}"></div>
  <div class="weekdoel"><label for="doel">Doel per week (uren, optioneel)</label><input type="text" id="doel" name="doel" inputmode="numeric" value="${doel || ''}" placeholder="bijvoorbeeld 40" style="width:140px"><small>Je krijgt een herinnering als je donderdag of vrijdag nog onder dit aantal zit.</small></div>
  <div style="margin-top:14px"><button class="knop" type="submit">Week opslaan</button> <a class="knop licht" href="/intern/uren?week=${start}">Annuleren</a></div>
  <p class="note" style="margin:12px 0 0">Dit voegt de uren toe aan wat er al staat. Wijzigen of verwijderen van bestaande regels doe je op de pagina Uren.</p>
</form>
<script>
(function () {
  function min(v) { v = String(v || '').trim().toLowerCase().replace(',', '.'); if (!v) return 0; var m = v.match(/^(\\d{1,2}):([0-5]\\d)$/); if (m) return +m[1] * 60 + +m[2]; m = v.match(/^(\\d{1,2})[uh](?:([0-5]?\\d))?$/); if (m) return +m[1] * 60 + (+m[2] || 0); var n = parseFloat(v); return isFinite(n) ? Math.round(n * 60) : 0; }
  function tijd(m) { return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); }
  var tot = document.getElementById('weektot');
  function bereken() { var nieuw = 0; for (var i = 0; i < 7; i++) nieuw += min(document.getElementsByName('u' + i)[0].value); var al = +tot.dataset.bestaand, doel = parseInt(document.getElementById('doel').value, 10) || 0; var som = nieuw + al; tot.textContent = 'Deze week: ' + tijd(som) + ' uur (nieuw ' + tijd(nieuw) + ', al geschreven ' + tijd(al) + ')' + (doel ? ' · doel ' + doel + ' uur' + (som >= doel * 60 ? ', gehaald' : ', nog ' + tijd(doel * 60 - som) + ' te gaan') : ''); }
  document.getElementById('vulknop').onclick = function () { var u = document.getElementById('allu').value, p = document.getElementById('allp').value; for (var i = 0; i < 5; i++) { if (u) document.getElementsByName('u' + i)[0].value = u; if (p) document.getElementsByName('p' + i)[0].value = p; } bereken(); };
  document.getElementById('weekform').addEventListener('input', bereken); bereken();
})();
</script>`;
}

function urenOverzicht(ctx, { start, einde, rijen, projecten, maand, maandRijen, vandaag, doel = 0 }) {
  const dagen = [...new Set(rijen.map((x) => x.datum))].sort().reverse();
  const perWie = (lijst) => { const m = new Map(); for (const g of ctx.gebruikers) m.set(g.id, 0); for (const x of lijst) m.set(x.user_id, (m.get(x.user_id) || 0) + x.minuten); return m; };
  const week = perWie(rijen), totaalWeek = rijen.reduce((a, x) => a + x.minuten, 0), fact = rijen.filter((x) => x.factureerbaar).reduce((a, x) => a + x.minuten, 0);
  const kpi = ctx.gebruikers.map((g) => `<div class="kpi"><b>${U.tijd(week.get(g.id) || 0)}</b><span>${esc(g.naam)}</span></div>`).join('');
  const projecten2 = new Map();
  for (const x of maandRijen) { const k = x.project || `Zonder project (${x.bedrijf})`; if (!projecten2.has(k)) projecten2.set(k, { naam: k, per: new Map(), totaal: 0 }); const e = projecten2.get(k); e.per.set(x.user_id, (e.per.get(x.user_id) || 0) + x.minuten); e.totaal += x.minuten; }
  const maandTot = perWie(maandRijen), maandAlles = maandRijen.reduce((a, x) => a + x.minuten, 0);
  const maandNaam = new Date(maand + '-15T12:00:00').toLocaleDateString('nl-NL', { month: 'long', year: 'numeric' });
  const vorigeMaand = U.plusDagen(maand + '-01', -1).slice(0, 7), volgendeMaand = U.plusDagen(maand + '-28', 6).slice(0, 7);
  const vorig = U.plusDagen(start, -7), volg = U.plusDagen(start, 7);
  const titel = start === U.maandag(vandaag) ? 'Deze week' : `Week van ${new Date(start + 'T12:00:00').toLocaleDateString('nl-NL', { day: 'numeric', month: 'long' })}`;
  return `<div class="kop"><h1>Uren</h1><div style="display:flex;gap:8px;flex-wrap:wrap"><a class="knop klein" href="/intern/uren/week?week=${start}">Hele week invullen</a><a class="knop klein licht" href="/intern/uren/export?maand=${esc(maand)}">Download ${esc(maandNaam)} (Excel)</a></div></div>
${urenForm(ctx, projecten, null, null, vandaag > einde || vandaag < start ? start : vandaag)}
<div class="paneel"><div class="weekbalk"><a href="/intern/uren?week=${vorig}">‹ Vorige week</a><h2 style="margin:0">${titel}</h2><a href="/intern/uren?week=${volg}">Volgende week ›</a></div>
  ${doel ? (() => { const mijn = week.get(ctx.user.id) || 0, pctDoel = Math.min(100, Math.round(mijn / (doel * 60) * 100)); return `<p style="margin:0 0 6px"><b>Jouw weekdoel:</b> ${U.tijd(mijn)} van ${doel}:00 uur${mijn >= doel * 60 ? ' (gehaald)' : ` (nog ${U.tijd(doel * 60 - mijn)} te gaan)`}</p><div class="doelbalk"><i style="width:${pctDoel}%"></i></div>`; })() : ''}
  <div class="uurkpi"><div class="kpi"><b>${U.tijd(totaalWeek)}</b><span>samen</span></div>${kpi}<div class="kpi"><b>${U.tijd(fact)}</b><span>factureerbaar</span></div></div>
  ${dagen.length ? dagen.map((d) => `<h3 class="dagkop">${d === vandaag ? 'Vandaag · ' : ''}${esc(kortDag(d))} <span>${U.tijd(rijen.filter((x) => x.datum === d).reduce((a, x) => a + x.minuten, 0))}</span></h3>${rijen.filter((x) => x.datum === d).map((x) => urenRegel(ctx, x, vandaag)).join('')}`).join('') : '<p class="leeg">Deze week nog geen uren geschreven.</p>'}
  ${start !== U.maandag(vandaag) ? '<p style="margin:12px 0 0"><a href="/intern/uren">Naar deze week</a></p>' : ''}
</div>
<div class="paneel"><div class="weekbalk"><a href="/intern/uren?week=${start}&maand=${vorigeMaand}">‹ ${esc(new Date(vorigeMaand + '-15T12:00:00').toLocaleDateString('nl-NL', { month: 'long' }))}</a><h2 style="margin:0">Per project in ${esc(maandNaam)}</h2><a href="/intern/uren?week=${start}&maand=${volgendeMaand}">${esc(new Date(volgendeMaand + '-15T12:00:00').toLocaleDateString('nl-NL', { month: 'long' }))} ›</a></div>
  ${projecten2.size ? `<div class="tabelrand"><table class="uren-tabel"><thead><tr><th>Project</th>${ctx.gebruikers.map((g) => `<th>${esc(g.naam)}</th>`).join('')}<th>Samen</th></tr></thead><tbody>${[...projecten2.values()].sort((a, b) => b.totaal - a.totaal).map((e) => `<tr><td>${esc(e.naam)}</td>${ctx.gebruikers.map((g) => `<td>${e.per.get(g.id) ? U.tijd(e.per.get(g.id)) : '–'}</td>`).join('')}<td><b>${U.tijd(e.totaal)}</b></td></tr>`).join('')}</tbody><tfoot><tr><td>Totaal</td>${ctx.gebruikers.map((g) => `<td>${U.tijd(maandTot.get(g.id) || 0)}</td>`).join('')}<td>${U.tijd(maandAlles)}</td></tr></tfoot></table></div>` : '<p class="leeg">Deze maand nog geen uren.</p>'}
</div>`;
}

function feedbackOverzicht(ctx, { items, status, bron, wie, bronnen, tel }) {
  const url = (o) => '/intern/alle-feedback?' + new URLSearchParams(Object.fromEntries(Object.entries({ status, bron, wie: wie || '', ...o }).filter(([, v2]) => v2))).toString();
  const chip = (href, t, aan) => `<a href="${esc(href)}" class="${aan ? 'actief' : ''}">${t}</a>`;
  const tijd = (ms) => new Date(ms).toLocaleString('nl-NL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Amsterdam' });
  const kaart = (f) => `<div class="fb-kaart ${f.status === 'klaar' ? 'klaar' : ''}" data-id="${f.id}" data-demo="${esc(f.bron.sleutel)}">
    <div class="fb-meta"><b>${esc(f.wie)}</b> · ${esc(tijd(f.tijd))} · <a href="${esc(f.bron.pad)}">${esc(f.bron.soort)}: ${esc(f.bron.naam)}</a></div>
    ${f.onderdeel ? `<span class="fb-ond">${esc(f.onderdeel)}</span>` : ''}
    <p class="fb-tekst">${esc(f.tekst)}</p>
    ${f.reacties.map((r) => `<div class="fb-kaart fb-reactie"><div class="fb-meta"><b>${esc(r.wie)}</b> · ${esc(tijd(r.tijd))}</div><p class="fb-tekst">${esc(r.tekst)}</p>${r.mijn ? `<div class="fb-act"><button type="button" data-doe="verwijder" data-id="${r.id}">Verwijderen</button></div>` : ''}</div>`).join('')}
    <div class="fb-act"><button type="button" data-doe="reageer" data-id="${f.id}">Reageren</button><button type="button" data-doe="status" data-id="${f.id}">${f.status === 'klaar' ? 'Heropenen' : 'Afgehandeld'}</button><a href="${esc(f.bron.pad)}">Naar ${esc(f.bron.soort.toLowerCase())}</a>${f.mijn ? `<button type="button" data-doe="verwijder" data-id="${f.id}">Verwijderen</button>` : ''}</div></div>`;
  return `<div class="kop"><h1>Feedback</h1></div>
<div class="paneel"><p style="margin:0">Alle opmerkingen bij de demo's en salesdecks bij elkaar. Standaard zie je wat nog openstaat. Nieuwe feedback plaats je bij de demo of het deck zelf.</p></div>
<div class="mailtabs">${chip(url({ status: 'open' }), `Open (${tel.open})`, status === 'open')}${chip(url({ status: 'klaar' }), `Afgehandeld (${tel.klaar})`, status === 'klaar')}${chip(url({ status: 'alle' }), `Alles (${tel.alle})`, status === 'alle')}</div>
<div class="mailtabs">${chip(url({ bron: '' }), 'Alle bronnen', !bron)}${bronnen.map((b) => chip(url({ bron: b.sleutel }), esc(b.naam), bron === b.sleutel)).join('')}</div>
<div class="mailtabs">${chip(url({ wie: '' }), 'Van iedereen', !wie)}${ctx.gebruikers.map((u) => chip(url({ wie: String(u.id) }), 'Van ' + esc(u.naam), wie === u.id)).join('')}</div>
<div id="fballe">${items.length ? items.map(kaart).join('') : `<div class="paneel"><p class="leeg" style="margin:0">${status === 'open' ? 'Niets meer open. Alles is afgehandeld.' : 'Geen opmerkingen gevonden.'}</p></div>`}</div>
<script>
(function () {
  function post(pad, body) { return fetch(pad, { method: 'POST', body: new URLSearchParams(body || {}) }).then(function (r) { if (!r.ok) return r.json().then(function (j) { throw new Error(j.fout || 'Mislukt'); }); return r.json(); }); }
  document.getElementById('fballe').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-doe]'); if (!b) return; var id = b.dataset.id, doe = b.dataset.doe;
    if (doe === 'status') post('/intern/feedback/' + id + '/status').then(function () { location.reload(); }).catch(function (x) { alert(x.message); });
    else if (doe === 'verwijder') { if (confirm('Deze opmerking verwijderen?')) post('/intern/feedback/' + id + '/verwijder').then(function () { location.reload(); }).catch(function (x) { alert(x.message); }); }
    else if (doe === 'reageer') {
      var kaart = b.closest('.fb-kaart'), bestaand = kaart.querySelector('.fb-antwoord'); if (bestaand) { bestaand.remove(); return; }
      var form = document.createElement('form'); form.className = 'fb-antwoord'; form.innerHTML = '<textarea rows="2" placeholder="Schrijf een reactie…" required></textarea><button class="knop klein" type="submit">Reageer</button>';
      form.onsubmit = function (ev) { ev.preventDefault(); post('/intern/feedback', { demo: kaart.dataset.demo, tekst: form.querySelector('textarea').value, parent_id: id }).then(function () { location.reload(); }).catch(function (x) { alert(x.message); }); };
      kaart.appendChild(form); form.querySelector('textarea').focus();
    }
  });
})();
</script>`;
}

const contractCss = `.papier{background:#fff;color:#111;font:11pt/1.5 Calibri,Arial,sans-serif;padding:22mm 20mm;max-width:210mm;margin:0 auto;box-sizing:border-box}.papier h1{font-size:22pt;color:#061638;margin:0 0 4px;letter-spacing:0}.papier .sub{color:#5d6a8c;margin:0 0 18px}.papier h2{font-size:16pt;color:#061638;margin:22px 0 8px}.papier h3{font-size:12.5pt;color:#061638;margin:20px 0 6px;letter-spacing:0}.papier p{margin:0 0 7px}.papier p.cl{display:flex;gap:10px}.papier p.cl b{flex:none;min-width:34px}.papier ol,.papier ul{margin:0 0 8px;padding-left:22px}.papier table{border-collapse:collapse;width:100%;margin:10px 0 14px;font-size:10pt}.papier th,.papier td{border:1px solid #c9d1e6;padding:6px 8px;vertical-align:top;text-align:left}.papier th{background:#eef2ff}.papier .hand{max-height:60px;max-width:100%;display:block}.papier .pagina{break-after:page;height:0}@page{size:A4;margin:0}body.afdruk{margin:0;background:#fff}@media print{.papier{padding:18mm 20mm}}`;
const DOC = require('./docs');
const docCss = `.docgrid{display:grid;grid-template-columns:minmax(320px,450px) 1fr;gap:16px;align-items:start}@media(max-width:1100px){.docgrid{grid-template-columns:minmax(0,1fr)}}.docgrid>*{min-width:0}.docrechts{position:sticky;top:12px}@media(max-width:1100px){.docrechts{position:static}}
@media(max-width:700px){.papier table{display:block;overflow-x:auto}.papier{padding:16px!important}.papier h1{font-size:19pt}.papier .sigdoc{grid-template-columns:1fr}}.papier .veld{background:none}.preview .papier .veld{background:#eef0ff;border-radius:3px;padding:0 2px}.preview .papier{padding:14mm 12mm;max-width:none}.papier small{color:#5d6a8c}.papier .aan th{width:12%;background:#f4f6fc}.papier table.prijs th.r,.papier table.prijs td.r{text-align:right;white-space:nowrap}.papier table.totalen{margin-top:0}.papier table.totalen th{background:#f4f6fc}
.papier .sigdoc{display:grid;grid-template-columns:1fr 1fr;gap:28px;margin-top:8px}.papier .sigdoc>div{border-top:1px solid #8a93ad;padding-top:6px;min-height:84px}.papier .sigdoc .hand{height:50px;max-width:100%;margin:2px 0}
.regelkaart{border:1px solid #dfe5f5;border-radius:12px;padding:10px;margin-bottom:8px;background:#fafbff}.regelrij{display:grid;grid-template-columns:70px 1fr 90px 130px;gap:8px;margin-top:6px}.regelrij label{font-size:11px;color:#5d6a8c;display:block}.regelrij input,.regelrij select,.regelkaart input[type=text],.regelkaart textarea{width:100%}.regelkaart textarea{min-height:0;resize:vertical}@media(max-width:520px){.regelrij{grid-template-columns:1fr 1fr}}
.artkaart{border:1px solid #dfe5f5;border-radius:12px;padding:10px;margin-bottom:8px;background:#fafbff}.artkaart textarea{width:100%;min-height:96px;margin-top:6px;font:inherit}.artkaart .acties{display:flex;gap:8px;align-items:center;margin-top:6px;flex-wrap:wrap}
.papier .kopp{display:flex;justify-content:space-between;align-items:flex-start;gap:20px;border-bottom:2px solid #06DDFC;padding-bottom:12px;margin-bottom:20px}.papier .kopp .logo{height:34px;width:auto;display:block}.papier .kopp-r{text-align:right;font-size:9pt;line-height:1.45;color:#3d4a6b}.papier .adresblok{line-height:1.5;margin:0 0 6px}.papier .tweekol{display:grid;grid-template-columns:1fr 1fr;gap:24px;align-items:start;margin:6px 0 14px}.papier table.meta{margin:0;font-size:10pt}.papier table.meta th{width:42%;background:#f4f6fc;font-weight:600}.papier .datumregel{margin:20px 0 4px;text-align:right}.papier .refs{font-size:9.5pt;color:#5d6a8c;margin:0 0 4px}.papier .onderwerp{margin:14px 0 12px;font-size:12pt;color:#04138E}.papier p.gap{height:10px;margin:0}.papier .voetkaart{margin-top:26px;padding-top:8px;border-top:1px solid #c9d1e6;font-size:9pt;color:#5d6a8c;text-align:center}.papier .noot{font-size:9.5pt;color:#3d4a6b}@media(max-width:700px){.papier .tweekol{grid-template-columns:1fr}.papier .kopp{flex-direction:column}.papier .kopp-r{text-align:left}}@media print{.papier .tweekol{grid-template-columns:1fr 1fr}.papier .kopp{flex-direction:row}.papier .kopp-r{text-align:right}}
.sigpad{border:2px dashed #b9c4e6;border-radius:12px;background:#fff;touch-action:none;width:100%;height:190px;display:block}.papierwrap{background:#e9edf8;border-radius:16px;padding:14px;overflow-x:auto}.papierwrap .papier{box-shadow:0 6px 24px -8px rgba(6,22,56,.35)}.linkdoos{background:#f3f6ff;border:1px solid #d5def5;border-radius:12px;padding:10px 12px;word-break:break-all;font-family:ui-monospace,Menlo,monospace;font-size:13px}`;
const sigScript = () => `<script>(function(){var c=document.getElementById('sigpad');if(!c)return;var ctx=c.getContext('2d'),tekent=false,getekend=false;function maat(){var r=c.getBoundingClientRect(),d=window.devicePixelRatio||1;c.width=Math.round(r.width*d);c.height=Math.round(r.height*d);ctx.scale(d,d);ctx.lineWidth=2.4;ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='#0a1f52'}maat();function pos(e){var r=c.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}}c.addEventListener('pointerdown',function(e){tekent=true;c.setPointerCapture(e.pointerId);var p=pos(e);ctx.beginPath();ctx.moveTo(p.x,p.y);e.preventDefault()});c.addEventListener('pointermove',function(e){if(!tekent)return;var p=pos(e);ctx.lineTo(p.x,p.y);ctx.stroke();getekend=true;e.preventDefault()});function stop(){tekent=false}c.addEventListener('pointerup',stop);c.addEventListener('pointercancel',stop);document.getElementById('sigwis').onclick=function(){ctx.clearRect(0,0,c.width,c.height);getekend=false};document.getElementById('tekenform').onsubmit=function(e){if(!getekend){e.preventDefault();alert('Zet eerst je handtekening. / Please sign first.');return}var t=document.createElement('canvas');t.width=600;t.height=Math.round(600*c.height/c.width);t.getContext('2d').drawImage(c,0,0,t.width,t.height);document.getElementById('sigpng').value=t.toDataURL('image/png')}})();</script>`;

// Sjablonenraster, per groep. Wordt getoond op de pagina Documenten en bij "Nieuw document".
function sjablonenGrid(klant = '', deal = 0) {
  return DOC.GROEPEN.map((g) => `<h2 class="sjgroep">${esc(g)}</h2><div class="sjgrid">${DOC.VOLGORDE.filter((k) => DOC.SOORTEN[k] && !DOC.SOORTEN[k].verborgen && DOC.SOORTEN[k].groep === g && k !== 'rcassa').map((k) => { const x = DOC.SOORTEN[k]; return `<a class="sjkaart" href="/intern/documenten/nieuw?soort=${k}${klant ? '&klant=' + encodeURIComponent(klant) : ''}${deal ? '&deal=' + deal : ''}"><b>${esc(x.label)}</b><span class="uitleg">${esc(x.uitleg)}</span>${x.waarschuwing ? `<small class="label oranje" style="align-self:flex-start">${esc(DOC.WAARSCHUWING)}</small>` : ''}</a>`; }).join('')}</div>`).join('');
}
const bedrijfMelding = (missend, tekst) => (missend && missend.length ? `<div class="paneel waarschuw"><b>${esc(tekst || 'Bedrijfsgegevens ontbreken')}:</b> ${esc(missend.join(', '))}. <a href="/intern/documenten/bedrijfsgegevens">Invullen bij Bedrijfsgegevens</a></div>` : '');

function nieuwDocument(ctx, soort, o = {}) {
  const S = DOC.SOORTEN[soort];
  if (!S || S.verborgen) return `<div class="kop"><div><h1>Nieuw document</h1><p class="ondertitel">Kies een sjabloon</p></div></div>
${o.klant ? `<p class="hulp" style="margin:-8px 0 14px">Voor ${esc(o.klant)}: de gegevens uit het klantenbestand worden ingevuld.</p>` : ''}${bedrijfMelding(o.missend)}${sjablonenGrid(o.klant, o.deal)}
<p><a href="/intern/documenten">Terug naar de documenten</a></p>`;
  return `<div class="kop"><h1>Nieuw: ${esc(S.label)}</h1></div>
${S.waarschuwing ? `<div class="paneel waarschuw"><b>${esc(DOC.WAARSCHUWING)}.</b> De tekst is een standaardopzet en geen juridisch advies.</div>` : ''}${S.bedrijfNodig ? bedrijfMelding(o.missend, 'Nog invullen bij Bedrijfsgegevens (nodig om definitief te maken)') : ''}
<form method="post" action="/intern/documenten/nieuw" class="paneel"><input type="hidden" name="soort" value="${soort}">${o.deal ? `<input type="hidden" name="deal" value="${Number(o.deal)}">` : ''}
<p style="margin:0 0 10px">${esc(S.uitleg)}</p>
<label for="klant">${soort === 'brief' || soort === 'vrij' ? 'Aan wie?' : 'Voor welke klant?'}</label><input type="text" id="klant" name="klant" value="${esc(o.klant || '')}" maxlength="120" required list="klantenlijst" autocomplete="off"><datalist id="klantenlijst">${(o.klanten || []).map((k) => `<option value="${esc(k)}">`).join('')}</datalist>
<p class="note" style="margin:4px 0 0">Kies een klant uit de lijst of typ een nieuwe naam (die komt dan in het klantenbestand). Adres, KvK, btw-nummer en hoofdcontactpersoon komen uit het klantenbestand.</p>
<label for="taal">Taal van het document</label><select id="taal" name="taal"><option value="en" ${soort === 'offerte' ? 'selected' : ''}>English</option><option value="nl" ${soort === 'offerte' ? '' : 'selected'}>Nederlands</option></select>
<p class="note" style="margin:8px 0 0">Je krijgt een standaardopzet met de tekst al ingevuld. Daarna pas je de gegevens, regels en artikelen aan; het voorbeeld rechts werkt mee tijdens het typen.</p>
<p style="margin:14px 0 0"><button class="knop" type="submit">Maak ${esc(S.label.toLowerCase())}</button> <a class="knop licht" href="/intern/documenten/nieuw">Terug</a></p></form>`;
}

// Bibliotheek: sjablonen, daaronder alle documenten
function documentenOverzicht(ctx, { items, groep, zoek, aantalTotaal, missend, sjabloonBestaat, voorstellen = [] }) {
  const lab = (st) => `<span class="label ${st.k}">${esc(st.t)}</span>`;
  const chip = (g, t) => `<a href="/intern/documenten${g ? '?groep=' + encodeURIComponent(g) : ''}" class="${(groep || '') === g ? 'actief' : ''}">${esc(t)}</a>`;
  return `<div class="kop"><div><h1>Documenten</h1><p class="ondertitel">Sjablonen en zakelijke papieren</p></div><div style="display:flex;gap:8px;flex-wrap:wrap"><a class="knop" href="/intern/documenten/nieuw" aria-label="Nieuw document">+ Nieuw document</a><a class="knop licht" href="/intern/documenten/bedrijfsgegevens">Bedrijfsgegevens</a></div></div>
${bedrijfMelding(missend)}
<details class="paneel" ${aantalTotaal ? '' : 'open'}><summary style="cursor:pointer;font-weight:700">Start met een sjabloon (factuur, offerte, overeenkomsten, brief en meer)</summary>${sjablonenGrid()}</details>
${voorstellenBlok(voorstellen)}
<h2 style="margin:18px 0 6px">Mijn documenten</h2>
<div class="chips">${chip('', 'Alles')}${DOC.GROEPEN.map((g) => chip(g, g)).join('')}</div>
<form class="mailzoek" method="get" action="/intern/documenten"><input type="hidden" name="groep" value="${esc(groep)}"><input type="search" name="zoek" value="${esc(zoek)}" placeholder="Zoek op titel, klant of nummer" autocomplete="off"><button class="knop klein licht" type="submit">Zoeken</button></form>
${items.length ? items.map((c) => `<a class="item" href="${c.href}"><b>${esc(c.titel)}</b><span class="label grijs">${esc(c.soort)}</span>${lab(c.status)}${c.geboekt ? '<span class="label groen">in boekhouding</span>' : ''}</a>`).join('') : `<div class="paneel"><p class="leeg" style="margin:0">${aantalTotaal ? 'Niets gevonden met dit filter.' : 'Nog geen documenten. Kies hierboven een sjabloon om te beginnen.'}${sjabloonBestaat ? '' : ' Het sjabloon van de samenwerkingsovereenkomst tussen de oprichters staat niet op de server (<code>data/contracten/samenwerkingsovereenkomst.md</code>).'}</p></div>`}
<div class="paneel"><p class="note" style="margin:0">Alle sjablonen zijn conceptteksten. Laat overeenkomsten, voorwaarden en de verwerkersovereenkomst juridisch controleren, en facturen en btw fiscaal, voordat je ze gebruikt.</p></div>`;
}

// Prijsvoorstellen bij Documenten: de pdf en een knop om er een offerte uit te maken
const datumKort = (iso) => (/^\d{4}-\d{2}-\d{2}$/.test(iso || '') ? new Date(iso + 'T12:00:00Z').toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '');
const docLabel = (st) => (st === 'ondertekend' ? '<span class="label groen">ondertekend</span>' : st === 'verstuurd' ? '<span class="label oranje">verstuurd</span>' : '<span class="label grijs">concept</span>');
function voorstellenBlok(lijst) {
  if (!lijst.length) return '';
  return `<h2 style="margin:18px 0 6px">Prijsvoorstellen</h2>
<div class="deckgrid">${lijst.map((p) => `<div class="paneel deckkaart"><h3 style="margin:0 0 4px">${esc(p.klant)}</h3><p style="margin:0 0 8px;color:var(--zacht)">${esc(p.titel)}${p.datum ? ' · ' + esc(datumKort(p.datum)) : ''}</p>
  ${p.status ? `<p style="margin:0 0 10px"><span class="label ${p.akkoord ? 'groen' : 'oranje'}">${esc(p.status)}</span>${p.offertes.length ? ` <span class="label grijs">${p.offertes.length} ${p.offertes.length === 1 ? 'offerte' : 'offertes'}</span>` : ''}${(p.contracten || []).length ? ` <span class="label grijs">${p.contracten.length} ${p.contracten.length === 1 ? 'contract' : 'contracten'}</span>` : ''}</p>` : ''}
  <div style="display:flex;gap:8px;flex-wrap:wrap">${(p.opties || []).length ? `<a class="knop klein" href="/intern/documenten/prijsvoorstellen/${esc(p.sleutel)}?maak=offerte">Offerte maken</a><a class="knop klein" href="/intern/documenten/prijsvoorstellen/${esc(p.sleutel)}?maak=contract">Contract maken</a>` : `<a class="knop klein licht" href="/intern/documenten/prijsvoorstellen/${esc(p.sleutel)}">Openen</a>`}${p.pdfOk ? `<a class="knop klein licht" href="/intern/documenten/prijsvoorstellen/${esc(p.sleutel)}/pdf" target="_blank" rel="noopener">Bekijk pdf</a>` : ''}</div></div>`).join('')}</div>`;
}
function prijsvoorstelPagina(ctx, p, { fout, maak = '' } = {}) {
  const geld = (n) => '€ ' + Math.round(Number(n) || 0).toLocaleString('nl-NL');
  const bw = p.betaalwijzen || [], opties = p.opties || [];
  const gekozen = (opties.find((o) => o.akkoord) || opties[0] || {}).sleutel;
  const optieHtml = opties.map((o) => `<label class="pv-keuze"><input type="radio" name="optie" value="${esc(o.sleutel)}" ${o.sleutel === gekozen ? 'checked' : ''} required> <b>${esc(o.naam)}</b> · ${geld(o.prijs)} eenmalig${Number(o.maand) ? ` + ${geld(o.maand)} per maand` : ''}${o.akkoord ? ' <span class="label groen">akkoord</span>' : ''}${o.omschrijving ? `<br><small>${esc(o.omschrijving)}</small>` : ''}</label>`).join('');
  const bwHtml = bw.length ? `<h3 style="margin:16px 0 6px">Betaalwijze</h3>${bw.map((b, i) => `<label class="pv-keuze"><input type="radio" name="betaalwijze" value="${esc(b.sleutel)}" ${(p.betaalwijzeGekozen ? b.sleutel === p.betaalwijzeGekozen : i === 0) ? 'checked' : ''} required> <b>${esc(b.naam)}</b>${b.uitleg ? `<br><small>${esc(b.uitleg)}</small>` : ''}</label>`).join('')}` : '';
  return `<div class="kop"><div><h1>${esc(p.titel)}</h1><p class="ondertitel">${esc(p.klant)}${p.datum ? ' · ' + esc(datumKort(p.datum)) : ''}${p.status ? ' · ' + esc(p.status) : ''}</p></div><a class="knop licht" href="/intern/documenten">Terug naar de documenten</a></div>
${fout ? `<div class="paneel"><b>${esc(fout)}</b></div>` : ''}
${p.notitie ? `<div class="paneel"><p style="margin:0">${esc(p.notitie)}</p></div>` : ''}
${opties.length ? `<form method="post" action="/intern/documenten/prijsvoorstellen/${esc(p.sleutel)}/${maak === 'contract' ? 'contract' : 'offerte'}" class="paneel"><h2 style="margin-top:0">${maak === 'contract' ? 'Contract maken' : maak === 'offerte' ? 'Offerte maken' : 'Offerte of contract maken'}</h2>
<p style="margin:0 0 10px">Kies wat de klant neemt. Je krijgt ${maak === 'contract' ? 'een contract' : maak === 'offerte' ? 'een offerte' : 'een offerte of een contract'} als concept, gevuld met de keuze uit dit voorstel. Daarna kun je alles in het document zelf nog aanpassen, ondertekenen en via een link laten tekenen.</p>
<h3 style="margin:10px 0 6px">${opties.length > 1 ? 'Pakket of optie' : 'Optie'}</h3>${optieHtml}${bwHtml}${maak === 'contract' && /r\.?\s*cassa/i.test(p.klant || '') ? `<h3 style="margin:16px 0 6px">Websitepakket</h3><label class="pv-keuze"><input type="radio" name="website" value="0" checked> <b>Uit</b> · zonder website</label><label class="pv-keuze"><input type="radio" name="website" value="1"> <b>Aan</b> · website ralphcassa.com erbij: ${geld(require('./prijsvoorstellen').RCASSA_WEBSITE.eenmalig)} eenmalig + ${geld(require('./prijsvoorstellen').RCASSA_WEBSITE.maand)} per maand<br><small>Alles inclusief: bouw, hosting, onderhoud, https, back-ups, updates, domein en mail bij one.com. Komt in het contract als artikel 2.5 en 7.11.</small></label>` : ''}
<p style="margin:14px 0 0;display:flex;gap:8px;flex-wrap:wrap">${maak === 'contract' ? '' : '<button class="knop" type="submit">Maak offerte</button>'}${maak === 'offerte' ? '' : `<button class="knop" type="submit" formaction="/intern/documenten/prijsvoorstellen/${esc(p.sleutel)}/contract">Maak contract</button>`}</p>
<p class="note" style="margin:8px 0 0">Het contract neemt de prijsregels over uit de offerte van dezelfde optie als die er al is (de laatst afgesproken bedragen), anders uit dit voorstel.${/cassa/i.test(p.klant || '') ? ' Voor R. Cassa is dat het uitgewerkte contract (concept 1), aangepast aan het gekozen pakket en de betaalwijze.' : ''}</p></form>` : ''}
${(p.contracten || []).length ? `<div class="paneel"><h2 style="margin-top:0">Contracten uit dit voorstel</h2>${p.contracten.map((d) => `<a class="item" href="/intern/documenten/${d.id}"><b>${esc(d.titel)}</b><span class="label grijs">${esc(d.keuze.replace(p.titel + ': ', ''))}</span>${docLabel(d.status)}</a>`).join('')}</div>` : ''}
${p.offertes.length ? `<div class="paneel"><h2 style="margin-top:0">Offertes uit dit voorstel</h2>${p.offertes.map((d) => `<a class="item" href="/intern/documenten/${d.id}"><b>${esc(d.titel)}</b><span class="label grijs">${esc(d.keuze.replace(p.titel + ': ', ''))}</span>${docLabel(d.status)}</a>`).join('')}</div>` : ''}
${p.pdfOk ? `<div class="paneel"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px"><h2 style="margin:0">Het voorstel</h2><span><a href="/intern/documenten/prijsvoorstellen/${esc(p.sleutel)}/pdf" target="_blank" rel="noopener">Op volledig scherm</a> · <a href="/intern/documenten/prijsvoorstellen/${esc(p.sleutel)}/pdf?download=1">Download</a></span></div><iframe class="pv-pdf" src="/intern/documenten/prijsvoorstellen/${esc(p.sleutel)}/pdf" title="${esc(p.titel)}"></iframe></div>` : '<div class="paneel"><p class="leeg" style="margin:0">De pdf van dit voorstel staat niet op de server.</p></div>'}`;
}

function bedrijfsPagina(ctx, b, { ok, fout } = {}) {
  const missend = DOC.bedrijfMissend(b);
  return `<div class="kop"><div><h1>Bedrijfsgegevens</h1><p class="ondertitel">Voor facturen, brieven en overeenkomsten</p></div><a class="knop licht" href="/intern/documenten">Terug naar de documenten</a></div>
${ok ? '<div class="paneel"><b>De bedrijfsgegevens zijn opgeslagen.</b> Concepten nemen ze automatisch over; definitieve documenten blijven zoals ze waren.</div>' : ''}${fout ? `<div class="paneel"><b>${esc(fout)}</b></div>` : ''}
${missend.length ? `<div class="paneel waarschuw"><b>Nog niet ingevuld:</b> ${esc(missend.join(', '))}. Zonder deze gegevens kun je geen factuur definitief maken. Vul alleen in wat klopt; er wordt niets voorgevuld of verzonnen.</div>` : '<div class="paneel"><b>Alle gegevens voor facturen zijn ingevuld.</b></div>'}
<form method="post" action="/intern/documenten/bedrijfsgegevens" class="paneel rij"><div class="twee">${DOC.BEDRIJF_VELDEN.map((x) => `<div><label for="b_${x.key}">${esc(x.label)}${x.nodig && !String(b[x.key] || '').trim() ? ' <span class="label oranje">ontbreekt</span>' : ''}</label><input type="text" id="b_${x.key}" name="${x.key}" value="${esc(b[x.key])}" maxlength="120" autocomplete="off">${x.hint ? `<small style="color:var(--zacht,#5d6a8c)">${esc(x.hint)}</small>` : ''}</div>`).join('')}</div>
<p style="margin:14px 0 0"><button class="knop" type="submit">Opslaan</button></p></form>`;
}

function documentPagina(ctx, d, data, o) {
  const S = DOC.SOORTEN[d.soort], hand = o.hand, vergrendeld = o.vergrendeld, dis = vergrendeld ? 'disabled' : '', doc = DOC.rendeer(d, data, hand, { bewerk: !vergrendeld }), missen = DOC.leeg(d, data);
  const tekenen = S.tekenen !== false, intivo = hand.menno || hand.cj, klaar = d.status === 'ondertekend', definitief = d.status === 'definitief';
  const tijd = (ms) => new Date(ms).toLocaleString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Amsterdam' });
  const meldingen = { opgeslagen: 'De gegevens zijn opgeslagen.', regels: 'De regels zijn opgeslagen.', artikelen: 'De artikelen zijn opgeslagen.', getekend: 'Je handtekening is vastgelegd.', verstuurd: 'De ondertekenlink staat klaar. Stuur hem naar de klant.', concept: 'Het document staat weer als concept.', definitief: 'Het document is definitief. Je kunt het opslaan als pdf.', gedupliceerd: 'Dit is een kopie als nieuw concept, met een nieuw nummer en de datum van vandaag.', uitvoorstel: 'De offerte is gemaakt uit het prijsvoorstel. Controleer de gegevens, regels en artikelen voordat je ondertekent en verstuurt.', contractuitvoorstel: 'Het contract is gemaakt uit het prijsvoorstel. Klik in het document om aan te passen. De gegevens van de klant (adres, KvK-nummer, wie tekent) komen uit het klantenbestand; ontbreekt er iets, vul het daar aan en klik op Klantgegevens overnemen. Laat het contract controleren voordat jullie tekenen.', klantgegevens: 'De klantgegevens zijn overgenomen uit het klantenbestand.' };
  const lab = klaar ? '<span class="label groen">ondertekend door beide partijen</span>' : definitief ? '<span class="label groen">definitief</span>' : d.status === 'verstuurd' ? '<span class="label oranje">verstuurd, wacht op de klant</span>' : intivo ? '<span class="label oranje">door Intivo ondertekend, nog niet verstuurd</span>' : '<span class="label grijs">concept</span>';
  const live = vergrendeld ? '' : ' data-live';
  const velden = `<form method="post" action="/intern/documenten/${d.id}/opslaan" class="paneel"${live}><h2 style="margin-top:0">Gegevens<span class="livestatus"></span></h2>
<label for="g_titel">Titel van het document</label><input type="text" id="g_titel" name="titel" value="${esc(data.titel)}" maxlength="160" ${dis}>
<div class="twee"><div><label for="g_klant">Klant</label><input type="text" id="g_klant" name="klant" value="${esc(data.klant)}" maxlength="120" ${dis}></div><div><label for="g_email">E-mail van de klant</label><input type="text" id="g_email" name="email" value="${esc(data.email)}" maxlength="120" ${dis}></div></div>
<div class="twee">${S.velden.map((x) => `<div><label for="v_${x.key}">${esc(x.label)}${S.verplicht.includes(x.key) ? '' : ''}</label><input type="${x.type === 'date' ? 'date' : 'text'}" id="v_${x.key}" name="${x.key}" value="${esc((data.velden || {})[x.key] ?? '')}" maxlength="120" ${dis}></div>`).join('')}</div>
${vergrendeld ? '' : '<p style="margin:12px 0 0"><button class="knop" type="submit">Gegevens opslaan</button></p>'}</form>${vergrendeld ? '' : `<form method="post" action="/intern/documenten/${d.id}/klantgegevens" class="paneel" style="padding:12px 18px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><button class="knop klein licht" type="submit">Klantgegevens overnemen uit het klantenbestand</button><span class="note">${d.relatie_id ? `Adres, KvK, btw-nummer en contactpersoon van <a href="/intern/klanten/${d.relatie_id}">${esc(data.klant)}</a>.` : 'Zet de klant in het klantenbestand als die er nog niet in staat.'}</span></form>`}`;
  const regelRij = (r, i) => `<div class="regelkaart"><textarea name="r${i}_o" rows="2" placeholder="Omschrijving (Enter voor een nieuwe regel)" maxlength="300" ${dis}>${esc(r.o)}</textarea><div class="regelrij"><div><label>Aantal</label><input type="text" name="r${i}_n" value="${esc(r.aantal)}" ${dis}></div><div><label>Eenheid</label><input type="text" name="r${i}_e" value="${esc(r.eenheid)}" ${dis}></div><div><label>Prijs (€${S.factuur ? ', excl. btw' : ''})</label><input type="text" name="r${i}_p" value="${esc(r.prijs)}" placeholder="0,00" inputmode="decimal" ${dis}></div>${S.factuur ? `<div><label>Btw</label><select name="r${i}_b" ${dis}>${DOC.FACT_BTW.map((x) => `<option value="${x.code}" ${(r.btw || '21') === x.code ? 'selected' : ''}>${x.label}</option>`).join('')}</select></div>` : `<div><label>Soort</label><select name="r${i}_s" ${dis}>${[['eenmalig', 'Eenmalig'], ['maandelijks', 'Per maand'], ['variabel', 'Op verbruik']].map(([k, l]) => `<option value="${k}" ${r.soort === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>`}</div></div>`;
  const lege = S.factuur ? [{ o: '', aantal: '1', eenheid: '', prijs: '', soort: 'eenmalig', btw: '21' }, { o: '', aantal: '1', eenheid: '', prijs: '', soort: 'eenmalig', btw: '21' }] : [{ o: '', aantal: '1', eenheid: '', prijs: '', soort: 'eenmalig' }, { o: '', aantal: '1', eenheid: '', prijs: '', soort: 'maandelijks' }];
  const regels = S.regels ? `<form method="post" action="/intern/documenten/${d.id}/regels" class="paneel"${live}><h2 style="margin-top:0">${S.factuur ? 'Factuurregels' : 'Prijsregels'}<span class="livestatus"></span></h2><p class="note" style="margin:0 0 10px">${S.factuur ? 'Prijzen per eenheid zonder btw; de btw wordt per tarief over het totaal berekend, op de cent. Kies per regel 21%, 9%, 0%, vrijgesteld of verlegd.' : 'Bedragen zonder btw.'} Laat een omschrijving leeg om een regel te verwijderen.</p><div data-regels>${(data.regels || []).concat(vergrendeld ? [] : lege).map(regelRij).join('')}</div>${vergrendeld ? '' : '<p style="margin:12px 0 0;display:flex;gap:8px;flex-wrap:wrap"><button class="knop" type="submit">Regels opslaan</button><button class="knop licht" type="button" data-regelplus>+ Regel toevoegen</button></p>'}</form>` : '';
  const arts = `<form method="post" action="/intern/documenten/${d.id}/artikelen" class="paneel"${live}><h2 style="margin-top:0">${S.layout === 'brief' ? 'Tekst' : 'Artikelen'}<span class="livestatus"></span></h2><p class="note" style="margin:0 0 10px">Pas de tekst aan. Een regel met <code>- </code> wordt een opsommingsteken. Met <code>{{klant}}</code>, <code>{{datum}}</code> en de andere veldnamen zet je gegevens in de tekst${S.kop ? '; <code>{{iban}}</code>, <code>{{kvk}}</code>, <code>{{btwnr}}</code> en <code>{{bedrijfsnaam}}</code> komen uit de bedrijfsgegevens' : ''}. Tekst tussen [vierkante haken] is een aanwijzing: vervang of verwijder die.</p>${(data.artikelen || []).map((a, i) => `<div class="artkaart"><input type="hidden" name="a${i}_y" value="${esc(a.type || '')}"><input type="text" name="a${i}_t" value="${esc(a.t)}" maxlength="160" placeholder="Kopje (mag leeg)" ${dis}><textarea name="a${i}_x" ${dis}>${esc(a.x)}</textarea>${a.type === 'prijs' ? `<p class="note" style="margin:4px 0 0">Onder dit artikel staat de ${S.factuur ? 'factuurtabel met de totalen' : 'prijstabel'}.</p>` : ''}${vergrendeld ? '' : `<div class="acties"><button class="knop klein licht" type="submit" name="actie" value="up${i}">↑</button><button class="knop klein licht" type="submit" name="actie" value="down${i}">↓</button><label style="display:flex;gap:6px;align-items:center;font-size:14px"><input type="checkbox" name="a${i}_d" value="1" style="width:auto"> verwijderen</label></div>`}</div>`).join('')}${vergrendeld ? '' : '<p style="margin:12px 0 0;display:flex;gap:8px;flex-wrap:wrap"><button class="knop" type="submit">Opslaan</button><button class="knop licht" type="submit" name="actie" value="nieuw">+ Nieuw artikel</button></p>'}</form>`;
  const rij = (naam, x) => (x ? `<div class="item" style="cursor:default"><b>${esc(naam)}</b><span class="label groen">ondertekend</span><br><small>${esc(tijd(x.tijd))}</small></div>` : `<div class="item" style="cursor:default"><b>${esc(naam)}</b><span class="label oranje">nog niet ondertekend</span></div>`);
  const mailto = o.link ? `mailto:${encodeURIComponent(data.email || '')}?subject=${encodeURIComponent(data.titel)}&body=${encodeURIComponent(`Beste ${(data.velden || {}).contact || ''},\n\nHierbij ${d.soort === 'offerte' ? 'onze offerte' : 'het document'} "${data.titel}". Je kunt het online lezen en ondertekenen via deze link:\n${o.link}\n\nMet vriendelijke groet,\nIntivo`)}` : '';
  const teken = `<div class="paneel"><h2 style="margin-top:0">Ondertekenen en versturen</h2>${rij((data.bedrijf && data.bedrijf.naam ? data.bedrijf.naam : 'Intivo') + ' (Menno of C.J.)', intivo)}${rij(data.klant || 'Klant', hand.klant)}
${o.ik && !hand[o.ik] ? (missen.length ? `<p class="note" style="margin:12px 0 0"><b>Eerst invullen:</b> ${esc(missen.join(', '))}.</p>` : `<form method="post" action="/intern/documenten/${d.id}/teken" id="tekenform" style="margin-top:14px"><label>Teken hier met je vinger of muis</label><canvas id="sigpad" class="sigpad" aria-label="Veld voor je handtekening"></canvas><input type="hidden" name="png" id="sigpng"><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:8px"><button type="button" class="knop klein licht" id="sigwis">Opnieuw tekenen</button><label style="display:flex;gap:6px;align-items:center;font-size:14px"><input type="checkbox" name="akkoord" value="1" style="width:auto" required> Ik heb het document gelezen en onderteken namens Intivo.</label></div><p style="margin:12px 0 0;display:flex;gap:8px;flex-wrap:wrap">${tekenen && S.tekenen !== false && !hand.klant ? '<button class="knop" type="submit" name="na" value="mail">Ondertekenen en verzenden</button><button class="knop licht" type="submit">Alleen ondertekenen</button>' : '<button class="knop" type="submit">Ondertekenen namens Intivo</button>'}</p>${!hand.klant ? '<p class="note" style="margin:8px 0 0">Ondertekenen en verzenden: je tekent en de mail aan de klant staat klaar in Mail, met de pdf als bijlage. Er wordt nog niets verstuurd.</p>' : ''}</form>`) : ''}
${intivo && !klaar && !o.link ? (missen.length ? '' : `<form method="post" action="/intern/documenten/${d.id}/versturen" style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap"><button class="knop" type="submit" name="na" value="mail">Verzenden naar de klant</button><button class="knop licht" type="submit">Alleen link maken</button></form><p class="note" style="margin:8px 0 0">Verzenden naar de klant: de mail staat klaar in Mail, met de pdf als bijlage. Er wordt nog niets verstuurd.</p>`) : ''}
${o.link ? `<div style="margin-top:14px"><label>Ondertekenlink voor de klant</label><div class="linkdoos" id="lnk">${esc(o.link)}</div><p style="margin:10px 0 0;display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="knop klein" onclick="navigator.clipboard&&navigator.clipboard.writeText(document.getElementById('lnk').textContent).then(function(){this.textContent='Gekopieerd'}.bind(this))">Link kopiëren</button><a class="knop klein" href="/intern/mail/nieuw?doc=${d.id}">Mail opstellen in intern</a><a class="knop klein licht" href="${mailto}">Eigen mailprogramma</a></p><p class="note" style="margin:8px 0 0">Jij verstuurt de mail zelf. De klant hoeft niet in te loggen en kan lezen, tekenen en een pdf opslaan.</p></div>` : ''}
${vergrendeld && !klaar ? `<form method="post" action="/intern/documenten/${d.id}/concept" onsubmit="return confirm('Handtekeningen wissen en de link intrekken? Daarna kun je weer aanpassen.')" style="margin-top:14px"><button class="knop klein licht" type="submit">Terug naar concept (wis handtekeningen en link)</button></form>` : ''}
${!vergrendeld ? `<form method="post" action="/intern/documenten/${d.id}/verwijder" onsubmit="return confirm('Dit concept verwijderen?')" style="margin-top:14px"><button class="knop klein licht" type="submit">Concept verwijderen</button></form>` : ''}
${klaar ? `<details style="margin-top:14px"><summary style="font-weight:700;cursor:pointer">Controlegegevens</summary><div style="font-size:13px;margin-top:8px;overflow-wrap:anywhere"><p style="margin:0 0 6px">Controlecijfer van de tekst (sha256): <code>${esc(d.hash)}</code></p>${['menno', 'cj', 'klant'].filter((k) => hand[k]).map((k) => `<p style="margin:0 0 6px">${esc(hand[k].naam)}: ${esc(tijd(hand[k].tijd))}, vanaf ${esc(hand[k].ip)}</p>`).join('')}<p class="note" style="margin:0">Het controlecijfer is voor alle handtekeningen hetzelfde: ze zijn onder exact dezelfde tekst gezet.</p></div></details>` : ''}</div>`;
  // documenten zonder handtekening: concept of definitief, en bij een factuur boeken in de boekhouding
  const afronden = `<div class="paneel"><h2 style="margin-top:0">Status</h2><p style="margin:0 0 10px">${lab}</p>
${!definitief ? (missen.length ? `<p class="note" style="margin:0 0 10px"><b>Eerst invullen:</b> ${esc(missen.join(', '))}.</p>` : '') + (S.bedrijfNodig && o.missend.length ? `<p class="note" style="margin:0 0 10px"><b>Bedrijfsgegevens nodig:</b> ${esc(o.missend.join(', '))}.</p>` : '') + `<form method="post" action="/intern/documenten/${d.id}/definitief" onsubmit="return confirm('Definitief maken? Daarna kun je de tekst en bedragen niet meer wijzigen, tenzij je terug gaat naar concept.')"><button class="knop" type="submit">Definitief maken</button></form><p class="note" style="margin:8px 0 0">Definitief betekent: vergrendeld, klaar om als pdf te bewaren of te versturen. Een concept wordt automatisch bewaard.</p>` : ''}
${S.factuur && definitief ? (o.boeking ? `<p style="margin:0 0 10px"><span class="label groen">in de boekhouding</span> <a href="/intern/boekhouding/${o.boeking}">Bekijk de boeking</a></p>` : `<form method="post" action="/intern/documenten/${d.id}/boek" style="margin:0 0 10px"><button class="knop" type="submit">Boek als inkomst</button></form><p class="note" style="margin:0 0 10px">Maakt in de boekhouding één boeking met een regel per btw-tarief (${d.soort === 'creditnota' ? 'negatief, als creditering' : 'nog niet betaald'}). Markeer hem daar als betaald zodra het geld binnen is.</p>`) : ''}
${definitief && !o.boeking ? `<form method="post" action="/intern/documenten/${d.id}/concept" onsubmit="return confirm('Terug naar concept? Daarna kun je het document weer aanpassen.')"><button class="knop klein licht" type="submit">Terug naar concept</button></form>` : ''}${definitief && o.boeking ? '<p class="note" style="margin:0">Dit document staat in de boekhouding en is daarom vergrendeld. Voor een correctie maak je een creditnota.</p>' : ''}
${!vergrendeld ? `<form method="post" action="/intern/documenten/${d.id}/verwijder" onsubmit="return confirm('Dit concept verwijderen?')" style="margin-top:14px"><button class="knop klein licht" type="submit">Concept verwijderen</button></form>` : ''}</div>`;
  const liveScript = `<script>(function(){
  var t;function post(f){var st=f.querySelector('.livestatus');if(st)st.textContent='Opslaan…';var ds=document.getElementById('docstatus');if(ds)ds.textContent='Opslaan…';fetch(f.action,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded','X-Live':'1'},body:new URLSearchParams(new FormData(f))}).then(function(r){return r.json()}).then(function(j){if(!j.ok)throw 0;var p=document.querySelector('.papierwrap .papier');if(p)p.innerHTML=j.html;if(st)st.textContent='Bewaard als concept';if(ds)ds.textContent='Bewaard';if(/\\/regels$/.test(f.action)){var gat=false,leeg=false;f.querySelectorAll('textarea[name$="_o"]').forEach(function(x){if(!x.value.trim())leeg=true;else if(leeg)gat=true});if(gat)location.reload()}}).catch(function(){if(st)st.textContent='Niet bewaard: gebruik de knop Opslaan';if(ds)ds.textContent='Niet bewaard, probeer opnieuw'})}
  document.querySelectorAll('form[data-live]').forEach(function(f){f.addEventListener('input',function(e){if(e.target.type==='checkbox')return;clearTimeout(t);t=setTimeout(function(){post(f)},700)})});
  document.querySelectorAll('[data-regelplus]').forEach(function(b){b.onclick=function(){var w=b.closest('form').querySelector('[data-regels]'),k=w.querySelectorAll('.regelkaart'),laatste=k[k.length-1],n=laatste.cloneNode(true),i=k.length;n.querySelectorAll('input,select,textarea').forEach(function(x){x.name=x.name.replace(/^r\\d+_/,'r'+i+'_');if(x.tagName!=='SELECT'){x.value=/_n$/.test(x.name)?'1':''}});w.appendChild(n);n.querySelector('textarea,input').focus()}});
})();</script>`;
  // Bewerken in het document: klik op een onderdeel, er verschijnt een invulvak over die plek; bij Klaar/Enter/wegklikken wordt het veld in de formulieren hieronder gezet en vanzelf bewaard
  const bewerkScript = vergrendeld ? '' : `<script>(function(){var vlak=document.getElementById('docvlak');if(!vlak)return;var open=null;
function veld(k){return document.querySelector('form[data-live] [name="'+k+'"]')}
function sluit(bewaar){if(!open)return;var o=open;open=null;if(bewaar&&o.inv.value!==o.veld.value){o.veld.value=o.inv.value;o.veld.dispatchEvent(new Event('input',{bubbles:true}));o.el.classList.add('ebezig')}o.doos.remove()}
vlak.addEventListener('click',function(ev){var el=ev.target.closest('[data-e]');if(!el||!vlak.contains(el)||el.closest('.edoos'))return;ev.preventDefault();if(open&&open.el===el)return;sluit(true);var k=el.dataset.e,v=veld(k);if(!v)return;
var r=el.getBoundingClientRect(),w=vlak.getBoundingClientRect(),lang=v.tagName==='TEXTAREA',kies=v.tagName==='SELECT',inv;
var doos=document.createElement('div');doos.className='edoos';
if(kies){inv=document.createElement('select');inv.innerHTML=v.innerHTML;inv.value=v.value}else if(lang){inv=document.createElement('textarea')}else{inv=document.createElement('input');inv.type=v.type==='date'?'date':'text'}
if(!kies)inv.value=v.value;doos.appendChild(inv);
var lab=v.id&&document.querySelector('label[for="'+v.id+'"]'),hulp=document.createElement('div');hulp.className='ehulp';
hulp.innerHTML='<span>'+(lab?'<b>'+lab.textContent+'</b> · ':'')+(lang?'Ctrl+Enter is klaar, Esc annuleert'+(/_x$/.test(k)?'. Regel met "- " wordt een opsomming, **vet**, {{klant}} vult de klant in':''):'Enter is klaar, Esc annuleert')+'</span><button type="button" class="knop klein">Klaar</button>';
doos.appendChild(hulp);
var bw=Math.max(200,Math.min(w.width-16,Math.max(r.width+16,lang?360:240)));doos.style.width=bw+'px';doos.style.left=Math.max(0,Math.min(r.left-w.left+vlak.scrollLeft-8,vlak.scrollLeft+w.width-bw-8))+'px';doos.style.top=(r.top-w.top+vlak.scrollTop-8)+'px';
vlak.appendChild(doos);var cs=getComputedStyle(el);inv.style.fontSize=cs.fontSize;inv.style.fontWeight=cs.fontWeight;inv.style.lineHeight=cs.lineHeight;
if(lang){var groei=function(){inv.style.height='auto';inv.style.height=Math.max(inv.scrollHeight+2,r.height+16)+'px'};inv.addEventListener('input',groei);groei()}
open={el:el,veld:v,inv:inv,doos:doos};inv.focus();if(!lang&&!kies&&inv.select)inv.select();
hulp.querySelector('button').onclick=function(){sluit(true)};
inv.addEventListener('keydown',function(e){if(e.key==='Escape'){e.preventDefault();sluit(false)}else if(e.key==='Enter'&&(!lang||e.ctrlKey||e.metaKey)){e.preventDefault();sluit(true)}});
if(kies)inv.addEventListener('change',function(){sluit(true)})});
document.addEventListener('mousedown',function(e){if(open&&!open.doos.contains(e.target)&&e.target.closest('[data-e]')!==open.el)sluit(true)});
})();</script>`;
  return `<style>${contractCss}${docCss}
.docbewerk{display:grid;grid-template-columns:minmax(0,1fr) minmax(280px,380px);gap:16px;align-items:start}@media(max-width:1100px){.docbewerk{grid-template-columns:minmax(0,1fr)}}.docbewerk>*{min-width:0}
.docuitleg{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center;margin:0 0 8px;font-size:14px;color:#5d6a8c}.docuitleg b{color:#061638}#docstatus{font-weight:700;color:#0b7a3e}
#docvlak{position:relative}.bewerkbaar [data-e]{cursor:text;border-radius:4px;transition:background .15s,box-shadow .15s}.bewerkbaar [data-e]:hover{background:rgba(0,52,253,.06);box-shadow:0 0 0 2px rgba(0,52,253,.25)}.bewerkbaar .ebezig{background:rgba(2,249,254,.15)}.bewerkbaar .eleeg{color:#9aa4bf;font-style:italic}
.edoos{position:absolute;z-index:20;background:#fff;border:2px solid #0034FD;border-radius:10px;box-shadow:0 10px 30px -10px rgba(6,22,56,.45);padding:6px}.edoos input,.edoos textarea,.edoos select{width:100%;box-sizing:border-box;border:0;outline:0;padding:4px 6px;font-family:Calibri,Arial,sans-serif;color:#111;background:#fff;resize:vertical}.edoos textarea{min-height:80px}
.ehulp{display:flex;justify-content:space-between;align-items:center;gap:8px;border-top:1px solid #eef1f8;margin-top:6px;padding-top:6px;font-size:12px;color:#5d6a8c}.uitgebreid summary{cursor:pointer;font-weight:700}.uitgebreid[open] summary{margin-bottom:12px}.uitgebreid .paneel{box-shadow:none;border:1px solid #e3e7f1}</style>
<div class="kop"><div><h1>${esc(data.titel)}</h1><span class="label grijs">${esc(S.label)}</span> ${lab}</div><div style="display:flex;gap:8px;flex-wrap:wrap"><a class="knop klein" href="/intern/documenten/${d.id}/document?print=1" target="_blank" rel="noopener">Opslaan als pdf</a><a class="knop klein licht" href="/intern/mail/nieuw?doc=${d.id}">Mailen als pdf</a><form method="post" action="/intern/documenten/${d.id}/dupliceer" style="display:inline"><button class="knop klein licht" type="submit">Dupliceren</button></form><a class="knop klein licht" href="/intern/documenten">Terug</a></div></div>
${o.ok && meldingen[o.ok] ? `<div class="paneel"><b>${esc(meldingen[o.ok])}</b></div>` : ''}${data.bron && data.bron.voorstel ? `<p class="note" style="margin:0 0 10px">Gemaakt uit prijsvoorstel: <a href="/intern/documenten/prijsvoorstellen/${esc(data.bron.voorstel)}">${esc(data.bron.omschrijving || data.bron.voorstel)}</a></p>` : ''}${o.fout ? `<div class="paneel"><b>${esc(o.fout)}</b></div>` : ''}
${S.waarschuwing && !klaar ? `<div class="paneel waarschuw"><b>${esc(DOC.WAARSCHUWING)}.</b> De tekst is een standaardopzet; pas hem aan voor jullie situatie.</div>` : ''}
${bedrijfMelding(o.missend, S.bedrijfNodig ? 'Bedrijfsgegevens ontbreken (nodig om definitief te maken)' : 'In het briefhoofd ontbreekt')}
${vergrendeld && tekenen && !definitief ? (klaar ? '<div class="paneel"><p style="margin:0">Dit document is door beide partijen ondertekend en staat vast. Voor een wijziging maak je een nieuw document (bijvoorbeeld met Dupliceren).</p></div>' : '<div class="paneel"><p style="margin:0">Er staat al een handtekening onder dit document. Daarom is het vergrendeld. Met "Terug naar concept" onderaan kun je het weer aanpassen.</p></div>') : ''}${definitief ? '<div class="paneel"><p style="margin:0">Dit document is definitief en daarom vergrendeld. Met "Terug naar concept" kun je het weer aanpassen.</p></div>' : ''}
<div class="docbewerk"><div>${vergrendeld ? '' : '<p class="docuitleg"><span><b>Klik op een tekst in het document</b> om hem aan te passen. Wijzigingen worden vanzelf bewaard.</span><span id="docstatus"></span></p>'}<div class="papierwrap preview" id="docvlak"><main class="papier${vergrendeld ? '' : ' bewerkbaar'}">${doc.html}</main></div></div>
<div>${tekenen ? teken : afronden}<details class="paneel uitgebreid"><summary>${vergrendeld ? 'Gegevens, regels en artikelen bekijken' : 'Uitgebreid bewerken: e-mail van de klant, regels en artikelen toevoegen, verplaatsen of verwijderen'}</summary>${velden}${regels}${arts}</details></div></div>${tekenen ? sigScript() : ''}${liveScript}${bewerkScript}`;
}

// Pagina voor de klant: lezen, ondertekenen, pdf. Zonder inloggen, via de geheime link.
function publiekDocument(d, data, hand, o) {
  const nl = data.taal !== 'en', doc = DOC.rendeer(d, data, hand), klaar = Boolean(hand.klant);
  const x = nl ? { lees: 'Lees het document, vul je naam in en teken onderaan.', naam: 'Je naam', ok: 'Ik heb het document gelezen en ga akkoord.', teken: 'Teken hier met je vinger of muis', wis: 'Opnieuw tekenen', knop: 'Ondertekenen', klaar: 'Bedankt, het document is ondertekend.', pdf: 'Opslaan als pdf', van: 'Van Intivo' } : { lees: 'Read the document, enter your name and sign below.', naam: 'Your name', ok: 'I have read the document and agree.', teken: 'Sign here with your finger or mouse', wis: 'Sign again', knop: 'Sign', klaar: 'Thank you, the document has been signed.', pdf: 'Save as PDF', van: 'From Intivo' };
  return `<!doctype html><html lang="${nl ? 'nl' : 'en'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(data.titel)}</title><style>${contractCss}${docCss}
body{margin:0;background:#eef1fa;font-family:Lato,Arial,sans-serif;color:#061638}.bovenbalk{background:#061638;color:#fff;padding:14px 18px;font-weight:700;letter-spacing:.04em}.wrap{max-width:900px;margin:0 auto;padding:16px}.kaart{background:#fff;border-radius:16px;padding:18px;margin:16px 0;box-shadow:0 6px 24px -10px rgba(6,22,56,.3)}label{display:block;font-weight:700;margin:10px 0 4px}input[type=text]{width:100%;font:inherit;font-size:16px;padding:10px;border:1px solid #c9d1e6;border-radius:10px;box-sizing:border-box}.knop{font:inherit;font-weight:700;background:#0034fd;color:#fff;border:0;border-radius:10px;padding:11px 18px;cursor:pointer;font-size:16px}.knop.licht{background:#fff;color:#061638;border:1px solid #c9d1e6}.fout{background:#fde4e0;color:#8f2a1d;border-radius:10px;padding:10px 12px}.goed{background:#dff3e7;color:#0d5c33;border-radius:10px;padding:10px 12px;font-weight:700}@media print{.bovenbalk,.nietprint{display:none}.wrap{padding:0}.kaart{box-shadow:none;margin:0;padding:0}}</style></head><body>
<div class="bovenbalk nietprint">INTIVO</div><div class="wrap">${o.fout ? `<div class="fout">${esc(o.fout)}</div>` : ''}${klaar ? `<div class="goed nietprint">✓ ${x.klaar}</div>` : `<div class="kaart nietprint"><p style="margin:0">${x.lees}</p></div>`}
<div class="kaart" style="padding:0;overflow:hidden"><main class="papier">${doc.html}</main></div>
${klaar ? `<p class="nietprint"><button class="knop" onclick="window.print()">${x.pdf}</button></p>` : `<form method="post" id="tekenform" class="kaart nietprint"><label for="naam">${x.naam}</label><input type="text" id="naam" name="naam" maxlength="80" required autocomplete="name"><label>${x.teken}</label><canvas id="sigpad" class="sigpad"></canvas><input type="hidden" name="png" id="sigpng"><input type="hidden" name="hash" value="${esc(doc.hash)}"><p style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><button type="button" class="knop licht" id="sigwis">${x.wis}</button><label style="display:flex;gap:8px;align-items:center;font-weight:400;margin:0"><input type="checkbox" name="akkoord" value="1" required style="width:20px;height:20px"> ${x.ok}</label></p><p style="margin:12px 0 0"><button class="knop" type="submit">${x.knop}</button></p></form>`}</div>${klaar ? '' : sigScript()}</body></html>`;
}

function contractPagina(ctx, c, { velden, velddef, doc, secties = [], hand, ik, fout, klaar, ok }) {
  const groepen = [...new Set(velddef.map((d) => d.groep))];
  const vergrendeld = Object.keys(hand).length > 0;
  const naam = { menno: 'Menno van de Linde', cj: 'C.J. Kam' };
  const tijd = (ms) => new Date(ms).toLocaleString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Amsterdam' });
  const rij = (k) => (hand[k] ? `<div class="item" style="cursor:default"><b>${esc(naam[k])}</b><span class="label groen">ondertekend</span><br><small>${esc(tijd(hand[k].tijd))}</small></div>` : `<div class="item" style="cursor:default"><b>${esc(naam[k])}</b><span class="label oranje">nog niet ondertekend</span></div>`);
  const meldingen = { opgeslagen: 'De gegevens zijn opgeslagen.', getekend: 'Je handtekening is vastgelegd.', artikel: 'Het artikel is opgeslagen.', hersteld: 'Het artikel is teruggezet naar het originele sjabloon.', gewist: 'De handtekeningen zijn gewist. Je kunt de gegevens weer wijzigen.' };
  return `<style>${contractCss}.sigpad{border:2px dashed #b9c4e6;border-radius:12px;background:#fff;touch-action:none;width:100%;height:190px;display:block}.veldgroep{margin-bottom:16px}.veldgroep h3{font-size:15px;margin:0 0 8px}.papierwrap{background:#e9edf8;border-radius:16px;padding:14px;overflow-x:auto}.papierwrap .papier{box-shadow:0 6px 24px -8px rgba(6,22,56,.35)}@media(max-width:800px){.papier{padding:14px}}</style>
<div class="kop"><div><h1>${esc(c.titel)}</h1>${c.status === 'ondertekend' ? '<span class="label groen">ondertekend door beiden</span>' : c.status === 'in ondertekening' ? '<span class="label oranje">in ondertekening</span>' : '<span class="label grijs">concept</span>'}</div>
<div style="display:flex;gap:8px;flex-wrap:wrap"><a class="knop klein" href="/intern/contracten/${c.id}/document?print=1" target="_blank" rel="noopener">Opslaan als pdf</a><a class="knop klein licht" href="/intern/contracten/${c.id}/document" target="_blank" rel="noopener">Openen in nieuw tabblad</a></div></div>
${ok && meldingen[ok] ? `<div class="paneel"><b>${esc(meldingen[ok])}</b></div>` : ''}${fout ? `<div class="paneel"><b>${esc(fout)}</b></div>` : ''}
${c.status !== 'ondertekend' ? `<div class="paneel waarschuw"><b>${esc(DOC.WAARSCHUWING)}.</b> Laat de tekst controleren voordat jullie tekenen.</div>` : ''}
<div class="paneel"><h2 style="margin-top:0">Gegevens invullen</h2>${vergrendeld ? `<p class="note" style="margin:0 0 10px">Er staat al een handtekening onder dit contract. Daarom zijn de gegevens vergrendeld.${c.status === 'ondertekend' ? ' Beide partijen hebben getekend; het contract staat vast.' : ''}</p>` : '<p class="note" style="margin:0 0 10px">Pas hier de gegevens aan. Het contract hieronder past zich aan na het opslaan. Zodra iemand tekent, worden de gegevens vergrendeld.</p>'}
<form method="post" action="/intern/contracten/${c.id}/velden" class="rij">${groepen.map((g) => `<div class="veldgroep"><h3>${esc(g)}</h3><div class="twee">${velddef.filter((d) => d.groep === g).map((d) => `<div><label for="v_${d.key}">${esc(d.label)}</label><input type="text" id="v_${d.key}" name="${d.key}" value="${esc(velden[d.key] ?? d.standaard)}" ${vergrendeld ? 'readonly' : ''} maxlength="120"></div>`).join('')}</div></div>`).join('')}
${vergrendeld ? '' : '<div><button class="knop" type="submit">Gegevens opslaan</button></div>'}</form></div>
<div class="paneel"><h2 style="margin-top:0">Artikelen aanpassen</h2>${vergrendeld ? '<p class="note" style="margin:0">Er staat al een handtekening onder dit contract. Daarom zijn de artikelen vergrendeld.</p>' : '<p class="note" style="margin:0 0 10px">Klap een artikel open om de tekst te wijzigen, cijfers en zinnen. Je kunt ook clausules toevoegen of verwijderen. Typ een veld als {{rente}} om een invulveld uit het lijstje hierboven te gebruiken: <code>' + velddef.map((d) => '{{' + d.key + '}}').join(' ') + '</code>. Laat de kopregel met ### staan. Een regel met 1.1, 1.2 enzovoort wordt een genummerde clausule.</p>'}
${secties.map((x) => `<details id="art${x.nr}" style="border-top:1px solid #dfe5f5;padding:8px 0"><summary style="cursor:pointer;font-weight:600">${esc(x.naam)}</summary><form method="post" action="/intern/contracten/${c.id}/artikel" style="margin-top:8px"><input type="hidden" name="nr" value="${x.nr}"><textarea name="tekst" rows="${Math.min(22, Math.max(5, x.tekst.split('\n').length + 1))}" style="width:100%;font-family:ui-monospace,monospace;font-size:13px" ${vergrendeld ? 'readonly' : ''}>${esc(x.tekst)}</textarea>${vergrendeld ? '' : `<div style="display:flex;gap:8px;margin-top:8px"><button class="knop klein" type="submit">Artikel opslaan</button><button class="knop klein licht" type="submit" name="herstel" value="1" onclick="return confirm('Dit artikel terugzetten naar het originele sjabloon?')">Terugzetten naar origineel</button></div>`}</form></details>`).join('')}</div>
<div class="paneel"><h2 style="margin-top:0">Ondertekenen</h2>${rij('menno')}${rij('cj')}
${ik && !hand[ik] ? `<form method="post" action="/intern/contracten/${c.id}/teken" id="tekenform" style="margin-top:14px"><label>Teken hier met je vinger of muis</label><canvas id="sigpad" class="sigpad" aria-label="Veld voor je handtekening"></canvas><input type="hidden" name="png" id="sigpng"><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:8px"><button type="button" class="knop klein licht" id="sigwis">Opnieuw tekenen</button><label style="display:flex;gap:6px;align-items:center;font-size:14px"><input type="checkbox" name="akkoord" value="1" style="width:auto" required> Ik heb de overeenkomst hieronder gelezen en onderteken deze.</label></div><p style="margin:12px 0 0"><button class="knop" type="submit">Ondertekenen</button></p><p class="note" style="margin:8px 0 0">Je handtekening wordt bewaard met het tijdstip en een controlecijfer van de tekst. Dit is een eenvoudige elektronische handtekening.</p></form>` : ''}
${ik && hand[ik] ? '<p class="note" style="margin:12px 0 0">Jij hebt getekend.</p>' : ''}
${vergrendeld && c.status !== 'ondertekend' ? `<form method="post" action="/intern/contracten/${c.id}/wis" onsubmit="return confirm('Alle handtekeningen wissen? Beiden moeten dan opnieuw tekenen.')" style="margin-top:12px"><button class="knop klein licht" type="submit">Handtekeningen wissen en opnieuw beginnen</button></form>` : ''}
${klaar ? `<details style="margin-top:14px"><summary style="font-weight:700;cursor:pointer">Controlegegevens</summary><div style="font-size:13px;margin-top:8px;overflow-wrap:anywhere"><p style="margin:0 0 6px">Controlecijfer van de tekst (sha256): <code>${esc(c.hash)}</code></p>${['menno', 'cj'].map((k) => `<p style="margin:0 0 6px">${esc(naam[k])}: ${esc(tijd(hand[k].tijd))}, vanaf ${esc(hand[k].ip)}</p>`).join('')}<p class="note" style="margin:0">Het controlecijfer is voor beide handtekeningen hetzelfde: ze zijn onder exact dezelfde tekst gezet.</p></div></details>` : ''}</div>
<div class="paneelwrap"><h2>Het contract</h2><div class="papierwrap"><main class="papier">${doc.html}</main></div></div>
<script>
(function () {
  var c = document.getElementById('sigpad'); if (!c) return;
  var ctx = c.getContext('2d'), tekent = false, getekend = false;
  function maat() { var r = c.getBoundingClientRect(), d = window.devicePixelRatio || 1; c.width = Math.round(r.width * d); c.height = Math.round(r.height * d); ctx.scale(d, d); ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#0a1f52'; }
  maat();
  function pos(e) { var r = c.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  c.addEventListener('pointerdown', function (e) { tekent = true; c.setPointerCapture(e.pointerId); var p = pos(e); ctx.beginPath(); ctx.moveTo(p.x, p.y); e.preventDefault(); });
  c.addEventListener('pointermove', function (e) { if (!tekent) return; var p = pos(e); ctx.lineTo(p.x, p.y); ctx.stroke(); getekend = true; e.preventDefault(); });
  function stop() { tekent = false; }
  c.addEventListener('pointerup', stop); c.addEventListener('pointercancel', stop);
  document.getElementById('sigwis').onclick = function () { ctx.clearRect(0, 0, c.width, c.height); getekend = false; };
  document.getElementById('tekenform').onsubmit = function (e) { if (!getekend) { e.preventDefault(); alert('Zet eerst je handtekening.'); return; } var t = document.createElement('canvas'); t.width = 600; t.height = Math.round(600 * c.height / c.width); t.getContext('2d').drawImage(c, 0, 0, t.width, t.height); document.getElementById('sigpng').value = t.toDataURL('image/png'); };
})();
</script>`;
}

function salesdecks(ctx, lijst) {
  const notitie = (t) => esc(t.replace(/^# .*\n?/, '')).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').split(/\n+/).filter(Boolean).map((r) => `<p style="margin:0 0 8px">${r}</p>`).join('');
  const dias = ['Algemeen', '1 Omslag', '2 Herkenning', '3 Platform', '4 Schermen', '5 AI-voorbeeld', '6 Werkwijze', '7 Volgende stap'];
  return `<div class="kop"><h1>Salesdecks</h1></div>
<div class="paneel"><p style="margin:0">Eén deck per branche voor gesprekken met klanten: herkenbare knelpunten, het platform, voorbeeldschermen, een AI-voorbeeld, de werkwijze en de volgende stap. Alle schermen zijn voorbeelden met verzonnen gegevens, en er staan geen prijzen in. Bij elk deck staan gespreksnotities en een feedbackveld: kies de dia waar het over gaat en schrijf wat er moet veranderen.</p></div>
<div class="deckgrid">${lijst.map((d) => `<div class="paneel deckkaart"><h2 style="margin:0 0 6px">${esc(d.naam)}</h2><p style="margin:0 0 14px;color:var(--zacht)">${esc(d.tekst)}</p>
  ${d.pdf ? `<div style="display:flex;gap:8px;flex-wrap:wrap"><a class="knop klein" href="/intern/salesdecks/${d.sleutel}/bekijk" target="_blank" rel="noopener">Bekijk</a><a class="knop klein licht" href="/intern/salesdecks/${d.sleutel}/download">Download pdf</a></div>` : '<p class="leeg" style="margin:0">Dit deck staat nog niet op de server.</p>'}
  ${d.notities ? `<details style="margin-top:14px"><summary style="font-weight:700;cursor:pointer">Gespreksnotities</summary><div style="margin-top:10px;font-size:14.5px">${notitie(d.notities)}</div></details>` : ''}
  <details class="deckfb" data-demo="deck-${d.sleutel}" style="margin-top:14px"><summary style="font-weight:700;cursor:pointer">Feedback <span class="fbn"></span></summary>
    <form class="fb-form deckfb-form" style="margin-top:10px"><label>Welke dia?</label><select class="fbond">${dias.map((x) => `<option>${esc(x)}</option>`).join('')}</select><label>Wat moet er veranderen?</label><textarea rows="3" class="fbtekst" placeholder="Schrijf je opmerking…" required></textarea><div class="fb-acties"><button class="knop klein" type="submit">Plaatsen</button><span class="fb-meld"></span></div></form>
    <div class="fb-filter"><label><input type="checkbox" class="fbklaar"> Ook afgehandelde</label></div><div class="fb-lijst"></div></details></div>`).join('')}</div>
<script>
(function () {
  function el(t, k, tekst) { var e = document.createElement(t); if (k) e.className = k; if (tekst !== undefined) e.textContent = tekst; return e; }
  function tijd(ms) { return new Date(ms).toLocaleString('nl-NL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); }
  function post(pad, body) { return fetch(pad, { method: 'POST', body: new URLSearchParams(body || {}) }).then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.fout || 'Mislukt'); return j; }); }); }
  document.querySelectorAll('.deckfb').forEach(function (box) {
    var DEMO = box.dataset.demo, data = [], antwoordOp = null, lijst = box.querySelector('.fb-lijst'), meld = box.querySelector('.fb-meld');
    function actie(pad, body) { return post(pad, body).then(function (j) { data = j; teken(); }).catch(function (e) { meld.textContent = e.message; }); }
    function kaart(f, kinderen) {
      var c = el('div', 'fb-kaart' + (f.status === 'klaar' ? ' klaar' : ''));
      var k = el('div', 'fb-meta'); k.appendChild(el('b', '', f.wie)); k.appendChild(el('span', '', ' · ' + tijd(f.tijd))); c.appendChild(k);
      if (!f.parent && f.onderdeel) c.appendChild(el('span', 'fb-ond', f.onderdeel));
      c.appendChild(el('p', 'fb-tekst', f.tekst));
      var a = el('div', 'fb-act');
      if (!f.parent) {
        var r = el('button', '', 'Reageren'); r.type = 'button'; r.onclick = function () { antwoordOp = antwoordOp === f.id ? null : f.id; teken(); }; a.appendChild(r);
        var s = el('button', '', f.status === 'klaar' ? 'Heropenen' : 'Afgehandeld'); s.type = 'button'; s.onclick = function () { actie('/intern/feedback/' + f.id + '/status'); }; a.appendChild(s);
      }
      if (f.mijn) { var d = el('button', '', 'Verwijderen'); d.type = 'button'; d.onclick = function () { if (confirm('Deze opmerking verwijderen?')) actie('/intern/feedback/' + f.id + '/verwijder'); }; a.appendChild(d); }
      c.appendChild(a);
      (kinderen || []).forEach(function (x) { var rr = kaart(x); rr.classList.add('fb-reactie'); c.appendChild(rr); });
      if (antwoordOp === f.id) {
        var form = el('form', 'fb-antwoord'), ta = el('textarea'); ta.rows = 2; ta.placeholder = 'Schrijf een reactie…'; ta.required = true;
        var b = el('button', 'knop klein', 'Reageer'); b.type = 'submit'; form.appendChild(ta); form.appendChild(b);
        form.onsubmit = function (e) { e.preventDefault(); antwoordOp = null; actie('/intern/feedback', { demo: DEMO, tekst: ta.value, parent_id: f.id }); };
        c.appendChild(form); setTimeout(function () { ta.focus(); }, 0);
      }
      return c;
    }
    function teken() {
      lijst.textContent = '';
      var top = data.filter(function (f) { return !f.parent; }), open = top.filter(function (f) { return f.status === 'open'; }).length;
      box.querySelector('.fbn').textContent = open ? '(' + open + ')' : '';
      var toon = top.filter(function (f) { return box.querySelector('.fbklaar').checked || f.status === 'open'; }).reverse();
      toon.forEach(function (f) { lijst.appendChild(kaart(f, data.filter(function (x) { return x.parent === f.id; }))); });
      if (!toon.length) lijst.appendChild(el('p', 'fb-leeg', top.length ? 'Alles is afgehandeld.' : 'Nog geen feedback bij dit deck.'));
    }
    function laad() { return fetch('/intern/feedback?demo=' + DEMO).then(function (r) { return r.json(); }).then(function (j) { data = j; teken(); }); }
    box.querySelector('.deckfb-form').onsubmit = function (e) {
      e.preventDefault(); meld.textContent = '';
      post('/intern/feedback', { demo: DEMO, onderdeel: box.querySelector('.fbond').value, tekst: box.querySelector('.fbtekst').value }).then(function (j) { data = j; box.querySelector('.fbtekst').value = ''; meld.textContent = 'Geplaatst.'; setTimeout(function () { meld.textContent = ''; }, 2500); teken(); }).catch(function (er) { meld.textContent = er.message; });
    };
    box.querySelector('.fbklaar').onchange = teken;
    laad();
  });
})();
</script>`;
}

function demo(ctx, sleutel, naam, bestand, bestaat, versieTekst = '', map = false, deel = {}) {
  const start = `/intern/${sleutel}/demo${map ? '/' : ''}`; // een demo met meerdere pagina's (map) begint bij de map
  if (!bestaat) return `<div class="paneel"><h2>${esc(naam)}</h2><p>De demo staat nog niet op deze server. Zet <code>data/demo/${esc(bestand)}</code> op de server.</p></div>`;
  return `<div class="demo-kop"><span>${esc(naam)} · ${deel.live ? 'demo naar live: wordt gevuld met echte gegevens' : 'voorbeeld met verzonnen gegevens'}${versieTekst ? ' · ' + esc(versieTekst) : ''}</span><span><button type="button" class="fb-knop" id="fbtoon">Feedback <b id="fbteller"></b></button> <a href="${start}" target="_blank" rel="noopener">Op volledig scherm openen</a></span></div>
${map ? `<div class="deellink">${deel.link ? `<span><b>Deellink</b> (zonder inloggen, niet vindbaar in Google):</span> <input type="text" readonly value="${esc(deel.link)}" onclick="this.select()"> <button type="button" class="knop klein" onclick="var i=this.previousElementSibling;i.select();(navigator.clipboard?navigator.clipboard.writeText(i.value):Promise.resolve(document.execCommand('copy'))).then(function(){this.textContent='Gekopieerd'}.bind(this))">Kopiëren</button> <form method="post" action="/intern/${sleutel}/deellink" onsubmit="return confirm('Deze link intrekken? Wie hem heeft, kan de website daarna niet meer zien.')"><input type="hidden" name="actie" value="intrekken"><button class="knop klein licht" type="submit">Intrekken</button></form> <form method="post" action="/intern/${sleutel}/deellink" onsubmit="return confirm('Een nieuwe link maken? De oude werkt daarna niet meer.')"><button class="knop klein licht" type="submit">Nieuwe link</button></form>` : `<span>Laten zien aan iemand zonder inlog? Maak een geheime deellink.${deel.melding === 'ingetrokken' ? ' <b>De vorige link is ingetrokken.</b>' : ''}</span> <form method="post" action="/intern/${sleutel}/deellink"><button class="knop klein" type="submit">Deellink maken</button></form>`}</div>` : ''}
<div class="demo-lay" id="demolay">
<iframe class="demo-frame" src="${start}?ingebed=1" title="${esc(naam)} demo"></iframe>
<aside class="fb" id="fb" aria-label="Feedback bij deze demo">
  <div class="fb-kop"><h2>Feedback</h2><button type="button" class="fb-sluit" id="fbsluit" aria-label="Feedback verbergen">×</button></div>
  <p class="fb-nu">Je kijkt nu naar: <b id="fbnu">–</b></p>
  <form id="fbform" class="fb-form">
    <label for="fbond">Onderdeel</label><input type="text" id="fbond" maxlength="80" autocomplete="off">
    <label for="fbtekst">Wat moet hier veranderen?</label><textarea id="fbtekst" rows="4" placeholder="Schrijf je opmerking…" required></textarea>
    <div class="fb-acties"><button class="knop klein" type="submit">Plaatsen</button><span id="fbmeld" class="fb-meld"></span></div>
  </form>
  <div class="fb-filter"><label><input type="checkbox" id="fbfilter" checked> Alleen dit onderdeel</label><label><input type="checkbox" id="fbklaar"> Ook afgehandelde</label></div>
  <div id="fblijst" class="fb-lijst"></div>
</aside>
</div>
<script>
(function () {
  var DEMO = ${JSON.stringify(sleutel)}, nu = '', data = [], antwoordOp = null;
  var $ = function (id) { return document.getElementById(id); };
  var lay = $('demolay');
  function el(t, k, tekst) { var e = document.createElement(t); if (k) e.className = k; if (tekst !== undefined) e.textContent = tekst; return e; }
  function tijd(ms) { return new Date(ms).toLocaleString('nl-NL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); }
  function post(pad, body) {
    return fetch(pad, { method: 'POST', body: new URLSearchParams(body || {}) }).then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.fout || 'Mislukt'); return j; }); });
  }
  function actie(pad, body) { return post(pad, body).then(function (j) { data = j; teken(); }).catch(function (e) { $('fbmeld').textContent = e.message; }); }
  function kaart(f, kinderen) {
    var c = el('div', 'fb-kaart' + (f.status === 'klaar' ? ' klaar' : ''));
    var k = el('div', 'fb-meta'); k.appendChild(el('b', '', f.wie)); k.appendChild(el('span', '', ' · ' + tijd(f.tijd))); c.appendChild(k);
    if (!f.parent && f.onderdeel) c.appendChild(el('span', 'fb-ond', f.onderdeel));
    c.appendChild(el('p', 'fb-tekst', f.tekst));
    var a = el('div', 'fb-act');
    if (!f.parent) {
      var r = el('button', '', 'Reageren'); r.type = 'button'; r.onclick = function () { antwoordOp = antwoordOp === f.id ? null : f.id; teken(); }; a.appendChild(r);
      var s = el('button', '', f.status === 'klaar' ? 'Heropenen' : 'Afgehandeld'); s.type = 'button'; s.onclick = function () { actie('/intern/feedback/' + f.id + '/status'); }; a.appendChild(s);
    }
    if (f.mijn) { var d = el('button', '', 'Verwijderen'); d.type = 'button'; d.onclick = function () { if (confirm('Deze opmerking verwijderen?')) actie('/intern/feedback/' + f.id + '/verwijder'); }; a.appendChild(d); }
    c.appendChild(a);
    (kinderen || []).forEach(function (x) { var rr = kaart(x); rr.classList.add('fb-reactie'); c.appendChild(rr); });
    if (antwoordOp === f.id) {
      var form = el('form', 'fb-antwoord'), ta = el('textarea'); ta.rows = 2; ta.placeholder = 'Schrijf een reactie…'; ta.required = true;
      var b = el('button', 'knop klein', 'Reageer'); b.type = 'submit';
      form.appendChild(ta); form.appendChild(b);
      form.onsubmit = function (e) { e.preventDefault(); antwoordOp = null; actie('/intern/feedback', { demo: DEMO, tekst: ta.value, parent_id: f.id }); };
      c.appendChild(form); setTimeout(function () { ta.focus(); }, 0);
    }
    return c;
  }
  function teken() {
    var lijst = $('fblijst'); lijst.textContent = '';
    var top = data.filter(function (f) { return !f.parent; });
    var open = top.filter(function (f) { return f.status === 'open'; }).length;
    $('fbteller').textContent = open ? '(' + open + ')' : '';
    var toon = top.filter(function (f) { return ($('fbklaar').checked || f.status === 'open') && (!$('fbfilter').checked || !nu || f.onderdeel === nu); }).reverse();
    toon.forEach(function (f) { lijst.appendChild(kaart(f, data.filter(function (x) { return x.parent === f.id; }))); });
    if (!toon.length) lijst.appendChild(el('p', 'fb-leeg', top.length ? 'Geen opmerkingen bij dit onderdeel. Haal het vinkje weg om alles te zien.' : 'Nog geen feedback. Schrijf hierboven wat er moet veranderen.'));
  }
  window.addEventListener('message', function (e) {
    if (e.origin !== location.origin || !e.data || typeof e.data.intivoOnderdeel !== 'string') return;
    var wasLeeg = !$('fbond').value || $('fbond').value === nu;
    nu = e.data.intivoOnderdeel.slice(0, 80); $('fbnu').textContent = nu;
    if (wasLeeg) $('fbond').value = nu;
    teken();
  });
  $('fbform').onsubmit = function (e) {
    e.preventDefault(); $('fbmeld').textContent = '';
    post('/intern/feedback', { demo: DEMO, onderdeel: $('fbond').value, tekst: $('fbtekst').value }).then(function (j) { data = j; $('fbtekst').value = ''; $('fbmeld').textContent = 'Geplaatst.'; setTimeout(function () { $('fbmeld').textContent = ''; }, 2500); teken(); }).catch(function (er) { $('fbmeld').textContent = er.message; });
  };
  $('fbfilter').onchange = $('fbklaar').onchange = teken;
  function zichtbaar(aan) { lay.classList.toggle('fb-uit', !aan); try { localStorage.setItem('intivo-fb-open', aan ? '1' : '0'); } catch (e) {} }
  $('fbsluit').onclick = function () { zichtbaar(false); }; $('fbtoon').onclick = function () { zichtbaar(lay.classList.contains('fb-uit')); };
  var bewaard = null; try { bewaard = localStorage.getItem('intivo-fb-open'); } catch (e) {}
  zichtbaar(bewaard === null ? window.innerWidth >= 1100 : bewaard === '1');
  fetch('/intern/feedback?demo=' + DEMO).then(function (r) { return r.json(); }).then(function (j) { data = j; teken(); });
  setInterval(function () { if (document.hidden || antwoordOp || document.activeElement === $('fbtekst')) return; fetch('/intern/feedback?demo=' + DEMO).then(function (r) { return r.json(); }).then(function (j) { data = j; teken(); }); }, 30000);
})();
</script>`;
}


function meldingen(ctx, { mail, aan, smtp, test, opgeslagen, fout, pushTest, apparaten = [] }) {
  const testTekst = { ok: 'Testmail verstuurd. Controleer je inbox (en de spam).', mislukt: 'Het versturen is mislukt. Kijk in de logboeken van de server (sudo journalctl -u intivo).', geenadres: 'Vul en bewaar eerst een e-mailadres.' }[test];
  return `<div class="kop"><h1>Meldingen</h1></div>
${opgeslagen ? '<div class="paneel"><b>Opgeslagen.</b></div>' : ''}${fout ? `<div class="paneel"><b>${esc(fout)}</b></div>` : ''}${testTekst ? `<div class="paneel"><b>${testTekst}</b></div>` : ''}
<form class="paneel rij" method="post" action="/intern/meldingen">
  <p style="margin:0">Je krijgt een mail als de ander een nieuw idee of project toevoegt, of een reactie of notitie plaatst. Wat je zelf doet geeft geen mail aan jezelf.</p>
  <div><label for="mail">Jouw e-mailadres</label><input type="text" id="mail" name="mail" value="${esc(mail)}" autocomplete="email" inputmode="email"></div>
  <div><label><input type="checkbox" name="aan" value="1" ${aan ? 'checked' : ''} style="width:auto"> Meldingen per mail aan</label></div>
  ${smtp ? '' : '<p class="hulp">Let op: het versturen van mail is op deze server nog niet ingesteld, dus er gaan nog geen mails uit.</p>'}
  <div><button class="knop" type="submit">Opslaan</button></div>
</form>
<form class="paneel" method="post" action="/intern/meldingen/test"><p style="margin-top:0">Eerst opslaan, dan hiermee kijken of het aankomt.</p><button class="knop klein licht" type="submit">Stuur een testmail</button></form>
<div class="paneel" id="pushpaneel"><h2 style="margin-top:0">Pushmeldingen op dit apparaat</h2>
  <p style="margin-top:0">Een melding op je telefoon of computer bij: een nieuwe aanvraag via de website, een nieuw idee, project of reactie van de ander, een nieuwe afspraak, een afspraak die over een half uur begint, en om 17:00 als je nog geen uren hebt geschreven.</p>
  ${pushTest === 'test' ? '<p><b>Testmelding verstuurd. Komt hij niet aan? Kijk of meldingen voor je browser of de app aanstaan in de instellingen van je telefoon.</b></p>' : pushTest === 'geen' ? '<p><b>Dit account heeft nog geen apparaat met pushmeldingen.</b></p>' : ''}
  <p id="pushstatus" class="hulp" style="margin-top:0"></p>
  <div style="display:flex;gap:10px;flex-wrap:wrap">
    <button class="knop klein" type="button" id="pushaan" hidden>Zet pushmeldingen aan op dit apparaat</button>
    <button class="knop klein licht" type="button" id="pushuit" hidden>Zet ze hier uit</button>
    <form method="post" action="/intern/push/test" style="display:inline"><button class="knop klein licht" type="submit" id="pushtest" hidden>Stuur een testmelding</button></form>
  </div>
  <p class="hulp">Op de iPhone: zet het platform op het beginscherm (Safari, Deel, "Zet op beginscherm"), open het via dat icoon, ga naar deze pagina en tik op "Zet pushmeldingen aan". Daarna krijg je ook een cijfertje bij het icoon. Werkt vanaf iOS 16.4. Zie je geen cijfertje, controleer dan bij Instellingen, Meldingen, Intivo of meldingen en "Badges" aanstaan.</p>
  <p class="hulp" style="margin-bottom:0">Apparaten met pushmeldingen voor jouw account: ${apparaten.length ? apparaten.map((a) => esc(a.apparaat)).join(', ') : 'nog geen'}.</p>
</div>
<script>
(function () {
  var st = document.getElementById('pushstatus'), aan = document.getElementById('pushaan'), uit = document.getElementById('pushuit'), test = document.getElementById('pushtest');
  var ios = /iphone|ipad/i.test(navigator.userAgent), standalone = window.navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
  function zeg(t) { st.textContent = t; }
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !window.isSecureContext) {
    zeg(ios && !standalone ? 'Op de iPhone werkt dit alleen als je het platform eerst op het beginscherm zet: tik in Safari op Deel en kies "Zet op beginscherm". Open het platform daarna via dat icoon en kom hier terug.' : 'Deze browser ondersteunt geen pushmeldingen.');
    return;
  }
  function bytes(b64) { b64 = b64.replace(/-/g, '+').replace(/_/g, '/'); var r = atob(b64 + '==='.slice((b64.length + 3) % 4)), u = new Uint8Array(r.length); for (var i = 0; i < r.length; i++) u[i] = r.charCodeAt(i); return u; }
  var reg;
  function toon(sub) {
    aan.hidden = !!sub; uit.hidden = !sub; test.hidden = !sub;
    zeg(sub ? 'Pushmeldingen staan aan op dit apparaat.' : (Notification.permission === 'denied' ? 'Meldingen zijn voor deze site geblokkeerd. Zet ze aan in de instellingen van je browser of telefoon.' : 'Pushmeldingen staan hier nog uit.'));
  }
  navigator.serviceWorker.register('/intern-sw.js', { scope: '/intern' }).then(function (r) { reg = r; return navigator.serviceWorker.ready; }).then(function () { return reg.pushManager.getSubscription(); }).then(toon).catch(function (e) { zeg('Het instellen is niet gelukt: ' + e.message); });
  aan.addEventListener('click', function () {
    aan.disabled = true;
    Notification.requestPermission().then(function (p) {
      if (p !== 'granted') { aan.disabled = false; return toon(null); }
      return fetch('/intern/push/sleutel').then(function (r) { return r.json(); }).then(function (k) {
        return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(k.pub) });
      }).then(function (sub) {
        var j = sub.toJSON();
        return fetch('/intern/push/abonneer', { method: 'POST', body: new URLSearchParams({ endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth }) }).then(function (r) { if (!r.ok) throw new Error('de server weigerde het abonnement'); location.reload(); });
      });
    }).catch(function (e) { aan.disabled = false; zeg('Aanzetten is niet gelukt: ' + e.message); });
  });
  uit.addEventListener('click', function () {
    reg.pushManager.getSubscription().then(function (sub) {
      if (!sub) return toon(null);
      return fetch('/intern/push/stop', { method: 'POST', body: new URLSearchParams({ endpoint: sub.endpoint }) }).then(function () { return sub.unsubscribe(); }).then(function () { location.reload(); });
    });
  });
})();
</script>`;
}

module.exports = { siteIco, contactSectie, esc, contractCss, docCss, nieuwDocument, documentenOverzicht, prijsvoorstelPagina, bedrijfsPagina, documentPagina, publiekDocument, contractPagina, feedbackOverzicht, salesdecks, urenWeek, urenOverzicht, urenForm, meldingen, demo, agendaLijst, afspraakForm, afspraakMoment, aanvragenLijst, website, website404, inlog, app, dashboard, ideeenLijst, ideeForm, ideeDetail, projectenLijst, projectForm, projectDetail };
