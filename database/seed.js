require('dotenv').config();
const { getDb, runTransaction } = require('./db');

const SEED_PRODUCTS = [
  {
    name: 'AeroStudio ANC Wireless Headphones',
    slug: 'aerostudio-anc-wireless-headphones',
    category: 'Audio & Headphones',
    price: 249.99,
    stock: 18,
    featured: 1,
    rating: 4.9,
    reviews_count: 142,
    image_url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80',
    description:
      'Engineered with hybrid active noise cancellation, 40mm custom neodymium drivers, and memory-foam protein leather ear cushions. Delivers up to 38 hours of uninterrupted studio-grade wireless audio with USB-C fast charging.'
  },
  {
    name: 'PulseSound Portable Bluetooth Speaker',
    slug: 'pulsesound-portable-bluetooth-speaker',
    category: 'Audio & Headphones',
    price: 119.00,
    stock: 25,
    featured: 0,
    rating: 4.7,
    reviews_count: 89,
    image_url: 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=900&q=80',
    description:
      '360-degree omnidirectional acoustic projection housed in an IP67 waterproof anodized fabric enclosure. Features dual passive bass radiators, Bluetooth 5.3 multipoint pairing, and 20-hour battery life.'
  },
  {
    name: 'ClarityPro True Wireless Earbuds',
    slug: 'claritypro-true-wireless-earbuds',
    category: 'Audio & Headphones',
    price: 149.50,
    stock: 30,
    featured: 1,
    rating: 4.8,
    reviews_count: 214,
    image_url: 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=900&q=80',
    description:
      'Compact acoustic precision with adaptive transparency mode, 6-microphone AI call clarity, and wireless Qi charging case. Built for daily commutes, workouts, and focused deep work.'
  },
  {
    name: 'Chronos Apex AMOLED Smartwatch',
    slug: 'chronos-apex-amoled-smartwatch',
    category: 'Wearables & Smart Tech',
    price: 299.00,
    stock: 14,
    featured: 1,
    rating: 4.9,
    reviews_count: 176,
    image_url: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80',
    description:
      'Sapphire crystal 1.43-inch AMOLED display framed in brushed titanium. Tracks dual-band GPS, continuous heart rate, blood oxygen, sleep recovery, and delivers 10-day battery endurance.'
  },
  {
    name: 'VeloBand Minimalist Fitness Tracker',
    slug: 'veloband-minimalist-fitness-tracker',
    category: 'Wearables & Smart Tech',
    price: 89.99,
    stock: 34,
    featured: 0,
    rating: 4.6,
    reviews_count: 67,
    image_url: 'https://images.unsplash.com/photo-1575311373937-040b8e1fd5b6?auto=format&fit=crop&w=900&q=80',
    description:
      'Featherweight 18g activity band with automatic workout detection, gentle haptic alarm, and 5ATM swim resistance. Syncs seamlessly across iOS and Android.'
  },
  {
    name: 'KeyCraft TKL Mechanical Keyboard',
    slug: 'keycraft-tkl-mechanical-keyboard',
    category: 'Computing & Accessories',
    price: 159.00,
    stock: 16,
    featured: 1,
    rating: 4.9,
    reviews_count: 198,
    image_url: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=900&q=80',
    description:
      'CNC-machined aluminum tenkeyless mechanical keyboard with hot-swappable tactile switches, double-shot PBT keycaps, gasket mount dampening, and tri-mode Bluetooth/2.4GHz/USB-C connectivity.'
  },
  {
    name: 'PrecisionGlide Ergonomic Wireless Mouse',
    slug: 'precisionglide-ergonomic-wireless-mouse',
    category: 'Computing & Accessories',
    price: 79.50,
    stock: 28,
    featured: 0,
    rating: 4.7,
    reviews_count: 112,
    image_url: 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=900&q=80',
    description:
      'Sculpted ergonomic silhouette with a magnetic free-spin scroll wheel, 8000 DPI optical sensor that tracks even on glass, and instant switching between three paired workstations.'
  },
  {
    name: 'NexusDock 11-in-1 USB-C Hub',
    slug: 'nexusdock-11-in-1-usb-c-hub',
    category: 'Computing & Accessories',
    price: 69.00,
    stock: 40,
    featured: 0,
    rating: 4.6,
    reviews_count: 95,
    image_url: 'https://images.unsplash.com/photo-1625842268584-8f3296236761?auto=format&fit=crop&w=900&q=80',
    description:
      'Single-cable desktop expansion featuring dual 4K HDMI, 100W Power Delivery pass-through, Gigabit Ethernet, SD/TF UHS-II card readers, and high-speed 10Gbps USB-A/C ports.'
  },
  {
    name: 'LuminaBar Architectural Desk Lamp',
    slug: 'luminabar-architectural-desk-lamp',
    category: 'Home & Workspace',
    price: 129.00,
    stock: 15,
    featured: 1,
    rating: 4.8,
    reviews_count: 83,
    image_url: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=900&q=80',
    description:
      'Precision-balanced cantilever LED task lamp with CRI 97+ glare-free illumination, stepless color temperature control (2700K-6500K), and integrated ambient auto-dimming sensor.'
  },
  {
    name: 'NordicFelt Merino Desk Mat',
    slug: 'nordicfelt-merino-desk-mat',
    category: 'Home & Workspace',
    price: 45.00,
    stock: 50,
    featured: 0,
    rating: 4.7,
    reviews_count: 134,
    image_url: 'https://images.unsplash.com/photo-1593062096033-9a26b09da705?auto=format&fit=crop&w=900&q=80',
    description:
      'Extra-large 900x400mm merino wool felt desk pad with natural anti-slip cork backing. Softens wrist contact, dampens keyboard acoustics, and anchors your workspace.'
  },
  {
    name: 'EmberCup Temperature-Control Mug',
    slug: 'embercup-temperature-control-mug',
    category: 'Home & Workspace',
    price: 94.00,
    stock: 22,
    featured: 0,
    rating: 4.5,
    reviews_count: 74,
    image_url: 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=900&q=80',
    description:
      'Matte ceramic-coated stainless smart mug that keeps coffee or tea at your exact preferred temperature (50°C–65°C) for up to 90 minutes on a single charge or all day on its coaster.'
  },
  {
    name: 'OpticPrime 35mm Mirrorless Camera Kit',
    slug: 'opticprime-35mm-mirrorless-camera-kit',
    category: 'Photography & Travel',
    price: 899.00,
    stock: 7,
    featured: 1,
    rating: 4.9,
    reviews_count: 61,
    image_url: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=900&q=80',
    description:
      'Compact 26MP APS-C mirrorless camera paired with a razor-sharp 35mm f/1.8 prime lens. Features 5-axis in-body stabilization, 4K60 10-bit video, and weather-sealed magnesium alloy chassis.'
  },
  {
    name: 'NomadPack 24L Weatherproof Backpack',
    slug: 'nomadpack-24l-weatherproof-backpack',
    category: 'Photography & Travel',
    price: 165.00,
    stock: 19,
    featured: 0,
    rating: 4.8,
    reviews_count: 152,
    image_url: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=80',
    description:
      'Crafted from recycled 840D ballistic nylon with YKK AquaGuard zippers, suspended 16-inch laptop vault, modular camera cube compatibility, and luggage pass-through sleeve.'
  },
  {
    name: 'CarbonTripod Ultra-Light Travel Stand',
    slug: 'carbontripod-ultra-light-travel-stand',
    category: 'Photography & Travel',
    price: 189.00,
    stock: 11,
    featured: 0,
    rating: 4.7,
    reviews_count: 48,
    image_url: 'https://images.unsplash.com/photo-1510127034890-ba27508e9f1c?auto=format&fit=crop&w=900&q=80',
    description:
      '8-layer carbon fiber travel tripod weighing just 1.1kg while supporting up to 12kg payloads. Collapses to water-bottle diameter with Arca-Swiss precision ball head.'
  },
  {
    name: 'VoltCore 20000mAh GaN Power Bank',
    slug: 'voltcore-20000mah-gan-power-bank',
    category: 'Computing & Accessories',
    price: 84.00,
    stock: 32,
    featured: 0,
    rating: 4.8,
    reviews_count: 121,
    image_url: 'https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?auto=format&fit=crop&w=900&q=80',
    description:
      'Airline-safe 74Wh portable power station delivering 100W bidirectional USB-C Power Delivery. Charges laptops, tablets, and phones simultaneously with real-time OLED wattage telemetry.'
  },
  {
    name: 'StudioStand Aluminum Laptop Riser',
    slug: 'studiostand-aluminum-laptop-riser',
    category: 'Home & Workspace',
    price: 58.00,
    stock: 27,
    featured: 0,
    rating: 4.6,
    reviews_count: 91,
    image_url: 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=900&q=80',
    description:
      'Bead-blasted anodized aluminum laptop stand engineered to elevate screens to ergonomic eye level while improving passive airflow and freeing desk space underneath.'
  }
];

function seedProductsIfEmpty() {
  const db = getDb();
  const row = db.prepare('SELECT COUNT(*) AS count FROM products').get();
  if (row && row.count > 0) {
    return { seeded: false, count: row.count };
  }

  runTransaction((txDb) => {
    const stmt = txDb.prepare(`
      INSERT INTO products (
        name, slug, category, price, stock, description, image_url, featured, rating, reviews_count
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const p of SEED_PRODUCTS) {
      stmt.run(
        p.name,
        p.slug,
        p.category,
        p.price,
        p.stock,
        p.description,
        p.image_url,
        p.featured,
        p.rating,
        p.reviews_count
      );
    }
  });

  return { seeded: true, count: SEED_PRODUCTS.length };
}

if (require.main === module) {
  const result = seedProductsIfEmpty();
  if (result.seeded) {
    console.log(`Database seeded successfully with ${result.count} products.`);
  } else {
    console.log(`Database already contains ${result.count} products. Skipping seed.`);
  }
}

module.exports = {
  SEED_PRODUCTS,
  seedProductsIfEmpty
};
