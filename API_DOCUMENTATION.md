# OpenTrace API Documentation

Complete reference for the OpenTrace REST API.

Updated 10 October 2026

# 1. Overview

| Property | Value |
|---|---|
| Base URL | https://api.askadza.com |
| API Prefix | /api |
| Content Type | application/json |
| Auth Scheme | Authorization: Bearer <token> |
| Stripe Webhook | POST /api/payments/webhooks/stripe (raw JSON body) |

# 2. Common Response Codes

All public and protected routes return JSON. Standard error codes:

| Status Code | Description |
|---|---|
| 400 | Validation failures |
| 401 | Missing or invalid auth token |
| 402 | Subscription inactive or payment required for paid plan activation (chat routes) |
| 403 | Forbidden feature usage, or a profile gate. `COUNTRY_REQUIRED` and `ONBOARDING_REQUIRED` both arrive as 403 with a `code` field |
| 404 | Resource not found |
| 410 | Export download link has expired |
| 429 | Monthly usage-credit limit reached |
| 500 | Unexpected server error |
| 503 | Upstream service unavailable: feedback, or the payment provider during account deletion |

> **Read the code, not the message**
> A 403 can mean three different things. Branch on the code field: `COUNTRY_REQUIRED` sends the user to country selection, `ONBOARDING_REQUIRED` sends them to the onboarding form, and a 403 with no code is a genuine feature restriction.

# 3. Health & Root

### `GET /health`
**Access:** Public

Checks whether the server is running.

**Success response:**
```json
{
 "status": "OK",
 "message": "Server is running"
}
```

### `GET /api`
**Access:** Public

Simple API welcome route.

**Success response:**
```json
{
 "message": "Welcome to OpenTrace API"
}
```

# 4. Authentication APIs

### `POST /api/auth/signup`
**Access:** Public

Registers a new user and sends an email verification link.

**Request body:**
```json
{
 "email": "user@example.com",
 "password": "StrongPassword123",
 "name": "Jane Doe",
 "country": "Ghana"
}
```
**country is required.** It must be a valid country name (for example Ghana, Kenya, Nigeria). Matching is case-insensitive and the value is stored in canonical form (for example "usa" becomes "United States of America"). A missing or unrecognized country returns 400. country is set once at signup and cannot be changed afterwards.

**Success response (201):**
```json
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

### `POST /api/auth/login`
**Access:** Public

Logs in a verified user and returns a JWT token.

**Request body:**
```json
{
 "email": "user@example.com",
 "password": "StrongPassword123"
}
```

**Success response (200):**
```json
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

### `POST /api/auth/google`
**Access:** Public

Signs a user in with Google. One endpoint handles both cases: if the Google account is new it registers the user, otherwise it logs them in. If the email already belongs to an email/password account, the Google login is linked to it. Google users are not sent a verification email (Google has already verified the email).

**Request body:**
```json
{
 "idToken": "<google-id-token>"
}
```
The token field may be named `idToken` or `credential` (Google Identity Services returns it as credential). Either is accepted.

