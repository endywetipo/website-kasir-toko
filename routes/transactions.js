/**
 * routes/transactions.js
 * Endpoint REST API untuk transaksi (riwayat + checkout).
 *
 *   GET  /api/transactions           -> daftar semua transaksi (terbaru dulu)
 *   POST /api/transactions/checkout  -> selesaikan transaksi baru
 */

const express = require("express");
const db = require("../db/database");

const router = express.Router();

function formatRupiah(amount) {
  return "Rp" + Number(amount).toLocaleString("id-ID");
}

function generateTransactionId() {
  const today = new Date();
  const y = today.getFullYear();
  const m = String(today.getMonth() + 1).padStart(2, "0");
  const d = String(today.getDate()).padStart(2, "0");
  const prefix = `TRX-${y}${m}${d}`;
  const countToday = db
    .prepare("SELECT COUNT(*) AS c FROM transactions WHERE id LIKE ?")
    .get(`${prefix}%`).c;
  return `${prefix}-${String(countToday + 1).padStart(3, "0")}`;
}

// GET semua transaksi
router.get("/", (req, res) => {
  const rows = db.prepare("SELECT * FROM transactions ORDER BY date DESC").all();
  const transactions = rows.map((t) => ({ ...t, items: JSON.parse(t.items) }));
  res.json(transactions);
});

// POST checkout: { items: [{ productId, quantity }], paid }
router.post("/checkout", (req, res) => {
  const { items, paid, customer, paymentMethod } = req.body;

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ message: "Keranjang masih kosong." });
  }
  if (paid === undefined || paid === null || paid === "" || isNaN(paid)) {
    return res.status(400).json({ message: "Uang pembayaran harus berupa angka." });
  }

  const normalizedCustomer = String(customer || "Umum").trim().slice(0, 80) || "Umum";
  const allowedPaymentMethods = ["Tunai", "QRIS", "Transfer", "Debit"];
  const normalizedPaymentMethod = allowedPaymentMethods.includes(paymentMethod) ? paymentMethod : "Tunai";

  // Hitung ulang harga & validasi stok di server (jangan percaya harga dari client).
  const cartLines = [];
  for (const line of items) {
    const product = db.prepare("SELECT * FROM products WHERE id = ?").get(line.productId);
    if (!product) {
      return res.status(400).json({ message: `Produk dengan id ${line.productId} tidak ditemukan.` });
    }
    const quantity = Number(line.quantity);
    if (!quantity || quantity <= 0) {
      return res.status(400).json({ message: `Jumlah barang "${product.name}" harus lebih dari nol.` });
    }
    if (quantity > product.stock) {
      return res.status(400).json({ message: `Stok "${product.name}" tidak mencukupi.` });
    }
    cartLines.push({
      productId: product.id,
      name: product.name,
      price: product.price,
      quantity,
      subtotal: product.price * quantity,
    });
  }

  const subtotal = cartLines.reduce((sum, l) => sum + l.subtotal, 0);
  const discount = 0;
  const total = subtotal - discount;
  const paidAmount = Number(paid);

  if (paidAmount < total) {
    const kurang = total - paidAmount;
    return res.status(400).json({ message: `Uang pembayaran masih kurang ${formatRupiah(kurang)}.` });
  }

  const change = paidAmount - total;
  const id = generateTransactionId();
  const date = new Date().toISOString();

  const runCheckout = db.transaction(() => {
    cartLines.forEach((line) => {
      db.prepare("UPDATE products SET stock = stock - ? WHERE id = ?").run(line.quantity, line.productId);
    });
    db.prepare(
      `INSERT INTO transactions (id, date, items, subtotal, discount, total, paid, change, paymentMethod, customer)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(id, date, JSON.stringify(cartLines), subtotal, discount, total, paidAmount, change, normalizedPaymentMethod, normalizedCustomer);
  });
  runCheckout();

  res.status(201).json({
    id,
    date,
    items: cartLines,
    subtotal,
    discount,
    total,
    paid: paidAmount,
    change,
    paymentMethod: normalizedPaymentMethod,
    customer: normalizedCustomer,
  });
});

module.exports = router;
