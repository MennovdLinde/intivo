'use strict';
// Documenten naast de samenwerkingsovereenkomst: offertes, overeenkomsten, geheimhouding en vrije documenten.
// Elk document heeft velden, artikelen (tekst met {{velden}}), bij een offerte ook prijsregels, en wordt ondertekend door Intivo en de klant.
const crypto = require('node:crypto');
const RCASSA = require('./rcassa-artikelen.json');

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const A = (tn, xn, te, xe, type) => ({ t: { nl: tn, en: te }, x: { nl: xn, en: xe }, type: type || '' });

const AVG = A('Gegevens en AVG', 'Partijen verwerken persoonsgegevens alleen voor de uitvoering van deze afspraken en volgens de AVG. Voor het in gebruik nemen sluiten zij een verwerkersovereenkomst. Toegang tot gegevens is beperkt per rol en wijzigingen worden vastgelegd in een logboek.', 'Data and GDPR', 'Parties process personal data only to carry out these arrangements and in line with the GDPR. Before go-live they sign a data processing agreement. Access to data is limited per role and changes are recorded in a log.');
const RECHT = A('Toepasselijk recht', 'Op deze afspraken is Nederlands recht van toepassing. Geschillen worden voorgelegd aan de bevoegde rechter.', 'Governing law', 'These arrangements are governed by Dutch law. Disputes are submitted to the competent court.');

