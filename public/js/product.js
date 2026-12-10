document.addEventListener('DOMContentLoaded', async () => {
  const {
    renderChrome,
    syncAuthUser,
    formatPrice,
    escapeHtml,
    addToCart,
    getCartItemQuantity,
    renderProductCard,
    attachQuickAddHandlers
  } = window.StoreState;

  renderChrome('products');
  syncAuthUser().then(() => renderChrome('products'));

  const params = new URLSearchParams(window.location.search);
  const productId = params.get('id');
  const container = document.getElementById('product-detail-container');
  const breadcrumbEl = document.getElementById('product-breadcrumb');
  const relatedSection = document.getElementById('related-section');
  const relatedGrid = document.getElementById('related-products-grid');

  if (!productId) {
    container.innerHTML = `
      <div class="empty-state">
        <h3>Product not specified</h3>
        <p>Please choose a product from our catalog.</p>
        <a href="/products.html" class="btn btn-primary">Browse Catalog</a>
      </div>
    `;
    return;
  }

  try {
    const { product, relatedProducts } = await window.StoreAPI.getProduct(productId);
    document.title = `${product.name} — CodeAlpha Store`;

    breadcrumbEl.innerHTML = `
      <a href="/index.html">Home</a>
      <span>/</span>
      <a href="/products.html?category=${encodeURIComponent(product.category)}">${escapeHtml(product.category)}</a>
      <span>/</span>
      <span style="color: var(--ink); font-weight: 600;">${escapeHtml(product.name)}</span>
    `;

    const stock = Number(product.stock || 0);
    const inCartQty = getCartItemQuantity(product.id);
    const maxAddable = Math.max(0, stock - inCartQty);

    let stockClass = 'in-stock';
    let stockText = `In Stock (${stock} available)`;
    if (stock === 0) {
      stockClass = 'out-stock';
      stockText = 'Out of Stock';
    } else if (stock <= 8) {
      stockClass = 'low-stock';
      stockText = `Low Stock — Only ${stock} left`;
    }

    container.innerHTML = `
      <div class="product-detail-grid">
        <div class="detail-gallery">
          <img
            src="${escapeHtml(product.image_url)}"
            alt="${escapeHtml(product.name)}"
            onerror="this.onerror=null;this.src='/images/placeholder.svg';"
          />
        </div>

        <div class="detail-info">
          <div class="product-category">${escapeHtml(product.category)}</div>
          <h1 class="detail-title">${escapeHtml(product.name)}</h1>

          <div class="product-rating">
            <span class="star">★</span>
            <strong>${Number(product.rating || 4.7).toFixed(1)}</strong>
            <span>(${Number(product.reviews_count || 0)} verified reviews)</span>
          </div>

          <div class="detail-price">${formatPrice(product.price)}</div>

          <div class="stock-pill ${stockClass}" id="stock-pill">
            <span>&bull;</span>
            <span>${stockText}${inCartQty > 0 ? ` &bull; ${inCartQty} in cart` : ''}</span>
          </div>

          <p class="detail-description">${escapeHtml(product.description)}</p>

          <div class="detail-purchase-row">
            <div class="qty-control">
              <button type="button" id="qty-dec" aria-label="Decrease quantity" ${maxAddable <= 0 ? 'disabled' : ''}>-</button>
              <input type="number" id="qty-input" value="${maxAddable > 0 ? 1 : 0}" min="${maxAddable > 0 ? 1 : 0}" max="${maxAddable}" readonly aria-label="Quantity" />
              <button type="button" id="qty-inc" aria-label="Increase quantity" ${maxAddable <= 1 ? 'disabled' : ''}>+</button>
            </div>

            <button type="button" id="add-to-cart-btn" class="btn btn-primary btn-lg" style="flex: 1;" ${maxAddable <= 0 ? 'disabled' : ''}>
              ${stock === 0 ? 'Out of Stock' : maxAddable <= 0 ? 'Max Stock in Cart' : 'Add to Cart'}
            </button>

            <button type="button" id="buy-now-btn" class="btn btn-dark btn-lg" ${stock <= 0 ? 'disabled' : ''}>
              Buy Now
            </button>
          </div>

          <div class="detail-meta-box">
            <div><strong>Shipping:</strong> Free express delivery on orders $100+ (otherwise $9.99 flat rate)</div>
            <div><strong>Payment:</strong> Cash on Delivery available at your doorstep</div>
            <div><strong>Warranty:</strong> 1-Year CodeAlpha hardware coverage included</div>
          </div>
        </div>
      </div>
    `;

    const qtyInput = document.getElementById('qty-input');
    const decBtn = document.getElementById('qty-dec');
    const incBtn = document.getElementById('qty-inc');
    const addBtn = document.getElementById('add-to-cart-btn');
    const buyNowBtn = document.getElementById('buy-now-btn');
    const stockPill = document.getElementById('stock-pill');

    function refreshControls() {
      const currentInCart = getCartItemQuantity(product.id);
      const remaining = Math.max(0, stock - currentInCart);
      let val = Number(qtyInput.value || 1);
      if (remaining === 0) {
        val = 0;
      } else {
        val = Math.min(Math.max(1, val), remaining);
      }
      qtyInput.value = val;
      qtyInput.max = remaining;
      decBtn.disabled = remaining === 0 || val <= 1;
      incBtn.disabled = remaining === 0 || val >= remaining;
      addBtn.disabled = remaining === 0;
      addBtn.textContent =
        stock === 0 ? 'Out of Stock' : remaining === 0 ? 'Max Stock in Cart' : 'Add to Cart';
      stockPill.innerHTML = `<span>&bull;</span><span>${stockText}${currentInCart > 0 ? ` &bull; ${currentInCart} in cart` : ''}</span>`;
    }

    decBtn.addEventListener('click', () => {
      const current = Number(qtyInput.value || 1);
      if (current > 1) {
        qtyInput.value = current - 1;
        refreshControls();
      }
    });

    incBtn.addEventListener('click', () => {
      const current = Number(qtyInput.value || 1);
      const remaining = Math.max(0, stock - getCartItemQuantity(product.id));
      if (current < remaining) {
        qtyInput.value = current + 1;
        refreshControls();
      }
    });

    addBtn.addEventListener('click', () => {
      const qty = Number(qtyInput.value || 1);
      if (qty <= 0) return;
      addToCart(product, qty);
      refreshControls();
    });

    buyNowBtn.addEventListener('click', () => {
      const currentInCart = getCartItemQuantity(product.id);
      if (currentInCart === 0) {
        const qty = Math.max(1, Number(qtyInput.value || 1));
        const res = addToCart(product, qty);
        if (!res.ok) return;
      }
      window.location.href = '/checkout.html';
    });

    refreshControls();

    if (Array.isArray(relatedProducts) && relatedProducts.length > 0) {
      relatedSection.style.display = 'block';
      relatedGrid.innerHTML = relatedProducts.map(renderProductCard).join('');
      attachQuickAddHandlers(relatedGrid, relatedProducts);
    }
  } catch (err) {
    container.innerHTML = `
      <div class="empty-state">
        <h3>Product not found</h3>
        <p>${escapeHtml(err.message)}</p>
        <a href="/products.html" class="btn btn-primary">Return to Shop</a>
      </div>
    `;
  }
});