**Success response (200):**
```json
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
> **Important**
> If `profileComplete` is false, the user has no country yet. Send them to a country-selection screen and call `PATCH /api/users/country` before entering the app. Until a country is set, all protected routes return 403 with code `COUNTRY_REQUIRED`. Once the country is set, the onboarding gate may still apply. See Onboarding in section 12.

**Errors:**
* 400 – Google ID token is required.
* 401 – Invalid or expired Google token (also returned if the Google email is not verified).

### `GET /api/auth/verify-email?token=<token>`
**Access:** Public

Verifies a user email using the token from the email link.

**Frontend email-link page:**
https://www.askadza.com/verify-email?token=<token>
*Frontend should read the token from that page URL and call this endpoint so the backend can complete verification.*

**Success response (200):**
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

### `GET /api/auth/verify-email-change?token=<token>`
**Access:** Public

Completes a change of sign-in address using the token sent to the new address. Also accepted as POST with `{ "token": "..." }` in the body.

**Frontend email-link page:** https://askadza.com/verify-email-change?token=<token>. The frontend should read the token from that page URL and call this endpoint.

**Success response (200):**
```json
{
 "success": true,
 "message": "Your email address has been updated. Please sign in with your new address.",
 "user": { "id": "clx...", "email": "updated@example.com", "name": "Jane Doe" }
}
```

After a successful change the old address no longer signs in. Sign the user out and send them to the login page.

**Errors:** 400, Confirmation token is required. 400, Invalid or expired confirmation link. 400, Confirmation link has expired. Please request the change again. 400, That email address is already in use.

### `POST /api/auth/resend-verification`
**Access:** Public

Sends a new verification email for an unverified account.

**Request body:**
```json
{
 "email": "user@example.com"
}
```

**Success response (200):**
```json
{
 "success": true,
 "message": "Verification email sent. Please check your inbox."
}
```

### `POST /api/auth/logout`
**Access:** Protected, reachable while gated

Invalidates the current JWT by adding it to the token blacklist.

**Headers:**
Authorization: Bearer <token>

**Success response (200):**
```json
{
 "success": true,
 "message": "Logged out successfully"
}
```

### `POST /api/auth/forgot-password`
**Access:** Public

Requests a password reset email. Response is intentionally generic so callers cannot determine whether an email exists.

**Request body:**
```json
{
 "email": "user@example.com"
}
```

**Success response (200):**
```json
{
 "success": true,
 "message": "If the email exists, a password reset link has been sent."
}
```

**Error responses:**
* 400 – Email is required
* 500 – Server error during password reset request

### `POST /api/auth/reset-password`
**Access:** Public

Resets a user password using the one-time token from the reset email. Token expires after 1 hour.

**Frontend email-link page:**
https://www.askadza.com/reset-password?token=<token>

**Request body:**
```json
{
 "token": "reset-token-from-email",
 "newPassword": "NewStrongPassword123"
}
```

**Password requirements:**
Minimum 8 characters, at least one uppercase, one lowercase, and one number.

**Success response (200):**
```json
{
 "success": true,
 "message": "Password has been reset successfully. You can now log in with your new password."
}
```

**Error responses:**
* 400 – Reset token is required
* 400 – New password is required
* 400 – Invalid or expired reset link
* 400 – Password validation failure
* 500 – Server error during password reset

# 5. User APIs

### `GET /api/users/me`
**Access:** Protected, reachable while gated

Returns the authenticated user's profile, including the onboarding fields.

**Success response (200):**
```json
{
 "id": "clx...",
 "email": "user@example.com",
 "name": "Jane Doe",
 "country": "Kenya",
 "organization": "Green Valley Cooperative",
 "profession": "Cooperative Leader",
 "intendedUsage": "Tracking maize prices for our members",
 "termsAcceptedAt": "2026-08-24T09:14:22.031Z",
 "acknowledgements": {
  "privacyPolicy": true,
  "termsOfUse": true,
  "knowledgeCentre": true
 }
}
```

> **Deciding whether to show the onboarding form**
> `termsAcceptedAt` is `null` until onboarding is completed and holds a timestamp afterwards. It is the single field to check. `organization` is null when the user left it blank, which is allowed.

### `POST /api/users/onboarding`
**Access:** Protected, reachable while gated

Completes the onboarding form shown after a plan is selected. Name, email and country are captured at registration and are read-only on that form, so they are not accepted here.

**Request body:**
```json
{
 "role": "Cooperative Leader",
 "organization": "Green Valley Cooperative",
 "intendedUsage": "Tracking maize prices for our members",
 "acknowledgements": {
  "privacyPolicy": true,
  "termsOfUse": true,
  "knowledgeCentre": true
 }
}
```

**Field Rules:**
| Field | Required | Rules |
|---|---|---|
| `role` | Yes | Must be one of the values listed below. Also accepted as `profession`. Capitalisation and spacing are forgiving, spelling is not. |
| `intendedUsage` | Yes | 10 to 2000 characters. |
| `organization` | No | Up to 191 characters. Omit it, or send `null` or an empty string, to leave it unset. |
| `acknowledgements` | Yes | An object with all three keys set to boolean `true`. The string `"true"` is rejected. |

**Accepted Role Values:**
- Farmer
- Cooperative Leader
- Extension Agent
- Policy Analyst
- Government Official
- NGO / Development Practitioner
- Researcher / Academic
- Agribusiness Professional
- Financial / Investment Analyst
- Consultant
- Student
- Journalist / Media Professional
- Technology / Data Professional
- Other

**Acknowledgement Keys:**
| Key | Checkbox on the form |
|---|---|
| `privacyPolicy` | I've read and agree to the Privacy Policy. |
| `termsOfUse` | I've read and agree to the Terms of Use. |
| `knowledgeCentre` | I've reviewed the Knowledge Centre and understand Ask ADZA outputs include confidence indicators and are not professional advice. |

**Success response (200):**
```json
{
 "success": true,
 "message": "Onboarding completed successfully",
 "user": {
  "id": "clx...",
  "email": "user@example.com",
  "name": "Jane Doe",
  "country": "Kenya",
  "organization": "Green Valley Cooperative",
  "profession": "Cooperative Leader",
  "intendedUsage": "Tracking maize prices for our members",
  "termsAcceptedAt": "2026-08-24T09:14:22.031Z",
  "acknowledgements": {
   "privacyPolicy": true,
   "termsOfUse": true,
   "knowledgeCentre": true
  }
 }
}
```

**Unticked Boxes (400):**
When acknowledgements are missing, the response names them so the exact checkboxes can be highlighted:
```json
{
 "error": "All required acknowledgements must be accepted",
 "missing": ["knowledgeCentre"]
}
```

**Other Errors:**
* 400 - A valid role / profession is required
* 400 - Intended usage is required
* 400 - Please describe your intended usage in at least 10 characters
* 400 - Intended usage must be 2000 characters or fewer
* 400 - Organization must be 191 characters or fewer
* 401 - Missing or invalid token
* 404 - User not found

> **Safe to resubmit**
> Calling this twice is not an error. A retry after a timeout, or a double-clicked submit button, updates the fields and returns 200. The original `termsAcceptedAt` is kept rather than moved forward.

### `PUT /api/users/me`
**Access:** Protected, requires completed onboarding

Updates the current user's profile. All fields are optional, but any supplied field must pass validation. Use this for later edits from a settings screen, not for onboarding itself.

**Request body:**
```json
{
 "name": "Jane Updated",
 "email": "updated@example.com",
 "password": "NewStrongPassword123",
 "organization": "Green Valley Cooperative",
 "role": "Agribusiness Professional",
 "intendedUsage": "Monitoring regional price trends"
}
```

The onboarding fields follow the same rules as on the onboarding endpoint. Sending `organization` as `null` or an empty string clears it.

**Success response (200):**
```json
{
 "id": "clx...",
 "email": "updated@example.com",
 "name": "Jane Updated",
 "country": "Kenya",
 "organization": "Green Valley Cooperative",
 "profession": "Agribusiness Professional",
 "intendedUsage": "Monitoring regional price trends",
 "createdAt": "2026-04-10T08:00:00.000Z"
}
```

**Changing the email address:**
A new email address is not applied immediately. It is held aside and a confirmation link is sent to it, so an account cannot be moved to an address its owner does not control. The current address receives a warning at the same time, and the link expires in 24 hours.

When email differs from the current address, the response carries the saved profile plus three extra fields. `email` still shows the address in use.
```json
{
 "id": "clx...",
 "email": "jane@example.com",
 "name": "Jane Updated",
 "emailChangePending": true,
 "pendingEmail": "updated@example.com",
 "message": "Confirmation sent to updated@example.com. Your address changes once you confirm it from that inbox."
}
```

Show message rather than treating the address as changed, and keep displaying email until the confirmation link is clicked. The new address is confirmed through `GET /api/auth/verify-email-change`.

**Rejected email change (400):**
The other profile fields are still saved, and the error text says so, so it can be displayed as it is. Reasons: the address is not valid, it is already the address the account already uses, or another account uses it.
```json
{
 "id": "clx...",
 "email": "jane@example.com",
 "name": "Jane Updated",
 "error": "Your other changes were saved, but the email address could not be changed: that email address is already in use."
}
```

> **Not editable here**
> `termsAcceptedAt` and `acknowledgements` are a record of what the user accepted and cannot be changed through this endpoint. `country` remains set-once. `email` can be requested here but only takes effect once confirmed from the new address.

### `DELETE /api/users/me`
**Access:** Protected, reachable while gated

Deletes the current user account after identity re-confirmation. Email/password accounts confirm with their password; Google-only accounts confirm with a fresh Google ID token instead. At least one of password or idToken is required.

**Request body:**
```json
{
 "password": "CurrentPassword123"
}
```
Google-only accounts (no password) send a fresh Google ID token instead: `{ "idToken": "<fresh-google-id-token>" }`. The frontend should re-trigger Google sign-in on the delete screen to obtain it. The token must belong to the same Google account, or deletion is refused.

**Success response (200):**
```json
{
 "message": "Account deleted successfully"
}
```

**Failure response (503):**
Returned when the subscription could not be cancelled with Stripe. The account is not deleted and billing is still active. Keep the user signed in and show the error message.
```json
{
 "error": "We could not cancel your subscription with our payment provider, so your account has not been deleted and your subscription is still active. Please try again in a few minutes, or contact support."
}
```

### `PATCH /api/users/country`
**Access:** Protected, reachable while gated

Sets the current user's country. Used mainly by Google users whose country is null right after sign-in (profileComplete = false). Country is set once and cannot be changed afterwards. This route is reachable even while the account is gated by COUNTRY_REQUIRED.

**Headers:**
Authorization: Bearer <token>

**Request body:**
```json
{
 "country": "Kenya"
}
```
Accepts a country name or ISO code (case-insensitive; stored in canonical form, e.g. "usa" becomes "United States of America").

**Success response (200):**
```json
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
**Errors:**
* 400 – A valid country is required.
* 400 – Country is already set and cannot be changed.

