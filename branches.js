'use strict';
// Branchepagina's van de openbare website (intivo.nl/<branche>/ en intivo.nl/en/<branche>/), voor vindbaarheid in Google en AI-assistenten.
// De tekst komt uit de salesdecks per branche (Intivo/1 Bedrijf/Salesdecks). Geen klantnamen, prijzen of cijfers verzinnen:
// het AI-voorbeeld is een voorbeeld met verzonnen gegevens en staat zo ook op de pagina.
const seo = require('./seo');
const SETS = require('./voorbeeld-dia');

const BASIS = seo.BASIS;
const ICO = ['ops', 'hr', 'fin', 'crm', 'cog', 'bi'];
const PROCES = {
  nl: ['Operations &amp; Planning', 'HR &amp; Payroll', 'Finance &amp; Accounting', 'CRM &amp; Klantbeheer', 'Business Automation', 'Business Intelligence'],
  en: ['Operations &amp; Planning', 'HR &amp; Payroll', 'Finance &amp; Accounting', 'CRM &amp; Customer management', 'Business Automation', 'Business Intelligence'],
};

const BRANCHES = [
  {
    set: 'schoonmaak',
    nl: {
      slug: 'facilitaire-diensten', naam: 'Facilitaire diensten',
      titel: 'Software voor facilitaire diensten en schoonmaakbedrijven | Intivo',
      beschrijving: 'Planning per locatie, uren, facturatie en marge per opdracht in één platform. Maatwerksoftware met AI voor facilitaire dienstverleners en schoonmaakbedrijven.',
      h1: ['Software voor ', 'facilitaire diensten', ' en schoonmaak.'],
      lead: 'Planning, uren, facturen en de marge per locatie op één plek. Zo ziet u voordat de factuur de deur uit gaat of een opdracht genoeg oplevert.',
      herkenKop: 'Het werk loopt, maar het overzicht ontbreekt.',
      herken: [
        ['Planning los van de rest', 'Rooster, uren en payroll staan in verschillende systemen, dus wijzigingen voert u steeds opnieuw in.'],
        ['Marge ziet u achteraf', 'Pas bij de factuur blijkt of een locatie genoeg oplevert voor de uren die erin gaan.'],
        ['Klantvragen kosten tijd', 'Vragen over uren, extra werk en facturen lopen via mail en telefoon, en u zoekt het steeds opnieuw uit.'],
      ],
      platform: [
        'Planning per locatie, invallers bij ziekte, checklists en werkorders.',
        'Personeel, uren, verlof en contracten, inklokken met een tag.',
        'Facturatie vanuit de gewerkte uren, marge per opdracht en boekhouding.',
        'Klantportaal met planning, extra werk en facturen.',
        'Koppelingen, workflows en terugkerende taken, zonder overtypen.',
        'Dashboards en AI-inzichten, bijvoorbeeld de marge per locatie.',
      ],
      ai: ['Opdracht Noord heeft een marge van 11%.', 'Medewerkers klokken gemiddeld 24 minuten langer uit dan geoffreerd.', 'Voorstel: tijd per bezoek aanpassen of de prijs met 6% verhogen.'],
      aiUitleg: 'Het systeem ziet iets dat u anders pas na maanden ziet, en doet een voorstel. U beslist.',
      oplevertKop: 'Minder handwerk, meer grip.',
      oplevert: [
        ['Minder handwerk', 'Uren, planning en facturen hoeft u niet meer over te typen.'],
        ['Grip op marge', 'U ziet per locatie of de uren lonen, voordat de factuur de deur uit gaat.'],
        ['Tevreden klanten', 'Klanten zien zelf hun planning, extra werk en facturen.'],
        ['Minder fouten', 'Eén waarheid in plaats van losse lijsten en mailtjes.'],
      ],
      faq: [
        ['Voor wat voor bedrijven is deze software?', 'Voor facilitaire dienstverleners en schoonmaakbedrijven die met planning per locatie, medewerkers, uren en facturatie werken en dat nu in losse systemen of lijsten bijhouden.'],
        ['Kunnen onze klanten zelf meekijken?', 'Ja. Via een klantportaal zien uw klanten hun planning, aangevraagd extra werk en facturen, zodat die vragen niet meer via mail en telefoon lopen.'],
        ['Moeten we alles in één keer overstappen?', 'Nee. U begint met wat u het meest nodig heeft, bijvoorbeeld planning en uren, en breidt later uit. Koppelingen met systemen die u al gebruikt zijn mogelijk.'],
      ],
    },
    en: {
      slug: 'facility-services', naam: 'Facility services',
      titel: 'Software for facility services and cleaning companies | Intivo',
      beschrijving: 'Planning per site, hours, invoicing and margin per contract in one platform. Custom software with AI for facility service providers and cleaning companies.',
      h1: ['Software for ', 'facility services', ' and cleaning.'],
      lead: 'Planning, hours, invoices and the margin per site in one place. So you can see whether a contract pays off before the invoice goes out.',
      herkenKop: 'The work gets done, but the overview is missing.',
      herken: [
        ['Planning separate from the rest', 'Schedules, hours and payroll live in different systems, so you enter every change again.'],
        ['You see the margin afterwards', 'Only at invoicing do you find out whether a site pays off for the hours that go into it.'],
        ['Client questions take time', 'Questions about hours, extra work and invoices come in by email and phone, and you look things up again every time.'],
      ],
      platform: [
        'Planning per site, cover for sick leave, checklists and work orders.',
        'Staff, hours, leave and contracts, clocking in with a tag.',
        'Invoicing from hours worked, margin per contract and accounting.',
        'Client portal with planning, extra work and invoices.',
        'Integrations, workflows and recurring tasks, without retyping.',
        'Dashboards and AI insights, for example the margin per site.',
      ],
      ai: ['The North contract has a margin of 11%.', 'Staff clock out 24 minutes later on average than quoted.', 'Suggestion: adjust the time per visit or raise the price by 6%.'],
      aiUitleg: 'The system spots something you would otherwise only notice after months, and makes a suggestion. You decide.',
      oplevertKop: 'Less manual work, more control.',
      oplevert: [
        ['Less manual work', 'No more retyping hours, schedules and invoices.'],
        ['Control over margin', 'You see per site whether the hours pay off, before the invoice goes out.'],
        ['Satisfied clients', 'Clients see their own planning, extra work and invoices.'],
        ['Fewer mistakes', 'One source of truth instead of separate lists and emails.'],
      ],
      faq: [
        ['What kind of companies is this software for?', 'For facility service providers and cleaning companies that work with planning per site, staff, hours and invoicing and currently keep track of it in separate systems or lists.'],
        ['Can our clients see their own information?', 'Yes. Through a client portal your clients see their planning, requested extra work and invoices, so those questions no longer come in by email and phone.'],
        ['Do we have to switch everything at once?', 'No. You start with what you need most, for example planning and hours, and expand later. Integrations with systems you already use are possible.'],
      ],
    },
  },
  {
    set: 'workforce',
    nl: {
      slug: 'flex-en-detachering', naam: 'Flex en detachering',
      titel: 'Software voor uitzendbureaus, flex en detachering | Intivo',
      beschrijving: 'Bezetting, certificaten, uren van inleners, facturatie en marge per opdrachtgever in één platform. Maatwerksoftware met AI voor uitzend- en detacheringsbureaus.',
      h1: ['Software voor ', 'flex en detachering', '.'],
      lead: 'Open diensten, certificaten, urenbriefjes en de marge per opdrachtgever op één plek. Zo ziet u direct wie er beschikbaar is en wat een opdracht oplevert.',
      herkenKop: 'Het rooster staat, maar het uitzoeken kost tijd.',
      herken: [
        ['Open diensten en certificaten', 'Wie heeft een geldig VCA- of heftruckcertificaat? Dat zoeken kost telkens tijd.'],
        ['Uren van inleners', 'Urenbriefjes, goedkeuring en facturatie lopen langs mail en papier.'],
        ['Marge per inlener', 'Tarief, inlenersbeloning en loonkosten naast elkaar zien lukt pas achteraf.'],
      ],
      platform: [
        'Bezetting per dag en opdracht, met skills en documenten bewaakt.',
        'Flexkrachten, uren, contracten en payroll-voorbereiding.',
        'Facturen vanuit goedgekeurde uren, grootboek, kosten en btw.',
        'Portaal voor opdrachtgevers: aanvragen, uren goedkeuren, facturen.',
        'Herinneringen bij verlopen documenten en automatische taken.',
        'Marge per opdrachtgever en land, margeverloop en AI-inzichten.',
      ],
      ai: ['Donderdag mist u 2 mensen met een heftruckcertificaat.', '4 beschikbare flexkrachten hebben dat certificaat wel.', 'Voorstel: stuur hen een aanbod met één klik.'],
      aiUitleg: 'Het platform legt open diensten naast documenten en beschikbaarheid. U beslist wie het aanbod krijgt.',
      oplevertKop: 'Sneller bezetten, minder administratie.',
      oplevert: [
        ['Sneller bezetten', 'U ziet direct wie er met de juiste skills en documenten beschikbaar is.'],
        ['Altijd op orde', 'Waarschuwingen voordat documenten verlopen, en een logboek van alle wijzigingen.'],
        ['Marge in beeld', 'Per opdrachtgever en per land, nog voordat u factureert.'],
        ['Minder handwerk', 'Uren, facturen en payroll-voorbereiding uit dezelfde gegevens.'],
      ],
      faq: [
        ['Voor wat voor bedrijven is deze software?', 'Voor uitzendbureaus, detacheerders en andere organisaties die flexkrachten inzetten bij opdrachtgevers en planning, documenten, uren en facturatie nu in losse systemen bijhouden.'],
        ['Kan de software bijhouden welke certificaten en documenten verlopen?', 'Ja. Het platform bewaakt skills en documenten per flexkracht en geeft een waarschuwing voordat iets verloopt.'],
        ['Werkt het ook met meerdere landen of regels per opdrachtgever?', 'Per organisatie verschillen de regels, bijvoorbeeld voor landen, documenten, tarieven en payroll. Dat brengen we in de kennismaking in kaart en bouwen we in.'],
      ],
    },
    en: {
      slug: 'staffing-and-secondment', naam: 'Staffing and secondment',
      titel: 'Software for staffing agencies and secondment | Intivo',
      beschrijving: 'Staffing, certificates, timesheets, invoicing and margin per client in one platform. Custom software with AI for staffing and secondment agencies.',
      h1: ['Software for ', 'staffing and secondment', '.'],
      lead: 'Open shifts, certificates, timesheets and the margin per client in one place. So you see straight away who is available and what an assignment earns.',
      herkenKop: 'The schedule is set, but sorting it out takes time.',
      herken: [
        ['Open shifts and certificates', 'Who has a valid safety or forklift certificate? Looking it up takes time, every time.'],
        ['Client timesheets', 'Timesheets, approval and invoicing run through email and paper.'],
        ['Margin per client', 'Seeing rate, equal-pay requirements and wage costs side by side only happens afterwards.'],
      ],
      platform: [
        'Staffing per day and assignment, with skills and documents monitored.',
        'Flex workers, hours, contracts and payroll preparation.',
        'Invoices from approved hours, ledger, costs and VAT.',
        'Client portal: requests, approving hours, invoices.',
        'Reminders for expiring documents and automated tasks.',
        'Margin per client and country, margin trends and AI insights.',
      ],
      ai: ['On Thursday you are missing 2 people with a forklift certificate.', '4 available flex workers do have that certificate.', 'Suggestion: send them an offer with one click.'],
      aiUitleg: 'The platform matches open shifts with documents and availability. You decide who gets the offer.',
      oplevertKop: 'Faster staffing, less administration.',
      oplevert: [
        ['Faster staffing', 'You see straight away who is available with the right skills and documents.'],
        ['Always in order', 'Warnings before documents expire, and a log of every change.'],
        ['Margin in view', 'Per client and per country, before you invoice.'],
        ['Less manual work', 'Hours, invoices and payroll preparation from the same data.'],
      ],
      faq: [
        ['What kind of companies is this software for?', 'For staffing agencies, secondment firms and other organisations that place flex workers with clients and currently keep planning, documents, hours and invoicing in separate systems.'],
        ['Can the software track which certificates and documents expire?', 'Yes. The platform monitors skills and documents per flex worker and warns you before anything expires.'],
        ['Does it work with several countries or rules per client?', 'Rules differ per organisation, for example for countries, documents, rates and payroll. We map that out during the introduction and build it in.'],
      ],
    },
  },
  {
    set: 'bouw',
    nl: {
      slug: 'bouw-en-groenvoorziening', naam: 'Bouw en groenvoorziening',
      titel: 'Software voor bouw- en groenvoorzieningsbedrijven | Intivo',
      beschrijving: 'Projectplanning, uren tegenover begroting, meerwerk, werkbonnen en oplevering in één platform. Maatwerksoftware met AI voor aannemers, installateurs en hoveniers.',
      h1: ['Software voor ', 'bouw en groenvoorziening', '.'],
      lead: 'Projecten, uren, meerwerk en opleveringen op één plek. Zo ziet u tijdens het project of het binnen de begroting blijft, en raakt geen meerwerk zoek.',
      herkenKop: 'Het project loopt, maar de cijfers komen te laat.',
      herken: [
        ['Uren lopen uit de begroting', 'Dat ziet u vaak pas als het project al bijna klaar is.'],
        ['Meerwerk raakt zoek', 'Extra uren en materiaal komen niet altijd op een factuur terecht.'],
        ['Opleveren kost veel mail', 'Foto’s, opleverpunten en akkoorden van de klant staan verspreid.'],
      ],
      platform: [
        'Projecten, werkbonnen, materieel en dagrapporten.',
        'Uren per project, bouwplaats-app, verlof en toolbox of VCA.',
        'Termijnfacturen, meerwerk en uren tegenover de begroting.',
        'Klantportaal met voortgang, werkfoto’s en akkoord op meerwerk.',
        'Meldingen bij een overschreden begroting of slecht weer.',
        'Dashboards per project en AI-inzichten.',
      ],
      ai: ['Project Haven zit op 112% van de begrote uren.', '14 uur meerwerk is nog niet doorberekend.', 'Voorstel: meerwerk nu factureren.'],
      aiUitleg: 'Het systeem legt uren, begroting en meerwerk naast elkaar en doet een voorstel. U beslist.',
      oplevertKop: 'Geen vergeten meerwerk, minder papier.',
      oplevert: [
        ['Meerwerk telt mee', 'Extra uren en materiaal komen op de factuur, met akkoord van de klant.'],
        ['Uren tegenover begroting', 'U ziet tijdens het project of het binnen budget blijft.'],
        ['Soepeler opleveren', 'Foto’s, opleverpunten en akkoorden staan op één plek.'],
        ['Minder papierwerk', 'Werkbonnen, dagrapporten en uren direct vanaf de bouwplaats.'],
      ],
      faq: [
        ['Voor wat voor bedrijven is deze software?', 'Voor bouwbedrijven, aannemers, installateurs en groenvoorzieners die met projecten, ploegen op locatie, uren en meerwerk werken en dat nu op papier of in losse systemen bijhouden.'],
        ['Kunnen medewerkers uren en werkbonnen vanaf de bouwplaats invullen?', 'Ja. Met de bouwplaats-app vullen medewerkers uren, werkbonnen en dagrapporten direct in, inclusief foto’s.'],
        ['Hoe zorgt de software dat meerwerk gefactureerd wordt?', 'Meerwerk wordt vastgelegd met uren en materiaal, de klant geeft akkoord in het klantportaal en het komt mee op de factuur. Het systeem waarschuwt als meerwerk nog niet is doorberekend.'],
      ],
    },
    en: {
      slug: 'construction-and-landscaping', naam: 'Construction and landscaping',
      titel: 'Software for construction and landscaping companies | Intivo',
      beschrijving: 'Project planning, hours against budget, extra work, work orders and handover in one platform. Custom software with AI for contractors, installers and landscapers.',
      h1: ['Software for ', 'construction and landscaping', '.'],
      lead: 'Projects, hours, extra work and handovers in one place. So you see during the project whether it stays on budget, and no extra work gets lost.',
      herkenKop: 'The project is running, but the figures come too late.',
      herken: [
        ['Hours run over budget', 'You often only notice when the project is almost finished.'],
        ['Extra work gets lost', 'Extra hours and materials do not always end up on an invoice.'],
        ['Handover takes a lot of email', 'Photos, snag lists and client approvals are scattered.'],
      ],
      platform: [
        'Projects, work orders, equipment and daily reports.',
        'Hours per project, site app, leave and safety training.',
        'Instalment invoices, extra work and hours against budget.',
        'Client portal with progress, site photos and approval of extra work.',
        'Alerts when a budget is exceeded or the weather turns bad.',
        'Dashboards per project and AI insights.',
      ],
      ai: ['Project Harbour is at 112% of the budgeted hours.', '14 hours of extra work have not been charged yet.', 'Suggestion: invoice the extra work now.'],
      aiUitleg: 'The system puts hours, budget and extra work side by side and makes a suggestion. You decide.',
      oplevertKop: 'No forgotten extra work, less paper.',
      oplevert: [
        ['Extra work counts', 'Extra hours and materials end up on the invoice, approved by the client.'],
        ['Hours against budget', 'You see during the project whether it stays within budget.'],
        ['Smoother handover', 'Photos, snag lists and approvals in one place.'],
        ['Less paperwork', 'Work orders, daily reports and hours straight from the site.'],
      ],
      faq: [
        ['What kind of companies is this software for?', 'For construction companies, contractors, installers and landscapers that work with projects, crews on site, hours and extra work and currently track it on paper or in separate systems.'],
        ['Can staff fill in hours and work orders from the site?', 'Yes. With the site app, staff enter hours, work orders and daily reports directly, including photos.'],
        ['How does the software make sure extra work gets invoiced?', 'Extra work is recorded with hours and materials, the client approves it in the client portal and it goes on the invoice. The system warns you when extra work has not been charged yet.'],
      ],
    },
  },
  {
    set: 'verhuur',
    nl: {
      slug: 'vakantieverhuur', naam: 'Vakantieverhuur',
      titel: 'Software voor vakantieverhuur en verhuurbeheer | Intivo',
      beschrijving: 'Boekingen over alle kanalen, schoonmaak, eigenaarsportaal en uitkeringen in één platform. Maatwerksoftware met AI voor beheerders van vakantiewoningen.',
      h1: ['Software voor ', 'vakantieverhuur', '.'],
      lead: 'Boekingen van alle kanalen, schoonmaak, eigenaren en uitkeringen op één plek. Zo ziet u lege nachten op tijd en hoeft u niet meer in losse agenda’s te werken.',
      herkenKop: 'De boekingen lopen, maar het overzicht is versnipperd.',
      herken: [
        ['Gaten tussen boekingen', 'Lege nachten vallen pas op als ze bijna voorbij zijn.'],
        ['Meerdere kanalen', 'Airbnb, Booking en eigen boekingen apart bijhouden kost tijd en geeft fouten.'],
        ['Eigenaren willen inzicht', 'Uitkeringen, kosten en schoonmaak per verblijf uitleggen gaat nu met losse overzichten.'],
      ],
      platform: [
        'Boekingen en bezetting over alle kanalen, check-outs, schoonmaak en checklists.',
        'Planning en uren van schoonmaak en beheer.',
        'Uitkering per eigenaar, commissie en kanaalkosten.',
        'Eigenaarsportaal en communicatie met gasten.',
        'Taken bij uitchecken en meldingen bij bijna lege voorraad.',
        'Bezetting, kosten en prijsadvies met AI.',
      ],
      ai: ['Eind februari staan 9 nachten leeg tussen twee boekingen.', 'Het platform ziet het gat al ruim van tevoren.', 'Voorstel: weekendprijs 8% verlagen.'],
      aiUitleg: 'Het gaat om een voorstel, geen automatische prijswijziging. U beslist.',
      oplevertKop: 'Minder lege nachten, één overzicht.',
      oplevert: [
        ['Minder lege nachten', 'U ziet gaten tussen boekingen en krijgt een prijsvoorstel.'],
        ['Eén overzicht', 'Alle kanalen en woningen op één plek, zonder losse agenda’s.'],
        ['Tevreden eigenaren', 'Eigenaren zien zelf hun uitkering, kosten en boekingen.'],
        ['Minder coördinatie', 'Schoonmaak en beheer weten zelf wat er vandaag moet gebeuren.'],
      ],
      faq: [
        ['Voor wie is deze software?', 'Voor beheerders van vakantiewoningen en appartementen, die boekingen via meerdere kanalen, schoonmaak en eigenaren tegelijk regelen.'],
        ['Werkt het met Airbnb, Booking en eigen boekingen?', 'Het doel is alle kanalen op één plek. Hoe de koppeling precies werkt hangt af van hoe u nu boekt: met een eigen systeem, een channel manager of losse accounts. Dat bekijken we in de kennismaking.'],
        ['Past de software zelf prijzen aan?', 'Nee. De software doet een prijsvoorstel als er bijvoorbeeld lege nachten aankomen, maar u beslist zelf.'],
      ],
    },
    en: {
      slug: 'vacation-rentals', naam: 'Vacation rentals',
      titel: 'Software for vacation rentals and property management | Intivo',
      beschrijving: 'Bookings across all channels, cleaning, owner portal and payouts in one platform. Custom software with AI for vacation rental managers.',
      h1: ['Software for ', 'vacation rentals', '.'],
      lead: 'Bookings from every channel, cleaning, owners and payouts in one place. So you spot empty nights in time and no longer work in separate calendars.',
      herkenKop: 'The bookings come in, but the overview is fragmented.',
      herken: [
        ['Gaps between bookings', 'Empty nights only stand out when they have almost passed.'],
        ['Multiple channels', 'Keeping Airbnb, Booking and direct bookings separately takes time and causes mistakes.'],
        ['Owners want insight', 'Explaining payouts, costs and cleaning per stay now takes separate overviews.'],
      ],
      platform: [
        'Bookings and occupancy across all channels, check-outs, cleaning and checklists.',
        'Planning and hours for cleaning and maintenance.',
        'Payout per owner, commission and channel costs.',
        'Owner portal and communication with guests.',
        'Tasks at check-out and alerts when supplies run low.',
        'Occupancy, costs and pricing advice with AI.',
      ],
      ai: ['At the end of February, 9 nights are empty between two bookings.', 'The platform spots the gap well in advance.', 'Suggestion: lower the weekend price by 8%.'],
      aiUitleg: 'It is a suggestion, not an automatic price change. You decide.',
      oplevertKop: 'Fewer empty nights, one overview.',
      oplevert: [
        ['Fewer empty nights', 'You see gaps between bookings and get a pricing suggestion.'],
        ['One overview', 'All channels and properties in one place, without separate calendars.'],
        ['Satisfied owners', 'Owners see their own payouts, costs and bookings.'],
        ['Less coordination', 'Cleaning and maintenance staff know what needs to happen today.'],
      ],
      faq: [
        ['Who is this software for?', 'For managers of holiday homes and apartments who handle bookings across several channels, cleaning and owners at the same time.'],
        ['Does it work with Airbnb, Booking and direct bookings?', 'The aim is all channels in one place. How the connection works depends on how you book today: with your own system, a channel manager or separate accounts. We look at that during the introduction.'],
        ['Does the software change prices by itself?', 'No. The software suggests a price when, for example, empty nights are coming up, but you decide.'],
      ],
    },
  },
];

