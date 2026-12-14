'use strict';
// Vindbaarheid van de openbare website (intivo.nl) voor zoekmachines en AI-assistenten.
// Alles wat hier staat komt uit de tekst van de site zelf. Geen adres, KvK-nummer, telefoon of prijzen verzinnen:
// voeg die pas toe (bij ORG hieronder) als ze er echt zijn.
const BASIS = 'https://intivo.nl';
const URL = { nl: BASIS + '/', en: BASIS + '/en/' };
const OG_BEELD = BASIS + '/public/og-intivo.png';

const TEKST = {
  nl: {
    titel: 'Intivo – Maatwerksoftware en AI voor uw bedrijfsprocessen',
    beschrijving: 'Intivo bouwt maatwerksoftware en AI-toepassingen die planning, personeel en administratie samenbrengen in één platform. Vaste prijs, helder voorstel.',
    organisatie: 'Intivo ontwerpt en bouwt software voor organisaties die planning, personeel en administratie samen willen brengen, zonder losse systemen en handwerk.',
    taal: 'nl', locale: 'nl_NL', land: 'Nederland',
  },
  en: {
    titel: 'Intivo – Custom software and AI for your business processes',
    beschrijving: 'Intivo builds custom software and AI applications that bring planning, staff and administration together in one platform. Fixed price, clear proposal.',
    organisatie: 'Intivo designs and builds software for organisations that want to bring planning, staff and administration together, without scattered systems and manual work.',
    taal: 'en', locale: 'en_GB', land: 'Netherlands',
  },
};

// Veelgestelde vragen: zichtbaar op de pagina én als FAQPage in de gestructureerde gegevens (moeten gelijk zijn).
const FAQ = [
  { nl: ['Wat doet Intivo?', 'Intivo ontwerpt en bouwt software voor organisaties die planning, personeel en administratie samen willen brengen in één platform, zonder losse systemen en handwerk. Denk aan maatwerksoftware, AI-toepassingen, koppelingen met bestaande systemen en dashboards.'],
    en: ['What does Intivo do?', 'Intivo designs and builds software for organisations that want to bring planning, staff and administration together in one platform, without scattered systems and manual work. Think of custom software, AI applications, links with existing systems and dashboards.'] },
  { nl: ['Voor welke branches werkt Intivo?', 'Op deze website laten we voorbeelden zien voor facilitaire diensten (schoonmaak), flex en detachering, bouw en groenvoorziening en vakantieverhuur. De aanpak is bedoeld voor organisaties met planning, personeel en administratie.'],
    en: ['Which industries does Intivo work for?', 'On this website we show examples for facility services (cleaning), staffing and secondment, construction and landscaping, and vacation rentals. The approach is meant for organisations with planning, staff and administration.'] },
  { nl: ['Wat kan er in één platform?', 'Operations en planning, HR en payroll, finance en accounting, CRM en klantbeheer, bedrijfsautomatisering en business intelligence. Het zijn onderdelen van hetzelfde platform, zodat u niet met losse systemen werkt.'],
    en: ['What fits in one platform?', 'Operations and planning, HR and payroll, finance and accounting, CRM and customer management, business automation and business intelligence. They are parts of the same platform, so you do not work with scattered systems.'] },
  { nl: ['Hoe verloopt een traject?', 'In vier stappen: kennismaken (we kijken hoe uw werk nu verloopt), een voorstel met vaste prijs en planning, bouwen in stappen met tussentijds resultaat, en ondersteuning na oplevering voor vragen, onderhoud en doorontwikkeling.'],
    en: ['How does a project work?', 'In four steps: an introduction (we look at how your work runs today), a proposal with a fixed price and planning, building in stages with interim results, and support after delivery for questions, maintenance and further development.'] },
  { nl: ['Wat kost maatwerksoftware?', 'Dat hangt af van wat u nodig hebt. Na de kennismaking ontvangt u een voorstel met een vaste prijs en een realistische planning, zodat u vooraf weet wat het kost en wanneer het klaar is.'],
    en: ['What does custom software cost?', 'That depends on what you need. After the introduction you receive a proposal with a fixed price and a realistic planning, so you know up front what it costs and when it will be ready.'] },
  { nl: ['Wat doet de AI in de software?', 'De software laat niet alleen cijfers zien, maar signaleert ook wat opvalt, bijvoorbeeld een lage marge op een opdracht of een tekort aan gecertificeerd personeel, en doet een voorstel voor de volgende stap.'],
    en: ['What does the AI do in the software?', 'The software does not just show figures, it also flags what stands out, for example a low margin on a job or a shortage of certified staff, and suggests the next step.'] },
  { nl: ['Hoe neem ik contact op?', 'Via het formulier onderaan deze pagina of per e-mail naar info@intivo.nl. Wij nemen binnen enkele werkdagen contact met u op.'],
    en: ['How do I get in touch?', 'Use the form at the bottom of this page or email info@intivo.nl. We will get back to you within a few working days.'] },
];

