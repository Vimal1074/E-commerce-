document.addEventListener('DOMContentLoaded', async () => {
  const { renderChrome, syncAuthUser, formatPrice, escapeHtml } = window.StoreState;

  renderChrome('orders');
  const user = await syncAuthUser();
  renderChrome('orders');

  const container = document.getElementById('confirmation-container');
  const params = new URLSearchParams(window.location.search);
  const orderId = params.get('orderId');

  if (!user) {
    window.location.href = `/auth.html?redirect=${encodeURIComponent(window.location.pathname + window.location.search)}`;
    return;
  }

  if (!orderId) {
    container.innerHTML = `
      <div class="empty-state">
        <h3>Order ID missing</h3>
        <p>View all of your recent purchases in your Order History.</p>
        <a href="/orders.html" class="btn btn-primary">Go to Order History</a>
      </div>
    `;
    return;
  }

  try {
    const { order } = await window.StoreAPI.getOrderById(orderId);
    const statusClass = `status-${String(order.status || 'Pending').toLowerCase()}`;

    container.innerHTML = `
      <div class="panel" style="padding: 32px;">
        <div class="confirmation-hero">
          <div class="confirmation-check">&#10003;</div>
          <h1 style="margin: 0 0 8px; font-size: 1.85rem;">Thank you, ${escapeHtml(order.customer_name)}!</h1>
          <p style="margin: 0 0 18px; color: var(--ink-muted);">
            Your order <strong>${escapeHtml(order.order_number)}</strong> has been confirmed and is now queued for fulfillment.
          </p>
          <span class="status-badge ${statusClass}">Status: ${escapeHtml(order.status)}</span>
        </div>

        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 18px; margin: 28px 0; padding: 20px; background: var(--surface-alt); border-radius: var(--radius-md);">
          <div>
            <span class="order-meta-label">Order Number</span>
            <span class="order-meta-val">${escapeHtml(order.order_number)}</span>
          </div>
          <div>
            <span class="order-meta-label">Payment Method</span>
            <span class="order-meta-val">${escapeHtml(order.payment_method)}</span>
          </div>
          <div>
            <span class="order-meta-label">Delivery Address</span>
            <span class="order-meta-val" style="font-weight: 600;">
              ${escapeHtml(order.shipping_address)}, ${escapeHtml(order.city)} ${escapeHtml(order.postal_code)}, ${escapeHtml(order.country)}
            </span>
          </div>
          <div>
            <span class="order-meta-label">Contact</span>
            <span class="order-meta-val" style="font-weight: 600;">${escapeHtml(order.phone)}</span>
          </div>
        </div>

        <h2 class="panel-title">Items Ordered</h2>
        <div style="margin-bottom: 20px;">
          ${(order.items || [])
            .map(
              (item) => `
            <div class="order-item-row">
              <div class="order-item-left">
                <img
                  src="${escapeHtml(item.product_image)}"
                  alt="${escapeHtml(item.product_name)}"
                  onerror="this.onerror=null;this.src='/images/placeholder.svg';"
                />
                <div>
                  <a href="/product.html?id=${item.product_id}" style="font-weight: 700;">${escapeHtml(item.product_name)}</a>
                  <div style="font-size: 0.84rem; color: var(--ink-subtle);">
                    Qty: ${item.quantity} &times; ${formatPrice(item.unit_price)}
                  </div>
                </div>
              </div>
              <strong>${formatPrice(item.line_total)}</strong>
            </div>
          `
            )
            .join('')}
        </div>

        <div style="max-width: 340px; margin-left: auto;">
          <div class="summary-row">
            <span>Subtotal</span>
            <strong>${formatPrice(order.subtotal)}</strong>
          </div>
          <div class="summary-row">
            <span>Shipping</span>
            <strong>${Number(order.shipping_fee) === 0 ? 'FREE' : formatPrice(order.shipping_fee)}</strong>
          </div>
          <div class="summary-total" style="margin-bottom: 0;">
            <span>Total</span>
            <span>${formatPrice(order.total_amount)}</span>
          </div>
        </div>

        <div style="display: flex; flex-wrap: wrap; gap: 12px; justify-content: center; margin-top: 32px; padding-top: 24px; border-top: 1px solid var(--border);">
          <a href="/orders.html" class="btn btn-primary btn-lg">View Order History</a>
          <a href="/products.html" class="btn btn-outline btn-lg">Continue Shopping</a>
        </div>
      </div>
    `;
  } catch (err) {
    container.innerHTML = `
      <div class="empty-state">
        <h3>Could not load order confirmation</h3>
        <p>${escapeHtml(err.message)}</p>
        <a href="/orders.html" class="btn btn-primary">View My Orders</a>
      </div>
    `;
  }
});
