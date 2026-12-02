#!/usr/bin/env bash
# Installeert Intivo intern op een verse Ubuntu 24.04 server (als root draaien).
# Gebruik: bash setup.sh intern.intivo.nl
set -euo pipefail
DOMEIN="${1:?Geef het domein mee, bv. intern.intivo.nl}"
REPO="https://github.com/MennovdLinde/intivo.git"
APP=/opt/intivo

export DEBIAN_FRONTEND=noninteractive
# Servernaam zetten (anders klaagt sudo over de standaardnaam van het image)
hostnamectl set-hostname intivo-intern 2>/dev/null || true
grep -q 'intivo-intern' /etc/hosts || echo '127.0.1.1 intivo-intern' >> /etc/hosts
apt-get update -y
apt-get install -y curl git ufw caddy xz-utils ca-certificates

# Node 24 rechtstreeks van nodejs.org (werkt op elke Ubuntu-versie, ook nieuwe)
if ! command -v node >/dev/null 2>&1 || ! node -e 'require("node:sqlite")' 2>/dev/null; then
  case "$(uname -m)" in x86_64) ARCH=x64 ;; aarch64) ARCH=arm64 ;; *) echo "Onbekende processor: $(uname -m)"; exit 1 ;; esac
  BASE=https://nodejs.org/dist/latest-v24.x
  FILE=$(curl -fsSL "$BASE/SHASUMS256.txt" | grep -o "node-v[0-9.]*-linux-$ARCH.tar.xz" | head -1)
  curl -fsSL "$BASE/$FILE" -o "/tmp/$FILE"
  (cd /tmp && curl -fsSL "$BASE/SHASUMS256.txt" | grep " $FILE\$" | sha256sum -c -)
  tar -xJf "/tmp/$FILE" -C /usr/local --strip-components=1
  rm -f "/tmp/$FILE"
fi
NODE_BIN=$(command -v node)
echo "Node: $($NODE_BIN -v)"

id intivo >/dev/null 2>&1 || useradd --system --home "$APP" --shell /usr/sbin/nologin intivo
if [ -d "$APP/.git" ]; then git -C "$APP" pull --ff-only; else git clone "$REPO" "$APP"; fi
mkdir -p "$APP/data"
chown -R intivo:intivo "$APP/data"

cat > /etc/systemd/system/intivo.service <<UNIT
[Unit]
Description=Intivo intern
After=network.target

[Service]
User=intivo
WorkingDirectory=$APP
Environment=HOST=127.0.0.1 PORT=3100 SECURE=1 TRUST_PROXY=1
EnvironmentFile=-/etc/intivo.env
ExecStart=$NODE_BIN $APP/server.js
Restart=always
NoNewPrivileges=true
ProtectSystem=strict
ReadWritePaths=$APP/data
PrivateTmp=true

[Install]
WantedBy=multi-user.target
UNIT

cat > /etc/caddy/Caddyfile <<CADDY
$DOMEIN {
	encode gzip
	reverse_proxy 127.0.0.1:3100
}
CADDY

# Dagelijkse back-up om 03:00
cat > /etc/cron.d/intivo-backup <<CRON
0 3 * * * intivo cd $APP && $NODE_BIN backup.js >/dev/null 2>&1
CRON

ufw allow OpenSSH >/dev/null
ufw allow 80,443/tcp >/dev/null
ufw --force enable >/dev/null

[ -f /etc/intivo.env ] || install -m 600 /dev/null /etc/intivo.env
systemctl daemon-reload
systemctl enable --now intivo
systemctl restart caddy
sleep 2
systemctl is-active intivo caddy
echo
echo "Klaar. Wachtwoorden bij een lege database: cat $APP/data/wachtwoorden.txt"
echo "Site: https://$DOMEIN/intern  (het certificaat komt vanzelf zodra het DNS-adres klopt)"
