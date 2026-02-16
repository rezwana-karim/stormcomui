# Payment API Documentation
## StormComUI External API for Payment Processing

**Version**: 1.0  
**Base URL**: `https://api.codestormhub.live/v1`  
**Authentication**: API Key (Header: `X-API-Key`)

---

## 📋 Overview

This API allows external systems to integrate with StormComUI's payment processing system. Use cases include:
- Custom storefronts (headless e-commerce)
- Mobile apps (iOS/Android)
- Third-party integrations
- Backend-to-backend communication

---

## 🔐 Authentication

All API requests require an API key in the header:

```bash
X-API-Key: sk_live_your_api_key_here
```

### Getting Your API Key
1. Log in to your StormCom dashboard
2. Navigate to **Settings** → **API Keys**
3. Click **Generate New API Key**
4. Copy and securely store your key

⚠️ **Security**: Never expose API keys in client-side code or public repositories.

---

## 🚀 Endpoints

### 1. Create Payment Intent

Create a payment intent for an order.

**Endpoint**: `POST /payments/create`

#### Request
```json
{
  "orderId": "cm123456789",
  "amount": 2600,
  "currency": "BDT",
  "gateway": "STRIPE",
  "method": "CREDIT_CARD",
  "customerId": "cus_123456",
  "metadata": {
    "source": "mobile_app",
    "device": "iOS"
  }
}
```

#### Response (Stripe)
```json
{
  "success": true,
  "data": {
    "type": "stripe",
    "paymentIntentId": "pi_3ABC123",
    "clientSecret": "pi_3ABC123_secret_xyz",
    "amount": 2600,
    "currency": "BDT",
    "status": "requires_payment_method"
  }
}
```

#### Response (bKash)
```json
{
  "success": true,
  "data": {
    "type": "bkash",
    "paymentId": "TR123456789",
    "redirectURL": "https://checkout.sandbox.bka.sh/checkout?paymentID=TR123456789",
    "amount": 2600,
    "currency": "BDT",
    "expiresAt": "2025-12-20T15:45:00Z"
  }
}
```

#### Error Response
```json
{
  "success": false,
  "error": {
    "code": "GATEWAY_NOT_CONFIGURED",
    "message": "Payment gateway STRIPE is not configured for this store",
    "details": {
      "gateway": "STRIPE",
      "storeId": "store_123"
    }
  }
}
```

---

### 2. Get Payment Status

Check the status of a payment.

**Endpoint**: `GET /payments/{paymentId}/status`

#### Request
```bash
GET /payments/pi_3ABC123/status
X-API-Key: sk_live_your_api_key
```

#### Response
```json
{
  "success": true,
  "data": {
    "paymentId": "pi_3ABC123",
    "orderId": "cm123456789",
    "status": "succeeded",
    "amount": 2600,
    "currency": "BDT",
    "gateway": "STRIPE",
    "createdAt": "2025-12-20T14:30:00Z",
    "completedAt": "2025-12-20T14:35:00Z",
    "metadata": {
      "source": "mobile_app"
    }
  }
}
```

#### Payment Statuses
| Status | Description |
|--------|-------------|
| `pending` | Payment initiated, awaiting completion |
| `requires_action` | Customer action required (3D Secure) |
| `processing` | Payment being processed |
| `succeeded` | Payment completed successfully |
| `failed` | Payment failed |
| `canceled` | Payment canceled by customer or system |
| `refunded` | Payment refunded |

---

### 3. Confirm Payment

Confirm a payment (used for manual confirmation flows).

**Endpoint**: `POST /payments/{paymentId}/confirm`

#### Request
```json
{
  "paymentMethodId": "pm_1ABC123",
  "savePaymentMethod": true
}
```

#### Response
```json
{
  "success": true,
  "data": {
    "paymentId": "pi_3ABC123",
    "status": "succeeded",
    "receipt": {
      "url": "https://api.codestormhub.live/receipts/rec_123456.pdf",
      "number": "REC-2025-001234"
    }
  }
}
```

---

