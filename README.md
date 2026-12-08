# Intivo website en intern platform

Eén klein Node-programma zonder externe pakketten (Node 24, ingebouwde SQLite). Het levert twee dingen:
- de **openbare website** (wordt ook als losse bestanden gebouwd voor GitHub Pages: intivo.nl);
- het **interne platform** voor Menno en C.J. (login, aanvragen, ideeën, projecten, taken, notities): intern.intivo.nl.

## Lokaal draaien
```
node server.js
```
- Website: http://localhost:3100, intern: http://localhost:3100/intern
- Wachtwoorden bij de eerste start in `data/wachtwoorden.txt` (niet in git). Wijzigen: `node server.js zet-wachtwoord <naam> <nieuw wachtwoord>`.
- Omgevingsvariabelen: `PORT`, `HOST`, `INTIVO_DATA` (andere datamap), `SECURE=1` en `TRUST_PROXY=1` (achter https), `SMTP_USER`, `SMTP_PASS`, `SMTP_HOST`, `SMTP_PORT`, `MAIL_TO`, `EXTRA_ORIGINS` (extra toegestane websites voor het formulier).

## Bestanden
- `server.js` routes, login, sessies, formulier-API (`POST /api/aanvraag`), intern platform
- `db.js` SQLite-schema en eerste gegevens (data in `data/intivo.db`)
- `views.js` alle pagina's (website en intern), `public/stijl.css` alle opmaak
- `agenda.js` agenda: controle van afspraken en de iCalendar-feed (.ics)
- `mail.js` eigen SMTP-client (TLS, poort 465), alleen tekstmail
- `backup.js` veilige kopie van de database (`node backup.js [doel]`)
- `bouw-statisch.js` maakt `index.html`, `404.html`, `CNAME` voor GitHub Pages
- `deploy/` `setup.sh` (eerste installatie op de server), `update.sh` (bijwerken), `intivo.env.voorbeeld`

## Website bijwerken (GitHub Pages)
```
node bouw-statisch.js
git add -A && git commit -m "..." && git push origin main
```
Pages publiceert vanaf `main`, map `/`. Het formulier op de statische site post naar `https://intern.intivo.nl/api/aanvraag`.

## Server (TransIP VPS, Ubuntu 24.04)
- Eerste keer: `ssh kamlinde@<ip> "sudo bash -s intern.intivo.nl" < deploy/setup.sh` (installeert Node, Caddy voor https, de service en een dagelijkse back-up om 03:00).
- Bijwerken: pushen, dan `ssh kamlinde@<ip> "sudo bash /opt/intivo/deploy/update.sh"`.
- Mail van het contactformulier: zet op de server in `/etc/intivo.env` (rechten 600) `SMTP_USER=info@intivo.nl` en `SMTP_PASS=…` en herstart `sudo systemctl restart intivo`. Dit bestand komt nooit in git.
- Back-ups: `/opt/intivo/data/backups` (laatste 14).

## Beveiliging
Wachtwoorden met scrypt, sessiecookie HttpOnly/SameSite=Strict/Secure, HSTS, geen indexering van het interne deel, rem op inlogpogingen. Formulier: verborgen veld, minimale invultijd, 5 aanvragen per uur per adres en alleen eigen websites als herkomst. Aanvragen worden altijd eerst bewaard; de mail is een extra.

## Agenda
Onder Agenda in het platform staan de gedeelde afspraken (Intivo en Wijntje). Abonneren kan met de geheime link `https://intern.intivo.nl/agenda/<token>.ics` (staat op de agendapagina; geen inlog nodig, de token is het geheim). Werkt in Google Agenda (Via URL) en Apple Agenda (webcal). Alleen van het platform naar de agenda, niet terug. "Nieuwe link maken" vervangt de token. Tijden zijn Europe/Amsterdam. Wijziging aan de server: nieuwe tabellen `afspraken` en `instellingen` (worden vanzelf aangemaakt), dus `update.sh` is nodig.

