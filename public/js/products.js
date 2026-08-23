/**
 * products.js
 * Mengelola data produk lewat REST API (bukan lagi localStorage langsung).
 * `products` adalah cache lokal hasil fetch dari server, dipakai untuk rendering.
 */

let products = [];
let productSearchTerm = "";
let productCategoryTerm = "";
let deleteTargetProductId = null;
const placeholderProductImage = "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=900&q=85";

function getProductImage(product) {
  return product.image || placeholderProductImage;
}

function formatRupiah(amount) {
  const n = Number(amount) || 0;
  return "Rp" + n.toLocaleString("id-ID");
}

function findProduct(id) {
  return products.find((p) => p.id === id);
}

function getCategories() {
  const set = new Set(products.map((p) => p.category).filter(Boolean));
  return Array.from(set).sort();
}

/** Validasi sisi klien untuk umpan balik instan (server tetap memvalidasi ulang). */
function validateProduct({ name, category, price, stock }) {
  const errors = {};
  if (!name || !name.trim()) errors.name = "Nama produk wajib diisi.";
  if (!category || !category.trim()) errors.category = "Kategori wajib dipilih.";
  if (price === "" || price === null || isNaN(price)) {
    errors.price = "Harga harus berupa angka.";
  } else if (Number(price) < 0) {
    errors.price = "Harga tidak boleh negatif.";
  }
  if (stock === "" || stock === null || isNaN(stock)) {
    errors.stock = "Stok harus berupa angka.";
  } else if (Number(stock) < 0) {
    errors.stock = "Stok tidak boleh negatif.";
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

async function refreshProductsCache() {
  products = await Api.getProducts();
}

/** Simpan produk baru atau perbarui produk lama lewat API. Melempar error jika server menolak. */
async function upsertProduct(data) {
  const payload = {
    name: data.name.trim(),
    category: data.category.trim(),
    price: Number(data.price),
    stock: Number(data.stock),
  };
  if (data.id) {
    await Api.updateProduct(Number(data.id), payload);
  } else {
    await Api.createProduct(payload);
  }
  await refreshProductsCache();
}

async function deleteProductById(id) {
  await Api.deleteProduct(id);
  await refreshProductsCache();
}

function getFilteredProducts(searchTerm, categoryTerm) {
  const term = (searchTerm || "").trim().toLowerCase();
  return products.filter((p) => {
    const matchesSearch = !term || p.name.toLowerCase().includes(term);
    const matchesCategory = !categoryTerm || p.category === categoryTerm;
    return matchesSearch && matchesCategory;
  });
}

/* ---------- Rendering: halaman Produk ---------- */

function renderCategoryOptions() {
  const categories = getCategories();
  [document.getElementById("trxCategoryFilter"), document.getElementById("productCategoryFilter")].forEach((select) => {
    const current = select.value;
    select.innerHTML = '<option value="">Semua kategori</option>' +
      categories.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("");
    if (categories.includes(current)) select.value = current;
  });

  const datalist = document.getElementById("categoryList");
  datalist.innerHTML = categories.map((c) => `<option value="${escapeHtml(c)}"></option>`).join("");
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = String(str);
  return div.innerHTML;
}

function renderProductTable() {
  const tbody = document.getElementById("productTableBody");
  const emptyHint = document.getElementById("productEmptyHint");
  const list = getFilteredProducts(productSearchTerm, productCategoryTerm);

  if (products.length === 0) {
    tbody.innerHTML = "";
    emptyHint.hidden = false;
    emptyHint.textContent = 'Belum ada produk. Klik "Tambah Produk" untuk mulai.';
    return;
  }
  if (list.length === 0) {
    tbody.innerHTML = "";
    emptyHint.hidden = false;
    emptyHint.textContent = "Tidak ada produk yang cocok dengan pencarian.";
    return;
  }
  emptyHint.hidden = true;

  tbody.innerHTML = list.map((p) => {
    const low = p.stock <= 3;
    return `
      <tr>
        <td class="prod-name-cell"><div class="product-cell"><img class="product-thumb" src="${escapeHtml(getProductImage(p))}" alt="" loading="lazy"><div><strong>${escapeHtml(p.name)}</strong><small>${escapeHtml(p.createdAt || "Produk katalog")}</small></div></div></td>
        <td><span class="cat-badge">${escapeHtml(p.category)}</span></td>
        <td class="cell-price">${formatRupiah(p.price)}</td>
        <td><span class="stock-badge ${low ? "is-low" : ""}">${p.stock}</span></td>
        <td>
          <div class="cell-actions">
            <button class="table-icon-btn" data-edit-product="${p.id}">Edit</button>
            <button class="table-icon-btn danger" data-delete-product="${p.id}">Hapus</button>
          </div>
        </td>
      </tr>`;
  }).join("");
}

/* ---------- Rendering: grid katalog di halaman Transaksi ---------- */

function renderProductGrid() {
  const grid = document.getElementById("trxProductGrid");
  const emptyHint = document.getElementById("trxEmptyHint");
  const list = getFilteredProducts(
    document.getElementById("trxSearch").value,
    document.getElementById("trxCategoryFilter").value
  );

  if (products.length === 0) {
    grid.innerHTML = "";
    emptyHint.hidden = false;
    return;
  }
  emptyHint.hidden = true;

  if (list.length === 0) {
    grid.innerHTML = `<p class="empty-hint">Tidak ada produk yang cocok.</p>`;
    return;
  }

  grid.innerHTML = list.map((p) => {
    const out = p.stock <= 0;
    return `
      <div class="product-card ${out ? "is-out" : ""}">
        <div class="product-image-wrap"><img class="product-image" src="${escapeHtml(getProductImage(p))}" alt="${escapeHtml(p.name)}" loading="lazy"><span class="pc-cat">${escapeHtml(p.category)}</span></div>
        <span class="pc-name">${escapeHtml(p.name)}</span>
        <span class="pc-price">${formatRupiah(p.price)}</span>
        <span class="pc-stock ${out ? "pc-stock--out" : Number(p.stock) <= 5 ? "pc-stock--low" : ""}">${out ? "Stok habis" : `${p.stock} stok tersedia`}</span>
        <button class="pc-add" data-add-to-cart="${p.id}" ${out ? "disabled" : ""}>
          ${out ? "Stok habis" : "+ Tambah"}
        </button>
      </div>`;
  }).join("");
}

function renderProductViews() {
  renderCategoryOptions();
  renderProductTable();
  renderProductGrid();
  updateDashboardStats();
}

async function refreshProductViews() {
  await refreshProductsCache();
  renderProductViews();
}
