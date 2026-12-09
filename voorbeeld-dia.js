'use strict';
// Voorbeeldschermen op de openbare website, per branche een eigen kleurwereld en eigen opzet (zie stijl.css, blok "Voorbeeldschermen per branche").
// Alle cijfers en namen zijn verzonnen voorbeelden.
const kop = (label, sub) => `<div class="dia-kop"><span class="dia-label">${label}</span><small>${sub}</small></div>`;
const dia = (...delen) => `<div class="glaskaart dia">${delen.join('')}</div>`;
const tel = (...delen) => `<div class="tel"><i class="tel-streep"></i>${delen.join('')}</div>`;
const inzicht = (t, v) => `<div class="inzicht"><span class="inzicht-kop">AI-inzicht</span><p>${t}</p><p class="voorstel">${v}</p></div>`;
const ring = (p, t, c) => `<div class="vd-ring${c ? ' ' + c : ''}" style="--p:${p}"><b>${t}</b></div>`;
const knop = (t, licht) => `<div class="app-knop${licht ? ' licht' : ''}">${t}</div>`;
const chip = (t, c) => `<span class="chip${c ? ' ' + c : ''}">${t}</span>`;

// ---------- Facilitaire diensten: licht, munt en blauw, tegels en ringen ----------
const schoonmaak = [
  dia(kop('Kantoor · bedrijfsdashboard', 'Goedemorgen'),
    `<div class="sm-tegels">
      <div><small>Omzet deze maand</small><b>€ 38.420</b><em class="op">▲ 6% t.o.v. vorige maand</em></div>
      <div><small>Gemiddelde marge</small><b>27%</b><em class="neer">2 opdrachten onder 15%</em></div>
      <div><small>Openstaand</small><b>€ 6.180</b><em class="neer">3 facturen te laat</em></div>
      <div><small>Inspectiescore</small><b>4,5 / 5</b><em class="op">18 inspecties</em></div></div>`,
    `<div class="vd-paneel"><div class="paneel-kop">Kwaliteit per locatie · laatste 4 weken</div>
      <div class="ringen">
        <div>${ring(94, '94%')}<span>Noord</span></div>
        <div>${ring(88, '88%')}<span>Zuid</span></div>
        <div>${ring(71, '71%', 'slecht')}<span>Oost</span></div>
        <div>${ring(96, '96%')}<span>Centrum</span></div></div></div>`,
    inzicht('Locatie Oost scoort 71%: de pantry wordt drie keer op rij gemist bij de inspectie.', 'Voorstel: extra controle op maandag en donderdag. <b>Bekijk details →</b>')),
  dia(kop('Klantportaal', 'Welkom terug, Voorbeeld BV'),
    `<div class="sm-score">${ring(92, '4,6', 'groot')}<div><b>Kwaliteitsscore oktober</b><span>18 inspecties, geen afkeur</span><em>Rapport delen met uw team →</em></div></div>`,
    `<div class="vd-paneel"><div class="paneel-kop">Bewijs van uitgevoerd werk · vandaag</div>
      <div class="fotos"><div class="foto f1"><span>Pantry · 07:42 ✓</span></div><div class="foto f2"><span>Toiletten · 07:58 ✓</span></div><div class="foto f3"><span>Entree · 08:10 ✓</span></div></div></div>`,
    `<div class="regel"><span></span>Planning komende week<em>Bevestigd</em></div>`,
    `<div class="regel"><span></span>Factuur november<em>Betaald</em></div>`,
    knop('+ Extra werkzaamheden aanvragen', true)),
  dia(kop('Medewerkersapp', 'Op de telefoon'),
    tel(`<div class="tel-groet"><small>Goedemorgen, Sanne</small><b>08:00 – 16:30</b></div>`,
      knop('Inklokken met tag'),
      `<div class="vd-paneel klein"><div class="paneel-kop">Checklist Locatie Noord <em>3 van 5</em></div>
        <ul class="vink"><li class="klaar">Entree en balie</li><li class="klaar">Toiletten</li><li class="klaar">Vloeren hal</li><li>Pantry</li><li>Afval en glas</li></ul></div>`,
      `<div class="tel-rij"><div class="tel-knop">+ Foto</div><div class="tel-knop">QR scannen</div><div class="tel-knop">Verlof</div></div>`)),
].join('');

