"""Campus Lost & Found - Backend REST API (Flask).
Data disimpan di dict Python (tanpa database) sesuai ketentuan mata kuliah.
Komunikasi dengan frontend memakai HTTP + JSON.
"""
import os
import secrets
from datetime import date

from flask import Flask, jsonify, request
from flask_cors import CORS
from werkzeug.security import check_password_hash, generate_password_hash

app = Flask(__name__)
CORS(app)  # frontend dan backend boleh beda origin/port

# ----------------------------- DATA (hardcoded) -----------------------------
users = {
    1: {"id": 1, "nama": "Admin Keamanan", "email": "admin@telu.ac.id",
        "password": generate_password_hash("admin123"), "role": "admin"},
    2: {"id": 2, "nama": "Budi", "email": "budi@student.telu.ac.id",
        "password": generate_password_hash("budi123"), "role": "mahasiswa"},
    3: {"id": 3, "nama": "Andi", "email": "andi@student.telu.ac.id",
        "password": generate_password_hash("andi123"), "role": "mahasiswa"},
}
categories = {
    1: {"id": 1, "nama": "Dompet"},
    2: {"id": 2, "nama": "Kunci"},
    3: {"id": 3, "nama": "Elektronik"},
    4: {"id": 4, "nama": "Kartu (KTM/KTP/SIM)"},
}
items = {
    1: {"id": 1, "nama": "Dompet hitam", "deskripsi": "Dompet kulit hitam, ada KTM di dalamnya",
        "lokasi": "Kantin Gedung F", "tanggal": "2026-11-12", "status": "ditemukan",
        "category_id": 1, "reporter_id": 2},
    2: {"id": 2, "nama": "Kunci motor Honda", "deskripsi": "Gantungan kunci biru",
        "lokasi": "Parkiran Barat", "tanggal": "2026-11-14", "status": "hilang",
        "category_id": 2, "reporter_id": 3},
    3: {"id": 3, "nama": "Charger laptop", "deskripsi": "Charger ASUS 65W",
        "lokasi": "Perpustakaan", "tanggal": "2026-11-15", "status": "ditemukan",
        "category_id": 3, "reporter_id": 2},
}
claims = {
    1: {"id": 1, "item_id": 1, "claimant_id": 3, "bukti": "Ada foto KTM atas nama Andi di dalamnya",
        "status": "menunggu"},
}
tokens = {}  # token -> user_id
_next = {"users": 4, "categories": 5, "items": 4, "claims": 2}

ITEM_STATUS = {"hilang", "ditemukan", "dikembalikan"}


# ------------------------------- HELPERS ------------------------------------
def err(msg, code=400):
    return jsonify({"error": msg}), code


def current_user():
    auth = request.headers.get("Authorization", "")
    if auth.startswith("Bearer "):
        return users.get(tokens.get(auth[7:]))
    return None


def public_user(u):
    return {k: v for k, v in u.items() if k != "password"}


def view_item(i):
    cat = categories.get(i["category_id"])
    rep = users.get(i["reporter_id"])
    return {**i, "category": cat["nama"] if cat else None,
            "reporter": rep["nama"] if rep else None}


def view_claim(c):
    it = items.get(c["item_id"])
    cl = users.get(c["claimant_id"])
    return {**c, "item": it["nama"] if it else None,
            "claimant": cl["nama"] if cl else None}


def new_id(key):
    n = _next[key]
    _next[key] += 1
    return n


def int_or_0(v):
    try:
        return int(v)
    except (TypeError, ValueError):
        return 0


# ------------------------------- AUTH ---------------------------------------
@app.get("/api/health")
def health():
    return jsonify({"status": "ok"})


@app.post("/api/register")
def register():
    d = request.get_json(silent=True) or {}
    nama = d.get("nama", "").strip()
    email = d.get("email", "").strip().lower()
    pw = d.get("password", "")
    if not nama or not email or len(pw) < 6:
        return err("Nama, email, dan password (min. 6 karakter) wajib diisi")
    if any(u["email"] == email for u in users.values()):
        return err("Email sudah terdaftar", 409)
    uid = new_id("users")
    users[uid] = {"id": uid, "nama": nama, "email": email,
                  "password": generate_password_hash(pw), "role": "mahasiswa"}
    return jsonify(public_user(users[uid])), 201


@app.post("/api/login")
def login():
    d = request.get_json(silent=True) or {}
    email, pw = d.get("email", "").strip().lower(), d.get("password", "")
    for u in users.values():
        if u["email"] == email and check_password_hash(u["password"], pw):
            tok = secrets.token_hex(16)
            tokens[tok] = u["id"]
            return jsonify({"token": tok, "user": public_user(u)})
    return err("Email atau password salah", 401)


@app.get("/api/me")
def me():
    u = current_user()
    return jsonify(public_user(u)) if u else err("Belum login", 401)