const SOORTEN = {
  offerte: {
    label: 'Offerte', uitleg: 'Prijsvoorstel met prijsregels, fasering en voorwaarden. De klant tekent voor akkoord.', regels: true,
    velden: [
      { key: 'nummer', label: 'Offertenummer' }, { key: 'datum', label: 'Datum', type: 'date' }, { key: 'geldig_dagen', label: 'Geldig (dagen)' },
      { key: 'contact', label: 'Contactpersoon klant' }, { key: 'start', label: 'Gewenste startdatum', type: 'date' }, { key: 'betaal_dagen', label: 'Betaaltermijn (dagen)' },
      { key: 'opzeg', label: 'Opzegtermijn maandabonnement (maanden)' }, { key: 'ai_opslag', label: 'Opslag op AI-kosten (%)' }, { key: 'btw', label: 'Btw (%)' }],
    verplicht: ['nummer', 'datum', 'geldig_dagen', 'betaal_dagen', 'btw'],
    standaard: (nr) => ({ nummer: nr, datum: vandaag(), geldig_dagen: '30', contact: '', start: '', betaal_dagen: '14', opzeg: '3', ai_opslag: '', btw: '21' }),
    tpl: (taal) => ({
      titel: taal === 'en' ? 'Quote: workforce management platform' : 'Offerte: workforce management platform',
      artikelen: [
        A('Inleiding', 'Dank voor het gesprek over een workforce management platform voor {{klant}}. Deze offerte beschrijft wat wij bouwen, in welke fasen en wat het kost. Intivo bouwt het platform zelf en blijft er na oplevering verantwoordelijk voor.', 'Introduction', 'Thank you for the conversation about a workforce management platform for {{klant}}. This quote describes what we will build, in which phases and what it costs. Intivo builds the platform itself and remains responsible for it after delivery.'),
        A('Wat u krijgt', '- Medewerkersdossier: alle gegevens en documenten per medewerker op één plek, met een eigen ID-nummer waarmee de medewerker kan inloggen.\n- Aanmelden met paspoort- en bankpasscan: de gegevens worden uitgelezen en het contract wordt automatisch opgesteld.\n- Documentbewaking met waarschuwingen vóór het verlopen, instelbaar per documenttype, en vooraf ingevulde formulieren (Form 52, IND).\n- Contracten met medewerkers en klanten, digitaal ondertekenen en een contractlog die vanzelf wordt bijgewerkt, met een herinnering drie maanden voor verlenging.\n- Klantenbeheer: actieve projecten, leads en inactieve klanten, registreren via het KvK-nummer, samenwerkingsovereenkomsten en het overplaatsen van medewerkers tussen klanten.\n- Finance: facturen per project, herinneringen voor openstaande facturen, bankafschrift uploaden met betaalbewijs per medewerker via het IBAN, koppeling met TOConline en een ontvangstadres voor de accountants.\n- Operatie: auto\'s en verzekeringen, wie rijdt waarin.\n- Planning met open plekken en suggesties, rechten per rol (4 admins en 2 beheerders) en een platform in het Nederlands en Engels.', 'What you get', '- Employee file: all details and documents per employee in one place, with a unique ID number the employee can log in with.\n- Onboarding with passport and bank card scan: the details are read out and the contract is drafted automatically.\n- Document monitoring with alerts before expiry, configurable per document type, and pre-filled forms (Form 52, IND).\n- Contracts with employees and clients, digital signing and a contract log that updates itself, with a reminder three months before renewal.\n- Client management: active projects, leads and inactive clients, registration via the chamber of commerce number, cooperation agreements and transferring employees between clients.\n- Finance: invoices per project, reminders for pending invoices, bank statement upload with proof of payment per employee via the IBAN, a connection with TOConline and a receiving address for the accountants.\n- Operations: cars and insurance, who drives what.\n- Planning with open spots and suggestions, permissions per role (4 admins and 2 managers) and a platform in Dutch and English.'),
        A('Fasering', '- Fase 1: kernplatform met medewerkers, documenten met waarschuwingen, contracten en digitaal ondertekenen, klanten en rechten.\n- Fase 2: finance (facturen, bankafschrift en betaalbewijzen, TOConline), operatie en planning.\n- Fase 3: uitbreidingen zoals payroll-voorbereiding, extra landen en een app voor medewerkers.\n\nDe inhoud van de fasen kan in overleg worden aangepast.', 'Phases', '- Phase 1: core platform with employees, documents with alerts, contracts and digital signing, clients and permissions.\n- Phase 2: finance (invoices, bank statements and proof of payment, TOConline), operations and planning.\n- Phase 3: extensions such as payroll preparation, extra countries and an app for employees.\n\nThe content of the phases can be adjusted in consultation.'),
        A('Prijsopbouw', 'Alle bedragen zijn exclusief btw. Het maandbedrag omvat hosting, beveiliging, onderhoud en ondersteuning. Extra medewerker-accounts en extra landen worden per maand doorberekend.', 'Pricing', 'All amounts exclude VAT. The monthly fee covers hosting, security, maintenance and support. Extra employee accounts and extra countries are charged per month.', 'prijs'),
        A('Voorwaarden', 'Betaling: de eenmalige bedragen worden in twee delen gefactureerd, de helft bij start en de helft bij oplevering. Het maandbedrag wordt per maand vooraf gefactureerd. Facturen zijn te betalen binnen {{betaal_dagen}} dagen.\n\nGeldigheid: deze offerte is {{geldig_dagen}} dagen geldig vanaf {{datum}}, dus tot {{geldig_tot}}.\n\nOpzegging: het maandabonnement kan worden opgezegd met een termijn van {{opzeg}} maanden.\n\nAI-gebruik: kosten voor het uitlezen van documenten en andere AI-functies worden apart gefactureerd op basis van verbruik, tegen kostprijs plus {{ai_opslag}}%.\n\nWijzigingen: wijzigingen buiten deze offerte worden apart geoffreerd.', 'Terms', 'Payment: the one-time amounts are invoiced in two parts, half at the start and half at delivery. The monthly fee is invoiced monthly in advance. Invoices are payable within {{betaal_dagen}} days.\n\nValidity: this quote is valid for {{geldig_dagen}} days from {{datum}}, until {{geldig_tot}}.\n\nTermination: the monthly subscription can be cancelled with a notice period of {{opzeg}} months.\n\nAI usage: costs for reading documents and other AI functions are invoiced separately based on usage, at cost plus {{ai_opslag}}%.\n\nChanges: changes outside this quote are quoted separately.'),
        AVG,
        A('Akkoord', 'Door ondertekening gaat {{klant}} akkoord met deze offerte en de voorwaarden hierboven.', 'Acceptance', 'By signing, {{klant}} accepts this quote and the terms above.')],
      regels: [
        { o: taal === 'en' ? 'Development of the platform (core and phases)' : 'Ontwikkeling van het platform (kern en fasen)', aantal: '1', eenheid: taal === 'en' ? 'one-time' : 'eenmalig', prijs: '', soort: 'eenmalig' },
        { o: taal === 'en' ? 'Implementation and set-up' : 'Implementatie en inrichting', aantal: '1', eenheid: taal === 'en' ? 'one-time' : 'eenmalig', prijs: '', soort: 'eenmalig' },
        { o: taal === 'en' ? 'Platform subscription (hosting, maintenance, support)' : 'Platformabonnement (hosting, onderhoud, ondersteuning)', aantal: '1', eenheid: taal === 'en' ? 'month' : 'maand', prijs: '', soort: 'maandelijks' },
        { o: taal === 'en' ? 'Extra employee accounts' : 'Extra medewerker-accounts', aantal: '0', eenheid: taal === 'en' ? 'account / month' : 'account / maand', prijs: '', soort: 'maandelijks' },
        { o: taal === 'en' ? 'Extra country (legislation and rules)' : 'Extra land (wetgeving en regels)', aantal: '0', eenheid: taal === 'en' ? 'country / month' : 'land / maand', prijs: '', soort: 'maandelijks' },
        { o: taal === 'en' ? 'AI usage (invoiced separately on usage)' : 'AI-gebruik (apart gefactureerd op verbruik)', aantal: '', eenheid: taal === 'en' ? 'on usage' : 'op verbruik', prijs: '', soort: 'variabel' }],
    }),
  },
  overeenkomst: {
    label: 'Dienstverleningsovereenkomst', uitleg: 'Overeenkomst voor het gebruik en onderhoud van het platform door een klant.', regels: false,
    velden: [{ key: 'nummer', label: 'Referentie' }, { key: 'datum', label: 'Datum', type: 'date' }, { key: 'start', label: 'Startdatum', type: 'date' }, { key: 'looptijd', label: 'Looptijd (maanden)' }, { key: 'opzeg', label: 'Opzegtermijn (maanden)' }, { key: 'betaal_dagen', label: 'Betaaltermijn (dagen)' }, { key: 'plaats', label: 'Plaats' }, { key: 'contact', label: 'Contactpersoon klant' }],
    verplicht: ['datum', 'start', 'looptijd', 'opzeg', 'betaal_dagen', 'plaats'],
    standaard: (nr) => ({ nummer: nr, datum: vandaag(), start: '', looptijd: '12', opzeg: '3', betaal_dagen: '14', plaats: 'Haarlem', contact: '' }),
    tpl: (taal) => ({
      titel: taal === 'en' ? 'Service agreement platform' : 'Dienstverleningsovereenkomst platform',
      artikelen: [
        A('Partijen', 'Intivo (B.V. in oprichting), hierna "Intivo", en {{klant}}, vertegenwoordigd door {{contact}}, hierna "de Klant".', 'Parties', 'Intivo (B.V. in formation), hereinafter "Intivo", and {{klant}}, represented by {{contact}}, hereinafter "the Client".'),
        A('Dienstverlening', 'Intivo stelt het afgesproken platform ter beschikking aan de Klant en zorgt voor hosting, beveiliging, onderhoud en ondersteuning.', 'Services', 'Intivo makes the agreed platform available to the Client and takes care of hosting, security, maintenance and support.'),
        A('Vergoeding en betaling', 'De Klant betaalt de vergoeding uit de bijbehorende offerte. Facturen zijn te betalen binnen {{betaal_dagen}} dagen na factuurdatum.', 'Fees and payment', 'The Client pays the fees from the accompanying quote. Invoices are payable within {{betaal_dagen}} days of the invoice date.'),
        A('Eigendom en gebruik', 'De software blijft eigendom van Intivo. De Klant krijgt een niet-exclusief gebruiksrecht voor de duur van deze overeenkomst. De gegevens van de Klant blijven van de Klant.', 'Ownership and use', 'The software remains the property of Intivo. The Client receives a non-exclusive right of use for the term of this agreement. The Client\'s data remains the Client\'s.'),
        AVG,
        A('Aansprakelijkheid', 'De aansprakelijkheid van Intivo is beperkt tot het bedrag dat in het betreffende geval onder haar verzekering wordt uitgekeerd, en voor zover dat niet geldt tot de vergoeding van de afgelopen 12 maanden.', 'Liability', 'Intivo\'s liability is limited to the amount paid out in the relevant case under its insurance and, where that does not apply, to the fees of the past 12 months.'),
        A('Duur en opzegging', 'Deze overeenkomst gaat in op {{start}} en loopt {{looptijd}} maanden. Daarna wordt zij stilzwijgend verlengd met dezelfde periode. Opzeggen kan schriftelijk met een termijn van {{opzeg}} maanden voor het einde van de looptijd.', 'Term and termination', 'This agreement starts on {{start}} and runs for {{looptijd}} months. It is then renewed tacitly for the same period. It can be terminated in writing with a notice period of {{opzeg}} months before the end of the term.'),
        RECHT],
      regels: [] }),
  },
  rcassa: {
    verborgen: true, label: 'Overeenkomst platform R. Cassa', uitleg: 'Contract voor het bouwen en gebruiken van het platform door R. Cassa (pakket 3). Concept 1 van 9 december 2026.', regels: false,
    velden: [{ key: 'nummer', label: 'Referentie' }, { key: 'datum', label: 'Datum', type: 'date' }, { key: 'adres_intivo', label: 'Adres Intivo' }, { key: 'kvk_intivo', label: 'KvK-nummer Intivo' },
      { key: 'adres_klant', label: 'Adres R. Cassa' }, { key: 'kvk_klant', label: 'KvK-nummer R. Cassa' }, { key: 'contact', label: 'Vertegenwoordigd door (naam en functie)' },
      { key: 'accounts', label: 'Aantal medewerker-accounts' }, { key: 'betaalwijze', label: 'Betaalwijze (A, B of C)' }, { key: 'start', label: 'Startdatum maandkosten', type: 'date' },
      { key: 'payroll_start', label: 'Payroll overnemen vanaf' }, { key: 'fase1', label: 'Streefdatum fase 1' }, { key: 'fase2', label: 'Streefdatum fase 2' }, { key: 'fase3', label: 'Streefdatum fase 3' },
      { key: 'one_com', label: 'Wie betaalt one.com en domein' }, { key: 'uurtarief', label: 'Uurtarief meerwerk (€, excl. btw)' }, { key: 'support_mail', label: 'E-mail support' }, { key: 'telefoon', label: 'Telefoon support' }],
    verplicht: ['datum', 'adres_intivo', 'adres_klant', 'kvk_klant', 'contact', 'betaalwijze', 'start', 'uurtarief'],
    standaard: (nr) => ({ nummer: nr, datum: vandaag(), adres_intivo: '', kvk_intivo: '', adres_klant: '', kvk_klant: '', contact: '', accounts: '50', betaalwijze: '', start: '', payroll_start: 'januari 2027', fase1: '', fase2: '', fase3: '', one_com: '', uurtarief: '', support_mail: 'info@intivo.nl', telefoon: '' }),
    tpl: () => ({ titel: 'Overeenkomst voor het bouwen en gebruiken van het platform', artikelen: RCASSA.map((a) => A(a.t, a.x, a.t, a.x, a.type)), regels: [] }),
  },
  nda: {
    label: 'Geheimhouding (NDA)', uitleg: 'Wederzijdse geheimhoudingsverklaring voor gesprekken en het delen van gegevens.', regels: false,
    velden: [{ key: 'datum', label: 'Datum', type: 'date' }, { key: 'looptijd', label: 'Looptijd (jaren)' }, { key: 'plaats', label: 'Plaats' }, { key: 'contact', label: 'Contactpersoon klant' }],
    verplicht: ['datum', 'looptijd', 'plaats'],
    standaard: () => ({ datum: vandaag(), looptijd: '2', plaats: 'Haarlem', contact: '' }),
    tpl: (taal) => ({
      titel: taal === 'en' ? 'Non-disclosure agreement' : 'Geheimhoudingsverklaring',
      artikelen: [
        A('Partijen', 'Intivo (B.V. in oprichting) en {{klant}}, vertegenwoordigd door {{contact}}, delen op {{datum}} vertrouwelijke informatie met elkaar met het oog op een mogelijke samenwerking.', 'Parties', 'Intivo (B.V. in formation) and {{klant}}, represented by {{contact}}, share confidential information with each other on {{datum}} in view of a possible cooperation.'),
        A('Vertrouwelijke informatie', 'Alle informatie die een partij aan de ander verstrekt en die niet openbaar is, zoals bedrijfsgegevens, prijzen, software, ontwerpen en persoonsgegevens, is vertrouwelijk.', 'Confidential information', 'All information that one party provides to the other and that is not public, such as business data, prices, software, designs and personal data, is confidential.'),
        A('Geheimhouding en gebruik', 'Partijen houden vertrouwelijke informatie geheim, gebruiken die alleen voor het doel van de samenwerking en delen die alleen met medewerkers en adviseurs die haar nodig hebben en ook tot geheimhouding verplicht zijn.', 'Secrecy and use', 'Parties keep confidential information secret, use it only for the purpose of the cooperation and share it only with employees and advisers who need it and are also bound to secrecy.'),
        A('Duur', 'De geheimhouding geldt vanaf ondertekening en blijft gelden tot {{looptijd}} jaar na het einde van de gesprekken of de samenwerking.', 'Term', 'The secrecy applies from signing and remains in force until {{looptijd}} years after the end of the talks or the cooperation.'),
        A('Teruggave', 'Op verzoek verwijderen of retourneren partijen de vertrouwelijke informatie, behalve wat zij wettelijk moeten bewaren.', 'Return', 'On request parties delete or return the confidential information, except what they must retain by law.'),
        RECHT],
      regels: [] }),
  },
  vrij: {
    label: 'Leeg document', uitleg: 'Een leeg document met een titel en eigen artikelen, voor andere vormen.', regels: false,
    velden: [{ key: 'datum', label: 'Datum', type: 'date' }, { key: 'plaats', label: 'Plaats' }, { key: 'contact', label: 'Contactpersoon klant' }],
    verplicht: ['datum'],
    standaard: () => ({ datum: vandaag(), plaats: 'Haarlem', contact: '' }),
    tpl: (taal) => ({ titel: taal === 'en' ? 'Document' : 'Document', artikelen: [A('Onderwerp', 'Schrijf hier de tekst. Gebruik {{klant}} en andere velden om gegevens in de tekst te zetten.', 'Subject', 'Write the text here. Use {{klant}} and other fields to insert details in the text.')], regels: [] }),
  },
};

