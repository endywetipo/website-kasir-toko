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
    paymentMethod TEXT NOT NULL DEFAULT 'Tunai',
    customer TEXT NOT NULL DEFAULT 'Umum'
  );

  CREATE TABLE IF NOT EXISTS settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    storeName TEXT NOT NULL DEFAULT 'Toko Saya',
    storeAddress TEXT NOT NULL DEFAULT ''
  );
`);

// Migrasi ringan untuk database lama yang dibuat sebelum kolom pelanggan ditambahkan.
const transactionColumns = db.prepare("PRAGMA table_info(transactions)").all().map((column) => column.name);
if (!transactionColumns.includes("customer")) {
  db.exec("ALTER TABLE transactions ADD COLUMN customer TEXT NOT NULL DEFAULT 'Umum'");
}

// Gambar katalog demo: dipakai untuk produk awal dan mengisi data lama yang masih kosong.
const defaultProductImages = {
  1: "https://images.unsplash.com/photo-1512568400610-62da28bc8a13?auto=format&fit=crop&w=900&q=85",
  2: "https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=900&q=85",
  3: "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=900&q=85",
  4: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=900&q=85",
  5: "https://images.unsplash.com/photo-1548839140-29a749e1cf4d?auto=format&fit=crop&w=900&q=85"
};
Object.entries(defaultProductImages).forEach(([id, image]) => {
  db.prepare("UPDATE products SET image = ? WHERE id = ? AND (image IS NULL OR image = '')").run(image, Number(id));
});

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
    "INSERT INTO products (name, category, price, stock, image, createdAt) VALUES (?, ?, ?, ?, ?, ?)"
  );
  const seed = db.transaction((rows) => {
    rows.forEach((r) => insert.run(r.name, r.category, r.price, r.stock, defaultProductImages[r.id] || '', today));
  });
  seed([
    { id: 1, name: "Kopi Hitam", category: "Minuman", price: 5000, stock: 30 },
    { id: 2, name: "Teh Manis", category: "Minuman", price: 4000, stock: 30 },
    { id: 3, name: "Roti Cokelat", category: "Makanan", price: 8000, stock: 15 },
    { id: 4, name: "Mie Goreng", category: "Makanan", price: 12000, stock: 10 },
    { id: 5, name: "Air Mineral", category: "Minuman", price: 3000, stock: 40 },
  ]);
}

module.exports = db;
