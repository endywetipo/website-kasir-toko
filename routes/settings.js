/**
 * routes/settings.js
 * Endpoint REST API untuk pengaturan toko (nama & alamat untuk nota).
 *
 *   GET /api/settings  -> ambil pengaturan
 *   PUT /api/settings  -> ubah pengaturan
 */

const express = require("express");
const db = require("../db/database");

const router = express.Router();

router.get("/", (req, res) => {
  const settings = db.prepare("SELECT storeName, storeAddress FROM settings WHERE id = 1").get();
  res.json(settings);
});

router.put("/", (req, res) => {
  const storeName = (req.body.storeName || "").trim() || "Toko Saya";
  const storeAddress = (req.body.storeAddress || "").trim();
  db.prepare("UPDATE settings SET storeName = ?, storeAddress = ? WHERE id = 1").run(storeName, storeAddress);
  res.json({ storeName, storeAddress });
});

module.exports = router;
