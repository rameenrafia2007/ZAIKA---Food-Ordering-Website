# Zaika - Online Food Ordering System (Complete Project)

A full-stack online food ordering web application built with **Node.js**, **Express**, **PostgreSQL**, **HTML**, **CSS**, and **Vanilla JavaScript**. It combines responsive front-end design, dynamic cart & promo logic, form validation, session-based authentication, custom middleware, and a full CRUD REST API in one complete project.

---

## Key Features

### Front-End & User Experience

- **Dynamic Home Page (`/`):** Loads menu items, featured dishes, and category filter chips directly from PostgreSQL.
- **Interactive Shopping Cart:** Add dishes, update quantities, view totals in real time, and apply promo codes (`ZAIKA10`, `DESI20`).
- **Validated Registration (`/register`):** Client-side form validation (`public/js/validation.js`) that saves new customer accounts to the database.
- **User Authentication (`/login`, `/logout`):** Log in using either a username or registered email with hashed password verification and session cookies (`zaika.sid`, `httpOnly`, 30-minute expiry).
- **Protected Dashboard (`/user/dashboard`):** Displays a personalized welcome, user orders, and menu management controls after login.
- **Orders Tracking (`/user/orders`):** View and manage placed orders with status support (`Pending`, `Preparing`, `Delivered`, `Cancelled`).

### Back-End & Architecture

- **Express 5 REST API:** Modular MVC-style layout separating `routes/`, `controllers/`, `middleware/`, and `config/`.
- **Custom Middleware:**
  - `logger.js` — Logs HTTP method, URL, and timestamp for every request.
  - `auth.js` — `checkLogin` (redirects unauthenticated page visits to `/login`) and `checkApiLogin` (returns `401 JSON` for API calls).
  - `validate.js` — Validates request bodies for menu items and orders before controllers run.
  - `errorHandler.js` — Centralized error handling returning JSON for `/api/*` routes and HTML for pages.
- **PostgreSQL Integration (`pg`):** Automatically initializes the `zaika_full` database, creates tables, and seeds starting data on startup.

---

## Database Schema (`schema.sql`)

| Table        | Purpose                                  | Key Columns                                                                      |
| ------------ | ---------------------------------------- | -------------------------------------------------------------------------------- |
| `users`      | Registered customers & login accounts    | `id`, `username`, `password`, `full_name`, `phone`, `email`, `branch`, `address` |
| `menu_items` | Dishes displayed on the website          | `id`, `name`, `price`, `category`, `description`, `image`, `tag`                 |
| `orders`     | Customer orders linked to users & dishes | `id`, `user_id`, `menu_item_id`, `quantity`, `address`, `status`, `created_at`   |

---

## API Endpoints

### Pages & Auth

| Method | Endpoint          | Access    | Description                         |
| ------ | ----------------- | --------- | ----------------------------------- |
| `GET`  | `/`               | Public    | Home page with dynamic menu         |
| `GET`  | `/login`          | Public    | Login page                          |
| `POST` | `/login`          | Public    | Authenticates user & starts session |
| `GET`  | `/register`       | Public    | Registration page                   |
| `POST` | `/api/register`   | Public    | Registers a new customer            |
| `GET`  | `/api/auth/me`    | Public    | Returns current auth status         |
| `GET`  | `/logout`         | Public    | Destroys session & logs out         |
| `GET`  | `/user/dashboard` | Protected | User dashboard page                 |
| `GET`  | `/user/orders`    | Protected | User orders page                    |
| `GET`  | `/user/me`        | Protected | Returns logged-in user profile      |

### Menu API (`/api/menu`)

| Method   | Endpoint        | Access    | Description                     |
| -------- | --------------- | --------- | ------------------------------- |
| `GET`    | `/api/menu`     | Public    | Get all menu items              |
| `GET`    | `/api/menu/:id` | Public    | Get a single menu item          |
| `POST`   | `/api/menu`     | Protected | Add a new menu item (validated) |
| `PUT`    | `/api/menu/:id` | Protected | Update an existing menu item    |
| `DELETE` | `/api/menu/:id` | Protected | Delete a menu item              |

