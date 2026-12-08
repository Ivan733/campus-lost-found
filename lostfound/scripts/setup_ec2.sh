#!/bin/bash
# Setup backend + frontend di EC2 Ubuntu 24.04 (jalankan sebagai user ubuntu).
set -e
sudo apt-get update -y
sudo apt-get install -y python3-pip python3-venv git nginx
git clone https://github.com/<USERNAME>/campus-lost-found.git ~/app   # ganti URL repo
cd ~/app/backend
python3 -m venv venv && source venv/bin/activate
pip install -r requirements.txt
nohup gunicorn -b 0.0.0.0:5000 app:app > ~/backend.log 2>&1 &
# Frontend statis disajikan nginx
sudo cp -r ~/app/frontend/* /var/www/html/
PUB=$(curl -s http://checkip.amazonaws.com)
echo "window.API_BASE = 'http://$PUB:5000';" | sudo tee /var/www/html/config.js
echo "Selesai. Buka http://$PUB/  (Security Group: izinkan port 22, 80, 5000)"
