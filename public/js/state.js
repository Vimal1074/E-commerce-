const CART_KEY = 'codealpha_cart_items';
const USER_KEY = 'codealpha_user_profile';
const FREE_SHIPPING_THRESHOLD = 100;
const STANDARD_SHIPPING_FEE = 9.99;

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatPrice(amount) {
  return `$${Number(amount || 0).toFixed(2)}`;
}

function getCart() {
  try {
    const raw = localStorage.getItem(CART_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveCart(items) {
  localStorage.setItem(CART_KEY, JSON.stringify(items));
  updateCartBadges();
}

function clearCart() {
  localStorage.removeItem(CART_KEY);
  updateCartBadges();
}

function getCartItemCount() {
  return getCart().reduce((sum, item) => sum + Number(item.quantity || 0), 0);
}

function getCartItemQuantity(productId) {
  const found = getCart().find((item) => Number(item.productId) === Number(productId));
  return found ? Number(found.quantity || 0) : 0;
}

function calculateCartTotals(cartItems = getCart()) {
  const subtotal = Number(
    cartItems.reduce((sum, item) => sum + Number(item.price) * Number(item.quantity), 0).toFixed(2)
  );
  const shippingFee = subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
  const total = Number((subtotal + shippingFee).toFixed(2));
  return { subtotal, shippingFee, total, freeShippingThreshold: FREE_SHIPPING_THRESHOLD };
}

function addToCart(product, quantity = 1) {
  const stock = Number(product.stock || 0);
  if (stock <= 0) {
    showToast(`"${product.name}" is currently out of stock.`, 'error');
    return { ok: false, reason: 'out_of_stock' };
  }

  const cart = getCart();
  const idx = cart.findIndex((item) => Number(item.productId) === Number(product.id));
  const currentQty = idx >= 0 ? Number(cart[idx].quantity) : 0;
  const requestedTotal = currentQty + Number(quantity);

  if (requestedTotal > stock) {
    const remaining = Math.max(0, stock - currentQty);
    const msg =
      remaining === 0
        ? `Maximum available stock (${stock}) already in your cart.`
        : `Only ${remaining} more unit(s) of "${product.name}" can be added (stock: ${stock}).`;
    showToast(msg, 'error');
    return { ok: false, reason: 'exceeds_stock' };
  }

  if (idx >= 0) {
    cart[idx].quantity = requestedTotal;
    cart[idx].stock = stock;
    cart[idx].price = Number(product.price);
    cart[idx].name = product.name;
    cart[idx].image_url = product.image_url;
  } else {
    cart.push({
      productId: Number(product.id),
      name: product.name,
      category: product.category,
      price: Number(product.price),
      stock,
      image_url: product.image_url,
      quantity: Number(quantity)
    });
  }

  saveCart(cart);
  showToast(`Added "${product.name}" to cart.`, 'success');
  return { ok: true, cart };
}

function updateCartQuantity(productId, newQuantity, liveStock = null) {
  const cart = getCart();
  const idx = cart.findIndex((item) => Number(item.productId) === Number(productId));
  if (idx < 0) return cart;

  const maxStock = liveStock !== null ? Number(liveStock) : Number(cart[idx].stock || 0);
  const qty = Number(newQuantity);

  if (qty <= 0) {
    cart.splice(idx, 1);
  } else if (qty > maxStock) {
    cart[idx].quantity = maxStock;
    cart[idx].stock = maxStock;
    showToast(`Adjusted to maximum available stock (${maxStock}).`, 'error');
  } else {
    cart[idx].quantity = qty;
    cart[idx].stock = maxStock;
  }

  saveCart(cart);
  return cart;
}

function removeFromCart(productId) {
  const cart = getCart().filter((item) => Number(item.productId) !== Number(productId));
  saveCart(cart);
  return cart;
}

function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function setStoredUser(user) {
  if (user) {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(USER_KEY);
  }
}

function logout() {
  window.StoreAPI.setAuthToken('');
  setStoredUser(null);
  window.location.href = '/index.html';
}

async function syncAuthUser() {
  const token = window.StoreAPI.getAuthToken();
  if (!token) {
    setStoredUser(null);
    return null;
  }
  try {
    const { user } = await window.StoreAPI.getMe();
    setStoredUser(user);
    return user;
  } catch {
    window.StoreAPI.setAuthToken('');
    setStoredUser(null);
    return null;
  }
}

function showToast(message, type = 'success') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${escapeHtml(message)}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(8px)';
    toast.style.transition = '0.2s ease';
    setTimeout(() => toast.remove(), 220);
  }, 3000);
}

function updateCartBadges() {
  const count = getCartItemCount();
  document.querySelectorAll('[data-cart-count]').forEach((el) => {
    el.textContent = count;
  });
}

function getCategoryIcon(category) {
  const map = {
    'Audio & Headphones': '🎧',
    'Wearables & Smart Tech': '⌚',
    'Computing & Accessories': '⌨️',
    'Home & Workspace': '💡',
    'Photography & Travel': '📷'
  };
  return map[category] || '📦';
}

