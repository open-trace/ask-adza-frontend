# OpenTrace / Ask ADZA API Documentation

## Overview

| Property | Value |
|-----------|---------|
| Base URL | https://api.askadza.com |
| API Prefix | /api |
| Content Type | application/json |
| Authentication | Authorization: Bearer <token> |
| Stripe Webhook | POST /api/payments/webhooks/stripe |

---

# Common Response Codes

| Status Code | Description |
|------------|-------------|
| 400 | Validation failure |
| 401 | Missing or invalid authentication token |
| 402 | Subscription inactive or payment required |
| 403 | Forbidden feature usage |
| 404 | Resource not found |
| 429 | Query limit exceeded |
| 500 | Internal server error |

---

# Health & Root Endpoints

## Health Check

### GET /health

**Access:** Public

Checks whether the API server is running.

### Response

```json
{
  "status": "OK",
  "message": "Server is running"
}
```

---

## API Root

### GET /api

**Access:** Public

### Response

```json
{
  "message": "Welcome to OpenTrace API"
}
```

---

# Authentication APIs

## Register User

### POST /api/auth/signup

**Access:** Public

Registers a new user and sends an email verification link.

### Request

```json
{
  "email": "user@example.com",
  "password": "StrongPassword123",
  "name": "Jane Doe"
}
```

### Response (201)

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

## Login

### POST /api/auth/login

**Access:** Public

Logs in a verified user and returns a JWT token.

### Request

```json
{
  "email": "user@example.com",
  "password": "StrongPassword123"
}
```

### Response (200)

```json
{
  "success": true,
  "token": "jwt-token",
  "message": "Login successful",
  "user": {
    "id": "clx...",
    "email": "user@example.com",
    "name": "Jane Doe"
  }
}
```

---

## Verify Email

### GET /api/auth/verify-email?token=<token>

**Access:** Public

Frontend verification page:

```text
https://www.askadza.com/verify-email?token=<token>
```

The frontend should read the token and call the API endpoint.

### Response

```json
{
  "success": true,
  "message": "Email verified successfully! You can now log in."
}
```

---

## Resend Verification Email

### POST /api/auth/resend-verification

**Access:** Public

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

## Logout

### POST /api/auth/logout

**Access:** Protected

Invalidates the current JWT token.

### Headers