### 4. Refund Payment

Issue a full or partial refund.

**Endpoint**: `POST /payments/{paymentId}/refund`

#### Request
```json
{
  "amount": 1300,
  "reason": "customer_request",
  "note": "Customer requested refund for defective item"
}
```

#### Response
```json
{
  "success": true,
  "data": {
    "refundId": "re_1ABC123",
    "paymentId": "pi_3ABC123",
    "amount": 1300,
    "currency": "BDT",
    "status": "succeeded",
    "createdAt": "2025-12-20T16:00:00Z"
  }
}
```

---

### 5. List Transactions

Get a list of transactions for your store.

**Endpoint**: `GET /transactions`

#### Query Parameters
| Parameter | Type | Description |
|-----------|------|-------------|
| `page` | integer | Page number (default: 1) |
| `perPage` | integer | Items per page (max: 100, default: 20) |
| `status` | string | Filter by status (optional) |
| `gateway` | string | Filter by gateway (optional) |
| `dateFrom` | string | Start date (ISO 8601, optional) |
| `dateTo` | string | End date (ISO 8601, optional) |

#### Request
```bash
GET /transactions?page=1&perPage=20&status=succeeded&gateway=STRIPE
X-API-Key: sk_live_your_api_key
```

#### Response
```json
{
  "success": true,
  "data": {
    "transactions": [
      {
        "id": "txn_123456",
        "orderId": "cm123456789",
        "orderNumber": "#12345",
        "amount": 2600,
        "currency": "BDT",
        "gateway": "STRIPE",
        "status": "succeeded",
        "customerEmail": "customer@example.com",
        "createdAt": "2025-12-20T14:30:00Z"
      }
    ],
    "pagination": {
      "page": 1,
      "perPage": 20,
      "total": 150,
      "totalPages": 8
    }
  }
}
```

---

### 6. Get Available Payment Methods

Get configured payment methods for your store.

**Endpoint**: `GET /payment-methods`

#### Response
```json
{
  "success": true,
  "data": {
    "methods": [
      {
        "gateway": "STRIPE",
        "name": "Credit/Debit Card",
        "isActive": true,
        "isDefault": true,
        "minAmount": null,
        "maxAmount": null,
        "supportedCurrencies": ["USD", "BDT", "EUR"]
      },
      {
        "gateway": "BKASH",
        "name": "bKash Mobile Banking",
        "isActive": true,
        "isDefault": false,
        "minAmount": 100,
        "maxAmount": 500000,
        "supportedCurrencies": ["BDT"]
      },
      {
        "gateway": "MANUAL",
        "name": "Cash on Delivery",
        "isActive": true,
        "isDefault": false,
        "minAmount": null,
        "maxAmount": null,
        "supportedCurrencies": ["BDT"]
      }
    ]
  }
}
```

---

### 7. Create Customer

Create a customer for future payments.

**Endpoint**: `POST /customers`

#### Request
```json
{
  "email": "customer@example.com",
  "firstName": "John",
  "lastName": "Doe",
  "phone": "+8801712345678",
  "metadata": {
    "source": "mobile_app",
    "referral": "facebook"
  }
}
```

#### Response
```json
{
  "success": true,
  "data": {
    "id": "cus_123456",
    "email": "customer@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "phone": "+8801712345678",
    "createdAt": "2025-12-20T14:00:00Z"
  }
}
```

---

## 🔔 Webhooks

Subscribe to real-time payment events via webhooks.

### Setting Up Webhooks
1. Go to **Dashboard** → **Settings** → **Webhooks**
2. Add your webhook endpoint URL
3. Select events to subscribe to
4. Save webhook secret for signature verification

### Webhook Events

| Event | Description |
|-------|-------------|
| `payment.created` | Payment intent created |
| `payment.succeeded` | Payment completed successfully |
| `payment.failed` | Payment failed |
| `payment.refunded` | Payment refunded |
| `payment.disputed` | Payment disputed (chargeback) |