const DIENSTEN = {
  nl: ['Maatwerksoftware', 'AI-toepassingen', 'Integraties', 'Analyses en dashboards', 'AI-assistent'],
  en: ['Custom software', 'AI applications', 'Integrations', 'Analytics and dashboards', 'AI assistant'],
};
const KENNIS = {
  nl: ['Planning', 'Personeel', 'Administratie', 'Bedrijfsautomatisering', 'Business intelligence', 'Facilitaire diensten', 'Flex en detachering', 'Bouw en groenvoorziening', 'Vakantieverhuur'],
  en: ['Planning', 'Staff management', 'Administration', 'Business automation', 'Business intelligence', 'Facility services', 'Staffing and secondment', 'Construction and landscaping', 'Vacation rentals'],
};

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function gegevens(taal) {
  const t = TEKST[taal];
  const org = BASIS + '/#organisatie';
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'Organization', '@id': org, name: 'Intivo', url: URL.nl, logo: { '@type': 'ImageObject', url: BASIS + '/public/ring-192.png', width: 192, height: 192 },
        image: OG_BEELD, email: 'info@intivo.nl', slogan: 'Automatisering · Innovatie · AI', description: t.organisatie,
        knowsAbout: KENNIS[taal], areaServed: { '@type': 'Country', name: t.land }, contactPoint: { '@type': 'ContactPoint', email: 'info@intivo.nl', contactType: 'customer service', availableLanguage: ['nl', 'en'] } },
      { '@type': 'WebSite', '@id': BASIS + '/#website', url: URL.nl, name: 'Intivo', inLanguage: ['nl', 'en'], publisher: { '@id': org } },
      { '@type': 'WebPage', '@id': URL[taal] + '#pagina', url: URL[taal], name: t.titel, description: t.beschrijving, inLanguage: t.taal, isPartOf: { '@id': BASIS + '/#website' }, about: { '@id': org }, primaryImageOfPage: OG_BEELD },
      { '@type': 'Service', '@id': URL[taal] + '#dienst', name: taal === 'nl' ? 'Software op maat voor planning, personeel en administratie' : 'Custom software for planning, staff and administration',
        provider: { '@id': org }, areaServed: { '@type': 'Country', name: t.land }, description: t.organisatie, serviceType: DIENSTEN[taal] },
      { '@type': 'FAQPage', '@id': URL[taal] + '#faq', inLanguage: t.taal, mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f[taal][0], acceptedAnswer: { '@type': 'Answer', text: f[taal][1] } })) },
    ],
  };
}

// Blok voor in <head>; begin- en eindmarkering zodat de Engelse build het kan vervangen.
function head(taal) {
  const t = TEKST[taal], anders = taal === 'nl' ? 'en' : 'nl';
  return `<!--seo-->
<link rel="canonical" href="${URL[taal]}"><link rel="alternate" hreflang="nl" href="${URL.nl}"><link rel="alternate" hreflang="en" href="${URL.en}"><link rel="alternate" hreflang="x-default" href="${URL.nl}">
<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1"><meta name="theme-color" content="#061638"><meta name="author" content="Intivo">
<meta property="og:type" content="website"><meta property="og:site_name" content="Intivo"><meta property="og:locale" content="${t.locale}"><meta property="og:locale:alternate" content="${TEKST[anders].locale}">
<meta property="og:title" content="${esc(t.titel)}"><meta property="og:description" content="${esc(t.beschrijving)}"><meta property="og:url" content="${URL[taal]}">
<meta property="og:image" content="${OG_BEELD}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${taal === 'nl' ? 'Intivo – Automatisering · Innovatie · AI' : 'Intivo – Automation · Innovation · AI'}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(t.titel)}"><meta name="twitter:description" content="${esc(t.beschrijving)}"><meta name="twitter:image" content="${OG_BEELD}">
<link rel="icon" type="image/png" sizes="32x32" href="/public/ring-32.png"><link rel="apple-touch-icon" href="/public/ring-180.png">
<script type="application/ld+json">${JSON.stringify(gegevens(taal)).replace(/</g, '\\u003c')}</script>
<!--/seo-->`;
}