const L = {
  nl: {
    thuis: '/', taal: 'en', taalLabel: 'EN', pad: (b) => `/${b.nl.slug}/`,
    nav: [['/#aanpak', 'Wat wij doen'], ['/#branches', 'Branches'], ['/#werkwijze', 'Werkwijze']],
    kennis: 'Plan een kennismaking', platformKnop: 'Bekijk het platform', voorbeelden: 'Voorbeeldschermen van het platform',
    onderschrift: 'Voorbeeldschermen ter illustratie, met verzonnen gegevens.', veeg: 'Veeg om verder te kijken.', pijlen: 'Gebruik de pijlen om verder te kijken.',
    vorig: 'Vorig voorbeeld', volgend: 'Volgend voorbeeld',
    herken: 'Herkent u dit?', platform: 'Het platform', platformKop: 'Eén platform voor alle bedrijfsprocessen.',
    platformSub: 'U begint met wat u nodig heeft en breidt later uit. Gebouwd rond uw werkwijze, niet andersom.',
    ai: 'Een voorbeeld van AI', aiKop: 'De software signaleert, u beslist.', aiNoot: 'Voorbeeld met verzonnen gegevens.',
    oplevert: 'Wat het oplevert', oplevertSub: 'Wat dit voor uw organisatie in uren en euro’s betekent, rekenen we samen uit tijdens de kennismaking.',
    werkwijze: 'Werkwijze', werkwijzeKop: 'Helder van begin tot eind.', werkwijzeSub: 'U weet vooraf wat u krijgt, wat het kost en wanneer het klaar is.',
    stappen: [['Kennismaken', 'We kijken hoe uw werk nu verloopt en waar de meeste tijd naartoe gaat.'], ['Voorstel', 'U ontvangt een duidelijk voorstel met een vaste prijs en een realistische planning.'], ['Bouwen', 'We bouwen in stappen. U ziet tussentijds resultaat en stuurt bij waar nodig.'], ['Ondersteuning', 'Na oplevering blijven wij beschikbaar voor vragen, onderhoud en doorontwikkeling.']],
    vragen: 'Vragen', vragenKop: 'Veelgestelde vragen.',
    ander: 'Andere branches', anderKop: 'Ook voor andere branches.', meer: 'Lees meer →',
    overzichtPil: 'Branches', overzichtKop: 'Software per branche.', overzichtSub: 'Voorbeelden van wat het platform doet in de branches waar we schermen voor hebben gemaakt. De aanpak werkt voor elke organisatie met planning, personeel en administratie.',
    kruimel: 'Home', voet: 'Branches',
  },
  en: {
    thuis: '/en/', taal: 'nl', taalLabel: 'NL', pad: (b) => `/en/${b.en.slug}/`,
    nav: [['/en/#aanpak', 'What we do'], ['/en/#branches', 'Industries'], ['/en/#werkwijze', 'How we work']],
    kennis: 'Book an introduction', platformKnop: 'See the platform', voorbeelden: 'Example screens of the platform',
    onderschrift: 'Example screens for illustration, with made-up data.', veeg: 'Swipe to see more.', pijlen: 'Use the arrows to see more.',
    vorig: 'Previous example', volgend: 'Next example',
    herken: 'Sound familiar?', platform: 'The platform', platformKop: 'One platform for every business process.',
    platformSub: 'You start with what you need and expand later. Built around how you work, not the other way round.',
    ai: 'An example of AI', aiKop: 'The software flags it, you decide.', aiNoot: 'Example with made-up data.',
    oplevert: 'What it delivers', oplevertSub: 'What this means for your organisation in hours and euros, we work out together during the introduction.',
    werkwijze: 'How we work', werkwijzeKop: 'Clear from start to finish.', werkwijzeSub: 'You know up front what you get, what it costs and when it will be ready.',
    stappen: [['Introduction', 'We look at how your work runs today and where most of the time goes.'], ['Proposal', 'You receive a clear proposal with a fixed price and a realistic planning.'], ['Building', 'We build in stages. You see interim results and adjust where needed.'], ['Support', 'After delivery we remain available for questions, maintenance and further development.']],
    vragen: 'Questions', vragenKop: 'Frequently asked questions.',
    ander: 'Other industries', anderKop: 'Also for other industries.', meer: 'Read more →',
    overzichtPil: 'Industries', overzichtKop: 'Software per industry.', overzichtSub: 'Examples of what the platform does in the industries we have built screens for. The approach works for any organisation with planning, staff and administration.',
    kruimel: 'Home', voet: 'Industries',
  },
};

