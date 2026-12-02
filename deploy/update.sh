#!/usr/bin/env bash
# Nieuwe versie ophalen en herstarten (op de server als root).
set -euo pipefail
git -C /opt/intivo pull --ff-only

# Instellingen voor de mail van het contactformulier (SMTP_USER, SMTP_PASS) staan in /etc/intivo.env, buiten de code.
[ -f /etc/intivo.env ] || install -m 600 /dev/null /etc/intivo.env
mkdir -p /etc/systemd/system/intivo.service.d
printf '[Service]\nEnvironmentFile=-/etc/intivo.env\n' > /etc/systemd/system/intivo.service.d/env.conf
systemctl daemon-reload

systemctl restart intivo
systemctl is-active intivo