// ---------- Flex en detachering: donker indigo, rooster en kanban met statuskleuren ----------
const cel = (c, t) => `<i class="${c || 'vrij'}">${t || ''}</i>`;
const rij = (n, cellen) => `<div class="rooster-rij"><span>${n}</span>${cellen.map(([c, t]) => cel(c, t)).join('')}</div>`;
const flex = [
  dia(kop('Flex en detachering · rooster', 'Week 49'),
    `<div class="fx-balk"><div><b>94%</b><small>Bezetting</small></div><div><b>3.420</b><small>Uren te factureren</small></div><div><b>21%</b><small>Bruto marge</small></div></div>`,
    `<div class="rooster"><div class="rooster-rij rooster-kop"><span></span><u>Ma</u><u>Di</u><u>Wo</u><u>Do</u><u>Vr</u></div>
      ${rij('Daan', [['ok', '06–14'], ['ok', '06–14'], ['ok', '06–14'], ['ruil', 'ruil'], ['ok', '06–14']])}
      ${rij('Lisa', [['ok', '14–22'], ['ok', '14–22'], ['', ''], ['ok', '14–22'], ['concept', '14–22']])}
      ${rij('Samir', [['ok', '06–14'], ['', ''], ['ok', '06–14'], ['ok', '06–14'], ['ok', '06–14']])}
      ${rij('Noor', [['concept', '08–16'], ['ok', '08–16'], ['ok', '08–16'], ['', ''], ['ok', '08–16']])}
      ${rij('Open', [['', ''], ['', ''], ['', ''], ['open', '2× heftruck'], ['', '']])}</div>`,
    `<div class="rooster-leg"><i class="ok"></i>Goedgekeurd <i class="concept"></i>Concept <i class="ruil"></i>Ruil <i class="open"></i>Open</div>`,
    inzicht('Donderdag mist u 2 mensen met een heftruckcertificaat. 4 beschikbare flexkrachten hebben dat wel.', 'Voorstel: stuur hen een aanbod met één klik. <b>Bekijk →</b>')),
  dia(kop('Portaal voor opdrachtgevers', 'Voorbeeld Logistiek'),
    `<div class="vd-bord">
      <div class="kol"><h4>Voorgesteld <em>2</em></h4>
        <div class="vd-kaart"><span class="av a1">MJ</span><div><b>Mila J.</b><small>Orderpicker</small></div></div>
        <div class="vd-kaart"><span class="av a2">TK</span><div><b>Tarik K.</b><small>Orderpicker · VCA</small></div></div></div>
      <div class="kol"><h4>Bevestigd <em>3</em></h4>
        <div class="vd-kaart"><span class="av a3">DV</span><div><b>Daan V.</b><small>Heftruck</small></div></div>
        <div class="vd-kaart"><span class="av a4">LB</span><div><b>Lisa B.</b><small>Orderpicker</small></div></div></div>
      <div class="kol"><h4>Uren te keuren <em>86</em></h4>
        <div class="vd-kaart uren"><div><b>Week 48</b><small>12 briefjes</small></div>${chip('Nieuw', 'geel')}</div>
        <div class="vd-kaart uren"><div><b>Week 47</b><small>Betaald</small></div>${chip('Klaar', 'groen')}</div></div></div>`,
    `<div class="regel"><span></span>Aanvraag: 4 orderpickers ma–vr<em>3 van 4 ingevuld</em></div>`,
    knop('Alle uren goedkeuren (86)'), knop('+ Nieuwe aanvraag plaatsen', true)),
  dia(kop('App voor flexkrachten', 'Op de telefoon'),
    tel(`<div class="tel-groet"><small>Hoi, Daan · volgende dienst</small><b>Ma 06:00 – 14:30</b></div>`,
      `<div class="aanbod"><div><b>Di 14:00 · Heftruck</b><small>Venlo · € 19,80 per uur</small></div><div class="claim">Claim</div></div>`,
      `<div class="aanbod"><div><b>Do 06:00 · Orderpicker</b><small>Tilburg · € 17,40 per uur</small></div><div class="claim">Claim</div></div>`,
      `<div class="vd-paneel klein"><div class="paneel-kop">Mijn uren deze week <em>28:30 van 32:00</em></div><div class="voortgang geel"><i style="width:89%"></i></div></div>`,
      `<div class="tel-rij"><div class="tel-knop">Beschikbaar</div><div class="tel-knop">Documenten 4/5</div></div>`)),
].join('');

