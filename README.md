# StaySphere

**Find Space. Live Easy.**

![Stack](https://img.shields.io/badge/Stack-MERN-3b82f6)
![Frontend](https://img.shields.io/badge/Frontend-React%2018%20%2B%20Vite%20%2B%20Tailwind%20CSS-06b6d4)
![Backend](https://img.shields.io/badge/Backend-Node.js%20%2B%20Express-10b981)
![Database](https://img.shields.io/badge/Database-MongoDB%20%2B%20Mongoose-22c55e)
![Virtual%20Tour](https://img.shields.io/badge/Virtual%20Tour-Pannellum%20360%C2%B0-8b5cf6)

---

## 1. Project Introduction

**StaySphere** is a full-stack student and young working-professional living management platform built on the MERN stack.

- **Tagline:** *Find Space. Live Easy.*
- **Problem Statement:** Students and young professionals relocating to a new city often struggle with unverified PG photos, brokerage charges, uncertainty over bed availability, finding trustworthy daily meals and groceries, spending time preparing vegetables, and sourcing affordable short-term furniture.
- **Project Objectives:**
  - Provide transparent discovery and individual bed booking for **PGs, Hostels, and Shared Flats** with **360° equirectangular virtual tours**.
  - Unify everyday essentials (**Tiffin Services, Daily Dairy, Fruits, Fresh Vegetables, Pre-Cut Produce, and Furniture Marketplace**) under a single account.
  - Enforce strict role-based backend authorization across **Student/Tenant**, **Property Owner**, **Service Vendor**, **Security Personnel**, and **Administrator** workflows.
- **Target Users:** College/university students, interns, young working professionals, PG/flat owners, local meal/produce vendors, and campus gate security staff.

---

## 2. Project Overview

StaySphere bridges housing discovery and daily student living through one React frontend (`frontend/`) backed by a modular Express + MongoDB REST API (`backend/`). Visitors can publicly search properties across Indian student hubs (**Noida, Greater Noida, Ghaziabad, Delhi, Gurgaon, Bangalore, Pune, Hyderabad, Mumbai, Chennai**), inspect categorized photos and interactive Pannellum 360° room scenes, calculate move-in costs dynamically, and browse food, pre-cut produce, and furniture listings. Authenticated users manage bookings, scheduled physical visits, recurring subscriptions, shopping carts, complaints, and security gate operations from role-specific dashboards.

---

## 3. Key Features

### Implemented Features
- **Accommodation Discovery & Filters (`/properties`):** Search by keyword, city, property type (`PG`, `Flat`, `Hostel`), gender preference, room sharing (`Single`, `Double`, `Triple`, `Dormitory`), maximum budget, amenities checklist, 360° tour availability, sorting (`Featured`, `Popular`, `Recent`, `Budget`, `Rating`), and quick chips (`Available Beds`, `Fully Occupied`).
- **360° Virtual Property Tours:** Integrated Pannellum `2.5.6` equirectangular room viewer (`PannellumViewer.jsx`) using local panoramic assets (`/panoramas/*.jpg`) with multi-scene switching and clean fallbacks when a listing has photos only.
- **Property Details & Reviews (`/properties/:id`):** Categorized gallery + fullscreen lightbox, visual facilities grid mapped to local assets (`/images/...`), room/individual bed availability selector (`BedAvailabilityGrid.jsx`), dynamic tenure/meal rent calculator (`RentCalculator.jsx`), house rules, and live resident reviews + rating aggregation (`Review.js`).
- **Side-by-Side Comparison:** Compare up to 3 properties on rent, deposit, vacant beds, 360° tours, meals, and ratings (`PropertyCompareModal.jsx`).
- **Bed Bookings & Visit Scheduling:** Overlapping-date bed booking prevention (`HTTP 409 Conflict`), server-side pricing validation, Owner accept/reject workflow, and physical property visit booking.
- **Authentication & Security:** JWT bearer authentication, `bcryptjs` password hashing, rate-limited auth endpoints, role-based backend & route protection, saved properties, saved addresses, and **Change Password** modal (`PUT /api/auth/change-password`).
- **Food & Daily Essentials (`/tiffin`, `/essentials`):** Tiffin meal plans (daily/weekly/monthly subscriptions with pause/resume/cancel) plus daily dairy, fruits, and vegetables.
- **Pre-Cut Produce (`/pre-cut`):** Ready-to-eat pre-cut fruit bowls and chopped vegetables featuring packaging, RO/ozone wash, storage guidance, package sizes, and custom prep notes.
- **Furniture Marketplace (`/furniture`, `/furniture/:id`):** Browse new and second-hand furniture, create/edit/mark-sold listings, bookmark favorites, and send buyer-seller pickup inquiries.
- **Unified Shopping Cart & Checkout (`/cart`):** Server-validated cart pricing, saved delivery address management, delivery slot selection, and order tracking.
- **Role-Based Dashboards:**
  - **Student Dashboard (`/dashboard`):** Recent searches, active bookings, scheduled visits, saved properties, food orders, subscriptions, personal furniture listings, complaints & support tickets, profile editing, Change Password, and recommended stays.
  - **Owner Dashboard (`/owner/dashboard`):** Create/edit/delist properties, manage amenities, toggle individual bed occupancy, accept/reject booking requests, manage visit requests, demo monthly earnings, and property performance chart.
  - **Vendor Dashboard (`/vendor/dashboard`):** Add/toggle/remove food & grocery items, manage incoming order statuses, and view active subscriptions.
  - **Security Dashboard (`/security/dashboard`):** Assigned property monitor, today/expected/inside/completed/pending-ID counters, Verify ID / Check-In / Check-Out / Deny Entry gate workflow, visitor logs, security incident reporting, and emergency contacts.
  - **Admin Dashboard (`/admin/dashboard`):** Platform metrics, monthly booking trend & city/user analytics charts, approve/reject/delist property listings, manage user roles, resolve complaints, moderate furniture & products, and inspect security logs.

### Partially Implemented / Demo-Simulated Behavior
- **Payments:** Checkout (`Cash on Delivery` / `UPI on Delivery`) and PG move-in totals record booking/order ledgers without a third-party live payment gateway.
- **Historical Analytics:** Monthly booking trend chart prior to live database activity includes seeded demonstration baseline figures; Owner monthly earnings are computed from currently occupied beds.
- **Media Upload UX:** Property and furniture image fields accept image URLs or local asset presets rather than cloud object-storage file uploads.

---

## 4. Technology Stack

| Layer | Technologies Verified in Project |
| :--- | :--- |
| **Frontend** | React `18.3.1`, Vite `5.4.8`, Tailwind CSS `3.4.13`, React Router DOM `6.26.2`, Axios `1.7.7`, Lucide React `0.446.0`, PostCSS `8.4.47`, Autoprefixer `10.4.20` |
| **Backend** | Node.js (ESM), Express `4.21.0`, dotenv `16.4.5`, cors `2.8.5` |
| **Database** | MongoDB with Mongoose `8.7.0`, MongoDB Memory Server `10.0.0` (test fallback when local `mongod` is offline) |
| **Authentication & Security** | JSON Web Tokens (`jsonwebtoken` `9.0.2`), Password Hashing (`bcryptjs` `2.4.3`), Custom sliding-window IP rate limiter (`rateLimiter.js`), HTTP security headers (`nosniff`, `SAMEORIGIN`, `Referrer-Policy`) |
| **External Libraries / Services** | Pannellum `2.5.6` via jsDelivr CDN (`frontend/index.html`) for interactive 360° virtual tours |
| **Development & Testing** | Native Node.js integration test runner (`backend/src/tests/runTests.js`), Vite production bundler (`vite build`), concurrent root runner (`start-all.js`) |

---

## 5. System Architecture

The React frontend communicates with the Express REST API over HTTP/JSON (`/api/*` proxied via Vite in development to `http://localhost:5001`). Express verifies JWT bearer tokens and user roles via middleware before executing Mongoose queries against MongoDB.

```mermaid
flowchart LR
    U["User Browser (React + Vite :5173)"] -->|"REST API JSON (/api/*)"| E["Express.js Server (:5001)"]
    U -->|"360° Panorama Engine"| P["Pannellum 2.5.6 + /panoramas & /images"]
    E -->|"JWT Protect & Authorize + Rate Limiter"| C["Controllers (Auth, Property, Booking, Review, Cart, Order, Security)"]
    C -->|"Mongoose ODM"| M[("MongoDB Database (staysphere)")]
```

---

## 6. Project Folder Structure

```text
StaySphere2/
├── .env.example                       # Root environment variable template
├── .gitignore
├── package.json                       # Root workspace scripts (start, dev, build, test)
├── start-all.js                       # Launches backend (:5001) and frontend (:5173) together
├── README.md
├── docs/                              # System design & development logs
├── frontend/
│   ├── index.html                     # HTML root + Pannellum 2.5.6 CDN links
│   ├── package.json
│   ├── tailwind.config.js
│   ├── vite.config.js                 # Dev server :5173 + /api -> :5001 proxy
│   ├── public/
│   │   ├── images/                    # Local organized accommodation, facility, type & avatar photos
│   │   └── panoramas/                 # Local equirectangular 360° tour images
│   └── src/
│       ├── App.jsx                    # Route table + AuthProvider + CartProvider + ProtectedRoute
│       ├── main.jsx
│       ├── index.css
│       ├── context/
│       │   ├── AuthContext.jsx
│       │   └── CartContext.jsx
│       ├── services/
│       │   └── api.js                 # Axios instance with JWT interceptor
│       ├── data/
│       │   ├── facilityAssets.js      # Local asset mapper & fallback images
│       │   └── mockProperties.js      # Client fallback accommodation dataset
│       ├── components/                # Navbar, Footer, PropertyCard, ProductCard, ChangePasswordModal, etc.
│       └── pages/                     # Home, PropertyList, PropertyDetail, Dashboards, Essentials, Furniture, Cart
└── backend/
    ├── .env.example                   # Backend environment template
    ├── package.json
    └── src/
        ├── server.js                  # Express app, security headers, CORS, route mounting
        ├── seed.js                    # Idempotent database seeder for demo roles & sample data
        ├── config/db.js               # MongoDB + MemoryServer connection helper
        ├── middleware/
        │   ├── auth.js                # protect & authorize(...roles) middleware
        │   └── rateLimiter.js         # Sliding-window auth endpoint rate limiter
        ├── models/                    # User, Property, Booking, Visit, Review, Complaint, SecurityIncident, Product, Cart, Order, Subscription, FurnitureListing
        ├── controllers/               # Route business logic handlers
        ├── routes/                    # Modular Express routers
        ├── data/                      # propertiesData.js, extendedProperties.js, marketplaceData.js
        └── tests/runTests.js          # Automated integration & RBAC security test suite
```

---

## 7. Prerequisites

- **Node.js:** v18+ recommended (verified on Node `v26.15.0`)
- **npm:** Included with Node.js
- **MongoDB:** Local MongoDB Community Server running on `127.0.0.1:27017` (or a MongoDB Atlas URI in `MONGODB_URI`)
- **Git:** For cloning and version control

---

## 8. Installation and Setup

### Step 1: Clone the GitHub Repository
```bash
git clone https://github.com/sakshirajput6nov/StaySphere.git
cd StaySphere2
```

### Step 2: Install Frontend Dependencies
```bash
npm install --prefix frontend
```

### Step 3: Install Backend Dependencies
```bash
npm install --prefix backend
```

### Step 4: Configure the Database
Start your local MongoDB daemon (`mongod`), or prepare a cloud MongoDB connection string:
```bash
# Example on macOS with Homebrew:
brew services start mongodb-community
```

### Step 5: Configure Environment Variables
Copy the placeholder environment file and fill in your local values inside `backend/.env`:
```bash
cp backend/.env.example backend/.env
```

### Step 6: Start the Backend Server (seeds database on startup)
```bash
npm start --prefix backend
# Runs on http://localhost:5001 (Health check: http://localhost:5001/api/health)
```

### Step 7: Start the Frontend Development Server (in a separate terminal)
```bash
npm run dev --prefix frontend
# Runs on http://localhost:5173
```

*Or run both simultaneously from the project root:*
```bash
node start-all.js
```

---

## 9. Environment Variables

Defined in `.env.example` and `backend/.env.example` using safe placeholder values (never commit `.env` or real secrets):

| Variable | Location | Purpose | Example Placeholder |
| :--- | :--- | :--- | :--- |
| `PORT` | `backend/.env` | Express API server port | `5001` |
| `NODE_ENV` | `backend/.env` | Runtime environment (`development` / `test`) | `development` |
| `FRONTEND_URL` | `backend/.env` | Allowed CORS frontend origin | `http://localhost:5173` |
| `MONGODB_URI` | `backend/.env` | MongoDB connection string | `mongodb://localhost:27017/staysphere` |
| `JWT_SECRET` | `backend/.env` | Secret key used to sign/verify JWTs | `replace_with_a_strong_random_jwt_secret` |
| `VITE_API_URL` | `frontend/.env` (optional) | Override API base URL (defaults to `/api`) | `/api` |

---

## DEMO LOGIN CREDENTIALS

> **Security Notice:** These accounts are seeded strictly for **local development, college viva evaluation, and testing only**. Never enable or deploy these demo credentials in a production environment.

| Role | Email | Password | Dashboard Route | Permissions Summary |
| :--- | :--- | :--- | :--- | :--- |
| **Admin** | `admin@staysphere.demo` | `Admin@123` | `/admin/dashboard` | Manage properties, approve/reject listings, manage user roles, view analytics & complaints |
| **Property Owner** | `owner@staysphere.demo` | `Owner@123` | `/owner/dashboard` | List/edit properties, manage facilities & bed occupancy, accept/reject bookings & visits |
| **Student / Tenant** | `student@staysphere.demo` | `Student@123` | `/dashboard` | Book beds, schedule visits, save favorites, submit reviews & complaints, shop essentials/furniture |
| **Security Personnel** | `security@staysphere.demo` | `Security@123` | `/security/dashboard` | View assigned properties, verify visitor IDs, gate check-in/check-out, log security incidents |

*(Additional demo service vendor account preserved: `vendor@staysphere.com` / `Vendor123!` for `/vendor/dashboard`.)*

---

## 10. API Documentation

Base URL: `http://localhost:5001/api` (proxied as `/api` from Vite).

### Authentication & User Management (`/api/auth`)
| Method | Endpoint | Auth | Description / Key Fields |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public (Rate-limited) | Register `student`, `owner`, or `vendor` (`name`, `email`, `password`, `role`, optional metadata) |
| `POST` | `/api/auth/login` | Public (Rate-limited) | Authenticate user and return JWT (`email`, `password`) |
| `GET` | `/api/auth/me` | Protected | Fetch logged-in user profile and saved properties |
| `PUT` | `/api/auth/profile` | Protected | Update permitted profile fields (`name`, `phone`, `college`/`company`/`businessName`) |
| `PUT` | `/api/auth/change-password` | Protected | Verify current hash and update bcrypt-hashed password (`currentPassword`, `newPassword`, `confirmPassword`) |
| `GET` | `/api/auth/addresses` | Protected | List saved delivery addresses |
| `POST` | `/api/auth/addresses` | Protected | Save a new delivery address (`label`, `line1`, `city`, `pincode`, `phone`) |
| `DELETE` | `/api/auth/addresses/:addressId` | Protected | Delete a saved address |
| `GET` | `/api/auth/saved-properties` | Protected | Get user's saved/favourite accommodations |
| `POST` | `/api/auth/saved-properties/:propertyId` | Protected | Toggle property save/unsave state |
| `GET` | `/api/auth/users` | `admin` | List all registered users (passwords excluded) |
| `PATCH` | `/api/auth/users/:id/role` | `admin` | Change a user's role (`role`) |

### Properties (`/api/properties`)
| Method | Endpoint | Auth | Description / Key Params |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/properties` | Public | Filter/search listings (`city`, `gender`, `propertyType`, `flatConfig`, `maxPrice`, `sharing`, `hasTour`, `featured`, `q`, `sort`) |
| `GET` | `/api/properties/my-properties` | `owner`, `admin` | List properties owned by authenticated owner |
| `GET` | `/api/properties/:id` | Public | Fetch full property details, gallery, 360° scenes, rooms & beds |
| `POST` | `/api/properties` | `owner`, `admin` | Create new property listing |
| `PUT` | `/api/properties/:id` | `owner` (own), `admin` | Update property details and amenities |
| `PATCH` | `/api/properties/:id/verify` | `admin` | Approve, Reject, or toggle audit verification (`approvalStatus`, `verified`) |
| `PATCH` | `/api/properties/:id/rooms/:roomId/beds/:bedId` | `owner` (own), `admin` | Toggle or set individual bed occupancy (`isOccupied`, `tenant`) |
| `DELETE` | `/api/properties/:id` | `owner` (own), `admin` | Delist property |

### Bookings & Visits (`/api/bookings`, `/api/visits`)
| Method | Endpoint | Auth | Description / Key Fields |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/bookings` | Protected | Create booking with overlap prevention & server rent calculation (`propertyId`, `roomId`, `bedId`, `startDate`, `endDate`) |
| `GET` | `/api/bookings/my-bookings` | Protected | Get logged-in student's bookings |
| `GET` | `/api/bookings` | `owner`, `admin` | Get bookings scoped to owner's properties or all bookings (admin) |
| `PATCH` | `/api/bookings/:id/status` | `owner` (own), `admin` | Confirm, Reject, or Cancel booking and sync bed state |
| `DELETE` | `/api/bookings/:id` | Protected (own/owner/admin) | Cancel booking and free bed |
| `POST` | `/api/visits` | Protected | Schedule in-person property visit (`propertyId`, `visitDate`, `timeSlot`) |
| `GET` | `/api/visits/my-visits` | Protected | Get logged-in user's scheduled visits |
| `GET` | `/api/visits` | `owner`, `admin` | Get visit requests for owner's properties or admin |
| `PATCH` | `/api/visits/:id/status` | `owner`, `admin` | Mark visit `Confirmed`, `Completed`, or `Cancelled` |
| `DELETE` | `/api/visits/:id` | Protected | Cancel scheduled visit |

### Reviews, Complaints & Security (`/api/reviews`, `/api/complaints`, `/api/security`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/reviews/property/:propertyId` | Public | Fetch property reviews and current average rating |
| `POST` | `/api/reviews` | Protected | Submit review (`propertyId`, `rating`, `title`, `description`) and recalculate property rating |
| `POST` | `/api/complaints` | Protected | Submit resident complaint/feedback (`category`, `subject`, `description`, optional `propertyId`) |
| `GET` | `/api/complaints/my-complaints` | Protected | Get user's complaint tickets |
| `GET` | `/api/complaints` | `admin`, `owner` | View platform or property complaints |
| `PATCH` | `/api/complaints/:id/status` | `admin`, `owner` | Update ticket resolution status (`Open`, `In Progress`, `Resolved`) |
| `GET` | `/api/security/overview` | `security`, `admin` | Gate metrics, assigned properties, visitor queue, incidents & emergency contacts |
| `PATCH` | `/api/security/visitors/:visitId` | `security`, `admin` | Execute visitor gate `verify`, `checkin`, `checkout`, or `reject` |
| `POST` | `/api/security/incidents` | `security`, `admin` | Log new security gate incident |
| `PATCH` | `/api/security/incidents/:id` | `security`, `admin` | Update incident status & action taken |

### Food, Daily Essentials, Cart, Orders, Subscriptions & Furniture
| Module | Endpoints | Auth Rules |
| :--- | :--- | :--- |
| **Products** | `GET /api/products`, `GET /api/products/:id`, `GET /api/products/vendor/my-products`, `POST /api/products`, `PUT /api/products/:id`, `DELETE /api/products/:id` | Public read; `vendor` (own) / `admin` write |
| **Cart** | `GET /api/cart`, `POST /api/cart/items`, `PATCH /api/cart/items/:itemId`, `DELETE /api/cart/items/:itemId`, `DELETE /api/cart` | Protected (user-scoped, server-resolved prices) |
| **Orders** | `POST /api/orders`, `GET /api/orders/my-orders`, `GET /api/orders`, `PATCH /api/orders/:id/status` | Protected create/own; `vendor` / `admin` fulfillment |
| **Subscriptions** | `POST /api/subscriptions`, `GET /api/subscriptions/my-subscriptions`, `GET /api/subscriptions`, `PATCH /api/subscriptions/:id/status` | Protected create/pause/cancel; `vendor` / `admin` overview |
| **Furniture** | `GET /api/furniture`, `GET /api/furniture/:id`, `GET /api/furniture/my-listings`, `GET /api/furniture/saved/list`, `POST /api/furniture`, `PUT /api/furniture/:id`, `DELETE /api/furniture/:id`, `POST /api/furniture/:id/inquire`, `POST /api/furniture/:id/save` | Public browse; authenticated create/inquire/save; seller/admin edit & delete |

---

## 11. Database Design

All data is stored in MongoDB using Mongoose schemas in `backend/src/models/`:
- **`User`**: Authentication credentials (bcrypt hash), `role` (`student`, `owner`, `vendor`, `security`, `admin`), profile metadata, saved delivery `addresses`, `savedProperties` (`Property` refs), `savedFurniture` (`FurnitureListing` refs), and `assignedProperties`.
- **`Property`**: Accommodation metadata (`propertyType`: `PG | Flat | Hostel`, `genderPreference`, `address`, `pricing`, `isFeatured`, `approvalStatus`, `furnishingStatus`, `flatConfig`, `rules`, `images`, `gallery`, `facilityImages`, `virtualTour` scenes, `owner.userId` ref, and embedded `rooms -> beds` inventory).
- **`Booking`**: Links `propertyId` -> `Property` and `userId` -> `User`, locking `roomId`/`bedId` between `startDate` and `endDate` (`Pending`, `Confirmed`, `Rejected`, `Cancelled`). Compound index `{ propertyId, bedId, status }` prevents overlapping reservations.
- **`Visit`**: Links `propertyId` -> `Property`, `userId` -> `User`, and `verifiedBy` -> `User`; tracks physical visit slots plus gate `verificationStatus`, `gateStatus`, `checkInTime`, and `checkOutTime`.
- **`Review`**: Links `propertyId` -> `Property` and optional `userId` -> `User` (`rating` 1–5, `title`, `description`, `reviewDate`, `isDemo`).
- **`Complaint`** & **`SecurityIncident`**: Track student maintenance/feedback tickets and guard incident logs linked to `Property` and `User`.
- **`Product`, `Cart`, `Order`, `Subscription`**: Power tiffins, daily dairy, fresh fruits/vegetables, and pre-cut produce ordering with user-scoped carts and vendor-scoped fulfillment (`vendor.userId` ref).
- **`FurnitureListing`**: Stores new and second-hand furniture items with embedded `inquiries` referencing buyer `User` IDs.

---

## 12. Application Screenshots

Add captured screenshots into `docs/screenshots/` and link them below:

| View | Preview Placeholder |
| :--- | :--- |
| **Homepage & Search** | `![Homepage Preview](docs/screenshots/homepage.png)` |
| **Properties Discovery (`/properties`)** | `![Property Listing Preview](docs/screenshots/property-list.png)` |
| **Property Details & 360° Tour** | `![Property Details Preview](docs/screenshots/property-detail.png)` |
| **Role Dashboards (Student / Owner / Security / Admin)** | `![Dashboard Preview](docs/screenshots/dashboard.png)` |
| **Login & Change Password Modal** | `![Login Preview](docs/screenshots/auth.png)` |
| **Tiffin, Daily Essentials, Pre-Cut & Furniture** | `![Marketplace Preview](docs/screenshots/marketplace.png)` |

---

## 13. Future Enhancements

- Integrate a production payment gateway (Razorpay / Stripe) for online rent deposits and subscription billing.
- Add direct cloud image/panorama upload (S3 / Cloudinary) for property owners and furniture sellers.
- Implement refresh-token rotation or HTTP-only cookie sessions alongside password reset via email OTP.
- Add real-time WebSocket notifications for booking approvals, order status updates, and gate visitor check-ins.

---

## 14. Contributing Guidelines

1. Fork the repository and create a feature branch (`git checkout -b feature/your-change`).
2. Keep changes modular across `frontend/src/` and `backend/src/`, and avoid committing `.env` files or secrets.
3. Run `npm run build --prefix frontend` and `npm test --prefix backend` to ensure all checks pass before opening a Pull Request.

---

## 15. License

A formal software license (`LICENSE` file) has **not yet been specified** for this repository. All rights reserved by the project author unless a license is added later.

---

## 16. Author

- **GitHub:** https://github.com/sakshirajput6nov
