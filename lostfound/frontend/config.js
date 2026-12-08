const PROD_API = "https://campus-lost-found-api.vercel.app";
const isLocal = ["localhost", "127.0.0.1"].includes(location.hostname);
window.API_BASE = window.API_BASE || (isLocal ? "http://localhost:5000" : PROD_API);