### `GET /api/users/settings`
**Access:** Protected, reachable while gated

Gets the current user's settings.

**Default settings shape:**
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

### `PUT /api/users/settings`
**Access:** Protected, reachable while gated

Updates user settings by merging supplied values with existing settings. Reachable before onboarding so the theme toggle works on the onboarding page.

**Request body example:**
```json
{
 "theme": "dark",
 "notifications": false,
 "modelTemperature": 0.5,
 "exportFormat": "pdf"
}
```

**Validation rules:**

| Field | Valid Values |
|---|---|
| theme | light, dark |
| notifications | boolean |
| chatHistoryEnabled | boolean |
| language | en, es, fr, de, pt, zh |
| modelTemperature | number between 0 and 1 |
| exportFormat | json, pdf, csv |

# 6. Prompt APIs

### `GET /api/prompts`
**Access:** Protected

Returns extracted Q&A pairs from the authenticated user's chats.

**Success response (200):**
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

# 7. Chat APIs

### `GET /api/chats?includeArchived=false`
**Access:** Protected

Returns the authenticated user's chats.

**Query parameter:**
`includeArchived` (optional, defaults to true; pass false to exclude archived chats)

**Success response (200):**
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

### `GET /api/chats/:id`
**Access:** Protected

Returns a specific chat and all of its messages. Message records include the category/perspective used.