function vandaag() { return new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Amsterdam' }); }

// Indeling van de bibliotheek en eigenschappen van de bestaande soorten (de tekst en velden van die soorten blijven ongewijzigd)
const WAARSCHUWING = 'Conceptsjabloon, laat juridisch/fiscaal controleren';
Object.assign(SOORTEN.offerte, { groep: 'Offertes en opdrachten' });
Object.assign(SOORTEN.overeenkomst, { groep: 'Overeenkomsten', waarschuwing: true });
Object.assign(SOORTEN.rcassa, { groep: 'Overeenkomsten', waarschuwing: true });
// Overeenkomst uit een prijsvoorstel (knop "Contract maken" bij een prijsvoorstel): bouwen, opleveren en onderhouden van een platform.
// De prijsregels komen uit de offerte van de gekozen optie (of uit het voorstel); {{optie}}, {{optie_tekst}} en {{betaal_tekst}} worden bij het maken ingevuld.
SOORTEN.platform = {
  verborgen: true, label: 'Overeenkomst platform (uit prijsvoorstel)', groep: 'Overeenkomsten', uitleg: 'Overeenkomst voor het bouwen, opleveren en onderhouden van een platform, gemaakt uit een prijsvoorstel.',
  kop: true, aanTabel: true, regels: true, waarschuwing: true, volgnr: true,
  velden: [{ key: 'nummer', label: 'Referentie' }, { key: 'datum', label: 'Datum', type: 'date' }, { key: 'contact', label: 'Vertegenwoordigd door (naam en functie)' },
    { key: 'adres_klant', label: 'Adres klant' }, { key: 'kvk_klant', label: 'KvK-nummer klant' }, { key: 'start', label: 'Verwachte go-live', type: 'date' },
    { key: 'looptijd', label: 'Eerste looptijd (maanden)' }, { key: 'verlenging', label: 'Verlenging (maanden)' }, { key: 'opzeg', label: 'Opzegtermijn (maanden)' },
    { key: 'betaal_dagen', label: 'Betaaltermijn (dagen)' }, { key: 'plaats', label: 'Plaats' }, { key: 'btw', label: 'Btw (%)' }],
  verplicht: ['datum', 'contact', 'adres_klant', 'looptijd', 'opzeg', 'betaal_dagen', 'btw'],
  standaard: (nr) => ({ nummer: nr, datum: vandaag(), contact: '', adres_klant: '', kvk_klant: '', start: '', looptijd: '36', verlenging: '12', opzeg: '3', betaal_dagen: '14', plaats: 'Haarlem', btw: '21' }),
  tpl: (taal) => ({
    titel: taal === 'en' ? 'Agreement for the development and use of the platform' : 'Overeenkomst voor het bouwen en gebruiken van het platform',
    artikelen: [
      A('Partijen', '{{bedrijfsnaam}} (B.V. in oprichting), hierna "Intivo", en {{klant}}, gevestigd aan {{adres_klant}}, KvK-nummer {{kvk_klant}}, vertegenwoordigd door {{contact}}, hierna "de Klant".',
        'Parties', '{{bedrijfsnaam}} (B.V. in formation), hereinafter "Intivo", and {{klant}}, located at {{adres_klant}}, chamber of commerce number {{kvk_klant}}, represented by {{contact}}, hereinafter "the Client".'),
      A('Achtergrond', 'Intivo heeft het prijsvoorstel "{{voorstel}}" ({{voorstel_datum}}) uitgebracht{{offerte_ref}}. De Klant kiest voor **{{optie}}**. In deze overeenkomst leggen partijen vast wat Intivo bouwt, oplevert en onderhoudt, en onder welke voorwaarden.',
        'Background', 'Intivo has issued the price proposal "{{voorstel}}" ({{voorstel_datum}}){{offerte_ref}}. The Client chooses **{{optie}}**. In this agreement the parties lay down what Intivo builds, delivers and maintains, and on which terms.'),
      A('Wat Intivo levert', '{{optie_tekst}}\n\nWensen buiten deze omschrijving spreken partijen schriftelijk af; Intivo prijst die vooraf apart.',
        'Scope', '{{optie_tekst}}\n\nWishes outside this scope are agreed in writing; Intivo prices them separately in advance.'),
      A('Planning, oplevering en acceptatie', 'Intivo bouwt het platform in fasen volgens een planning die partijen samen vaststellen. Na elke fase test de Klant binnen 10 werkdagen en meldt hij gebreken schriftelijk. Intivo herstelt die zonder extra kosten. Een fase is geaccepteerd als de Klant binnen die termijn geen gebreken meldt of het platform in gebruik neemt. De go-live is de dag waarop het platform in gebruik wordt genomen, verwacht op {{start}}.',
        'Planning, delivery and acceptance', 'Intivo builds the platform in phases according to a planning that the parties set together. After each phase the Client tests within 10 working days and reports defects in writing. Intivo fixes them at no extra cost. A phase is accepted when the Client reports no defects within that period or starts using the platform. Go-live is the day the platform is taken into use, expected on {{start}}.'),
      A('Prijs en betaling', 'Alle bedragen zijn exclusief btw. {{betaal_tekst}} De maandkosten worden per maand vooraf gefactureerd vanaf de go-live. Facturen zijn te betalen binnen {{betaal_dagen}} dagen na factuurdatum. Intivo mag de maandkosten één keer per jaar aanpassen met ten hoogste de stijging van de consumentenprijsindex (CPI) en meldt dat minimaal 2 maanden vooraf.',
        'Price and payment', 'All amounts are exclusive of VAT. {{betaal_tekst}} The platform fee is invoiced monthly in advance from go-live. Invoices are payable within {{betaal_dagen}} days of the invoice date. Intivo may adjust the platform fee once a year by no more than the increase of the consumer price index (CPI), and announces this at least 2 months in advance.', 'prijs'),
      A('Eigendom en gegevens', 'De server en de software die specifiek voor de Klant zijn gebouwd, worden eigendom van de Klant zodra het eenmalige bedrag volledig is betaald. Intivo houdt de rechten op haar algemene onderdelen, hulpmiddelen en kennis en geeft de Klant een blijvend, niet-exclusief recht om die als onderdeel van het platform te gebruiken. De gegevens van de Klant blijven altijd van de Klant.',
        'Ownership and data', 'The server and the software built specifically for the Client become the property of the Client once the one-time price has been paid in full. Intivo keeps the rights to its general components, tools and know-how, and grants the Client a perpetual, non-exclusive right to use them as part of the platform. The Client\'s data always remains the Client\'s.'),
      A('Onderhoud, ondersteuning en beveiliging', 'Voor de maandkosten beheert en onderhoudt Intivo de software en de serveromgeving, traint en verbetert zij de AI-functies en zorgt zij voor beveiliging, updates, monitoring, back-ups en ondersteuning. Fouten in de software herstelt Intivo kosteloos. Nieuwe wensen en wijzigingen worden apart afgesproken en geprijsd.',
        'Maintenance, support and security', 'For the platform fee, Intivo manages and maintains the software and the server environment, trains and improves the AI functions, and takes care of security, updates, monitoring, back-ups and support. Intivo fixes errors in the software free of charge. New wishes and changes are agreed and priced separately.'),
      A('Persoonsgegevens (AVG)', 'De Klant is verwerkingsverantwoordelijke en Intivo verwerker. Voor de go-live sluiten partijen een verwerkersovereenkomst. De gegevens worden opgeslagen en verwerkt binnen de Europese Unie. Toegang is beperkt per rol en wijzigingen worden vastgelegd in een logboek.',
        'Personal data (GDPR)', 'The Client is the controller and Intivo the processor. Before go-live the parties sign a data processing agreement. Data is stored and processed within the European Union. Access is limited per role and changes are recorded in a log.'),
      A('Geheimhouding', 'Partijen houden vertrouwelijke informatie van de ander geheim, ook na het einde van deze overeenkomst, en gebruiken die alleen voor de uitvoering ervan.',
        'Confidentiality', 'The parties keep the other party\'s confidential information secret, also after this agreement ends, and use it only to carry out this agreement.'),
      A('Aansprakelijkheid', 'De aansprakelijkheid van Intivo is per gebeurtenis beperkt tot het bedrag dat haar verzekering in dat geval uitkeert. Keert de verzekering niet uit, dan is de aansprakelijkheid beperkt tot de vergoedingen die de Klant in de 12 maanden voor de gebeurtenis heeft betaald. Intivo is niet aansprakelijk voor indirecte schade, zoals gevolgschade en gederfde winst, behalve bij opzet of bewuste roekeloosheid.',
        'Liability', 'Intivo\'s liability per event is limited to the amount its insurance pays out in that case. If the insurance does not pay out, liability is limited to the fees the Client paid in the 12 months before the event. Intivo is not liable for indirect damage, such as consequential loss and loss of profit, except in the case of intent or deliberate recklessness.'),
      A('Duur en beëindiging', 'Deze overeenkomst gaat in bij ondertekening. De maandkosten hebben een eerste looptijd van {{looptijd}} maanden vanaf de go-live. Daarna wordt de overeenkomst stilzwijgend verlengd met {{verlenging}} maanden per keer, tenzij een partij schriftelijk opzegt uiterlijk {{opzeg}} maanden voor het einde van de lopende periode. Tijdens de eerste looptijd kan de overeenkomst niet tussentijds worden opgezegd, behalve bij een ernstige tekortkoming die niet binnen 30 dagen na een schriftelijke ingebrekestelling is hersteld. Bij het einde draagt Intivo alle gegevens en, voor zover van toepassing, de server en de software over aan de Klant of aan een partij die de Klant aanwijst.',
        'Term and termination', 'This agreement takes effect on signing. The platform fee has an initial term of {{looptijd}} months from go-live. After that, the agreement renews automatically for {{verlenging}} months at a time, unless either party terminates it in writing at least {{opzeg}} months before the end of the current term. During the initial term the agreement cannot be terminated early, except in the case of a serious breach that is not remedied within 30 days after written notice. At the end, Intivo transfers all data and, where applicable, the server and the software to the Client or to a party the Client designates.'),
      RECHT],
    regels: [] }),
};
Object.assign(SOORTEN.nda, { groep: 'Overeenkomsten', waarschuwing: true });
Object.assign(SOORTEN.vrij, { groep: 'Brieven en overig' });
Object.assign(SOORTEN, require('./docs-sjablonen')({ A, vandaag, AVG, RECHT }));
const GROEPEN = ['Financieel', 'Offertes en opdrachten', 'Overeenkomsten', 'Voorwaarden', 'Brieven en overig'];
// volgorde waarin de sjablonen in de bibliotheek staan
const VOLGORDE = ['factuur', 'creditnota', 'herinnering', 'offerte', 'opdrachtbevestiging', 'overeenkomst', 'samenwerking', 'verwerkers', 'nda', 'voorwaarden', 'brief', 'vrij', 'rcassa', 'platform'];
const TEKENEN = (soort) => !SOORTEN[soort] || SOORTEN[soort].tekenen !== false; // alleen facturen, brieven en voorwaarden worden niet getekend

// Bedrijfsgegevens: één plek in het platform (instellingen). Elk document neemt bij het maken een kopie, zodat een definitief document niet meer verandert.
const BEDRIJF_VELDEN = [
  { key: 'naam', label: 'Bedrijfsnaam', standaard: 'Intivo', hint: 'Nu Intivo; na de oprichting Intivo B.V.', nodig: true },
  { key: 'adres', label: 'Straat en huisnummer', nodig: true },
  { key: 'plaats', label: 'Postcode en plaats', nodig: true },
  { key: 'kvk', label: 'KvK-nummer', hint: 'Acht cijfers', nodig: true },
  { key: 'btw', label: 'Btw-nummer', hint: 'Bijvoorbeeld NL000000000B01', nodig: true },
  { key: 'iban', label: 'IBAN', nodig: true },
  { key: 'email', label: 'E-mailadres', standaard: 'info@intivo.nl' },
  { key: 'tel', label: 'Telefoonnummer' },
  { key: 'web', label: 'Website', standaard: 'intivo.nl' },
];
const bedrijfLeeg = () => Object.fromEntries(BEDRIJF_VELDEN.map((x) => [x.key, x.standaard || '']));
// Wat ontbreekt: standaard de velden die een factuur nodig heeft (nodig), of alleen de genoemde sleutels
const bedrijfMissend = (b, keys) => BEDRIJF_VELDEN.filter((x) => (keys ? keys.includes(x.key) : x.nodig) && !String((b || {})[x.key] || '').trim()).map((x) => x.label);
const ibanMooi = (i) => String(i || '').replace(/\s/g, '').replace(/(.{4})/g, '$1 ').trim();
// IBAN controleren (modulo 97); leeg is toegestaan
function ibanGeldig(i) {
  const s = String(i || '').replace(/\s/g, '').toUpperCase();
  if (!s) return true;
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(s)) return false;
  let rest = 0;
  for (const ch of s.slice(4) + s.slice(0, 4)) rest = (rest * (/\d/.test(ch) ? 10 : 100) + (/\d/.test(ch) ? Number(ch) : ch.charCodeAt(0) - 55)) % 97;
  return rest === 1;
}

