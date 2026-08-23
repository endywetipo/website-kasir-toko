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
  };

  payBtn.disabled = true;
  try {
    const transaction = await Api.checkout(payload);

    clearCart();
    await refreshProductViews();
    await refreshTransactionsCache();
    renderHistoryTable();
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

  const sorted = [...transactions].sort((a, b) => new Date(b.date) - new Date(a.date));
  tbody.innerHTML = sorted.map((t) => `
    <tr>
      <td class="cell-price">${t.id}</td>
      <td>${formatDateTime(t.date)}</td>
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

function openReceiptById(transactionId) {
  const transaction = transactions.find((t) => t.id === transactionId);
  if (transaction) openReceiptModal(transaction);
}
