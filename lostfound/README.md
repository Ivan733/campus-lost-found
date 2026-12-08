# Campus Lost & Found
Kelompok apa bae - IF-12-03 - CAK3EAB3 Komputasi Awan dan Terdistribusi.

Aplikasi web pelaporan barang hilang/ditemukan di kampus. Frontend (HTML/CSS/JS) berkomunikasi dengan backend
(Flask REST API) lewat protokol HTTP + JSON. Data disimpan di dict Python (tanpa database).

## Menjalankan lokal
    cd backend && pip install -r requirements.txt && python app.py      # http://localhost:5000
    cd frontend && python -m http.server 8080                            # http://localhost:8080
Ubah `frontend/config.js` bila backend berada di alamat lain (misalnya IP publik EC2).

## Akun demo
| Role | Email | Password |
|---|---|---|
| Admin | admin@telu.ac.id | admin123 |
| Mahasiswa | budi@student.telu.ac.id | budi123 |
| Mahasiswa | andi@student.telu.ac.id | andi123 |

## Endpoint utama
`POST /api/register`, `POST /api/login`, CRUD `/api/users`, `/api/categories`, `/api/items`, `/api/claims`,
`POST /api/claims/<id>/verify`, `GET /api/dashboard`, `GET /api/health`.