// Facturen: bedragen per regel exclusief btw, btw per tarief over het totaal van dat tarief (op de cent)
const FACT_BTW = [{ code: '21', label: '21%', pct: 21 }, { code: '9', label: '9%', pct: 9 }, { code: '0', label: '0%', pct: 0 }, { code: 'vrij', label: 'Vrijgesteld', pct: 0 }, { code: 'verlegd', label: 'Btw verlegd', pct: 0 }];
const rondBtw = (excl, pct) => { const s = excl < 0 ? -1 : 1, a = Math.abs(excl); return s * Math.floor((2 * a * pct + 100) / 200); };
function factuurTotalen(data) {
  const per = {}, regels = (data.regels || []).map((r) => {
    const n = getal(r.aantal), p = Math.round(getal(r.prijs) * 100), e = Math.round(n * p), code = FACT_BTW.some((x) => x.code === r.btw) ? r.btw : '21';
    (per[code] ||= { excl: 0, btw: 0 }).excl += e;
    return { ...r, btw: code, excl: e, prijsCent: p };
  });
  let excl = 0, btw = 0;
  for (const [c, x] of Object.entries(per)) { x.btw = rondBtw(x.excl, FACT_BTW.find((t) => t.code === c).pct); excl += x.excl; btw += x.btw; }
  return { regels, per, excl, btw, incl: excl + btw };
}
const plusDagen = (iso, n) => { if (!geldig(iso)) return ''; const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + (parseInt(n, 10) || 0)); return d.toISOString().slice(0, 10); };
const geldig = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s));

