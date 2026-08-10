# OpenTrace API Documentation

> **API for Ask ADZA --- OpenTrace Agricultural Intelligence Platform**
>
> **Base URL:** `https://api.askadza.com`\
> **API Prefix:** `/api`\
> **Content Type:** `application/json`\
> **Authentication:** `Authorization: Bearer <token>`

------------------------------------------------------------------------

## 1. Overview

The OpenTrace API powers Ask ADZA, including authentication, user
profiles and settings, prompts, chats, subscriptions, usage-credit
tracking, and Stripe-based payments.

  --------------------------------------------------------------------------
  Property                            Value
  ----------------------------------- --------------------------------------
  Base URL                            `https://api.askadza.com`

  API Prefix                          `/api`

  Content Type                        `application/json`

  Auth Scheme                         `Authorization: Bearer <token>`

  Stripe Webhook                      `POST /api/payments/webhooks/stripe`

  Webhook Body                        Raw JSON body; verified using the
                                      `stripe-signature` header
  --------------------------------------------------------------------------

### Authentication

Protected endpoints require:

``` http
Authorization: Bearer <your-jwt-token>
```

The JWT returned by login must be supplied on protected requests.

------------------------------------------------------------------------

## 2. Common Response Codes

All public and protected routes return JSON.

  -----------------------------------------------------------------------
  Status                              Meaning
  ----------------------------------- -----------------------------------
  `400`                               Validation failure

  `401`                               Missing or invalid authentication
                                      token

  `402`                               Subscription inactive or payment
                                      required for paid-plan activation

  `403`                               Forbidden feature usage

  `404`                               Resource not found

  `500`                               Unexpected server error

  `429`                               Monthly usage-credit limit reached
  -----------------------------------------------------------------------

------------------------------------------------------------------------

## 3. Health & Root

### `GET /health`

**Access:** Public

Checks whether the API server is running.

**Success --- `200`**

``` json
{
  "status": "OK",
  "message": "Server is running"
}
```

### `GET /api`

**Access:** Public

Simple API welcome route.

**Success --- `200`**

``` json
{
  "message": "Welcome to OpenTrace API"
}
```

------------------------------------------------------------------------

# 4. Authentication APIs

## `POST /api/auth/signup`

**Access:** Public

Registers a new user and sends an email verification link.

### Request

``` json
{
  "email": "user@example.com",
  "password": "StrongPassword123",
  "name": "Jane Doe",
  "country": "Ghana"
}
```

### Country rules

-   `country` is required.
-   Country matching is case-insensitive.
-   The value is stored in canonical form.
-   For example, `usa` may be stored as `United States of America`.
-   The country is set once at signup and cannot subsequently be
    changed.

### Success --- `201`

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

------------------------------------------------------------------------

## `POST /api/auth/login`

**Access:** Public

Logs in a verified user and returns a JWT.

### Request

``` json
{
  "email": "user@example.com",
  "password": "StrongPassword123"
}
```

### Success --- `200`

``` json
{
  "success": true,
  "token": "jwt-token",
  "user": {
    "id": "clx...",
    "email": "user@example.com",
    "name": "Jane Doe",
    "country": "Kenya",
    "createdAt": "2026-04-10T08:00:00.000Z"
  },
  "message": "Login successful"
}
```

------------------------------------------------------------------------

## `POST /api/auth/google`

**Access:** Public

Signs a user in with Google.

One endpoint handles both new and existing Google users:

-   New Google accounts are registered.
-   Existing Google accounts are logged in.
-   If the email already belongs to an email/password account, the
    Google login is linked to it.
-   Google users do not receive a separate email-verification email
    because Google has already verified the email.

### Request

``` json
{
  "idToken": "<google-id-token>"
}
```

The token field may also be named `credential`, as used by Google
Identity Services. Both `idToken` and `credential` are accepted.

### Success --- `200`