// Zichtbaar FAQ-blok (zelfde tekst als in de gestructureerde gegevens)
function faqHtml() {
  return `<section class="sectie licht-sectie wit" id="vragen"><div class="wrap">
  <div class="kopje"><span class="pil">Vragen</span><h2>Veelgestelde vragen.</h2><p>Kort antwoord op wat organisaties ons het vaakst vragen.</p></div>
  <div class="faq">
${FAQ.map((f) => `    <details><summary>${f.nl[0]}</summary><p>${f.nl[1]}</p></details>`).join('\n')}
  </div>
</div></section>`;
}

// Vertalingen voor de zichtbare FAQ-tekst en de nieuwe titel/beschrijving (voor taal-en.js)
function vertalingen() {
  const T = {
    'Vragen': 'Questions', 'Veelgestelde vragen.': 'Frequently asked questions.',
    'Kort antwoord op wat organisaties ons het vaakst vragen.': 'Short answers to what organisations ask us most often.',
    [TEKST.nl.titel]: TEKST.en.titel,
  };
  for (const f of FAQ) { T[f.nl[0]] = f.en[0]; T[f.nl[1]] = f.en[1]; }
  return { T, ATTR: { [TEKST.nl.beschrijving]: TEKST.en.beschrijving } };
}

const robots = () => `# intivo.nl: alles mag gelezen worden, ook door zoekmachines en AI-assistenten
User-agent: *
Allow: /

User-agent: GPTBot
Allow: /
User-agent: OAI-SearchBot
Allow: /
User-agent: ChatGPT-User
Allow: /
User-agent: ClaudeBot
Allow: /
User-agent: Claude-SearchBot
Allow: /
User-agent: Claude-User
Allow: /
User-agent: PerplexityBot
Allow: /
User-agent: Google-Extended
Allow: /
User-agent: Applebot-Extended
Allow: /

Sitemap: ${BASIS}/sitemap.xml
`;

function sitemap(datum) {
  const B = require('./branches');
  const alt = (nl, en) => `<xhtml:link rel="alternate" hreflang="nl" href="${nl}"/><xhtml:link rel="alternate" hreflang="en" href="${en}"/><xhtml:link rel="alternate" hreflang="x-default" href="${nl}"/>`;
  const paren = [[URL.nl, URL.en], ...B.BRANCHES.map((b) => [B.url(b, 'nl'), B.url(b, 'en')])];
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${paren.flatMap(([nl, en]) => [nl, en].map((u) => `<url><loc>${u}</loc><lastmod>${datum}</lastmod>${alt(nl, en)}</url>`)).join('\n')}
</urlset>
`;
}

// llms.txt: korte, feitelijke samenvatting voor AI-assistenten (alleen wat ook op de site staat)
const llms = (B = require('./branches')) => `# Intivo

> Intivo ontwerpt en bouwt software voor organisaties die planning, personeel en administratie samen willen brengen in één platform, zonder losse systemen en handwerk. Automatisering · Innovatie · AI. / Intivo designs and builds software for organisations that want to bring planning, staff and administration together in one platform.

Website: ${URL.nl} (Nederlands) · ${URL.en} (English)
Contact: info@intivo.nl

## Wat Intivo doet
- Maatwerksoftware, AI-toepassingen, integraties met bestaande systemen, analyses en dashboards, een AI-assistent, schaalbaar mee te laten groeien.
- Eén platform voor: operations en planning, HR en payroll, finance en accounting, CRM en klantbeheer, bedrijfsautomatisering, business intelligence.
- Voorbeeldschermen per branche op de website: facilitaire diensten (schoonmaak), flex en detachering, bouw en groenvoorziening, vakantieverhuur. De cijfers en namen op die schermen zijn verzonnen voorbeelden.

## Branchepagina's
${B.BRANCHES.map((b) => `- [${b.nl.naam}](${B.url(b, 'nl')}): ${b.nl.beschrijving} (English: ${B.url(b, 'en')})`).join('\n')}

## Werkwijze
1. Kennismaken: kijken hoe het werk nu verloopt en waar de meeste tijd naartoe gaat.
2. Voorstel met een vaste prijs en een realistische planning.
3. Bouwen in stappen, met tussentijds resultaat.
4. Ondersteuning na oplevering: vragen, onderhoud en doorontwikkeling.

## Veelgestelde vragen
${FAQ.map((f) => `- ${f.nl[0]} ${f.nl[1]}`).join('\n')}

## English summary
Intivo builds custom software and AI applications for planning, staff and administration. Working method: introduction, proposal with fixed price and planning, building in stages, and support after delivery. Contact: info@intivo.nl.
`;

module.exports = { BASIS, URL, TEKST, FAQ, head, faqHtml, vertalingen, robots, sitemap, llms };
