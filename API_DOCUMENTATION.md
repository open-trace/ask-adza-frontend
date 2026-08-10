# OpenTrace API Documentation

## 1. Overview

| Property | Value |
|---|---|
| Base URL | `https://api.askadza.com` |
| API Prefix | `/api` |
| Content Type | `application/json` |
| Auth Scheme | `Authorization: Bearer <token>` |
| Stripe Webhook | `POST /api/payments/webhooks/stripe` using raw JSON body |

This document describes the backend APIs used by the Ask ADZA frontend.

## 1. Overview

## 2. Important Frontend Updates

### 2.1 Signup now requires country

`POST /api/auth/signup` now requires a `country` field in the request body.

The country must be a valid country name such as:

- `Ghana`
- `Kenya`
- `Nigeria`

Country matching is case-insensitive. The backend stores the country in canonical form. For example, `usa` may be stored as `United States of America`.

If `country` is missing or invalid, signup fails with `400`.

### 2.2 Usage limits are token-weighted

Chat usage is no longer based on a fixed number of queries only. Usage is now credit-based and token-weighted.

The frontend should display usage using the returned percentage fields:

- `usage.usagePercent`
- `usage.remainingPercent`

Do not display raw token counts.

### 2.3 Chat answers now include citations

Assistant messages may include citations inside `metadata.citations`.

The answer text can include inline citation markers such as `[3]`. These markers correspond to citation IDs in the citations array.

Each citation can include:

- `id`
- `kind`
- `text`
- `url`

Important frontend handling:

- `metadata` is `null` on user messages.
- `citations` can be empty.
- `url` can be `null`.
- If `url` exists, render the citation as a clickable source.
- If `url` is `null`, display the citation text without linking.

### 2.4 Local currency pricing

Plans should be requested with an optional currency code:

```http
GET /api/subscriptions/plans?currency=<CODE>
```

Examples:

```http
GET /api/subscriptions/plans?currency=NGN
GET /api/subscriptions/plans?currency=KES
GET /api/subscriptions/plans?currency=GHS
```

The backend keeps USD as the actual Stripe payment price. Local currency values are only approximate display values.

Important frontend handling:

- Stripe payments remain in USD.
- Use `localPrice` only for display.
- Never submit `localPrice` to payment endpoints.
- If `localPrice` is `null`, display USD only.
- If `localPricing.available` is `false`, display USD only.

---

## 3. Common Response Codes

All public and protected routes return JSON.

| Status Code | Description |
|---|---|
| `400` | Validation failures |
| `401` | Missing or invalid auth token |
| `402` | Subscription inactive or payment required for paid plan activation on chat routes |
| `403` | Forbidden feature usage |
| `404` | Resource not found |
| `429` | Monthly usage-credit limit reached |
| `500` | Unexpected server error |

  API Prefix                          `/api`

## 4. Health & Root

### 4.1 Check health

```http
GET /health
```

**Access:** Public

Checks whether the server is running.

#### Success response

``` json
{
  "status": "OK",
  "message": "Server is running"
}
```

---

### 4.2 API root

```http
GET /api
```

**Access:** Public

Simple API welcome route.

#### Success response

``` json
{
  "message": "Welcome to OpenTrace API"
}
```

---

## 5. Authentication APIs

### 5.1 Signup

```http
POST /api/auth/signup
```

**Access:** Public

Registers a new user and sends an email verification link.

#### Request body

``` json
{
  "email": "user@example.com",
  "password": "StrongPassword123",
  "name": "Jane Doe",
  "country": "Ghana"
}
```

#### Field notes

| Field | Required | Notes |
|---|---:|---|
| `email` | Yes | User email address |
| `password` | Yes | Strong password |
| `name` | Yes | User full name |
| `country` | Yes | Must be a valid country name |

`country` is required. It is set once at signup and cannot be changed afterwards.

#### Success response `201`

``` json
{
  "success": true,
  "message": "Registration successful! Check your email...",
  "user": {
    "id": "clx...",
    "email": "user@example.com",
    "name": "Jane Doe",
    "country": "Ghana",
    "emailVerified": false,
    "createdAt": "2026-04-10T08:00:00.000Z"
  }
}
```

#### Frontend action required

Add a country field to the signup form. A country dropdown is recommended.

Until this is added, old signup calls without `country` will fail with `400`.

---