``` json
{
  "success": true,
  "token": "jwt-token",
  "user": {
    "id": "clx...",
    "email": "user@example.com",
    "name": "Jane Doe",
    "country": null,
    "createdAt": "2026-04-10T08:00:00.000Z"
  },
  "profileComplete": false,
  "message": "Google sign-in successful"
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

------------------------------------------------------------------------

## `GET /api/auth/verify-email?token=<token>`

**Access:** Public

Verifies a user's email using the token contained in the email
verification link.

Frontend verification page:

`https://www.askadza.com/verify-email?token=<token>`

The frontend should read the token from the URL and call this endpoint.

### Success --- `200`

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

------------------------------------------------------------------------

## `POST /api/auth/resend-verification`

**Access:** Public

Sends another verification email for an unverified account.

### Request

``` json
{
  "email": "user@example.com"
}
```

### Success --- `200`

``` json
{
  "success": true,
  "message": "Verification email sent. Please check your inbox."
}
```

------------------------------------------------------------------------

## `POST /api/auth/logout`

**Access:** Protected

Invalidates the current JWT by adding it to the token blacklist.

### Header

``` http
Authorization: Bearer <token>
```

### Success --- `200`

``` json
{
  "success": true,
  "message": "Logged out successfully"
}
```

------------------------------------------------------------------------

## `POST /api/auth/forgot-password`

**Access:** Public

Requests a password reset email.

The response is intentionally generic so callers cannot determine
whether an email address exists.

### Request

``` json
{
  "email": "user@example.com"
}
```

### Success --- `200`

``` json
{
  "success": true,
  "message": "If the email exists, a password reset link has been sent."
}
```

### Errors

-   `400` --- Email is required.
-   `500` --- Server error during password-reset request.

------------------------------------------------------------------------

## `POST /api/auth/reset-password`

**Access:** Public

Resets a password using the one-time token from the password-reset
email.

The token expires after **1 hour**.

Frontend reset page:

`https://www.askadza.com/reset-password?token=<token>`

### Request

``` json
{
  "token": "reset-token-from-email",
  "newPassword": "NewStrongPassword123"
}
```

### Password requirements

-   Minimum 8 characters.
-   At least one uppercase letter.
-   At least one lowercase letter.
-   At least one number.

### Success --- `200`

``` json
{
  "success": true,
  "message": "Password has been reset successfully. You can now log in with your new password."
}
```

### Errors

-   `400` --- Reset token is required.
-   `400` --- New password is required.
-   `400` --- Invalid or expired reset link.
-   `400` --- Password validation failure.
-   `500` --- Server error during password reset.

------------------------------------------------------------------------

# 5. User APIs

## `GET /api/users/me`

**Access:** Protected

Returns the authenticated user's profile.

### Success --- `200`

``` json
{
  "id": "clx...",
  "email": "user@example.com",
  "name": "Jane Doe",
  "country": "Kenya"
}
```

------------------------------------------------------------------------

## `PUT /api/users/me`

**Access:** Protected

Updates the current user's profile.

All fields are optional, but supplied fields must pass validation.

### Request

``` json
{
  "name": "Jane Updated",
  "email": "updated@example.com",
  "password": "NewStrongPassword123"
}
```

### Success --- `200`

``` json
{
  "id": "clx...",
  "email": "updated@example.com",
  "name": "Jane Updated",
  "createdAt": "2026-04-10T08:00:00.000Z"
}
```

------------------------------------------------------------------------

## `DELETE /api/users/me`

**Access:** Protected

Deletes the current user account after identity re-confirmation.

### Email/password accounts

Send the current password:

``` json
{
  "password": "CurrentPassword123"
}
```

### Google-only accounts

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

## `PATCH /api/users/country`

**Access:** Protected

Sets the current user's country.

This is primarily used for Google users whose country is `null` after
sign-in and whose `profileComplete` value is `false`.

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

**Access:** Protected

Updates user settings by merging the supplied values with existing
settings.

### Request

``` json
{
  "theme": "dark",
  "notifications": false,
  "modelTemperature": 0.5,
  "exportFormat": "pdf"
}
```

### Validation rules

  Field                  Valid values
  ---------------------- ------------------------------------
  `theme`                `light`, `dark`
  `notifications`        Boolean
  `chatHistoryEnabled`   Boolean
  `language`             `en`, `es`, `fr`, `de`, `pt`, `zh`
  `modelTemperature`     Number between `0` and `1`
  `exportFormat`         `json`, `pdf`, `csv`