# ------------------------------- USERS --------------------------------------
@app.get("/api/users")
def list_users():
    u = current_user()
    if not u or u["role"] != "admin":
        return err("Hanya admin", 403)
    return jsonify([public_user(x) for x in users.values()])


@app.get("/api/users/<int:uid>")
def get_user(uid):
    if uid not in users:
        return err("User tidak ditemukan", 404)
    return jsonify(public_user(users[uid]))


@app.put("/api/users/<int:uid>")
def update_user(uid):
    u = current_user()
    if not u or (u["id"] != uid and u["role"] != "admin"):
        return err("Tidak diizinkan", 403)
    if uid not in users:
        return err("User tidak ditemukan", 404)
    d = request.get_json(silent=True) or {}
    if d.get("nama"):
        users[uid]["nama"] = d["nama"]
    if d.get("email"):
        users[uid]["email"] = d["email"].lower()
    if d.get("role") in ("mahasiswa", "admin") and u["role"] == "admin":
        users[uid]["role"] = d["role"]
    return jsonify(public_user(users[uid]))


@app.delete("/api/users/<int:uid>")
def delete_user(uid):
    u = current_user()
    if not u or u["role"] != "admin":
        return err("Hanya admin", 403)
    if users.pop(uid, None) is None:
        return err("User tidak ditemukan", 404)
    return jsonify({"deleted": uid})


# ----------------------------- CATEGORIES -----------------------------------
@app.get("/api/categories")
def list_categories():
    return jsonify(list(categories.values()))


@app.post("/api/categories")
def create_category():
    u = current_user()
    if not u or u["role"] != "admin":
        return err("Hanya admin", 403)
    nama = (request.get_json(silent=True) or {}).get("nama", "").strip()
    if not nama:
        return err("Nama kategori wajib diisi")
    cid = new_id("categories")
    categories[cid] = {"id": cid, "nama": nama}
    return jsonify(categories[cid]), 201


@app.get("/api/categories/<int:cid>")
def get_category(cid):
    return jsonify(categories[cid]) if cid in categories else err("Kategori tidak ditemukan", 404)


@app.put("/api/categories/<int:cid>")
def update_category(cid):
    u = current_user()
    if not u or u["role"] != "admin":
        return err("Hanya admin", 403)
    if cid not in categories:
        return err("Kategori tidak ditemukan", 404)
    nama = (request.get_json(silent=True) or {}).get("nama", "").strip()
    if not nama:
        return err("Nama kategori wajib diisi")
    categories[cid]["nama"] = nama
    return jsonify(categories[cid])


@app.delete("/api/categories/<int:cid>")
def delete_category(cid):
    u = current_user()
    if not u or u["role"] != "admin":
        return err("Hanya admin", 403)
    if any(i["category_id"] == cid for i in items.values()):
        return err("Kategori masih dipakai oleh barang", 409)
    if categories.pop(cid, None) is None:
        return err("Kategori tidak ditemukan", 404)
    return jsonify({"deleted": cid})


# -------------------------------- ITEMS -------------------------------------
@app.get("/api/items")
def list_items():
    q = request.args.get("q", "").lower()
    cat = request.args.get("category_id", type=int)
    st = request.args.get("status")
    out = []
    for i in items.values():
        if q and q not in (i["nama"] + " " + i["deskripsi"] + " " + i["lokasi"]).lower():
            continue
        if cat and i["category_id"] != cat:
            continue
        if st and i["status"] != st:
            continue
        out.append(view_item(i))
    return jsonify(out)


@app.post("/api/items")
def create_item():
    u = current_user()
    if not u:
        return err("Login dulu", 401)
    d = request.get_json(silent=True) or {}
    if not d.get("nama") or not d.get("lokasi"):
        return err("Nama dan lokasi wajib diisi")
    if d.get("status", "hilang") not in ("hilang", "ditemukan"):
        return err("Status awal harus hilang atau ditemukan")
    if int_or_0(d.get("category_id")) not in categories:
        return err("Kategori tidak valid")
    iid = new_id("items")
    items[iid] = {"id": iid, "nama": d["nama"], "deskripsi": d.get("deskripsi", ""),
                  "lokasi": d["lokasi"], "tanggal": d.get("tanggal") or date.today().isoformat(),
                  "status": d.get("status", "hilang"), "category_id": int(d["category_id"]),
                  "reporter_id": u["id"]}
    return jsonify(view_item(items[iid])), 201


@app.get("/api/items/<int:iid>")
def get_item(iid):
    return jsonify(view_item(items[iid])) if iid in items else err("Barang tidak ditemukan", 404)


@app.put("/api/items/<int:iid>")
def update_item(iid):
    u = current_user()
    if not u:
        return err("Login dulu", 401)
    it = items.get(iid)
    if not it:
        return err("Barang tidak ditemukan", 404)
    if it["reporter_id"] != u["id"] and u["role"] != "admin":
        return err("Hanya pelapor/admin", 403)
    d = request.get_json(silent=True) or {}
    for k in ("nama", "deskripsi", "lokasi", "tanggal"):
        if k in d:
            it[k] = d[k]
    if int_or_0(d.get("category_id")) in categories:
        it["category_id"] = int(d["category_id"])
    if d.get("status") in ITEM_STATUS:
        it["status"] = d["status"]
    return jsonify(view_item(it))


