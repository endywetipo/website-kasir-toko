/**
 * app.js
 * Titik masuk aplikasi: navigasi antar halaman, modal, event listener,
 * dashboard, jam, mode gelap, dan pengaturan toko (kini lewat REST API).
 */

let settingsCache = { storeName: "Toko Saya", storeAddress: "" };

/* ---------- Toast ---------- */
let toastTimer = null;
function showToast(message, type = "") {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.className = "toast is-show" + (type ? ` is-${type}` : "");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove("is-show");
  }, 2600);
}

/* ---------- Modal helpers ---------- */
function openModal(id) {
  document.getElementById(id).classList.add("is-open");
}
function closeModal(id) {
  document.getElementById(id).classList.remove("is-open");
}

/* ---------- Navigasi halaman ---------- */
function goToPage(pageName) {
  document.querySelectorAll(".page").forEach((el) => el.classList.remove("is-active"));
  document.querySelectorAll(".nav-item").forEach((el) => el.classList.remove("is-active"));
  document.getElementById(`page-${pageName}`).classList.add("is-active");
  document.querySelector(`.nav-item[data-page="${pageName}"]`).classList.add("is-active");
  closeSidebarMobile();

  if (pageName === "dashboard") updateDashboardStats();
  if (pageName === "transaksi") renderProductGrid();
  if (pageName === "produk") renderProductViews();
  if (pageName === "riwayat") renderHistoryTable();
}

function closeSidebarMobile() {
  document.getElementById("sidebar").classList.remove("is-open");
  document.getElementById("sidebarScrim").classList.remove("is-open");
}

/* ---------- Dashboard ---------- */
function updateDashboardStats() {
  const today = new Date().toDateString();
  const todaysTrx = transactions.filter((t) => new Date(t.date).toDateString() === today);
  const revenue = todaysTrx.reduce((sum, t) => sum + t.total, 0);

  document.getElementById("statTrxCount").textContent = todaysTrx.length;
  document.getElementById("statRevenue").textContent = formatRupiah(revenue);
  document.getElementById("statProductCount").textContent = products.length;

  const qtyByProduct = {};
  transactions.forEach((t) => {
    t.items.forEach((item) => {
      qtyByProduct[item.name] = (qtyByProduct[item.name] || 0) + item.quantity;
    });
  });
  const topEntry = Object.entries(qtyByProduct).sort((a, b) => b[1] - a[1])[0];
  document.getElementById("statTopProduct").textContent = topEntry ? `${topEntry[0]} (${topEntry[1]}x)` : "—";

  const recentList = document.getElementById("recentTrxList");
  const recent = getRecentTransactions(5);
  if (recent.length === 0) {
    recentList.innerHTML = `<p class="empty-hint">Belum ada transaksi hari ini.</p>`;
  } else {
    recentList.innerHTML = recent.map((t) => `
      <div class="recent-row">
        <span class="rid">${t.id}</span>
        <span>${t.items.length} item</span>
        <span class="ramt">${formatRupiah(t.total)}</span>
      </div>
    `).join("");
  }
}

/* ---------- Jam & tanggal ---------- */
function updateClock() {
  const now = new Date();
  document.getElementById("clock").textContent = now.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
}
function updateTodayDate() {
  const now = new Date();
  document.getElementById("todayDate").textContent = now.toLocaleDateString("id-ID", {
    weekday: "long", day: "2-digit", month: "long", year: "numeric",
  });
}

/* ---------- Mode gelap ---------- */
function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme === "light" ? "light" : "dark");
}
function toggleTheme() {
  const current = loadTheme();
  const next = current === "light" ? "dark" : "light";
  saveTheme(next);
  applyTheme(next);
}

/* ---------- Pengaturan toko ---------- */
function applySettingsToUI() {
  document.getElementById("storeName").textContent = settingsCache.storeName || "Toko Saya";
  document.getElementById("receiptStoreName").textContent = settingsCache.storeName || "Toko Saya";
}