// ---------- Bouw en groenvoorziening: antraciet met veiligheidsoranje, planning en plattegrond ----------
const gantt = (naam, van, tot, klaar, c, tekst) => `<div class="gantt-rij"><span>${naam}</span><div class="gantt-vak"><b class="${c || ''}" style="left:${van}%;width:${tot - van}%"><i style="width:${klaar}%"></i><em>${tekst}</em></b></div></div>`;
const bouw = [
  dia(kop('Bouw en groenvoorziening · planning', 'December'),
    `<div class="bw-tegels"><div><b>9</b><small>Lopende projecten</small></div><div><b>96%</b><small>Uren t.o.v. begroting</small></div><div class="let"><b>€ 4.250</b><small>Meerwerk open</small></div></div>`,
    `<div class="gantt"><div class="gantt-kop"><span></span><div><u>wk 49</u><u>wk 50</u><u>wk 51</u><u>wk 52</u><u>wk 2</u><u>wk 3</u></div></div>
      ${gantt('Rijnstraat', 0, 72, 68, '', '68%')}
      ${gantt('Haven', 8, 52, 100, 'slecht', '112%')}
      ${gantt('Schutting Zuid', 30, 80, 25, '', '25%')}
      ${gantt('Dakrenovatie', 52, 100, 0, 'gepland', 'start 2 jan')}
      <i class="vandaag"><u>vandaag</u></i></div>`,
    inzicht('Project Haven zit op 112% van de begrote uren. 14 uur meerwerk is nog niet doorberekend.', 'Voorstel: meerwerk nu factureren. <b>Bekijk →</b>')),
  dia(kop('Klantportaal opdrachtgever', 'Familie Voorbeeld · tuinaanleg Rijnstraat'),
    `<div class="vd-fases"><div class="klaar"><i>✓</i><span>Ontwerp</span></div><div class="klaar"><i>✓</i><span>Grondwerk</span></div><div class="nu"><i>3</i><span>Aanleg</span></div><div><i>4</i><span>Oplevering 12 jan</span></div></div>`,
    `<div class="vd-paneel"><div class="paneel-kop">Werkfoto’s deze week <em>Nieuw</em></div><div class="fotos"><div class="foto b1"><span>Ma · Grondwerk</span></div><div class="foto b2"><span>Wo · Terras</span></div><div class="foto b3"><span>Do · Schutting</span></div></div></div>`,
    `<div class="meerwerk"><div><b>Meerwerk: schutting extra 6 m</b><small>€ 1.380 excl. btw · wacht op uw akkoord</small></div><div class="mw-knoppen"><span class="ja">Akkoord</span><span>Vraag stellen</span></div></div>`),
  dia(kop('Bouwplaats-app', 'Op de telefoon'),
    tel(`<div class="tel-groet"><small>Goedemorgen, Mark · Rijnstraat</small><b>07:00 – 16:00</b></div>`,
      `<div class="plan"><svg viewBox="0 0 240 110" aria-hidden="true"><rect x="6" y="6" width="228" height="98" rx="4" class="p-erf"/><rect x="18" y="16" width="64" height="46" class="p-huis"/><rect x="96" y="16" width="62" height="30" class="p-terras"/><path d="M170 20h56v70h-56z" class="p-gras"/><path d="M6 78h160" class="p-pad"/></svg>
        <b class="pin" style="left:30%;top:36%">1</b><b class="pin bezig" style="left:62%;top:30%">2</b><b class="pin" style="left:80%;top:62%">3</b></div>`,
      `<ul class="taken"><li class="klaar"><i>1</i>Grondwerk achtertuin</li><li class="bezig"><i>2</i>Terras leggen</li><li><i>3</i>Beplanting, morgen</li></ul>`,
      `<div class="weer">☂ Regen verwacht om 14:00 · taak verplaatsen?</div>`,
      `<div class="tel-rij"><div class="tel-knop">+ Foto</div><div class="tel-knop">Dagrapport 3/5</div><div class="tel-knop">Meerwerk</div></div>`)),
].join('');