function renderProductCard(product) {
  const stock = Number(product.stock || 0);
  let badgeHtml = '';
  if (stock === 0) {
    badgeHtml = '<span class="product-badge out-stock">Out of Stock</span>';
  } else if (stock <= 8) {
    badgeHtml = `<span class="product-badge low-stock">Only ${stock} Left</span>`;
  } else if (product.featured) {
    badgeHtml = '<span class="product-badge">Featured</span>';
  }

  const inCartQty = getCartItemQuantity(product.id);
  const canAdd = stock > 0 && inCartQty < stock;
  const buttonLabel = stock === 0 ? 'Sold Out' : canAdd ? 'Add to Cart' : 'Max in Cart';

  return `
    <article class="product-card" data-product-id="${product.id}">
      <a href="/product.html?id=${product.id}" class="product-thumb">
        <img
          src="${escapeHtml(product.image_url)}"
          alt="${escapeHtml(product.name)}"
          loading="lazy"
          onerror="this.onerror=null;this.src='/images/placeholder.svg';"
        />
        ${badgeHtml}
      </a>
      <div class="product-body">
        <div class="product-category">${escapeHtml(product.category)}</div>
        <a href="/product.html?id=${product.id}">
          <h3 class="product-title">${escapeHtml(product.name)}</h3>
        </a>
        <div class="product-rating">
          <span class="star">★</span>
          <strong>${Number(product.rating || 4.7).toFixed(1)}</strong>
          <span>(${Number(product.reviews_count || 0)} reviews)</span>
        </div>
        <div class="product-footer">
          <span class="product-price">${formatPrice(product.price)}</span>
          <button
            type="button"
            class="btn btn-primary btn-sm js-quick-add"
            data-product-id="${product.id}"
            ${canAdd ? '' : 'disabled'}
          >
            ${buttonLabel}
          </button>
        </div>
      </div>
    </article>
  `;
}

function attachQuickAddHandlers(container, productsList) {
  const productMap = new Map(productsList.map((p) => [Number(p.id), p]));
  container.querySelectorAll('.js-quick-add').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = Number(btn.dataset.productId);
      const product = productMap.get(id);
      if (!product) return;
      const res = addToCart(product, 1);
      if (res.ok) {
        const remaining = Number(product.stock) - getCartItemQuantity(id);
        if (remaining <= 0) {
          btn.disabled = true;
          btn.textContent = 'Max in Cart';
        }
      }
    });
  });
}

