# Software Requirements Specification (SRS)
## StaySphere — Accommodation Discovery, Booking, Daily Essentials & Furniture Marketplace Platform

**Version:** 1.2.0  
**Date:** December 17, 2026  
**Project Directory:** `StaySphere2`  
**Prepared For:** Academic Practical Evaluation, Viva & Engineering Reference  

---

## Table of Contents

1. [Introduction](#1-introduction)
2. [Overall Description](#2-overall-description)
3. [System Features and Functional Requirements](#3-system-features-and-functional-requirements)
4. [External Interface Requirements](#4-external-interface-requirements)
5. [Database Design & Entity Relationships](#5-database-design--entity-relationships)
6. [Non-Functional Requirements](#6-non-functional-requirements)
7. [Verification & Requirements Traceability Matrix](#7-verification--requirements-traceability-matrix)

---

## 1. Introduction

### 1.1 Purpose
This Software Requirements Specification (SRS) defines the functional, non-functional, interface, security, and database requirements for **StaySphere**, a full-stack web application built on the **MERN stack** (MongoDB, Express.js, React.js, Node.js). It serves as an authoritative specification for developers, evaluators, and maintainers inspecting or extending the system.

### 1.2 Scope
StaySphere ("Find Space. Live Easy.") unifies four student and young-professional relocation services inside one authenticated platform:
1. **Accommodation Discovery & Individual Bed Booking:** Searching, filtering, comparing, bookmarking, and inspecting PGs, Hostels, and Shared Flats across major Indian hubs with interactive **360° Pannellum virtual tours**, live bed inventory, dynamic move-in rent calculation, bed reservations, and physical visit scheduling.
2. **Food & Tiffin Services:** Discovering breakfast, lunch, and dinner providers, placing trial orders, and managing recurring daily, weekly, or monthly meal subscriptions.
3. **Daily Essentials & Pre-Cut Produce:** Ordering daily dairy, groceries, seasonal fruits, fresh vegetables, toiletries, stationery, household utilities, and hygienically washed/chopped ready-to-use produce through a unified shopping cart.
4. **Furniture Marketplace:** Buying brand-new or second-hand furniture, renting monthly furniture combos, listing personal furniture for sale or rent, and exchanging direct buyer-seller pickup inquiries.

### 1.3 Definitions, Acronyms, and Abbreviations
| Term | Definition |
| :--- | :--- |
| **PG** | Paying Guest shared residential accommodation |
| **1BHK / 2BHK / 3BHK** | 1, 2, or 3 Bedroom-Hall-Kitchen apartment configurations |
| **MERN** | MongoDB, Express.js, React.js, Node.js technology stack |
| **JWT** | JSON Web Token (`Bearer` token used for stateless API authentication) |
| **RBAC** | Role-Based Access Control enforced on backend API routes and frontend views |
| **ODM** | Object Data Modeling (provided by Mongoose for MongoDB) |
| **INR (`₹`)** | Indian Rupee formatted via `Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })` |
| **Equirectangular Panorama** | 2:1 aspect-ratio 360° spherical image rendered via Pannellum `2.5.6` |

### 1.4 References
- Project Overview & API Summary: `README.md`
- Frontend Manifest & Scripts: `frontend/package.json`
- Backend Manifest & Scripts: `backend/package.json`
- Express Entrypoint & Route Registry: `backend/src/server.js`
- Automated Verification Suite: `backend/src/tests/runTests.js`

### 1.5 Document Overview
Section 2 describes the architecture, user personas, constraints, and runtime environment. Section 3 specifies numbered functional requirements across every implemented module. Section 4 documents frontend UI routes and REST API contracts. Section 5 presents the MongoDB collections and relationships. Section 6 covers security, performance, and quality attributes, and Section 7 maps requirements to automated tests.

---

## 2. Overall Description

### 2.1 Product Perspective
StaySphere is a standalone client-server web application. The React Single-Page Application (`frontend/`, served on port `5173` in development and bundled with Vite for production) communicates over HTTP/JSON via Axios (`/api/*`) with an Express.js REST API (`backend/`, running on port `5001`), which persists all application state in MongoDB (`staysphere` database) via Mongoose schemas.

```mermaid
flowchart LR
    B["Client Browser<br/>React 18 + Vite (:5173)<br/>Tailwind CSS + Context API"] -->|"HTTP JSON / Bearer JWT<br/>(/api/* Vite Proxy)"| A["Express.js REST API<br/>Node.js ESM (:5001)<br/>CORS + Headers + Rate Limiter"]
    B -->|"360° Panorama Viewer"| P["Pannellum 2.5.6 CDN<br/>+ /panoramas/*.jpg & /images/*"]
    A -->|"JWT protect() & authorize()"| C["Controllers & Business Logic"]
    C -->|"Mongoose ODM 8.7.0"| D[("MongoDB Database<br/>staysphere")]
```

### 2.2 Product Functions
At a high level, StaySphere delivers:
- Public accommodation browsing, multi-criteria filtering, comparison (up to 3 properties), categorized photo galleries with lightbox, and multi-scene 360° tours.
- Real-time individual bed occupancy tracking, dynamic rent calculation (tenure discounts, meal plans, optional add-ons), overlap-safe bed reservations, and visit booking.
- Persistent property bookmarking (Browse cards & Property Details synchronized with the Student Dashboard).
- Genuine user-submitted reviews and dynamic rating aggregation (verified-stay badge awarded strictly when a `Confirmed` booking exists).
- Unified cart, address book, delivery slot checkout, order tracking, and recurring tiffin subscriptions across Food & Tiffin, Daily Essentials, and Pre-Cut Produce.
- Furniture listing, filtering (`New`, `Second-Hand`, `Rent`), bookmarking, and direct pickup inquiry management.
- Dedicated operational dashboards for Students, Property Owners, Service Vendors, and Administrators.

### 2.3 User Classes and Characteristics
| Role Key | User Class | Capabilities & Access Scope |
| :--- | :--- | :--- |
| `guest` | **Unauthenticated Visitor** | Browse public property listings, details, photo galleries, 360° tours, tiffins, essentials, pre-cut produce, and furniture listings; redirected to `/login` when attempting protected actions. |
| `student` | **Student / Tenant** | Save/unsave properties & furniture, reserve individual beds, schedule physical visits, write property reviews, add essentials/tiffins to cart, place orders, manage meal subscriptions, list/manage personal furniture, file complaints, edit profile, and change password. |
| `owner` | **Property Owner** | Create, edit, and delete **only their own** properties; manage room/bed occupancy toggles; accept/reject booking requests and update visit statuses for their properties; view real monthly earnings in INR (`₹`); view property-scoped complaints. |
| `vendor` | **Service Vendor** | Create, update availability/pricing, and delete **only their own** marketplace products (`tiffin`, `dairy`, `groceries`, `fruits`, `vegetables`, `toiletries`, `stationery`, `household`, `pre-cut-fruits`, `pre-cut-vegetables`); manage incoming order fulfillment statuses and inspect active subscriptions. |
| `admin` | **Administrator** | Platform-wide oversight across users (view directory, update roles among `student | owner | vendor | admin`), property approval/rejection/delisting, bookings, orders, products catalog, furniture moderation, complaints resolution, and platform analytics charts. |

### 2.4 Operating Environment
- **Client:** Modern desktop, tablet, and mobile browsers supporting ES2020+, WebGL/Canvas (for Pannellum), and CSS Grid/Flexbox (`>=375px` mobile viewports through `1440px+` desktop screens).
- **Frontend Stack:** React `18.3.1`, React Router DOM `6.26.2`, Vite `5.4.8`, Tailwind CSS `3.4.13`, Axios `1.7.7`, Lucide React `0.446.0`, Pannellum `2.5.6`.
- **Backend Stack:** Node.js (ESM), Express `4.21.0`, Mongoose `8.7.0`, JSON Web Tokens (`jsonwebtoken` `9.0.2`), `bcryptjs` `2.4.3`, `cors` `2.8.5`, `dotenv` `16.4.5`.
- **Database:** MongoDB daemon (`mongodb://127.0.0.1:27017/staysphere` or custom `MONGODB_URI`), with `mongodb-memory-server` `10.0.0` automatic fallback for offline/isolated test execution when cached locally.

### 2.5 Design and Implementation Constraints
1. **No Live Payment Gateway Integration:** Accommodation booking move-in totals and marketplace checkout (`Cash on Delivery`, `UPI on Delivery`) operate as ledger records without external gateway processing (Razorpay/Stripe).
2. **Direct Pickup for Furniture:** Furniture marketplace transactions record buyer inquiries and seller contact details for direct self-pickup and settlement rather than cart checkout.
3. **Request Payload Limit:** Express JSON and URL-encoded body parsers restrict request payloads to `1mb`.
4. **Stateless JWT Session Storage:** Tokens (`30d` expiry) and cached user metadata are stored in `localStorage` (`staysphere_token`, `staysphere_user`).

### 2.6 Assumptions and Dependencies
- Local MongoDB (or configured Atlas `MONGODB_URI`) is accessible during production/development startup so `seedDatabase()` can idempotently initialize default accounts and catalog records.
- Internet access is required on first browser load for Pannellum `2.5.6` CDN assets (`cdn.jsdelivr.net`) and external Unsplash product photographs, while property photos and equirectangular panoramas under `frontend/public/` are served locally.

---

## 3. System Features and Functional Requirements

### 3.1 Authentication, Authorization & Account Security (`FR-1`)
- **`FR-1.1` Registration:** Users shall register via `POST /api/auth/register` with `name`, `email`, `phone`, `password` (`>= 6` characters), and selectable role (`student`, `owner`, or `vendor`). Backend logic (`authController.js`) shall forbid public self-assignment to `admin`.
- **`FR-1.2` Password Security:** Passwords shall be salted (`bcrypt.genSalt(10)`) and hashed via `bcryptjs` before database storage (`User.js` pre-save hook). Plaintext passwords shall never be stored or returned in API payloads.
- **`FR-1.3` Login & JWT Issuance:** Users authenticate via `POST /api/auth/login` against stored bcrypt hashes and receive a signed JWT bearer token valid for 30 days.
- **`FR-1.4` Rate Limiting:** Public `/api/auth/register` and `/api/auth/login` endpoints shall enforce a sliding-window IP rate limiter (`max: 20` requests per `15` minutes outside `NODE_ENV === 'test'`), returning `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`, and `HTTP 429` on exhaustion.
- **`FR-1.5` Change Password:** Authenticated users shall change their password via the Change Password modal (`ChangePasswordModal.jsx`) -> `PUT /api/auth/change-password`, verifying `currentPassword`, enforcing `newPassword.length >= 6`, `newPassword === confirmPassword`, and `newPassword !== currentPassword`.
- **`FR-1.6` Profile & Address Book:** Authenticated users shall update permitted profile fields (`name`, `phone`, `college`, `company`, `businessName`, `serviceCity` via `PUT /api/auth/profile`) without altering `role` or `password`, and manage delivery addresses (`/api/auth/addresses`).

### 3.2 Property Discovery, Filtering, Comparison & Bookmarking (`FR-2`)
- **`FR-2.1` Multi-Criteria Search & Filtering:** On `/properties` (`PropertyList.jsx`) and `GET /api/properties`, users shall filter properties by keyword (`title`, `description`, `address.landmark`, `city`, `street`), city, property type (`PG`, `Flat`, `Hostel`), gender preference (`Boys`, `Girls`, `Unisex`), room sharing (`Single`, `Double`, `Triple`, `Four`, `Dormitory`), maximum budget slider, required amenities checklist, 360° virtual tour availability, quick collections (`All`, `Featured`, `Budget <= ₹7.5k`, `Top Rated 4.8+`, `Vacant Beds Now`, `Fully Occupied`), and sort order (`Featured`, `Popular`, `Recent`, `Price Low-to-High`, `Price High-to-Low`, `Rating`).
- **`FR-2.2` Independent Layout Scrolling:** On desktop (`>=1024px`), the filter sidebar (`<aside>`) shall use `position: sticky` (`lg:sticky lg:top-20`), `height: fit-content` (`h-fit`), `align-self: start` (`lg:self-start`), and shared viewport-aware `max-height` (`lg:max-h-[calc(100vh-12.5rem)]`) so it never stretches to match long property lists, while the listings `<section>` scrolls independently (`lg:overflow-y-auto overscroll-contain`). Mobile (`<1024px`) shall stack filters inside a toggleable drawer and scroll naturally as one page.
- **`FR-2.3` Fully Clickable Cards:** Clicking anywhere on a `PropertyCard` (or pressing `Enter` / `Space` while focused) shall navigate to `/properties/:id`, while nested action buttons (`Compare`, `Heart` save toggle) stop event propagation cleanly.
- **`FR-2.4` Property Comparison:** Users shall compare up to 3 selected properties side-by-side (`PropertyCompareModal.jsx`) across rent, deposit, vacant beds, meals, amenities, and 360° tour status.
- **`FR-2.5` Persistent Save / Bookmark Toggle:** Every `PropertyCard` on `/properties` and `/` (`Home.jsx`) shall provide a Heart toggle connected to `POST /api/auth/saved-properties/:propertyId`. Backend logic shall validate property existence (`404` if missing), deduplicate `User.savedProperties`, persist across logout/login, and synchronize immediately with the `Saved Properties` tab in `StudentDashboard.jsx`. Guests clicking Save shall be redirected to `/login`.

### 3.3 Property Details, 360° Tours, Rent Calculator & Genuine Reviews (`FR-3`)
- **`FR-3.1` Categorized Photo Gallery & Lightbox:** `PropertyDetail.jsx` shall display categorized property images (`all`, `exterior`, `bedroom`, `living`, `kitchen`, `washroom`, `balcony`, `common`), previous/next navigation, keyboard arrow/Escape support, fallback images on load error, and an enlarged fullscreen lightbox.
- **`FR-3.2` Optimized 360° Virtual Tour (`PannellumViewer.jsx`):** Properties with a configured equirectangular panorama (`virtualTour.panoramaUrl`) shall lazy-load Pannellum when scrolled into view (`IntersectionObserver`), show a lightweight preview before loading the full panorama, support scene switching, interactive hotspots, zoom, fullscreen, auto-rotate, and mobile touch gestures, and destroy the Pannellum instance cleanly on unmount/change. Properties with `virtualTour: null` shall clearly state that a 360° tour is not configured with one-click access to the photo gallery.
- **`FR-3.3` Individual Bed Selection:** `BedAvailabilityGrid.jsx` shall display room sharing configurations and individual bed occupancy status (`Vacant` vs `Occupied`) and allow selecting an available bed for calculation/booking.
- **`FR-3.4` Dynamic Rent Calculator & Independent Scrolling (`RentCalculator.jsx`):** Users shall select stay duration (`1`, `3`, `6`, `11` months with `0%`, `5%`, `10%`, `15%` tenure discounts on base rent), meal plan preference, and optional monthly add-ons (`Two-Wheeler Parking ₹400`, `Unlimited Laundry Service ₹600`, `AC Units ₹1,000`), dynamically computing `Net Monthly Rent` and `Total Due at Move-in` (first month net rent + security deposit + maintenance fee). On desktop (`>=1024px`), the calculator stays in the sticky right column (`lg:sticky lg:top-20`) capped by `lg:max-h-[calc(100vh-12.5rem)]`, with pinned header and summary/CTA footer and an independently scrollable middle options container (`lg:overflow-y-auto overscroll-contain`); on mobile (`<1024px`), it renders inline without inner scrollbars.
- **`FR-3.5` Genuine Reviews & Ratings:** Reviews (`GET /api/reviews/property/:propertyId`, `POST /api/reviews`) shall display only authentic registered-user reviews with reviewer name, avatar (or initial fallback), date, star rating, title, and description—without demo tags or unverified counts. Backend `getPropertyReviews` shall mark `isVerifiedStay: true` strictly when a `Confirmed` `Booking` exists for that user and property. When `reviews.length === 0`, the UI shall show `"No reviews yet. Be the first to review this property."`. Submitting a review shall dynamically recalculate `Property.rating` and `Property.reviewCount`.

### 3.4 Booking & Physical Visit Scheduling (`FR-4`)
- **`FR-4.1` Duplicate & Overlapping Booking Prevention:** `POST /api/bookings` shall query existing `Pending` and `Confirmed` bookings for the same `propertyId`, `bedId`, and overlapping date range (`startDate <= end && endDate >= start`), returning `HTTP 409 Conflict` if an overlap exists.
- **`FR-4.2` Server-Side Price Verification & Bed Sync:** `createBooking` shall derive `monthlyRent`, `securityDeposit`, and `maintenanceFee` from the canonical `Property` / `Room` database record, generate a `STAY-XXXXXX` reference, create the `Pending` booking, and sync `isOccupied: true` on the selected bed. Rejecting or cancelling a booking frees the bed (`isOccupied: false`).
- **`FR-4.3` Visit Scheduling:** Authenticated users can schedule in-person property visits (`ScheduleVisitModal.jsx` -> `POST /api/visits`) with date, time slot, visitor phone, and optional notes, and view/cancel visits in `StudentDashboard.jsx`.

### 3.5 Food & Tiffin Services (`FR-5`)
- **`FR-5.1` Discovery & Filters:** `/tiffin` (`TiffinServices.jsx`) shall allow browsing tiffin providers (`category: 'tiffin'`) with **Meal Type filters** (`All Meals`, `Breakfast`, `Lunch`, `Dinner`) and **Dietary filters** (`All`, `Veg`, `Non-Veg`) backed by `GET /api/products`.
- **`FR-5.2` Menu, Timings & Ordering:** Each `ProductCard` shall show pack/plan size pricing, meal types, delivery time window, vendor business name, stock availability badge, and `Add` to shared cart for trial or single boxes.
- **`FR-5.3` Recurring Meal Subscriptions:** Authenticated users shall activate `daily`, `weekly`, or `monthly` subscriptions (`POST /api/subscriptions`) choosing meal types and delivery slots, and pause, resume, or cancel them via `PATCH /api/subscriptions/:id/status`. Users can track meal orders and subscriptions inline on `/tiffin` via `ServiceOrdersPanel.jsx` or in `StudentDashboard.jsx`.

### 3.6 Daily Essentials & Pre-Cut Produce (`FR-6`)
- **`FR-6.1` Expanded Essentials Catalog:** `/essentials` (`DailyEssentials.jsx`) shall support category filtering across `All Essentials`, `Dairy` (`dairy`), `Groceries` (`groceries`), `Fruits` (`fruits`), `Vegetables` (`vegetables`), `Toiletries` (`toiletries`), `Stationery` (`stationery`), and `Household` (`household`), plus keyword search (`q`) and empty states when no items match.
- **`FR-6.2` Pre-Cut Produce:** `/pre-cut` (`PreCutProduce.jsx`) shall showcase ready-to-eat pre-cut fruits (`pre-cut-fruits`) and ready-to-cook chopped vegetables (`pre-cut-vegetables`), displaying food hygiene metadata (`preparationMethod`, `packagingType`, `freshnessWindow`, `storageInstruction`), package size options, quantity selection, and optional custom preparation notes (`ProductDetailModal.jsx`).
- **`FR-6.3` Order Status Visibility:** Both `/essentials` and `/pre-cut` shall expose recent order history and live fulfillment status via `ServiceOrdersPanel.jsx`.

### 3.7 Unified Shopping Cart & Orders (`FR-7`)
- **`FR-7.1` Single Cart Across Services:** `CartContext.jsx` (`/api/cart`) shall provide one shared user-scoped shopping cart for Food & Tiffin, Daily Essentials, and Pre-Cut Produce items.
- **`FR-7.2` Server-Validated Checkout:** Adding to cart (`POST /api/cart/items`) and placing an order (`POST /api/orders` on `/cart` `CheckoutPage.jsx`) shall resolve canonical unit prices on the backend (`Product.packSizes` or `Product.price`), compute free delivery (`>= ₹399`, else `₹25`), save the selected delivery address and time slot, clear the cart, and assign `Placed` status with an `ORD-...` reference.

### 3.8 Furniture Marketplace (`FR-8`)
- **`FR-8.1` Browse & Filter:** `/furniture` (`FurnitureMarketplace.jsx`) shall support keyword search and filtering by `category` (`Bed`, `Mattress`, `Study Table`, `Chair`, `Wardrobe`, `Sofa`, `Bookshelf`, `Storage Unit`, `Other`), `listingType` (`All`, `Second-Hand`, `New`, `Rent`), `condition`, `city`, and `maxPrice`.
- **`FR-8.2` Purchase & Monthly Rental Listings:** Rental listings (`listingType === 'Rent'`) shall display monthly rent (`₹.../mo`), refundable `securityDeposit`, and minimum rental tenure on both `FurnitureMarketplace.jsx` and `FurnitureDetail.jsx`.
- **`FR-8.3` Create, Manage & Inquire:** Any authenticated user can publish furniture listings (for sale or monthly rent), upload image URLs, mark personal listings as `Sold`, delete own listings, bookmark favorites (`POST /api/furniture/:id/save`), and send pickup inquiries (`POST /api/furniture/:id/inquire`) to the seller.

### 3.9 Role-Based Dashboards & Complaints (`FR-9`)
- **`FR-9.1` Student Dashboard (`/dashboard`):** Displays recent searches, active/past bed bookings (with receipt print & cancellation), scheduled visits, synchronized `Saved Properties` (image, name, location, INR monthly rent, type, `View Details`, `Remove`), grocery/tiffin orders, recurring subscriptions (pause/resume/cancel), personal & saved furniture listings, complaints submission/tracking, editable profile, and Change Password.
- **`FR-9.2` Owner Dashboard (`/owner/dashboard`):** Displays listed property count, occupancy rate, available beds, pending/confirmed bookings, and **Monthly Earnings in INR (`₹`)** calculated from confirmed bookings plus non-overlapping occupied beds (`₹0` / `"No earnings yet"` if zero) without hardcoded earnings or `$` currency; supports creating/editing/deleting owned properties, toggling individual bed occupancy, accepting/rejecting bookings, and updating visit statuses.
- **`FR-9.3` Vendor Dashboard (`/vendor/dashboard`):** Displays active catalog count, incoming orders, and active subscriptions; allows adding products across all 10 categories, toggling stock availability, deleting own items, and updating order fulfillment statuses (`Placed` -> `Confirmed` -> `Preparing` -> `Out for Delivery` -> `Delivered` / `Cancelled`).
- **`FR-9.4` Admin Dashboard (`/admin/dashboard`):** Displays registered users breakdown, active properties, pending approvals, bookings/orders metrics, open complaints count, monthly trends, city distribution charts, property approval/rejection/delisting, user role management (`student`, `owner`, `vendor`, `admin`), complaint status resolution, and furniture/product moderation. Security Staff roles, `/security/dashboard`, and Active Gate Alerts are completely excluded.

---

## 4. External Interface Requirements

### 4.1 User Interfaces
Implemented React Router DOM routes (`frontend/src/App.jsx`):
| Route Path | Component | Access Control |
| :--- | :--- | :--- |
| `/` | `Home` | Public |
| `/properties` | `PropertyList` | Public |
| `/properties/:id` | `PropertyDetail` | Public |
| `/tiffin` | `TiffinServices` | Public |
| `/essentials` | `DailyEssentials` | Public |
| `/pre-cut` | `PreCutProduce` | Public |
| `/furniture` | `FurnitureMarketplace` | Public |
| `/furniture/:id` | `FurnitureDetail` | Public |
| `/cart` | `CheckoutPage` | Public wrapper (prompts login for cart/checkout) |
| `/login` | `Login` | Public |
| `/register` | `Register` | Public |
| `/dashboard` | `StudentDashboard` | Protected (`student`, `admin`) |
| `/owner/dashboard` | `OwnerDashboard` | Protected (`owner`, `admin`) |
| `/vendor/dashboard` | `VendorDashboard` | Protected (`vendor`, `admin`) |
| `/admin/dashboard` | `AdminDashboard` | Protected (`admin`) |
| `*` | `NotFound` | Public (404 fallback, including removed `/security/dashboard`) |

### 4.2 Hardware Interfaces
Standard personal computers, laptops, tablets, or smartphones with display output and mouse/trackpad or touchscreen input (including touch drag & pinch support inside Pannellum 360° scenes). No specialized external hardware peripherals are required.

### 4.3 Software & REST API Interfaces
Base URL: `http://localhost:5001/api` (Vite dev proxy `/api` -> `http://localhost:5001`). Protected routes require `Authorization: Bearer <token>`.

| Group | Method & Endpoint | Auth / Role | Purpose |
| :--- | :--- | :--- | :--- |
| **System** | `GET /api/health` | Public | Returns service online status, version `1.2.0`, uptime, timestamp |
| **Auth** | `POST /api/auth/register` | Public (Rate-limited) | Register `student`, `owner`, or `vendor` |
| **Auth** | `POST /api/auth/login` | Public (Rate-limited) | Authenticate credentials and issue JWT |
| **Auth** | `GET /api/auth/me` | Protected | Fetch current user profile + populated `savedProperties` |
| **Auth** | `PUT /api/auth/profile` | Protected | Update permitted profile fields |
| **Auth** | `PUT /api/auth/change-password` | Protected | Verify current hash & update bcrypt-hashed password |
| **Auth** | `GET/POST /api/auth/addresses`, `DELETE /api/auth/addresses/:addressId` | Protected | Manage user delivery addresses |
| **Auth** | `GET /api/auth/saved-properties`, `POST /api/auth/saved-properties/:propertyId` | Protected | List and toggle deduplicated saved properties |
| **Auth** | `GET /api/auth/users`, `PATCH /api/auth/users/:id/role` | `admin` | List users (no passwords) and update roles |
| **Properties** | `GET /api/properties`, `GET /api/properties/:id` | Public | Filter/search listings and retrieve single property |
| **Properties** | `GET /api/properties/my-properties` | `owner`, `admin` | List properties owned by authenticated owner |
| **Properties** | `POST/PUT/DELETE /api/properties(/:id)` | `owner` (own), `admin` | Create, update, or delete property listings |
| **Properties** | `PATCH /api/properties/:id/verify` | `admin` | Approve/reject/verify property listing |
| **Properties** | `PATCH /api/properties/:id/rooms/:roomId/beds/:bedId` | `owner` (own), `admin` | Toggle bed occupancy state |
| **Bookings** | `POST /api/bookings` | Protected | Reserve bed with overlap check & server pricing |
| **Bookings** | `GET /api/bookings/my-bookings` | Protected | Fetch authenticated user's bookings |
| **Bookings** | `GET /api/bookings`, `PATCH /api/bookings/:id/status` | `owner` (scoped), `admin` | List property bookings and confirm/reject/cancel |
| **Bookings** | `DELETE /api/bookings/:id` | Protected (owner/student/admin) | Cancel booking and mark bed vacant |
| **Visits** | `POST /api/visits`, `GET /api/visits/my-visits`, `DELETE /api/visits/:id` | Protected | Schedule, view own, and cancel visits |
| **Visits** | `GET /api/visits`, `PATCH /api/visits/:id/status` | `owner` (scoped), `admin` | Manage scheduled visits |
| **Products** | `GET /api/products`, `GET /api/products/:id` | Public | Query products (`category`, `mealType`, `dietaryType`, `isPreCut`, `q`) |
| **Products** | `GET /api/products/vendor/my-products`, `POST/PUT/DELETE /api/products(/:id)` | `vendor` (own), `admin` | Vendor catalog CRUD |
| **Cart** | `GET/DELETE /api/cart`, `POST/PATCH/DELETE /api/cart/items(/:itemId)` | Protected | Manage user shopping cart with server-side prices |
| **Orders** | `POST /api/orders`, `GET /api/orders/my-orders` | Protected | Checkout cart into persisted order & view own orders |
| **Orders** | `GET /api/orders` | `vendor`, `admin` | Fetch incoming marketplace orders |
| **Orders** | `PATCH /api/orders/:id/status` | Protected (customer cancel / vendor / admin) | Update order status |
| **Subscriptions** | `POST /api/subscriptions`, `GET /api/subscriptions/my-subscriptions` | Protected | Activate and view own recurring meal subscriptions |
| **Subscriptions** | `GET /api/subscriptions` | `vendor`, `admin` | View vendor/platform subscriptions |
| **Subscriptions** | `PATCH /api/subscriptions/:id/status` | Protected | Pause, resume, or cancel subscription |
| **Furniture** | `GET /api/furniture`, `GET /api/furniture/:id` | Public | Browse/filter (`listingType=New|Second-Hand|Rent`) and inspect items |
| **Furniture** | `GET /api/furniture/my-listings`, `my-inquiries`, `saved/list` | Protected | Retrieve personal listings, sent inquiries, and bookmarks |
| **Furniture** | `POST /api/furniture`, `PUT/DELETE /api/furniture/:id`, `/:id/inquire`, `/:id/save` | Protected (ownership enforced on edit/delete) | Create/update/delete furniture listings, inquire, or save |
| **Reviews** | `GET /api/reviews/property/:propertyId`, `POST /api/reviews` | Public read / Protected write | Read genuine user reviews with booking-verified flags and submit reviews |
| **Complaints** | `POST /api/complaints`, `GET /api/complaints/my-complaints` | Protected | Submit and view own support tickets |
| **Complaints** | `GET /api/complaints`, `PATCH /api/complaints/:id/status` | `admin`, `owner` | View and update complaint resolution status |

### 4.4 Communications Interfaces
- Standard JSON over HTTP (`Content-Type: application/json`), CORS configured with origin validation allowing `http://localhost:5173`, `http://127.0.0.1:5173`, `http://localhost:3000`, `http://127.0.0.1:3000`, `http://localhost:*`, and optional `FRONTEND_URL` (`credentials: true`).

---

## 5. Database Design & Entity Relationships

### 5.1 Entity-Relationship Diagram
```mermaid
erDiagram
    USER ||--o{ PROPERTY : owns
    USER ||--o{ BOOKING : places
    USER ||--o{ VISIT : schedules
    USER ||--o{ REVIEW : writes
    USER ||--o{ COMPLAINT : files
    USER ||--|| CART : maintains
    USER ||--o{ ORDER : places
    USER ||--o{ SUBSCRIPTION : holds
    USER ||--o{ FURNITURE_LISTING : sells_or_rents
    USER }o--o{ PROPERTY : saves
    USER }o--o{ FURNITURE_LISTING : bookmarks

    PROPERTY ||--o{ BOOKING : has
    PROPERTY ||--o{ VISIT : receives
    PROPERTY ||--o{ REVIEW : aggregates
    PROPERTY ||--o{ COMPLAINT : relates_to

    PRODUCT ||--o{ ORDER : ordered_in
    PRODUCT ||--o{ SUBSCRIPTION : subscribed_for
```

### 5.2 MongoDB Collection Summary (`backend/src/models/`)
1. **`User` (`User.js`):** Stores `name`, unique lowercase `email`, bcrypt-hashed `password`, `role` (`student | owner | vendor | admin`), `avatar`, contact/affiliation (`phone`, `college`, `company`, `businessName`, `vendorType`, `serviceCity`), embedded `addresses[]`, `savedProperties[]` (`Property` refs), and `savedFurniture[]` (`FurnitureListing` refs).
2. **`Property` (`Property.js`):** Stores `id`, `title`, `description`, `propertyType` (`PG | Flat | Hostel`), `genderPreference`, `address`, `pricing` (`startingPrice`, `yearlyPrice`, `securityDeposit`, `maintenanceFee`), `isFeatured`, `approvalStatus` (`Pending | Approved | Rejected`), `furnishingStatus`, `rules[]`, `images[]`, `gallery[]`, `virtualTour` scenes, `amenities[]`, `foodPlans[]`, `rating` (default `0`), `reviewCount` (default `0`), `owner` (`userId` ref, `name`, `phone`, `email`, `verified`), and embedded `rooms[] -> beds[]`. Compound indexes on `{ 'address.city': 1, 'pricing.startingPrice': 1 }` and `{ genderPreference: 1, propertyType: 1 }`.
3. **`Booking` (`Booking.js`):** Stores `propertyId`, `roomId`, `bedId`, `userId`, `startDate`, `endDate`, `durationMonths`, verified `monthlyRent`, `securityDeposit`, `maintenanceFee`, `totalPaid`, `status` (`Pending | Confirmed | Rejected | Cancelled`), and unique `bookingReference`. Indexed on `{ propertyId: 1, bedId: 1, status: 1 }`.
4. **`Visit` (`Visit.js`):** Stores `propertyId`, `propertyTitle`, `propertyAddress`, `userId`, `visitorName`, `visitorPhone`, `visitDate`, `timeSlot`, `purpose`, `notes`, and `status` (`Confirmed | Completed | Cancelled`).
5. **`Review` (`Review.js`):** Stores `propertyId` (indexed), `userId` (required `User` ref), `userName`, `userAvatar`, `rating` (`1–5`), `title`, `description`, and `reviewDate`.
6. **`Complaint` (`Complaint.js`):** Stores unique `complaintRef`, `userId`, optional `propertyId`, `category`, `subject`, `description`, `status` (`Open | In Progress | Resolved`), and `adminNote`.
7. **`Product` (`Product.js`):** Stores unique sparse `id`, `name`, `category` (`tiffin | dairy | fruits | vegetables | groceries | toiletries | stationery | household | pre-cut-fruits | pre-cut-vegetables`), `subCategory`, `price`, `unit`, `packSizes[]`, `image`, `dietaryType`, `mealTypes[]`, `subscriptionPlans[]`, `isPreCut`, `customizable`, `comboItems[]`, `hygieneInfo`, `deliverySlots[]`, `stockQuantity`, `isAvailable`, `rating` (default `0`), and `vendor` (`userId` ref).
8. **`Cart` (`Cart.js`):** Stores one document per `userId` (`unique: true`) containing `items[]` (`productId`, `packLabel`, `unitPrice`, `quantity`, `customNote`, `deliveryFrequency`).
9. **`Order` (`Order.js`):** Stores unique `orderReference`, `userId`, `items[]` (with `vendorId` ref and `lineTotal`), `deliveryAddress`, `deliverySlot`, `paymentMethod`, `subtotal`, `deliveryFee`, `totalAmount`, and `status`.
10. **`Subscription` (`Subscription.js`):** Stores unique `subscriptionReference`, `userId`, `productId`, `vendorId`, `planName`, `frequency` (`daily | weekly | monthly`), `mealTypes[]`, `deliverySlot`, `deliveryAddress`, `pricePerCycle`, and `status` (`Active | Paused | Cancelled`).
11. **`FurnitureListing` (`FurnitureListing.js`):** Stores unique sparse `id`, `title`, `category`, `listingType` (`New | Second-Hand | Rent`), `condition`, `price`, `originalPrice`, `rentPerMonth`, `securityDeposit`, `minRentalMonths`, `images[]`, `city`, `locality`, `status` (`Available | Reserved | Sold | Hidden`), `seller` (`userId` ref), and embedded `inquiries[]`.

---

## 6. Non-Functional Requirements

### 6.1 Performance & Responsiveness
- **360° Panorama Performance:** `PannellumViewer.jsx` uses `IntersectionObserver` lazy mounting, displays lightweight preview images before heavy asset fetch, prevents duplicate listener registration, and frees WebGL contexts via `viewer.destroy()` on unmount.
- **Image Optimization:** Listing images use `loading="lazy"` and deterministic fallbacks on `onError` (`facilityAssets.js`).
- **Scroll Behavior:** Desktop (`>=1024px`) provides conflict-free independent scrolling on `/properties` (`<aside>` + `<section>` with `overscroll-contain`) and the `/properties/:id` `RentCalculator`, while mobile/tablet (`<1024px`) collapses to unified vertical document flow with zero horizontal overflow.

### 6.2 Security Requirements
- **Authentication:** Passwords hashed via `bcryptjs` (`saltRounds = 10`); JWT verification validates token integrity and handles expired sessions (`401`).
- **Backend RBAC & Ownership Enforcement:** Every private API route verifies JWT via `protect`, restricts administrative/role endpoints via `authorize(...roles)`, and validates resource ownership (owners can only modify/view bookings/visits/properties belonging to their `owner.userId`; students can only access/modify their own bookings, visits, cart, orders, subscriptions, and saved lists; vendors can only edit/delete their own products; sellers can only edit/delete their own furniture listings).
- **HTTP Hardening & Rate Limiting:** Server injects `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `X-XSS-Protection`, `Referrer-Policy`, rejects unauthorized CORS origins, caps JSON bodies at `1mb`, and rate-limits `/api/auth/register` and `/api/auth/login`.

### 6.3 Reliability & Maintainability
- **Idempotent Seeding:** `seedDatabase()` safely upserts baseline properties, marketplace products, and furniture listings without duplicating records or overwriting user-created/modified states (`savedProperties`, genuine `Review` metrics), while cleaning malformed legacy records.
- **Concurrency Safety:** Overlap queries in `createBooking` protect each bed slot against simultaneous conflicting date reservations (`HTTP 409`).

### 6.4 Usability & Localization
- All monetary values across properties, rent calculators, dashboards, carts, orders, subscriptions, and furniture are displayed in Indian Rupees (`₹`) using `en-IN` number grouping.
- Interactive cards expose semantic keyboard support (`tabIndex={0}`, `Enter` / `Space` handling) and ARIA attributes (`aria-label`, `aria-pressed`) without breaking inner button actions.

---

## 7. Verification & Requirements Traceability Matrix

Automated integration tests are implemented in `backend/src/tests/runTests.js` (`74` assertions verified passing) alongside Vite production bundling (`npm run build --prefix frontend`) and live browser inspection:

| Requirement ID | Verified Capabilities | Verification Mechanism |
| :--- | :--- | :--- |
| **`FR-1` (Auth, RBAC, Password)** | Registration, JWT issuance, rate limiter headers, login, password change hash verification, rejection of wrong current/mismatched passwords, removal of `security` role (`404` on `/api/security/overview`) | `runTests.js` Sections `3, 4, 5, 23, 27` |
| **`FR-2` (Browse, Filters, Save)** | Search/city filters, dataset count (`>=20` listings; PG/Hostel/Flat breakdown), sticky non-stretching filter sidebar, Heart save/unsave & deduplication synced to Student Dashboard | `runTests.js` Sections `6, 8, 13, 22, 23` + live browser desktop & mobile checks |
| **`FR-3` (360°, Calc, Reviews)** | Distinct multi-scene panoramas (`null` when unmapped), rich gallery (`5–8` photos), independent calculator scroll & `11 Mos` recalculation, genuine reviews without demo tags (`No reviews yet...` empty state) | `runTests.js` Sections `7, 24` + live browser inspection at `/properties/prop-101` |
| **`FR-4` (Bookings & Visits)** | Bed booking creation, overlapping date `HTTP 409` rejection, owner accept/reject, cross-owner/student RBAC isolation, visit scheduling | `runTests.js` Sections `9, 10, 11, 12, 15, 16` |
| **`FR-5`, `FR-6`, `FR-7` (Services & Cart)** | Breakfast meal filter, toiletries/groceries/stationery/household categories, pre-cut produce filter, cart server price calculation, order creation, tiffin subscription activation | `runTests.js` Sections `17, 18, 19, 25` + live browser checks on `/tiffin`, `/essentials`, `/pre-cut` |
| **`FR-8` (Furniture)** | Creating listings, seller ownership enforcement (`403`), buyer inquiries, `Rent` listing filter | `runTests.js` Sections `20, 25` + live browser check on `/furniture` |
| **`FR-9` (Dashboards & Admin)** | Admin listing approval, complaint tickets, Owner INR monthly earnings (`₹` formatting, no `(Demo)` / `$`), idempotent re-seeding | `runTests.js` Sections `21, 25, 26` + live Owner/Student/Admin dashboard verification |