// Nieuw document met de standaardopzet in de gekozen taal
function maak(soort, taal, klant, nr, bedrijf) {
  const S = SOORTEN[soort], tl = taal === 'en' ? 'en' : 'nl', tp = S.tpl(tl);
  return { taal: tl, titel: tp.titel, klant: klant || '', email: '', velden: S.standaard(nr), artikelen: tp.artikelen.map((a) => ({ t: a.t[tl], x: a.x[tl], type: a.type })), regels: tp.regels, bedrijf: bedrijf || bedrijfLeeg() };
}

const TEKST = {
  nl: { aan: 'Aan', van: 'Van', datum: 'Datum', nummer: 'Nummer', geldigTot: 'Geldig tot', omschr: 'Omschrijving', aantal: 'Aantal', eenheid: 'Eenheid', prijs: 'Prijs', totaal: 'Totaal', eenmalig: 'Eenmalig', maandelijks: 'Per maand', variabel: 'Op basis van verbruik', excl: 'Totaal excl. btw', btw: 'Btw', incl: 'Totaal incl. btw', ta: 't.a.v.', akkoord: 'Voor akkoord', concept: 'Concept', definitief: 'Definitief', ter: 'Ter ondertekening', ondertekend: 'Ondertekend', op: 'op', loc: 'nl-NL', dl: 'nl-NL',
    factuurnr: 'Factuurnummer', factuurdatum: 'Factuurdatum', vervaldatum: 'Vervaldatum', ref: 'Uw referentie', onzeRef: 'Onze referentie', betreft: 'Betreft factuur', kvk: 'KvK', btwnr: 'Btw-nr.', btwKlant: 'Btw-nr. klant', iban: 'IBAN', prijsExcl: 'Prijs excl. btw', totExcl: 'Totaal excl. btw', btwOver: 'Btw {p} over', totIncl: 'Totaal incl. btw', creditIncl: 'Totaal te crediteren incl. btw', creditnr: 'Creditnummer', verlegd: 'Btw verlegd naar de afnemer.', vrij: 'Vrijgesteld van btw.', tarief: { 21: '21%', 9: '9%', 0: '0%', vrij: 'Vrijgesteld', verlegd: 'Verlegd' } },
  en: { aan: 'To', van: 'From', datum: 'Date', nummer: 'Number', geldigTot: 'Valid until', omschr: 'Description', aantal: 'Qty', eenheid: 'Unit', prijs: 'Price', totaal: 'Total', eenmalig: 'One-time', maandelijks: 'Per month', variabel: 'Based on usage', excl: 'Total excl. VAT', btw: 'VAT', incl: 'Total incl. VAT', ta: 'attn.', akkoord: 'Agreed', concept: 'Draft', definitief: 'Final', ter: 'For signature', ondertekend: 'Signed', op: 'on', loc: 'en-GB', dl: 'en-GB',
    factuurnr: 'Invoice number', factuurdatum: 'Invoice date', vervaldatum: 'Due date', ref: 'Your reference', onzeRef: 'Our reference', betreft: 'Regarding invoice', kvk: 'CoC', btwnr: 'VAT no.', btwKlant: 'Client VAT no.', iban: 'IBAN', prijsExcl: 'Price excl. VAT', totExcl: 'Total excl. VAT', btwOver: 'VAT {p} on', totIncl: 'Total incl. VAT', creditIncl: 'Total to be credited incl. VAT', creditnr: 'Credit note number', verlegd: 'VAT reverse charged to the customer.', vrij: 'Exempt from VAT.', tarief: { 21: '21%', 9: '9%', 0: '0%', vrij: 'Exempt', verlegd: 'Reverse charge' } },
};
const datumTekst = (iso, taal) => (geldig(iso) ? new Date(iso + 'T12:00:00Z').toLocaleDateString(TEKST[taal].dl, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '');
const getal = (s) => { const x = String(s ?? '').replace(/\s|€/g, ''); if (!x) return 0; const n = Number(/,/.test(x) ? x.replace(/\./g, '').replace(',', '.') : x); return Number.isFinite(n) ? n : 0; };
const geld = (n, taal) => '€ ' + Number(n).toLocaleString(TEKST[taal].loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function totalen(data) {
  const pct = getal(data.velden.btw) || 0, som = (soort) => (data.regels || []).filter((r) => r.soort === soort).reduce((s, r) => s + getal(r.aantal) * getal(r.prijs), 0);
  const een = som('eenmalig'), mnd = som('maandelijks');
  return { pct, een, eenBtw: een * pct / 100, eenIncl: een * (1 + pct / 100), mnd, mndBtw: mnd * pct / 100, mndIncl: mnd * (1 + pct / 100) };
}

function geldigTot(v) { if (!geldig(v.datum)) return ''; const d = new Date(v.datum + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + (parseInt(v.geldig_dagen, 10) || 30)); return d.toISOString().slice(0, 10); }

// tekst met **vet**, bullets (- ) en {{velden}} omzetten naar html. Met spatie (brieven) geeft een lege regel witruimte.
function blok(tekst, ctx, spatie, velden) {
  const vul = (s) => esc(s).replace(/\{\{(\w+)\}\}/g, (m, k) => { const w = ctx(k); return `<span class="veld"${velden && velden.has(k) ? ` data-e="${k}"` : ''}>${esc(w || '…')}</span>`; }).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
  let uit = '', lijst = false, leegRij = false;
  for (const regel of String(tekst || '').split('\n')) {
    const t = regel.trim();
    if (t.startsWith('- ')) { if (!lijst) { uit += '<ul>'; lijst = true; } uit += `<li>${vul(t.slice(2))}</li>`; leegRij = false; continue; }
    if (lijst) { uit += '</ul>'; lijst = false; }
    if (t) { uit += `<p>${vul(t)}</p>`; leegRij = false; }
    else if (spatie && uit && !leegRij) { uit += '<p class="gap"></p>'; leegRij = true; }
  }
  return uit + (lijst ? '</ul>' : '');
}

// Briefhoofd met logo en bedrijfsgegevens (alleen wat is ingevuld)
function kopHtml(b, T) {
  const r = [b.naam && `<b>${esc(b.naam)}</b>`, b.adres && esc(b.adres), b.plaats && esc(b.plaats), b.email && esc(b.email), b.tel && esc(b.tel), b.web && esc(b.web)].filter(Boolean);
  void T;
  return `<div class="kopp"><img class="logo" src="/public/woordmerk-donker.png" alt="${esc(b.naam || 'Intivo')}"><div class="kopp-r">${r.join('<br>')}</div></div>`;
}
function voetHtml(b, T) {
  const r = [b.kvk && `${T.kvk} ${esc(b.kvk)}`, b.btw && `${T.btwnr} ${esc(b.btw)}`, b.iban && `${T.iban} ${esc(ibanMooi(b.iban))}`].filter(Boolean);
  return r.length ? `<div class="voetkaart">${r.join(' · ')}</div>` : '';
}

function factuurTabel(data, S, d, T, taal) {
  const ft = factuurTotalen(data), credit = d.soort === 'creditnota';
  const rij = ft.regels.map((r) => `<tr><td>${esc(r.o).replace(/\n/g, '<br>')}</td><td class="r">${esc(r.aantal)}${r.eenheid ? ' ' + esc(r.eenheid) : ''}</td><td class="r">${geld(r.prijsCent / 100, taal)}</td><td>${T.tarief[r.btw]}</td><td class="r">${geld(r.excl / 100, taal)}</td></tr>`).join('');
  let h = `<table class="prijs"><thead><tr><th>${T.omschr}</th><th class="r">${T.aantal}</th><th class="r">${T.prijsExcl}</th><th>${T.btw}</th><th class="r">${T.totExcl}</th></tr></thead><tbody>${rij}</tbody></table>`;
  const tot = [`<tr><th colspan="4" class="r">${T.totExcl}</th><td class="r">${geld(ft.excl / 100, taal)}</td></tr>`];
  for (const x of FACT_BTW) if (ft.per[x.code] && (x.pct || x.code === '0')) tot.push(`<tr><th colspan="4" class="r">${T.btwOver.replace('{p}', x.label)} ${geld(ft.per[x.code].excl / 100, taal)}</th><td class="r">${geld(ft.per[x.code].btw / 100, taal)}</td></tr>`);
  tot.push(`<tr><th colspan="4" class="r">${credit ? T.creditIncl : T.totIncl}</th><td class="r"><b>${geld(ft.incl / 100, taal)}</b></td></tr>`);
  h += `<table class="prijs totalen"><tbody>${tot.join('')}</tbody></table>`;
  if (ft.per.verlegd) h += `<p class="noot">${T.verlegd}${(data.velden || {}).klant_btw ? ' ' + T.btwKlant + ': ' + esc(data.velden.klant_btw) + '.' : ''}</p>`;
  if (ft.per.vrij) h += `<p class="noot">${T.vrij}</p>`;
  return h;
}

// Het document als pagina. hand: { menno, cj, klant } met { png, tijd, naam }.
// bewerk: onderdelen krijgen data-e="<veldnaam>" zodat je ze in het platform direct in het document kunt aanpassen.
function rendeer(d, data, hand = {}, { bewerk = false } = {}) {
  const taal = data.taal === 'en' ? 'en' : 'nl', T = TEKST[taal], S = SOORTEN[d.soort], v = data.velden || {}, b = data.bedrijf || {};
  const datumKeys = S.velden.filter((x) => x.type === 'date').map((x) => x.key);
  const bedrijfAlias = { bedrijfsnaam: b.naam, bedrijf_adres: [b.adres, b.plaats].filter(Boolean).join(', '), kvk: b.kvk, btwnr: b.btw, iban: ibanMooi(b.iban), bedrijf_email: b.email, bedrijf_tel: b.tel };
  const ft = S.factuur ? factuurTotalen(data) : null;
  const eVelden = bewerk ? new Set([...S.velden.map((x) => x.key), 'klant']) : null;
  const e = (k) => (bewerk ? ` data-e="${k}"` : ''), es = (k, html) => (bewerk ? `<span data-e="${k}">${html}</span>` : html);
  const ctx = (k) => (k === 'klant' ? data.klant : k === 'geldig_tot' ? datumTekst(geldigTot(v), taal) : k === 'vervaldatum' && S.factuur ? datumTekst(plusDagen(v.datum, v.betaal_dagen), taal) : k === 'aanhef' ? v.contact || data.klant : k === 'totaal' && ft ? geld(ft.incl / 100, taal) : k in bedrijfAlias ? bedrijfAlias[k] : datumKeys.includes(k) ? datumTekst(v[k], taal) : v[k]);
  const intivo = hand.menno || hand.cj, klant = hand.klant, tot = totalen(data), tekenen = S.tekenen !== false;
  const status = intivo && klant ? T.ondertekend : d.status === 'verstuurd' ? T.ter : d.status === 'definitief' ? T.definitief : T.concept;
  let h = '';
  const adres = () => `<div class="adresblok"><b>${esc(data.klant || '…')}</b>${v.contact ? '<br>' + T.ta + ' ' + esc(v.contact) : ''}${v.klant_adres ? '<br>' + esc(v.klant_adres) : ''}${v.klant_plaats ? '<br>' + esc(v.klant_plaats) : ''}${v.klant_btw && S.factuur ? '<br>' + T.btwKlant + ' ' + esc(v.klant_btw) : ''}</div>`;
  const meta = (rijen) => `<table class="meta"><tbody>${rijen.filter(Boolean).map(([k, w]) => `<tr><th>${k}</th><td>${w}</td></tr>`).join('')}</tbody></table>`;
  if (S.layout === 'factuur') {
    const credit = d.soort === 'creditnota';
    h += `${kopHtml(b, T)}<h1>${esc(data.titel)}</h1>${d.status === 'concept' ? `<p class="sub">${T.concept}</p>` : ''}<div class="tweekol">${adres()}${meta([[credit ? T.creditnr : T.factuurnr, esc(v.nummer || '…')], [credit ? T.datum : T.factuurdatum, esc(datumTekst(v.datum, taal))], credit ? [T.betreft, esc(v.factuur_nr || '…')] : [T.vervaldatum, esc(datumTekst(plusDagen(v.datum, v.betaal_dagen), taal))], v.referentie && [T.ref, esc(v.referentie)]])}</div>`;
  } else if (S.layout === 'brief') {
    h += `${kopHtml(b, T)}${adres()}<p class="datumregel">${esc([v.plaats, datumTekst(v.datum, taal)].filter(Boolean).join(', '))}</p>${v.uw_ref || v.onze_ref ? `<p class="refs">${[v.uw_ref && T.ref + ': ' + esc(v.uw_ref), v.onze_ref && T.onzeRef + ': ' + esc(v.onze_ref)].filter(Boolean).join(' · ')}</p>` : ''}<p class="onderwerp"><b>${esc(v.onderwerp || data.titel)}</b></p>`;
  } else {
    if (S.kop) h += kopHtml(b, T);
    h += `<h1${e('titel')}>${esc(data.titel)}</h1><p class="sub">${esc(status)}${v.nummer ? ' · ' + T.nummer + ' ' + es('nummer', esc(v.nummer)) : ''} · ${es('datum', esc(datumTekst(v.datum, taal)))}${d.soort === 'offerte' ? ' · ' + T.geldigTot + ' ' + es('geldig_dagen', esc(datumTekst(geldigTot(v), taal))) : ''}</p>`;
    if (d.soort === 'offerte') h += `<table class="aan"><tbody><tr><th>${T.aan}</th><td><b${e('klant')}>${esc(data.klant || '…')}</b>${v.contact || bewerk ? '<br>' + T.ta + ' ' + es('contact', esc(v.contact || '…')) : ''}</td><th>${T.van}</th><td><b>Intivo</b><br>info@intivo.nl</td></tr></tbody></table>`;
    else if (S.aanTabel) h += `<table class="aan"><tbody><tr><th>${T.aan}</th><td><b>${esc(data.klant || '…')}</b>${v.contact ? '<br>' + T.ta + ' ' + esc(v.contact) : ''}</td><th>${T.van}</th><td><b>${esc(b.naam || 'Intivo')}</b>${b.email ? '<br>' + esc(b.email) : ''}</td></tr></tbody></table>`;
  }
  let nr = 0;
  (data.artikelen || []).forEach((a, i) => {
    if (S.kop) {
      if (!String(a.x || '').trim() && a.type !== 'prijs' && !bewerk) return;
      if (a.t && a.type !== 'los') h += `<h3>${S.nummeren === false ? '' : ++nr + '. '}${es(`a${i}_t`, esc(a.t))}</h3>`;
    } else h += `<h3>${a.type === 'los' ? '' : ++nr + '. '}${es(`a${i}_t`, esc(a.t))}</h3>`;
    h += bewerk ? `<div data-e="a${i}_x" class="eblok">${blok(a.x, ctx, S.layout === 'brief', eVelden) || '<p class="eleeg">Klik om tekst toe te voegen</p>'}</div>` : blok(a.x, ctx, S.layout === 'brief');
    if (a.type === 'prijs') {
      if (S.factuur) h += factuurTabel(data, S, d, T, taal);
      else {
        const rij = (data.regels || []).map((r, i) => { const som = getal(r.aantal) * getal(r.prijs), vari = r.soort === 'variabel'; return `<tr><td>${es(`r${i}_o`, esc(r.o).replace(/\n/g, '<br>'))}<br><small${e(`r${i}_s`)}>${T[r.soort] || ''}</small></td><td class="r"${e(`r${i}_n`)}>${esc(r.aantal)}</td><td${e(`r${i}_e`)}>${esc(r.eenheid)}</td><td class="r"${e(`r${i}_p`)}>${vari && !getal(r.prijs) ? '–' : geld(getal(r.prijs), taal)}</td><td class="r">${vari ? '–' : geld(som, taal)}</td></tr>`; }).join('');
        h += `<table class="prijs"><thead><tr><th>${T.omschr}</th><th class="r">${T.aantal}</th><th>${T.eenheid}</th><th class="r">${T.prijs}</th><th class="r">${T.totaal}</th></tr></thead><tbody>${rij}</tbody></table>`;
        const blokTot = (titel, ex, bt, inc) => `<tr><th colspan="2">${titel}</th><th class="r">${T.excl}</th><th class="r">${T.btw} ${tot.pct}%</th><th class="r">${T.incl}</th></tr><tr><td colspan="2"></td><td class="r">${geld(ex, taal)}</td><td class="r">${geld(bt, taal)}</td><td class="r"><b>${geld(inc, taal)}</b></td></tr>`;
        h += `<table class="prijs totalen"><tbody>${blokTot(T.eenmalig, tot.een, tot.eenBtw, tot.eenIncl)}${blokTot(T.maandelijks, tot.mnd, tot.mndBtw, tot.mndIncl)}</tbody></table>`;
      }
    }
  });
  const regelHand = (x, naam) => `<div><small>${naam}</small>${x ? `<img class="hand" src="${esc(x.png)}" alt=""><small>${esc(x.naam)}${x.tijd ? ' · ' + esc(new Date(x.tijd).toLocaleDateString(TEKST[taal].dl, { timeZone: 'Europe/Amsterdam' })) : ''}</small>` : '<div style="height:52px"></div><small>&nbsp;</small>'}</div>`;
  if (tekenen) h += `<h3>${T.akkoord}</h3><div class="sigdoc">${regelHand(intivo, S.kop && b.naam ? b.naam : 'Intivo')}${regelHand(klant, data.klant || '…')}</div>`;
  if (S.kop) h += voetHtml(b, T);
  // controlecijfer: de inhoud zonder handtekeningen
  const inhoud = JSON.stringify({ taal, titel: data.titel, klant: data.klant, velden: v, artikelen: (data.artikelen || []).map((a) => [a.t, a.x, a.type]), regels: (data.regels || []).map((r) => (S.factuur ? [r.o, r.aantal, r.eenheid, r.prijs, r.soort, r.btw] : [r.o, r.aantal, r.eenheid, r.prijs, r.soort])), bedrijf: S.kop ? b : undefined });
  return { html: h, hash: crypto.createHash('sha256').update(inhoud).digest('hex'), totalen: tot, factuur: ft };
}

// Wat nog ingevuld moet worden voordat er ondertekend of verstuurd kan worden
function leeg(d, data) {
  const S = SOORTEN[d.soort], uit = [];
  if (!String(data.klant || '').trim()) uit.push('Klant');
  for (const k of S.verplicht) if (!String((data.velden || {})[k] || '').trim()) uit.push(S.velden.find((x) => x.key === k).label);
  if (S.regels) {
    const regels = data.regels || [];
    if (!regels.length) uit.push('Prijsregels');
    for (const r of regels) if (r.soort !== 'variabel' && !getal(r.prijs)) uit.push('Prijs bij "' + r.o.slice(0, 40) + '"');
  }
  return uit;
}

module.exports = { SOORTEN, GROEPEN, VOLGORDE, WAARSCHUWING, TEKENEN, BEDRIJF_VELDEN, bedrijfLeeg, bedrijfMissend, ibanGeldig, ibanMooi, FACT_BTW, factuurTotalen, plusDagen, maak, rendeer, leeg, totalen, getal, geldigTot, datumTekst, vandaag, esc };
