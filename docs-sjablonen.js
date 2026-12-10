'use strict';
// Sjablonen voor zakelijke papieren in het Documenten-onderdeel: facturen, brieven, overeenkomsten en voorwaarden.
// Alle teksten zijn concepten (NL en EN) zonder bedragen, nummers of persoonsgegevens: bedrijfsgegevens komen uit de instellingen, klantgegevens worden per document ingevuld.
// Tekst tussen [vierkante haken] is een aanwijzing die je vervangt of weghaalt.
module.exports = ({ A, vandaag, AVG, RECHT }) => {
  const datum = { key: 'datum', label: 'Datum', type: 'date' };
  const klantVelden = [{ key: 'contact', label: 'Contactpersoon klant (t.a.v.)' }, { key: 'klant_adres', label: 'Adres klant' }, { key: 'klant_plaats', label: 'Postcode en plaats klant' }];
  const klantStd = { contact: '', klant_adres: '', klant_plaats: '' };
  const vorigeRegel = (nl, en, taal) => (taal === 'en' ? en : nl);

  return {
    factuur: {
      label: 'Factuur', groep: 'Financieel', layout: 'factuur', kop: true, nummeren: false, factuur: true, regels: true, volgnr: true, bedrijfNodig: true, tekenen: false,
      uitleg: 'Factuur met regels, btw per tarief (21%, 9%, 0%, vrijgesteld of verlegd), betaaltermijn en jaarnummering. Daarna te boeken als inkomst.',
      velden: [{ key: 'nummer', label: 'Factuurnummer' }, datum, { key: 'betaal_dagen', label: 'Betaaltermijn (dagen)' }, { key: 'referentie', label: 'Referentie of ordernummer klant' }, ...klantVelden, { key: 'klant_btw', label: 'Btw-nummer klant (optioneel)' }],
      verplicht: ['nummer', 'datum', 'betaal_dagen', 'klant_adres', 'klant_plaats'],
      standaard: (nr) => ({ nummer: nr, datum: vandaag(), betaal_dagen: '14', referentie: '', ...klantStd, klant_btw: '' }),
      tpl: (taal) => ({
        titel: taal === 'en' ? 'Invoice' : 'Factuur',
        artikelen: [
          A('', '', '', '', 'prijs'),
          A('Betaling', 'Wij verzoeken u het totaalbedrag uiterlijk {{vervaldatum}} ({{betaal_dagen}} dagen na factuurdatum) over te maken op {{iban}} t.n.v. {{bedrijfsnaam}}, onder vermelding van factuurnummer {{nummer}}.', 'Payment', 'Please transfer the total amount no later than {{vervaldatum}} ({{betaal_dagen}} days after the invoice date) to {{iban}} in the name of {{bedrijfsnaam}}, quoting invoice number {{nummer}}.')],
        regels: [{ o: '', aantal: '1', eenheid: '', prijs: '', soort: 'eenmalig', btw: '21' }],
      }),
    },
    creditnota: {
      label: 'Creditnota', groep: 'Financieel', layout: 'factuur', kop: true, nummeren: false, factuur: true, regels: true, volgnr: true, bedrijfNodig: true, tekenen: false,
      uitleg: 'Creditnota bij een eerdere factuur, met regels en btw per tarief. Wordt in de boekhouding als negatieve inkomst geboekt.',
      velden: [{ key: 'nummer', label: 'Creditnotanummer' }, datum, { key: 'factuur_nr', label: 'Betreft factuurnummer' }, { key: 'betaal_dagen', label: 'Termijn (dagen, voor de tekst)' }, ...klantVelden, { key: 'klant_btw', label: 'Btw-nummer klant (optioneel)' }],
      verplicht: ['nummer', 'datum', 'factuur_nr', 'klant_adres', 'klant_plaats'],
      standaard: (nr) => ({ nummer: nr, datum: vandaag(), factuur_nr: '', betaal_dagen: '14', ...klantStd, klant_btw: '' }),
      tpl: (taal) => ({
        titel: taal === 'en' ? 'Credit note' : 'Creditnota',
        artikelen: [
          A('', '', '', '', 'prijs'),
          A('Toelichting', 'Deze creditnota betreft factuur {{factuur_nr}}.', 'Explanation', 'This credit note relates to invoice {{factuur_nr}}.')],
        regels: [{ o: '', aantal: '1', eenheid: '', prijs: '', soort: 'eenmalig', btw: '21' }],
      }),
    },
    herinnering: {
      label: 'Betalingsherinnering', groep: 'Financieel', layout: 'brief', kop: true, nummeren: false, volgnr: true, bedrijfNodig: true, tekenen: false,
      uitleg: 'Vriendelijke herinnering voor een openstaande factuur, als brief met jouw bedrijfsgegevens.',
      velden: [{ key: 'nummer', label: 'Herinnering nummer' }, datum, { key: 'factuur_nr', label: 'Factuurnummer' }, { key: 'factuur_datum', label: 'Factuurdatum', type: 'date' }, { key: 'vervaldatum', label: 'Vervaldatum', type: 'date' }, { key: 'bedrag', label: 'Openstaand bedrag (incl. btw)' }, { key: 'betaal_voor', label: 'Graag betalen uiterlijk', type: 'date' }, ...klantVelden],
      verplicht: ['datum', 'factuur_nr', 'factuur_datum', 'vervaldatum', 'bedrag', 'betaal_voor'],
      standaard: (nr) => ({ nummer: nr, datum: vandaag(), factuur_nr: '', factuur_datum: '', vervaldatum: '', bedrag: '', betaal_voor: '', ...klantStd }),
      tpl: (taal) => ({
        titel: taal === 'en' ? 'Payment reminder' : 'Betalingsherinnering',
        artikelen: [A('',
          'Beste {{aanhef}},\n\nIn onze administratie staat factuur {{factuur_nr}} van {{factuur_datum}} nog open. Het openstaande bedrag is {{bedrag}}. De betalingstermijn is verstreken op {{vervaldatum}}.\n\nWij verzoeken u het bedrag uiterlijk {{betaal_voor}} over te maken op {{iban}} t.n.v. {{bedrijfsnaam}}, onder vermelding van het factuurnummer.\n\nHeeft u al betaald? Dan kunt u deze herinnering als niet verzonden beschouwen. Heeft u vragen over de factuur? Neem dan contact met ons op via {{bedrijf_email}}.\n\nMet vriendelijke groet,\n\n{{bedrijfsnaam}}',
          '',
          'Dear {{aanhef}},\n\nOur records show that invoice {{factuur_nr}} dated {{factuur_datum}} is still unpaid. The outstanding amount is {{bedrag}}. The payment term expired on {{vervaldatum}}.\n\nWe kindly ask you to transfer the amount no later than {{betaal_voor}} to {{iban}} in the name of {{bedrijfsnaam}}, quoting the invoice number.\n\nIf you have already paid, please disregard this reminder. If you have questions about the invoice, please contact us at {{bedrijf_email}}.\n\nKind regards,\n\n{{bedrijfsnaam}}', 'los')],
        regels: [],
      }),
    },
    opdrachtbevestiging: {
      label: 'Opdrachtbevestiging', groep: 'Offertes en opdrachten', kop: true, aanTabel: true, regels: true, waarschuwing: true, volgnr: true,
      uitleg: 'Bevestiging van een opdracht na akkoord op de offerte, met werkzaamheden, planning en prijsregels. De klant tekent voor akkoord.',
      velden: [{ key: 'nummer', label: 'Referentie' }, datum, { key: 'offerte_nr', label: 'Offertenummer' }, { key: 'contact', label: 'Contactpersoon klant' }, { key: 'start', label: 'Startdatum', type: 'date' }, { key: 'betaal_dagen', label: 'Betaaltermijn (dagen)' }, { key: 'btw', label: 'Btw (%)' }],
      verplicht: ['datum', 'start', 'betaal_dagen', 'btw'],
      standaard: (nr) => ({ nummer: nr, datum: vandaag(), offerte_nr: '', contact: '', start: '', betaal_dagen: '14', btw: '21' }),
      tpl: (taal) => ({
        titel: taal === 'en' ? 'Order confirmation' : 'Opdrachtbevestiging',
        artikelen: [
          A('Opdracht', 'Wij ontvingen uw akkoord op onze offerte {{offerte_nr}}. Met dit document bevestigen wij de opdracht van {{klant}} aan {{bedrijfsnaam}} en de afspraken die daarbij horen.', 'Order', 'We received your approval of our quote {{offerte_nr}}. With this document we confirm the order from {{klant}} to {{bedrijfsnaam}} and the arrangements that come with it.'),
          A('Werkzaamheden', '- [Werkzaamheid 1]\n- [Werkzaamheid 2]', 'Scope of work', '- [Task 1]\n- [Task 2]'),
          A('Planning', 'De werkzaamheden starten op {{start}}. [Vul de planning aan.]', 'Planning', 'The work starts on {{start}}. [Complete the planning.]'),
          A('Tarieven en betaling', 'Alle bedragen zijn exclusief btw. Facturen zijn te betalen binnen {{betaal_dagen}} dagen na factuurdatum.', 'Rates and payment', 'All amounts exclude VAT. Invoices are payable within {{betaal_dagen}} days of the invoice date.', 'prijs'),
          A('Wijzigingen', 'Wijzigingen buiten deze opdracht worden vooraf met u besproken en apart bevestigd.', 'Changes', 'Changes outside this order are discussed with you in advance and confirmed separately.'),
          A('Voorwaarden', '[Verwijs hier naar de algemene voorwaarden die van toepassing zijn, of haal dit artikel weg.]', 'Terms', '[Refer here to the general terms that apply, or remove this article.]'),
          AVG,
          A('Akkoord', 'Door ondertekening bevestigt {{klant}} de opdracht en de afspraken hierboven.', 'Acceptance', 'By signing, {{klant}} confirms the order and the arrangements above.')],
        regels: [
          { o: taal === 'en' ? 'Work according to the order' : 'Werkzaamheden volgens opdracht', aantal: '1', eenheid: taal === 'en' ? 'one-time' : 'eenmalig', prijs: '', soort: 'eenmalig' },
          { o: taal === 'en' ? 'Subscription' : 'Abonnement', aantal: '1', eenheid: taal === 'en' ? 'month' : 'maand', prijs: '', soort: 'maandelijks' }],
      }),
    },
    samenwerking: {
      label: 'Samenwerkingsovereenkomst (partner)', groep: 'Overeenkomsten', kop: true, aanTabel: true, regels: false, waarschuwing: true, volgnr: true,
      uitleg: 'Afspraken met een partner of ander bedrijf over een samenwerking: doel, rollen, vergoeding, geheimhouding en duur. Niet voor de afspraken tussen de oprichters.',
      velden: [{ key: 'nummer', label: 'Referentie' }, datum, { key: 'start', label: 'Startdatum', type: 'date' }, { key: 'looptijd', label: 'Looptijd (maanden)' }, { key: 'opzeg', label: 'Opzegtermijn (maanden)' }, { key: 'plaats', label: 'Plaats' }, { key: 'contact', label: 'Contactpersoon partner' }, { key: 'verdeling', label: 'Afspraak over vergoeding en kosten' }],
      verplicht: ['datum', 'start', 'looptijd', 'opzeg', 'plaats', 'verdeling'],
      standaard: (nr) => ({ nummer: nr, datum: vandaag(), start: '', looptijd: '12', opzeg: '3', plaats: 'Haarlem', contact: '', verdeling: '' }),
      tpl: (taal) => ({
        titel: taal === 'en' ? 'Cooperation agreement' : 'Samenwerkingsovereenkomst',
        artikelen: [
          A('Partijen', '{{bedrijfsnaam}}, hierna "Intivo", en {{klant}}, vertegenwoordigd door {{contact}}, hierna "de Partner", spreken het volgende af.', 'Parties', '{{bedrijfsnaam}}, hereinafter "Intivo", and {{klant}}, represented by {{contact}}, hereinafter "the Partner", agree as follows.'),
          A('Doel van de samenwerking', 'Partijen werken samen om [omschrijf het doel]. Deze overeenkomst geldt alleen voor die samenwerking en niet voor andere activiteiten van partijen.', 'Purpose of the cooperation', 'The parties cooperate to [describe the purpose]. This agreement applies only to that cooperation and not to other activities of the parties.'),
          A('Rolverdeling', '- Intivo: [taken en verantwoordelijkheden]\n- De Partner: [taken en verantwoordelijkheden]\n\nPartijen blijven zelfstandig en zijn niet elkaars vertegenwoordiger, tenzij zij dat schriftelijk afspreken.', 'Roles', '- Intivo: [tasks and responsibilities]\n- The Partner: [tasks and responsibilities]\n\nThe parties remain independent and do not represent each other, unless they agree otherwise in writing.'),
          A('Vergoeding en kosten', 'Partijen spreken het volgende af over vergoedingen, kosten en de verdeling van opbrengsten: {{verdeling}}.', 'Fees and costs', 'The parties agree the following on fees, costs and the sharing of revenue: {{verdeling}}.'),
          A('Geheimhouding', 'Partijen houden vertrouwelijke informatie van de ander geheim en gebruiken die alleen voor deze samenwerking, ook na het einde van deze overeenkomst.', 'Confidentiality', 'The parties keep each other\'s confidential information secret and use it only for this cooperation, also after this agreement has ended.'),
          A('Intellectueel eigendom', 'Ieder behoudt de rechten op wat al bestond of zelfstandig wordt ontwikkeld. Afspraken over gezamenlijk ontwikkelde resultaten worden schriftelijk vastgelegd.', 'Intellectual property', 'Each party keeps the rights to what already existed or is developed independently. Arrangements about jointly developed results are recorded in writing.'),
          AVG,
          A('Duur en opzegging', 'Deze overeenkomst gaat in op {{start}} en loopt {{looptijd}} maanden. Daarna wordt zij stilzwijgend verlengd met dezelfde periode. Opzeggen kan schriftelijk met een termijn van {{opzeg}} maanden voor het einde van de looptijd.', 'Term and termination', 'This agreement starts on {{start}} and runs for {{looptijd}} months. It is then renewed tacitly for the same period. It can be terminated in writing with a notice period of {{opzeg}} months before the end of the term.'),
          A('Aansprakelijkheid', '[Leg hier de afspraken over aansprakelijkheid vast.]', 'Liability', '[Record the arrangements on liability here.]'),
          RECHT],
        regels: [],
      }),
    },
    verwerkers: {
      label: 'Verwerkersovereenkomst (AVG)', groep: 'Overeenkomsten', kop: true, aanTabel: true, regels: false, waarschuwing: true, volgnr: true,
      uitleg: 'Afspraken over persoonsgegevens als Intivo ze namens een klant verwerkt, volgens de AVG. De klant is verwerkingsverantwoordelijke, Intivo verwerker.',
      velden: [{ key: 'nummer', label: 'Referentie' }, datum, { key: 'start', label: 'Startdatum', type: 'date' }, { key: 'plaats', label: 'Plaats' }, { key: 'contact', label: 'Contactpersoon klant' }, { key: 'doel', label: 'Doel van de verwerking' }, { key: 'gegevens', label: 'Soorten persoonsgegevens' }, { key: 'betrokkenen', label: 'Categorieën betrokkenen' }, { key: 'subverwerkers', label: 'Subverwerkers (bijvoorbeeld hostingpartij, of "geen")' }, { key: 'meldtermijn', label: 'Melding datalek binnen (uren)' }, { key: 'bewaartermijn', label: 'Verwijderen of teruggeven na einde binnen (dagen)' }],
      verplicht: ['datum', 'start', 'plaats', 'doel', 'gegevens', 'betrokkenen', 'subverwerkers', 'meldtermijn', 'bewaartermijn'],
      standaard: (nr) => ({ nummer: nr, datum: vandaag(), start: '', plaats: 'Haarlem', contact: '', doel: '', gegevens: '', betrokkenen: '', subverwerkers: '', meldtermijn: '', bewaartermijn: '' }),
      tpl: (taal) => ({
        titel: taal === 'en' ? 'Data processing agreement' : 'Verwerkersovereenkomst',
        artikelen: [
          A('Partijen en rollen', '{{klant}}, vertegenwoordigd door {{contact}}, hierna "Verwerkingsverantwoordelijke", en {{bedrijfsnaam}}, hierna "Verwerker", sluiten deze verwerkersovereenkomst. De Verwerker verwerkt persoonsgegevens in opdracht van de Verwerkingsverantwoordelijke bij het leveren van de afgesproken diensten.', 'Parties and roles', '{{klant}}, represented by {{contact}}, hereinafter "Controller", and {{bedrijfsnaam}}, hereinafter "Processor", enter into this data processing agreement. The Processor processes personal data on behalf of the Controller while providing the agreed services.'),
          A('Onderwerp en doel', 'De Verwerker verwerkt alleen persoonsgegevens voor het volgende doel: {{doel}}.\n\nSoorten persoonsgegevens: {{gegevens}}.\n\nCategorieën betrokkenen: {{betrokkenen}}.', 'Subject and purpose', 'The Processor processes personal data only for the following purpose: {{doel}}.\n\nTypes of personal data: {{gegevens}}.\n\nCategories of data subjects: {{betrokkenen}}.'),
          A('Instructies', 'De Verwerker verwerkt persoonsgegevens alleen op basis van schriftelijke instructies van de Verwerkingsverantwoordelijke, ook bij doorgifte aan een land buiten de EER of een internationale organisatie, tenzij een wettelijke plicht anders vereist. De Verwerker meldt het als een instructie volgens hem in strijd is met de AVG.', 'Instructions', 'The Processor processes personal data only on documented instructions from the Controller, including regarding transfers to a country outside the EEA or an international organisation, unless required otherwise by law. The Processor informs the Controller if an instruction in its view infringes the GDPR.'),
          A('Vertrouwelijkheid', 'Personen die onder gezag van de Verwerker persoonsgegevens verwerken, zijn tot geheimhouding verplicht.', 'Confidentiality', 'Persons who process personal data under the authority of the Processor are bound to confidentiality.'),
          A('Beveiliging', 'De Verwerker neemt passende technische en organisatorische maatregelen om de persoonsgegevens te beveiligen, rekening houdend met de stand van de techniek en de risico\'s. Voorbeelden: toegang per rol, versleutelde verbindingen, een logboek en back-ups.', 'Security', 'The Processor takes appropriate technical and organisational measures to secure the personal data, taking into account the state of the art and the risks. Examples: role-based access, encrypted connections, a log and backups.'),
          A('Subverwerkers', 'De Verwerker schakelt alleen subverwerkers in met voorafgaande toestemming van de Verwerkingsverantwoordelijke. Op dit moment ingeschakeld: {{subverwerkers}}. De Verwerker legt dezelfde verplichtingen aan subverwerkers op en blijft verantwoordelijk voor hen.', 'Sub-processors', 'The Processor engages sub-processors only with prior permission from the Controller. Currently engaged: {{subverwerkers}}. The Processor imposes the same obligations on sub-processors and remains responsible for them.'),
          A('Rechten van betrokkenen', 'De Verwerker helpt de Verwerkingsverantwoordelijke, voor zover mogelijk, bij verzoeken van betrokkenen, zoals inzage, correctie en verwijdering. Verzoeken die bij de Verwerker binnenkomen worden zonder vertraging doorgestuurd.', 'Data subject rights', 'The Processor assists the Controller, where possible, with requests from data subjects, such as access, correction and deletion. Requests received by the Processor are forwarded without delay.'),
          A('Datalekken', 'De Verwerker meldt een inbreuk op de beveiliging van persoonsgegevens zonder onredelijke vertraging, en uiterlijk binnen {{meldtermijn}} uur nadat hij ervan op de hoogte is, aan de Verwerkingsverantwoordelijke en geeft daarbij de informatie die nodig is voor een melding aan de toezichthouder.', 'Data breaches', 'The Processor reports a personal data breach to the Controller without undue delay, and no later than {{meldtermijn}} hours after becoming aware of it, and provides the information needed for a notification to the supervisory authority.'),
          A('Aantonen en controle', 'De Verwerker stelt de informatie beschikbaar die nodig is om de naleving van deze overeenkomst aan te tonen en werkt mee aan audits van de Verwerkingsverantwoordelijke of een door hem aangewezen auditor.', 'Demonstrating compliance and audits', 'The Processor makes available the information needed to demonstrate compliance with this agreement and cooperates with audits by the Controller or an auditor appointed by the Controller.'),
          A('Duur en einde', 'Deze overeenkomst gaat in op {{start}} en loopt zolang de Verwerker persoonsgegevens verwerkt voor de Verwerkingsverantwoordelijke. Na het einde verwijdert of retourneert de Verwerker alle persoonsgegevens binnen {{bewaartermijn}} dagen, naar keuze van de Verwerkingsverantwoordelijke, tenzij bewaren wettelijk verplicht is.', 'Term and end', 'This agreement starts on {{start}} and lasts as long as the Processor processes personal data for the Controller. After the end, the Processor deletes or returns all personal data within {{bewaartermijn}} days, at the choice of the Controller, unless retention is required by law.'),
          A('Aansprakelijkheid', 'Voor aansprakelijkheid gelden de bepalingen van de overeenkomst waar deze verwerkersovereenkomst bij hoort.', 'Liability', 'Liability is governed by the provisions of the agreement to which this data processing agreement belongs.'),
          RECHT],
        regels: [],
      }),
    },
    voorwaarden: {
      label: 'Algemene voorwaarden', groep: 'Voorwaarden', kop: true, regels: false, waarschuwing: true, tekenen: false,
      uitleg: 'Kale structuur met kopjes en aanwijzingen. De inhoud moet door een jurist worden opgesteld of gecontroleerd voordat je ze gebruikt.',
      velden: [datum, { key: 'versie', label: 'Versie' }, { key: 'plaats', label: 'Plaats' }],
      verplicht: ['datum'],
      standaard: () => ({ datum: vandaag(), versie: '1.0', plaats: 'Haarlem' }),
      tpl: (taal) => {
        const kop = [['Definities', 'Definitions'], ['Toepasselijkheid', 'Applicability'], ['Aanbiedingen en totstandkoming', 'Offers and formation of the agreement'], ['Uitvoering van de overeenkomst', 'Performance of the agreement'], ['Prijzen en betaling', 'Prices and payment'], ['Intellectueel eigendom', 'Intellectual property'], ['Geheimhouding', 'Confidentiality'], ['Persoonsgegevens', 'Personal data'], ['Aansprakelijkheid', 'Liability'], ['Overmacht', 'Force majeure'], ['Duur en beëindiging', 'Term and termination'], ['Klachten', 'Complaints'], ['Toepasselijk recht en geschillen', 'Governing law and disputes']];
        return { titel: taal === 'en' ? 'General terms and conditions' : 'Algemene voorwaarden', artikelen: kop.map(([n, e]) => A(n, '[Tekst volgt: laat dit artikel opstellen of controleren.]', e, '[Text to follow: have this article drafted or reviewed.]')), regels: [] };
      },
    },
    brief: {
      label: 'Zakelijke brief', groep: 'Brieven en overig', layout: 'brief', kop: true, nummeren: false, tekenen: false,
      uitleg: 'Brief op briefpapier met logo en jouw bedrijfsgegevens, met adres, datum, onderwerp en tekst.',
      velden: [datum, { key: 'plaats', label: 'Plaats' }, { key: 'onderwerp', label: 'Onderwerp' }, ...klantVelden, { key: 'uw_ref', label: 'Uw referentie (optioneel)' }, { key: 'onze_ref', label: 'Onze referentie (optioneel)' }, { key: 'afzender', label: 'Naam afzender' }],
      verplicht: ['datum', 'onderwerp', 'afzender'],
      standaard: () => ({ datum: vandaag(), plaats: 'Haarlem', onderwerp: '', ...klantStd, uw_ref: '', onze_ref: '', afzender: '' }),
      tpl: (taal) => ({
        titel: vorigeRegel('Brief', 'Letter', taal),
        artikelen: [A('', 'Beste {{aanhef}},\n\n[Schrijf hier de tekst van de brief.]\n\nMet vriendelijke groet,\n\n{{afzender}}', '', 'Dear {{aanhef}},\n\n[Write the text of the letter here.]\n\nKind regards,\n\n{{afzender}}', 'los')],
        regels: [],
      }),
    },
  };
};
