# Payment Gateway Setup Guide

This project supports **Razorpay** (India — UPI, cards, netbanking) and **Stripe** (international cards). Follow the steps below to register, obtain API keys, and connect them to this application.

---

## Table of Contents

1. [Quick configuration](#quick-configuration)
2. [Razorpay setup](#razorpay-setup)
3. [Stripe setup](#stripe-setup)
4. [Webhook configuration](#webhook-configuration)
5. [Testing payments](#testing-payments)
6. [Production checklist](#production-checklist)

---

## Quick configuration

Copy environment variables into `backend/.env`:

```env
# Test mode — auto-completes payments without real gateway (default for local dev)
PAYMENT_MOCK_MODE=True
RAZORPAY_KEY_ID=rzp_test_mock
RAZORPAY_KEY_SECRET=test_mock_razorpay_secret
STRIPE_SECRET_KEY=sk_test_mock
STRIPE_PUBLISHABLE_KEY=pk_test_mock
```

With `PAYMENT_MOCK_MODE=True`, checkout works immediately — no Razorpay/Stripe account needed.

For **real gateway test mode** (popup + test cards), set `PAYMENT_MOCK_MODE=False` and use keys from your dashboards:

```env
PAYMENT_MOCK_MODE=False
RAZORPAY_KEY_ID=rzp_test_xxxxxxxx
RAZORPAY_KEY_SECRET=your_razorpay_secret
STRIPE_SECRET_KEY=sk_test_xxxxxxxx
STRIPE_PUBLISHABLE_KEY=pk_test_xxxxxxxx
STRIPE_WEBHOOK_SECRET=whsec_xxxxxxxx
```

Restart the Django server after updating `.env`.

| Variable | Used by | Description |
|----------|---------|-------------|
| `RAZORPAY_KEY_ID` | Backend + Razorpay popup | Public key (safe for frontend via API) |
| `RAZORPAY_KEY_SECRET` | Backend only | Secret — never expose in frontend |
| `STRIPE_SECRET_KEY` | Backend only | Secret API key |
| `STRIPE_PUBLISHABLE_KEY` | Frontend via API | Public key for Stripe Elements |
| `STRIPE_WEBHOOK_SECRET` | Backend webhook | Verifies Stripe webhook signatures |

---

## Razorpay setup

### Step 1: Create a Razorpay account

1. Go to [https://razorpay.com](https://razorpay.com)
2. Click **Sign Up** and register with email/phone
3. Complete business profile (name, category, website)
4. Verify email and phone OTP

### Step 2: Activate Test Mode

1. Log in to [Razorpay Dashboard](https://dashboard.razorpay.com)
2. Ensure **Test Mode** toggle is ON (top-left) for development
3. Test mode uses fake money — no real charges

### Step 3: Generate API keys

1. Go to **Account & Settings** → **API Keys**
   - Direct link: [https://dashboard.razorpay.com/app/keys](https://dashboard.razorpay.com/app/keys)
2. Click **Generate Key** (Test mode)
3. Copy and save:
   - **Key ID** → `RAZORPAY_KEY_ID` (starts with `rzp_test_`)
   - **Key Secret** → `RAZORPAY_KEY_SECRET` (shown once — store securely)

### Step 4: Add keys to project

```env
RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxx
RAZORPAY_KEY_SECRET=xxxxxxxxxxxxxxxx
```

### Step 5: (Optional) KYC for live payments

To accept real payments in production:

1. Switch to **Live Mode** in dashboard
2. Complete **KYC** under Account & Settings → **Account Activation**
3. Submit business documents (PAN, bank account, etc.)
4. Generate **Live API keys** and replace test keys in production `.env`

### Razorpay test cards

| Method | Details |
|--------|---------|
| Card (success) | `4111 1111 1111 1111`, any future expiry, any CVV |
| Card (failure) | `4000 0000 0000 0002` |
| UPI (success) | `success@razorpay` |
| UPI (failure) | `failure@razorpay` |

More: [Razorpay Test Cards](https://razorpay.com/docs/payments/payments/test-card-details/)

---

## Stripe setup

### Step 1: Create a Stripe account

1. Go to [https://stripe.com](https://stripe.com)
2. Click **Start now** and register
3. Verify email address

### Step 2: Complete business profile (for live mode)

For testing, you can skip most steps. For production:

1. Dashboard → **Settings** → **Business settings**
2. Add business name, address, and bank account

### Step 3: Get test API keys

1. Open [Stripe Dashboard](https://dashboard.stripe.com)
2. Enable **Test mode** (toggle top-right)
3. Go to **Developers** → **API keys**
   - Direct link: [https://dashboard.stripe.com/test/apikeys](https://dashboard.stripe.com/test/apikeys)
4. Copy:
   - **Publishable key** → `STRIPE_PUBLISHABLE_KEY` (`pk_test_...`)
   - **Secret key** → `STRIPE_SECRET_KEY` (`sk_test_...`)

### Step 4: Add keys to project

```env
STRIPE_SECRET_KEY=sk_test_xxxxxxxx
STRIPE_PUBLISHABLE_KEY=pk_test_xxxxxxxx
```

### Step 5: Enable INR (optional)

Stripe supports INR. In Dashboard → **Settings** → **Payments** → ensure **INR** is enabled if required for your account region.

### Stripe test cards

| Scenario | Card number | Expiry | CVC |
|----------|-------------|--------|-----|
| Success | `4242 4242 4242 4242` | Any future | Any 3 digits |
| Declined | `4000 0000 0000 0002` | Any future | Any 3 digits |
| 3D Secure | `4000 0027 6000 3184` | Any future | Any 3 digits |

More: [Stripe Testing](https://stripe.com/docs/testing)

---

## Webhook configuration

Webhooks notify your server when payments succeed (useful if the user closes the browser before confirmation).

### Stripe webhook (recommended for production)

**Local development with Stripe CLI:**

1. Install Stripe CLI: [https://stripe.com/docs/stripe-cli](https://stripe.com/docs/stripe-cli)
2. Login:
   ```bash
   stripe login
   ```
3. Forward events to your local server:
   ```bash
   stripe listen --forward-to localhost:8000/api/payments/stripe/webhook/
   ```
4. Copy the webhook signing secret (`whsec_...`) to `.env`:
   ```env
   STRIPE_WEBHOOK_SECRET=whsec_xxxxxxxx
   ```

**Production:**

1. Dashboard → **Developers** → **Webhooks** → **Add endpoint**
2. URL: `https://yourdomain.com/api/payments/stripe/webhook/`
3. Events to listen:
   - `payment_intent.succeeded`
   - `payment_intent.payment_failed`
4. Copy **Signing secret** → `STRIPE_WEBHOOK_SECRET`

> **Note:** For local dev without Stripe CLI, the app uses `/api/payments/stripe/confirm/` after the user pays in the browser. Webhooks are still recommended for production.

### Razorpay webhook (optional)

1. Dashboard → **Account & Settings** → **Webhooks**
   - Link: [https://dashboard.razorpay.com/app/webhooks](https://dashboard.razorpay.com/app/webhooks)
2. Click **+ Add New Webhook**
3. URL: `https://yourdomain.com/api/payments/razorpay/webhook/`
4. Select events:
   - `payment.captured`
   - `payment.failed`
5. Set a webhook secret (if prompted) — Razorpay signs with your **API Key Secret**

For local testing, use [ngrok](https://ngrok.com) to expose your backend:

```bash
ngrok http 8000
# Use https://xxxx.ngrok.io/api/payments/razorpay/webhook/
```

---

## Testing payments

### 1. Start servers

```bash
# Backend
cd backend
venv\Scripts\activate
python manage.py runserver

# Frontend
cd frontend
npm run dev
```

### 2. Test Razorpay flow

1. Login as `customer@ecommerce.com` / `customer123`
2. Add items to cart → **Checkout**
3. Select **Razorpay** → **Place Order & Pay with Razorpay**
4. Razorpay popup opens → use test card `4111 1111 1111 1111`
5. On success → order status becomes **confirmed**

### 3. Test Stripe flow

1. At checkout, select **Stripe**
2. Click **Place Order & Pay**
3. Stripe payment dialog opens → enter `4242 4242 4242 4242`
4. Click **Pay** → order confirmed

### 4. Verify in admin

- **Admin Dashboard** → **Payments** tab
- Or Django admin: `/admin/payments/payment/`

### API endpoints

| Method | URL | Purpose |
|--------|-----|---------|
| POST | `/api/payments/razorpay/create-order/` | Create Razorpay order |
| POST | `/api/payments/razorpay/verify/` | Verify Razorpay signature |
| POST | `/api/payments/razorpay/webhook/` | Razorpay server webhook |
| POST | `/api/payments/stripe/create-intent/` | Create PaymentIntent |
| POST | `/api/payments/stripe/confirm/` | Confirm after client payment |
| POST | `/api/payments/stripe/webhook/` | Stripe server webhook |

---

## Production checklist

- [ ] Replace all `test` / `rzp_test_` / `sk_test_` keys with **live** keys
- [ ] Set `DEBUG=False` in Django
- [ ] Use HTTPS for frontend and API
- [ ] Configure Stripe and Razorpay webhooks on production URLs
- [ ] Complete Razorpay KYC and Stripe business verification
- [ ] Never commit `.env` or secrets to git
- [ ] Restrict CORS to your production domain
- [ ] Monitor failed payments in Admin → Payments dashboard

---

## Troubleshooting

| Issue | Solution |
|-------|----------|
| `Razorpay not configured` | Add `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` to `backend/.env` and restart server |
| `Stripe not configured` | Add `STRIPE_SECRET_KEY` and `STRIPE_PUBLISHABLE_KEY` |
| Razorpay popup doesn't open | Check browser popup blocker; ensure checkout.js loads (network tab) |
| Invalid signature (Razorpay) | Key secret mismatch — regenerate keys in dashboard |
| Stripe Elements blank | `publishable_key` missing or wrong; check API response |
| Webhook 400 invalid payload | Wrong `STRIPE_WEBHOOK_SECRET` or body modified by proxy |
| Payment succeeded but order pending | Webhook not configured — use confirm endpoint or fix webhook URL |

---

## Support links

- Razorpay Docs: [https://razorpay.com/docs/](https://razorpay.com/docs/)
- Razorpay API Keys: [https://razorpay.com/docs/payments/dashboard/account-settings/api-keys/](https://razorpay.com/docs/payments/dashboard/account-settings/api-keys/)
- Stripe Docs: [https://stripe.com/docs](https://stripe.com/docs)
- Stripe API Keys: [https://stripe.com/docs/keys](https://stripe.com/docs/keys)
