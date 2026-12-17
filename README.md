# FastStore – Multi-Vendor E-Commerce Marketplace

FastStore is a full-stack multi-vendor marketplace. Independent sellers apply to open a store, a platform administrator reviews and approves each application, and every approved store manages its own products, categories, inventory and orders. Customers browse all stores and buy from several of them through a single cart, paying cash on delivery.

The client is built with Next.js, React and TypeScript, and the server is a REST API built with Node.js, Express and MongoDB.

## 🌐 Live Demo

**[https://multi-vendor-e-commerce-marketplace-cyan.vercel.app/](https://multi-vendor-e-commerce-marketplace-cyan.vercel.app/)**

The front end and the back end are deployed on **Vercel** as two separate projects, and the database is hosted on **MongoDB Atlas**.

---

## ✨ Features

### Customers
* Browse all approved stores, search them and filter them by specialization.
* Search the whole marketplace from the navigation bar by product, store, category or store type, with live suggestions while typing and a full results page.
* Open the **categories** menu in the navigation bar, pick a store type (for example Supplements), then a category (for example Creatine) to see that category's products from all stores in one page.
* Open a store page, browse its categories and products, then search and sort them.
* Log in with a username and password or a Google account. Registration is confirmed with an email code (OTP), and a forgotten password can be reset by email.
* Add products from different stores to one cart. A guest cart is moved to the account after login.
* Check out once: the order is split automatically into one order per store, and payment is **cash on delivery**.
* Track orders by status, cancel a pending order, and manage personal data and saved addresses.
* Get an email when an order is shipped (with the amount to pay on delivery) and when it is delivered.

### Sellers (store owners)
* Apply for a store (name, URL, logo, cover image, description, specialization).
* After approval, use a private seller dashboard: sales overview, products, categories, inventory with low-stock alerts, store orders and store settings.
* Move each order through its allowed statuses: `pending` → `shipped` → `delivered`, or `cancelled` before delivery (stock is restored).
* **Ship an order** by entering the shipping company's email. The company receives the customer's name, phone and address, the items and the amount to collect, with a **Confirm delivery** button. No account is needed: the link opens a page where the company confirms the delivery, and the order becomes `delivered`.
* If the shipping company does not confirm, the owner can mark the order as delivered from the dashboard.

### Platform administrator
* Platform overview with statistics.
* Review store applications, then approve, reject (with a reason), suspend, reactivate or edit any store.
* Manage users (search, filter by role, ban and unban), view all platform orders (read only: only the store owner changes an order's status), and change platform settings such as closing new store applications.

### Roles and security
* Three roles: `SUPER_ADMIN`, `STORE_OWNER` (granted only when a store is approved) and `CUSTOMER`. Roles are always read from the database.
* Seller routes (`/seller/*`) find the store from the logged-in user and limit every query to that store, so a seller can never read or change another store's data.
* Order prices are always taken from the database, never from the request.
* The delivery link holds a random 32-byte secret. Only its SHA-256 hash is stored, it expires after 14 days, and it works only once. Opening the link only shows the order; the delivery is confirmed with a button, so email scanners that open links cannot confirm it.

---

## 📸 Screenshots

| Home page | All stores |
|---|---|
| ![Home page](docs/screenshots/01-home.jpg) | ![All stores](docs/screenshots/02-stores.jpg) |

| Marketplace search (live suggestions) | Categories menu |
|---|---|
| ![Marketplace search](docs/screenshots/03-search.jpg) | ![Categories menu](docs/screenshots/04-categories-menu.jpg) |

| One category from all stores | Product page |
|---|---|
| ![Category from all stores](docs/screenshots/05-browse-category.jpg) | ![Product page](docs/screenshots/06-product.jpg) |

| Login | Checkout (cash on delivery) |
|---|---|
| ![Login](docs/screenshots/07-login.jpg) | ![Checkout](docs/screenshots/08-checkout.jpg) |

| My orders | Store application |
|---|---|
| ![My orders](docs/screenshots/09-my-orders.jpg) | ![Store application](docs/screenshots/10-create-store.jpg) |

| Seller dashboard | Seller products |
|---|---|
| ![Seller dashboard](docs/screenshots/11-seller-dashboard.jpg) | ![Seller products](docs/screenshots/12-seller-products.jpg) |

| Store orders | Shipping an order (shipping company's email) |
|---|---|
| ![Store orders](docs/screenshots/13-store-orders.jpg) | ![Shipping an order](docs/screenshots/17-ship-order.jpg) |

| Emails: shipping company and customer | Delivery confirmation (shipping company, no login) |
|---|---|
| ![Delivery emails](docs/screenshots/18-delivery-emails.jpg) | ![Delivery confirmation](docs/screenshots/19-delivery-confirm.jpg) |

| Delivered order (confirmed by the shipping company) | Admin overview |
|---|---|
| ![Delivered order](docs/screenshots/20-order-delivered.jpg) | ![Admin overview](docs/screenshots/14-admin-overview.jpg) |

| Reviewing a store application | Users management |
|---|---|
| ![Store approval](docs/screenshots/15-store-approval.jpg) | ![Users management](docs/screenshots/16-admin-users.jpg) |

---

## 🛠️ Tech Stack

* **Front end:** Next.js, React, TypeScript, Tailwind CSS
* **Back end:** Node.js, Express, MongoDB (Mongoose), Redis
* **Authentication:** JWT in an HTTP-only cookie, Passport.js (local and Google OAuth), bcrypt
* **Images:** Multer and Cloudinary
* **Email:** Nodemailer (Gmail)
* **Hosting:** Vercel (client and server) and MongoDB Atlas (database)

## 📂 Project Structure

```
ecommerce-platform/
├── client/          Next.js front end (pages in app/, shared UI in components/)
└── server/          Express API
    ├── config/      database, Redis, Passport, Cloudinary, constants
    ├── controllers/ request handlers
    ├── Middleware/  authentication, roles, store ownership, errors
    ├── models/      Mongoose models (User, Store, Product, Category, Order, …)
    ├── routes/      API routes
    ├── services/    email templates, notifications and delivery links
    ├── utils/       shared helpers
    └── scripts/     e2e.test.js (automated end-to-end API test)
```

Main pages: `/` marketplace, `/stores` all stores, `/<storeSlug>` storefront, `/<storeSlug>/products/<productSlug>` product, `/cart` cart and checkout, `/userOrders` my orders, `/userdata` profile, `/create-store` store application, `/dashboard` seller dashboard, `/admin` platform admin, `/delivery/confirm?token=…` delivery confirmation for the shipping company (opened from its email).

---

## 🚀 Getting Started (local)

### Requirements
* [Node.js](https://nodejs.org/) 24 (npm is installed with it). After installing, open a new terminal so the `node` and `npm` commands are found.
* [MongoDB](https://www.mongodb.com/try/download/community) running locally, or a MongoDB Atlas connection string
* [Redis](https://redis.io/) (used for the registration OTP and password-reset tokens), local or hosted
* A Cloudinary account (image upload), a Gmail account with an app password (emails) and, optionally, Google OAuth credentials

### 1. Clone the repository
```bash
git clone https://github.com/Abdoosama-0/Multi-Vendor-E-commerce-Marketplace.git
cd Multi-Vendor-E-commerce-Marketplace
```

### 2. Configure the server
Create `server/.env` with the variables listed in the [environment variables](#-environment-variables) table, for example:
```env
MONGODB_URI=mongodb://127.0.0.1:27017/faststore
SECRET_TOKEN=any_long_random_string
REDIS_URL=redis://127.0.0.1:6379
FRONT_URL=http://localhost:3000
Server_PORT=5000
CLOUD_NAME=your_cloudinary_cloud_name
API_KEY=your_cloudinary_api_key
API_SECRET=your_cloudinary_api_secret
EMAIL_USER=your_gmail_address
EMAIL_PASS=your_gmail_app_password
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
CALLBACK_URL=http://localhost:5000/auth/google/callback
SUPER_ADMIN_EMAIL=admin@example.com
```

### 3. Configure the client
Create `client/.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:5000
```

### 4. Install and run the server
```bash
cd server
npm install
npm run dev
```
The API runs on `http://localhost:5000`.

### 5. Install and run the client (in a second terminal)
```bash
cd client
npm install
npm run dev
```
Open `http://localhost:3000` in the browser.

### 6. Create the first administrator
New accounts are always `CUSTOMER`. Register normally through the site, then give your account the admin role in MongoDB:
```js
db.users.updateOne({ email: "you@example.com" }, { $set: { role: "SUPER_ADMIN" } })
```

---

## 🔑 Environment Variables

### Server (`server/.env`)

| Variable | Required | Description |
|---|---|---|
| `MONGODB_URI` | Yes | MongoDB connection string (local or Atlas), including the database name |
| `SECRET_TOKEN` | Yes | Secret key used to sign the JWT login tokens |
| `REDIS_URL` | Yes | Redis connection URL, used for registration OTP codes and password-reset tokens |
| `FRONT_URL` | Yes | Address of the front end, used in links inside emails (e.g. password reset and delivery confirmation) |
| `CLOUD_NAME` | Yes | Cloudinary cloud name (product and store images) |
| `API_KEY` | Yes | Cloudinary API key |
| `API_SECRET` | Yes | Cloudinary API secret |
| `EMAIL_USER` | Yes | Gmail address that sends the emails |
| `EMAIL_PASS` | Yes | Gmail app password for `EMAIL_USER` |
| `GOOGLE_CLIENT_ID` | Yes | Google OAuth client ID ("Sign in with Google") |
| `GOOGLE_CLIENT_SECRET` | Yes | Google OAuth client secret |
| `CALLBACK_URL` | Yes | Google OAuth callback: `<server URL>/auth/google/callback` (must also be added in Google Cloud Console) |
| `SUPER_ADMIN_EMAIL` | No | Comma-separated emails that receive new store-application notices. If empty, the platform setting is used, then all `SUPER_ADMIN` accounts |
| `Server_PORT` | No | Port of the API when run locally (default `5000`) |

### Client (`client/.env.local`)

| Variable | Required | Description |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | Yes | Address of the back end, without a trailing `/` (e.g. `http://localhost:5000`) |

> Never commit `.env` or `.env.local`; they contain secrets. `NEXT_PUBLIC_API_URL` is sent to the browser, so it must hold only the public API address.

---

## 🧪 Automated Tests

`server/scripts/e2e.test.js` is an end-to-end API test with **100 checks**. It starts the server on a temporary local database and sends real requests as different users to check roles, the store approval workflow, isolation between stores, multi-store checkout, stock handling, order status transitions and the delivery confirmation link.

```bash
cd server
# macOS / Linux
MONGODB_URI=mongodb://127.0.0.1:27017/faststore_e2e_test node scripts/e2e.test.js
# Windows PowerShell
$env:MONGODB_URI="mongodb://127.0.0.1:27017/faststore_e2e_test"; node scripts/e2e.test.js
```

The script refuses to run against a non-local database and **deletes the database it is given**, so always use a separate test database name. The expected result is `100 passed, 0 failed`.

---

## ☁️ Deployment

* **Front end:** Vercel project with root directory `client`, and `NEXT_PUBLIC_API_URL` set to the back-end URL.
* **Back end:** Vercel project with root directory `server`, Node.js 24, and the server variables above (with `FRONT_URL` set to the front-end URL).
* **Database:** MongoDB Atlas. Allow access from Vercel under *Network Access* (`0.0.0.0/0`).
* **Redis:** a hosted Redis service (for example Upstash or Redis Cloud) for `REDIS_URL`.

## 📬 Contact

* **Email:** abdalrhman.osama.mostafa@gmail.com
