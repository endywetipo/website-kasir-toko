/**
 * transactions.js
 * Menyelesaikan transaksi lewat API (server yang menghitung ulang harga,
 * memvalidasi stok, dan menyimpan ke database), lalu merender riwayat & nota.
 */

let transactions = [];

async function refreshTransactionsCache() {
  transactions = await Api.getTransactions();
}

/** Validasi cepat sisi klien sebelum memanggil API (server tetap jadi sumber kebenaran). */
function quickValidateCheckout(paidRaw) {
  if (cart.length === 0) return "Keranjang masih kosong.";
  if (paidRaw === "" || paidRaw === null || isNaN(paidRaw)) return "Uang pembayaran harus berupa angka.";
  return null;
}

async function completeTransaction() {
  const paidInput = document.getElementById("paidInput");
  const paidRaw = paidInput.value;
  const errorEl = document.getElementById("paidError");
  const payBtn = document.getElementById("payBtn");

  const quickError = quickValidateCheckout(paidRaw);
  if (quickError) {
    errorEl.textContent = quickError;
    errorEl.hidden = false;
    showToast(quickError, "error");
    return;
  }
  errorEl.hidden = true;

  const payload = {
    items: cart.map((item) => ({ productId: item.productId, quantity: item.quantity })),
    paid: Number(paidRaw),
    customer: document.getElementById("customerInput").value.trim() || "Umum",
    paymentMethod: document.getElementById("paymentMethodInput").value,
  };

  payBtn.disabled = true;
  try {
    const transaction = await Api.checkout(payload);

    clearCart();
    await refreshProductViews();
    await refreshTransactionsCache();
    renderHistoryTable();
    document.getElementById("customerInput").value = "Umum";
    document.getElementById("paymentMethodInput").value = "Tunai";
    showToast(`Transaksi ${transaction.id} berhasil.`, "success");
    openReceiptModal(transaction);
  } catch (err) {
    const message = err.message || "Transaksi gagal, silakan coba lagi.";
    errorEl.textContent = message;
    errorEl.hidden = false;
    showToast(message, "error");
  } finally {
    payBtn.disabled = false;
  }
}

/* ---------- Riwayat ---------- */

function formatDateTime(isoString) {
  const d = new Date(isoString);
  return d.toLocaleString("id-ID", {
    day: "2-digit", month: "long", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

function renderHistoryTable() {
  const tbody = document.getElementById("historyTableBody");
  const emptyHint = document.getElementById("historyEmptyHint");

  if (transactions.length === 0) {
    tbody.innerHTML = "";
    emptyHint.hidden = false;
    return;
  }
  emptyHint.hidden = true;

  const query = (document.getElementById("historySearch")?.value || "").trim().toLowerCase();
  const filtered = transactions.filter((t) => !query || `${t.id} ${t.customer || "Umum"} ${t.paymentMethod || "Tunai"}`.toLowerCase().includes(query));
  if (filtered.length === 0) {
    tbody.innerHTML = "";
    emptyHint.hidden = false;
    emptyHint.textContent = query ? "Tidak ada transaksi yang cocok dengan pencarian." : "Belum ada transaksi.";
    return;
  }
  const sorted = [...filtered].sort((a, b) => new Date(b.date) - new Date(a.date));
  tbody.innerHTML = sorted.map((t) => `
    <tr>
      <td class="cell-price">${t.id}</td>
      <td>${formatDateTime(t.date)}</td>
      <td>${escapeHtml(t.customer || "Umum")}</td>
      <td><span class="payment-pill">${escapeHtml(t.paymentMethod || "Tunai")}</span></td>
      <td>${t.items.length} item</td>
      <td class="cell-total">${formatRupiah(t.total)}</td>
      <td class="cell-price">${formatRupiah(t.paid)}</td>
      <td class="cell-price">${formatRupiah(t.change)}</td>
      <td>
        <div class="cell-actions">
          <button class="table-icon-btn" data-view-receipt="${t.id}">Lihat Nota</button>
        </div>
      </td>
    </tr>
  `).join("");
}

function getRecentTransactions(limit = 5) {
  return [...transactions].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, limit);
}

/* ---------- Nota ---------- */

function openReceiptModal(transaction) {
  document.getElementById("rpStore").textContent = (settingsCache.storeName || "Toko Saya").toUpperCase();
  document.getElementById("rpAddress").textContent = settingsCache.storeAddress || "";
  document.getElementById("rpTrxId").textContent = `No. Transaksi: ${transaction.id}`;
  document.getElementById("rpTrxDate").textContent = `Tanggal: ${formatDateTime(transaction.date)}`;
  document.getElementById("rpCustomer").textContent = `Pelanggan: ${transaction.customer || "Umum"}`;
  document.getElementById("rpPaymentMethod").textContent = `Pembayaran: ${transaction.paymentMethod || "Tunai"}`;
  document.getElementById("rpItems").innerHTML = transaction.items.map((item) => `
    <div class="receipt-print-item-row">
      <span>${escapeHtml(item.name)} x${item.quantity}</span>
      <span>${formatRupiah(item.subtotal)}</span>
    </div>
  `).join("");
  document.getElementById("rpTotal").textContent = formatRupiah(transaction.total);
  document.getElementById("rpPaid").textContent = formatRupiah(transaction.paid);
  document.getElementById("rpChange").textContent = formatRupiah(transaction.change);

  openModal("receiptModalOverlay");
}

function exportHistoryCsv() {
  if (!transactions.length) {
    showToast("Belum ada transaksi untuk diekspor.", "error");
    return;
  }
  const headers = ["No. Transaksi", "Tanggal", "Pelanggan", "Metode Pembayaran", "Total", "Dibayar", "Kembalian"];
  const rows = transactions.map((t) => [t.id, formatDateTime(t.date), t.customer || "Umum", t.paymentMethod || "Tunai", t.total, t.paid, t.change]);
  const csv = [headers, ...rows].map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(",")).join("\\n");
  const blob = new Blob(["\\ufeff" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `riwayat-transaksi-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
  showToast("Riwayat transaksi berhasil diekspor.", "success");
}

function openReceiptById(transactionId) {
  const transaction = transactions.find((t) => t.id === transactionId);
  if (transaction) openReceiptModal(transaction);
}