@app.delete("/api/items/<int:iid>")
def delete_item(iid):
    u = current_user()
    if not u:
        return err("Login dulu", 401)
    it = items.get(iid)
    if not it:
        return err("Barang tidak ditemukan", 404)
    if it["reporter_id"] != u["id"] and u["role"] != "admin":
        return err("Hanya pelapor/admin", 403)
    del items[iid]
    for cid in [c for c, v in claims.items() if v["item_id"] == iid]:
        del claims[cid]
    return jsonify({"deleted": iid})


# ------------------------------- CLAIMS -------------------------------------
@app.get("/api/claims")
def list_claims():
    u = current_user()
    if not u:
        return err("Login dulu", 401)
    data = claims.values() if u["role"] == "admin" else [c for c in claims.values() if c["claimant_id"] == u["id"]]
    return jsonify([view_claim(c) for c in data])


@app.post("/api/claims")
def create_claim():
    u = current_user()
    if not u:
        return err("Login dulu", 401)
    d = request.get_json(silent=True) or {}
    it = items.get(int_or_0(d.get("item_id")))
    if not it:
        return err("Barang tidak ditemukan", 404)
    if it["status"] == "dikembalikan":
        return err("Barang sudah dikembalikan", 409)
    if not d.get("bukti"):
        return err("Bukti kepemilikan wajib diisi")
    cid = new_id("claims")
    claims[cid] = {"id": cid, "item_id": it["id"], "claimant_id": u["id"],
                   "bukti": d["bukti"], "status": "menunggu"}
    return jsonify(view_claim(claims[cid])), 201


@app.get("/api/claims/<int:cid>")
def get_claim(cid):
    return jsonify(view_claim(claims[cid])) if cid in claims else err("Klaim tidak ditemukan", 404)


@app.put("/api/claims/<int:cid>")
def update_claim(cid):
    u = current_user()
    c = claims.get(cid)
    if not u:
        return err("Login dulu", 401)
    if not c:
        return err("Klaim tidak ditemukan", 404)
    if c["claimant_id"] != u["id"] and u["role"] != "admin":
        return err("Tidak diizinkan", 403)
    if c["status"] != "menunggu":
        return err("Klaim sudah diproses", 409)
    bukti = (request.get_json(silent=True) or {}).get("bukti")
    if bukti:
        c["bukti"] = bukti
    return jsonify(view_claim(c))


@app.delete("/api/claims/<int:cid>")
def delete_claim(cid):
    u = current_user()
    c = claims.get(cid)
    if not u:
        return err("Login dulu", 401)
    if not c:
        return err("Klaim tidak ditemukan", 404)
    if c["claimant_id"] != u["id"] and u["role"] != "admin":
        return err("Tidak diizinkan", 403)
    del claims[cid]
    return jsonify({"deleted": cid})


@app.post("/api/claims/<int:cid>/verify")
def verify_claim(cid):
    """Fitur lintas entitas (Claim + Item): admin menyetujui/menolak klaim."""
    u = current_user()
    if not u or u["role"] != "admin":
        return err("Hanya admin", 403)
    c = claims.get(cid)
    if not c:
        return err("Klaim tidak ditemukan", 404)
    decision = (request.get_json(silent=True) or {}).get("decision")
    if decision not in ("disetujui", "ditolak"):
        return err("decision harus 'disetujui' atau 'ditolak'")
    c["status"] = decision
    if decision == "disetujui":
        items[c["item_id"]]["status"] = "dikembalikan"
        for other in claims.values():
            if other["item_id"] == c["item_id"] and other["id"] != cid and other["status"] == "menunggu":
                other["status"] = "ditolak"
    return jsonify(view_claim(c))


# ------------------------------ DASHBOARD -----------------------------------
@app.get("/api/dashboard")
def dashboard():
    per_status = {s: 0 for s in ("hilang", "ditemukan", "dikembalikan")}
    per_cat = {c["nama"]: 0 for c in categories.values()}
    for i in items.values():
        per_status[i["status"]] += 1
        if i["category_id"] in categories:
            per_cat[categories[i["category_id"]]["nama"]] += 1
    recent = [view_claim(c) for c in list(claims.values())[-3:]][::-1]
    return jsonify({
        "total_users": len(users), "total_items": len(items),
        "total_claims": len(claims),
        "claims_menunggu": sum(1 for c in claims.values() if c["status"] == "menunggu"),
        "per_status": per_status, "per_category": per_cat,
        "aktivitas": [f"{c['claimant']} mengklaim {c['item']} ({c['status']})" for c in recent],
    })


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", 5000)))
