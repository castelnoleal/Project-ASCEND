# ASCEND pricing proposal (v4.0, December 2026)

This is a proposal for the owner to decide on. Nothing here is live: the test build cannot sell anything (see BILLING.md).
Store prices are set in Google Play Console, never in the app's code.

## 1. What competitors charge (checked 15–16 December 2026)

| App | Free plan | Paid plan | Source |
| --- | --- | --- | --- |
| YNAB | 34-day trial only | US$14.99/month or US$109/year | getfinny.app YNAB pricing 2026 |
| Rocket Money | Yes (tracking, bills, credit score) | "Pay what is fair" US$7–14/month; Premium+ US$15/month | rocketmoney.com, 19 Jan 2026 |
| Goodbudget | Yes (20 envelopes, 1 account, 2 devices, 1 year history) | US$10/month or US$80/year | getfinny.app Goodbudget pricing 2026 |
| Todoist | Yes | US$7/month or US$60/year from 10 Dec 2025; localized markets pay less (Brazil, Mexico, South Africa: US$4/month or US$36/year) | todoist.com help centre |
| Strava | Yes | US$11.99/month, US$79.99/year, family US$139.99/year (US page; the Philippine-language page also showed US dollars) | strava.com/pricing |
| Habitica | Yes, the full game | US$4.99/month, US$47.99/year; gems from US$0.99 | Apple App Store listing |

A Philippine price anchor: Spotify Premium Individual is ₱169/month and Student ₱85/month (spotify.com/ph-en, read October 2026).

What this shows:
- Pure finance apps (YNAB, Goodbudget) charge US$80–109 a year, but they sync bank data and run servers for everyone.
- Gamified and productivity apps (Habitica, Todoist) sit around US$48–60 a year and keep a generous free plan.
- Todoist already lowers prices for middle-income markets, which supports a separate Philippine price.

## 2. ASCEND's costs are different

- **Free users cost almost nothing.** Everything runs on the phone. Hosting is static (GitHub Pages), so a free user adds no server cost.
- **Premium users cost money in three places:**
  1. **Google Play's fee.** Auto-renewing subscriptions: 15% in markets where Google's new fee schedule has not rolled out yet, which includes the Philippines. In the US, UK and EEA (from 30 June 2026) the rate is 10% plus a 5% billing fee on the first US$1M a year. One-time purchases: 15% on the first US$1M a year in the remaining markets, if enrolled in the 15% tier. (Google Play Console Help, "Service fees", read 15 Dec 2026.)
  2. **AI questions.** Cost grows with each question, so it must be capped.
  3. **Cloud sync and backup.** A small server and database, paid per user who turns sync on.
- **Tax.** Philippine VAT on digital services may apply to app-store sales. Confirm how Google Play collects and remits it with an accountant before setting prices. The examples below remove 12% to stay on the safe side.

### AI cost per user (formula, with example rates)

Cost per question = (input tokens × input rate) + (output tokens × output rate).

ASCEND sends a short summary (about 1,500 tokens in) and gets a short answer (about 400 tokens out).
With example rates of US$1 per million input tokens and US$5 per million output tokens, that is about US$0.0035 per question, or about US$0.35 for 100 questions.
These rates are placeholders. Check the chosen provider's current price list before launch, because model prices change.

This is why the build caps Premium AI at **100 questions a month** and shows usage and cost on the AI screen.

### Cloud cost per user

This can't be known until a provider is chosen and measured. Plan for it as a budget line: keep it under 10% of net Premium revenue, and keep sync off by default for free users.

## 3. Proposed prices

### Philippines (₱)

| Item | Price | Net to ASCEND after 12% VAT and 15% fee |
| --- | --- | --- |
| Premium monthly | ₱99 | about ₱75 |
| Premium annual | ₱790 (about ₱66/month, 33% off) | about ₱600 a year (about ₱50/month) |
| 7-day free trial | new subscribers only | n/a |
| Supporter (one-time) | ₱149, ₱299 or ₱499 | about ₱113, ₱227 or ₱379 |
| Cosmetic themes (one-time) | ₱49–₱99 each | about ₱37–₱75 |

Why ₱99: it costs a little more than Spotify Student (₱85) and well under Spotify Individual (₱169). That fits an app that is optional on top of a free core. Annual pricing is where most of the value should land, because it lowers churn.

### International (US$)

| Item | Price |
| --- | --- |
| Premium monthly | US$3.99 |
| Premium annual | US$29.99 |
| Supporter | US$2.99, US$5.99 or US$9.99 |
| Cosmetics | US$0.99–US$1.99 |

This is below Habitica (US$47.99/year) and Todoist (US$60/year) on purpose. ASCEND is new, and free users cost almost nothing, so a low price is affordable. Let Google Play's local price templates handle other countries, then adjust markets one by one.

## 4. Margin and churn check (Philippines, monthly plan)

| | Low churn (5%/month) | High churn (10%/month) |
| --- | --- | --- |
| Net per month | ₱75 | ₱75 |
| AI at the 100-question cap | about ₱20 | about ₱20 |
| Sync (budget at 10%) | about ₱8 | about ₱8 |
| Contribution per month | about ₱47 | about ₱47 |
| Average months subscribed (1 ÷ churn) | 20 | 10 |
| Lifetime contribution | about ₱940 | about ₱470 |

Most users will ask far fewer than 100 questions, so the real AI cost should be lower. If a heavy user's AI cost passes about half of their net price, lower the cap or move to a smaller model. Never raise prices silently: Google Play requires notice and consent for price increases.

## 5. Rules this pricing keeps

- Free forever: missions, EXP, levels, bosses, all 15 modules, finance tracking, budgets, goals, daily, weekly and monthly reports, calendar, backup and restore.
- Premium adds convenience: ASCEND AI, yearly reports, cloud sync (when built), extra themes.
- Never sold: EXP, levels, attribute points, boss damage, skipping missions or anything that shortcuts real progress.
- Prices in the app always come from Google Play in the user's currency. The app never shows a made-up price.

## Sources

- [YNAB Pricing 2026](https://getfinny.app/blog/ynab-pricing-2026)
- [How much does Rocket Money cost?](https://www.rocketmoney.com/learn/personal-finance/how-much-does-rocket-money-cost)
- [Goodbudget Pricing 2026](https://getfinny.app/blog/goodbudget-pricing-2026)
- [Todoist Pro pricing update in 2025](https://www.todoist.com/help/articles/todoist-pro-pricing-update-in-2025-bxBvHZuJZ)
- [Strava pricing](https://www.strava.com/pricing?hl=tl-PH)
- [Habitica on the App Store](https://apps.apple.com/us/app/habitica-gamified-taskmanager/id994882113)
- [Google Play service fees](https://support.google.com/googleplay/android-developer/answer/112622)
- [Spotify Premium Philippines](https://www.spotify.com/ph-en/premium/)