### 5.2 Login

```http
POST /api/auth/login
```

**Access:** Public

Logs in a verified user and returns a JWT.

#### Request body

``` json
{
  "email": "user@example.com",
  "password": "StrongPassword123"
}
```

#### Success response `200`

``` json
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

### 5.3 Verify email

```http
GET /api/auth/verify-email?token=<token>
```

**Access:** Public

Verifies a user email using the token from the email verification link.

#### Frontend email-link page

``` json
{
  "idToken": "<google-id-token>"
}
```

The frontend should read the token from the page URL and call this backend endpoint.

#### Success response `200`

``` json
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

### Important

If `profileComplete` is `false`, the user has no country yet.

The frontend should:

1.  Send the user to a country-selection screen.
2.  Call `PATCH /api/users/country`.
3.  Only then continue into the application.

Until a country is set, protected routes return `403` with code
`COUNTRY_REQUIRED`.

### Errors

-   `400` --- Google ID token is required.
-   `401` --- Invalid or expired Google token, including an unverified
    Google email.

### 5.4 Resend verification email

```http
POST /api/auth/resend-verification
```

**Access:** Public

Sends a new verification email for an unverified account.

#### Request body

``` json
{
  "email": "user@example.com"
}
```

#### Success response `200`

``` json
{
  "success": true,
  "message": "Verification email sent. Please check your inbox."
}
```

------------------------------------------------------------------------

### 5.5 Logout

```http
POST /api/auth/logout
```

**Access:** Protected

Invalidates the current JWT by adding it to the token blacklist.

#### Headers

``` http
Authorization: Bearer <token>
```

#### Success response `200`

``` json
{
  "success": true,
  "message": "Logged out successfully"
}
```

------------------------------------------------------------------------

### 5.6 Forgot password

```http
POST /api/auth/forgot-password
```

The response is intentionally generic so callers cannot determine
whether an email address exists.

Requests a password reset email.

The response is intentionally generic so callers cannot determine whether an email exists.

#### Request body

``` json
{
  "email": "user@example.com"
}
```

#### Success response `200`

``` json
{
  "success": true,
  "message": "If the email exists, a password reset link has been sent."
}
```

#### Error responses

| Status | Meaning |
|---|---|
| `400` | Email is required |
| `500` | Server error during password reset request |

---

### 5.7 Reset password

```http
POST /api/auth/reset-password
```

**Access:** Public

Resets a user password using the one-time token from the reset email. Token expires after 1 hour.

#### Frontend email-link page

`https://www.askadza.com/reset-password?token=<token>`

#### Request body

``` json
{
  "token": "reset-token-from-email",
  "newPassword": "NewStrongPassword123"
}
```

#### Password requirements

-   Minimum 8 characters.
-   At least one uppercase letter.
-   At least one lowercase letter.
-   At least one number.

#### Success response `200`

``` json
{
  "success": true,
  "message": "Password has been reset successfully. You can now log in with your new password."
}
```

#### Error responses

| Status | Meaning |
|---|---|
| `400` | Reset token is required |
| `400` | New password is required |
| `400` | Invalid or expired reset link |
| `400` | Password validation failure |
| `500` | Server error during password reset |

---

## 6. User APIs

### 6.1 Get current user profile

```http
GET /api/users/me
```

**Access:** Protected

Returns the authenticated user's profile.

#### Success response `200`

``` json
{
  "id": "clx...",
  "email": "user@example.com",
  "name": "Jane Doe",
  "country": "Kenya"
}
```

------------------------------------------------------------------------

### 6.2 Update current user profile

```http
PUT /api/users/me
```

**Access:** Protected

Updates the current user's profile. All fields are optional, but any supplied field must pass validation.

#### Request body

``` json
{
  "name": "Jane Updated",
  "email": "updated@example.com",
  "password": "NewStrongPassword123"
}
```

#### Success response `200`

```json
{
  "id": "clx...",
  "email": "updated@example.com",
  "name": "Jane Updated",
  "createdAt": "2026-04-10T08:00:00.000Z"
}
```

---

### 6.3 Delete current user account

```http
DELETE /api/users/me
```

**Access:** Protected

Deletes the current user account after password confirmation.

#### Request body

``` json
{
  "password": "CurrentPassword123"
}
```

#### Success response `200`

Google-only users must provide a fresh Google ID token:

