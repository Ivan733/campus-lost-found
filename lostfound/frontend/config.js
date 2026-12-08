// Alamat backend.
// - Lokal (localhost)  : otomatis http://localhost:5000
// - Deploy di Vercel   : ganti PROD_API dengan URL domain project backend, tanpa "/" di akhir
const PROD_API = "https://GANTI-DENGAN-DOMAIN-BACKEND-ASLI.vercel.app";
const isLocal = ["localhost", "127.0.0.1"].includes(location.hostname);
window.API_BASE = window.API_BASE || (isLocal ? "http://localhost:5000" : PROD_API);
