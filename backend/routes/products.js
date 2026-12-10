const express = require('express');
const { getDb } = require('../../database/db');

const router = express.Router();

const SORT_CLAUSES = {
  featured: 'featured DESC, rating DESC, id ASC',
  'price-asc': 'price ASC, id ASC',
  'price-desc': 'price DESC, id ASC',
  rating: 'rating DESC, reviews_count DESC, id ASC',
  newest: 'id DESC'
};

router.get('/', (req, res, next) => {
  try {
    const db = getDb();
    const {
      search = '',
      category = '',
      featured = '',
      inStock = '',
      minPrice = '',
      maxPrice = '',
      sort = 'featured'
    } = req.query;

    const conditions = [];
    const params = [];

    const trimmedSearch = String(search).trim();
    if (trimmedSearch) {
      conditions.push('(name LIKE ? OR description LIKE ? OR category LIKE ?)');
      const pattern = `%${trimmedSearch}%`;
      params.push(pattern, pattern, pattern);
    }

    const trimmedCategory = String(category).trim();
    if (trimmedCategory && trimmedCategory.toLowerCase() !== 'all') {
      conditions.push('category = ?');
      params.push(trimmedCategory);
    }

    if (featured === '1' || featured === 'true') {
      conditions.push('featured = 1');
    }

    if (inStock === '1' || inStock === 'true') {
      conditions.push('stock > 0');
    }

    const minVal = Number(minPrice);
    if (minPrice !== '' && Number.isFinite(minVal) && minVal >= 0) {
      conditions.push('price >= ?');
      params.push(minVal);
    }

    const maxVal = Number(maxPrice);
    if (maxPrice !== '' && Number.isFinite(maxVal) && maxVal >= 0) {
      conditions.push('price <= ?');
      params.push(maxVal);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const orderBy = SORT_CLAUSES[sort] || SORT_CLAUSES.featured;

    const products = db
      .prepare(`SELECT * FROM products ${whereClause} ORDER BY ${orderBy}`)
      .all(...params);

    const categoryRows = db
      .prepare('SELECT category, COUNT(*) AS count FROM products GROUP BY category ORDER BY category ASC')
      .all();

    res.json({
      products,
      categories: categoryRows,
      total: products.length
    });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', (req, res, next) => {
  try {
    const db = getDb();
    const rawParam = String(req.params.id).trim();
    const numericId = Number(rawParam);

    const product = Number.isInteger(numericId) && numericId > 0
      ? db.prepare('SELECT * FROM products WHERE id = ?').get(numericId)
      : db.prepare('SELECT * FROM products WHERE slug = ?').get(rawParam);

    if (!product) {
      return res.status(404).json({ error: 'Product not found.' });
    }

    const relatedProducts = db
      .prepare('SELECT * FROM products WHERE category = ? AND id != ? ORDER BY featured DESC, rating DESC LIMIT 4')
      .all(product.category, product.id);

    res.json({ product, relatedProducts });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