**Success response (200):**
```json
{
 "id": "chat_1",
 "title": "How is maize production changing?",
 "category": "Government",
 "messages": [
 { "id": "msg_1", "role": "user", "content": "How is maize production changing?", "category": "Government" },
 { "id": "msg_2", "role": "assistant", "content": "Production is changing due to...", "category": "Government" }
 ]
}
```

### `POST /api/chats`
**Access:** Protected

Creates a new chat by sending the first user message and returning the AI response.

*Requirement: User must have an active or past_due subscription and remaining monthly usage credits.*

**Perspective Rules**
* Free and Integrated users may choose Government, NGOs, Agribusinesses, or Farmers.
* Single-perspective paid plans may only query their own perspective.

**Valid Perspective Values**
* Government
* NGOs
* Agribusinesses
* Farmers

**Usage Credit Limits by Plan**

| Plan | Usage Credits / Month |
|---|---|
| Free | 5 |
| Farmers | 50 |
| Government | 200 |
| NGOs | 400 |
| Agribusinesses | 800 |
| Integrated | Unlimited (fair use) |

*Usage credits are token-weighted rather than fixed message counts. Short requests may allow more messages, while token-heavy requests may reach the monthly limit sooner. The frontend should display the returned usage percentages instead of estimating remaining queries.*

**Request body:**
```json
{
 "message": "How is maize production changing?",
 "perspective": "Government"
}
```

