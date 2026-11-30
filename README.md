# Intivo website en intern overzicht

Lokaal starten (Node 24, geen installatie nodig):

    node server.js

- Website: http://localhost:3100
- Intern (alleen Menno en C.J.): http://localhost:3100/intern
- Wachtwoorden staan in `data/wachtwoorden.txt` (alleen lokaal, niet in git).
- Wachtwoord wijzigen: `node server.js zet-wachtwoord Menno nieuwwachtwoord`
- Ook bereikbaar vanaf telefoon op hetzelfde wifi: `HOST=0.0.0.0 node server.js`
  (alleen op een vertrouwd netwerk; zonder https gaan wachtwoorden onversleuteld over de lijn).

Data: `data/intivo.db` (SQLite). Back-up = dit bestand kopiëren.

Openbare website voor GitHub Pages bijwerken na een wijziging: `node bouw-statisch.js`, daarna committen en pushen (index.html in de hoofdmap).