/* ---------- Event binding ---------- */
function bindEvents() {
  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.addEventListener("click", () => goToPage(btn.dataset.page));
  });
  document.querySelectorAll("[data-goto]").forEach((btn) => {
    btn.addEventListener("click", () => goToPage(btn.dataset.goto));
  });

  document.getElementById("menuToggle").addEventListener("click", () => {
    document.getElementById("sidebar").classList.toggle("is-open");
    document.getElementById("sidebarScrim").classList.toggle("is-open");
  });
  document.getElementById("sidebarScrim").addEventListener("click", closeSidebarMobile);

  document.getElementById("darkModeToggle").addEventListener("click", toggleTheme);

  updateClock();
  setInterval(updateClock, 1000 * 30);
  updateTodayDate();

  /* ----- Halaman Transaksi ----- */
  document.getElementById("trxSearch").addEventListener("input", renderProductGrid);
  document.getElementById("trxCategoryFilter").addEventListener("change", renderProductGrid);

  document.getElementById("trxProductGrid").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-add-to-cart]");
    if (btn) addToCart(Number(btn.dataset.addToCart));
  });

  document.getElementById("cartItems").addEventListener("click", (e) => {
    const plus = e.target.closest("[data-qty-plus]");
    const minus = e.target.closest("[data-qty-minus]");
    const remove = e.target.closest("[data-remove-cart]");
    if (plus) changeCartQuantity(Number(plus.dataset.qtyPlus), 1);
    if (minus) changeCartQuantity(Number(minus.dataset.qtyMinus), -1);
    if (remove) removeFromCart(Number(remove.dataset.removeCart));
  });

  document.getElementById("paidInput").addEventListener("input", () => {
    document.getElementById("paidError").hidden = true;
    updateChange();
  });

  document.getElementById("clearCartBtn").addEventListener("click", () => {
    if (cart.length === 0) return;
    clearCart();
    showToast("Keranjang dikosongkan.");
  });

  document.getElementById("payBtn").addEventListener("click", completeTransaction);

  /* ----- Halaman Produk ----- */
  document.getElementById("productSearch").addEventListener("input", (e) => {
    productSearchTerm = e.target.value;
    renderProductTable();
  });
  document.getElementById("productCategoryFilter").addEventListener("change", (e) => {
    productCategoryTerm = e.target.value;
    renderProductTable();
  });

  document.getElementById("addProductBtn").addEventListener("click", () => openProductModal());

  document.getElementById("productTableBody").addEventListener("click", (e) => {
    const editBtn = e.target.closest("[data-edit-product]");
    const delBtn = e.target.closest("[data-delete-product]");
    if (editBtn) openProductModal(Number(editBtn.dataset.editProduct));
    if (delBtn) openDeleteConfirm(Number(delBtn.dataset.deleteProduct));
  });

  document.getElementById("productForm").addEventListener("submit", handleProductFormSubmit);
  document.getElementById("productCancelBtn").addEventListener("click", () => closeModal("productModalOverlay"));
  document.getElementById("productModalClose").addEventListener("click", () => closeModal("productModalOverlay"));

  document.getElementById("confirmCancelBtn").addEventListener("click", () => closeModal("confirmModalOverlay"));
  document.getElementById("confirmModalClose").addEventListener("click", () => closeModal("confirmModalOverlay"));
  document.getElementById("confirmDeleteBtn").addEventListener("click", async () => {
    if (deleteTargetProductId !== null) {
      try {
        await deleteProductById(deleteTargetProductId);
        renderProductViews();
        showToast("Produk dihapus.");
      } catch (err) {
        showToast(err.message || "Gagal menghapus produk.", "error");
      }
    }
    closeModal("confirmModalOverlay");
  });

  /* ----- Halaman Riwayat ----- */
  document.getElementById("historyTableBody").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-view-receipt]");
    if (btn) openReceiptById(btn.dataset.viewReceipt);
  });

  /* ----- Modal nota ----- */
  document.getElementById("receiptCloseBtn").addEventListener("click", () => closeModal("receiptModalOverlay"));
  document.getElementById("receiptModalClose").addEventListener("click", () => closeModal("receiptModalOverlay"));
  document.getElementById("receiptPrintBtn").addEventListener("click", () => window.print());

  /* ----- Pengaturan toko ----- */
  document.getElementById("settingsBtn").addEventListener("click", () => {
    document.getElementById("settingStoreName").value = settingsCache.storeName || "";
    document.getElementById("settingStoreAddress").value = settingsCache.storeAddress || "";
    openModal("settingsModalOverlay");
  });
  document.getElementById("settingsCancelBtn").addEventListener("click", () => closeModal("settingsModalOverlay"));
  document.getElementById("settingsModalClose").addEventListener("click", () => closeModal("settingsModalOverlay"));
  document.getElementById("settingsForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const payload = {
      storeName: document.getElementById("settingStoreName").value.trim() || "Toko Saya",
      storeAddress: document.getElementById("settingStoreAddress").value.trim(),
    };
    try {
      settingsCache = await Api.updateSettings(payload);
      applySettingsToUI();
      closeModal("settingsModalOverlay");
      showToast("Pengaturan toko disimpan.");
    } catch (err) {
      showToast(err.message || "Gagal menyimpan pengaturan.", "error");
    }
  });

  document.querySelectorAll(".modal-overlay").forEach((overlay) => {
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) overlay.classList.remove("is-open");
    });
  });
}