## Demo's in het platform (skill matrix, workforce)
Vijfde en zesde keuze in de schakelaar bovenaan (Alles, Intivo, Wijntje, Skill matrix, Workforce). Dan zie je alleen de demo: geen menu met ideeën, projecten en agenda. De demo's staan bewust **niet in git** (de repo is openbaar via GitHub Pages) maar in `data/demo/` en worden alleen na inloggen getoond. Bronnen: `Skill matrix (Intersnack)/03 Demo/Skill matrix zondag (zoeken en plannen).html` wordt `data/demo/skillmatrix.html`, en `Intivo/7 Demo Flexstand/Workforce management demo.html` wordt `data/demo/workforce.html`. Nieuwe demo toevoegen: bestand in `data/demo/`, een regel in `DEMOS` in `server.js` en een link in de schakelaar in `views.js`.
Op de server zetten of bijwerken (eenmalig, en na een nieuwe versie van een demo):
```
ssh kamlinde@149.210.154.237 "sudo mkdir -p /opt/intivo/data/demo && sudo chown intivo:intivo /opt/intivo/data/demo"
scp "<pad naar de demo>.html" kamlinde@149.210.154.237:/tmp/demo.html
ssh kamlinde@149.210.154.237 "sudo install -o intivo -g intivo -m 640 /tmp/demo.html /opt/intivo/data/demo/<skillmatrix of workforce>.html && rm /tmp/demo.html"
```

## Meldingen per mail
Onder Meldingen (rechtsboven in het platform) vult ieder zijn eigen e-mailadres in. Het adres staat in de database (tabel `instellingen`), niet in de code of in git. Bij een nieuw idee, een nieuw project of een reactie/notitie van de ander gaat er een mail met een link naar de ander. Mails aan jezelf worden niet gestuurd. De mail gaat via dezelfde SMTP-instellingen als het contactformulier (`/etc/intivo.env`). Met de knop "Stuur een testmail" controleer je ook meteen of het versturen vanaf de server werkt. Wijziging aan de server: dus `update.sh` is nodig.

## Notities
Zie `../00 Start hier (voor de nieuwe sessie).md` voor de stand, de open punten en de afspraken.

## Engelse versie
- Website: `taal-en.js` vertaalt de uitvoer van `views.website()`. `node bouw-statisch.js` maakt `index.html` (NL) en `en/index.html` (EN); op de server staat `/en`. Nieuwe tekst op de NL-pagina? Voeg de vertaling toe in `taal-en.js` (anders blijft die regel Nederlands).
- Skill matrix demo: NL/EN-knop rechts naast de tabbladen (onthoudt de keuze). Bestand: `data/demo/skillmatrix.html` (alleen op de server, niet in git).

## Urenregistratie
Tabblad Uren in het platform: uren schrijven per dag (2,5 of 2:30), koppelen aan een project of alleen een bedrijf, factureerbaar aanvinken. Weekoverzicht met totalen per persoon, maandtabel per project (Menno / C.J.), download per maand als Excel-bestand (csv met puntkomma). Je kunt alleen je eigen regels wijzigen of verwijderen; je ziet wel elkaars uren. Wijziging aan de server: nieuwe tabel `uren` (wordt vanzelf aangemaakt), dus `update.sh` is nodig. Ook het bedrijf-filter (Alles/Intivo/Wijntje) werkt op de uren.

## Wat vraagt aandacht (overzichtspagina)
Bovenaan het Overzicht staat één lijst, op volgorde van belang: nieuwe aanvragen via de website (met hoe lang ze al wachten), afspraken van vandaag en morgen, projecten met een deadline binnen 7 dagen of al verstreken, nieuwe reacties/ideeën/projecten van de ander sinds je laatste bezoek aan het Overzicht, en (na 16:00 op werkdagen) een herinnering als je nog geen uren hebt geschreven. Het aantal staat ook als teller bij Overzicht in het menu. "Sinds je laatste bezoek" wordt per gebruiker bewaard in `instellingen` (`gezien_<id>`). Er is ook een `public/manifest.webmanifest`: op de telefoon kan het platform via "Zet op beginscherm" als app worden toegevoegd. Wijziging aan de server: `update.sh`.

## Pushmeldingen
Onder Meldingen kan elk apparaat zichzelf aanmelden voor pushmeldingen (knop "Zet pushmeldingen aan op dit apparaat"). Zonder pakketten gebouwd: `push.js` (VAPID en versleuteling volgens RFC 8291, getest met het voorbeeld uit de RFC), `public/sw.js` (service worker, geserveerd als `/intern-sw.js`). De VAPID-sleutels worden bij het eerste gebruik aangemaakt en staan in `instellingen` (`vapid_priv`, `vapid_pub`): niet wijzigen of verwijderen, anders moeten alle apparaten zich opnieuw aanmelden. Abonnementen staan in tabel `push_abonnementen`; ongeldige worden automatisch verwijderd. Meldingen bij: nieuwe aanvraag via de website (beide), nieuw idee/project/reactie en nieuwe afspraak van de ander, een afspraak die binnen 30 minuten begint (beide), en 17:00 op werkdagen als je nog geen uren hebt geschreven. Op de iPhone werkt het alleen als het platform op het beginscherm staat (iOS 16.4 of nieuwer). Wijziging aan de server: `update.sh`.