------------------------------------------------------------------------

# 6. Prompt APIs

## `GET /api/prompts`

**Access:** Protected

Returns extracted question-and-answer pairs from the authenticated
user's chats.

### Success --- `200`

``` json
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

------------------------------------------------------------------------

# 7. Chat APIs

## Perspectives

Valid perspective values:

-   `Government`
-   `NGOs`
-   `Agribusinesses`
-   `Farmers`

### Perspective rules

**Free and Integrated users** may choose any of the four perspectives.

**Single-perspective paid plans** may only query their own perspective.

### Usage-credit limits

  Plan                Usage credits / month
  ---------------- ------------------------
  Free                                    5
  Farmers                                50
  Government                            200
  NGOs                                  400
  Agribusinesses                        800
  Integrated         Unlimited --- fair use

Usage credits are **token-weighted**, not fixed message counts. Short
requests may allow more messages, while token-heavy requests may consume
the monthly allowance faster.

The frontend should use the returned usage percentages instead of
estimating remaining queries.

------------------------------------------------------------------------

## `GET /api/chats?includeArchived=false`

**Access:** Protected

Returns the authenticated user's chats.

### Query parameter

`includeArchived` is optional.

-   Default: `true`
-   Pass `false` to exclude archived chats.

### Success --- `200`

``` json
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

## `GET /api/chats/:id`

**Access:** Protected

Returns a specific chat and all its messages.

Message records include the category/perspective used.

### Success --- `200`

``` json
{
  "id": "chat_1",
  "title": "How is maize production changing?",
  "category": "Government",
  "messages": [
    {
      "id": "msg_1",
      "role": "user",
      "content": "How is maize production changing?",
      "category": "Government"
    },
    {
      "id": "msg_2",
      "role": "assistant",
      "content": "Production is changing due to...",
      "category": "Government"
    }
  ]
}
```

------------------------------------------------------------------------

## `POST /api/chats`

**Access:** Protected

Creates a new chat by sending the first user message and returning the
AI response.

### Requirements

The user must have:

-   An `active` or `past_due` subscription.
-   Remaining monthly usage credits.

### Request

``` json
{
  "message": "How is maize production changing?",
  "perspective": "Government"
}
```

### Success --- `201`

``` json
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
      "category": "Government"
    },
    {
      "id": "msg_2",
      "role": "assistant",
      "content": "...",
      "category": "Government"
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

The frontend receives percentage-based usage information. Raw input,
output, and total token counts are not exposed.

### Assistant citations

Assistant messages include a `metadata` object containing a `citations`
array for sources used in the answer.

The answer text can contain inline markers such as `[3]`, which
correspond to citation IDs.

Example:

``` json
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

Notes:

-   `metadata` is `null` on user messages.
-   `citations` may be an empty array.
-   A citation's `url` may be `null`.

------------------------------------------------------------------------

## `POST /api/chats/:id/messages`

**Access:** Protected

Adds a new message to an existing chat and returns the updated chat.

The response also includes the updated usage object.

The same subscription, perspective, and usage-credit rules apply as for
`POST /api/chats`.

### Request

``` json
{
  "message": "Can you summarize this by region?",
  "perspective": "Government"
}
```

### Perspective fallback

For Free and Integrated users, if `perspective` is omitted, the backend
continues using the most recent message category in that chat.

### Errors

-   `429` --- Monthly usage-credit limit reached. The response includes
    the usage object.
-   `403` --- A single-perspective paid user requested another
    perspective.

------------------------------------------------------------------------

## `PATCH /api/chats/:id`

**Access:** Protected

Updates a chat title.

### Request

``` json
{
  "title": "Regional maize production summary"
}
```

------------------------------------------------------------------------

## `POST /api/chats/:id/archive`

**Access:** Protected

Archives a chat.

------------------------------------------------------------------------

## `POST /api/chats/:id/unarchive`

**Access:** Protected

Restores an archived chat.

------------------------------------------------------------------------

