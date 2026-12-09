'use strict';
// Engelse versie van de openbare website: vertaalt de uitvoer van views.website() tekstblok voor tekstblok.
const T = {
  'Intivo – Automatisering · Innovatie · AI': 'Intivo – Automation · Innovation · AI',
  'Wat wij doen': 'What we do', 'Oplossingen': 'Solutions', 'Werkwijze': 'How we work', 'Menu': 'Menu', 'Contact': 'Contact',
  'Automatisering · Innovatie · AI': 'Automation · Innovation · AI',
  'Uw operatie,': 'Your operation,', 'overzichtelijk': 'clear', 'op één plek.': 'and in one place.',
  'Intivo ontwerpt en bouwt software voor organisaties die planning, personeel en administratie samen willen brengen, zonder losse systemen en handwerk.': 'Intivo designs and builds software for organisations that want to bring planning, staff and administration together, without scattered systems and manual work.',
  'Plan een kennismaking': 'Book an introduction', 'Onze werkwijze': 'How we work', 'Kies uw branche': 'Choose your industry',
  'Schoonmaak': 'Cleaning', 'Workforce': 'Workforce', 'Bouw en groen': 'Construction and landscaping', 'Verhuur': 'Rentals', 'Facilitaire diensten': 'Facility services', 'Flex en detachering': 'Staffing and secondment', 'Bouw en groenvoorziening': 'Construction and landscaping', 'Vakantieverhuur': 'Vacation rentals', 'Flex en detachering · planning en marge': 'Staffing and secondment · planning and margin', 'Bouw en groenvoorziening · projecten': 'Construction and landscaping · projects', 'Vakantieverhuur · woningen': 'Vacation rentals · properties',
  'Kantoor · bedrijfsdashboard': 'Office · business dashboard', 'Goedemorgen': 'Good morning',
  'Omzet deze maand': 'Revenue this month', '▲ 6% t.o.v. vorige maand': '▲ 6% vs. last month',
  'Gemiddelde marge': 'Average margin', '▼ 2 opdrachten onder 15%': '▼ 2 jobs below 15%',
  'Openstaand': 'Outstanding', '3 facturen te laat': '3 invoices overdue',
  'Omzet en marge · laatste 6 maanden': 'Revenue and margin · last 6 months', 'Omzet': 'Revenue', 'Marge': 'Margin',
  'Jun': 'Jun', 'Jul': 'Jul', 'Aug': 'Aug', 'Sep': 'Sep', 'Okt': 'Oct', 'Nov': 'Nov',
  'AI-inzicht': 'AI insight',
  'Opdracht Noord heeft een marge van 11%: medewerkers klokken gemiddeld 24 minuten langer uit dan geoffreerd.': 'The North contract has an 11% margin: staff clock out 24 minutes later on average than quoted.',
  'Voorstel: tijd per bezoek aanpassen of de prijs met 6% verhogen.': 'Suggestion: adjust the time per visit or raise the price by 6%.',
  'Bekijk details →': 'View details →',
  'Klantportaal': 'Client portal', 'Welkom terug, Voorbeeld BV': 'Welcome back, Example Ltd',
  'Volgende dienst': 'Next shift', 'Ma 08:00': 'Mon 08:00', 'Bevestigd': 'Confirmed', 'Direct betalen met iDEAL': 'Pay instantly with iDEAL',
  'Rapportage locatie Noord': 'Report for North site', 'Nieuw': 'New', 'Planning komende week': 'Schedule for next week',
  'Factuur november': 'November invoice', 'Betaald': 'Paid', 'Extra werkzaamheden aangevraagd': 'Extra work requested',
  'In behandeling': 'In progress', '+ Nieuwe aanvraag indienen': '+ Submit a new request',
  'Medewerkersapp': 'Employee app', 'Goedemorgen, Sanne': 'Good morning, Sanne', 'Vandaag': 'Today', 'Inklokken met tag': 'Clock in with tag',
  '08:00 · Locatie Noord': '08:00 · North site', 'Volgende': 'Next', '13:00 · Locatie Zuid': '13:00 · South site', 'Daarna': 'After that',
  'Checklist Locatie Noord': 'Checklist North site', '3 van 5': '3 of 5', 'Mijn uren deze week': 'My hours this week', 'Verlof aanvragen': 'Request leave',
  'Workforce · planning en marge': 'Workforce · planning and margin', 'Week 49': 'Week 49', 'Bezetting': 'Staffing', '2 diensten open': '2 shifts open',
  'Uren te factureren': 'Hours to invoice', 'klaar voor factuur': 'ready to invoice', 'Bruto marge': 'Gross margin', '1 inlener onder 15%': '1 client below 15%',
  'Bezetting per dag · deze week': 'Staffing per day · this week',
  'Ma': 'Mon', 'Di': 'Tue', 'Wo': 'Wed', 'Do': 'Thu', 'Vr': 'Fri', 'Za': 'Sat', 'Zo': 'Sun',
  'Donderdag mist u 2 mensen met een heftruckcertificaat. 4 beschikbare flexkrachten hebben dat wel.': 'On Thursday you are missing 2 people with a forklift certificate. 4 available flex workers have one.',
  'Voorstel: stuur hen een aanbod met één klik.': 'Suggestion: send them an offer with one click.', 'Bekijk →': 'View →',
  'Portaal voor opdrachtgevers': 'Client portal', 'Welkom terug, Voorbeeld Logistiek': 'Welcome back, Example Logistics',
  'Ingepland deze week': 'Scheduled this week', 'flexkrachten bevestigd': 'flex workers confirmed',
  'Uren ter goedkeuring': 'Hours awaiting approval', 'week 48': 'week 48',
  'Aanvraag: 4 orderpickers ma–vr': 'Request: 4 order pickers Mon–Fri', '3 van 4 ingevuld': '3 of 4 filled',
  'Urenbriefjes week 48': 'Timesheets week 48', '12 te beoordelen': '12 to review', 'Factuur week 47': 'Invoice week 47',
  'Contracten en inlenersbeloning': 'Contracts and equal-pay compliance', 'Op orde': 'In order', '+ Nieuwe aanvraag plaatsen': '+ Place a new request',
  'App voor flexkrachten': 'App for flex workers', 'Hoi, Daan': 'Hi, Daan', 'Ma 06:00 – 14:30': 'Mon 06:00 – 14:30', 'Dienst accepteren': 'Accept shift',
  'Nieuw aanbod: di 14:00 · heftruck': 'New offer: Tue 14:00 · forklift', 'Bekijk': 'View',
  'Beschikbaarheid volgende week': 'Availability next week', 'Doorgegeven': 'Submitted', 'Mijn documenten': 'My documents', '4 van 5': '4 of 5',
  'Certificaat VCA': 'VCA certificate', 'Geldig tot mrt': 'Valid until Mar',
  'Bouw en groen · projecten': 'Construction and landscaping · projects', 'Lopende projecten': 'Active projects', '3 opleveren in december': '3 to be delivered in December',
  'Uren t.o.v. begroting': 'Hours vs. budget', 'binnen budget': 'within budget', 'Meerwerk open': 'Open extra work', '2 nog niet gefactureerd': '2 not yet invoiced',
  'Uren t.o.v. begroting per project': 'Hours vs. budget per project',
  'Rijnstraat': 'Rijnstraat', 'Haven': 'Harbour', 'Schutting Zuid': 'South fence', 'Dakrenovatie': 'Roof renovation',
  'Project Haven zit op 112% van de begrote uren. 14 uur meerwerk is nog niet doorberekend.': 'The Harbour project is at 112% of budgeted hours. 14 hours of extra work have not been charged yet.',
  'Voorstel: meerwerk nu factureren.': 'Suggestion: invoice the extra work now.',
  'Klantportaal voor opdrachtgevers': 'Client portal', 'Welkom, Familie Voorbeeld': 'Welcome, Example family',
  'Voortgang tuinaanleg Rijnstraat': 'Progress of the Rijnstraat garden', 'Oplevering': 'Delivery', '12 jan': '12 Jan', 'op schema': 'on schedule',
  'Opleverpunten': 'Snagging items', 'nog open': 'still open', 'Werkfoto’s deze week': 'Site photos this week', 'Meerwerk schutting': 'Extra work: fence',
  'Wacht op uw akkoord': 'Awaiting your approval', 'Termijnfactuur 2': 'Instalment invoice 2', 'Akkoord geven op meerwerk': 'Approve extra work',
  'Bouwplaats-app': 'Site app', 'Goedemorgen, Mark': 'Good morning, Mark', 'Vandaag · Rijnstraat': 'Today · Rijnstraat', 'Werkbon openen': 'Open work order',
  'Minigraver': 'Mini excavator', 'Gereserveerd': 'Reserved', 'Toolbox en VCA': 'Toolbox and VCA', 'In orde': 'In order',
  'Regen verwacht om 14:00': 'Rain expected at 14:00', 'Taak verplaatsen?': 'Move task?', 'Dagrapport': 'Daily report', 'Meerwerk melden': 'Report extra work',
  'Verhuur · woningen': 'Rentals · properties', 'Deze week': 'This week', '▲ 6 punten': '▲ 6 points', 'Boekingen': 'Bookings', '3 nieuw': '3 new',
  'na kosten € 5.910': 'after costs € 5,910', 'Boekingen per woning · alle kanalen': 'Bookings per property · all channels',
  'Airbnb': 'Airbnb', 'Booking': 'Booking', 'Eigen': 'Direct', 'Strand': 'Beach', 'Duin': 'Dune', 'Bos': 'Forest',
  '3 nachten': '3 nights', '2 nachten': '2 nights',
  'Eind februari staan 9 nachten leeg tussen twee boekingen.': 'At the end of February, 9 nights stand empty between two bookings.',
  'Voorstel: weekendprijs 8% verlagen.': 'Suggestion: lower the weekend price by 8%.',
  'Eigenaarsportaal': 'Owner portal', 'Woning Strand · februari': 'Beach house · February', 'Netto uitkering': 'Net payout',
  'klaar voor uitbetaling': 'ready for payout', '▲ 4 punten': '▲ 4 points', 'Bruto omzet': 'Gross revenue',
  'Commissie en kanaalkosten': 'Commission and channel costs', 'Gastbeoordeling gemiddeld': 'Average guest rating', 'Eigen verblijf blokkeren': 'Block personal stay',
  'App voor schoonmaak en beheer': 'Cleaning and property app', 'Hoi, Sanne': 'Hi, Sanne', '3 wissels': '3 changeovers', 'Start wissel Woning Strand': 'Start changeover Beach house',
  '11:00 · Strand · uitchecken': '11:00 · Beach · check-out', '15:00 · Duin · gasten om 16:00': '15:00 · Dune · guests at 16:00',
  'Checklist Woning Strand': 'Checklist Beach house', '4 van 7': '4 of 7', 'Schade of gebrek melden': 'Report damage or defect', 'Linnen en voorraad': 'Linen and stock', 'Bijna op': 'Running low',
  'Voorbeeldschermen ter illustratie.': 'Example screens for illustration.', 'Veeg om verder te kijken.': 'Swipe to see more.', 'Gebruik de pijlen om verder te kijken.': 'Use the arrows to see more.',
  'Werk uit handen nemen': 'Take work off your hands', 'De volledige organisatie samenbrengen': 'Bring the whole organisation together', 'Betere bedrijfsbeslissingen mogelijk maken': 'Enable better business decisions',
  'Wat u ermee kunt': 'What you can do with it', 'Automatiseren, centraliseren en optimaliseren.': 'Automate, centralise and optimise.',
  'Automatiseren': 'Automate', 'Terugkerend werk laat u het systeem doen. Automatiseer bedrijfsprocessen, administratie en workflows. Dat bespaart tijd en voorkomt fouten.': 'Let the system handle recurring work. Automate business processes, administration and workflows. That saves time and prevents mistakes.',
  'Centraliseren': 'Centralise', 'Breng uw volledige bedrijfsvoering samen in één platform. Van personeel, planning en CRM tot boekhouding, facturatie en salarisadministratie.': 'Bring your entire operation together in one platform. From staff, planning and CRM to accounting, invoicing and payroll.',
  'Optimaliseren': 'Optimise', 'Maak betere beslissingen met slimme dashboards, AI-analyses en realtime inzichten. Ontdek kansen, herken knelpunten en verbeter uw bedrijfsresultaten.': 'Make better decisions with smart dashboards, AI analyses and real-time insights. Spot opportunities, identify bottlenecks and improve your results.',
  'Bedrijfsprocessen': 'Business processes', 'Eén platform. Alle bedrijfsprocessen.': 'One platform. All business processes.',
  'Geen losse modules, maar één samenhangend platform. U begint met wat u nodig heeft en breidt later uit.': 'Not separate modules, but one coherent platform. You start with what you need and expand later.',
  'Operations &amp; Planning': 'Operations &amp; Planning', 'Planning, werkorders en procesbeheer.': 'Planning, work orders and process management.',
  'HR &amp; Payroll': 'HR &amp; Payroll', 'Personeel, uren, verlof en contracten, inclusief in- en uitklokken met een tag.': 'Staff, hours, leave and contracts, including clocking in and out with a tag.',
  'Finance &amp; Accounting': 'Finance &amp; Accounting', 'Boekhouding, facturatie en financieel beheer.': 'Bookkeeping, invoicing and financial management.',
  'CRM &amp; Klantbeheer': 'CRM &amp; Customer management', 'Klanten, relaties en commerciële processen.': 'Customers, relationships and sales processes.',
  'Business Automation': 'Business Automation', 'Koppelingen, workflows en terugkerende taken.': 'Integrations, workflows and recurring tasks.',
  'Business Intelligence': 'Business Intelligence', 'Dashboards, AI-analyses en realtime inzichten.': 'Dashboards, AI analyses and real-time insights.',
  'Wat ons onderscheidt': 'What sets us apart', 'Software die past bij uw organisatie.': 'Software that fits your organisation.',
  'Maatwerksoftware': 'Custom software', 'Gebouwd rond uw werkwijze, niet andersom.': 'Built around your way of working, not the other way round.',
  'AI-toepassingen': 'AI applications', 'Slimme functies waar ze echt tijd of geld opleveren.': 'Smart features where they really save time or money.',
  'Integraties': 'Integrations', 'Koppelingen met de systemen die u al gebruikt.': 'Connections with the systems you already use.',
  'Analyses': 'Analytics', 'Inzicht in cijfers, marges en prestaties.': 'Insight into figures, margins and performance.',
  'AI-assistent': 'AI assistant', 'Een persoonlijke assistent voor dagelijkse taken.': 'A personal assistant for daily tasks.',
  'Schaalbaarheid': 'Scalability', 'Het platform groeit mee met uw organisatie.': 'The platform grows with your organisation.',
  'Helder van begin tot eind.': 'Clear from start to finish.', 'U weet vooraf wat u krijgt, wat het kost en wanneer het klaar is.': 'You know up front what you get, what it costs and when it will be ready.',
  'Kennismaken': 'Introduction', 'We kijken hoe uw werk nu verloopt en waar de meeste tijd naartoe gaat.': 'We look at how your work runs today and where most of the time goes.',
  'Voorstel': 'Proposal', 'U ontvangt een duidelijk voorstel met een vaste prijs en een realistische planning.': 'You receive a clear proposal with a fixed price and a realistic schedule.',
  'Bouwen': 'Build', 'We bouwen in stappen. U ziet tussentijds resultaat en stuurt bij waar nodig.': 'We build in steps. You see results along the way and can adjust where needed.',
  'Ondersteuning': 'Support', 'Na oplevering blijven wij beschikbaar voor vragen, onderhoud en doorontwikkeling.': 'After delivery we remain available for questions, maintenance and further development.',
  'Neem contact met ons op': 'Get in touch', 'Laat uw gegevens achter en vertel kort waar u mee bezig bent. Wij nemen binnen enkele werkdagen contact met u op.': 'Leave your details and briefly tell us what you are working on. We will get back to you within a few working days.',
  'Bedrijfsnaam': 'Company name', 'Contactpersoon': 'Contact person', 'E-mailadres': 'Email address', 'Telefoonnummer': 'Phone number',
  'Waar kunnen wij u mee helpen? (optioneel)': 'How can we help you? (optional)', 'Dit veld niet invullen': 'Do not fill in this field',
  'Wij gebruiken uw gegevens alleen om contact met u op te nemen.': 'We only use your details to contact you.',
  'Verstuur aanvraag': 'Send request', 'Liever direct mailen?': 'Prefer to email directly?', '© 2026 Intivo ·': '© 2026 Intivo ·',
  // Voorbeeldschermen (nieuwe versie)
  '2 opdrachten onder 15%': '2 jobs below 15%', 'Inspectiescore': 'Inspection score', '18 inspecties': '18 inspections', 'Kwaliteit per locatie · laatste 4 weken': 'Quality per site · last 4 weeks',
  'Noord': 'North', 'Zuid': 'South', 'Oost': 'East', 'Centrum': 'Central',
  'Locatie Oost scoort 71%: de pantry wordt drie keer op rij gemist bij de inspectie.': 'Site East scores 71%: the pantry was missed three inspections in a row.',
  'Voorstel: extra controle op maandag en donderdag.': 'Suggestion: extra check on Monday and Thursday.',
  'Kwaliteitsscore oktober': 'Quality score October', '18 inspecties, geen afkeur': '18 inspections, none rejected', 'Rapport delen met uw team →': 'Share report with your team →',
  'Bewijs van uitgevoerd werk · vandaag': 'Proof of completed work · today', 'Pantry · 07:42 ✓': 'Pantry · 07:42 ✓', 'Toiletten · 07:58 ✓': 'Restrooms · 07:58 ✓', 'Entree · 08:10 ✓': 'Entrance · 08:10 ✓',
  '+ Extra werkzaamheden aanvragen': '+ Request extra work', 'Op de telefoon': 'On the phone',
  'Entree en balie': 'Entrance and desk', 'Toiletten': 'Restrooms', 'Vloeren hal': 'Hall floors', 'Pantry': 'Pantry', 'Afval en glas': 'Waste and glass',
  '+ Foto': '+ Photo', 'QR scannen': 'Scan QR', 'Verlof': 'Leave',
  'Flex en detachering · rooster': 'Staffing and secondment · roster', 'ruil': 'swap', '2× heftruck': '2× forklift', 'Goedgekeurd': 'Approved', 'Concept': 'Draft', 'Ruil': 'Swap', 'Open': 'Open',
  'Voorbeeld Logistiek': 'Example Logistics', 'Voorgesteld': 'Proposed', 'Orderpicker': 'Order picker', 'Orderpicker · VCA': 'Order picker · VCA', 'Heftruck': 'Forklift',
  'Uren te keuren': 'Hours to review', 'Week 48': 'Week 48', 'Week 47': 'Week 47', '12 briefjes': '12 timesheets', 'Betaald': 'Paid', 'Klaar': 'Done',
  'Alle uren goedkeuren (86)': 'Approve all hours (86)', 'Hoi, Daan · volgende dienst': 'Hi, Daan · next shift', 'Di 14:00 · Heftruck': 'Tue 14:00 · Forklift', 'Venlo · € 19,80 per uur': 'Venlo · € 19.80 per hour',
  'Claim': 'Claim', 'Do 06:00 · Orderpicker': 'Thu 06:00 · Order picker', 'Tilburg · € 17,40 per uur': 'Tilburg · € 17.40 per hour', '28:30 van 32:00': '28:30 of 32:00', 'Beschikbaar': 'Available', 'Documenten 4/5': 'Documents 4/5',
  'Bouw en groenvoorziening · planning': 'Construction and landscaping · planning', 'December': 'December', 'wk 49': 'wk 49', 'wk 50': 'wk 50', 'wk 51': 'wk 51', 'wk 52': 'wk 52', 'wk 2': 'wk 2', 'wk 3': 'wk 3',
  'start 2 jan': 'starts 2 Jan', 'vandaag': 'today', 'Klantportaal opdrachtgever': 'Client portal',
  'Familie Voorbeeld · tuinaanleg Rijnstraat': 'Example family · garden project Rijnstraat', 'Ontwerp': 'Design', 'Grondwerk': 'Groundwork', 'Aanleg': 'Construction', 'Oplevering 12 jan': 'Handover 12 Jan',
  'Ma · Grondwerk': 'Mon · Groundwork', 'Wo · Terras': 'Wed · Patio', 'Do · Schutting': 'Thu · Fence',
  'Meerwerk: schutting extra 6 m': 'Extra work: 6 m additional fence', '€ 1.380 excl. btw · wacht op uw akkoord': '€ 1,380 excl. VAT · awaiting your approval', 'Akkoord': 'Approve', 'Vraag stellen': 'Ask a question',
  'Goedemorgen, Mark · Rijnstraat': 'Good morning, Mark · Rijnstraat', 'Grondwerk achtertuin': 'Groundwork back garden', 'Terras leggen': 'Lay patio', 'Beplanting, morgen': 'Planting, tomorrow',
  '☂ Regen verwacht om 14:00 · taak verplaatsen?': '☂ Rain expected at 14:00 · move task?', 'Dagrapport 3/5': 'Daily report 3/5', 'Meerwerk': 'Extra work',
  'Vakantieverhuur · kalender': 'Vacation rentals · calendar', 'Gem. per nacht': 'Avg. per night', 'Prijs': 'Price', 'Leeg': 'Empty',
  'Afschrift februari · Woning Strand': 'Statement February · Beach house', 'klaar voor uitbetaling op 5 maart': 'ready for payout on 5 March', 'Netto': 'Net', 'Commissie': 'Commission',
  'Bezetting 81% ▲ 4 punten': 'Occupancy 81% ▲ 4 points', 'Gastbeoordeling 4,8 ★': 'Guest rating 4.8 ★', 'Vandaag 3 wissels': 'Today 3 turnovers',
  '11:00 · Strand': '11:00 · Beach', 'Uitchecken, dan schoonmaken': 'Check-out, then clean', 'Bezig': 'In progress', '15:00 · Duin': '15:00 · Dune', 'Nieuwe gasten om 16:00': 'New guests at 16:00',
  '17:30 · Bos': '17:30 · Forest', 'Gasten om 19:00': 'Guests at 19:00', 'Schade melden': 'Report damage', 'Linnen bijna op': 'Linen running low',
};
const ATTR = {
  'Intivo bouwt software die planning, personeel en administratie van uw organisatie samenbrengt in één platform.': 'Intivo builds software that brings your organisation’s planning, staff and administration together in one platform.',
  'Voorbeeldschermen van het platform': 'Example screens of the platform', 'Kies uw branche': 'Choose your industry',
  'Schoonmaak': 'Cleaning', 'Workforce': 'Workforce', 'Bouw en groen': 'Construction and landscaping', 'Verhuur': 'Rentals', 'Facilitaire diensten': 'Facility services', 'Flex en detachering': 'Staffing and secondment', 'Bouw en groenvoorziening': 'Construction and landscaping', 'Vakantieverhuur': 'Vacation rentals', 'Flex en detachering · planning en marge': 'Staffing and secondment · planning and margin', 'Bouw en groenvoorziening · projecten': 'Construction and landscaping · projects', 'Vakantieverhuur · woningen': 'Vacation rentals · properties',
  'Vorig voorbeeld': 'Previous example', 'Volgend voorbeeld': 'Next example',
  'Bedrijfsdashboard|Klantportaal|Medewerkersapp': 'Business dashboard|Client portal|Employee app',
  'Planning en marge|Portaal voor opdrachtgevers|App voor flexkrachten': 'Planning and margin|Client portal|App for flex workers',
  'Projectdashboard|Klantportaal opdrachtgever|Bouwplaats-app': 'Project dashboard|Client portal|Site app',
  'Boekingen en bezetting|Eigenaarsportaal|App voor schoonmaak en beheer': 'Bookings and occupancy|Owner portal|Cleaning and property app',
  'Rooster en marge|Portaal voor opdrachtgevers|App voor flexkrachten': 'Roster and margin|Client portal|App for flex workers',
  'Projectplanning|Klantportaal opdrachtgever|Bouwplaats-app': 'Project planning|Client portal|Site app',
  'Kalender en bezetting|Eigenaarsportaal|App voor schoonmaak en beheer': 'Calendar and occupancy|Owner portal|Cleaning and property app',
  'Bedrijfsdashboard': 'Business dashboard', 'Klantenportaal': 'Client portal', 'Medewerkersapp': 'Employee app',
};
const extra = require('./seo').vertalingen();
Object.assign(T, extra.T);
Object.assign(ATTR, extra.ATTR);
const JS = [
  ['Vul uw bedrijfsnaam, naam en een geldig e-mailadres in.', 'Please enter your company name, name and a valid email address.'],
  ['Versturen…', 'Sending…'], ['Verstuur aanvraag', 'Send request'],
  ["if (window.intivoBranche) gegevens.set('bericht', (gegevens.get('bericht') + '\\n\\n(Bekeken voorbeeld: ' + window.intivoBranche + ')').trim());", "gegevens.set('bericht', (gegevens.get('bericht') + '\\n\\n(Sent from the English page' + (window.intivoBranche ? '; viewed example: ' + window.intivoBranche : '') + ')').trim());"],
  ['Bedankt voor uw aanvraag.', 'Thank you for your request.'],
  ['Wij nemen binnen enkele werkdagen contact met u op.', 'We will get back to you within a few working days.'],
  ['Het versturen is niet gelukt. ', 'Sending failed. '], ['U kunt ook mailen naar info@intivo.nl.', 'You can also email info@intivo.nl.'],
];
const norm = (s) => s.replace(/\s+/g, ' ').trim();
const ontbreekt = new Set();