**Success response (201):**
```json
{
 "id": "chat_1",
 "title": "How is maize production changing?",
 "category": "Government",
 "userId": "clx...",
 "createdAt": "2026-04-10T08:00:00.000Z",
 "messages": [
 { "id": "msg_1", "role": "user", "content": "...", "category": "Government" },
 { "id": "msg_2", "role": "assistant", "content": "...", "category": "Government" }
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
*The frontend receives percentage-based usage data. Raw input, output, and total token counts are not exposed.*

**Assistant message citations.** Each assistant message includes a `metadata` object containing a `citations` array of the sources used for the answer. The answer text references them with inline markers such as `[3]` that match each citation's `id`, so the frontend can render them as clickable sources. `metadata` is null on user messages, `citations` may be an empty array, and a citation's `url` may be null. Each citation has the shape:
```json
"metadata": {
 "citations": [
 { "id": 3, "kind": "academic", "text": "Author (2023). Journal, DOI ...", "url": "https://doi.org/..." }
 ]
}
```

**Answer confidence.**
Every assistant message also carries an `acf` object describing how much evidence supports the answer. `band` is one of `very_strong`, `strong`, `moderate`, `limited`, `low`, `no_evidence`, and `score` runs from 0 to 100. Use `band_label` and `explanation` for display.
```json
"acf": {
 "band": "strong",
 "band_label": "Strong confidence",
 "score": 78,
 "explanation": "Multiple independent sources agree on the trend."
}
```

**Downloadable exports.**
Agribusinesses and Integrated answers may include an `artifacts` array when the user asked for an export such as a CSV, chart, DOCX or PDF. It is an empty array on every other plan and whenever no export was requested. Artifacts deliberately contain no file URL: download them through the endpoint in this section instead.
```json
"artifacts": [
 {
 "id": "art_7f3a",
 "kind": "csv",
 "filename": "kenya-maize-prices.csv",
 "mime_type": "text/csv",
 "summary": "Monthly maize prices, Kenya, 2020-2025",
 "citation_ids": [1],
 "byte_size": 20480
 }
]
```
`kind` is one of `csv`, `chart`, `docx`, `pdf` or `html`. `citation_ids` point back to the citations the export was built from. Any other fields inside metadata are internal and can be ignored.

### `POST /api/chats/:id/messages`
**Access:** Protected

Adds a new message to an existing chat and returns the updated chat. The response also includes the updated usage object. The same subscription, perspective, and usage-credit rules apply.

**Perspective fallback:**
For Free and Integrated users, if `perspective` is omitted, the backend uses the most recent message category in that chat.

**Request body:**
```json
{
 "message": "Can you summarize this by region?",
 "perspective": "Government"
}
```

**Error responses:**
* 429 - Monthly usage-credit limit reached; response includes the `usage` object
* 403 – Single-perspective paid user requested another perspective

### `PATCH /api/chats/:id`
**Access:** Protected

Updates a chat title.

**Request body:**
```json
{
 "title": "Regional maize production summary"
}
```

### `POST /api/chats/:id/archive`
**Access:** Protected

Archives a chat.

### `POST /api/chats/:id/unarchive`
**Access:** Protected

Restores an archived chat.

### `POST /api/chats/:id/share`
**Access:** Protected

Generates a public share link for a chat.

**Success response (200):**
```json
{
 "message": "Chat shared successfully",
 "shareToken": "chat1234-abcd1234abcd1234",
 "shareLink": "https://api.askadza.com/api/chats/share/..."
}
```

### `POST /api/chats/:id/unshare`
**Access:** Protected

Revokes the public share link for a chat.

### `GET /api/chats/share/:shareToken`
**Access:** Public

Returns a shared chat without requiring authentication.

*Messages in a shared chat expose only citations and acf inside metadata. Artifacts and feedback are removed, so the public view must not offer downloads or rating.*

### `DELETE /api/chats/:id`
**Access:** Protected

Deletes a chat and its messages.

### `POST /api/chats/messages/:messageId/feedback`
**Access:** Protected

Records a thumbs up or thumbs down on an AI answer.

**Request body:**
```json
{
 "score": 1,
 "comment": "Optional note, maximum 500 characters"
}
```
`score` must be exactly 1 (thumbs up) or 0 (thumbs down). `comment` is optional.

**Success response (200):**
```json
{
 "message": "Feedback recorded",
 "feedback": {
 "score": 1,
 "comment": null,
 "submittedAt": "2026-08-17T09:20:00.000Z"
 }
}
```
The rating is stored on the message and returned as `metadata.feedback` whenever the chat is loaded, so the UI can show which thumb is already selected. The key is absent until the user has voted. Submitting again replaces the previous vote.

**Error responses:**
* 400 - Score must be 1 or 0
* 400 - Comment longer than 500 characters
* 400 - This answer cannot be rated (user messages, and answers created before this feature was released)
* 404 - Message not found
* 503 - Feedback service temporarily unavailable; safe to retry

### `GET /api/chats/messages/:messageId/artifacts/:artifactId/download`
**Access:** Protected

Downloads an export attached to an AI answer. Responds with a 302 redirect to the file, so pointing a link or the browser at this URL is enough.

Build the URL from the message id and the artifact id, both of which are already in the chat response:
`/api/chats/messages/msg_2/artifacts/art_7f3a/download`

**Error responses:**
* 404 - Artifact not found
* 410 - The download has expired; ask for the export again to generate a new one

# 8. Subscription APIs

### `GET /api/subscriptions/plans?currency=KES`
**Access:** Public

Returns all subscription plans, usage-credit limits, features, USD prices, billing options, and optional approximate local-currency display prices.

**Currency Query Parameter**
* `currency` is optional and defaults to USD.
* Use a three-letter currency code such as KES, NGN, UGX, TZS, GHS, ZAR, XOF, or XAF.
* Malformed values such as KE or KENYA return 400.
* A well-formed but unsupported currency still returns USD prices with `localPricing.available` set to false.

**Farmers plan response excerpt:**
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
Each `billingOptions` item also includes `localPrice` and `localEquivalentMonthlyPrice`. These local values are estimates for display only.

**Billing Frequencies**
* Monthly – standard monthly charge
* Quarterly – 3-month total with 10% discount
* Yearly – 10 months for 12 months of access (~17% discount)

*Query counts and usage-credit totals reset monthly regardless of billing frequency.*

**Price Matrix (USD)**

| Plan | Monthly | Quarterly | Yearly |
|---|---|---|---|
| Farmers | $2.99 | $8.07 | $29.90 |
| Government | $9.99 | $26.97 | $99.90 |
| NGOs | $14.99 | $40.47 | $149.90 |
| Agribusinesses | $24.99 | $67.47 | $249.90 |
| Integrated | $39.99 | $107.97 | $399.90 |

### `POST /api/subscriptions/select`
**Access:** Protected, reachable while gated

Selects a plan and billing frequency. Free activates immediately; paid plans create a pending subscription that must be paid.

**Request body:**
```json
{
 "planType": "Farmers",
 "billingFrequency": "quarterly"
}
```
`billingFrequency` is optional (defaults to monthly). Valid values: `monthly`, `quarterly`, `yearly`.

Use this endpoint only when the user has no subscription or a pending one. If the user already has an active subscription, including Free, it returns 400 and the plan change must go through `POST /api/payments/upgrade`. A `past_due` subscription also returns 400.

> **Activate Free Plan**
> The Activate Free Plan button calls this endpoint with `planType: "Free"`. Free activates immediately and never needs a payment intent.

### `GET /api/subscriptions/current`
**Access:** Protected, reachable while gated

Returns the current subscription with plan details, billing information, query count, usage-credit percentages, and an `isActive` flag (true for active and past_due).

**Response includes:**
`billingFrequency`, `price`, `monthlyPrice`, `billingOption`, `billingOptions`, `queriesPerMonth`, `queriesUsedThisMonth`, `monthResetDate`, `renewalDate`, `isActive`, and `usage`.

**usage object example:**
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

After a plan downgrade, `usageCreditsUsed` can exceed `usageCreditsLimit` because usage carries over to the new plan. `usageCreditsRemaining` and `usagePercent` are capped; cap the displayed used value as well.

On the Free plan, `renewalDate` is null and `expiryDate` refers to the previous paid subscription. Do not display it as an expiry date.

### `GET /api/subscriptions/is-active`
**Access:** Protected, reachable while gated

Returns whether the user currently has chat access. True for `active` and `past_due` subscriptions.

# 9. Payment APIs

### `POST /api/payments/create-intent`
**Access:** Protected, reachable while gated

Creates Stripe payment details for a pending paid subscription. User must first select a paid plan. Free does not use this endpoint.

**Billing Behavior**
* Monthly: interval month, interval_count 1
* Quarterly: interval month, interval_count 3
* Yearly: interval year, interval_count 1

**Success response (200):**
```json
{
 "message": "Payment intent created",
 "status": "requires_payment",
 "requiresPayment": true,
 "stripeCustomerId": "cus_123",
 "stripeSubscriptionId": "sub_123",
 "clientSecret": "pi_123_secret_abc",
 "paymentIntentId": "pi_123",
 "publishableKey": "pk_test_123"
}
```

**Alternative response (200) - no payment required:**
When the user holds enough Stripe account credit to cover the invoice, Stripe settles it immediately and returns no clientSecret. Check requiresPayment before initialising Stripe.js.
```json
{
 "message": "Subscription activated from your existing Stripe balance",
 "status": "activated",
 "requiresPayment": false,
 "stripeCustomerId": "cus_123",
 "stripeSubscriptionId": "sub_123",
 "subscription": { ... },
 "publishableKey": "pk_test_123"
}
```

### `POST /api/payments/confirm`
**Access:** Protected, reachable while gated

Confirms a Stripe payment and activates the local subscription. Available as a fallback after client-side confirmation, but Stripe webhooks are the source of truth.

**Request body:**
```json
{
 "paymentIntentId": "pi_123"
}
```

### `POST /api/payments/cancel`
**Access:** Protected

Cancels a subscription. Active subscriptions cancel at period end; past_due subscriptions cancel immediately.
When the cancellation takes effect the account reverts to the Free plan and stays active; it is not left in a cancelled state. Refetch `GET /api/subscriptions/current` rather than assuming the resulting state.

**Success response (200):**
```json
{
 "message": "Subscription scheduled to cancel...",
 "cancellation": {
 "cancelAtPeriodEnd": true,
 "expiresAt": "2026-05-10T08:00:00.000Z"
 }
}
```
*For `past_due` cancellations: `cancelAtPeriodEnd` is false and `expiresAt` is immediate.*

### `POST /api/payments/upgrade`
**Access:** Protected, reachable while gated

Changes the subscription plan and/or billing frequency using server-side pricing and Stripe proration. Active subscriptions only.
Free is not a valid target. Sending planType Free returns 400; use `POST /api/payments/cancel` instead.

**Request body:**
```json
{
 "planType": "Farmers",
 "billingFrequency": "yearly"
}
```

**Two possible outcomes:**
* Immediate success: status "updated" with new subscription details, billingFrequency, price, and renewalDate.
* Pending payment: status "pending_payment" with clientSecret and paymentIntentId for frontend confirmation.

**Unpaid earlier attempts:**
If the user started an upgrade and never paid, calling this endpoint again returns `pending_payment` with the card form for that same attempt rather than changing the plan. Choosing a different plan abandons the unpaid attempt and starts a fresh payment. The plan changes only once Stripe confirms payment, so repeated calls can never produce an unpaid plan change.

### `POST /api/payments/webhooks/stripe`
**Access:** Public (verified via stripe-signature header)

Receives Stripe webhook events and updates local subscription state. Called by Stripe, not the frontend.

**Handled Events**
* `payment_intent.succeeded`
* `invoice.payment_succeeded`
* `invoice.paid`
* `invoice.payment_failed`
* `customer.subscription.updated`
* `customer.subscription.deleted`
* `payment_method.attached`

# 10. Authentication Header

Use this header on all protected routes:
`Authorization: Bearer <your-jwt-token>`

**Optional request header:**
`x-device-id: <random id generated once per browser>`
The backend emails the account owner when their account is signed in to from a device it has not seen before. Without this header it can only identify a device by the description the browser gives of itself, which cannot tell two users of the same browser apart. Generate a random id once, keep it in `localStorage`, and send it on every request including the login request. The value is stored only as a hash. If storage is unavailable, omit the header.

# 11. Protected Routes Reference

These routes require a valid JWT token in the Authorization header. The last column shows which are reachable before onboarding is completed; the rest return 403 `ONBOARDING_REQUIRED`.

| Method | Route | Before onboarding |
|---|---|---|
| POST | /api/auth/logout | Open |
| GET | /api/users/me | Open |
| POST | /api/users/onboarding | Open |
| PATCH | /api/users/country | Open |
| PUT | /api/users/me | Blocked |
| DELETE | /api/users/me | Open |
| GET | /api/users/settings | Open |
| PUT | /api/users/settings | Open |
| GET | /api/prompts | Blocked |
| GET | /api/chats | Blocked |
| GET | /api/chats/:id | Blocked |
| POST | /api/chats | Blocked |
| POST | /api/chats/:id/messages | Blocked |
| PATCH | /api/chats/:id | Blocked |
| POST | /api/chats/:id/archive | Blocked |
| POST | /api/chats/:id/unarchive | Blocked |
| POST | /api/chats/:id/share | Blocked |
| POST | /api/chats/:id/unshare | Blocked |
| DELETE | /api/chats/:id | Blocked |
| POST | /api/chats/messages/:messageId/feedback | Blocked |
| GET | /api/chats/messages/:messageId/artifacts/:artifactId/download | Blocked |
| POST | /api/subscriptions/select | Open |
| GET | /api/subscriptions/current | Open |
| GET | /api/subscriptions/is-active | Open |
| POST | /api/payments/create-intent | Open |
| POST | /api/payments/confirm | Open |
| POST | /api/payments/upgrade | Open |
| POST | /api/payments/cancel | Blocked |

# 12. Notes for Frontend Integration

**Onboarding**
* After a plan is chosen, show the onboarding form and submit it to `POST /api/users/onboarding`.
* Until it is completed, protected routes return 403 with code: `"ONBOARDING_REQUIRED"`. Catch that code and redirect to the onboarding page, the same way `COUNTRY_REQUIRED` is handled.
* Choosing and paying for a plan stays reachable before onboarding, so the order of plan selection and onboarding does not matter. Section 11 lists exactly which routes are open.
* `termsAcceptedAt` on `GET /api/users/me` is the field that says whether onboarding is done. It is null until then.
* Name, email and country are read-only on the form. The onboarding endpoint does not accept them, so a user cannot change a verified email through it.
* All three acknowledgements must be sent as boolean `true`. A 400 response may include a `missing` array naming the unticked boxes.
* On a chat route, a user who has not onboarded gets 403 `ONBOARDING_REQUIRED` before any 402 subscription check.

**Email Verification**
* Verify email before allowing login-based flows to proceed.

**Subscription Plans**
* Use `GET /api/subscriptions/plans?currency=<CODE>` to render monthly, quarterly, and yearly choices with optional local-currency estimates.
* The `price` field remains the monthly price for backward compatibility; `monthlyPrice` and `billingOptions` provide the full billing matrix.
* Display the USD price as the source price and `localPrice` as an approximate convenience value.
* When `localPricing.available` is false or `localPrice` is null, show the USD price only.
* For `localPricing.reason`, `unsupported_currency` means no rate exists for the code; `exchange_rate_unavailable` means the provider is temporarily unavailable.
* Stripe always charges the original USD price. Never submit `localPrice` to payment endpoints.

**Payment Flow**
* Call `/api/subscriptions/select` before `/api/payments/create-intent`.
* Use `/api/subscriptions/select` only for users with no subscription or a pending one. Active users, including those on Free, must use `/api/payments/upgrade`.
* Pass the selected `billingFrequency` when the user chooses monthly, quarterly, or yearly.
* Free returns an active subscription immediately and does not require payment intent creation.
* `create-intent` can return `requiresPayment` false with no `clientSecret` when account credit covers the invoice. Skip the card step and show the plan as active.
* Quarterly and yearly prices are charged as full-period USD totals. Query counts and usage credits still reset monthly.
* Stripe webhooks should activate paid subscriptions automatically. `/api/payments/confirm` can remain as a fallback.
* The frontend can use its own custom payment page with the backend clientSecret and Stripe.js.

**Chat Access**
* User must have an active or past_due subscription and remaining monthly usage credits.
* Perspective override is available to Free and Integrated subscribers.
* Use `usage.usagePercent` and `usage.remainingPercent` for the frontend progress indicator. Do not display raw token counts.
* Single-perspective paid plans can query only their own perspective.
* In existing chats for Free/Integrated users, if no perspective is sent, the backend continues with the most recent message category.
* Render `metadata.acf` as a confidence indicator on each answer; `band` gives the level and `explanation` the reason.
* Show download buttons only when `metadata.artifacts` is not empty, and always link to the download endpoint. Artifact objects contain no URL of their own.
* A 410 from the download endpoint means the export expired; prompt the user to request it again.
* Use `metadata.feedback` to show which thumb is selected when a chat is reopened.

**Upgrades**
* Be prepared to handle either immediate success or `pending_payment` with clientSecret and paymentIntentId.
* Treat `clientSecret` as the only signal that a payment step is required; an upgrade from Free can also complete immediately.
* Do not offer Free in the plan switcher. It is rejected with 400; cancelling is how a user returns to Free.
* `billingFrequency` can be included to switch monthly, quarterly, or yearly billing.
* Once the payment step appears, disable or hide the Update Plan button so the only way forward is confirming the payment.
* Calling upgrade again before paying returns `pending_payment` again with the same card form. It is not an error and does not change the plan.

**Cancellation**
* Access continues until the current billing period ends for active plans.
* The account reverts to Free automatically when the period ends and remains active.
* Past-due subscriptions cancel immediately.

**Password Reset**
* Call `/api/auth/forgot-password` first, then submit the email token and new password to `/api/auth/reset-password`.

**Email Changes**
* A new email address is not applied until it is confirmed from that address. Handle `emailChangePending` and `pendingEmail` on `PUT /api/users/me`.
* Add a page at `/verify-email-change` that reads the token from its own URL and calls `GET /api/auth/verify-email-change`.
* On success, sign the user out and send them to the login page, since the sign-in address has changed.

**Security Notifications**
* The backend emails the account owner automatically when a payment method is added, the plan changes, a subscription is cancelled or ends, the password or email address changes, the account is signed in to from a new device, or the account is deleted. No frontend action is required.