const esc = (s) => String(s).replace(/&(?!amp;)/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const url = (b, taal) => BASIS + L[taal].pad(b);
const set = (b) => SETS.find((s) => s.id === b.set);

function gegevens(b, taal) {
  const t = b[taal], u = url(b, taal), org = BASIS + '/#organisatie';
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebPage', '@id': u + '#pagina', url: u, name: t.titel, description: t.beschrijving, inLanguage: taal, isPartOf: { '@id': BASIS + '/#website' }, about: { '@id': u + '#dienst' }, breadcrumb: { '@id': u + '#kruimels' } },
      { '@type': 'Service', '@id': u + '#dienst', name: t.titel.replace(' | Intivo', ''), description: t.beschrijving, provider: { '@id': org }, audience: { '@type': 'BusinessAudience', name: t.naam },
        areaServed: { '@type': 'Country', name: taal === 'nl' ? 'Nederland' : 'Netherlands' }, serviceType: PROCES[taal].map((p) => p.replace('&amp;', '&')) },
      { '@type': 'BreadcrumbList', '@id': u + '#kruimels', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Intivo', item: BASIS + L[taal].thuis },
        { '@type': 'ListItem', position: 2, name: t.naam, item: u }] },
      { '@type': 'FAQPage', '@id': u + '#faq', inLanguage: taal, mainEntity: t.faq.map((f) => ({ '@type': 'Question', name: f[0], acceptedAnswer: { '@type': 'Answer', text: f[1] } })) },
    ],
  };
}