### Webhook Payload Example
```json
{
  "event": "payment.succeeded",
  "timestamp": "2025-12-20T14:35:00Z",
  "data": {
    "paymentId": "pi_3ABC123",
    "orderId": "cm123456789",
    "orderNumber": "#12345",
    "amount": 2600,
    "currency": "BDT",
    "gateway": "STRIPE",
    "customerId": "cus_123456",
    "customerEmail": "customer@example.com"
  }
}
```

### Verifying Webhook Signatures
```javascript
const crypto = require('crypto');

function verifyWebhookSignature(payload, signature, secret) {
  const hmac = crypto.createHmac('sha256', secret);
  const digest = hmac.update(payload).digest('hex');
  return crypto.timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(digest)
  );
}

// Express.js example
app.post('/webhooks/stormcom', (req, res) => {
  const signature = req.headers['x-stormcom-signature'];
  const payload = JSON.stringify(req.body);
  
  if (!verifyWebhookSignature(payload, signature, process.env.WEBHOOK_SECRET)) {
    return res.status(401).send('Invalid signature');
  }

  // Process webhook
  const { event, data } = req.body;
  
  if (event === 'payment.succeeded') {
    // Update your database, send confirmation email, etc.
  }

  res.status(200).send('Webhook received');
});
```

---

## 📊 Rate Limits

| Plan | Requests/Minute | Requests/Hour |
|------|----------------|---------------|
| Free | 60 | 1,000 |
| Basic | 300 | 10,000 |
| Pro | 1,000 | 50,000 |
| Enterprise | Custom | Custom |

**Rate Limit Headers**:
```
X-RateLimit-Limit: 300
X-RateLimit-Remaining: 285
X-RateLimit-Reset: 1703088000
```

---

## ❌ Error Codes

| Code | HTTP Status | Description |
|------|------------|-------------|
| `INVALID_API_KEY` | 401 | API key missing or invalid |
| `UNAUTHORIZED` | 403 | Not authorized for this resource |
| `NOT_FOUND` | 404 | Resource not found |
| `VALIDATION_ERROR` | 400 | Request validation failed |
| `GATEWAY_NOT_CONFIGURED` | 400 | Payment gateway not set up |
| `PAYMENT_FAILED` | 402 | Payment processing failed |
| `RATE_LIMIT_EXCEEDED` | 429 | Too many requests |
| `SERVER_ERROR` | 500 | Internal server error |

### Error Response Format
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request parameters",
    "details": {
      "amount": "Amount must be greater than 0",
      "currency": "Currency must be one of: USD, BDT, EUR"
    }
  }
}
```

---

## 🧪 Testing

### Sandbox Mode
All API requests can be tested in sandbox mode using test API keys.

**Test API Key Format**: `sk_test_...`

### Test Cards (Stripe)
```
Success: 4242 4242 4242 4242
Decline: 4000 0000 0000 0002
3D Secure: 4000 0027 6000 3184
```

### Test bKash Numbers
```
Success: 01712345678
Failure: 01787654321
```

### Test Amounts
```
৳100.00 - Success
৳200.00 - Decline (insufficient funds)
৳300.00 - Requires authentication
```

---

## 📦 SDKs & Libraries

### Official SDKs
- **JavaScript/TypeScript**: `npm install @stormcom/api`
- **Python**: `pip install stormcom`
- **PHP**: `composer require stormcom/api`

### Quick Start (JavaScript)
```javascript
import { StormComAPI } from '@stormcom/api';

const api = new StormComAPI('sk_live_your_api_key');

// Create payment
const payment = await api.payments.create({
  orderId: 'cm123456789',
  amount: 2600,
  currency: 'BDT',
  gateway: 'STRIPE',
});

console.log(payment.clientSecret); // Use in Stripe.js
```

---

## 📞 Support

- **Documentation**: https://docs.codestormhub.live
- **API Status**: https://status.codestormhub.live
- **Email**: api-support@codestormhub.live
- **Discord**: https://discord.gg/stormcom

---

**Last Updated**: December 20, 2025  
**Version**: 1.0
