'use strict';
// Maakt de openbare website als losse bestanden in docs/ (voor GitHub Pages).
// Gebruik: node bouw-statisch.js
const fs = require('node:fs');
const path = require('node:path');
const v = require('./views');

const uit = path.join(__dirname, 'docs');
fs.rmSync(uit, { recursive: true, force: true });
fs.mkdirSync(path.join(uit, 'public'), { recursive: true });

// Relatieve paden, zodat het ook onder /intivo/ en straks onder intivo.nl werkt
const relatief = (html) => html.replaceAll('"/public/', '"public/').replaceAll('href="/"', 'href="./"');
fs.writeFileSync(path.join(uit, 'index.html'), relatief(v.website()));
fs.writeFileSync(path.join(uit, '404.html'), relatief(v.website404()));
fs.writeFileSync(path.join(uit, '.nojekyll'), '');
for (const f of fs.readdirSync(path.join(__dirname, 'public'))) {
  fs.copyFileSync(path.join(__dirname, 'public', f), path.join(uit, 'public', f));
}
console.log('Klaar: docs/');
