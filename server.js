/**
 * server.js
 * Entry point aplikasi full-stack Website Kasir Sederhana.
 * Menjalankan Express, menghubungkan API REST, dan menyajikan file frontend statis.
 */

const path = require("path");
const express = require("express");
const cors = require("cors");

const productsRouter = require("./routes/products");
const transactionsRouter = require("./routes/transactions");
const settingsRouter = require("./routes/settings");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// REST API
app.use("/api/products", productsRouter);
app.use("/api/transactions", transactionsRouter);
app.use("/api/settings", settingsRouter);

// Frontend statis (HTML/CSS/JS)
app.use(express.static(path.join(__dirname, "public")));

app.listen(PORT, () => {
  console.log(`Website Kasir Sederhana berjalan di http://localhost:${PORT}`);
});
