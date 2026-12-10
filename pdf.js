'use strict';
// Pdf maken van een document (offerte, overeenkomst) met headless Chrome, zonder pakketten.
// Op de server: chrome-headless-shell in /opt/chrome-pdf (zie README, "Pdf als bijlage"). Ander pad: INTIVO_CHROME.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFile } = require('node:child_process');

function zoekChrome() {
  if (process.env.INTIVO_CHROME) return fs.existsSync(process.env.INTIVO_CHROME) ? process.env.INTIVO_CHROME : '';
  const basis = '/opt/chrome-pdf/chrome-headless-shell';
  if (fs.existsSync(basis)) {
    for (const v of fs.readdirSync(basis).sort().reverse()) {
      for (const sub of ['chrome-headless-shell-linux64', 'chrome-headless-shell-mac-x64', 'chrome-headless-shell-mac-arm64']) {
        const p = path.join(basis, v, sub, 'chrome-headless-shell');
        if (fs.existsSync(p)) return p;
      }
    }
  }
  for (const p of ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser']) if (fs.existsSync(p)) return p;
  return '';
}

const beschikbaar = () => Boolean(zoekChrome());

// html (volledige pagina) -> Buffer met de pdf
function maak(html) {
  const chrome = zoekChrome();
  if (!chrome) return Promise.reject(new Error('Er is op de server geen Chrome voor pdf\'s geïnstalleerd.'));
  const map = fs.mkdtempSync(path.join(os.tmpdir(), 'intivo-pdf-'));
  const invoer = path.join(map, 'doc.html'), uit = path.join(map, 'doc.pdf');
  fs.writeFileSync(invoer, html);
  const args = ['--headless', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--no-first-run', '--no-pdf-header-footer',
    `--user-data-dir=${path.join(map, 'profiel')}`, `--print-to-pdf=${uit}`, 'file://' + invoer];
  return new Promise((ok, fout) => {
    execFile(chrome, args, { timeout: 45000, env: { ...process.env, HOME: map } }, (e) => {
      try {
        if (!fs.existsSync(uit)) return fout(new Error('De pdf kon niet worden gemaakt' + (e ? ': ' + e.message.split('\n')[0] : '.')));
        ok(fs.readFileSync(uit));
      } finally { fs.rmSync(map, { recursive: true, force: true }); }
    });
  });
}

module.exports = { maak, beschikbaar };
