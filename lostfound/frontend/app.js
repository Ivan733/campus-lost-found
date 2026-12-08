// Frontend SPA sederhana (vanilla JS). Komunikasi ke backend lewat HTTP (fetch + JSON).
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let token = localStorage.getItem("token"), user = JSON.parse(localStorage.getItem("user") || "null");

async function api(path, method = "GET", body) {
  const res = await fetch(window.API_BASE + path, {
    method,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Terjadi kesalahan");
  return data;
}
const badge = (s) => `<span class="badge b-${esc(s)}">${esc(s)}</span>`;
const showErr = (m) => { const e = $("#err"); if (e) { e.textContent = m; e.style.display = "block"; } };

function renderNav() {
  $("#nav").innerHTML = user
    ? `<a href="#/">Beranda</a><a href="#/lapor">Lapor Barang</a><a href="#/klaim">Klaim Saya</a>` +
      (user.role === "admin" ? `<a href="#/admin">Admin</a>` : "") +
      `<a href="#/dashboard">Dashboard</a><a href="#/tim">Tim</a><a href="#" id="out">Logout (${esc(user.nama)})</a>`
    : `<a href="#/">Beranda</a><a href="#/login">Login</a><a href="#/register">Register</a><a href="#/tim">Tim</a>`;
  const o = $("#out");
  if (o) o.onclick = (e) => { e.preventDefault(); token = null; user = null; localStorage.clear(); renderNav(); location.hash = "#/login"; };
}

// ---------- pages ----------
async function pageHome() {
  const cats = await api("/api/categories");
  $("#app").innerHTML = `<h2>Daftar Barang</h2>
  <div class="searchbar"><input id="q" placeholder="Cari barang...">
  <select id="cat"><option value="">Kategori</option>${cats.map((c) => `<option value="${c.id}">${esc(c.nama)}</option>`).join("")}</select>
  <select id="st"><option value="">Status</option><option>hilang</option><option>ditemukan</option><option>dikembalikan</option></select></div>
  <div id="list" class="grid"></div>`;
  const load = async () => {
    const p = new URLSearchParams({ q: $("#q").value, category_id: $("#cat").value, status: $("#st").value });
    [...p.keys()].forEach((k) => !p.get(k) && p.delete(k));
    const items = await api("/api/items?" + p);
    $("#list").innerHTML = items.length ? items.map((i) => `<div class="card"><div class="thumb">[foto]</div>
      <h3>${esc(i.nama)}</h3><div class="muted">${esc(i.category)} - ${esc(i.lokasi)}</div>
      <p>${badge(i.status)}</p><a class="btn sm" href="#/item/${i.id}">Detail</a></div>`).join("") : `<p class="muted">Tidak ada barang.</p>`;
  };
  ["q", "cat", "st"].forEach((id) => $("#" + id).addEventListener("input", load));
  load();
}

function pageLogin() {
  $("#app").innerHTML = `<div class="card form"><h1>Campus Lost &amp; Found</h1><p class="center muted">Selamat datang kembali, silakan login</p>
  <div id="err" class="err" style="display:none"></div>
  <label>Email</label><input id="email" placeholder="Masukkan email">
  <label>Password</label><input id="pw" type="password" placeholder="Masukkan password"><br><br>
  <button class="btn block" id="go">LOGIN</button><p class="center muted">Belum punya akun? <a href="#/register">Register</a></p></div>`;
  $("#go").onclick = async () => {
    try {
      const r = await api("/api/login", "POST", { email: $("#email").value, password: $("#pw").value });
      token = r.token; user = r.user; localStorage.setItem("token", token); localStorage.setItem("user", JSON.stringify(user));
      renderNav(); location.hash = "#/";
    } catch (e) { showErr(e.message); }
  };
}

function pageRegister() {
  $("#app").innerHTML = `<div class="card form"><h1>Campus Lost &amp; Found</h1><p class="center muted">Buat akun baru</p>
  <div id="err" class="err" style="display:none"></div>
  <label>Nama Lengkap</label><input id="nama" placeholder="Masukkan nama lengkap">
  <label>Email</label><input id="email" placeholder="Masukkan email">
  <label>Password</label><input id="pw" type="password" placeholder="Minimal 6 karakter">
  <label>Konfirmasi Password</label><input id="pw2" type="password" placeholder="Ulangi password"><br><br>
  <button class="btn block" id="go">REGISTER</button><p class="center muted">Sudah punya akun? <a href="#/login">Login</a></p></div>`;
  $("#go").onclick = async () => {
    if ($("#pw").value !== $("#pw2").value) return showErr("Konfirmasi password tidak sama");
    try { await api("/api/register", "POST", { nama: $("#nama").value, email: $("#email").value, password: $("#pw").value }); location.hash = "#/login"; }
    catch (e) { showErr(e.message); }
  };
}

async function pageReport() {
  if (!user) return (location.hash = "#/login");
  const cats = await api("/api/categories");
  $("#app").innerHTML = `<div class="card form" style="max-width:520px"><h2>Lapor Barang</h2><div id="err" class="err" style="display:none"></div>
  <label>Nama barang</label><input id="nama"><label>Kategori</label>
  <select id="cat">${cats.map((c) => `<option value="${c.id}">${esc(c.nama)}</option>`).join("")}</select>
  <label>Lokasi</label><input id="lok"><label>Tanggal kejadian</label><input id="tgl" type="date">
  <label>Deskripsi</label><textarea id="desc" rows="3"></textarea>
  <label>Status</label><select id="st"><option value="hilang">Hilang</option><option value="ditemukan">Ditemukan</option></select><br><br>
  <button class="btn" id="go">Simpan</button> <a class="btn sec" href="#/">Batal</a></div>`;
  $("#go").onclick = async () => {
    try {
      await api("/api/items", "POST", { nama: $("#nama").value, category_id: $("#cat").value, lokasi: $("#lok").value,
        tanggal: $("#tgl").value, deskripsi: $("#desc").value, status: $("#st").value });
      location.hash = "#/";
    } catch (e) { showErr(e.message); }
  };
}

async function pageItem(id) {
  const i = await api("/api/items/" + id);
  const own = user && (user.id === i.reporter_id || user.role === "admin");
  $("#app").innerHTML = `<div class="card"><div class="row"><div class="thumb" style="height:160px">[foto barang]</div><div>
  <h2>${esc(i.nama)} ${badge(i.status)}</h2><p class="muted">Kategori: ${esc(i.category)}<br>Lokasi: ${esc(i.lokasi)}<br>Tanggal: ${esc(i.tanggal)}<br>Pelapor: ${esc(i.reporter)}</p>
  <p>${esc(i.deskripsi)}</p></div></div><div id="err" class="err" style="display:none"></div>
  ${user && i.status !== "dikembalikan" ? `<label>Bukti kepemilikan / ciri khusus</label><textarea id="bukti" rows="2"></textarea><br>
  <button class="btn" id="claim">Ajukan Klaim</button> ` : ""}
  ${own ? `<button class="btn danger" id="del">Hapus</button>` : ""} <a class="btn sec" href="#/">Kembali</a></div>`;
  const c = $("#claim"); if (c) c.onclick = async () => {
    try { await api("/api/claims", "POST", { item_id: id, bukti: $("#bukti").value }); location.hash = "#/klaim"; } catch (e) { showErr(e.message); }
  };
  const d = $("#del"); if (d) d.onclick = async () => { await api("/api/items/" + id, "DELETE"); location.hash = "#/"; };
}

async function pageClaims() {
  if (!user) return (location.hash = "#/login");
  const cl = await api("/api/claims");
  $("#app").innerHTML = `<h2>Klaim Saya</h2><table><tr><th>ID</th><th>Barang</th><th>Bukti</th><th>Status</th><th></th></tr>
  ${cl.map((c) => `<tr><td>${c.id}</td><td>${esc(c.item)}</td><td>${esc(c.bukti)}</td><td>${badge(c.status)}</td>
  <td>${c.status === "menunggu" ? `<button class="btn danger sm" data-del="${c.id}">Batalkan</button>` : ""}</td></tr>`).join("")}</table>`;
  document.querySelectorAll("[data-del]").forEach((b) => (b.onclick = async () => { await api("/api/claims/" + b.dataset.del, "DELETE"); pageClaims(); }));
}

async function pageAdmin() {
  if (!user || user.role !== "admin") return (location.hash = "#/");
  const cl = await api("/api/claims"), s = await api("/api/dashboard");
  $("#app").innerHTML = `<h2>Admin - Verifikasi Klaim</h2><table><tr><th>ID</th><th>Barang</th><th>Pengklaim</th><th>Bukti</th><th>Status</th><th>Aksi</th></tr>
  ${cl.map((c) => `<tr><td>${c.id}</td><td>${esc(c.item)}</td><td>${esc(c.claimant)}</td><td>${esc(c.bukti)}</td><td>${badge(c.status)}</td>
  <td>${c.status === "menunggu" ? `<button class="btn ok sm" data-v="disetujui" data-id="${c.id}">OK</button> <button class="btn danger sm" data-v="ditolak" data-id="${c.id}">Tolak</button>` : ""}</td></tr>`).join("")}</table>
  <p class="card" style="margin-top:14px">Ringkasan: ${s.per_status.hilang} barang hilang | ${s.per_status.ditemukan} ditemukan | ${s.claims_menunggu} klaim menunggu</p>`;
  document.querySelectorAll("[data-v]").forEach((b) => (b.onclick = async () => {
    await api(`/api/claims/${b.dataset.id}/verify`, "POST", { decision: b.dataset.v }); pageAdmin();
  }));
}

async function pageDashboard() {
  if (!user) return (location.hash = "#/login");
  const s = await api("/api/dashboard");
  $("#app").innerHTML = `<h2>Dashboard</h2><div class="stats">
  <div class="stat s1">Total Pengguna<b>${s.total_users}</b></div><div class="stat s2">Total Barang<b>${s.total_items}</b></div>
  <div class="stat s3">Klaim Menunggu<b>${s.claims_menunggu}</b></div><div class="stat s4">Total Klaim<b>${s.total_claims}</b></div></div>
  <div class="row"><div><h2>Barang per Status</h2><ul class="act">${Object.entries(s.per_status).map(([k, v]) => `<li>${badge(k)} &nbsp; ${v} barang</li>`).join("")}</ul></div>
  <div><h2>Barang per Kategori</h2><ul class="act">${Object.entries(s.per_category).map(([k, v]) => `<li>${esc(k)}: ${v}</li>`).join("")}</ul></div></div>
  <h2 style="margin-top:18px">Aktivitas Terbaru</h2><ul class="act">${s.aktivitas.map((a) => `<li>${esc(a)}</li>`).join("")}</ul>`;
}

// ---------- halaman profil tim (khusus Tugas 12) ----------
// Edit data di bawah ini. Isi email tiap anggota. "github" boleh dikosongkan.
const TIM = [
  { nama: "Maulana Ananta P", nim: "103112400156", email: "", github: "" },
  { nama: "Muhammad Atha Rizqi R", nim: "103112400184", email: "", github: "" },
  { nama: "Ivan Ramadhan", nim: "103112400186", email: "", github: "https://github.com/Ivan733" },
  { nama: "Adika Aunurfikri N", nim: "103112400195", email: "", github: "" },
];
const initials = (n) => n.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

function pageTim() {
  $("#app").innerHTML = `<h2>Profil Tim</h2>
  <p class="muted">Kelompok apa bae - Kelas IF-12-03 - Dosen: Cahyo Prihantoro<br>Program Studi Teknik Informatika, Fakultas Informatika, Telkom University Purwokerto</p>
  <div class="grid">${TIM.map((m) => `<div class="card member"><div class="avatar">${esc(initials(m.nama))}</div>
    <h3>${esc(m.nama)}</h3><div class="muted">NIM ${esc(m.nim)}</div>
    <p>${m.email ? `<a href="mailto:${esc(m.email)}">${esc(m.email)}</a>` : `<span class="muted">(email belum diisi)</span>`}</p>
    ${m.github ? `<a class="btn sec sm" href="${esc(m.github)}" target="_blank" rel="noopener">GitHub</a>` : ""}</div>`).join("")}</div>
  <h2 style="margin-top:22px">Tentang Proyek</h2>
  <div class="card"><p>Campus Lost &amp; Found adalah aplikasi web untuk melaporkan, mencari, dan mengklaim barang hilang atau ditemukan di kampus.
  Proyek mata kuliah CAK3EAB3 Komputasi Awan dan Terdistribusi (Tugas 9 sampai 12). Front-end ini dideploy di Vercel (PaaS).</p></div>`;
}
// ---------- router ----------
async function route() {
  renderNav();
  const h = location.hash || "#/";
  try {
    if (h.startsWith("#/item/")) await pageItem(h.split("/")[2]);
    else if (h === "#/login") pageLogin();
    else if (h === "#/register") pageRegister();
    else if (h === "#/lapor") await pageReport();
    else if (h === "#/klaim") await pageClaims();
    else if (h === "#/admin") await pageAdmin();
    else if (h === "#/dashboard") await pageDashboard();
    else if (h === "#/tim") pageTim();
    else await pageHome();
  } catch (e) { $("#app").innerHTML = `<div class="err">${esc(e.message)}. Pastikan backend berjalan di ${esc(window.API_BASE)}.</div>`; }
}
window.addEventListener("hashchange", route);
route();
