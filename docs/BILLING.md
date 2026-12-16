# Billing design (Google Play Billing)

Status in v4.0: **the structure is built, but no purchase can happen.** Buy and Restore buttons stay disabled, and calling them anyway throws an error and changes nothing. Tests check this.

## Why two things are missing

1. **The Play Store app.** Google Play Billing is only reachable from an app installed from Google Play. In a packaged web app (a Trusted Web Activity, which is what tools like instApped produce), Chrome exposes it through the Digital Goods API and the Payment Request API with the method `https://play.google.com/billing`. A website opened in a browser can't use it.
2. **A verification server.** A purchase token must be checked with the Google Play Developer API before access is granted. That needs a private service-account key, which can never be put in a static site or in the app. GitHub Pages can't run this.

## How it is wired (src/36-engine-v4.js, `A.billing`)

```
Buy tapped
  → A.billing.status()          checks the Digital Goods API exists AND config.verifyUrl is set
  → getDigitalGoodsService(PLAY).getDetails([sku])   price comes from Google Play
  → PaymentRequest(...).show()  Google Play's own sheet takes payment; ASCEND never sees card data
  → A.billing.verify(sku, token) POST to your server
  → server calls purchases.subscriptionsv2.get / products.get, acknowledges, returns an entitlement
  → A.billing.apply(entitlement) only if entitlement.verified === true
```

- Subscription states handled: trial, trial ending, active, cancelled (still active until the period ends), grace period, on hold, expired, revoked. See `E.subState`.
- Restore: `A.billing.restore()` lists purchases with `listPurchases()` and verifies each one.
- Upgrade and downgrade: monthly and annual are two base plans of one subscription in Play Console, so Google handles proration.
- Cancel: the Plans screen links to Google Play's subscription page. Apps may not cancel on the user's behalf.
- History: verified purchases are kept in `account.history` (sku, date, order id, amount text from the server). No card details are ever stored.

## Product IDs to create in Play Console

| ID | Type |
| --- | --- |
| `ascend_premium_monthly` | Subscription base plan, monthly, 7-day free trial offer |
| `ascend_premium_annual` | Subscription base plan, yearly |
| `ascend_supporter_1/2/3` | One-time, consumable |
| `ascend_theme_*`, `ascend_frame_monarch`, `ascend_aura_storm` | One-time, non-consumable (see `A.COSMETICS`) |

## The server (smallest version)

- One HTTPS endpoint: `POST /verify { sku, token, device }`.
- Uses a Google Cloud service account linked to Play Console to call the Play Developer API.
- Stores the purchase token and its state, acknowledges new purchases within 3 days, and listens to Real-time Developer Notifications (Pub/Sub) for renewals, cancellations and refunds.
- Returns `{ verified: true, kind, sku, expiresAt, trialEndsAt, graceUntil, autoRenew, onHold, revoked, orderId, amount }`.
- Can run on any small serverless platform (Cloud Run, Cloud Functions, Cloudflare Workers with a key store). Not Supabase.

Set `A.billing.config.verifyUrl` to that endpoint in the Play Store build only.

## Before going live

- Check Google Play's current payments policy and service fees.
- Test with license testers in Play Console, including trial, renewal, grace and refund.
- Mark this as tested only after those runs pass on a real device.
