/**
 * routes/products.js
 * Endpoint REST API untuk data produk.
 *
 *   GET    /api/products        -> daftar semua produk
 *   POST   /api/products        -> tambah produk baru
 *   PUT    /api/products/:id    -> ubah produk
 *   DELETE /api/products/:id    -> hapus produk
 */

const express = require("express");
const db = require("../db/database");

const router = express.Router();

function validateProductInput({ name, category, price, stock }) {
  const errors = {};
  if (!name || !String(name).trim()) errors.name = "Nama produk wajib diisi.";
  if (!category || !String(category).trim()) errors.category = "Kategori wajib dipilih.";

  if (price === undefined || price === null || price === "" || isNaN(price)) {
    errors.price = "Harga harus berupa angka.";
  } else if (Number(price) < 0) {
    errors.price = "Harga tidak boleh negatif.";
  }

  if (stock === undefined || stock === null || stock === "" || isNaN(stock)) {
    errors.stock = "Stok harus berupa angka.";
  } else if (Number(stock) < 0) {
    errors.stock = "Stok tidak boleh negatif.";
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

// GET semua produk
router.get("/", (req, res) => {
  const products = db.prepare("SELECT * FROM products ORDER BY id ASC").all();
  res.json(products);
});

// POST tambah produk
router.post("/", (req, res) => {
  const { valid, errors } = validateProductInput(req.body);
  if (!valid) return res.status(400).json({ errors });

  const { name, category, price, stock, image } = req.body;
  const createdAt = new Date().toISOString().slice(0, 10);
  const result = db
    .prepare("INSERT INTO products (name, category, price, stock, image, createdAt) VALUES (?, ?, ?, ?, ?, ?)")
    .run(String(name).trim(), String(category).trim(), Number(price), Number(stock), typeof image === "string" ? image.trim() : "", createdAt);

  const product = db.prepare("SELECT * FROM products WHERE id = ?").get(result.lastInsertRowid);
  res.status(201).json(product);
});

// PUT ubah produk
router.put("/:id", (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare("SELECT * FROM products WHERE id = ?").get(id);
  if (!existing) return res.status(404).json({ message: "Produk tidak ditemukan." });

  const { valid, errors } = validateProductInput(req.body);
  if (!valid) return res.status(400).json({ errors });

  const { name, category, price, stock, image } = req.body;
  db.prepare("UPDATE products SET name = ?, category = ?, price = ?, stock = ?, image = ? WHERE id = ?").run(
    String(name).trim(),
    String(category).trim(),
    Number(price),
    Number(stock),
    typeof image === "string" ? image.trim() : existing.image || "",
    id
  );

  const product = db.prepare("SELECT * FROM products WHERE id = ?").get(id);
  res.json(product);
});

// DELETE hapus produk
router.delete("/:id", (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare("SELECT * FROM products WHERE id = ?").get(id);
  if (!existing) return res.status(404).json({ message: "Produk tidak ditemukan." });

  db.prepare("DELETE FROM products WHERE id = ?").run(id);
  res.status(204).end();
});

module.exports = router;
