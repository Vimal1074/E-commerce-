document.addEventListener('DOMContentLoaded', async () => {
  const { renderChrome, syncAuthUser, formatPrice, escapeHtml } = window.StoreState;

  renderChrome('orders');
  const user = await syncAuthUser();
  renderChrome('orders');

  const container = document.getElementById('orders-container');

  if (!user) {
    window.location.href = `/auth.html?redirect=${encodeURIComponent('/orders.html')}`;
    return;
  }

  let allOrders = [];
  let activeStatus = 'All';

  function renderOrdersList() {
    const filtered =
      activeStatus === 'All'
        ? allOrders
        : allOrders.filter((o) => String(o.status).toLowerCase() === activeStatus.toLowerCase());

    if (allOrders.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <h3>You haven't placed any orders yet</h3>
          <p>Explore our product catalog and place your first Cash on Delivery order in minutes.</p>
          <a href="/products.html" class="btn btn-primary btn-lg">Browse Products</a>
        </div>
      `;
      return;
    }

    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <h3>No ${escapeHtml(activeStatus)} orders</h3>
          <p>Switch filter tabs to view orders with other statuses.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = filtered
      .map((order) => {
        const statusClass = `status-${String(order.status || 'Pending').toLowerCase()}`;
        const formattedDate = new Date(order.created_at + 'Z').toLocaleDateString(undefined, {
          year: 'numeric',
          month: 'short',
          day: 'numeric'
        });

        return `
          <article class="order-card">
            <div class="order-card-header">
              <div class="order-meta-group">
                <div>
                  <span class="order-meta-label">Order Placed</span>
                  <span class="order-meta-val">${escapeHtml(formattedDate)}</span>
                </div>
                <div>
                  <span class="order-meta-label">Order Number</span>
                  <span class="order-meta-val">${escapeHtml(order.order_number)}</span>
                </div>
                <div>
                  <span class="order-meta-label">Payment</span>
                  <span class="order-meta-val">${escapeHtml(order.payment_method)}</span>
                </div>
                <div>
                  <span class="order-meta-label">Total</span>
                  <span class="order-meta-val">${formatPrice(order.total_amount)}</span>
                </div>
              </div>
              <div style="display: flex; align-items: center; gap: 10px;">
                <span class="status-badge ${statusClass}">${escapeHtml(order.status)}</span>
                <a href="/order-confirmation.html?orderId=${order.id}" class="btn btn-outline btn-sm">View Receipt</a>
              </div>
            </div>

            <div class="order-card-body">
              <div style="font-size: 0.86rem; color: var(--ink-muted); margin-bottom: 12px;">
                <strong>Deliver to:</strong> ${escapeHtml(order.customer_name)} &bull; ${escapeHtml(order.shipping_address)}, ${escapeHtml(order.city)} ${escapeHtml(order.postal_code)}, ${escapeHtml(order.country)}
              </div>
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
                      <div style="font-size: 0.82rem; color: var(--ink-subtle);">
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
          </article>
        `;
      })
      .join('');
  }

  document.querySelectorAll('.js-status-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeStatus = btn.dataset.status || 'All';
      document.querySelectorAll('.js-status-tab').forEach((b) => {
        b.className = b === btn ? 'btn btn-dark btn-sm js-status-tab' : 'btn btn-outline btn-sm js-status-tab';
      });
      renderOrdersList();
    });
  });

  try {
    const data = await window.StoreAPI.getMyOrders();
    allOrders = data.orders || [];
    renderOrdersList();
  } catch (err) {
    container.innerHTML = `
      <div class="empty-state">
        <h3>Failed to load order history</h3>
        <p>${escapeHtml(err.message)}</p>
      </div>
    `;
  }
});
