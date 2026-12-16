# Publishing `xfeedapi-scraper` to Apify Store (`jqzdev`)

This guide covers building, deploying, configuring secrets, and enabling Pay-Per-Event (PPE) monetization under Apify Provider Slug **`jqzdev`** (identity verified + PayPal payout configured).

---

## 1. Local Build & Test

```bash
npm install
npm run build
npm test
```

## 2. Push to Apify Console

Authenticate with Apify CLI (or import directly from `https://github.com/xfeedapi/apify-xfeedapi-scraper` in Apify Console under `jqzdev`):

```bash
npx apify-cli login
npx apify-cli push
```

## 3. Configure `XFEEDAPI_API_KEY` Secret

1. Open the Actor in **Apify Console** (`jqzdev` workspace).
2. Go to **Source** -> **Environment variables** (or **Settings** -> **Environment variables**).
3. Add:
   - **Name:** `XFEEDAPI_API_KEY`
   - **Value:** `<apify-service xf_... API key>`
   - **Secret option:** **Checked / Encrypted**

## 4. Enable Pay-Per-Event (PPE) Pricing

Configure **Publication -> Monetization -> Pay per event** matching `.actor/pay_per_event.json`:

| Event Name | Event Title | Price (USD) | Triggered By |
| --- | --- | --- | --- |
| `tweet-scraped` | Tweet scraped | `$0.0003` ($0.30 / 1K) | `search_tweets`, `user_tweets`, `tweet_replies`, `tweets_by_ids` |
| `profile-scraped` | Profile scraped | `$0.0003` ($0.30 / 1K) | `user_profiles` |
| `follower-scraped` | Follower scraped | `$0.00015` ($0.15 / 1K) | `user_followers`, `user_followings` |

Do not enable an automatic `apify-default-dataset-item` charge—`src/scraper.ts` calls `Actor.charge()` explicitly for returned items only.

## 5. Store Listing Metadata

- **Provider Slug:** `jqzdev`
- **Name:** `xfeedapi-scraper`
- **Title:** `X (Twitter) Data Scraper & Feed API — Tweets, Profiles & Followers`
- **Categories:** `SOCIAL_MEDIA`, `MARKETING`, `DEVELOPER_TOOLS`
- **Smoke test:** Run `search_tweets` (`query: "from:openai lang:en"`, `maxItems: 5`) and `user_profiles` (`userNames: ["elonmusk"]`, `maxItems: 1`) and verify Dataset JSON/CSV + exact PPE charge counts.
