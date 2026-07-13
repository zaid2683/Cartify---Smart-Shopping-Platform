# AI-Powered eCommerce Platform

A production-ready full-stack eCommerce application with AI features, built with **Django 5 + DRF** (backend) and **React 18 + MUI** (frontend).

## Features

- **User Roles**: Customer, Seller, Admin with JWT authentication
- **Shopping**: Product catalog, cart, wishlist, checkout, orders, coupons
- **Payments**: Razorpay & Stripe integration
- **AI Features**:
  - Smart product recommendations (browsing, purchase, similar, bought-together)
  - Natural language search (TF-IDF + cosine similarity)
  - AI shopping chatbot assistant
  - Review sentiment analysis (TextBlob/NLTK)
  - Sales prediction dashboard (scikit-learn)
- **Analytics**: Revenue charts, top products, category breakdown (Chart.js)
- **Notifications**: Email + in-app notifications
- **API Docs**: Swagger UI at `/swagger/`

---

## Project Structure

```
├── backend/                 # Django REST API
│   ├── config/              # Settings, URLs, Celery
│   ├── apps/
│   │   ├── users/           # Auth, profiles, addresses
│   │   ├── products/        # Categories, products, wishlist, coupons
│   │   ├── cart/            # Shopping cart
│   │   ├── orders/          # Orders, checkout, invoices
│   │   ├── payments/        # Razorpay, Stripe
│   │   ├── reviews/         # Reviews + sentiment
│   │   ├── ai_features/     # Recommendations, search, chatbot, ML
│   │   ├── notifications/   # Notification system
│   │   └── analytics/       # Dashboard analytics
│   ├── manage.py
│   └── requirements.txt
│
└── frontend/                # React SPA
    ├── src/
    │   ├── components/      # Navbar, ProductCard, Charts, Chatbot
    │   ├── pages/           # All route pages
    │   ├── services/        # Axios API layer
    │   └── store/           # easy-peasy state management
    └── package.json
```

---

## Quick Start

### Prerequisites

- Python 3.11+ (3.12 recommended)
- Node.js 20+
- Redis (optional, for Celery)

### Backend Setup

```bash
cd backend

pip install -r requirements.txt

python manage.py migrate
python manage.py seed_data
python manage.py runserver
```

API runs at: **http://localhost:8000**
Swagger docs: **http://localhost:8000/swagger/**

### Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

App runs at: **http://localhost:3000**

### Demo Accounts

| Role     | Email                    | Password    |
|----------|--------------------------|-------------|
| Admin    | admin@ecommerce.com      | admin123    |
| Seller   | seller@ecommerce.com     | seller123   |
| Customer | customer@ecommerce.com   | customer123 |

Coupon code: `WELCOME10` (10% off, min ₹500)

---

## Environment Variables

### Backend (`backend/.env`)

```env
SECRET_KEY=your-secret-key
DEBUG=True
ALLOWED_HOSTS=localhost,127.0.0.1
CORS_ALLOWED_ORIGINS=http://localhost:3000
FRONTEND_URL=http://localhost:3000
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
STRIPE_SECRET_KEY=
STRIPE_PUBLISHABLE_KEY=
STRIPE_WEBHOOK_SECRET=
CELERY_BROKER_URL=redis://localhost:6379/0
TAX_RATE=0.18
SHIPPING_CHARGE=50
FREE_SHIPPING_THRESHOLD=500
```

> **Payment gateway registration & credentials:** See [PAYMENT_GATEWAY_SETUP.md](PAYMENT_GATEWAY_SETUP.md) for step-by-step Razorpay and Stripe setup, test cards, and webhooks.

### Frontend (`frontend/.env`)

```env
VITE_API_URL=http://localhost:8000/api
```

---

## API Reference

### Authentication

| Method | URL | Description |
|--------|-----|-------------|
| POST | `/api/auth/register/` | Register user |
| POST | `/api/auth/login/` | JWT login (email + password) |
| POST | `/api/auth/refresh/` | Refresh access token |
| GET/PATCH | `/api/auth/profile/` | User profile |
| POST | `/api/auth/forgot-password/` | Send reset email |
| POST | `/api/auth/reset-password/` | Reset password |
| POST | `/api/auth/verify-email/` | Verify email |
| GET/POST | `/api/auth/addresses/` | Manage addresses |

**Login Request:**
```json
{ "email": "customer@ecommerce.com", "password": "customer123" }
```

**Login Response:**
```json
{
  "access": "eyJ...",
  "refresh": "eyJ...",
  "user": { "id": 1, "email": "...", "role": "customer" }
}
```

### Products

| Method | URL | Description |
|--------|-----|-------------|
| GET | `/api/products/` | List products (filter, sort, paginate) |
| GET | `/api/products/<slug>/` | Product detail |
| POST | `/api/products/` | Create product (Seller) |
| GET/POST | `/api/products/categories/` | Categories |
| GET/POST | `/api/products/wishlist/` | Wishlist |
| POST | `/api/products/coupons/validate/` | Validate coupon |

