require('dotenv').config();
const { getDb } = require('../database/db');
const { seedProductsIfEmpty } = require('../database/seed');
const { createApp } = require('./app');

const PORT = Number(process.env.PORT) || 3000;

function startServer() {
  getDb();
  const seedStatus = seedProductsIfEmpty();
  if (seedStatus.seeded) {
    console.log(`[DB] Seeded ${seedStatus.count} initial products.`);
  }

  const app = createApp();
  const server = app.listen(PORT, () => {
    console.log(`CodeAlpha E-commerce Store running at http://localhost:${PORT}`);
  });

  return server;
}

if (require.main === module) {
  startServer();
}

module.exports = { startServer };