## Agenda in twee richtingen
Platform naar agenda: de bestaande geheime abonnementslink (.ics). Agenda naar platform: onder Agenda koppelt iedereen de privé-iCal-link van de eigen agenda (Google: "Geheim adres in iCal-indeling"; iCloud: openbare agenda-link; Outlook). `agenda-import.js` leest die link elk kwartier in (herhalende afspraken, uitzonderingen, verplaatste afspraken en tijdzones worden verwerkt; afspraken die uit het platform zelf komen worden overgeslagen) en bewaart de komende 120 dagen in `externe_afspraken`. Standaard ziet de ander alleen "Bezet"; kiezen voor titels kan per persoon. Alleen links van calendar.google.com, *.icloud.com en Outlook zijn toegestaan. Er wordt niets teruggeschreven naar Google of Apple en er zijn geen wachtwoorden of tokens nodig. Wijziging aan de server: nieuwe tabel `externe_afspraken`, dus `update.sh`.

## Zakelijke mail in het platform
Tabblad Mail: de gedeelde mailbox info@intivo.nl lezen, zoeken, beantwoorden (ook allen), doorsturen, nieuwe mail met bijlagen, verwijderen (naar Prullenbak), markeren als ongelezen en spam. Gebouwd zonder pakketten: `imap.js` (IMAP over TLS, poort 993, standaard `imap.transip.email`), `mime.js` (lezen en maken van berichten), `mailbox.js` (logica), `mail-views.js` (schermen), SMTP via `mail.js`. Gebruikt dezelfde `SMTP_USER` en `SMTP_PASS` uit `/etc/intivo.env` (optioneel `IMAP_HOST`, `IMAP_PORT`, `IMAP_USER`, `IMAP_PASS`); er is dus geen nieuwe instelling nodig. Verstuurde mail krijgt als afzendernaam "Menno van de Linde (Intivo)" of "C.J. Kam (Intivo)" en komt ook in de map Verzonden. Mail met HTML wordt getoond in een afgeschermd kader (geen scripts, geen externe afbeeldingen tenzij je "Afbeeldingen tonen" kiest); bijlagen worden alleen als download aangeboden. Elke 2 minuten wordt gecontroleerd op nieuwe mail: teller bij Mail, regel bij "Wat vraagt aandacht" en een pushmelding. Op de server geen nieuwe tabellen, wel `update.sh`.

## Feedback bij de demo's
Naast de demo's (Skill matrix, Workforce) staat een zijpaneel "Feedback", zoals opmerkingen in de kantlijn van een gedeeld Word-document. Het platform weet in welk scherm van de demo je zit (de demo meldt dat via `postMessage`; het script wordt door `server.js` in de demo gezet bij het tonen, de demobestanden zelf blijven ongewijzigd) en koppelt je opmerking daar automatisch aan, bijvoorbeeld "Plannen" of "Opdrachtgever · Planning". Elke opmerking kan reacties krijgen en als afgehandeld worden gemarkeerd; verwijderen kan alleen je eigen opmerking. De ander krijgt een mail (als meldingen aanstaan) en een pushmelding. Tabel `demo_feedback`; nieuwe demo toevoegen: ook `tabs` en `rollen` bij `DEMOS` in `server.js` invullen. Wijziging aan de server: `update.sh`.

## Indeling van het platform (zijbalk)
Vaste zijbalk links in groepen: Vandaag; Dagelijks (Mail, Agenda, Uren); Werk (Aanvragen, Projecten, Ideeën); Demo's (Skill matrix, Workforce); onderaan Meldingen en Uitloggen. Bovenaan staat het bedrijfsvak (Alles, Intivo, Wijntje; werkt via de bestaande route `/intern/bedrijf`) en de knop "+ Nieuw" (uren, idee, project, afspraak, mail). De zijbalk is in te klappen tot alleen iconen (keuze wordt per apparaat onthouden). Op de telefoon: onderbalk met Vandaag, Mail, Agenda, Uren en Meer; Meer opent dezelfde zijbalk als lade. Alles zit in `app()` in `views.js` en het blok "Platform met zijbalk" in `public/stijl.css`; de oude bovenbalk-CSS (`.balk`, `.schakel`) wordt niet meer gebruikt. Alleen aan de server veranderd: `update.sh`.

