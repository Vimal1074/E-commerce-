document.addEventListener('DOMContentLoaded', async () => {
  const {
    renderChrome,
    syncAuthUser,
    getCategoryIcon,
    renderProductCard,
    attachQuickAddHandlers,
    escapeHtml
  } = window.StoreState;

  renderChrome('home');
  syncAuthUser().then(() => renderChrome('home'));

  const categoriesGrid = document.getElementById('categories-grid');
  const featuredGrid = document.getElementById('featured-products-grid');

  try {
    const data = await window.StoreAPI.getProducts({ featured: '1' });
    const categories = data.categories || [];
    const featuredProducts = data.products || [];

    if (categories.length > 0) {
      categoriesGrid.innerHTML = categories
        .map(
          (cat) => `
          <a href="/products.html?category=${encodeURIComponent(cat.category)}" class="category-card">
            <div class="category-icon">${getCategoryIcon(cat.category)}</div>
            <h3>${escapeHtml(cat.category)}</h3>
            <span>${cat.count} ${cat.count === 1 ? 'product' : 'products'}</span>
          </a>
        `
        )
        .join('');
    } else {
      categoriesGrid.innerHTML = '';
    }

    if (featuredProducts.length > 0) {
      featuredGrid.innerHTML = featuredProducts.map(renderProductCard).join('');
      attachQuickAddHandlers(featuredGrid, featuredProducts);
    } else {
      featuredGrid.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <h3>No featured products available</h3>
          <p>Explore our full catalog to see all products.</p>
          <a href="/products.html" class="btn btn-primary">Shop All Products</a>
        </div>
      `;
    }
  } catch (err) {
    featuredGrid.innerHTML = `
      <div class="empty-state" style="grid-column: 1 / -1;">
        <h3>Could not load featured products</h3>
        <p>${escapeHtml(err.message)}</p>
      </div>
    `;
  }
});
