# OpenTrace API Documentation

## Overview

| Property | Value |
|---|---|
| Base URL | https://api.askadza.com |
| API Prefix | /api |
| Content Type | application/json |
| Auth Scheme | Authorization: Bearer <token> |
| Stripe Webhook | POST /api/payments/webhooks/stripe |

---

## Common Response Notes

- Public and protected routes return JSON.
- `400` — Validation failures
- `401` — Missing or invalid auth token
- `402` — Subscription required (chat routes)
- `403` — Forbidden feature usage
- `404` — Resource not found
- `500` — Unexpected server error

---

# Health & Root APIs

## GET /health

### Access
Public

### Description
Checks whether the server is running.

### Success Response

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

### Description
Simple API welcome route.

### Success Response

```json
{
  "message": "Welcome to OpenTrace API"
}
```

---

# Authentication APIs

## POST /api/auth/signup

### Access
Public

### Description
Registers a new user and sends an email verification link.

### Request Body

```json
{
  "email": "user@example.com",
  "password": "StrongPassword123",
  "name": "Jane Doe"
}
```

### Success Response (201)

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
Logs in a verified user and returns a JWT token.

### Request Body

```json
{
  "email": "user@example.com",
  "password": "StrongPassword123"
}
```

### Success Response (200)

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

### Description
Verifies a user email using the token from the email link.

### Success Response (200)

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

### Description
Sends a new verification email for an unverified account.

### Request Body

```json
{
  "email": "user@example.com"
}
```

### Success Response (200)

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

### Description
Invalidates the current JWT by adding it to the token blacklist.

### Headers

```txt
Authorization: Bearer <token>
```

### Success Response (200)

```json
{
  "success": true,
  "message": "Logged out successfully"
}
```

---

# User APIs

## GET /api/users/me

### Access
Protected

### Description
Returns the authenticated user’s profile.

### Success Response (200)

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

### Description
Updates the current user’s profile.

### Request Body

```json
{
  "name": "Jane Updated",
  "email": "updated@example.com",
  "password": "NewStrongPassword123"
}
```

### Success Response (200)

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

### Description
Deletes the current user account after password confirmation.

### Request Body

```json
{
  "password": "CurrentPassword123"
}
```

### Success Response (200)

```json
{
  "message": "Account deleted successfully"
}
```

---

## GET /api/users/settings

### Access
Protected

### Description
Gets the current user settings.

### Default Settings Shape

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

### Access
Protected

### Description
Updates user settings.

### Request Body Example

```json
{
  "theme": "dark",
  "notifications": false,
  "modelTemperature": 0.5,
  "exportFormat": "pdf"
}
```

### Validation Rules

| Field | Valid Values |
|---|---|
| theme | light, dark |
| notifications | boolean |
| chatHistoryEnabled | boolean |
| language | en, es, fr, de, pt, zh |
| modelTemperature | number between 0 and 1 |
| exportFormat | json, pdf, csv |

---

# Prompt APIs

## GET /api/prompts

### Access
Protected

### Description
Returns extracted Q&A pairs from authenticated user chats.

### Success Response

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

## GET /api/chats?includeArchived=false

### Access
Protected

### Description
Returns authenticated user chats.

### Query Parameter

| Parameter | Description |
|---|---|
| includeArchived | Optional. Defaults to true |

### Success Response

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

### Access
Protected

### Description
Returns a specific chat and all messages.

### Success Response

```json
{
  "id": "chat_1",
  "title": "How is maize production changing?",
  "category": "Government",
  "messages": [
    {
      "id": "msg_1",
      "role": "user",
      "content": "How is maize production changing?"
    },
    {
      "id": "msg_2",
      "role": "assistant",
      "content": "Production is changing due to..."
    }
  ]
}
```

---

## POST /api/chats

### Access
Protected

### Description
Creates a new chat and returns AI response.

### Notes

- User must have an active subscription.
- Perspective override is only available to Integrated plan users.

### Valid Perspective Values

- Government
- NGOs
- Agribusinesses
- Farmers
- Integrated

### Request Body

```json
{
  "message": "How is maize production changing?",
  "perspective": "Government"
}
```

### Success Response

```json
{
  "id": "chat_1",
  "title": "How is maize production changing?",
  "category": "Government",
  "userId": "clx...",
  "createdAt": "2026-04-10T08:00:00.000Z",
  "messages": [
    {
      "id": "msg_1",
      "role": "user",
      "content": "..."
    },
    {
      "id": "msg_2",
      "role": "assistant",
      "content": "..."
    }
  ]
}
```

---

## POST /api/chats/:id/messages

### Access
Protected

### Description
Adds a new message to an existing chat.

### Request Body

```json
{
  "message": "Can you summarize this by region?",
  "perspective": "Government"
}
```

---

## PATCH /api/chats/:id

### Access
Protected

### Description
Updates chat title.

### Request Body

```json
{
  "title": "Regional maize production summary"
}
```

---

## POST /api/chats/:id/archive

### Access
Protected

### Description
Archives a chat.

---

## POST /api/chats/:id/unarchive

### Access
Protected

### Description
Restores an archived chat.

---

## POST /api/chats/:id/share

### Access
Protected

### Description
Generates a public share link.

### Success Response

```json
{
  "message": "Chat shared successfully",
  "shareToken": "chat1234-abcd1234abcd1234",
  "shareLink": "https://api.askadza.com/api/chats/share/..."
}
```

---

## POST /api/chats/:id/unshare

### Access
Protected

### Description
Revokes a public share link.

---

## GET /api/chats/share/:shareToken

### Access
Public

### Description
Returns a shared chat without authentication.

---

## DELETE /api/chats/:id

### Access
Protected

### Description
Deletes a chat and its messages.

---

# Subscription APIs

> DO NOT IMPLEMENT YET

## GET /api/subscriptions/plans

Returns available subscription plans.

---

## POST /api/subscriptions/select

Selects a subscription plan.

---

## GET /api/subscriptions/current

Returns current subscription.

---

## GET /api/subscriptions/is-active

Checks whether user subscription is active.

---

# Payment APIs

> DO NOT IMPLEMENT YET

## POST /api/payments/create-intent

Creates Stripe payment intent.

---

## POST /api/payments/confirm

Confirms Stripe payment.

---

## POST /api/payments/cancel

Cancels subscription renewal.

---

## POST /api/payments/upgrade

Upgrades subscription plan.

---

## POST /api/payments/webhooks/stripe

Stripe webhook endpoint.

---

# Authentication Header

Use this header for all protected routes:

```txt
Authorization: Bearer <your-jwt-token>
```

---

# Frontend Integration Notes

- Verify email before allowing login flows.
- Call `/api/subscriptions/select` before `/api/payments/create-intent`.
- Chat access requires active subscription.
- Perspective override only works for Integrated subscribers.
- Handle both immediate success and pending payment upgrade flows.
- Cancellation remains active until billing period ends.

---

# Base API URL

```txt
https://api.askadza.com
```
