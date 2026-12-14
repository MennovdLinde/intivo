'use strict';
// Maakt de openbare website als losse bestanden in de hoofdmap (voor GitHub Pages vanaf main, map /).
// De afbeeldingen en de stijl staan al in public/. Gebruik: node bouw-statisch.js
const fs = require('node:fs');
const path = require('node:path');
const v = require('./views');
const en = require('./taal-en');
const seo = require('./seo');
const B = require('./branches');

// Relatieve paden, zodat het ook onder /intivo/ en straks onder intivo.nl werkt
const relatief = (html) => html.replaceAll('"/public/', '"public/').replaceAll('href="/"', 'href="./"');
fs.writeFileSync(path.join(__dirname, 'index.html'), relatief(v.website('https://intern.intivo.nl')).replace('href="/en"', 'href="en/"'));
// Engelse versie in /en/ (één map dieper)
const diep = (html) => html.replaceAll('"/public/', '"../public/').replaceAll('href="/"', 'href="../"');
fs.mkdirSync(path.join(__dirname, 'en'), { recursive: true });
const seoBlok = /<!--seo-->[\s\S]*?<!--\/seo-->/;
fs.writeFileSync(path.join(__dirname, 'en', 'index.html'), diep(B.zetOverzicht(en.vertaal(v.website('https://intern.intivo.nl')).replace(seoBlok, () => seo.head('en')), 'en')));
// Branchepagina's (NL en EN), elk in een eigen map; absolute paden werken op intivo.nl
for (const p of B.paginas()) {
  const map = path.join(__dirname, ...p.pad.split('/').filter(Boolean));
  fs.mkdirSync(map, { recursive: true });
  fs.writeFileSync(path.join(map, 'index.html'), B.pagina(p.b, p.taal, 'https://intern.intivo.nl'));
}
fs.writeFileSync(path.join(__dirname, '404.html'), relatief(v.website404()));
fs.writeFileSync(path.join(__dirname, '.nojekyll'), '');
fs.writeFileSync(path.join(__dirname, 'CNAME'), 'intivo.nl\n'); // eigen domein voor GitHub Pages
// Voor zoekmachines en AI-assistenten
fs.writeFileSync(path.join(__dirname, 'robots.txt'), seo.robots());
fs.writeFileSync(path.join(__dirname, 'sitemap.xml'), seo.sitemap(new Date().toISOString().slice(0, 10)));
fs.writeFileSync(path.join(__dirname, 'llms.txt'), seo.llms());
console.log('Klaar: index.html, en/index.html, ' + B.paginas().length + ' branchepagina\'s, 404.html, CNAME, robots.txt, sitemap.xml, llms.txt');
