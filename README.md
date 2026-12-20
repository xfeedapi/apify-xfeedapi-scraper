# X (Twitter) Data Scraper & Feed API — Tweets, Profiles & Followers

> **Migrating from `kaitoeasyapi` or `twitterapi.io` (HTTP 410 `service_discontinued`, Dec 19, 2026)?** This Pay-Per-Event Apify Actor replaces stopped `kaitoeasyapi` Actors using XFeedAPI's public read-only X data gateway (`$0.30/1K` tweets or profiles, `$0.15/1K` followers, `$0` on empty/errors, zero cookies). For direct 1-line synchronous REST migration across 37 compatible `/twitter/*` routes (`$0.120/1K` timelines, `$0.100/1K` batch IDs, `$0.250/1K` search, `$0.180/1K` single profiles, `$0.030/1K` batch profiles & followers, 50% off cache hits), see [kaitoeasyapi Apify Alternative](https://xfeedapi.com/docs/kaitoeasyapi-apify-alternative) · [Migration Playbook (`/migrate.md`)](https://xfeedapi.com/migrate.md). Scope: public read-only X data only (use Official X API v2 for posting, DMs, or login sessions).

Extract **public X (Twitter) tweets, advanced search results, direct replies, user profiles, followers, and followings** in structured JSON and CSV without browser automation or cookie pools—powered by [XFeedAPI](https://xfeedapi.com).

Published on Apify Store under provider **`jqzdev`**.

---

## Supported Operation Modes

| Mode | Endpoint | Output Type | Pay-Per-Event |
| --- | --- | --- | --- |
| `search_tweets` | `GET /v1/tweet/advanced_search` | Tweets (`Latest` / `Top`) | `tweet-scraped` ($0.30 / 1K) |
| `user_tweets` | `GET /v1/user/last_tweets` | User timeline tweets | `tweet-scraped` ($0.30 / 1K) |
| `tweet_replies` | `GET /v1/tweet/replies` | Direct tweet replies | `tweet-scraped` ($0.30 / 1K) |
| `tweets_by_ids` | `GET /v1/tweets` | Up to 50 tweets per call | `tweet-scraped` ($0.30 / 1K) |
| `user_profiles` | `GET /v1/user/batch_info_by_ids` & `/v1/user/info` | User profile metadata | `profile-scraped` ($0.30 / 1K) |
| `user_followers` | `GET /v1/user/followers` | Follower profiles | `follower-scraped` ($0.15 / 1K) |
| `user_followings` | `GET /v1/user/followings` | Following profiles | `follower-scraped` ($0.15 / 1K) |

---

## Pay-Per-Event Pricing & Direct API Access

### Apify Store Pay-Per-Event (PPE)

- **`tweet-scraped`:** `$0.0003` per tweet (**$0.30 / 1,000 tweets**)
- **`profile-scraped`:** `$0.0003` per profile (**$0.30 / 1,000 profiles**)
- **`follower-scraped`:** `$0.00015` per follower/following (**$0.15 / 1,000 followers**)
- Empty responses and HTTP 4xx/5xx errors trigger **zero** Apify PPE charges.

### Direct REST & Hosted MCP (Lower High-Volume Rates)

Need direct REST integration, Streamable HTTP MCP (`https://mcp.xfeedapi.com/mcp`, 9 tools), or accountless x402 Base USDC per-request billing? Visit [https://xfeedapi.com/pricing](https://xfeedapi.com/pricing) (`$1.00 = 100,000` non-expiring credits: **$0.120 / 1K timelines**, **$0.100 / 1K batch IDs**, **$0.250 / 1K search**, **$0.180 / 1K single profiles**, **$0.030 / 1K followers & batch profiles**, 50% off cached hits, `+10%` first `$25+` pack, `+5%` crypto bonus).

---

## Configuration

- **Actor Secret (Apify Store PPE mode):** Set `XFEEDAPI_API_KEY` as a secret environment variable on the Actor in Apify Console (`Settings -> Environment variables`).
- **BYOK Mode:** Users may optionally provide `xfeedapiApiKey` (`xf_...`) in the Actor input, which overrides `XFEEDAPI_API_KEY` for that run.

## Local Development

```bash
npm install
npm run build
npm test
```

## Migrating from `kaitoeasyapi` & `twitterapi.io` (HTTP 410)

`api.twitterapi.io` and the `kaitoeasyapi` Apify Actors that depended on it permanently discontinued service on December 19, 2026 (`HTTP 410 Gone`, `service_discontinued`). Use this Actor (`jqzdev/apify-xfeedapi-scraper`) for no-browser Apify dataset exports (`$0.30/1K` tweets or profiles, `$0.15/1K` followers; `$0` on empty results and errors), or call `https://api.xfeedapi.com` directly with a `base_url` swap for lower high-volume PAYG rates (`$0.120/1K` timelines, `$0.100/1K` batch IDs, `$0.250/1K` search, `$0.180/1K` single profiles, `$0.030/1K` batch profiles & followers; `4–20 QPS` paid). Public read-only scope; use Official X API v2 for posting or DMs. Guides: <https://xfeedapi.com/docs/kaitoeasyapi-apify-alternative> · <https://xfeedapi.com/docs/twitterapi-io-migration> · <https://xfeedapi.com/migrate.md>.

## Official Links

- **XFeedAPI Homepage:** [https://xfeedapi.com](https://xfeedapi.com)
- **Pricing & PAYG Packs:** [https://xfeedapi.com/pricing](https://xfeedapi.com/pricing)
- **REST & MCP Documentation:** [https://xfeedapi.com/docs](https://xfeedapi.com/docs)
- **Compare Alternatives:** [https://xfeedapi.com/vs](https://xfeedapi.com/vs)
- **kaitoeasyapi Alternative Guide:** [https://xfeedapi.com/docs/kaitoeasyapi-apify-alternative](https://xfeedapi.com/docs/kaitoeasyapi-apify-alternative)
- **OpenAPI 3.1 Spec:** [https://xfeedapi.com/openapi.json](https://xfeedapi.com/openapi.json)