## `POST /api/chats/:id/share`

**Access:** Protected

Generates a public share link for a chat.

### Success --- `200`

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

------------------------------------------------------------------------

## `DELETE /api/chats/:id`

**Access:** Protected

Deletes a chat and its messages.

------------------------------------------------------------------------

# 8. Subscription APIs

## `GET /api/subscriptions/plans?currency=KES`

**Access:** Public

Returns subscription plans, usage-credit limits, features, USD prices,
billing options, and optional approximate local-currency display prices.

### Currency parameter

`currency` is optional and defaults to `USD`.

Supported examples include:

-   `KES`
-   `NGN`
-   `UGX`
-   `TZS`
-   `GHS`
-   `ZAR`
-   `XOF`
-   `XAF`

Malformed values such as `KE` or `KENYA` return `400`.

A well-formed but unsupported currency returns USD prices with:

``` json
{
  "localPricing": {
    "available": false
  }
}
```

### Local pricing

Local currency values are **estimates for display only**.

Example:

``` json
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

Each `billingOptions` item also includes `localPrice` and
`localEquivalentMonthlyPrice`.

### Billing frequencies

  -----------------------------------------------------------------------
  Frequency                           Description
  ----------------------------------- -----------------------------------
  Monthly                             Standard monthly charge

  Quarterly                           3-month total with 10% discount

  Yearly                              10 months for 12 months of access,
                                      approximately 17% discount
  -----------------------------------------------------------------------

Usage credits reset monthly regardless of billing frequency.

### USD price matrix

  Plan               Monthly   Quarterly     Yearly
  ---------------- --------- ----------- ----------
  Farmers             \$2.99      \$8.07    \$29.90
  Government          \$9.99     \$26.97    \$99.90
  NGOs               \$14.99     \$40.47   \$149.90
  Agribusinesses     \$24.99     \$67.47   \$249.90
  Integrated         \$39.99    \$107.97   \$399.90

------------------------------------------------------------------------

## `POST /api/subscriptions/select`

**Access:** Protected

Selects a subscription plan and billing frequency.

-   Free activates immediately.
-   Paid plans create a pending subscription that must be paid.

### Request

``` json
{
  "planType": "Farmers",
  "billingFrequency": "quarterly"
}
```

### `billingFrequency`

Optional; defaults to `monthly`.

Valid values:

-   `monthly`
-   `quarterly`
-   `yearly`

------------------------------------------------------------------------

## `GET /api/subscriptions/current`

**Access:** Protected

Returns the current subscription, including plan details, billing
information, query count, usage-credit percentages, and `isActive`.

`isActive` is `true` for both `active` and `past_due` subscriptions.

The response includes:

-   `billingFrequency`
-   `price`
-   `monthlyPrice`
-   `billingOption`
-   `billingOptions`
-   `queriesPerMonth`
-   `queriesUsedThisMonth`
-   `monthResetDate`
-   `renewalDate`
-   `isActive`
-   `usage`

### Usage example

``` json
{
  "usageCreditsUsed": 1.366,
  "usageCreditsLimit": 5,
  "usageCreditsRemaining": 3.634,
  "usagePercent": 27,
  "remainingPercent": 73,
  "isUnlimited": false
}
```

------------------------------------------------------------------------

## `GET /api/subscriptions/is-active`

**Access:** Protected

Returns whether the user currently has chat access.

Returns `true` for `active` and `past_due` subscriptions.

------------------------------------------------------------------------

# 9. Payment APIs

Payments are handled through Stripe.

## `POST /api/payments/create-intent`

**Access:** Protected

Creates Stripe payment details for a pending paid subscription.

The user must first select a paid plan.

Free plans do not use this endpoint.

### Billing behavior

  Frequency   Stripe interval     Interval count
  ----------- ----------------- ----------------
  Monthly     month                            1
  Quarterly   month                            3
  Yearly      year                             1

### Success --- `200`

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

This is available as a fallback after client-side confirmation.

**Stripe webhooks are the source of truth for subscription activation.**

### Request

``` json
{
  "paymentIntentId": "pi_123"
}
```

------------------------------------------------------------------------

## `POST /api/payments/cancel`

**Access:** Protected

Cancels a subscription.

-   Active subscriptions cancel at the end of the current billing
    period.
-   `past_due` subscriptions cancel immediately.

### Success --- `200`

``` json
{
  "message": "Subscription scheduled to cancel...",
  "cancellation": {
    "cancelAtPeriodEnd": true,
    "expiresAt": "2026-05-10T08:00:00.000Z"
  }
}
```

For `past_due` cancellations:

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

### Possible outcomes

#### Immediate success

Returns status `updated` with new subscription details, billing
frequency, price, and renewal date.

#### Pending payment

Returns status `pending_payment` with:

-   `clientSecret`
-   `paymentIntentId`

The frontend must confirm the pending payment.

------------------------------------------------------------------------

## `POST /api/payments/webhooks/stripe`

**Access:** Public endpoint, verified using the `stripe-signature`
header.

This endpoint receives Stripe webhook events and updates local
subscription state.

It is called by Stripe, **not by the frontend**.

### Handled events

-   `payment_intent.succeeded`
-   `invoice.payment_succeeded`
-   `invoice.paid`
-   `invoice.payment_failed`
-   `customer.subscription.updated`
-   `customer.subscription.deleted`

------------------------------------------------------------------------

# 10. Authentication Header

All protected routes require:

``` http
Authorization: Bearer <your-jwt-token>
```

------------------------------------------------------------------------

# 11. Protected Routes Reference

  Method     Route
  ---------- --------------------------------
  `POST`     `/api/auth/logout`
  `GET`      `/api/users/me`
  `PUT`      `/api/users/me`
  `DELETE`   `/api/users/me`
  `PATCH`    `/api/users/country`
  `GET`      `/api/users/settings`
  `PUT`      `/api/users/settings`
  `GET`      `/api/prompts`
  `GET`      `/api/chats`
  `GET`      `/api/chats/:id`
  `POST`     `/api/chats`
  `POST`     `/api/chats/:id/messages`
  `PATCH`    `/api/chats/:id`
  `POST`     `/api/chats/:id/archive`
  `POST`     `/api/chats/:id/unarchive`
  `POST`     `/api/chats/:id/share`
  `POST`     `/api/chats/:id/unshare`
  `DELETE`   `/api/chats/:id`
  `POST`     `/api/subscriptions/select`
  `GET`      `/api/subscriptions/current`
  `GET`      `/api/subscriptions/is-active`
  `POST`     `/api/payments/create-intent`
  `POST`     `/api/payments/confirm`
  `POST`     `/api/payments/cancel`
  `POST`     `/api/payments/upgrade`

------------------------------------------------------------------------

# 12. Frontend Integration Notes

## Email verification

Users must verify their email before login-based flows can proceed.

Google users are considered verified by Google and do not require a
separate verification email.

------------------------------------------------------------------------

## Subscription plans

Use:

``` http
GET /api/subscriptions/plans?currency=<CODE>
```

to render:

-   Monthly pricing
-   Quarterly pricing
-   Yearly pricing
-   Usage-credit limits
-   Features
-   Optional local-currency estimates

The `price` field remains the monthly USD price for backward
compatibility.

Use `monthlyPrice` and `billingOptions` for the complete billing matrix.

### Local currency display

-   Display USD as the source price.
-   Display `localPrice` as an approximate convenience value when
    available.
-   If `localPricing.available` is `false`, show USD only.
-   If `localPrice` is `null`, show USD only.
-   Local prices are estimates and must not be used for payment.

Possible `localPricing.reason` values include:

-   `unsupported_currency`
-   `exchange_rate_unavailable`

------------------------------------------------------------------------

## Payment flow

The recommended paid-plan flow is:

1.  Call `POST /api/subscriptions/select`.
2.  Pass the selected `billingFrequency`.
3.  Call `POST /api/payments/create-intent`.
4.  Use the returned `clientSecret` with Stripe.js/custom payment UI.
5.  Allow Stripe webhooks to update the subscription state.
6.  Use `POST /api/payments/confirm` only as a fallback after
    client-side confirmation.

### Important

Stripe always charges the original **USD price**.

Never submit `localPrice` to payment endpoints.

Free plans activate immediately and do not require a payment intent.

Quarterly and yearly prices are charged as full-period USD totals, while
usage credits still reset monthly.

------------------------------------------------------------------------

## Chat access

A user must have:

-   An `active` or `past_due` subscription.
-   Remaining monthly usage credits.

### Perspective access

Free and Integrated subscribers can select:

-   Government
-   NGOs
-   Agribusinesses
-   Farmers

Single-perspective paid plans can query only their assigned perspective.

### Usage display

Use:

``` text
usage.usagePercent
usage.remainingPercent
```

for frontend usage indicators.

Do **not** expose or estimate raw token counts.

------------------------------------------------------------------------

## Perspective fallback

For Free and Integrated users, when sending a message to an existing
chat without a `perspective`, the backend uses the most recent message
category in that chat.

------------------------------------------------------------------------

## Upgrades

The frontend must handle both possible outcomes from:

``` http
POST /api/payments/upgrade
```

### Immediate update

``` text
status = updated
```

The subscription changes immediately.

### Pending payment

``` text
status = pending_payment
```

The response contains a `clientSecret` and `paymentIntentId`. The
frontend must complete payment confirmation.

`billingFrequency` can be included when changing between monthly,
quarterly, and yearly billing.

------------------------------------------------------------------------

## Cancellation

For active subscriptions:

-   Access continues until the current billing period ends.
-   Cancellation is scheduled for period end.

For `past_due` subscriptions:

-   Cancellation happens immediately.

------------------------------------------------------------------------

## Password reset

The frontend should:

1.  Call `POST /api/auth/forgot-password`.
2.  Send the user the password-reset email flow.
3.  Read the token from the reset link.
4.  Call `POST /api/auth/reset-password` with the token and new
    password.

Password-reset tokens expire after one hour.

------------------------------------------------------------------------

## Google sign-in and country completion

Google sign-in can return:

``` json
{
  "profileComplete": false,
  "user": {
    "country": null
  }
}
```

When this happens, the frontend must collect the user's country and
call:

``` http
PATCH /api/users/country
```

Protected API access remains gated by `COUNTRY_REQUIRED` until the
country is set.

------------------------------------------------------------------------

# 13. Implementation Summary

### Public endpoints

-   `GET /health`
-   `GET /api`
-   `POST /api/auth/signup`
-   `POST /api/auth/login`
-   `POST /api/auth/google`
-   `GET /api/auth/verify-email`
-   `POST /api/auth/resend-verification`
-   `POST /api/auth/forgot-password`
-   `POST /api/auth/reset-password`
-   `GET /api/chats/share/:shareToken`
-   `GET /api/subscriptions/plans`

### Protected endpoints

-   Authentication logout
-   User profile and country
-   User settings
-   Prompts
-   Chats
-   Subscription selection/current-status
-   Payment creation, confirmation, cancellation, and upgrades

### Stripe-only webhook

``` http
POST /api/payments/webhooks/stripe
```

This endpoint is intended for Stripe and must be protected through
Stripe signature verification rather than normal JWT authentication.

------------------------------------------------------------------------

## Key integration rules

1.  Always use the JWT in the `Authorization` header for protected
    endpoints.
2.  Require email verification for email/password accounts before login.
3.  Complete country selection for Google users whose `profileComplete`
    is `false`.
4.  Treat usage credits as token-weighted, not fixed message counts.
5.  Render usage indicators from `usagePercent` and `remainingPercent`.
6.  Use the subscription API as the source for current plan pricing.
7.  Display local currency prices as estimates only.
8.  Always send USD pricing to Stripe.
9.  Call `/api/subscriptions/select` before creating a payment intent.
10. Treat Stripe webhooks as the source of truth for paid subscription
    activation.
11. Handle both `updated` and `pending_payment` responses from
    subscription upgrades.
12. Keep monthly usage-credit resets independent of monthly, quarterly,
    or yearly billing.
13. Respect perspective restrictions for single-perspective paid plans.
14. Do not expose raw token counts to end users.
