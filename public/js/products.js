document.addEventListener('DOMContentLoaded', async () => {
  const {
    renderChrome,
    syncAuthUser,
    renderProductCard,
    attachQuickAddHandlers,
    escapeHtml
  } = window.StoreState;

  renderChrome('products');
  syncAuthUser().then(() => renderChrome('products'));

  const searchInput = document.getElementById('filter-search');
  const categoryPillsEl = document.getElementById('category-pills');
  const minPriceInput = document.getElementById('filter-min-price');
  const maxPriceInput = document.getElementById('filter-max-price');
  const inStockCheckbox = document.getElementById('filter-in-stock');
  const sortSelect = document.getElementById('sort-select');
  const resetBtn = document.getElementById('reset-filters-btn');
  const resultsCountEl = document.getElementById('results-count');
  const gridEl = document.getElementById('catalog-products-grid');

  const urlParams = new URLSearchParams(window.location.search);
  const state = {
    search: urlParams.get('search') || '',
    category: urlParams.get('category') || '',
    minPrice: urlParams.get('minPrice') || '',
    maxPrice: urlParams.get('maxPrice') || '',
    inStock: urlParams.get('inStock') === '1' || urlParams.get('inStock') === 'true',
    featured: urlParams.get('featured') === '1' ? '1' : '',
    sort: urlParams.get('sort') || 'featured'
  };

  searchInput.value = state.search;
  minPriceInput.value = state.minPrice;
  maxPriceInput.value = state.maxPrice;
  inStockCheckbox.checked = state.inStock;
  sortSelect.value = state.sort;

  let categoriesLoaded = false;

  function syncUrl() {
    const qs = new URLSearchParams();
    if (state.search) qs.set('search', state.search);
    if (state.category) qs.set('category', state.category);
    if (state.minPrice) qs.set('minPrice', state.minPrice);
    if (state.maxPrice) qs.set('maxPrice', state.maxPrice);
    if (state.inStock) qs.set('inStock', '1');
    if (state.featured) qs.set('featured', '1');
    if (state.sort && state.sort !== 'featured') qs.set('sort', state.sort);

    const newUrl = qs.toString()
      ? `${window.location.pathname}?${qs.toString()}`
      : window.location.pathname;
    window.history.replaceState({}, '', newUrl);
  }

  function renderCategoryPills(categories) {
    const totalAll = categories.reduce((sum, c) => sum + Number(c.count || 0), 0);
    const pills = [
      `<button type="button" class="category-pill ${state.category === '' ? 'active' : ''}" data-category="">
        <span>All Categories</span>
        <span>${totalAll}</span>
      </button>`,
      ...categories.map(
        (cat) => `
        <button type="button" class="category-pill ${state.category === cat.category ? 'active' : ''}" data-category="${escapeHtml(cat.category)}">
          <span>${escapeHtml(cat.category)}</span>
          <span>${cat.count}</span>
        </button>
      `
      )
    ];

    categoryPillsEl.innerHTML = pills.join('');
    categoryPillsEl.querySelectorAll('.category-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.category = btn.dataset.category || '';
        state.featured = '';
        renderCategoryPills(categories);
        loadProducts();
      });
    });
  }

  async function loadProducts() {
    syncUrl();
    resultsCountEl.textContent = 'Updating results...';
    try {
      const data = await window.StoreAPI.getProducts({
        search: state.search,
        category: state.category,
        minPrice: state.minPrice,
        maxPrice: state.maxPrice,
        inStock: state.inStock ? '1' : '',
        featured: state.featured,
        sort: state.sort
      });

      if (!categoriesLoaded && Array.isArray(data.categories)) {
        categoriesLoaded = true;
        renderCategoryPills(data.categories);
      }

      const products = data.products || [];
      resultsCountEl.textContent = `Showing ${products.length} ${products.length === 1 ? 'product' : 'products'}`;

      if (products.length === 0) {
        gridEl.innerHTML = `
          <div class="empty-state" style="grid-column: 1 / -1;">
            <h3>No matching products found</h3>
            <p>Try adjusting your search keywords, category, or price range filters.</p>
            <button type="button" class="btn btn-primary" id="inline-reset-btn">Clear All Filters</button>
          </div>
        `;
        document.getElementById('inline-reset-btn').addEventListener('click', resetFilters);
        return;
      }

      gridEl.innerHTML = products.map(renderProductCard).join('');
      attachQuickAddHandlers(gridEl, products);
    } catch (err) {
      resultsCountEl.textContent = 'Error loading products';
      gridEl.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <h3>Unable to load catalog</h3>
          <p>${escapeHtml(err.message)}</p>
        </div>
      `;
    }
  }

  function resetFilters() {
    state.search = '';
    state.category = '';
    state.minPrice = '';
    state.maxPrice = '';
    state.inStock = false;
    state.featured = '';
    state.sort = 'featured';

    searchInput.value = '';
    minPriceInput.value = '';
    maxPriceInput.value = '';
    inStockCheckbox.checked = false;
    sortSelect.value = 'featured';
    categoriesLoaded = false;
    loadProducts();
  }

  let searchTimer = null;
  searchInput.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      state.search = searchInput.value.trim();
      loadProducts();
    }, 250);
  });

  minPriceInput.addEventListener('change', () => {
    state.minPrice = minPriceInput.value.trim();
    loadProducts();
  });

  maxPriceInput.addEventListener('change', () => {
    state.maxPrice = maxPriceInput.value.trim();
    loadProducts();
  });

  inStockCheckbox.addEventListener('change', () => {
    state.inStock = inStockCheckbox.checked;
    loadProducts();
  });

  sortSelect.addEventListener('change', () => {
    state.sort = sortSelect.value;
    loadProducts();
  });

  resetBtn.addEventListener('click', resetFilters);

  loadProducts();
});
