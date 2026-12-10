document.addEventListener('DOMContentLoaded', async () => {
  const {
    renderChrome,
    syncAuthUser,
    getCart,
    clearCart,
    calculateCartTotals,
    formatPrice,
    escapeHtml,
    showToast
  } = window.StoreState;

  renderChrome('checkout');
  const container = document.getElementById('checkout-container');

  const user = await syncAuthUser();
  renderChrome('checkout');

  if (!user) {
    window.location.href = `/auth.html?redirect=${encodeURIComponent('/checkout.html')}`;
    return;
  }

  const cartItems = getCart();
  if (cartItems.length === 0) {
    container.innerHTML = `
      <div style="padding: 48px 0;">
        <div class="empty-state">
          <h3>Your cart is empty</h3>
          <p>Add products to your cart before proceeding to checkout.</p>
          <a href="/products.html" class="btn btn-primary btn-lg">Explore Products</a>
        </div>
      </div>
    `;
    return;
  }

  const { subtotal, shippingFee, total } = calculateCartTotals(cartItems);

  container.innerHTML = `
    <div class="two-col-layout">
      <section class="panel">
        <h2 class="panel-title">Shipping &amp; Delivery Details</h2>
        <div id="checkout-error" class="alert alert-error" role="alert"></div>

        <form id="checkout-form" novalidate>
          <div class="form-row">
            <div class="form-group">
              <label for="customerName">Full Name *</label>
              <input type="text" id="customerName" name="customerName" class="form-control" value="${escapeHtml(user.name)}" required />
            </div>
            <div class="form-group">
              <label for="customerEmail">Contact Email *</label>
              <input type="email" id="customerEmail" name="customerEmail" class="form-control" value="${escapeHtml(user.email)}" required />
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label for="phone">Phone Number *</label>
              <input type="tel" id="phone" name="phone" class="form-control" placeholder="+1 (555) 234-5678" required />
            </div>
            <div class="form-group">
              <label for="country">Country *</label>
              <input type="text" id="country" name="country" class="form-control" value="United States" required />
            </div>
          </div>

          <div class="form-group">
            <label for="shippingAddress">Street Address *</label>
            <input type="text" id="shippingAddress" name="shippingAddress" class="form-control" placeholder="742 Evergreen Terrace, Apt 4B" required />
          </div>

          <div class="form-row">
            <div class="form-group">
              <label for="city">City *</label>
              <input type="text" id="city" name="city" class="form-control" placeholder="San Francisco" required />
            </div>
            <div class="form-group">
              <label for="postalCode">Postal / ZIP Code *</label>
              <input type="text" id="postalCode" name="postalCode" class="form-control" placeholder="94107" required />
            </div>
          </div>

          <div class="form-group">
            <label for="notes">Delivery Instructions (Optional)</label>
            <textarea id="notes" name="notes" rows="2" class="form-control" placeholder="Gate code, drop-off notes, preferred delivery window..."></textarea>
          </div>

          <div class="form-group">
            <label>Payment Method</label>
            <div class="cod-card">
              <input type="radio" name="paymentMethod" value="Cash on Delivery" checked style="margin-top: 4px;" />
              <div>
                <strong>Cash on Delivery (COD)</strong>
                <p>Pay in cash or UPI/card at delivery once your package arrives safely.</p>
              </div>
            </div>
          </div>

          <button type="submit" id="place-order-btn" class="btn btn-primary btn-lg btn-block">
            Place Order &bull; ${formatPrice(total)}
          </button>
        </form>
      </section>

      <aside class="panel" style="position: sticky; top: 92px;">
        <h2 class="panel-title">Order Summary</h2>
        <div style="margin-bottom: 18px;">
          ${cartItems
            .map(
              (item) => `
            <div class="order-item-row">
              <div class="order-item-left">
                <img
                  src="${escapeHtml(item.image_url)}"
                  alt="${escapeHtml(item.name)}"
                  onerror="this.onerror=null;this.src='/images/placeholder.svg';"
                />
                <div>
                  <div style="font-weight: 700; font-size: 0.9rem;">${escapeHtml(item.name)}</div>
                  <div style="font-size: 0.8rem; color: var(--ink-subtle);">Qty: ${item.quantity} &times; ${formatPrice(item.price)}</div>
                </div>
              </div>
              <strong>${formatPrice(item.price * item.quantity)}</strong>
            </div>
          `
            )
            .join('')}
        </div>

        <div class="summary-row">
          <span>Subtotal</span>
          <strong>${formatPrice(subtotal)}</strong>
        </div>
        <div class="summary-row">
          <span>Shipping</span>
          <strong>${shippingFee === 0 ? 'FREE' : formatPrice(shippingFee)}</strong>
        </div>
        <div class="summary-total">
          <span>Total Due on Delivery</span>
          <span>${formatPrice(total)}</span>
        </div>
      </aside>
    </div>
  `;

  const form = document.getElementById('checkout-form');
  const errorBox = document.getElementById('checkout-error');
  const submitBtn = document.getElementById('place-order-btn');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorBox.classList.remove('show');
    errorBox.textContent = '';

    const formData = new FormData(form);
    const payload = {
      customerName: String(formData.get('customerName') || '').trim(),
      customerEmail: String(formData.get('customerEmail') || '').trim(),
      phone: String(formData.get('phone') || '').trim(),
      country: String(formData.get('country') || '').trim(),
      shippingAddress: String(formData.get('shippingAddress') || '').trim(),
      city: String(formData.get('city') || '').trim(),
      postalCode: String(formData.get('postalCode') || '').trim(),
      notes: String(formData.get('notes') || '').trim(),
      paymentMethod: 'Cash on Delivery',
      items: cartItems.map((i) => ({
        productId: i.productId,
        quantity: i.quantity
      }))
    };

    submitBtn.disabled = true;
    submitBtn.textContent = 'Placing Order...';

    try {
      const res = await window.StoreAPI.placeOrder(payload);
      clearCart();
      showToast('Order placed successfully!', 'success');
      window.location.href = `/order-confirmation.html?orderId=${res.order.id}`;
    } catch (err) {
      errorBox.textContent = err.details ? err.details.join(' ') : err.message;
      errorBox.classList.add('show');
      submitBtn.disabled = false;
      submitBtn.textContent = `Place Order • ${formatPrice(total)}`;
    }
  });
});
