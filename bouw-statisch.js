'use strict';
// Maakt de openbare website als losse bestanden in de hoofdmap (voor GitHub Pages vanaf main, map /).
// De afbeeldingen en de stijl staan al in public/. Gebruik: node bouw-statisch.js
const fs = require('node:fs');
const path = require('node:path');
const v = require('./views');
const en = require('./taal-en');

// Relatieve paden, zodat het ook onder /intivo/ en straks onder intivo.nl werkt
const relatief = (html) => html.replaceAll('"/public/', '"public/').replaceAll('href="/"', 'href="./"');
fs.writeFileSync(path.join(__dirname, 'index.html'), relatief(v.website('https://intern.intivo.nl')).replace('href="/en"', 'href="en/"'));
// Engelse versie in /en/ (één map dieper)
const diep = (html) => html.replaceAll('"/public/', '"../public/').replaceAll('href="/"', 'href="../"');
fs.mkdirSync(path.join(__dirname, 'en'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'en', 'index.html'), diep(en.vertaal(v.website('https://intern.intivo.nl'))));
fs.writeFileSync(path.join(__dirname, '404.html'), relatief(v.website404()));
fs.writeFileSync(path.join(__dirname, '.nojekyll'), '');
fs.writeFileSync(path.join(__dirname, 'CNAME'), 'intivo.nl\n'); // eigen domein voor GitHub Pages
console.log('Klaar: index.html, en/index.html, 404.html, CNAME');