``` json
{
  "idToken": "<fresh-google-id-token>"
}
```

The frontend should re-trigger Google sign-in on the account-deletion
screen to obtain a fresh token.

The token must belong to the same Google account or deletion is refused.

At least one of `password` or `idToken` is required.

### Success --- `200`

``` json
{
  "message": "Account deleted successfully"
}
```

------------------------------------------------------------------------

### 6.4 Get user settings

```http
GET /api/users/settings
```

**Access:** Protected

Gets the current user's settings.

#### Default settings shape

The route remains available while the account is gated by
`COUNTRY_REQUIRED`.

### Request

``` json
{
  "country": "Kenya"
}
```

The endpoint accepts a country name or ISO code, case-insensitively, and
stores the canonical country name.

### Success --- `200`

``` json
{
  "success": true,
  "message": "Country set successfully",
  "user": {
    "id": "clx...",
    "email": "user@example.com",
    "name": "Jane Doe",
    "country": "Kenya",
    "createdAt": "2026-04-10T08:00:00.000Z"
  }
}
```

### Errors

-   `400` --- A valid country is required.
-   `400` --- Country is already set and cannot be changed.

------------------------------------------------------------------------

## `GET /api/users/settings`

**Access:** Protected

Returns the current user's settings.

### Default settings

``` json
{
  "theme": "light",
  "notifications": true,
  "chatHistoryEnabled": true,
  "language": "en",
  "modelTemperature": 0.7,
  "exportFormat": "json"
}
```

------------------------------------------------------------------------

## `PUT /api/users/settings`

### 6.5 Update user settings

```http
PUT /api/users/settings
```

**Access:** Protected

Updates user settings by merging supplied values with existing settings.

#### Request body example

``` json
{
  "theme": "dark",
  "notifications": false,
  "modelTemperature": 0.5,
  "exportFormat": "pdf"
}
```

#### Validation rules

| Field | Valid Values |
|---|---|
| `theme` | `light`, `dark` |
| `notifications` | Boolean |
| `chatHistoryEnabled` | Boolean |
| `language` | `en`, `es`, `fr`, `de`, `pt`, `zh` |
| `modelTemperature` | Number between `0` and `1` |
| `exportFormat` | `json`, `pdf`, `csv` |

**Free and Integrated users** may choose any of the four perspectives.

## 7. Prompt APIs

### 7.1 Get extracted prompts

```http
GET /api/prompts
```

**Access:** Protected

Returns extracted Q&A pairs from the authenticated user's chats.

#### Success response `200`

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

The frontend should use the returned usage percentages instead of
estimating remaining queries.

## 8. Chat APIs

### 8.1 Get chats

```http
GET /api/chats?includeArchived=false
```

**Access:** Protected

Returns the authenticated user's chats.

#### Query parameter

| Parameter | Required | Default | Description |
|---|---:|---|---|
| `includeArchived` | No | `true` | Pass `false` to exclude archived chats |

#### Success response `200`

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

------------------------------------------------------------------------

### 8.2 Get single chat

```http
GET /api/chats/:id
```

**Access:** Protected

Returns a specific chat and all of its messages. Message records include the category or perspective used.

#### Success response `200`

```json
{
  "id": "chat_1",
  "title": "How is maize production changing?",
  "category": "Government",
  "messages": [
    {
      "id": "msg_1",
      "role": "user",
      "content": "How is maize production changing?",
      "category": "Government",
      "metadata": null
    },
    {
      "id": "msg_2",
      "role": "assistant",
      "content": "Production is changing due to...",
      "category": "Government",
      "metadata": {
        "citations": [
          {
            "id": 3,
            "kind": "academic",
            "text": "Author (2023). Journal, DOI ...",
            "url": "https://doi.org/..."
          }
        ]
      }
    }
  ]
}
```

### Requirements

### 8.3 Create new chat

```http
POST /api/chats
```

**Access:** Protected

Creates a new chat by sending the first user message and returning the AI response.

#### Requirements

The user must have:

- An active or `past_due` subscription
- Remaining monthly usage credits

#### Perspective rules

- Free and Integrated users may choose `Government`, `NGOs`, `Agribusinesses`, or `Farmers`.
- Single-perspective paid plans may only query their own perspective.

#### Valid perspective values

- `Government`
- `NGOs`
- `Agribusinesses`
- `Farmers`