## Feedback van C.J. verwerkt (5 december, avond)
- **Uren per week:** Uren, knop "Hele week invullen" (`/intern/uren/week`): een rij per dag met uren, project en omschrijving, "Alle werkdagen" in één keer, "Zelfde als vorige week", en een optioneel weekdoel per persoon (bewaard in `instellingen`, `uren_doel_<id>`). Het doel staat als balk op de pagina Uren en geeft donderdag en vrijdag na 12:00 een regel bij "Wat vraagt aandacht" als je er nog onder zit.
- **Disclaimer in mails:** elke verstuurde mail krijgt onderaan de standaard disclaimer (in het klein en grijs in de opgemaakte versie). De tekst staat als `DISCLAIMER` in `mailbox.js`.
- **Workforce-demo** (`Intivo/7 Demo Flexstand/`): "Won" heet nu "Deal won" in de Engelse weergave; documentnamen in meldingen worden nu vertaald; marge en analyse uitgebreid; Accountant NL en Accountant PT; tabblad Juridisch en IND. De demo op de server moet opnieuw naar `/opt/intivo/data/demo/workforce.html` (zie "Demo's in het platform").

## Boekhouding
Onder Werk, "Boekhouding": inkomsten en kosten per bedrijf met btw, per kwartaal, maand of jaar. Per boeking: datum, klant of leverancier, omschrijving, categorie, factuurnummer, bedrag incl. btw (komma of punt), btw-tarief (21, 9 of 0%), betaald ja/nee, optioneel een project en een bon of factuur (pdf, jpg, png of webp, max 8 MB; opgeslagen in `data/bonnen/`, niet in git, wordt door `backup.js` mee bewaard). Het overzicht toont inkomsten, kosten, resultaat, btw af te dragen of terug te vragen (per tarief), nog te ontvangen en per categorie. "Download voor de boekhouder" geeft een Excel-bestand (csv met puntkomma). Openstaande facturen ouder dan 30 dagen komen bij "Wat vraagt aandacht". Beide gebruikers kunnen alles zien en wijzigen. Code: `boekhouding.js` (bedragen, btw, perioden, export), `boek-views.js` en de routes in `server.js`. Het is een hulpmiddel en geen vervanging van de boekhouder of een boekhoudpakket: geen btw-aangifte, geen bankkoppeling. Wijziging aan de server: tabel `boekingen`, dus `update.sh`.

## Kosten snel toevoegen (Boekhouding)
Bovenaan Boekhouding staat "Kosten toevoegen": bedrag incl. btw, waarvoor, datum, btw-tarief (standaard 21%) en een foto of pdf van de bon als bewijs. Opslaan maakt direct een boeking (categorie Overig, betaald, bedrijf volgens het bedrijfsvak). "Meer opties" opent het volledige formulier met leverancier, categorie, factuurnummer, project en een afwijkend btw-bedrag. Er wordt niets automatisch gelezen en er gaat niets naar een externe dienst. Een eerdere versie met automatisch bonnen lezen via een AI-dienst is bewust weggehaald.

## Cijfertje bij het app-icoon
Als het platform op het beginscherm staat (iPhone vanaf iOS 16.4, Android) krijgt het icoon een cijfer: het aantal punten bij "Wat vraagt aandacht" (hetzelfde getal als bij Vandaag in het menu). De pagina zet het cijfer bij elke keer openen en elke 2 minuten (`/intern/teller`); de service worker (`public/sw.js`) zet het bij elke pushmelding (de server stuurt per ontvanger `badge` mee, zie `badgeVoor` in `server.js`). Voorwaarden: de app is via Safari "Zet op beginscherm" toegevoegd nadat het manifest er stond, en op dat toestel zijn pushmeldingen aangezet onder Meldingen.

## Salesdecks in het platform
Onder Werk, "Salesdecks": per branche een pdf (bekijken in een nieuw tabblad of downloaden) en de gespreksnotities. Bestanden staan in `data/salesdecks/` (niet in git; `<naam>.pdf` en `<naam>.md` voor facilitaire-diensten, flex-en-detachering, bouw-en-groenvoorziening en vakantieverhuur) en worden op de server gezet naar `/opt/intivo/data/salesdecks/`. Een nieuwe versie van een deck: pdf vervangen op de server, de pagina hoeft niet te veranderen. Bronnen en bewerkbare versies: `Intivo/8 Salesdecks/`.
- Feedback bij salesdecks: elk deck heeft een Feedback-veld (kies de dia, schrijf wat er moet veranderen, reageren en afhandelen); werkt via dezelfde tabel en routes als de demo-feedback, sleutel 'deck-<naam>'.
- Feedback-overzicht: Werk, Feedback (/intern/alle-feedback): alle opmerkingen bij demo's en salesdecks, filter op open/afgehandeld, bron en persoon; reageren en afhandelen; teller in het menu en een regel bij 'Wat vraagt aandacht'.

