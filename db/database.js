/**
 * db/database.js
 * Membuat koneksi SQLite dan menyiapkan skema tabel jika belum ada.
 * File database disimpan di db/kasir.db (dibuat otomatis saat server pertama kali jalan).
 */

const path = require("path");
const Database = require("better-sqlite3");

const dbPath = path.join(__dirname, "kasir.db");
const db = new Database(dbPath);

db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    price INTEGER NOT NULL,
    stock INTEGER NOT NULL DEFAULT 0,
    image TEXT DEFAULT '',
    createdAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS transactions (
    id TEXT PRIMARY KEY,
    date TEXT NOT NULL,
    items TEXT NOT NULL,
    subtotal INTEGER NOT NULL,
    discount INTEGER NOT NULL DEFAULT 0,
    total INTEGER NOT NULL,
    paid INTEGER NOT NULL,
    change INTEGER NOT NULL,
    paymentMethod TEXT NOT NULL DEFAULT 'Tunai'
  );

  CREATE TABLE IF NOT EXISTS settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    storeName TEXT NOT NULL DEFAULT 'Toko Saya',
    storeAddress TEXT NOT NULL DEFAULT ''
  );
`);

// Pastikan selalu ada satu baris pengaturan (id = 1).
const settingsRow = db.prepare("SELECT * FROM settings WHERE id = 1").get();
if (!settingsRow) {
  db.prepare("INSERT INTO settings (id, storeName, storeAddress) VALUES (1, 'Toko Saya', '')").run();
}

// Seed contoh produk hanya jika tabel produk masih kosong (memudahkan demo pertama kali).
const productCount = db.prepare("SELECT COUNT(*) AS c FROM products").get().c;
if (productCount === 0) {
  const today = new Date().toISOString().slice(0, 10);
  const insert = db.prepare(
    "INSERT INTO products (name, category, price, stock, image, createdAt) VALUES (?, ?, ?, ?, '', ?)"
  );
  const seed = db.transaction((rows) => {
    rows.forEach((r) => insert.run(r.name, r.category, r.price, r.stock, today));
  });
  seed([
    { name: "Kopi Hitam", category: "Minuman", price: 5000, stock: 30 },
    { name: "Teh Manis", category: "Minuman", price: 4000, stock: 30 },
    { name: "Roti Cokelat", category: "Makanan", price: 8000, stock: 15 },
    { name: "Mie Goreng", category: "Makanan", price: 12000, stock: 10 },
    { name: "Air Mineral", category: "Minuman", price: 3000, stock: 40 },
  ]);
}

module.exports = db;
