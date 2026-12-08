#!/bin/bash
# Script bash sederhana untuk EC2 (Ubuntu): menampilkan info sistem dan
# mengecek apakah backend Campus Lost & Found masih hidup.
# Pakai:  chmod +x monitor.sh && ./monitor.sh
API="${API:-http://localhost:5000/api/health}"

echo "=== Campus Lost & Found - Monitor EC2 ==="
echo "Waktu     : $(date '+%Y-%m-%d %H:%M:%S')"
echo "Hostname  : $(hostname)"
echo "OS        : $(grep PRETTY_NAME /etc/os-release | cut -d= -f2 | tr -d '\"')"
echo "Uptime    : $(uptime -p)"
echo "CPU load  : $(cut -d' ' -f1-3 /proc/loadavg)  (1/5/15 menit)"
echo "RAM       : $(free -m | awk '/Mem:/ {printf "%s MB terpakai dari %s MB", $3, $2}')"
echo "Disk (/)  : $(df -h / | awk 'NR==2 {print $3" terpakai dari "$2" ("$5")"}')"

CODE=$(curl -s -o /dev/null -m 3 -w '%{http_code}' "$API")
if [ "$CODE" = "200" ]; then
  echo "Backend   : HIDUP (HTTP $CODE)"
else
  echo "Backend   : MATI / tidak merespons (HTTP $CODE)"
fi