function renderChrome(activePage = '') {
  const user = getStoredUser();
  const isHome = activePage === 'home';
  const isShop = activePage === 'products';
  const isOrders = activePage === 'orders';

  const headerTarget = document.getElementById('site-header');
  if (headerTarget) {
    headerTarget.innerHTML = `
      <div class="announcement-bar">
        Free Express Shipping on orders over <span>$100</span> &bull; Cash on Delivery available nationwide
      </div>
      <header class="site-header">
        <div class="container nav-inner">
          <a href="/index.html" class="brand">
            <span class="brand-mark">CA</span>
            <span>CodeAlpha Store</span>
          </a>

          <nav class="nav-links" aria-label="Main navigation">
            <a href="/index.html" class="nav-link ${isHome ? 'active' : ''}">Home</a>
            <a href="/products.html" class="nav-link ${isShop ? 'active' : ''}">Shop</a>
            <a href="/orders.html" class="nav-link ${isOrders ? 'active' : ''}">My Orders</a>
          </nav>

          <form class="nav-search js-global-search" role="search">
            <input type="search" name="q" placeholder="Search headphones, cameras, desks..." aria-label="Search products" />
            <button type="submit" aria-label="Submit search">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
            </button>
          </form>

          <div class="nav-actions">
            ${
              user
                ? `
                <div class="account-menu">
                  <button type="button" class="icon-btn js-account-toggle" aria-expanded="false">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
                    <span class="btn-label">${escapeHtml(user.name.split(' ')[0])}</span>
                  </button>
                  <div class="account-dropdown js-account-dropdown">
                    <div class="account-dropdown-header">
                      <strong>${escapeHtml(user.name)}</strong>
                      <small>${escapeHtml(user.email)}</small>
                    </div>
                    <a href="/orders.html" class="dropdown-item">Order History</a>
                    <a href="/cart.html" class="dropdown-item">Shopping Cart</a>
                    <button type="button" class="dropdown-item danger js-logout-btn">Sign Out</button>
                  </div>
                </div>
              `
                : `
                <a href="/auth.html" class="icon-btn">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"></path><polyline points="10 17 15 12 10 7"></polyline><line x1="15" y1="12" x2="3" y2="12"></line></svg>
                  <span class="btn-label">Sign In</span>
                </a>
              `
            }
            <a href="/cart.html" class="icon-btn cart-btn" aria-label="Shopping Cart">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"></circle><circle cx="20" cy="21" r="1"></circle><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path></svg>
              <span class="btn-label">Cart</span>
              <span class="cart-badge" data-cart-count>0</span>
            </a>

            <button type="button" class="mobile-menu-toggle js-mobile-toggle" aria-label="Toggle Menu">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>
            </button>
          </div>
        </div>

        <div class="mobile-drawer js-mobile-drawer">
          <form class="nav-search js-global-search" role="search">
            <input type="search" name="q" placeholder="Search products..." aria-label="Search products" />
            <button type="submit" aria-label="Submit search">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
            </button>
          </form>
          <div class="nav-links">
            <a href="/index.html" class="nav-link ${isHome ? 'active' : ''}">Home</a>
            <a href="/products.html" class="nav-link ${isShop ? 'active' : ''}">All Products</a>
            <a href="/cart.html" class="nav-link">Shopping Cart</a>
            <a href="/orders.html" class="nav-link ${isOrders ? 'active' : ''}">My Orders</a>
            ${
              user
                ? `<button type="button" class="nav-link js-logout-btn" style="text-align:left;border:none;background:none;cursor:pointer;color:var(--danger);">Sign Out (${escapeHtml(user.name)})</button>`
                : `<a href="/auth.html" class="nav-link">Sign In / Register</a>`
            }
          </div>
        </div>
      </header>
    `;

    headerTarget.querySelectorAll('.js-global-search').forEach((form) => {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const q = form.querySelector('input[name="q"]').value.trim();
        window.location.href = q
          ? `/products.html?search=${encodeURIComponent(q)}`
          : '/products.html';
      });
    });

    const toggleBtn = headerTarget.querySelector('.js-mobile-toggle');
    const drawer = headerTarget.querySelector('.js-mobile-drawer');
    if (toggleBtn && drawer) {
      toggleBtn.addEventListener('click', () => {
        drawer.classList.toggle('open');
      });
    }

    const accountToggle = headerTarget.querySelector('.js-account-toggle');
    const accountDropdown = headerTarget.querySelector('.js-account-dropdown');
    if (accountToggle && accountDropdown) {
      accountToggle.addEventListener('click', (e) => {
        e.stopPropagation();
        const isOpen = accountDropdown.classList.toggle('open');
        accountToggle.setAttribute('aria-expanded', String(isOpen));
      });
      document.addEventListener('click', () => {
        accountDropdown.classList.remove('open');
        accountToggle.setAttribute('aria-expanded', 'false');
      });
    }

    headerTarget.querySelectorAll('.js-logout-btn').forEach((btn) => {
      btn.addEventListener('click', logout);
    });
  }

  const footerTarget = document.getElementById('site-footer');
  if (footerTarget) {
    footerTarget.innerHTML = `
      <footer class="site-footer">
        <div class="container">
          <div class="footer-grid">
            <div class="footer-brand">
              <a href="/index.html" class="brand">
                <span class="brand-mark">CA</span>
                <span>CodeAlpha Store</span>
              </a>
              <p>Curated modern electronics, ergonomic workspace essentials, and travel gear crafted for everyday creators.</p>
            </div>
            <div class="footer-col">
              <h4>Shop Categories</h4>
              <ul>
                <li><a href="/products.html?category=${encodeURIComponent('Audio & Headphones')}">Audio &amp; Headphones</a></li>
                <li><a href="/products.html?category=${encodeURIComponent('Wearables & Smart Tech')}">Wearables &amp; Smart Tech</a></li>
                <li><a href="/products.html?category=${encodeURIComponent('Computing & Accessories')}">Computing &amp; Accessories</a></li>
                <li><a href="/products.html?category=${encodeURIComponent('Home & Workspace')}">Home &amp; Workspace</a></li>
                <li><a href="/products.html?category=${encodeURIComponent('Photography & Travel')}">Photography &amp; Travel</a></li>
              </ul>
            </div>
            <div class="footer-col">
              <h4>Customer Account</h4>
              <ul>
                <li><a href="/auth.html">Sign In / Register</a></li>
                <li><a href="/cart.html">Shopping Cart</a></li>
                <li><a href="/checkout.html">Checkout</a></li>
                <li><a href="/orders.html">Order History</a></li>
              </ul>
            </div>
            <div class="footer-col">
              <h4>Store Promise</h4>
              <ul>
                <li><a href="/products.html">Free Shipping Over $100</a></li>
                <li><a href="/checkout.html">Cash on Delivery Supported</a></li>
                <li><a href="/products.html?sort=rating">Top-Rated Hardware</a></li>
                <li><a href="/products.html?inStock=1">Ready-to-Ship Inventory</a></li>
              </ul>
            </div>
          </div>
          <div class="footer-bottom">
            <span>&copy; ${new Date().getFullYear()} CodeAlpha E-commerce Store. All rights reserved.</span>
            <span>Built with Node.js, Express, SQLite &amp; Vanilla JS</span>
          </div>
        </div>
      </footer>
    `;
  }

  updateCartBadges();
}

window.StoreState = {
  escapeHtml,
  formatPrice,
  getCart,
  saveCart,
  clearCart,
  getCartItemCount,
  getCartItemQuantity,
  calculateCartTotals,
  addToCart,
  updateCartQuantity,
  removeFromCart,
  getStoredUser,
  setStoredUser,
  syncAuthUser,
  logout,
  showToast,
  updateCartBadges,
  getCategoryIcon,
  renderProductCard,
  attachQuickAddHandlers,
  renderChrome
};
