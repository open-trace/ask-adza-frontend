# OpenTrace Backend API Documentation

## Overview

| Property | Value |
|---|---|
| Base URL | https://api.askadza.com |
| API Prefix | /api |
| Content Type | application/json |
| Auth Scheme | Authorization: Bearer <token> |

### Stripe Webhook
`POST /api/payments/webhooks/stripe`

> Webhook uses raw JSON body and is called only by Stripe.

---

# Common Response Notes

| Status | Meaning |
|---|---|
| 400 | Validation failure |
| 401 | Missing or invalid auth token |
| 402 | Subscription inactive or payment required |
| 403 | Forbidden feature usage |
| 404 | Resource not found |
| 429 | Monthly query limit reached |
| 500 | Unexpected server error |

---

# Health & Root APIs

---

## GET /health

### Access
Public

### Response
```json
{
  "status": "OK",
  "message": "Server is running"
}
```

---

## GET /api

### Access
Public

### Response
```json
{
  "message": "Welcome to OpenTrace API"
}
```

---

# Authentication APIs

---

## POST /api/auth/signup

### Access
Public

### Description
Registers a new user and sends email verification link.

### Request
```json
{
  "email": "user@example.com",
  "password": "StrongPassword123",
  "name": "Jane Doe"
}
```

### Response
```json
{
  "success": true,
  "message": "Registration successful! Check your email...",
  "user": {
    "id": "clx...",
    "email": "user@example.com",
    "name": "Jane Doe",
    "emailVerified": false,
    "createdAt": "2026-04-10T08:00:00.000Z"
  }
}
```

---

## POST /api/auth/login

### Access
Public

### Description
Logs in verified users only.

### Request
```json
{
  "email": "user@example.com",
  "password": "StrongPassword123"
}
```

### Response
```json
{
  "success": true,
  "token": "jwt-token",
  "user": {
    "id": "clx...",
    "email": "user@example.com",
    "name": "Jane Doe",
    "createdAt": "2026-04-10T08:00:00.000Z"
  },
  "message": "Login successful"
}
```

---

## GET /api/auth/verify-email?token=<token>

### Access
Public

### Frontend Route
```txt
https://www.askadza.com/verify-email?token=<token>
```

### Description
Frontend should read token from URL and call backend verification endpoint.

### Response
```json
{
  "success": true,
  "message": "Email verified successfully! You can now log in.",
  "user": {
    "id": "clx...",
    "email": "user@example.com",
    "name": "Jane Doe",
    "emailVerified": true,
    "createdAt": "2026-04-10T08:00:00.000Z"
  }
}
```

---

## POST /api/auth/resend-verification

### Access
Public

### Request
```json
{
  "email": "user@example.com"
}
```

### Response
```json
{
  "success": true,
  "message": "Verification email sent. Please check your inbox."
}
```

---

## POST /api/auth/logout

### Access
Protected

### Headers
```txt
Authorization: Bearer <token>
```

### Response
```json
{
  "success": true,
  "message": "Logged out successfully"
}
```

---

## POST /api/auth/forgot-password

### Access
Public

### Request
```json
{
  "email": "user@example.com"
}
```

### Response
```json
{
  "success": true,
  "message": "If the email exists, a password reset link has been sent."
}
```

---

## POST /api/auth/reset-password

### Access
Public

### Frontend Route
```txt
https://www.askadza.com/reset-password?token=<token>
```

### Request
```json
{
  "token": "reset-token",
  "newPassword": "NewStrongPassword123"
}
```

### Password Rules
- Minimum 8 characters
- One uppercase letter
- One lowercase letter
- One number

### Response
```json
{
  "success": true,
  "message": "Password has been reset successfully. You can now log in with your new password."
}
```

---

# User APIs

---

## GET /api/users/me

### Access
Protected

### Response
```json
{
  "id": "clx...",
  "email": "user@example.com",
  "name": "Jane Doe"
}
```

---

## PUT /api/users/me

### Access
Protected

### Request
```json
{
  "name": "Jane Updated",
  "email": "updated@example.com",
  "password": "NewStrongPassword123"
}
```

### Response
```json
{
  "id": "clx...",
  "email": "updated@example.com",
  "name": "Jane Updated",
  "createdAt": "2026-04-10T08:00:00.000Z"
}
```

---

## DELETE /api/users/me

### Access
Protected

### Request
```json
{
  "password": "CurrentPassword123"
}
```

### Response
```json
{
  "message": "Account deleted successfully"
}
```

---

# User Settings APIs

---

## GET /api/users/settings

### Default Settings
```json
{
  "theme": "light",
  "notifications": true,
  "chatHistoryEnabled": true,
  "language": "en",
  "modelTemperature": 0.7,
  "exportFormat": "json"
}
```

