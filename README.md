<div align="center">

# 🌿 GreenBasket — Backend API

### Smart Grocery Marketplace & Delivery System

A RESTful backend powering GreenBasket's grocery marketplace, customer experience, store management, order processing, payments, and role-aware AI assistants.

<p>
  <img src="https://img.shields.io/badge/Node.js-Runtime-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/Express-5-000000?style=for-the-badge&logo=express&logoColor=white" alt="Express" />
  <img src="https://img.shields.io/badge/TypeScript-Backend-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/MongoDB-Database-47A248?style=for-the-badge&logo=mongodb&logoColor=white" alt="MongoDB" />
</p>
<p>
  <img src="https://img.shields.io/badge/Better_Auth-Authentication-orange?style=for-the-badge" alt="Better Auth" />
  <img src="https://img.shields.io/badge/Stripe-Payments-635BFF?style=for-the-badge&logo=stripe&logoColor=white" alt="Stripe" />
  <img src="https://img.shields.io/badge/Google_Gemini-AI-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white" alt="Google Gemini" />
</p>

**Backend Status:** Core API features implemented · Production deployment and verification pending

</div>

---

## 📌 Table of Contents

- [📖 Overview](#-overview)
- [✨ Backend Features](#-backend-features)
- [👥 Roles & Access Control](#-roles--access-control)
- [🛠️ Technology Stack](#️-technology-stack)
- [📁 Project Structure](#-project-structure)
- [⚙️ Getting Started](#️-getting-started)
- [🔐 Environment Variables](#-environment-variables)
- [🔗 API Routes](#-api-routes)
- [🔑 Authentication & Authorization](#-authentication--authorization)
- [🛍️ Product, Cart & Order Logic](#️-product-cart--order-logic)
- [💳 Payment Integration](#-payment-integration)
- [🤖 AI Assistant API](#-ai-assistant-api)
- [🛡️ Security Considerations](#️-security-considerations)
- [☁️ Deployment](#️-deployment)
- [✅ Verification Checklist](#-verification-checklist)
- [👨‍💻 Author](#-author)
- [📄 License](#-license)

---

## 📖 Overview

The **GreenBasket Backend** is the server-side application for a full-stack grocery marketplace and delivery management system.

It provides REST API endpoints for authentication, users, stores, categories, products, carts, orders, Store Manager applications, payments, and AI-powered assistance.

The backend is built with **Node.js, Express 5, TypeScript, and MongoDB**. Better Auth handles authentication, while protected API routes use the application's JWT authorization flow and role-based middleware.

The application supports three roles:

- **Customer** — discovers products, manages a cart, and places and tracks orders.
- **Store Manager** — manages products and orders belonging to the manager's assigned store.
- **Administrator** — manages platform users, stores, categories, products, orders, applications, and payment information.

---

## ✨ Backend Features

### 🔐 Authentication & Authorization

- Email and password authentication through Better Auth.
- Google OAuth authentication.
- JWT-based authorization for protected API requests.
- Authentication middleware.
- Role-based access control for customers, store managers, and administrators.
- Protected administrative and store-management endpoints.
- Store Manager privileges are granted through administrator approval.

### 👤 User Management

- User-related API operations.
- Role-aware access restrictions.
- Account status management.
- Administrator-controlled Store Manager access.

### 🏪 Store Management

- Store creation and management.
- Active/inactive store handling.
- Store Manager assignment.
- Store-specific data access.
- Manager access restricted to the assigned store.

### 🗂️ Category Management

- Public access to active categories.
- Administrator category management.
- Category activation and deactivation.
- Category information and hierarchy support.

### 🥦 Product Management

- Public product catalogue.
- Product search and filtering support.
- Featured product retrieval.
- Product category and store relationships.
- Product activation and deactivation.
- Featured product management.
- Stock and availability validation.
- Store Manager product operations scoped to the assigned store.

### 🛒 Cart Management

- Add products to a customer cart.
- Update cart item quantities.
- Remove cart items.
- Retrieve cart details and item count.
- Calculate cart totals and discounts.
- Validate product availability and stock before checkout.

### 📦 Order Management

- Customer order creation.
- Customer order history and order details.
- Order status tracking.
- Eligible order cancellation.
- Store-specific order access for Store Managers.
- Administrator order management.
- Delivery-related order status updates.

### 🧑‍💼 Store Manager Application Workflow

1. A customer submits an application.
2. The backend stores the application with a pending status.
3. An administrator reviews the application.
4. The administrator approves or rejects the application.
5. A rejection reason can be recorded.
6. On approval, the user's role is updated and a store is created or assigned according to the application workflow.
7. The applicant can retrieve their application status.

### 💳 Payment Processing

- Stripe online payment integration.
- Cash on Delivery (COD) support.
- Payment result handling.
- Stripe webhook processing.
- Payment and transaction status management.
- Duplicate webhook/payment event protection.
- Order, cart, and stock updates according to payment workflow.

### 🤖 Role-Aware AI APIs

- Customer AI assistant for grocery questions and product discovery.
- Administrator AI assistant for permitted platform-level summaries.
- Store Manager AI assistant for assigned-store insights.
- Gemini integration through `@google/genai`.
- Authentication and role checks on protected AI endpoints.
- Data access scoped according to the authenticated user's permissions.

---

## 👥 Roles & Access Control

| Role | Access |
|---|---|
| Customer | Own cart, orders, profile, and customer AI functionality |
| Store Manager | Assigned store, its products and orders, store-specific AI functionality |
| Administrator | Platform management, users, stores, categories, products, orders, applications, and payment information |

**Important:** Store Manager access must be granted by the administrator approval workflow. A client-side role value must never be treated as proof of authorization. The backend validates access through authentication and role middleware.

---

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime |
| Express 5 | REST API framework |
| TypeScript | Type-safe backend development |
| MongoDB Native Driver | Database access |
| Better Auth | Authentication |
| Zod | Request/data validation |
| Stripe | Online payment processing |
| Google Gemini SDK (`@google/genai`) | AI assistant integration |
| Git & GitHub | Version control |

---

## 📁 Project Structure

The backend follows a modular structure that separates configuration, routes, controllers, services, models, and middleware.

```text
greenbasket-server/
├── src/
│   ├── config/
│   │   ├── database.ts
│   │   └── ...
│   ├── controllers/
│   ├── middlewares/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── types/
│   ├── utils/
│   ├── app.ts
│   └── server.ts
├── .env
├── .gitignore
├── package.json
├── tsconfig.json
└── README.md
```

> This is a high-level structure. Check the repository for the exact current files and modules.

---

## ⚙️ Getting Started

### Prerequisites

Make sure the following are installed or available:

- Node.js version compatible with the project's dependencies.
- npm.
- MongoDB locally or a MongoDB Atlas cluster.
- Google OAuth credentials (if Google sign-in is enabled).
- Stripe account and API keys (for online payments).
- Google Gemini API key (for AI features).

### 1. Clone the repository

```bash
git clone ADD_SERVER_GITHUB_REPOSITORY_URL
```

### 2. Open the backend directory

```bash
cd greenbasket-server
```

### 3. Install dependencies

```bash
npm install
```

### 4. Configure environment variables

Create a `.env` file in the project root and add the required configuration.

See [Environment Variables](#-environment-variables).

### 5. Run the development server

Use the development script defined in `package.json`. The project has been run locally with:

```bash
npm run dev
```

The local API server is expected to run at:

```text
http://localhost:5000
```

> Always check `package.json` for the exact available scripts. Build, development, and production script names depend on the repository configuration.

---

## 🔐 Environment Variables

Create a `.env` file in the backend root.

The following variables reflect the backend configuration discussed during development. **Verify the exact names and required values against the current source code before running or deploying the application.**

```env
# Server
PORT=5000
NODE_ENV=development

# Frontend origin allowed by the backend
CLIENT_URL=http://localhost:3000

# MongoDB
MONGODB_URI=YOUR_MONGODB_CONNECTION_STRING
DB_NAME=greenbasket

# Better Auth
BETTER_AUTH_SECRET=YOUR_STRONG_BETTER_AUTH_SECRET
BETTER_AUTH_URL=http://localhost:5000

# Google OAuth
GOOGLE_CLIENT_ID=YOUR_GOOGLE_CLIENT_ID
GOOGLE_CLIENT_SECRET=YOUR_GOOGLE_CLIENT_SECRET

# Stripe
STRIPE_SECRET_KEY=YOUR_STRIPE_SECRET_KEY
STRIPE_WEBHOOK_SECRET=YOUR_STRIPE_WEBHOOK_SECRET

# Google Gemini
GEMINI_API_KEY=YOUR_GEMINI_API_KEY
GEMINI_MODEL=YOUR_CONFIGURED_GEMINI_MODEL
```

### Configuration Notes

- `PORT` determines the port used by the backend server.
- `CLIENT_URL` should match the frontend origin allowed by the backend CORS configuration.
- `MONGODB_URI` must point to the intended MongoDB deployment.
- `DB_NAME` identifies the application database; the development database used for GreenBasket is `greenbasket`.
- `BETTER_AUTH_URL` should match the backend origin where Better Auth is mounted.
- `BETTER_AUTH_SECRET` must be a strong, private secret.
- Google OAuth credentials must match the configured Google Cloud OAuth client.
- Stripe secret keys must remain on the server and must never be exposed to the frontend.
- `STRIPE_WEBHOOK_SECRET` is used to verify Stripe webhook events.
- `GEMINI_API_KEY` must remain private and should only be used by the backend.
- Set production URLs and credentials in the deployment provider's environment settings.

> Never commit `.env` files or real credentials to GitHub. Keep `.env` in `.gitignore`.

---

## 🔗 API Routes

The following is a high-level overview of the backend API route groups.

| Module | Example Route | Description |
|---|---|---|
| Authentication | `/api/auth/*` | Better Auth endpoints |
| Users | `/api/users` | User-related operations |
| Products | `/api/products` | Product catalogue and product management |
| Categories | `/api/categories` | Category operations |
| Stores | `/api/stores` | Store operations |
| Cart | `/api/cart` | Customer cart operations |
| Orders | `/api/orders` | Order creation and management |
| Store Manager Applications | `/api/store-manager-applications` | Application submission and review |
| Customer AI | `/api/ai/chat` | Customer AI assistant |
| Admin AI | `/api/admin/ai/chat` | Administrator AI assistant |
| Store Manager AI | `/api/store-manager/ai/chat` | Store Manager AI assistant |

### Example Cart Endpoints

The cart route group includes operations such as:

| Method | Route | Purpose |
|---|---|---|
| `GET` | `/api/cart` | Retrieve the authenticated customer's cart |
| `GET` | `/api/cart/count` | Retrieve cart item count |
| `POST` | `/api/cart/add` | Add an item to the cart |
| `PATCH` | `/api/cart/update/:productId` | Update an item's quantity |
| `DELETE` | `/api/cart/remove/:productId` | Remove an item from the cart |

> Route examples are provided as a guide and are not a complete API contract. Check the current route files and controllers for exact methods, request schemas, response formats, and access requirements.

---

## 🔑 Authentication & Authorization

Better Auth manages the authentication flow, including email/password and Google OAuth sign-in.

Protected API endpoints use the application's JWT authorization flow. Authentication and role middleware are responsible for validating the request before protected operations are executed.

The backend enforces the following principles:

- Validate the authenticated user on protected endpoints.
- Check the user's role before role-specific operations.
- Restrict customer resources to the appropriate customer.
- Restrict Store Manager operations to the manager's assigned store.
- Restrict platform administration to administrators.
- Do not trust role values or permissions supplied by the client.

---

## 🛍️ Product, Cart & Order Logic

### Product availability

Product availability and stock are separate concerns:

- An inactive product must not be available for normal customer purchasing.
- A product with zero stock must not be purchasable.
- The backend validates stock before accepting cart quantity changes and order creation.
- Store Managers can manage products within their assigned store, subject to backend permissions.

### Cart validation

The backend calculates cart totals from product data and validates requested quantities against available stock. Client-side totals should not be treated as authoritative.

### Order processing

The backend validates order information and applies the relevant business rules for payment method, order status, stock updates, and cart updates.

---

## 💳 Payment Integration

GreenBasket supports **Stripe** and **Cash on Delivery (COD)**.

### Stripe Payment Flow

1. The customer submits checkout information.
2. The backend validates the cart and order data.
3. The backend initiates the Stripe payment flow.
4. The customer completes or cancels the payment.
5. Stripe sends webhook events to the configured backend endpoint.
6. The backend verifies and processes the event.
7. The related payment and order records are updated according to the verified result.

### Cash on Delivery Flow

1. The customer selects COD.
2. The backend validates the order.
3. The order is created with the COD payment method and the appropriate initial status.
4. The customer can view and track the order from the customer dashboard.

> Payment status and order status represent different things. Keep them separate and update each according to the backend's business rules.

### Stripe Production Configuration

Before enabling production payments:

- Use the production Stripe secret key.
- Configure the production webhook endpoint in Stripe.
- Set the matching webhook signing secret in the backend environment.
- Verify webhook signatures.
- Test successful, failed, and cancelled payment scenarios.
- Confirm duplicate webhook events do not cause duplicate order or stock updates.

---

## 🤖 AI Assistant API

GreenBasket integrates Google's Gemini API using the `@google/genai` SDK.

| API Group | Intended User | Function |
|---|---|---|
| `/api/ai/chat` | Customer | Grocery questions and product discovery |
| `/api/admin/ai/chat` | Administrator | Permitted platform-level summaries |
| `/api/store-manager/ai/chat` | Store Manager | Assigned-store insights |

### Access Boundaries

- Customer AI requests must follow customer access permissions.
- Admin AI may use permitted aggregate platform information.
- Store Manager AI must be restricted to the authenticated manager's assigned store.
- AI output is informational and must not replace server-side validation.
- Private customer data and information outside the user's permissions should not be exposed.

---

## 🛡️ Security Considerations

Security practices implemented or intended in the backend include:

- Environment-based secret management.
- Authentication middleware for protected endpoints.
- Role-based authorization.
- Store-level data isolation for Store Managers.
- Server-side request and data validation.
- Server-side cart quantity and stock validation.
- Server-side order and payment verification.
- Stripe webhook signature verification.
- Duplicate payment/webhook event protection.
- Role-scoped AI data access.

### Production Security Checklist

- [ ] Use a strong production `BETTER_AUTH_SECRET`.
- [ ] Keep database credentials and API keys private.
- [ ] Configure CORS for the deployed frontend origin only.
- [ ] Configure Better Auth trusted origins for production.
- [ ] Use HTTPS for production services.
- [ ] Restrict MongoDB network access.
- [ ] Verify Stripe webhook signatures.
- [ ] Confirm manager data is scoped to the assigned store.
- [ ] Confirm admin-only routes reject non-admin users.
- [ ] Ensure secrets are not returned in API responses or logs.

---

## ☁️ Deployment

The backend deployment target is **Render**.

### Render Deployment Steps

1. Push the latest backend code to its GitHub repository.
2. Create a new Web Service in Render.
3. Connect the GreenBasket server repository.
4. Select the appropriate runtime and build settings.
5. Configure the build and start commands based on the backend `package.json`.
6. Add the required environment variables in the Render dashboard.
7. Configure MongoDB network access to allow the deployed backend to connect.
8. Set `CLIENT_URL` to the deployed frontend origin.
9. Update Better Auth's production URL and trusted origins.
10. Update the Google OAuth authorized redirect URI for production.
11. Configure the Stripe production webhook endpoint and signing secret.
12. Deploy and inspect the service logs.

### After Deployment

- Verify the backend starts successfully.
- Verify the database connection.
- Test public API endpoints.
- Test protected API endpoints with valid and invalid authentication.
- Test customer, manager, and administrator permissions.
- Test Google OAuth using production callback settings.
- Test Stripe payments and webhook delivery.
- Confirm the frontend can communicate with the backend.
- Confirm no secrets are exposed in public code or client responses.

---

## ✅ Verification Checklist

Before final submission or production release, verify:

- [ ] Backend installs successfully using `npm install`.
- [ ] TypeScript build completes successfully using the configured build script.
- [ ] Server starts and connects to MongoDB.
- [ ] Better Auth initializes successfully.
- [ ] Email/password authentication works.
- [ ] Google OAuth works with the configured callback URL.
- [ ] Protected routes reject unauthenticated requests.
- [ ] Role middleware rejects unauthorized roles.
- [ ] Customer product browsing and cart operations work.
- [ ] Cart quantity and stock validation work.
- [ ] Order creation and order status operations work.
- [ ] Store Manager access is limited to the assigned store.
- [ ] Store Manager application approval and rejection work.
- [ ] Administrator management endpoints work.
- [ ] Stripe payment and webhook flows work.
- [ ] COD order creation works.
- [ ] Customer AI endpoint works with the correct permissions.
- [ ] Admin AI endpoint is administrator-protected.
- [ ] Store Manager AI endpoint is scoped to the assigned store.
- [ ] Production environment variables are configured.
- [ ] No secrets are committed to the repository.

---

## 👨‍💻 Author

<div align="center">

### Kazal Barman

**Junior Full Stack Developer**

[![GitHub](https://img.shields.io/badge/GitHub-kazalbarmancode-181717?style=for-the-badge&logo=github)](https://github.com/kazalbarmancode)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-kazal--barman11-0A66C2?style=for-the-badge&logo=linkedin)](https://www.linkedin.com/in/kazal-barman11/)
[![Portfolio](https://img.shields.io/badge/Portfolio-Visit-0A7F5A?style=for-the-badge&logo=vercel)](https://portfolio-kazal.vercel.app/)

</div>

---

## 📄 License

Add the license information applicable to this project before publishing or distributing it.

---

<div align="center">

**GreenBasket Backend — powering a smarter grocery shopping experience.** 🌿

</div>