```http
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

# Password Reset

## Request Password Reset

### POST /api/auth/forgot-password

**Access:** Public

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

## Reset Password

### POST /api/auth/reset-password

**Access:** Public

Frontend reset page:

```text
https://www.askadza.com/reset-password?token=<token>
```

### Request

```json
{
  "token": "reset-token-from-email",
  "newPassword": "NewStrongPassword123"
}
```

### Password Requirements

- Minimum 8 characters
- At least one uppercase letter
- At least one lowercase letter
- At least one number

### Response

```json
{
  "success": true,
  "message": "Password has been reset successfully."
}
```

---

# User APIs

## Get Current User

### GET /api/users/me

**Access:** Protected

### Response

```json
{
  "id": "clx...",
  "email": "user@example.com",
  "name": "Jane Doe"
}
```

---

## Update Current User

### PUT /api/users/me

**Access:** Protected

### Request

```json
{
  "name": "Jane Updated",
  "email": "updated@example.com",
  "password": "NewStrongPassword123"
}
```

---

## Delete Current User

### DELETE /api/users/me

**Access:** Protected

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

# User Settings

## Get User Settings

### GET /api/users/settings

### Default Response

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

## Update User Settings

### PUT /api/users/settings

### Example

```json
{
  "theme": "dark",
  "notifications": false,
  "modelTemperature": 0.5,
  "exportFormat": "pdf"
}
```

### Valid Values

| Setting | Values |
|----------|---------|
| theme | light, dark |
| notifications | boolean |
| chatHistoryEnabled | boolean |
| language | en, es, fr, de, pt, zh |
| modelTemperature | 0 – 1 |
| exportFormat | json, pdf, csv |

---

# Prompt APIs

## Get Prompt History

### GET /api/prompts

Returns extracted Q&A pairs from chats.

---

# Chat APIs

## Get Chats

### GET /api/chats

Query Parameter:

```text
includeArchived=false
```

---

## Get Single Chat

### GET /api/chats/:id

Returns a chat and all messages.

---

## Create Chat

### POST /api/chats

### Request

```json
{
  "message": "How is maize production changing?",
  "perspective": "Government"
}
```

---

## Valid Perspectives

- Government
- NGOs
- Agribusinesses
- Farmers

---

## Perspective Rules

### Free & Integrated Plans

Can choose:

- Government
- NGOs
- Agribusinesses
- Farmers

### Single Perspective Plans

Can only query their assigned perspective.

---

## Query Limits

| Plan | Queries / Month |
|--------|--------|
| Free | 5 |
| Farmers | 50 |
| Government | 200 |
| NGOs | 400 |
| Agribusinesses | 800 |
| Integrated | Unlimited (Fair Use) |

---

## Add Message To Existing Chat

### POST /api/chats/:id/messages

### Request

```json
{
  "message": "Can you summarize this by region?",
  "perspective": "Government"
}
```

### Errors

| Status | Description |
|----------|----------|
| 429 | Monthly query limit reached |
| 403 | Invalid perspective |

---

## Rename Chat

### PATCH /api/chats/:id

```json
{
  "title": "Regional maize production summary"
}
```

---

## Archive Chat

### POST /api/chats/:id/archive

---

## Unarchive Chat

### POST /api/chats/:id/unarchive

---

## Share Chat

### POST /api/chats/:id/share

### Response

```json
{
  "message": "Chat shared successfully",
  "shareToken": "chat1234",
  "shareLink": "https://api.askadza.com/api/chats/share/..."
}
```

---

## Unshare Chat

### POST /api/chats/:id/unshare

---

## Public Shared Chat

### GET /api/chats/share/:shareToken

Public endpoint.

---

## Delete Chat

### DELETE /api/chats/:id

---

# Subscription APIs

## Get Plans

### GET /api/subscriptions/plans

Returns:

- Plans
- Features
- Monthly pricing
- Quarterly pricing
- Yearly pricing
- Query limits
- Billing options

---

## Billing Frequencies

| Frequency | Description |
|------------|------------|
| Monthly | Standard monthly billing |
| Quarterly | 10% discount |
| Yearly | Pay 10 months, get 12 months |

---

## Pricing Matrix (USD)

| Plan | Monthly | Quarterly | Yearly |
|--------|--------|--------|--------|
| Farmers | $2.99 | $8.07 | $29.90 |
| Government | $9.99 | $26.97 | $99.90 |
| NGOs | $14.99 | $40.47 | $149.90 |
| Agribusinesses | $24.99 | $67.47 | $249.90 |
| Integrated | $39.99 | $107.97 | $399.90 |

---

## Select Plan

### POST /api/subscriptions/select

### Request

```json
{
  "planType": "Farmers",
  "billingFrequency": "quarterly"
}
```

### Valid Billing Frequencies

- monthly
- quarterly
- yearly

Free plans activate immediately.

---

## Current Subscription

### GET /api/subscriptions/current

Returns:

- plan
- price
- billingFrequency
- queriesUsedThisMonth
- queriesPerMonth
- renewalDate
- monthResetDate
- isActive

---

## Subscription Status

### GET /api/subscriptions/is-active

Returns whether the user currently has chat access.

---

# Payment APIs

## Create Payment Intent

### POST /api/payments/create-intent

Creates Stripe payment details.

### Response

```json
{
  "message": "Payment intent created",
  "stripeCustomerId": "cus_123",
  "stripeSubscriptionId": "sub_123",
  "clientSecret": "pi_secret",
  "paymentIntentId": "pi_123",
  "publishableKey": "pk_test"
}
```

---

## Confirm Payment

### POST /api/payments/confirm

```json
{
  "paymentIntentId": "pi_123"
}
```

---

## Cancel Subscription

### POST /api/payments/cancel

Returns cancellation information.

---

## Upgrade Subscription

### POST /api/payments/upgrade

```json
{
  "planType": "Farmers",
  "billingFrequency": "yearly"
}
```

Possible responses:

- updated
- pending_payment

---

# Stripe Webhook

### POST /api/payments/webhooks/stripe

Handled by Stripe.

Events:

- payment_intent.succeeded
- invoice.payment_succeeded
- invoice.paid
- invoice.payment_failed
- customer.subscription.updated
- customer.subscription.deleted

---

# Authentication Header

All protected routes require:

```http
Authorization: Bearer <jwt-token>
```

---

# Frontend Integration Notes

## Email Verification

- Verify email before allowing login-based workflows.

---

## Pricing Page

Use:

```http
GET /api/subscriptions/plans
```

Render:

- Monthly pricing
- Quarterly pricing
- Yearly pricing
- Query limits
- Features

---

## Subscription Flow

1. User selects plan
2. Call:

```http
POST /api/subscriptions/select
```

3. If Free:

Activate immediately.

4. If Paid:

Call:

```http
POST /api/payments/create-intent
```

5. Confirm payment via Stripe.

---

## Chat Access Rules

User must have:

- Active subscription OR
- Past_due subscription

AND

- Available monthly queries.

---

## Upgrade Flow

Frontend must handle:

### Immediate Upgrade

```json
{
  "status": "updated"
}
```

### Payment Required

```json
{
  "status": "pending_payment",
  "clientSecret": "...",
  "paymentIntentId": "..."
}
```

---

## Cancellation

Active subscriptions remain usable until the current billing period ends.

Past-due subscriptions terminate immediately.

---

## Password Reset Flow

1. Call:

```http
POST /api/auth/forgot-password
```

2. User receives email link.

3. Submit token and new password:

```http
POST /api/auth/reset-password
```

---

# Enterprise Solution

Enterprise onboarding is handled outside the standard subscription checkout flow.

Enterprise users should be directed to:

```text
contact@opentrace.africa
```

or

```text
https://www.askadza.com/enterprise
```

for institutional partnerships and custom deployments.