### Orders API (`/api/orders`) — _Login Required_

| Method   | Endpoint          | Description                           |
| -------- | ----------------- | ------------------------------------- |
| `GET`    | `/api/orders`     | Get all orders for the logged-in user |
| `GET`    | `/api/orders/:id` | Get a specific order                  |
| `POST`   | `/api/orders`     | Create a new order (validated)        |
| `PUT`    | `/api/orders/:id` | Update an existing order              |
| `DELETE` | `/api/orders/:id` | Delete an order                       |

---

## Tech Stack

- **Frontend:** HTML5, CSS3, Vanilla JavaScript, Bootstrap (CDN)
- **Backend:** Node.js, Express (`^5.3.0`), `express-session` (`^1.19.0`), `dotenv` (`^18.0.10`)
- **Database:** PostgreSQL (`pg` `^8.23.1`)
- **Testing:** Built-in API test script (`test-api.js`) using a separate `zaika_test` database

---

## Project Structure

```text
ZAIKA/
├── config/
│   └── db.js              # PostgreSQL pool, schema init & password hashing
├── controllers/
│   ├── mainController.js  # Home, login, register, logout, auth status
│   ├── menuController.js  # CRUD operations for menu items
│   ├── orderController.js # CRUD operations for customer orders
│   └── userController.js  # Dashboard, orders page & profile JSON
├── middleware/
│   ├── auth.js            # Page & API session guards
│   ├── errorHandler.js    # Centralized error handler
│   ├── logger.js          # Request logger
│   └── validate.js        # Input validation for menu & orders
├── public/
│   ├── images/            # Food & brand images
│   ├── js/                # common.js, script.js, validation.js
│   ├── index.html         # Main storefront page
│   ├── login.html         # Login page
│   ├── register.html      # Registration page
│   ├── dashboard.html     # User dashboard
│   ├── orders.html        # Orders management page
│   └── style.css          # Stylesheet
├── routes/                # mainRoutes, userRoutes, menuRoutes, orderRoutes
├── .env.example           # Environment variables template
├── .gitignore             # Excludes node_modules/ and .env
├── app.js                 # Express app entry point
├── package.json           # Dependencies & scripts
├── schema.sql             # PostgreSQL schema reference
├── start.bat              # Windows quick-start script
└── test-api.js            # Automated API endpoint tests

All assignments in one website, running on http://localhost:3000

| Assignment | What it adds | Where |
|---|---|---|
| Web Assignment 01 | HTML + CSS front end | public/index.html, public/style.css |
| Web Assignment 02 | JavaScript cart, promo codes, closures | public/js/script.js |
| Lab 02 | Registration form validation | public/register.html, public/js/validation.js |
| Lab 03 | Express, login, sessions, cookie, middleware | app.js, routes/, controllers/, middleware/ |
| Lab 04 | PostgreSQL + CRUD REST API | config/db.js, menuController, orderController |

## How to run (Windows)
1. Install Node.js and PostgreSQL. The PostgreSQL service must be running.
2. Copy `.env.example` to `.env` and type your PostgreSQL password in `DB_PASSWORD`.
3. Double-click `start.bat` (or run `npm install` and then `npm start`).
4. Open http://localhost:3000 in the browser. Internet is needed for fonts and Bootstrap (CDN).

The database `zaika_full`, the tables and the starting data are created automatically.
Run `npm test` to test all API endpoints (uses a separate database `zaika_test`).

## How the pages work together
- **Home (/)**: full Zaika website. Menu, featured dishes and filter chips are loaded from the database.
- **Cart**: add dishes, change quantity, promo codes ZAIKA10 / DESI20. **Checkout saves the order in PostgreSQL** and needs a login and a delivery address.
- **Sign up (/register)**: validated form, saves the customer in the `users` table and logs them in.
- **Log in (/login)**: use the email you registered with, or demo users `ali` / `sara` (password `1234`).
- **Dashboard (/user/dashboard)**: opens after login - welcome message, your details, order stats, recent orders, and the Manage Menu section (create, read, update, delete dishes).
- **My Orders (/user/orders)**: create, read, update, delete your own orders (login needed).
- Logout removes the session and cookie.
```
