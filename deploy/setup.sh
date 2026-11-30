#!/usr/bin/env bash
# Installeert Intivo intern op een verse Ubuntu 24.04 server (als root draaien).
# Gebruik: bash setup.sh intern.intivo.nl
set -euo pipefail
DOMEIN="${1:?Geef het domein mee, bv. intern.intivo.nl}"
REPO="https://github.com/MennovdLinde/intivo.git"
APP=/opt/intivo

export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y curl git ufw caddy
curl -fsSL https://deb.nodesource.com/setup_24.x | bash -
apt-get install -y nodejs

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
ExecStart=/usr/bin/node $APP/server.js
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
0 3 * * * intivo cd $APP && /usr/bin/node backup.js >/dev/null 2>&1
CRON

ufw allow OpenSSH >/dev/null
ufw allow 80,443/tcp >/dev/null
ufw --force enable >/dev/null

systemctl daemon-reload
systemctl enable --now intivo
systemctl restart caddy
sleep 2
systemctl is-active intivo caddy
echo
echo "Klaar. Wachtwoorden bij een lege database: cat $APP/data/wachtwoorden.txt"
echo "Site: https://$DOMEIN/intern  (het certificaat komt vanzelf zodra het DNS-adres klopt)"
