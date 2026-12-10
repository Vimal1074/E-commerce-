# CodeAlpha E-commerce Store

A full-stack e-commerce web application built with **HTML, CSS, Vanilla JavaScript**, **Node.js**, **Express.js**, and **SQLite** (using Node.js built-in `node:sqlite`), featuring bcrypt password hashing, JWT authentication, live stock validation, persistent shopping cart, and Cash on Delivery checkout.

---

## Features

- **Storefront & Catalog**
  - Responsive homepage with hero showcase, category cards, trust highlights, and featured products.
  - Full product catalog with keyword search, category filtering, price range filters, in-stock filter, and sorting (Featured, Price Low-High, Price High-Low, Top Rated, Newest).
  - Detailed product view with stock badges, quantity stepper capped at live inventory, quick "Add to Cart" / "Buy Now", and related items.
- **Shopping Cart**
  - Persistent cart stored in `localStorage` across page reloads and synchronized with live database inventory.
  - Increment/decrement quantity controls and item removal with strict stock-limit enforcement.
  - Automatic calculation of subtotal, Free Express Shipping progress ($100+ threshold, otherwise $9.99 flat rate), and order total.
- **Authentication & Security**
  - User registration and login with server-side validation and `bcryptjs` password hashing.
  - Stateless JWT authentication (`Authorization: Bearer <token>`) protecting checkout and order history endpoints.
  - Helmet security headers, parameterized SQLite queries, and server-side price/stock calculation.
- **Checkout & Order Management**
  - Protected checkout workflow with shipping address form and **Cash on Delivery (COD)** payment method.
  - Atomic SQLite transactions (`BEGIN IMMEDIATE` / `COMMIT`) that create `orders` + `order_items` and safely deduct product stock.
  - Dedicated Order Confirmation receipt page and User Order History page with status filtering (`Pending`, `Processing`, `Delivered`).

---

## Tech Stack

- **Frontend:** HTML5, CSS3 (Responsive Grid/Flexbox), Vanilla JavaScript
- **Backend:** Node.js (`>=22.5.0`), Express.js
- **Database:** SQLite via built-in `node:sqlite` (`DatabaseSync`)
- **Authentication & Security:** `bcryptjs`, `jsonwebtoken`, `helmet`, `cors`, `dotenv`

---

## Project Structure

```text
├── backend/
│   ├── app.js                 # Express app configuration & static serving
│   ├── server.js              # Entry point (DB init, seed check, HTTP server)
│   ├── middleware/
│   │   ├── auth.js            # JWT verification middleware
│   │   └── errorHandler.js    # Centralized 404 & error handler
│   ├── routes/
│   │   ├── auth.js            # Auth endpoints (/register, /login, /me)
│   │   ├── products.js        # Product catalog & detail endpoints
│   │   └── orders.js          # Order placement & user order history
│   └── utils/
│       └── validators.js      # Request payload validation helpers
├── database/
│   ├── db.js                  # SQLite connection, schema creation & transaction helper
│   ├── seed.js                # Idempotent database seeder (16 products across 5 categories)
│   └── store.db               # SQLite database file (created automatically)
├── public/
│   ├── css/styles.css         # Shared responsive design system
│   ├── images/placeholder.svg # Offline/fallback product image
│   ├── js/                    # Modular frontend scripts per page
│   ├── index.html             # Homepage
│   ├── products.html          # Product listing & filters
│   ├── product.html           # Product details
│   ├── cart.html              # Shopping cart
│   ├── checkout.html          # Protected checkout
│   ├── order-confirmation.html# Order receipt
│   ├── orders.html            # Protected order history
│   └── auth.html              # Sign in & registration
├── .env.example               # Environment variable template
├── .gitignore
├── package.json
└── README.md
```

---

## Getting Started

### Prerequisites

- **Node.js v22.5.0 or higher** (Node.js v24+ recommended, with built-in `node:sqlite`)
- **npm**

### Installation & Running

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env` (a development `.env` is already included for local use) and update `JWT_SECRET` for production:
   ```env
   PORT=3000
   JWT_SECRET=your_long_random_secret
   JWT_EXPIRES_IN=7d
   DB_PATH=./database/store.db
   ```

3. **Seed the database (optional — `npm start` seeds automatically if empty):**
   ```bash
   npm run seed
   ```

4. **Start the application:**
   ```bash
   npm start
   ```
   For development with auto-reload:
   ```bash
   npm run dev
   ```

5. **Open in your browser:**
   Navigate to [http://localhost:3000](http://localhost:3000)

---

## Database Schema

- **`users`**: `id`, `name`, `email` (unique), `password_hash`, `created_at`
- **`products`**: `id`, `name`, `slug` (unique), `category`, `price`, `stock`, `description`, `image_url`, `featured`, `rating`, `reviews_count`, `created_at`
- **`orders`**: `id`, `order_number` (unique), `user_id` (FK), `customer_name`, `customer_email`, `phone`, `shipping_address`, `city`, `postal_code`, `country`, `payment_method`, `subtotal`, `shipping_fee`, `total_amount`, `status`, `notes`, `created_at`
- **`order_items`**: `id`, `order_id` (FK), `product_id` (FK), `product_name`, `product_image`, `unit_price`, `quantity`, `line_total`

---

## REST API Documentation

### Products

- **`GET /api/products`**
  - Query parameters: `search`, `category`, `featured` (`1` or `true`), `inStock` (`1` or `true`), `minPrice`, `maxPrice`, `sort` (`featured`, `price-asc`, `price-desc`, `rating`, `newest`).
  - Response: `{ products, categories, total }`

- **`GET /api/products/:id`**
  - Accepts numeric product `id` or `slug`.
  - Response: `{ product, relatedProducts }`

### Authentication

- **`POST /api/auth/register`**
  - Body: `{ "name": "Alex Rivera", "email": "alex@example.com", "password": "Password123" }`
  - Response (`201`): `{ message, token, user }`

- **`POST /api/auth/login`**
  - Body: `{ "email": "alex@example.com", "password": "Password123" }`
  - Response (`200`): `{ message, token, user }`

- **`GET /api/auth/me`** *(Protected — requires `Authorization: Bearer <token>`)*
  - Response (`200`): `{ user }`

### Orders

- **`POST /api/orders`** *(Protected — requires `Authorization: Bearer <token>`)*
  - Body:
    ```json
    {
      "customerName": "Alex Rivera",
      "customerEmail": "alex@example.com",
      "phone": "+1 555-234-5678",
      "shippingAddress": "742 Evergreen Terrace",
      "city": "San Francisco",
      "postalCode": "94107",
      "country": "United States",
      "paymentMethod": "Cash on Delivery",
      "notes": "Leave at front desk",
      "items": [
        { "productId": 1, "quantity": 2 }
      ]
    }
    ```
  - Validates inventory in a SQLite transaction, deducts stock safely, and creates the order with `Pending` status.
  - Response (`201`): `{ message, order }`

- **`GET /api/orders/my-orders`** *(Protected — requires `Authorization: Bearer <token>`)*
  - Response (`200`): `{ orders }` (sorted newest first, each containing its `items`)

- **`GET /api/orders/:id`** *(Protected — requires `Authorization: Bearer <token>`)*
  - Accepts order `id` or `order_number` belonging to the authenticated user.
  - Response (`200`): `{ order }`