function head(b, taal) {
  const t = b[taal], u = url(b, taal), og = BASIS + '/public/og-intivo.png';
  return `<link rel="canonical" href="${u}"><link rel="alternate" hreflang="nl" href="${url(b, 'nl')}"><link rel="alternate" hreflang="en" href="${url(b, 'en')}"><link rel="alternate" hreflang="x-default" href="${url(b, 'nl')}">
<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1"><meta name="theme-color" content="#061638"><meta name="author" content="Intivo">
<meta property="og:type" content="website"><meta property="og:site_name" content="Intivo"><meta property="og:locale" content="${taal === 'nl' ? 'nl_NL' : 'en_GB'}">
<meta property="og:title" content="${esc(t.titel)}"><meta property="og:description" content="${esc(t.beschrijving)}"><meta property="og:url" content="${u}">
<meta property="og:image" content="${og}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(t.titel)}"><meta name="twitter:description" content="${esc(t.beschrijving)}"><meta name="twitter:image" content="${og}">
<link rel="icon" type="image/png" sizes="32x32" href="/public/ring-32.png"><link rel="apple-touch-icon" href="/public/ring-180.png">
<script type="application/ld+json">${JSON.stringify(gegevens(b, taal)).replace(/</g, '\\u003c')}</script>`;
}

