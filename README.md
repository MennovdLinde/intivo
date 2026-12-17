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

## Demo's in het platform (skill matrix, Flexstand, R. Cassa)
In de zijbalk onder Demo's: Skill matrix, Flexstand en Schoonmaakplatform; onder **Demo naar live**: R. Cassa website en R. Cassa intern (zie onderaan). Dan zie je alleen de demo: geen menu met ideeën, projecten en agenda. De demo's staan bewust **niet in git** (de repo is openbaar via GitHub Pages) maar in `data/demo/` en worden alleen na inloggen getoond. Bronnen (map `/home/menno/Intivo/2 Klanten/`): `Intersnack/03 Demo/Skill matrix zondag (zoeken en plannen).html` wordt `data/demo/skillmatrix.html`, `Flexstand/2 Demo/Flexstand platform demo.html` wordt `data/demo/workforce.html` (in het menu "Flexstand"; de sleutel blijft `workforce` omdat feedback en tijdlijn daaraan hangen) en `R. Cassa/5 Demo/index.html` wordt `data/demo/rcassa.html`. De R. Cassa-demo staat sinds 10-12-2026 alleen nog in het platform: de GitHub-repo (en de GitHub Pages-link) is verwijderd, `R. Cassa/5 Demo` is alleen nog een lokale git-repo zonder remote. Nieuwe demo toevoegen: bestand in `data/demo/`, een regel in `DEMOS` in `server.js` (de paden volgen vanzelf) en een link in het menu in `views.js`.
Op de server zetten of bijwerken (eenmalig, en na een nieuwe versie van een demo):
```
ssh kamlinde@149.210.154.237 "sudo mkdir -p /opt/intivo/data/demo && sudo chown intivo:intivo /opt/intivo/data/demo"
scp "<pad naar de demo>.html" kamlinde@149.210.154.237:/tmp/demo.html
ssh kamlinde@149.210.154.237 "sudo install -o intivo -g intivo -m 640 /tmp/demo.html /opt/intivo/data/demo/<skillmatrix, workforce of rcassa>.html && rm /tmp/demo.html"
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
Naast de demo's (Skill matrix, Flexstand, R. Cassa) staat een zijpaneel "Feedback", zoals opmerkingen in de kantlijn van een gedeeld Word-document. Het platform weet in welk scherm van de demo je zit (de demo meldt dat via `postMessage`; het script wordt door `server.js` in de demo gezet bij het tonen, de demobestanden zelf blijven ongewijzigd) en koppelt je opmerking daar automatisch aan, bijvoorbeeld "Plannen" of "Opdrachtgever · Planning". Elke opmerking kan reacties krijgen en als afgehandeld worden gemarkeerd; verwijderen kan alleen je eigen opmerking. De ander krijgt een mail (als meldingen aanstaan) en een pushmelding. Tabel `demo_feedback`; nieuwe demo toevoegen: ook `tabs` en `rollen` bij `DEMOS` in `server.js` invullen. Wijziging aan de server: `update.sh`.

## Indeling van het platform (zijbalk)
Vaste zijbalk links in groepen: Vandaag; Dagelijks (Mail, Agenda, Uren); Werk (Aanvragen, Projecten, Ideeën); Demo's (Skill matrix, Flexstand, R. Cassa); onderaan Meldingen en Uitloggen. Bovenaan staat het bedrijfsvak (Alles, Intivo, Wijntje; werkt via de bestaande route `/intern/bedrijf`) en de knop "+ Nieuw" (uren, idee, project, afspraak, mail). De zijbalk is in te klappen tot alleen iconen (keuze wordt per apparaat onthouden). Op de telefoon: onderbalk met Vandaag, Mail, Agenda, Uren en Meer; Meer opent dezelfde zijbalk als lade. Alles zit in `app()` in `views.js` en het blok "Platform met zijbalk" in `public/stijl.css`; de oude bovenbalk-CSS (`.balk`, `.schakel`) wordt niet meer gebruikt. Alleen aan de server veranderd: `update.sh`.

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
Onder Werk, "Salesdecks": per branche een pdf (bekijken in een nieuw tabblad of downloaden) en de gespreksnotities. Bestanden staan in `data/salesdecks/` (niet in git; `<naam>.pdf` en `<naam>.md` voor facilitaire-diensten, flex-en-detachering, bouw-en-groenvoorziening en vakantieverhuur) en worden op de server gezet naar `/opt/intivo/data/salesdecks/`. Een nieuwe versie van een deck: pdf vervangen op de server, de pagina hoeft niet te veranderen. Bronnen en bewerkbare versies: `Intivo/1 Bedrijf/Salesdecks/`.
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

## Boekhouding: btw splitsen, categorieën, meerdere bonnen (10 december)
- **Btw per regel:** een boeking heeft nu één of meer regels (tabel `boeking_regels`), elk met bedrag, tarief (21%, 9%, 0%, vrijgesteld, btw verlegd) en categorie. Bedragen vul je in als incl. of excl. btw (keuze per boeking); btw en totalen worden per regel op de cent berekend (halve cent naar boven), live in het formulier en opnieuw op de server (`regelCenten` in `boekhouding.js`, zelfde formule in het script in `boek-views.js`). Een creditering kan met een minteken.
- **Categorieën met belastingtermen** (lijst `CATEGORIEEN` in `boekhouding.js`, met korte toelichting waar nodig; de boekhouder bevestigt de indeling). Per regel kiesbaar, filterbaar op het overzicht en in de export. Privé-opname/-storting telt niet mee in omzet, kosten, resultaat en btw.
- **Btw-overzicht per periode** (kwartaal, maand, jaar) op de pagina Boekhouding: omzet en btw per tarief, voorbelasting per tarief, te betalen of terug te vragen. Informatief, geen aangifte.
- **Excel-export** (puntkomma, UTF-8 BOM): nu één rij per boekingsregel met kolommen voor categorie, tarief, excl., btw, incl. en aparte kolommen per tarief (21%, 9%, 0%, vrijgesteld, verlegd).
- **Bonnen:** meerdere per boeking (tabel `boeking_bonnen`, maximaal 8), foto maken (camera op de telefoon) of foto/pdf kiezen, grote foto's worden in de browser verkleind, controle op de inhoud van het bestand (niet op de naam), tot 15 MB per bestand en 40 MB per keer, bonnen bekijken en verwijderen op de boekingspagina, bevestiging na opslaan. Geen automatisch uitlezen.
- **Migratie:** draait automatisch bij het starten van de server (`migreerBoekingen` in `db.js`, in één transactie, veilig om vaker te draaien). Elke bestaande boeking wordt één regel met hetzelfde bedrag en tarief; een afwijkend btw-bedrag blijft precies zo staan; de oude kolommen in `boekingen` blijven ongewijzigd en de bonnen komen in `boeking_bonnen`. Nieuwe kolom `boekingen.doc_id` (factuur waaruit de boeking komt).

## Documenten (voorheen Contracten): sjablonen en zakelijke papieren
- Zijbalk: **Documenten** (`/intern/documenten`, onderkop "Sjablonen en zakelijke papieren"). `/intern/contracten` en alle oude links (`/intern/contracten/<id>`, `/intern/documenten/<id>`, `/ondertekenen/<code>`) blijven werken; het contract tussen de oprichters staat in dezelfde lijst.
- Sjablonen (NL en EN) in `docs.js` en het nieuwe `docs-sjablonen.js`: factuur, creditnota, betalingsherinnering, offerte, opdrachtbevestiging, dienstverleningsovereenkomst, samenwerkingsovereenkomst (partner), verwerkersovereenkomst (AVG), geheimhouding, algemene voorwaarden (kale structuur), zakelijke brief en leeg document. Verwerkersovereenkomst, algemene voorwaarden en de overeenkomsten tonen in het scherm "Conceptsjabloon, laat juridisch/fiscaal controleren"; op de pdf staat geen disclaimer.
- **Bedrijfsgegevens** (`/intern/documenten/bedrijfsgegevens`, in `instellingen` onder `bedrijfsgegevens`): naam, adres, KvK, btw-nummer, IBAN, e-mail. Standaard leeg (naam Intivo, info@intivo.nl en intivo.nl vooringevuld); wat ontbreekt wordt gemeld. Een concept volgt de actuele gegevens, een definitief of ondertekend document houdt zijn kopie.
- Facturen: nummering per jaar (hoogste bestaande nummer + 1), regels met btw per tarief, betaaltermijn en vervaldatum. Facturen, creditnota's, herinneringen en brieven worden niet getekend maar **definitief gemaakt** (vergrendeld); factuur en creditnota vragen daarvoor eerst alle bedrijfsgegevens. **Boek als inkomst** maakt in Boekhouding één boeking met een regel per tarief (creditnota negatief); de factuur wordt gemarkeerd en vergrendeld zolang de boeking bestaat.
- Dupliceren (nieuw nummer, datum van vandaag, zonder handtekeningen), live voorbeeld (wijzigingen worden na een korte pauze als concept bewaard en het voorbeeld ververst), pdf via "Opslaan als pdf" (afdrukweergave). Klantgegevens worden uit het laatste document voor dezelfde klant overgenomen.
- De bestaande soorten (offerte, overeenkomst, NDA, leeg, R. Cassa) renderen onveranderd; hashes van al getekende documenten blijven geldig.

## Op de server (deze wijzigingen)
Pushen en `update.sh` draaien is nodig. Nieuwe bestanden in git: `docs-sjablonen.js` (nog `git add` doen). De migratie van de boekingen draait vanzelf bij het herstarten van de service; er is geen handwerk nodig. Gewijzigd: `boekhouding.js`, `boek-views.js`, `db.js`, `docs.js`, `mailbox.js`, `server.js`, `views.js`, `public/stijl.css`, `README.md`. Doe vooraf een back-up (`node backup.js`) als extra veiligheid.

## Tijdlijn per project (feedbackrondes en demoversies) en ideeën zaaien
**Wat het is.** Op elke projectpagina staat onder Taken een kop "Tijdlijn": bovenaan een samenvatting (aantal demoversies, voorstel t/m versie N, aantal feedbackrondes, laatste demoversie, laatste feedback verwerkt), daaronder de regels met kleur per soort (Demo, Feedback, Verwerkt, Voorstel, Afspraak, Notitie), filterknoppen en een knop om oudste of nieuwste bovenaan te zetten. Met "+ Regel toevoegen" voeg je zelf een regel toe (soort, datum, titel, toelichting, versienummer; bij een demoversie zonder nummer wordt het volgende nummer binnen dat project en die demo gebruikt); "Wijzig" opent een formulier om te wijzigen of te verwijderen. De demo's zelf tonen nog steeds altijd het bestand in `data/demo/`; de tijdlijn is alleen het logboek. Bij de demo staat in de kop "Versie N, bijgewerkt <datum>".
- **Koppeling demo en project.** Tabel `demo_projecten` (sleutel = `demo_feedback.demo`, dus `skillmatrix`, `workforce` of `deck-<salesdeck>`). Instellen op de projectpagina onder "Gekoppelde demo's" (een demo hoort bij één project). De seed koppelt `skillmatrix` aan "Skill matrix Intersnack" `workforce` aan "Flexstand" en `rcassa` aan "R. Cassa platform" (alleen als de demo nog bij geen project hoort). Een nieuwe demo of nieuw salesdeck verschijnt vanzelf in die lijst zodra het in `DEMOS` of `SALESDECKS` in `server.js` staat. Feedback bij gekoppelde demo's komt vanzelf als "Feedbackronde N" (reacties per demo en per dag) en "Feedback verwerkt" (reacties die op afgehandeld zijn gezet, per dag) in de tijdlijn; die regels worden bij het tonen afgeleid uit `demo_feedback` en niet opgeslagen. Staat er op die dag al een handmatige feedback- of verwerkt-regel, dan blijft de automatische weg (geen dubbele regels).
- **Automatische demoversie-log.** Bij het starten van de server wordt de sha256 van elk bestand in `data/demo/` vergeleken met de laatst vastgelegde (tabel `demo_hash`). Afwijkend: nieuwe regel "demoversie N" met de datum van vandaag. De eerste keer wordt alleen de hash vastgelegd (als versie 1, of het hoogste nummer dat al in de tijdlijn staat), er wordt dan niets gelogd. Na een nieuwe demo dus: bestand op de server zetten, `systemctl restart intivo` (of `update.sh`), daarna eventueel de omschrijving aanvullen met:
```
node server.js demo-versie <demo> "<wat is er veranderd>"       # bijv. workforce
node server.js demo-versie <demo> "<omschrijving>" --toch        # nieuwe versie loggen terwijl het bestand niet is veranderd
node server.js tijdlijn-toevoegen '<json of bestand>'            # {"project":"Flexstand","soort":"mijlpaal","datum":"2026-12-11","titel":"...","tekst":"...","versie":null,"sleutel":"optioneel-uniek"}
```
`demo-versie` vult de omschrijving aan als de server de nieuwe versie al automatisch heeft gelogd, anders logt het de nieuwe versie zelf.
- **Wijziging aan de database:** drie nieuwe tabellen (`project_tijdlijn`, `demo_projecten`, `demo_hash`), additief; bestaande tabellen en gegevens blijven ongemoeid. Verwijder je een project, dan verdwijnt zijn tijdlijn mee.

### Tijdlijnen en ideeën zaaien (eenmalig, veilig om te herhalen)
De geschiedenis tot nu toe en de nieuwe ideeën staan in `seed/tijdlijn.json` en `seed/ideeen.json`. Die map staat in `.gitignore`: de repo is openbaar (GitHub Pages) en die bestanden bevatten klantgegevens, bedragen en chatinhoud. De scripts `seed-tijdlijn.js` en `seed-ideeen.js` staan wel in git. Elke tijdlijnregel heeft een vaste `sleutel` en een ander idee wordt overgeslagen als titel en bedrijf al bestaan, dus draaien en nog eens draaien voegt niets dubbel toe. Op de server:
```
cd /opt/intivo && sudo -u intivo node backup.js          # back-up eerst
# vanaf je eigen computer, in de map intivo-site: de twee seed-bestanden meegeven
ssh kamlinde@149.210.154.237 "sudo mkdir -p /opt/intivo/seed && sudo chown kamlinde /opt/intivo/seed"
scp seed/tijdlijn.json seed/ideeen.json kamlinde@149.210.154.237:/opt/intivo/seed/
# op de server (na push en update.sh):
cd /opt/intivo && sudo -u intivo node server.js tijdlijn-seed
cd /opt/intivo && sudo -u intivo node server.js ideeen-seed
```
(De service draait als gebruiker `intivo` met de map `/opt/intivo` en de database in `/opt/intivo/data`; de scripts gebruiken dezelfde database.) `tijdlijn-seed` zet ook de demo-versie op het hoogste nummer uit de seed, zodat de eerstvolgende start geen ten onrechte nieuwe versie logt. Nieuwe regels later toevoegen kan in het platform zelf of met `tijdlijn-toevoegen`.
Nieuwe bestanden: `tijdlijn.js`, `tijdlijn-views.js`, `seed-tijdlijn.js`, `seed-ideeen.js`; gewijzigd: `db.js`, `server.js`, `views.js`, `public/stijl.css`, `.gitignore`, `README.md`.

## Prijsvoorstellen en offertes (Documenten)
Op de pagina Documenten staat een blok "Prijsvoorstellen": per voorstel de pdf en een knop **Offerte maken** (`/intern/documenten/prijsvoorstellen/<sleutel>`). Je kiest het pakket of de optie (en bij R. Cassa de betaalwijze A, B of C) en het platform maakt een offerte als concept met de prijsregels en tekst uit het voorstel. Bij een gespreide betaalwijze wordt het eenmalige bedrag gesplitst in een deel vooraf en een bedrag per maand (afgerond op hele euro's, zoals in het voorstel). De offerte onthoudt uit welk voorstel ze komt (`data.bron`) en er komt een regel in de tijdlijn van het project. Daarna werkt alles zoals bij elke offerte: aanpassen, ondertekenen, link naar de klant.

De voorstellen staan **niet in git** (klantnamen en bedragen; de repo is openbaar) maar in `data/prijsvoorstellen/`: `prijsvoorstellen.json` (voorstellen, opties, betaalwijzen, offertetekst met `{{optie}}`, `{{optie_tekst}}`, `{{betaalwijze}}`, `{{betaal_tekst}}`, `{{voorstel}}`, `{{voorstel_datum}}`; de gewone `{{klant}}`, `{{geldig_tot}}` enz. blijven werken) en de pdf's. Code: `prijsvoorstellen.js`. Op de server zetten:
```
ssh kamlinde@149.210.154.237 "sudo mkdir -p /opt/intivo/data/prijsvoorstellen && sudo chown kamlinde /opt/intivo/data/prijsvoorstellen"
scp data/prijsvoorstellen/* kamlinde@149.210.154.237:/opt/intivo/data/prijsvoorstellen/
ssh kamlinde@149.210.154.237 "sudo chown -R intivo:intivo /opt/intivo/data/prijsvoorstellen"
```
Een nieuw voorstel toevoegen: pdf in die map en een blok in `prijsvoorstellen.json` (geen herstart nodig). Een voorstel zonder opties staat er alleen ter archief.

## Mailen met pdf (offertes en documenten)
Op een document staan **Mailen als pdf**, **Ondertekenen en verzenden** (tekenen en meteen de mail klaarzetten) en **Verzenden naar de klant**. Je komt in Mail met een kant-en-klare tekst in de taal van het document; de pdf's gaan als bijlage mee. Standaard aangevinkt: dit document en de andere niet-ondertekende documenten van dezelfde soort voor dezelfde klant (bij Flexstand dus beide proposals). Er wordt niets verstuurd tot je op Versturen klikt. Alle mail uit intern gaat in Intivo-opmaak (`mooiHtml` in `mailbox.js`: donkere kop met logo van `https://intivo.nl/public/logo-wit.png`, voettekst, disclaimer), met een voorbeeld onder het opstelscherm.

De pdf wordt op de server gemaakt (`pdf.js`) met headless Chrome uit `/opt/chrome-pdf` (ander pad: `INTIVO_CHROME`). Eenmalig installeren op de server:
```
sudo apt-get install -y libnss3 libatk1.0-0t64 libatk-bridge2.0-0t64 libcups2t64 libxkbcommon0 libxcomposite1 libxdamage1 libxrandr2 libxfixes3 libgbm1 libdrm2 libpango-1.0-0 libcairo2 libasound2t64 fonts-liberation fonts-crosextra-carlito unzip
sudo mkdir -p /opt/chrome-pdf && cd /opt/chrome-pdf && sudo npx -y @puppeteer/browsers install chrome-headless-shell@stable --path /opt/chrome-pdf
```
Losse pdf downloaden: `/intern/documenten/<id>/pdf`.

## Bon scannen (Boekhouding)
Bij een nieuwe boeking staat bovenaan het blok **Bon scannen** (Foto maken / Foto kiezen): de foto wordt meteen gelezen. Een foto die je onderaan bij de bonnen toevoegt wordt ook gelezen zolang er nog geen bedrag is ingevuld. Het snelformulier bovenaan het boekhoudoverzicht is weg; daar staan alleen de knoppen + Kosten, + Inkomst en de Excel-download. De browser verkleint de foto (max. 1568 px) en stuurt hem naar `/intern/boekhouding/scan`; `bonscan.js` laat Claude (Anthropic API, model `claude-haiku-4-5`, gestructureerd antwoord) leverancier, datum, bonnummer, omschrijving en per btw-tarief het bedrag incl. btw en een categorie teruggeven. Het formulier wordt ingevuld en de foto komt als bewijs bij de boeking; er wordt niets opgeslagen tot je zelf op Opslaan drukt. Wijkt de som van de regels af van het totaal op de bon, dan staat dat in de melding.

Sinds 16-12 kan dat ook met een **pdf-factuur** (knop "Foto of pdf kiezen", of een pdf onderaan bij de bonnen): de pdf gaat ongewijzigd als document naar Claude (max. 15 MB), die ook pdf's met meerdere pagina's en gescande pdf's leest. Kosten ongeveer 1 tot 2 cent per factuur. Een verkoopfactuur van Intivo zelf krijgt de klant als relatie.

Zonder pakketten (directe `fetch` naar de Messages API). Aanzetten: zet `ANTHROPIC_API_KEY=...` in `/etc/intivo.env` op de server (zelf intypen, niet in git) en draai `update.sh` (herstart). Zonder sleutel is de knop er niet. Ander model kiezen kan met `INTIVO_AI_MODEL` in hetzelfde bestand (bijv. `claude-opus-5-5`, nauwkeuriger maar duurder). Kosten: minder dan een halve cent per bon met Haiku (gemeten 11-12: ca. 3.200 tokens in, 200 uit, 3 tot 4 seconden). De AI geeft per btw-tarief excl., btw en incl. zoals op de bon; de code rekent incl. zelf na en kiest wat optelt tot het totaal. Een datum in de toekomst of ouder dan 4 maanden wordt gemeld; het aantal tokens per scan staat in het log (`journalctl -u intivo`).

## Klanten en Pijplijn (11 december)
_14 december: in het scherm heet Pijplijn nu **Traject** (menu, kop, Vandaag, Ideeën). Het adres blijft `/intern/pijplijn` en in de code heet het nog pijplijn._
**Klanten** (`/intern/klanten`): het klantenbestand. Per klant bedrijfsgegevens (KvK, btw, adres, factuur-e-mail, website, branche), contactpersonen (één is hoofdcontact), deals, projecten, documenten en notities. Een nieuw document, een offerte of contract uit een prijsvoorstel en de knop **Klantgegevens overnemen** op een concept vullen adres, KvK, btw-nummer, contactpersoon en e-mail vanzelf in. Typ je ergens een nieuwe klantnaam (document, deal), dan komt die in het klantenbestand. Een nieuwe naam bij een klant past ook de projecten en nog niet getekende concepten aan.

**Pijplijn** (`/intern/pijplijn`, deals op `/intern/deals/<id>`): kanban met de fases Lead, Kennismaking, Demo, Prijsvoorstel en Onderhandeling (slepen op de computer, knoppen op de dealpagina). Een deal heeft een eenmalig bedrag, een maandbedrag, een kans (leeg = standaard per fase: 10/20/40/60/80%), een eigenaar en altijd een **volgende stap met datum**. Ontbreekt die of is de datum voorbij, dan kleurt hij rood en staat hij bij Vandaag. "Vorige stap gedaan" zet de oude stap als notitie in de geschiedenis; faseovergangen worden ook vastgelegd. **Gewonnen** maakt (optioneel) een project met een regel in de tijdlijn en zet de klant op Klant; **Verloren** vraagt een reden. Bij een aanvraag van de website maakt **Maak deal** klant, contactpersoon en deal in één keer.

Database: nieuwe tabellen `relaties`, `contactpersonen`, `deals`, kolom `relatie_id` bij `projects` en `documenten`. Bij de eerste start worden de klantnamen uit documenten, projecten en boekingen eenmalig relaties (met adres, KvK en contactpersoon uit het laatste document). Code: `relaties.js`, `relatie-views.js`.

Startvulling (niet in git, `seed/deals-start.json`): R. Cassa, Flexstand, Intersnack en de lead kerstverlichting, met contactpersonen en bedragen. Veilig om vaker te draaien:
```
scp seed/deals-start.json kamlinde@149.210.154.237:/opt/intivo/seed/
cd /opt/intivo && sudo -u intivo node server.js deals-seed seed/deals-start.json Menno
```

## Pijplijn stap 3: de flow aan elkaar (11 december)
- **Documenten schuiven de deal mee.** Een offerte, opdrachtbevestiging of overeenkomst hoort bij de deal waarvandaan hij gemaakt is (links op de dealpagina geven `deal=<id>` mee, opgeslagen als `data.deal_id`), anders bij de enige open deal van die klant. Versturen (link maken of verzenden) zet de deal op Prijsvoorstel (offerte) of Onderhandeling (contract) als hij nog eerder stond, met een notitie, en plant "Reactie op de offerte navragen" over 5 dagen als er geen stap in de toekomst staat. Tekent de klant via de link, dan wordt de deal **gewonnen**: bedragen uit de prijsregels van het getekende document, project aangemaakt (of het bestaande op Lopend), regel in de tijdlijn, pushmelding. Code: `dealNaDocument` en `winDeal` in `server.js`.
- **Mail op de klant- en dealpagina.** Mails in Postvak IN en Verzonden van info@intivo.nl van en naar de klant, gezocht op het domein van de klant (als dat geen gmail/hotmail enz. is) en anders op de losse adressen van de contactpersonen. Wordt los geladen (`/intern/klanten/<id>/mails`) zodat de pagina niet op de mailserver wacht. Met een knop om een mail te sturen aan het hoofdcontact.
- **Volgende stappen in de agenda.** De agenda toont de volgende stappen van open deals op hun datum, en de agenda-link (Google/Apple) bevat ze als hele-dag-items voor de eigenaar van de deal.

## Pijplijn stap 4: cijfers en maandfacturen (11 december)
- **Verkoop op Vandaag.** Open pijplijn (eenmalig en per maand), gewogen waarde, gewonnen dit kwartaal, vaste maandomzet (maandbedragen van gewonnen deals die al gefactureerd worden, plus wat nog op de startdatum wacht), aantal deals met een verlopen of ontbrekende stap en het percentage gewonnen. Op Pijplijn → Gewonnen en verloren: winstpercentage, gewonnen bedragen en de meest genoemde reden van verlies.
- **Maandfactuur.** Op een gewonnen deal staat het blok Maandfactuur: bedrag per maand en "Factureren vanaf" (bijv. de go-live). Vanaf die datum maakt de server eenmaal per dag (in `tik`, `maandfacturen()`) voor elke deal waarvan de huidige maand nog niet gefactureerd is een **concept**-factuur: klantgegevens uit het klantenbestand, één regel "Maandelijkse platformkosten <maand>" met 21% btw, taal zoals het laatste document van die klant, en een pushmelding. Er wordt niets verstuurd; concept-maandfacturen staan bij Vandaag tot ze definitief zijn. Er is ook een knop om de factuur van deze maand meteen te maken. Kolommen `deals.factuur_start` en `deals.gefactureerd_tot` (JJJJ-MM); de factuur onthoudt `data.deal_id` en `data.periode`.

## Projecten uit het menu, Ideeën opnieuw ingericht (12 december)
- **Projecten** staat niet meer in het menu. De deal is de plek voor alles: op de dealpagina staat het blok **Uitvoering** met de taken en de tijdlijn (demoversies, feedbackrondes, voorstellen), plus de oude projectnotities in de geschiedenis. Een gewonnen deal maakt altijd de uitvoering aan; bij een open deal kan het met "Taken en tijdlijn nu al starten" (bijv. voor een demo). Onder water blijft de tabel `projects` bestaan (uren, boekhouding, tijdlijn en demokoppelingen gebruiken hem); `/intern/projecten/<id>` stuurt door naar de deal (`?los=1` toont de oude projectpagina), `/intern/projecten` naar de pijplijn. Bij de eerste start krijgt elk project zonder deal eenmalig een deal (Lopend/Afgerond → gewonnen, Gepauzeerd → verloren, anders open), instelling `projecten_naar_deals_v1`.
- **Ideeën** is één lijst onder elkaar: bovenaan snel invoeren (titel, korte uitleg, bedrijf), filters Alle / Nieuw / In de pijplijn / Geparkeerd en zoeken. Op een idee: Parkeren of Weer oppakken, en **Klant gevonden? → Door naar de pijplijn** (maakt klant, contactpersoon en een deal in de fase Lead met de tekst van het idee; kolom `ideas.deal_id`). Ideeën staat onderaan bij Werk.

## KvK-koppeling bij Klanten (12 december)
Op het klantformulier staat **Ophalen bij de KvK**: zoek op naam of KvK-nummer, kies het bedrijf, en naam (als die leeg is), KvK-nummer, bezoekadres, postcode en plaats, branche (SBI-hoofdactiviteit) en website worden ingevuld en groen gemarkeerd; daarna zelf Opslaan. Op de klantpagina haalt **Bijwerken uit KvK** het adres opnieuw op (branche en website alleen als ze leeg zijn) en zet een notitie; zonder KvK-nummer ga je naar het formulier met de naam al gezocht. In de klantenlijst kun je ook op KvK-nummer zoeken. Het btw-nummer staat niet in het Handelsregister.

Code: `kvk.js` (Zoeken API v2, gratis; Basisprofiel API v1, € 0,02 per opvraging; abonnement € 6,40 per maand, aanvragen op developers.kvk.nl). Aanzetten: `KVK_API_KEY=...` in `/etc/intivo.env` en `update.sh`. Zonder sleutel zijn de knoppen er niet. Lokaal proberen kan met `KVK_TEST=1` (openbare testomgeving van KVK met nepbedrijven, bijv. 68750110 en 69599084).

## Demo met meerdere pagina's (R. Cassa website, 12 december)
Een demo in `DEMOS` kan nu ook een map zijn: `map: 'rcassa-website'` serveert `data/demo/rcassa-website/` onder `/intern/rcassaweb/demo/<pad>` (index.html per map, alleen bestanden binnen de map, `X-Robots-Tag: noindex`). In elke html-pagina komt het feedbackscript erbij. `bestand` wijst naar `rcassa-website/index.html` (voor de versiecontrole en de melding als de demo ontbreekt). Bron en bouwscript staan in de klantmap: `2 Klanten/R. Cassa/6 Website/`.

## Geheime deellink voor een demo-map (14 december)
Op de demopagina van een demo met meerdere pagina's (nu: R. Cassa website) staat **Deellink maken**. Dat maakt een willekeurige code (`instellingen.deellink_<demo>`) en een link `https://intern.intivo.nl/voorbeeld/<code>/` die de site laat zien **zonder in te loggen**: alleen de bestanden uit die map, zonder feedbackscript, met `noindex, nofollow` (header en meta) en `Referrer-Policy: no-referrer`. **Intrekken** maakt de link meteen ongeldig; **Nieuwe link** vervangt hem. Code: `serveerDemoMap` en `deellink` in `server.js`.

## To-do (14 december)
**To-do** (`/intern/todo`, in het menu onder Dagelijks na Agenda, ook in de onderbalk op de telefoon en in het menu "+ Nieuw"): losse punten om af te vinken. Bovenaan één invulregel: enter is opslaan, shift+enter een nieuwe regel. Een geplakt lijstje (bijv. uit WhatsApp) wordt per regel een punt; streepjes, bolletjes en nummers vallen weg. Per punt optioneel: voor wie (Mij, Samen of de ander; voor de ander gaat er een pushmelding), een datum en een klant (een nieuwe naam komt in het klantenbestand). Klik op de tekst om te bewerken. Afgevinkte punten staan ingeklapt onder "Gedaan" (laatste 30) en kunnen weer open. Schakelaar **Voor mij** (van jou en Samen) of **Alles**. Onderaan staan ook de open taken uit de Uitvoering van deals, zodat alles op één plek staat.

Waar de punten nog meer staan:
- **Vandaag**: blok To-do in plaats van "Jouw open taken". Punten met een datum van vandaag of eerder staan ook bij "Wat vraagt aandacht" (bij meer dan twee als één regel) en tellen mee in het cijfertje bij To-do in het menu.
- **Klant en deal**: blok "To-do" met de open punten van die klant en een invulregel waarmee een punt meteen aan de klant (of deal) hangt.
- **Agenda**: onder een afspraak staan de open punten van een klant als de klantnaam, het laatste woord ervan (bijv. "Cassa") of de naam of voornaam van een contactpersoon (vanaf 4 letters) in de titel, locatie of notities van de afspraak staat.

Code: `todo.js` (tabel `todos`, wordt vanzelf aangemaakt), `todo-views.js`; gewijzigd: `server.js`, `views.js`, `relatie-views.js`, `public/stijl.css`. Punten uit een bestand (niet in git): `node server.js todo-seed seed/todos-cj.json` (`[{ "tekst", "voor": "C.J.", "klant": "R. Cassa", "datum": "2026-12-14" }]`; een punt met dezelfde tekst wordt overgeslagen).

**Update 14 december (feedback C.J.):** de open punten staan nu in **groepjes per klant**, als kaarten naast elkaar (op de telefoon onder elkaar). Punten zonder klant staan in "Algemeen", achteraan. De volgorde van de groepjes: eerst die met iets voor vandaag of te laat, dan de hoogste prio, dan de vroegste datum. Taken uit deals staan in het groepje van hun klant. Elk groepje heeft onderaan een eigen invulregel ("+ Punt voor R. Cassa"); na afvinken of toevoegen spring je terug naar hetzelfde groepje. **Prio** per punt (kolom `todos.prio`: 3 hoog, 2 middel, 1 laag, 0 geen) in pastelkleuren rood, geel en groen. Klik op het bolletje voor het punt om rond te klikken (hoog, middel, laag, geen); ook te kiezen bij invoeren en bewerken. Binnen een groepje staan de punten met de hoogste prio bovenaan.

## Schoonmaakplatform en Demo naar live (14 december)
Op verzoek van C.J. is de R. Cassa-demo gesplitst:
- **Schoonmaakplatform** (`/intern/schoonmaak`, bestand `data/demo/schoonmaak.html`): de standaarddemo voor schoonmaakbedrijven, gemaakt uit de R. Cassa-demo met een neutraal logo en een fictieve eigenaar (Laura Visser). Bron en uitleg: `Intivo/4 Website en platform/Demo's/Schoonmaakplatform/`. Staat onder Demo's.
- **Demo naar live** (nieuw kopje in het menu): **R. Cassa website** (`/intern/rcassaweb`) en **R. Cassa intern** (`/intern/rcassa`, heette "R. Cassa"). Dit is nog de demo van R. Cassa, maar hier wordt aan gewerkt en worden echte gegevens ingeladen om uiteindelijk online te gaan. De kop boven de demo zegt daarom "demo naar live: wordt gevuld met echte gegevens" (`live: true` in `DEMOS`). De sleutels `rcassa` en `rcassaweb` zijn gelijk gebleven, zodat feedback, tijdlijn en deellink blijven werken.

## Mail als concept opslaan (14 december)
Op het opstelscherm staat naast Versturen de knop **Opslaan als concept** (werkt ook zonder ontvanger). Het concept komt in de map **Concepten** van info@intivo.nl (IMAP APPEND met `\Draft`, alleen tekst plus bijlagen; bestaat er geen conceptenmap, dan wordt `Drafts` aangemaakt) en is dus ook in andere mailprogramma's te zien. Open een concept in Concepten en kies **Verder bewerken**: aan, cc, onderwerp, tekst en bijlagen komen terug (`/intern/mail/nieuw?soort=concept&uid=…`). Opnieuw opslaan vervangt het oude concept; na versturen wordt het concept verwijderd. Bijlagen uit het concept gaan mee. Code: `bewaarConcept`, `concept`, `verwijderConcept` in `mailbox.js`. Lokaal getest met een nep-IMAP/SMTP-server (`IMAP_TLS=none`, `SMTP_TLS=none`).

## Adresboek in de mail (15 december)
**Adresboek** (`/intern/mail/adresboek`, knop naast "+ Nieuwe mail"): alle e-mailadressen van contactpersonen en het algemene adres van klanten uit Klanten, per klant als kaart, met zoeken en per adres een knop **Mail**. Adressen toevoegen of wijzigen gaat bij de klant (contactpersonen). Op het opstelscherm: typ in **Aan** of **Cc** een stukje van een naam, klant of e-mailadres en kies uit de suggesties (muis of pijltjes + enter; meerdere adressen met komma's). Onder Cc klapt **📇 Adresboek** open met zoeken en per adres de knoppen Aan en Cc; een adres dat er al staat wordt niet dubbel toegevoegd. Code: `REL.adresboek()` in `relaties.js`, `adresboek` en `adresKiezer` in `mail-views.js`.

## ralphcassa.com (website R. Cassa live, 15 december)
Caddy serveert de statische site uit `/var/www/ralphcassa.com` (gebouwd in `2 Klanten/R. Cassa/6 Website/site`); `www` stuurt door naar `ralphcassa.com`. Blok staat in `deploy/caddy-ralphcassa.txt`. Het offerteformulier post rechtstreeks naar `https://intern.intivo.nl/api/rcassa-aanvraag` (`server.js`), zodat het werkt op onze server én op GitHub Pages: alleen vanaf ralphcassa.com, www, mennovdlinde.github.io of `RCASSA_ORIGINS` (CORS), verborgen veld en minimale invultijd tegen spam, max. 5 per uur per adres. Elke aanvraag wordt eerst bewaard in `data/rcassa-aanvragen.jsonl` (rechten 600) en daarna gemaild naar `RCASSA_MAIL` (standaard info@ralphcassa.com) met de klant als antwoordadres. In de demo in het platform verstuurt het formulier niets. DNS bij one.com: A-records `@` en `www` naar 149.210.154.237, MX ongemoeid laten (mail blijft bij one.com).

## Bestanden (contracten en stukken met persoonsgegevens)
Menu **Bestanden** (`/intern/bestanden`) en een blok **Bestanden** op elke klantkaart: uploaden (meerdere tegelijk, samen tot 25 MB), openen, downloaden en verwijderen. Bedoeld voor stukken die niet via de mail mogen, zoals contracten met persoonsgegevens. Code: `bestanden.js`, `bestand-views.js` (tabel `bestanden`, wordt vanzelf aangemaakt).
- Opslag in `data/bestanden/` met willekeurige namen, versleuteld met AES-256-GCM. De sleutel komt uit `INTIVO_BESTANDEN_SLEUTEL` (64 hex-tekens in `/etc/intivo.env`) of anders uit `data/bestanden.sleutel`, die bij de eerste upload vanzelf wordt gemaakt (rechten 600). **Zonder die sleutel zijn de bestanden niet te lezen**, ook niet uit een back-up: bewaar hem apart en veilig.
- Alleen na inloggen; pdf en foto's openen in de browser, de rest als download. Uitvoerbare en in de browser actieve bestanden (html, svg, js, exe enz.) worden geweigerd.
- `backup.js` kopieert `data/bestanden/` mee (versleuteld, zonder de sleutel).
