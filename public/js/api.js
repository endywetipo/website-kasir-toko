/**
 * api.js
 * Lapisan komunikasi frontend <-> backend (REST API).
 * Menggantikan storage.js versi sebelumnya yang memakai localStorage.
 * Semua data sekarang tersimpan di database SQLite melalui server Express.
 */

const API_BASE = "/api";

async function apiGet(path) {
  const res = await fetch(API_BASE + path);
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw Object.assign(new Error(data.message || "Gagal mengambil data dari server."), data);
  }
  return res.json();
}

async function apiSend(path, method, body) {
  const res = await fetch(API_BASE + path, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw Object.assign(new Error((data && data.message) || "Terjadi kesalahan pada server."), data || {});
  }
  return data;
}

const Api = {
  // Produk
  getProducts: () => apiGet("/products"),
  createProduct: (data) => apiSend("/products", "POST", data),
  updateProduct: (id, data) => apiSend(`/products/${id}`, "PUT", data),
  deleteProduct: (id) => apiSend(`/products/${id}`, "DELETE"),

  // Transaksi
  getTransactions: () => apiGet("/transactions"),
  checkout: (payload) => apiSend("/transactions/checkout", "POST", payload),

  // Pengaturan toko
  getSettings: () => apiGet("/settings"),
  updateSettings: (data) => apiSend("/settings", "PUT", data),
};

/* ---- Tema mode gelap/terang: preferensi tampilan lokal, tetap di localStorage ---- */
function loadTheme() {
  return localStorage.getItem("kasir_theme") || "dark";
}
function saveTheme(theme) {
  localStorage.setItem("kasir_theme", theme);
}