---

## PUT /api/users/settings

### Request
```json
{
  "theme": "dark",
  "notifications": false,
  "modelTemperature": 0.5,
  "exportFormat": "pdf"
}
```

### Validation Rules

| Field | Allowed Values |
|---|---|
| theme | light, dark |
| notifications | boolean |
| chatHistoryEnabled | boolean |
| language | en, es, fr, de, pt, zh |
| modelTemperature | 0 - 1 |
| exportFormat | json, pdf, csv |

---

# Prompt APIs

---

## GET /api/prompts

### Access
Protected

### Response
```json
[
  {
    "id": "msg_1",
    "question": "How is food security changing?",
    "answer": "Food security trends show...",
    "chatId": "chat_1",
    "createdAt": "2026-04-10T08:00:00.000Z"
  }
]
```

---

# Chat APIs

---

## GET /api/chats?includeArchived=false

### Access
Protected

### Response
```json
[
  {
    "id": "chat_1",
    "title": "How is maize production changing?",
    "category": "Government",
    "archived": false,
    "createdAt": "2026-04-10T08:00:00.000Z"
  }
]
```

---

## GET /api/chats/:id

Returns chat with messages.

---

## POST /api/chats

### Requirements
- Active or past_due subscription
- Remaining monthly queries

### Valid Perspectives
- Government
- NGOs
- Agribusinesses
- Farmers

### Request
```json
{
  "message": "How is maize production changing?",
  "perspective": "Government"
}
```

---

## POST /api/chats/:id/messages

### Request
```json
{
  "message": "Can you summarize this by region?",
  "perspective": "Government"
}
```

### Errors
- 429 → Query limit reached
- 403 → Invalid perspective access

---

## PATCH /api/chats/:id

### Request
```json
{
  "title": "Regional maize production summary"
}
```

---

## POST /api/chats/:id/archive

Archives a chat.

---

## POST /api/chats/:id/unarchive

Restores archived chat.

---

## POST /api/chats/:id/share

### Response
```json
{
  "message": "Chat shared successfully",
  "shareToken": "chat1234-abcd1234abcd1234",
  "shareLink": "https://api.askadza.com/api/chats/share/..."
}
```

---

## POST /api/chats/:id/unshare

Revokes public share link.

---

## GET /api/chats/share/:shareToken

Returns public shared chat.

---

## DELETE /api/chats/:id

Deletes chat and messages.

---

# Subscription APIs

---

## GET /api/subscriptions/plans

Returns all available plans.

### Example Response
```json
[
  {
    "id": "Free",
    "name": "Free",
    "price": 0,
    "queriesPerMonth": 5
  },
  {
    "id": "Integrated",
    "name": "Integrated Account",
    "price": 49.99,
    "queriesPerMonth": null
  }
]
```

---

## POST /api/subscriptions/select

### Request
```json
{
  "planType": "Integrated"
}
```

### Notes
- Free activates instantly
- Paid plans require payment flow

---

## GET /api/subscriptions/current

Returns:
- plan details
- usage
- status
- isActive

---

## GET /api/subscriptions/is-active

Returns chat-access boolean.

---

# Payment APIs

---

## POST /api/payments/create-intent

### Requirements
- Paid plan already selected

### Response
```json
{
  "message": "Payment intent created",
  "stripeCustomerId": "cus_123",
  "stripeSubscriptionId": "sub_123",
  "clientSecret": "pi_123_secret_abc",
  "paymentIntentId": "pi_123",
  "publishableKey": "pk_test_123"
}
```

---

## POST /api/payments/confirm

### Request
```json
{
  "paymentIntentId": "pi_123"
}
```

---

## POST /api/payments/cancel

### Response
```json
{
  "message": "Subscription scheduled to cancel...",
  "cancellation": {
    "cancelAtPeriodEnd": true,
    "expiresAt": "2026-05-10T08:00:00.000Z"
  }
}
```

---

## POST /api/payments/upgrade

### Request
```json
{
  "planType": "Integrated"
}
```

### Possible Responses
- updated
- pending_payment

---

# Protected Routes

All protected routes require:

```txt
Authorization: Bearer <jwt-token>
```

---

# Frontend Integration Notes

- Verify email before login-based flows
- Call `/subscriptions/select` before payment intent
- Chat requires active/past_due subscription
- Integrated + Free can override perspectives
- Single-perspective plans are restricted
- Upgrades may return:
  - immediate success
  - pending payment
- Use Stripe.js with:
  - clientSecret
  - paymentIntentId
- Do NOT call webhook endpoint from frontend

---
