document.addEventListener('DOMContentLoaded', async () => {
  const {
    renderChrome,
    syncAuthUser,
    getCart,
    saveCart,
    updateCartQuantity,
    removeFromCart,
    calculateCartTotals,
    formatPrice,
    escapeHtml,
    showToast
  } = window.StoreState;

  renderChrome('cart');
  syncAuthUser().then(() => renderChrome('cart'));

  const container = document.getElementById('cart-page-container');

  // Reconcile local cart against live database stock and prices
  async function syncCartWithInventory() {
    const cart = getCart();
    if (cart.length === 0) return [];

    try {
      const { products } = await window.StoreAPI.getProducts();
      const map = new Map(products.map((p) => [Number(p.id), p]));
      let adjusted = false;
      const updated = [];

      for (const item of cart) {
        const live = map.get(Number(item.productId));
        if (!live || Number(live.stock) <= 0) {
          adjusted = true;
          continue;
        }
        const qty = Math.min(Number(item.quantity), Number(live.stock));
        if (qty !== Number(item.quantity)) {
          adjusted = true;
        }
        updated.push({
          productId: Number(live.id),
          name: live.name,
          category: live.category,
          price: Number(live.price),
          stock: Number(live.stock),
          image_url: live.image_url,
          quantity: qty
        });
      }

      if (adjusted) {
        saveCart(updated);
        showToast('Cart quantities were updated to match live stock availability.', 'error');
      } else {
        saveCart(updated);
      }
      return updated;
    } catch {
      return cart;
    }
  }

  function renderCart(cartItems) {
    if (!cartItems.length) {
      container.innerHTML = `
        <div style="padding: 48px 0;">
          <div class="empty-state">
            <h3>Your shopping cart is empty</h3>
            <p>Browse our curated electronics, workspace tools, and travel essentials to get started.</p>
            <a href="/products.html" class="btn btn-primary btn-lg">Start Shopping</a>
          </div>
        </div>
      `;
      return;
    }

    const { subtotal, shippingFee, total, freeShippingThreshold } = calculateCartTotals(cartItems);
    const remainingForFree = Math.max(0, freeShippingThreshold - subtotal);
    const progressPct = Math.min(100, Math.round((subtotal / freeShippingThreshold) * 100));

    container.innerHTML = `
      <div class="two-col-layout">
        <section class="panel">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 16px;">
            <h2 class="panel-title" style="margin:0;">Cart Items (${cartItems.reduce((s, i) => s + i.quantity, 0)})</h2>
            <a href="/products.html" class="btn btn-ghost btn-sm">Continue Shopping &rarr;</a>
          </div>

          <div id="cart-items-list">
            ${cartItems
              .map(
                (item) => `
              <article class="cart-item" data-product-id="${item.productId}">
                <a href="/product.html?id=${item.productId}">
                  <img
                    class="cart-item-img"
                    src="${escapeHtml(item.image_url)}"
                    alt="${escapeHtml(item.name)}"
                    onerror="this.onerror=null;this.src='/images/placeholder.svg';"
                  />
                </a>
                <div>
                  <a href="/product.html?id=${item.productId}" class="cart-item-title">${escapeHtml(item.name)}</a>
                  <div class="cart-item-meta">
                    ${formatPrice(item.price)} each &bull; ${item.stock} available in stock
                  </div>
                  <div class="cart-item-actions">
                    <div class="qty-control">
                      <button type="button" class="js-qty-dec" data-id="${item.productId}" aria-label="Decrease quantity">-</button>
                      <input type="number" value="${item.quantity}" readonly aria-label="Item quantity" />
                      <button type="button" class="js-qty-inc" data-id="${item.productId}" aria-label="Increase quantity" ${item.quantity >= item.stock ? 'disabled' : ''}>+</button>
                    </div>
                    <button type="button" class="btn btn-ghost btn-sm js-remove-item" data-id="${item.productId}" style="color: var(--danger);">
                      Remove
                    </button>
                  </div>
                </div>
                <div class="cart-item-right">
                  <span class="cart-line-total">${formatPrice(item.price * item.quantity)}</span>
                </div>
              </article>
            `
              )
              .join('')}
          </div>
        </section>

        <aside class="panel" style="position: sticky; top: 92px;">
          <h2 class="panel-title">Order Summary</h2>

          <div class="shipping-progress">
            ${
              remainingForFree === 0
                ? '<strong>Unlocked!</strong> You qualify for <strong>Free Express Shipping</strong>.'
                : `Add <strong>${formatPrice(remainingForFree)}</strong> more to unlock <strong>Free Express Shipping</strong>.`
            }
            <div class="progress-track">
              <div class="progress-fill" style="width: ${progressPct}%;"></div>
            </div>
          </div>

          <div class="summary-row">
            <span>Subtotal</span>
            <strong>${formatPrice(subtotal)}</strong>
          </div>
          <div class="summary-row">
            <span>Shipping</span>
            <strong>${shippingFee === 0 ? 'FREE' : formatPrice(shippingFee)}</strong>
          </div>
          <div class="summary-row">
            <span>Payment Method</span>
            <span>Cash on Delivery</span>
          </div>

          <div class="summary-total">
            <span>Total</span>
            <span>${formatPrice(total)}</span>
          </div>

          <a href="/checkout.html" class="btn btn-primary btn-lg btn-block" id="proceed-checkout-btn">
            Proceed to Checkout
          </a>
        </aside>
      </div>
    `;

    container.querySelectorAll('.js-qty-dec').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.id);
        const current = getCart().find((i) => i.productId === id);
        if (!current) return;
        const updated = updateCartQuantity(id, current.quantity - 1, current.stock);
        renderCart(updated);
      });
    });

    container.querySelectorAll('.js-qty-inc').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.id);
        const current = getCart().find((i) => i.productId === id);
        if (!current) return;
        const updated = updateCartQuantity(id, current.quantity + 1, current.stock);
        renderCart(updated);
      });
    });

    container.querySelectorAll('.js-remove-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.id);
        const updated = removeFromCart(id);
        showToast('Item removed from cart.', 'success');
        renderCart(updated);
      });
    });
  }

  const syncedCart = await syncCartWithInventory();
  renderCart(syncedCart);
});