// ---------- Vakantieverhuur: licht zand, koraal en zeegroen, kalender en afschrift ----------
const vk = (a, b, c, t) => `<b class="${c}" style="grid-column:${a}/${b}">${t}</b>`;
const kRij = (n, bl) => `<div class="kal-rij"><span>${n}</span><div class="kal-vak">${bl.join('')}</div></div>`;
const verhuur = [
  dia(kop('Vakantieverhuur · kalender', 'Deze week'),
    `<div class="vh-chips"><div><b>78%</b><small>Bezetting</small></div><div><b>14</b><small>Boekingen</small></div><div><b>€ 6.840</b><small>Omzet</small></div><div><b>€ 152</b><small>Gem. per nacht</small></div></div>`,
    `<div class="kal"><div class="kal-rij kal-kop"><span></span><div class="kal-vak"><u>Ma</u><u>Di</u><u>Wo</u><u>Do</u><u>Vr</u><u>Za</u><u>Zo</u></div></div>
      <div class="kal-rij kal-prijs"><span>Prijs</span><div class="kal-vak"><u>€ 135</u><u>€ 135</u><u>€ 140</u><u>€ 150</u><u>€ 175</u><u>€ 185</u><u>€ 160</u></div></div>
      ${kRij('Strand', [vk(1, 4, 'airbnb', 'Airbnb'), vk(4, 5, 'gat', ''), vk(5, 8, 'booking', 'Booking')])}
      ${kRij('Duin', [vk(1, 3, 'booking', 'Booking'), vk(3, 6, 'airbnb', 'Airbnb'), vk(6, 8, 'eigen', 'Eigen')])}
      ${kRij('Bos', [vk(1, 2, 'gat', ''), vk(2, 5, 'airbnb', 'Airbnb'), vk(5, 6, 'gat', ''), vk(6, 8, 'booking', 'Booking')])}</div>`,
    `<div class="kal-leg"><i class="airbnb"></i>Airbnb <i class="booking"></i>Booking <i class="eigen"></i>Eigen <i class="gat"></i>Leeg</div>`,
    inzicht('Eind februari staan 9 nachten leeg tussen twee boekingen.', 'Voorstel: weekendprijs 8% verlagen. <b>Bekijk →</b>')),
  dia(kop('Eigenaarsportaal', 'Afschrift februari · Woning Strand'),
    `<div class="afschrift"><small>Netto uitkering</small><b>€ 1.952</b><em>klaar voor uitbetaling op 5 maart</em></div>`,
    `<div class="split"><i class="s1" style="width:82%"></i><i class="s2" style="width:10%"></i><i class="s3" style="width:8%"></i></div><div class="split-leg"><span><i class="s1"></i>Netto</span><span><i class="s2"></i>Commissie</span><span><i class="s3"></i>Schoonmaak</span></div>`,
    `<div class="posten"><div><span>Bruto omzet</span><u></u><b>€ 2.380</b></div><div><span>Commissie en kanaalkosten</span><u></u><b>– € 238</b></div><div><span>Schoonmaak</span><u></u><b>– € 190</b></div><div class="som"><span>Netto</span><u></u><b>€ 1.952</b></div></div>`,
    `<div class="vh-onder"><span>Bezetting 81% ▲ 4 punten</span><span>Gastbeoordeling 4,8 ★</span></div>`,
    knop('Eigen verblijf blokkeren', true)),
  dia(kop('App voor schoonmaak en beheer', 'Op de telefoon'),
    tel(`<div class="tel-groet"><small>Hoi, Sanne</small><b>Vandaag 3 wissels</b></div>`,
      `<div class="wissel"><div class="w-rij nu"><i></i><div><b>11:00 · Strand</b><small>Uitchecken, dan schoonmaken</small></div>${chip('Bezig', 'groen')}</div>
        <div class="w-rij"><i></i><div><b>15:00 · Duin</b><small>Nieuwe gasten om 16:00</small></div>${chip('Daarna')}</div>
        <div class="w-rij"><i></i><div><b>17:30 · Bos</b><small>Gasten om 19:00</small></div>${chip('Daarna')}</div></div>`,
      knop('Start wissel Woning Strand'),
      `<div class="vd-paneel klein"><div class="paneel-kop">Checklist Woning Strand <em>4 van 7</em></div><div class="voortgang"><i style="width:57%"></i></div></div>`,
      `<div class="tel-rij"><div class="tel-knop">Schade melden</div><div class="tel-knop warn">Linnen bijna op</div></div>`)),
].join('');

module.exports = [
  { id: 'schoonmaak', naam: 'Facilitaire diensten', labels: ['Bedrijfsdashboard', 'Klantportaal', 'Medewerkersapp'], slides: schoonmaak },
  { id: 'workforce', naam: 'Flex en detachering', labels: ['Rooster en marge', 'Portaal voor opdrachtgevers', 'App voor flexkrachten'], slides: flex },
  { id: 'bouw', naam: 'Bouw en groenvoorziening', labels: ['Projectplanning', 'Klantportaal opdrachtgever', 'Bouwplaats-app'], slides: bouw },
  { id: 'verhuur', naam: 'Vakantieverhuur', labels: ['Kalender en bezetting', 'Eigenaarsportaal', 'App voor schoonmaak en beheer'], slides: verhuur },
];
