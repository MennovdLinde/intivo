#!/usr/bin/env bash
# Nieuwe versie ophalen en herstarten (op de server als root).
set -euo pipefail
git -C /opt/intivo pull --ff-only
systemctl restart intivo
systemctl is-active intivo