// Kaarten met links naar de branchepagina's (homepage en onderaan elke branchepagina)
function kaarten(taal, behalve) {
  const l = L[taal];
  return `<div class="kolommen branche-links">${BRANCHES.filter((b) => b !== behalve).map((b) =>
    `<a class="kaart hoog" href="${l.pad(b)}"><h3>${b[taal].naam}</h3><p>${b[taal].herkenKop}</p><span class="meer">${l.meer}</span></a>`).join('')}</div>`;
}

// Sectie op de homepage; tussen markeringen zodat de Engelse build hem kan vervangen
function overzicht(taal) {
  const l = L[taal];
  return `<!--branches--><section class="sectie licht-sectie wit" id="branches"><div class="wrap">
  <div class="kopje"><span class="pil">${l.overzichtPil}</span><h2>${l.overzichtKop}</h2><p>${l.overzichtSub}</p></div>
  ${kaarten(taal)}
</div></section><!--/branches-->`;
}
// Engelse homepage: overzicht en voet met Engelse links
const zetOverzicht = (html, taal) => html.replace(/<!--branches-->[\s\S]*?<!--\/branches-->/, () => overzicht(taal)).replace(/<!--voet-->[\s\S]*?<!--\/voet-->/, () => voet(taal));

function pagina(b, taal, apiBase = '') {
  const v = require('./views');
  const t = b[taal], l = L[taal], s = set(b), ico = v.siteIco;
  const anderePad = taal === 'nl' ? L.en.pad(b) : L.nl.pad(b);
  let carrousel = `<div class="carrousel" aria-label="${l.voorbeelden}">
    <div class="spoorbox">
      <button class="pijl links" type="button" aria-label="${l.vorig}" disabled><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>
      <div class="spoor" data-b="${s.id}" data-l="${s.labels.join('|')}">${s.slides}</div>
      <button class="pijl rechts" type="button" aria-label="${l.volgend}"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>
    </div>
    <div class="stippen">${s.labels.map((n, i) => `<button${i ? '' : ' class="aan"'} data-i="${i}" aria-label="${n}"></button>`).join('')}</div>
    <p class="onderschrift">${l.onderschrift} <span class="alleen-touch">${l.veeg}</span><span class="alleen-muis">${l.pijlen}</span></p>
  </div>`;
  let contact = v.contactSectie(apiBase);
  if (taal === 'en') { const en = require('./taal-en'); carrousel = en.vertaal(carrousel); contact = en.vertaal(contact); }

  return `<!doctype html><html lang="${taal}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(t.titel)}</title><meta name="description" content="${esc(t.beschrijving)}">
<link rel="stylesheet" href="/public/stijl.css">
${head(b, taal)}
</head><body class="site">
<header class="nav"><div class="wrap"><a href="${l.thuis}"><img src="/public/woordmerk-wit.png" alt="Intivo" width="140" height="28"></a>
  <div class="links">${l.nav.map(([h, n]) => `<a href="${h}">${n}</a>`).join('')}
    <details class="menu"><summary>Menu</summary><div class="uitklap" onclick="this.parentNode.removeAttribute('open')">${l.nav.map(([h, n]) => `<a href="${h}">${n}</a>`).join('')}</div></details>
    <a class="taal" href="${anderePad}" hreflang="${l.taal}" lang="${l.taal}">${l.taalLabel}</a><a class="knop klein" href="#contact">Contact</a></div></div></header>

<main id="inhoud">
<section class="hero"><div class="wrap">
  <div>
    <nav class="kruimels" aria-label="Breadcrumb"><a href="${l.thuis}">${l.kruimel}</a> <span aria-hidden="true">›</span> <span>${t.naam}</span></nav>
    <span class="pil">${t.naam}</span>
    <h1>${t.h1[0]}<em>${t.h1[1]}</em>${t.h1[2]}</h1>
    <p class="lead">${t.lead}</p>
    <div class="acties"><a class="knop groot" href="#contact">${l.kennis}</a><a class="knop glas groot" href="#platform">${l.platformKnop}</a></div>
  </div>
  ${carrousel}
</div></section>

<section class="sectie licht-sectie" id="herken"><div class="wrap">
  <div class="kopje"><span class="pil">${l.herken}</span><h2>${t.herkenKop}</h2></div>
  <div class="kolommen">${t.herken.map(([k, p]) => `<div class="kaart"><h3>${k}</h3><p>${p}</p></div>`).join('')}</div>
</div></section>

<section class="sectie licht-sectie wit" id="platform"><div class="wrap">
  <div class="kopje"><span class="pil">${l.platform}</span><h2>${l.platformKop}</h2><p>${l.platformSub}</p></div>
  <div class="processen">${t.platform.map((p, i) => `<div class="proces"><div class="icoon klein">${ico[ICO[i]]}</div><div><h3>${PROCES[taal][i]}</h3><p>${p}</p></div></div>`).join('')}</div>
</div></section>

<section class="sectie licht-sectie" id="ai"><div class="wrap">
  <div class="kopje"><span class="pil">${l.ai}</span><h2>${l.aiKop}</h2></div>
  <div class="ai-blok kaart"><div class="icoon">${ico.ai}</div><div><p class="ai-feit"><b>${t.ai[0]}</b> ${t.ai[1]}</p><p class="ai-voorstel">${t.ai[2]}</p><p class="ai-uitleg">${t.aiUitleg} <small>${l.aiNoot}</small></p></div></div>
</div></section>

<section class="sectie licht-sectie wit" id="oplevert"><div class="wrap">
  <div class="kopje"><span class="pil">${l.oplevert}</span><h2>${t.oplevertKop}</h2><p>${l.oplevertSub}</p></div>
  <div class="kolommen">${t.oplevert.map(([k, p]) => `<div class="kaart"><h3>${k}</h3><p>${p}</p></div>`).join('')}</div>
</div></section>

<section class="sectie licht-sectie" id="werkwijze"><div class="wrap">
  <div class="kopje"><span class="pil">${l.werkwijze}</span><h2>${l.werkwijzeKop}</h2><p>${l.werkwijzeSub}</p></div>
  <div class="stappen">${l.stappen.map(([k, p]) => `<div class="stap"><h3>${k}</h3><p>${p}</p></div>`).join('')}</div>
</div></section>

<section class="sectie licht-sectie wit" id="vragen"><div class="wrap">
  <div class="kopje"><span class="pil">${l.vragen}</span><h2>${l.vragenKop}</h2></div>
  <div class="faq">${t.faq.map(([v2, a]) => `<details><summary>${v2}</summary><p>${a}</p></details>`).join('')}</div>
</div></section>

<section class="sectie licht-sectie" id="andere"><div class="wrap">
  <div class="kopje"><span class="pil">${l.ander}</span><h2>${l.anderKop}</h2></div>
  ${kaarten(taal, b)}
</div></section>

${contact}
<script>
(function () {
  var spoor = document.querySelector('.spoor'), stippen = document.querySelectorAll('.stippen button');
  var links = document.querySelector('.pijl.links'), rechts = document.querySelector('.pijl.rechts');
  window.intivoBranche = ${JSON.stringify(b.nl.naam)};
  function huidig() { return Math.round(spoor.scrollLeft / spoor.clientWidth); }
  function toon(i) { spoor.scrollTo({ left: i * spoor.clientWidth, behavior: 'smooth' }); }
  function bijwerken() { var i = huidig(); stippen.forEach(function (s, n) { s.className = n === i ? 'aan' : ''; }); links.disabled = i <= 0; rechts.disabled = i >= stippen.length - 1; }
  spoor.addEventListener('scroll', bijwerken, { passive: true });
  stippen.forEach(function (s) { s.addEventListener('click', function () { toon(+s.dataset.i); }); });
  links.addEventListener('click', function () { toon(Math.max(0, huidig() - 1)); });
  rechts.addEventListener('click', function () { toon(Math.min(stippen.length - 1, huidig() + 1)); });
  bijwerken();
})();
</script>
</main>
${voet(taal)}
</body></html>`;
}

function voet(taal) {
  const l = L[taal];
  return `<footer class="voet"><div class="wrap"><img src="/public/logo-wit.png" alt="Intivo" width="85" height="22">
  <nav class="voet-branches" aria-label="${l.voet}">${BRANCHES.map((b) => `<a href="${l.pad(b)}">${b[taal].naam}</a>`).join('')}</nav>
  <span>© ${new Date().getFullYear()} Intivo · <a href="mailto:info@intivo.nl">info@intivo.nl</a></span></div></footer>`;
}

// Alle pagina's als { pad, taal, branche }; pad met slash aan het eind (zo serveert GitHub Pages een map)
const paginas = () => BRANCHES.flatMap((b) => ['nl', 'en'].map((taal) => ({ pad: L[taal].pad(b), taal, b })));
function zoek(pad) {
  const p = pad.endsWith('/') ? pad : pad + '/';
  return paginas().find((x) => x.pad === p);
}

module.exports = { BRANCHES, L, url, overzicht, zetOverzicht, pagina, paginas, zoek, voet };