**Query params:** `?category=electronics&min_price=1000&max_price=50000&ordering=-rating&search=laptop`

### Cart

| Method | URL | Description |
|--------|-----|-------------|
| GET | `/api/cart/` | Get cart |
| POST | `/api/cart/add/` | Add item `{ "product_id": 1, "quantity": 2 }` |
| PATCH | `/api/cart/items/<id>/` | Update quantity |
| DELETE | `/api/cart/items/<id>/remove/` | Remove item |

### Orders

| Method | URL | Description |
|--------|-----|-------------|
| GET | `/api/orders/` | List orders |
| POST | `/api/orders/checkout/` | Create order from cart |
| GET | `/api/orders/<order_number>/` | Order detail |
| PATCH | `/api/orders/<order_number>/status/` | Update status |
| GET | `/api/orders/<order_number>/invoice/` | Generate invoice |

**Checkout Request:**
```json
{
  "shipping_address_id": 1,
  "billing_address_id": 1,
  "coupon_code": "WELCOME10",
  "notes": "Leave at door"
}
```

### Payments

| Method | URL | Description |
|--------|-----|-------------|
| POST | `/api/payments/razorpay/create-order/` | Create Razorpay order |
| POST | `/api/payments/razorpay/verify/` | Verify Razorpay payment |
| POST | `/api/payments/stripe/create-intent/` | Create Stripe intent |
| POST | `/api/payments/stripe/webhook/` | Stripe webhook |

### AI Features

| Method | URL | Description |
|--------|-----|-------------|
| GET | `/api/ai/recommendations/` | Personalized recommendations |
| GET | `/api/ai/search/?q=affordable gaming laptops under 50000` | AI search |
| GET | `/api/ai/similar/<product_id>/` | Similar products |
| GET | `/api/ai/bought-together/<product_id>/` | Frequently bought together |
| POST | `/api/ai/chatbot/` | Chatbot `{ "message": "show me laptops" }` |
| GET | `/api/ai/sales-prediction/` | Sales forecast (Seller/Admin) |
| GET | `/api/ai/insights/` | AI insights dashboard (Admin) |

### Reviews

| Method | URL | Description |
|--------|-----|-------------|
| GET/POST | `/api/reviews/product/<id>/` | Product reviews |
| GET | `/api/reviews/product/<id>/insights/` | AI sentiment insights |

### Analytics

| Method | URL | Description |
|--------|-----|-------------|
| GET | `/api/analytics/dashboard/?days=30` | Revenue, orders, charts data |
| GET | `/api/analytics/reports/` | Admin reports |

---

## Order Status Flow

```
Pending → Confirmed → Packed → Shipped → Delivered
                ↓
           Cancelled / Returned
```

---

## Deployment Guide

### Backend (Production)

1. Set `DEBUG=False` and a strong `SECRET_KEY`
2. Use PostgreSQL instead of SQLite:

```python
DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.postgresql',
        'NAME': config('DB_NAME'),
        'USER': config('DB_USER'),
        'PASSWORD': config('DB_PASSWORD'),
        'HOST': config('DB_HOST'),
        'PORT': '5432',
    }
}
```

3. Collect static files: `python manage.py collectstatic`
4. Run with Gunicorn:

```bash
gunicorn config.wsgi:application --bind 0.0.0.0:8000 --workers 4
```

5. Use Nginx as reverse proxy with SSL (Let's Encrypt)
6. Start Celery worker (optional):

```bash
celery -A config worker -l info
```

### Frontend (Production)

```bash
cd frontend
npm run build
```

Serve the `dist/` folder via Nginx or deploy to Vercel/Netlify with `VITE_API_URL` pointing to your API.

### Docker (Optional)

```dockerfile
# Backend Dockerfile
FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install -r requirements.txt gunicorn
COPY . .
CMD ["gunicorn", "config.wsgi:application", "--bind", "0.0.0.0:8000"]
```

### Security Checklist

- [ ] Change `SECRET_KEY` and demo passwords
- [ ] Enable HTTPS
- [ ] Configure CORS for production domain only
- [ ] Set up rate limiting (configured via DRF throttling)
- [ ] Use environment variables for payment keys
- [ ] Enable Stripe webhook signature verification
- [ ] Configure proper email backend for production

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Python 3.12, Django 5, DRF |
| Database | SQLite3 (dev), PostgreSQL (prod) |
| Auth | JWT (simplejwt) |
| AI/ML | scikit-learn, pandas, TextBlob, NLTK |
| Frontend | React 18, MUI, easy-peasy, React Router |
| Charts | Chart.js, react-chartjs-2 |
| Payments | Razorpay, Stripe |
| Task Queue | Celery + Redis (optional) |
| API Docs | drf-yasg (Swagger) |

---

## License

MIT License
"# Certify---Smart-Shopping-Platform" 