#### Usage credit limits by plan

| Plan | Usage Credits / Month |
|---|---:|
| Free | `5` |
| Farmers | `50` |
| Government | `200` |
| NGOs | `400` |
| Agribusinesses | `800` |
| Integrated | Unlimited, fair use |

Usage credits are token-weighted rather than fixed message counts. Short requests may allow more messages, while token-heavy requests may reach the monthly limit sooner.

The frontend should display the returned usage percentages instead of estimating remaining queries.

#### Request body

``` json
{
  "message": "How is maize production changing?",
  "perspective": "Government"
}
```

#### Success response `201`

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
      "content": "...",
      "category": "Government",
      "metadata": null
    },
    {
      "id": "msg_2",
      "role": "assistant",
      "content": "... [3]",
      "category": "Government",
      "metadata": {
        "citations": [
          {
            "id": 3,
            "kind": "academic",
            "text": "Author (2023). Journal, DOI ...",
            "url": "https://doi.org/..."
          }
        ]
      }
    }
  ],
  "usage": {
    "usageCreditsUsed": 1.366,
    "usageCreditsLimit": 5,
    "usageCreditsRemaining": 3.634,
    "usagePercent": 27,
    "remainingPercent": 73,
    "isUnlimited": false
  }
}
```

#### Usage display guidance

Use:

```js
usage.usagePercent
usage.remainingPercent
```

Do not expose raw input tokens, output tokens, or total token counts.

### Assistant citations

### 8.4 Assistant message citations

Each assistant message may include a `metadata` object containing a `citations` array.

#### Citation shape

```json
{
  "metadata": {
    "citations": [
      {
        "id": 3,
        "kind": "academic",
        "text": "Author (2023). Journal, DOI ...",
        "url": "https://doi.org/..."
      }
    ]
  }
}
```

#### Frontend rendering rules

- Match inline markers such as `[3]` in the answer text with `citation.id`.
- Render citation links if `url` exists.
- If `url` is `null`, display the citation text without a link.
- User messages may have `metadata: null`.
- Assistant messages may have `metadata.citations: []`.

------------------------------------------------------------------------

### 8.5 Add message to existing chat

```http
POST /api/chats/:id/messages
```

**Access:** Protected

Adds a new message to an existing chat and returns the updated chat. The response also includes the updated usage object.

The same subscription, perspective, and usage-credit rules apply.

#### Perspective fallback

For Free and Integrated users, if `perspective` is omitted, the backend uses the most recent message category in that chat.

#### Request body

``` json
{
  "message": "Can you summarize this by region?",
  "perspective": "Government"
}
```

#### Error responses

| Status | Meaning |
|---|---|
| `429` | Monthly usage-credit limit reached. Response includes the usage object. |
| `403` | Single-perspective paid user requested another perspective. |

------------------------------------------------------------------------

### 8.6 Update chat title

```http
PATCH /api/chats/:id
```

**Access:** Protected

Updates a chat title.

#### Request body

### Request

``` json
{
  "title": "Regional maize production summary"
}
```

------------------------------------------------------------------------

### 8.7 Archive chat

```http
POST /api/chats/:id/archive
```

**Access:** Protected

Archives a chat.

Archives a chat.

------------------------------------------------------------------------

## `POST /api/chats/:id/unarchive`

**Access:** Protected

### 8.8 Unarchive chat

```http
POST /api/chats/:id/unarchive
```

**Access:** Protected

Restores an archived chat.

## `POST /api/chats/:id/share`

### 8.9 Share chat

```http
POST /api/chats/:id/share
```

**Access:** Protected

Generates a public share link for a chat.

#### Success response `200`

``` json
{
  "message": "Chat shared successfully",
  "shareToken": "chat1234-abcd1234abcd1234",
  "shareLink": "https://api.askadza.com/api/chats/share/..."
}
```

------------------------------------------------------------------------

## `POST /api/chats/:id/unshare`

**Access:** Protected

Revokes the public share link for a chat.

------------------------------------------------------------------------

## `GET /api/chats/share/:shareToken`

**Access:** Public

Returns a shared chat without requiring authentication.

### 8.10 Unshare chat

```http
POST /api/chats/:id/unshare
```

**Access:** Protected

Revokes the public share link for a chat.

**Access:** Protected

### 8.11 Get shared chat

```http
GET /api/chats/share/:shareToken
```

**Access:** Public

Returns a shared chat without requiring authentication.

## `GET /api/subscriptions/plans?currency=KES`

### 8.12 Delete chat

```http
DELETE /api/chats/:id
```

**Access:** Protected

Deletes a chat and its messages.

### Currency parameter

## 9. Subscription APIs

### 9.1 Get subscription plans

```http
GET /api/subscriptions/plans?currency=KES
```

**Access:** Public

Returns all subscription plans, usage-credit limits, features, USD prices, billing options, and optional approximate local-currency display prices.

#### Currency query parameter

| Parameter | Required | Default | Description |
|---|---:|---|---|
| `currency` | No | `USD` | Three-letter currency code such as `KES`, `NGN`, `UGX`, `TZS`, `GHS`, `ZAR`, `XOF`, or `XAF` |

Malformed values such as `KE` or `KENYA` return `400`.

A well-formed but unsupported currency still returns USD prices with `localPricing.available` set to `false`.

#### Example response excerpt

```json
{
  "price": 2.99,
  "monthlyPrice": 2.99,
  "currency": "USD",
  "localPrice": {
    "amount": 386.56,
    "currency": "KES",
    "isEstimate": true
  },
  "localPricing": {
    "requestedCurrency": "KES",
    "available": true,
    "isEstimate": true,
    "reason": null
  },
  "exchangeRate": {
    "baseCurrency": "USD",
    "displayCurrency": "KES",
    "rate": 129.2848,
    "lastUpdatedAt": "Sun, 07 Jun 2026 00:00:01 +0000",
    "nextUpdateAt": "Mon, 08 Jun 2026 00:00:01 +0000"
  }
}
```

Each `billingOptions` item also includes:

- `localPrice`
- `localEquivalentMonthlyPrice`

These local values are estimates for display only.

#### Billing frequencies

| Frequency | Meaning |
|---|---|
| Monthly | Standard monthly charge |
| Quarterly | 3-month total with 10% discount |
| Yearly | 10 months for 12 months of access, about 17% discount |

Query counts and usage-credit totals reset monthly regardless of billing frequency.

#### Price matrix in USD

| Plan | Monthly | Quarterly | Yearly |
|---|---:|---:|---:|
| Farmers | `$2.99` | `$8.07` | `$29.90` |
| Government | `$9.99` | `$26.97` | `$99.90` |
| NGOs | `$14.99` | `$40.47` | `$149.90` |
| Agribusinesses | `$24.99` | `$67.47` | `$249.90` |
| Integrated | `$39.99` | `$107.97` | `$399.90` |

#### Frontend display rules

- Display the USD price as the actual Stripe charge price.
- Display `localPrice` as an approximate convenience value.
- When `localPricing.available` is `false` or `localPrice` is `null`, show USD only.
- `unsupported_currency` means no rate exists for the requested code.
- `exchange_rate_unavailable` means the exchange rate provider is temporarily unavailable.
- Stripe always charges the original USD price.
- Never submit `localPrice` to payment endpoints.

### Billing frequencies

### 9.2 Select subscription

```http
POST /api/subscriptions/select
```

**Access:** Protected

Selects a plan and billing frequency.

Free plans activate immediately. Paid plans create a pending subscription that must be paid.

#### Request body

``` json
{
  "planType": "Farmers",
  "billingFrequency": "quarterly"
}
```

#### Field notes

| Field | Required | Default | Valid Values |
|---|---:|---|---|
| `planType` | Yes | None | Plan name |
| `billingFrequency` | No | `monthly` | `monthly`, `quarterly`, `yearly` |

-   `monthly`
-   `quarterly`
-   `yearly`

### 9.3 Get current subscription

```http
GET /api/subscriptions/current
```

**Access:** Protected

Returns the current subscription with plan details, billing information, query count, usage-credit percentages, and an `isActive` flag.

`isActive` is `true` for both `active` and `past_due` subscriptions.

#### Response includes

- `billingFrequency`
- `price`
- `monthlyPrice`
- `billingOption`
- `billingOptions`
- `queriesPerMonth`
- `queriesUsedThisMonth`
- `monthResetDate`
- `renewalDate`
- `isActive`
- `usage`

#### Usage object example

```json
{
  "usageCreditsUsed": 1.366,
  "usageCreditsLimit": 5,
  "usageCreditsRemaining": 3.634,
  "usagePercent": 27,
  "remainingPercent": 73,
  "isUnlimited": false
}
```

The response includes:

### 9.4 Check active subscription

```http
GET /api/subscriptions/is-active
```

**Access:** Protected

Returns whether the user currently has chat access.

Returns `true` for active and `past_due` subscriptions.

---

## 10. Payment APIs

### 10.1 Create payment intent

```http
POST /api/payments/create-intent
```

**Access:** Protected

Creates Stripe payment details for a pending paid subscription.

The user must first select a paid plan. Free plans do not use this endpoint.

#### Billing behavior

| Billing Frequency | Stripe Interval | Interval Count |
|---|---|---:|
| Monthly | `month` | `1` |
| Quarterly | `month` | `3` |
| Yearly | `year` | `1` |

#### Success response `200`

``` json
{
  "message": "Payment intent created",
  "stripeCustomerId": "cus_123",
  "stripeSubscriptionId": "sub_123",
  "clientSecret": "pi_123_secret_abc",
  "paymentIntentId": "pi_123",
  "publishableKey": "pk_test_123"
}
```

------------------------------------------------------------------------

## `POST /api/payments/confirm`

**Access:** Protected

Confirms a Stripe payment and activates the local subscription.

### 10.2 Confirm payment

```http
POST /api/payments/confirm
```

**Access:** Protected

Confirms a Stripe payment and activates the local subscription.

This endpoint is available as a fallback after client-side confirmation, but Stripe webhooks are the source of truth.

#### Request body

### Request

``` json
{
  "paymentIntentId": "pi_123"
}
```

#### Frontend payment handling note

If Stripe webhook has already activated the subscription before frontend confirmation completes, the frontend should not show a false failed-payment state. After confirmation, re-check the current subscription status and treat an already-active subscription as success.

---

### 10.3 Cancel subscription

```http
POST /api/payments/cancel
```

**Access:** Protected

Cancels a subscription.

Active subscriptions cancel at period end. Past-due subscriptions cancel immediately.

#### Success response `200`

```json
{
  "message": "Subscription scheduled to cancel...",
  "cancellation": {
    "cancelAtPeriodEnd": true,
    "expiresAt": "2026-05-10T08:00:00.000Z"
  }
}
```

For past-due cancellations:

- `cancelAtPeriodEnd` is `false`
- `expiresAt` is immediate

### Success --- `200`

### 10.4 Upgrade subscription

```http
POST /api/payments/upgrade
```

**Access:** Protected

Changes the subscription plan and/or billing frequency using server-side pricing and Stripe proration.

Active subscriptions only.

#### Request body

-   `cancelAtPeriodEnd` is `false`.
-   `expiresAt` is immediate.

------------------------------------------------------------------------

## `POST /api/payments/upgrade`

**Access:** Protected

Changes the subscription plan and/or billing frequency using server-side
pricing and Stripe proration.

Only active subscriptions can be upgraded or changed using this
endpoint.

### Request

``` json
{
  "planType": "Farmers",
  "billingFrequency": "yearly"
}
```

#### Possible outcomes

##### Immediate success

```json
{
  "status": "updated"
}
```

This returns the new subscription details, billing frequency, price, and renewal date.

##### Pending payment

```json
{
  "status": "pending_payment",
  "clientSecret": "pi_123_secret_abc",
  "paymentIntentId": "pi_123"
}
```

The frontend should handle Stripe confirmation when payment is pending.

## `POST /api/payments/webhooks/stripe`

### 10.5 Stripe webhook

```http
POST /api/payments/webhooks/stripe
```

**Access:** Public, verified using `stripe-signature` header

Receives Stripe webhook events and updates local subscription state.

This route is called by Stripe, not the frontend.

#### Handled events

- `payment_intent.succeeded`
- `invoice.payment_succeeded`
- `invoice.paid`
- `invoice.payment_failed`
- `customer.subscription.updated`
- `customer.subscription.deleted`

All protected routes require:

## 11. Authentication Header

Use this header on all protected routes:

```http
Authorization: Bearer <your-jwt-token>
```

---

## 12. Protected Routes Reference

The following routes require a valid JWT token in the `Authorization` header.

| Method | Route |
|---|---|
| `POST` | `/api/auth/logout` |
| `GET` | `/api/users/me` |
| `PUT` | `/api/users/me` |
| `DELETE` | `/api/users/me` |
| `GET` | `/api/users/settings` |
| `PUT` | `/api/users/settings` |
| `GET` | `/api/prompts` |
| `GET` | `/api/chats` |
| `GET` | `/api/chats/:id` |
| `POST` | `/api/chats` |
| `POST` | `/api/chats/:id/messages` |
| `PATCH` | `/api/chats/:id` |
| `POST` | `/api/chats/:id/archive` |
| `POST` | `/api/chats/:id/unarchive` |
| `POST` | `/api/chats/:id/share` |
| `POST` | `/api/chats/:id/unshare` |
| `DELETE` | `/api/chats/:id` |
| `POST` | `/api/subscriptions/select` |
| `GET` | `/api/subscriptions/current` |
| `GET` | `/api/subscriptions/is-active` |
| `POST` | `/api/payments/create-intent` |
| `POST` | `/api/payments/confirm` |
| `POST` | `/api/payments/cancel` |
| `POST` | `/api/payments/upgrade` |

The `price` field remains the monthly USD price for backward
compatibility.

## 13. Frontend Integration Notes

### 13.1 Email verification

- Verify email before allowing login-based flows to proceed.
- The frontend verification page should extract the token from the URL and call `GET /api/auth/verify-email?token=<token>`.

---

### 13.2 Signup

- Add `country` to the signup form.
- Use a country dropdown instead of free text.
- Submit country as a valid country name, for example `Nigeria`, `Ghana`, or `Kenya`.
- Handle `400` errors for missing or invalid countries.
- Remember that existing signup calls without `country` will now break.

---

### 13.3 Subscription plans

Use:

```http
GET /api/subscriptions/plans?currency=<CODE>
```

Render monthly, quarterly, and yearly choices with optional local-currency estimates.

Frontend rules:

- `price` remains the monthly USD price for backward compatibility.
- `monthlyPrice` and `billingOptions` provide the full billing matrix.
- Display the USD price as the source Stripe price.
- Display `localPrice` as an approximate convenience value.
- When `localPricing.available` is `false` or `localPrice` is `null`, show the USD price only.
- Stripe always charges the original USD price.
- Never submit local price values to payment endpoints.

### Important

### 13.4 Payment flow

Recommended flow:

1. User selects plan and billing frequency.
2. Frontend calls `POST /api/subscriptions/select`.
3. If selected plan is free, subscription activates immediately.
4. If selected plan is paid, frontend calls `POST /api/payments/create-intent`.
5. Frontend confirms payment using Stripe.js and `clientSecret`.
6. Stripe webhook activates paid subscription.
7. Frontend may call `POST /api/payments/confirm` as a fallback.
8. Frontend should re-check `GET /api/subscriptions/current`.

Important notes:

- Quarterly and yearly prices are charged as full-period USD totals.
- Query counts and usage credits still reset monthly.
- Stripe webhooks are the source of truth.
- `/api/payments/confirm` can remain as a fallback.
- The frontend can use its own custom payment page with the backend `clientSecret` and Stripe.js.

## Chat access

### 13.5 Chat access

The user must have:

- An active or `past_due` subscription
- Remaining monthly usage credits

Frontend rules:

- Perspective override is available to Free and Integrated subscribers.
- Single-perspective paid plans can query only their own perspective.
- In existing chats for Free or Integrated users, if no perspective is sent, the backend continues with the most recent message category.
- Use `usage.usagePercent` and `usage.remainingPercent` for progress indicators.
- Do not display raw token counts.

---

### 13.6 Usage display

Use the returned usage object:

```json
{
  "usageCreditsUsed": 1.366,
  "usageCreditsLimit": 5,
  "usageCreditsRemaining": 3.634,
  "usagePercent": 27,
  "remainingPercent": 73,
  "isUnlimited": false
}
```

Recommended UI:

- Show `usagePercent` as the used percentage.
- Show `remainingPercent` as the remaining percentage.
- For unlimited plans, use `isUnlimited: true` to show an "Unlimited / Fair use" label.

Example labels:

```text
Usage: 27% used
Remaining: 73%
```

For Integrated:

```text
Usage: Unlimited, fair use
```

---

### 13.7 Assistant citations

When rendering assistant messages:

1. Display the answer content.
2. Detect inline markers such as `[3]`.
3. Match `[3]` to the item where `citation.id === 3`.
4. Render the citations below the answer or as clickable inline source links.
5. If `citation.url` is present, make it clickable.
6. If `citation.url` is `null`, show citation text only.

Example citation object:

```json
{
  "id": 3,
  "kind": "academic",
  "text": "Author (2023). Journal, DOI ...",
  "url": "https://doi.org/..."
}
```

Suggested UI label:

```text
Sources
[3] Author (2023). Journal, DOI ...
```

---

### 13.8 Upgrades

The frontend must handle two possible upgrade outcomes:

| Outcome | Frontend Action |
|---|---|
| `updated` | Show success and refresh current subscription |
| `pending_payment` | Confirm payment with Stripe using `clientSecret`, then refresh subscription |

`billingFrequency` can be included to switch monthly, quarterly, or yearly billing.

------------------------------------------------------------------------

### 13.9 Cancellation

- Access continues until the current billing period ends for active plans.
- Past-due subscriptions cancel immediately.

---

### 13.10 Password reset

Flow:

1. Call `POST /api/auth/forgot-password`.
2. User receives email link.
3. Frontend reset page reads token from URL.
4. Frontend submits token and new password to `POST /api/auth/reset-password`.

---

## 14. Recommended Frontend Task Checklist

### Critical

- [ ] Add `country` dropdown to signup form.
- [ ] Submit `country` with `POST /api/auth/signup`.
- [ ] Handle missing or invalid country `400` errors.
- [ ] Update chat UI to render assistant citations.
- [ ] Update usage UI to show percentages instead of query/token counts.
- [ ] Call `GET /api/subscriptions/plans?currency=<CODE>` for local pricing display.
- [ ] Ensure Stripe payments still use USD values only.

### Payment and subscription

- [ ] Confirm that monthly, quarterly, and yearly plan selection sends `billingFrequency`.
- [ ] Confirm `POST /api/subscriptions/select` is called before payment intent creation.
- [ ] Confirm `POST /api/payments/create-intent` is only called for paid plans.
- [ ] Confirm free plan activates without Stripe.
- [ ] Re-check current subscription after payment confirmation.
- [ ] Treat already-active webhook-confirmed subscriptions as successful.

### Chat and citations

- [ ] Handle `metadata: null` on user messages.
- [ ] Handle empty `metadata.citations`.
- [ ] Handle citation `url: null`.
- [ ] Render citation IDs to match inline markers like `[3]`.

### Usage

- [ ] Show `usage.usagePercent`.
- [ ] Show `usage.remainingPercent`.
- [ ] For unlimited plans, display fair-use/unlimited messaging.

---

## 15. Suggested Frontend Implementation Notes

### Country dropdown

Use a controlled dropdown with valid country names. At minimum, ensure countries needed for launch are available:

```js
const countries = [
  "Ghana",
  "Kenya",
  "Nigeria",
  "South Africa",
  "Uganda",
  "Tanzania"
];
```

If the product is expected to support more countries, use a complete country list library or a maintained static list.

---

### Local currency pricing display

Suggested pricing logic:

```js
function formatPlanPrice(plan) {
  const usd = `$${plan.price}`;

  if (!plan.localPrice || !plan.localPricing?.available) {
    return usd;
  }

  return `${usd} · approx. ${plan.localPrice.currency} ${plan.localPrice.amount}`;
}
```

Better UI example:

```text
$2.99 / month
Approx. NGN 4,500
Charged in USD
```

---

### Usage progress display

```js
function getUsageLabel(usage) {
  if (!usage) return null;

  if (usage.isUnlimited) {
    return "Unlimited, fair use";
  }

  return `${usage.usagePercent}% used · ${usage.remainingPercent}% remaining`;
}
```

---

### Citation rendering

```js
function getCitations(message) {
  return message.metadata?.citations || [];
}
```

When rendering:

```js
const citations = message.metadata?.citations || [];

if (citations.length > 0) {
  // render Sources section
}
```

---

## 16. Notes

- Frontend should not estimate usage credits manually.
- Frontend should rely on the `usage` object returned by chat and current subscription responses.
- Frontend should not display raw token counts.
- Frontend should not use local currency prices for Stripe payments.
- Frontend should treat USD as the actual billing currency.
- Webhooks remain the source of truth for Stripe payment success.