/* ---------- Modal produk: buka & submit ---------- */
function openProductModal(id) {
  const form = document.getElementById("productForm");
  form.reset();
  ["errProductName", "errProductCategory", "errProductPrice", "errProductStock"].forEach((elId) => {
    document.getElementById(elId).hidden = true;
  });

  if (id) {
    const product = findProduct(id);
    if (!product) return;
    document.getElementById("productModalTitle").textContent = "Edit Produk";
    document.getElementById("productId").value = product.id;
    document.getElementById("productName").value = product.name;
    document.getElementById("productCategory").value = product.category;
    document.getElementById("productPrice").value = product.price;
    document.getElementById("productStock").value = product.stock;
  } else {
    document.getElementById("productModalTitle").textContent = "Tambah Produk";
    document.getElementById("productId").value = "";
  }
  openModal("productModalOverlay");
}

async function handleProductFormSubmit(e) {
  e.preventDefault();
  const data = {
    id: document.getElementById("productId").value,
    name: document.getElementById("productName").value,
    category: document.getElementById("productCategory").value,
    price: document.getElementById("productPrice").value,
    stock: document.getElementById("productStock").value,
  };

  const { valid, errors } = validateProduct(data);
  const errorMap = {
    name: "errProductName",
    category: "errProductCategory",
    price: "errProductPrice",
    stock: "errProductStock",
  };
  Object.entries(errorMap).forEach(([field, elId]) => {
    const el = document.getElementById(elId);
    if (errors[field]) {
      el.textContent = errors[field];
      el.hidden = false;
    } else {
      el.hidden = true;
    }
  });
  if (!valid) return;

  const submitBtn = e.target.querySelector('button[type="submit"]');
  submitBtn.disabled = true;
  try {
    await upsertProduct(data);
    renderProductViews();
    closeModal("productModalOverlay");
    showToast(data.id ? "Produk diperbarui." : "Produk ditambahkan.");
  } catch (err) {
    // Server juga memvalidasi ulang; tampilkan error dari server jika ada.
    if (err.errors) {
      Object.entries(errorMap).forEach(([field, elId]) => {
        const el = document.getElementById(elId);
        if (err.errors[field]) {
          el.textContent = err.errors[field];
          el.hidden = false;
        }
      });
    } else {
      showToast(err.message || "Gagal menyimpan produk.", "error");
    }
  } finally {
    submitBtn.disabled = false;
  }
}

function openDeleteConfirm(id) {
  const product = findProduct(id);
  if (!product) return;
  deleteTargetProductId = id;
  document.getElementById("confirmText").textContent = `Produk "${product.name}" akan dihapus secara permanen.`;
  openModal("confirmModalOverlay");
}

/* ---------- Inisialisasi ---------- */
async function init() {
  applyTheme(loadTheme());
  bindEvents();

  try {
    const [, ] = await Promise.all([refreshProductsCache(), refreshTransactionsCache()]);
    settingsCache = await Api.getSettings();
  } catch (err) {
    showToast("Tidak dapat terhubung ke server. Pastikan server sudah berjalan.", "error");
    console.error(err);
  }

  applySettingsToUI();
  renderProductViews();
  renderCart();
  renderHistoryTable();
  updateDashboardStats();
}

document.addEventListener("DOMContentLoaded", init);
