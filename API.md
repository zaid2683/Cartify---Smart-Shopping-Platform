# API Documentation

Full interactive docs available at `http://localhost:8000/swagger/` when the backend is running.

## Authentication Header

All protected endpoints require:
```
Authorization: Bearer <access_token>
```

## Role-Based Access

| Endpoint Group | Customer | Seller | Admin |
|---------------|----------|--------|-------|
| Products (read) | ✅ | ✅ | ✅ |
| Products (write) | ❌ | ✅ | ✅ |
| Cart/Orders | ✅ | ✅ | ✅ |
| Seller orders | ❌ | ✅ (own) | ✅ |
| Admin users | ❌ | ❌ | ✅ |
| AI insights | ❌ | Partial | ✅ |
| Payments list | ❌ | ❌ | ✅ |

## AI Search Examples

```
GET /api/ai/search/?q=affordable gaming laptops under 50000
GET /api/ai/search/?q=wireless earbuds
GET /api/ai/search/?q=cheap running shoes
```

## Chatbot Examples

```json
POST /api/ai/chatbot/
{ "message": "show me affordable gaming laptops" }

POST /api/ai/chatbot/
{ "message": "what is my order status" }

POST /api/ai/chatbot/
{ "message": "how do returns work" }

POST /api/ai/chatbot/
{ "message": "compare \"Gaming Laptop Pro\" and \"Smartphone X\"" }
```

## Payment Flow

### Razorpay
1. `POST /api/payments/razorpay/create-order/` with `{ "order_number": "ORD-..." }`
2. Open Razorpay checkout with returned `razorpay_order_id` and `key_id`
3. `POST /api/payments/razorpay/verify/` with payment details

### Stripe
1. `POST /api/payments/stripe/create-intent/` with `{ "order_number": "ORD-..." }`
2. Use `client_secret` with Stripe.js Elements
3. Webhook at `POST /api/payments/stripe/webhook/` handles confirmation
