/**
 * cart.js
 * Mengelola keranjang belanja untuk transaksi yang sedang berjalan.
 * Keranjang disimpan di memori (bukan localStorage) karena hanya berlaku
 * sampai transaksi selesai atau dikosongkan.
 */

let cart = []; // { productId, name, price, quantity }

function findCartItem(productId) {
  return cart.find((item) => item.productId === productId);
}

function addToCart(productId) {
  const product = findProduct(productId);
  if (!product) return;
  if (product.stock <= 0) {
    showToast("Stok produk ini sudah habis.", "error");
    return;
  }
  const existing = findCartItem(productId);
  const currentQty = existing ? existing.quantity : 0;
  if (currentQty + 1 > product.stock) {
    showToast(`Stok "${product.name}" tidak mencukupi.`, "error");
    return;
  }
  if (existing) {
    existing.quantity += 1;
  } else {
    cart.push({ productId: product.id, name: product.name, price: product.price, quantity: 1 });
  }
  renderCart();
}

function changeCartQuantity(productId, delta) {
  const item = findCartItem(productId);
  if (!item) return;
  const product = findProduct(productId);
  const newQty = item.quantity + delta;

  if (newQty <= 0) {
    cart = cart.filter((i) => i.productId !== productId);
    renderCart();
    return;
  }
  if (product && newQty > product.stock) {
    showToast(`Stok "${item.name}" tidak mencukupi.`, "error");
    return;
  }
  item.quantity = newQty;
  renderCart();
}

function removeFromCart(productId) {
  cart = cart.filter((i) => i.productId !== productId);
  renderCart();
}

function clearCart() {
  cart = [];
  document.getElementById("paidInput").value = "";
  renderCart();
}

function getCartSubtotal() {
  return cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
}

function getCartTotal() {
  // Versi ini belum memiliki diskon/pajak, sehingga total = subtotal.
  return getCartSubtotal();
}

function renderCart() {
  const container = document.getElementById("cartItems");
  if (cart.length === 0) {
    container.innerHTML = '<p class="cart-empty" id="cartEmptyMsg">Keranjang masih kosong.</p>';
  } else {
    container.innerHTML = cart.map((item) => `
      <div class="cart-item">
        <div class="ci-top">
          <span>${escapeHtml(item.name)}</span>
          <button class="ci-remove" data-remove-cart="${item.productId}">hapus</button>
        </div>
        <div class="ci-bottom">
          <div class="qty-control">
            <button class="qty-btn" data-qty-minus="${item.productId}">−</button>
            <span class="qty-val">${item.quantity}</span>
            <button class="qty-btn" data-qty-plus="${item.productId}">+</button>
          </div>
          <span class="ci-subtotal">${formatRupiah(item.price * item.quantity)}</span>
        </div>
      </div>
    `).join("");
  }

  const itemCountEl = document.getElementById("receiptItemCount");
  if (itemCountEl) {
    const quantity = cart.reduce((sum, item) => sum + item.quantity, 0);
    itemCountEl.textContent = `${quantity} item${quantity === 1 ? "" : ""}`;
  }

  const subtotal = getCartSubtotal();
  const total = getCartTotal();
  document.getElementById("cartSubtotal").textContent = formatRupiah(subtotal);
  document.getElementById("cartTotal").textContent = formatRupiah(total);
  updateChange();
}

function updateChange() {
  const total = getCartTotal();
  const paidInput = document.getElementById("paidInput");
  const paid = paidInput.value === "" ? 0 : Number(paidInput.value);
  const change = paid - total;
  const changeEl = document.getElementById("cartChange");
  changeEl.textContent = formatRupiah(Math.max(change, 0));
  changeEl.style.color = change < 0 ? "var(--danger)" : "";
}