function vertaal(html) {
  // scripts apart houden
  const scripts = [];
  let h = html.replace(/<script[\s\S]*?<\/script>/g, (s) => { scripts.push(s); return '\u0000S' + (scripts.length - 1) + '\u0000'; });
  h = h.split(/(<[^>]+>)/).map((d) => {
    if (d.startsWith('<')) {
      return d.replace(/(aria-label|alt|content|data-naam|data-l)="([^"]*)"/g, (m, a, v) => (a === 'alt' && v === 'Intivo') || ATTR[v] === undefined && !/[a-z]{4}/i.test(v) ? m : (ATTR[v] !== undefined ? `${a}="${ATTR[v]}"` : (ontbreekt.add(v), m)));
    }
    const t = norm(d);
    if (!t || !/[A-Za-zÀ-ÿ]/.test(t) || d.includes('\u0000S')) return d;
    if (T[t] === undefined) { ontbreekt.add(t); return d; }
    return d.replace(t.length ? d.trim() : '', T[t]);
  }).join('');
  h = h.replace(/\u0000S(\d+)\u0000/g, (m, i) => {
    let s = scripts[+i];
    for (const [a, b] of JS) s = s.split(a).join(b);
    return s;
  });
  h = h.replace('<html lang="nl">', '<html lang="en">').replace('<a class="taal" href="/en" hreflang="en" lang="en">EN</a>', '<a class="taal" href="/" hreflang="nl" lang="nl">NL</a>');
  return h;
}
module.exports = { vertaal, ontbreekt };