## Contracten (samenwerkingsovereenkomst met velden en ondertekenen)
- Menu Werk, Contracten (`/intern/contracten`). Het contract staat als tekst in `data/contracten/samenwerkingsovereenkomst.md` (niet in git, bevat adressen en geboortedatums) met invulvelden `{{naam}}`. De velden staan in `contract.js`.
- Gegevens invullen op de pagina, het contract hieronder werkt direct mee. Pdf maken: knop "Opslaan als pdf" (printweergave, kies Opslaan als pdf).
- Ondertekenen: Menno en C.J. tekenen elk met vinger of muis. Vastgelegd worden de tekening, tijd, IP, browser en een controlecijfer (sha256) van de tekst. Na de eerste handtekening zijn de gegevens vergrendeld; wissen kan tot beiden getekend hebben. Daarna is het contract definitief.
- Het is een eenvoudige elektronische handtekening. De kolom van Intivo B.V. blijft leeg tot de BV is opgericht.
- Op de server: `data/contracten/samenwerkingsovereenkomst.md` zelf kopiëren naar `/opt/intivo/data/contracten/`.
- Artikelen aanpassen: op de contractpagina klapt elk artikel open als tekstveld. Je kunt cijfers en zinnen wijzigen en clausules toevoegen of schrappen, met `{{veld}}` voor invulvelden. De aangepaste tekst staat per contract in de database (kolom `bron`), het sjabloonbestand blijft ongewijzigd. "Terugzetten naar origineel" haalt één artikel terug. Na de eerste handtekening is alles vergrendeld. De codes voor de handtekeningen (`§HAND_MENNO§` enzovoort) moeten blijven staan.

## Flexstand-demo opnieuw ingericht (8 december)
- `data/demo/workforce.html` is nu de nieuwe Flexstand-demo (bron en bouwbestand in `Intivo/7 Demo Flexstand/`, bestand `Flexstand platform demo.html`, in de stijl van hun website). De oude demo staat nog in dezelfde map als `Workforce management demo.html`.
- Indeling volgens C.J.: Dashboard, Mail, Medewerkers (Excel-opmaak met hun kolommen), Klanten, Documenten, Finance, Operatie, plus Planning, Logboek en Rechten. Rollen: Admin, Beheerder, Medewerker (inlog met ID-nummer), Accountant.
- Het platform leest de onderdelen nu ook uit het zijmenu (`#zij`) voor de feedback-koppeling.

## Offertes en andere documenten (Contracten, + knop)
- Op `/intern/contracten` staat een **+** rechtsboven. Daarmee maak je een **offerte**, **dienstverleningsovereenkomst**, **geheimhoudingsverklaring (NDA)** of **leeg document**, in het Nederlands of Engels (offerte staat standaard op Engels, klant Flexstand). Bron van de standaardteksten: `docs.js` (in git, geen persoonsgegevens).
- Elk document heeft gegevens (nummer, datum, geldigheid, betaaltermijn, opzegtermijn, btw, enz.), artikelen (tekst met `{{velden}}`, opsommingen met `- `, omhoog/omlaag/verwijderen/nieuw) en bij een offerte **prijsregels** (eenmalig, per maand, op verbruik) met automatische totalen en btw. De prijzen staan leeg: er wordt niets verzonnen. Ondertekenen of versturen kan pas als alles is ingevuld.
- Ondertekenen: Menno of C.J. tekent namens Intivo. Daarna maak je een **ondertekenlink** voor de klant (`/ondertekenen/<geheime code>`, zonder inloggen). Je verstuurt de mail zelf, de knop opent je mailprogramma met de link. De klant leest, vult zijn naam in, vinkt akkoord aan en tekent en kan een pdf opslaan. Dan staat het document op ondertekend en krijgen Menno en C.J. een melding.
- Vastgelegd per handtekening: tekening, tijd, IP, browser en een controlecijfer (sha256) van de tekst. Na de eerste handtekening is het document vergrendeld. De klant kan alleen tekenen als de tekst nog dezelfde is. "Terug naar concept" wist handtekeningen en trekt de link in (kan niet meer als beide hebben getekend).
- Tabellen: `documenten` en `doc_handtekeningen`. Dit is een eenvoudige elektronische handtekening.
