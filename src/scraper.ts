import type { ChargeOptions, ChargeResult } from 'apify';

export const DEFAULT_XFEEDAPI_BASE_URL = 'https://api.xfeedapi.com';
export const DEFAULT_MAX_ITEMS = 100;
export const MAX_ITEMS_LIMIT = 10_000;
export const TWEET_BATCH_LIMIT = 50;
export const USER_BATCH_LIMIT = 100;
export const DEFAULT_HTTP_TIMEOUT_MS = 35_000;
export const DEFAULT_MAX_HTTP_ATTEMPTS = 4;

export type ScraperMode =
  | 'search_tweets'
  | 'user_tweets'
  | 'tweet_replies'
  | 'tweets_by_ids'
  | 'user_profiles'
  | 'user_followers'
  | 'user_followings';

export type PpeEventName = 'tweet-scraped' | 'profile-scraped' | 'follower-scraped';

export interface ActorInput {
  mode: ScraperMode;
  query?: string;
  queryType?: string;
  userNames?: string[];
  userIds?: string[];
  tweetIds?: string[];
  includeReplies?: boolean;
  sinceTime?: number;
  untilTime?: number;
  maxItems?: number;
  fresh?: boolean;
  xfeedapiApiKey?: string;
}

export interface DatasetItem {
  item_type: 'tweet' | 'user';
  mode: ScraperMode;
  id: string | null;
  url: string | null;
  text: string | null;
  created_at: string | null;
  lang: string | null;
  author_user_name: string | null;
  author_name: string | null;
  like_count: number | null;
  reply_count: number | null;
  retweet_count: number | null;
  quote_count: number | null;
  view_count: number | null;
  user_name: string | null;
  name: string | null;
  description: string | null;
  followers: number | null;
  following: number | null;
  statuses_count: number | null;
  is_blue_verified: boolean | null;
  raw: Record<string, unknown>;
}

export interface RunnerLogger {
  info(message: string): void;
  warning(message: string): void;
  error(message: string): void;
}

export interface RunXFeedApiOptions {
  input: Partial<ActorInput> | null | undefined;
  envApiKey?: string;
  runId: string;
  baseUrl?: string;
  pushData: (items: DatasetItem[]) => Promise<void>;
  charge: (options: ChargeOptions) => Promise<ChargeResult>;
  fetchFn?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
  logger?: RunnerLogger;
  maxHttpAttempts?: number;
  httpTimeoutMs?: number;
  baseBackoffMs?: number;
}

export interface RunXFeedApiSummary {
  mode: ScraperMode;
  itemsPushed: number;
  eventsCharged: number;
  eventName: PpeEventName;
  pagesFetched: number;
  chargeLimitReached: boolean;
}

const VALID_MODES = new Set<ScraperMode>([
  'search_tweets',
  'user_tweets',
  'tweet_replies',
  'tweets_by_ids',
  'user_profiles',
  'user_followers',
  'user_followings',
]);

const defaultLogger: RunnerLogger = {
  info: (msg) => console.log(msg),
  warning: (msg) => console.warn(msg),
  error: (msg) => console.error(msg),
};

const defaultSleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

export function eventNameForMode(mode: ScraperMode): PpeEventName {
  if (mode === 'user_profiles') return 'profile-scraped';
  if (mode === 'user_followers' || mode === 'user_followings') return 'follower-scraped';
  return 'tweet-scraped';
}

export function normalizeStringList(values: unknown, stripAt = false): string[] {
  if (!Array.isArray(values)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of values) {
    if (typeof item !== 'string') continue;
    let cleaned = item.trim();
    if (stripAt) cleaned = cleaned.replace(/^@+/, '');
    if (!cleaned || seen.has(cleaned)) continue;
    seen.add(cleaned);
    out.push(cleaned);
  }
  return out;
}

export function chunkList<T>(items: readonly T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

export function parseRetryAfterMs(headerValue: string | null): number {
  if (!headerValue) return 0;
  const trimmed = headerValue.trim();
  if (!trimmed) return 0;
  const seconds = Number(trimmed);
  if (Number.isFinite(seconds) && seconds >= 0) {
    return Math.ceil(seconds * 1000);
  }
  const targetMs = Date.parse(trimmed);
  if (Number.isFinite(targetMs)) {
    return Math.max(0, targetMs - Date.now());
  }
  return 0;
}

function asString(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

function asInt(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? Math.trunc(value) : null;
}

function asBool(value: unknown): boolean | null {
  return typeof value === 'boolean' ? value : null;
}

function asObject(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

export function mapTweetItem(raw: Record<string, unknown>, mode: ScraperMode): DatasetItem {
  const author = asObject(raw.author);
  return {
    item_type: 'tweet',
    mode,
    id: asString(raw.id),
    url: asString(raw.url) ?? asString(raw.twitterUrl),
    text: asString(raw.text),
    created_at: asString(raw.createdAt),
    lang: asString(raw.lang),
    author_user_name: asString(author?.userName),
    author_name: asString(author?.name),
    like_count: asInt(raw.likeCount),
    reply_count: asInt(raw.replyCount),
    retweet_count: asInt(raw.retweetCount),
    quote_count: asInt(raw.quoteCount),
    view_count: asInt(raw.viewCount),
    user_name: null,
    name: null,
    description: null,
    followers: null,
    following: null,
    statuses_count: null,
    is_blue_verified: null,
    raw,
  };
}

export function mapUserItem(raw: Record<string, unknown>, mode: ScraperMode): DatasetItem {
  return {
    item_type: 'user',
    mode,
    id: asString(raw.id),
    url: asString(raw.url) ?? asString(raw.twitterUrl),
    text: null,
    created_at: asString(raw.createdAt),
    lang: null,
    author_user_name: null,
    author_name: null,
    like_count: null,
    reply_count: null,
    retweet_count: null,
    quote_count: null,
    view_count: null,
    user_name: asString(raw.userName),
    name: asString(raw.name),
    description: asString(raw.description),
    followers: asInt(raw.followers),
    following: asInt(raw.following),
    statuses_count: asInt(raw.statusesCount),
    is_blue_verified: asBool(raw.isBlueVerified),
    raw,
  };
}

export interface ValidatedInput {
  apiKey: string;
  mode: ScraperMode;
  query: string;
  queryType: string;
  userNames: string[];
  userIds: string[];
  tweetIds: string[];
  includeReplies: boolean;
  sinceTime: number | undefined;
  untilTime: number | undefined;
  maxItems: number;
  fresh: boolean;
}

export function validateInput(
  input: Partial<ActorInput> | null | undefined,
  envApiKey?: string,
): ValidatedInput {
  if (!input || typeof input !== 'object') {
    throw new Error('Actor input is required.');
  }

  const inputKey = typeof input.xfeedapiApiKey === 'string' ? input.xfeedapiApiKey.trim() : '';
  const envKey = typeof envApiKey === 'string' ? envApiKey.trim() : '';
  const apiKey = inputKey || envKey;
  if (!apiKey) {
    throw new Error(
      'Missing XFeedAPI key. Provide "xfeedapiApiKey" in Actor input or configure the XFEEDAPI_API_KEY environment secret.',
    );
  }

  const mode = input.mode;
  if (!mode || !VALID_MODES.has(mode)) {
    throw new Error(`Invalid "mode": ${String(mode)}.`);
  }

  const query = typeof input.query === 'string' ? input.query.trim() : '';
  const queryType = typeof input.queryType === 'string' && input.queryType.trim() ? input.queryType.trim() : 'Latest';
  const userNames = normalizeStringList(input.userNames, true);
  const userIds = normalizeStringList(input.userIds, false);
  const tweetIds = normalizeStringList(input.tweetIds, false);
  const includeReplies = Boolean(input.includeReplies);
  const fresh = Boolean(input.fresh);
  const sinceTime =
    typeof input.sinceTime === 'number' && Number.isFinite(input.sinceTime) && input.sinceTime >= 0
      ? Math.trunc(input.sinceTime)
      : undefined;
  const untilTime =
    typeof input.untilTime === 'number' && Number.isFinite(input.untilTime) && input.untilTime >= 0
      ? Math.trunc(input.untilTime)
      : undefined;

  const rawMax = input.maxItems === undefined ? DEFAULT_MAX_ITEMS : input.maxItems;
  if (typeof rawMax !== 'number' || !Number.isInteger(rawMax) || rawMax < 1 || rawMax > MAX_ITEMS_LIMIT) {
    throw new Error(`Input "maxItems" must be an integer between 1 and ${MAX_ITEMS_LIMIT}.`);
  }

  if (mode === 'search_tweets' && !query) {
    throw new Error('Input "query" is required for mode "search_tweets".');
  }
  if ((mode === 'user_tweets' || mode === 'user_followers' || mode === 'user_followings') && userNames.length === 0 && userIds.length === 0) {
    throw new Error(`Provide at least one handle in "userNames" or ID in "userIds" for mode "${mode}".`);
  }
  if (mode === 'user_profiles' && userNames.length === 0 && userIds.length === 0) {
    throw new Error('Provide at least one handle in "userNames" or ID in "userIds" for mode "user_profiles".');
  }
  if ((mode === 'tweet_replies' || mode === 'tweets_by_ids') && tweetIds.length === 0) {
    throw new Error(`Provide at least one tweet ID in "tweetIds" for mode "${mode}".`);
  }

  return {
    apiKey,
    mode,
    query,
    queryType,
    userNames,
    userIds,
    tweetIds,
    includeReplies,
    sinceTime,
    untilTime,
    maxItems: rawMax,
    fresh,
  };
}

async function fetchGatewayJson(params: {
  url: string;
  apiKey: string;
  fetchFn: typeof fetch;
  sleep: (ms: number) => Promise<void>;
  logger: RunnerLogger;
  maxHttpAttempts: number;
  httpTimeoutMs: number;
  baseBackoffMs: number;
}): Promise<Record<string, unknown>> {
  const { url, apiKey, fetchFn, sleep, logger, maxHttpAttempts, httpTimeoutMs, baseBackoffMs } = params;

  for (let attempt = 1; attempt <= maxHttpAttempts; attempt++) {
    let res: Response;
    try {
      res = await fetchFn(url, {
        method: 'GET',
        headers: {
          'X-API-Key': apiKey,
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(httpTimeoutMs),
      });
    } catch (err) {
      if (attempt === maxHttpAttempts) {
        throw new Error(
          `Network error calling XFeedAPI after ${attempt} attempts: ${
            err instanceof Error ? err.message : String(err)
          }`,
        );
      }
      const delayMs = Math.min(20_000, baseBackoffMs * 2 ** (attempt - 1));
      logger.warning(`Network error calling XFeedAPI (attempt ${attempt}/${maxHttpAttempts}); retrying in ${delayMs}ms.`);
      await sleep(delayMs);
      continue;
    }

    const payload = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (res.status === 200) {
      return payload;
    }

    const isRetryable = res.status === 429 || res.status >= 500;
    if (isRetryable && attempt < maxHttpAttempts) {
      const retryAfterMs = parseRetryAfterMs(res.headers.get('retry-after'));
      const backoffMs = Math.min(20_000, baseBackoffMs * 2 ** (attempt - 1));
      const delayMs = Math.max(retryAfterMs, backoffMs);
      logger.warning(`XFeedAPI returned HTTP ${res.status} (attempt ${attempt}/${maxHttpAttempts}); retrying in ${delayMs}ms.`);
      await sleep(delayMs);
      continue;
    }

    const msg = asString(payload.msg) ?? asString(payload.message) ?? `HTTP ${res.status}`;
    const code = asString(payload.code) ?? 'api_error';
    throw new Error(`XFeedAPI error ${res.status} (${code}): ${msg}`);
  }

  throw new Error(`Exhausted ${maxHttpAttempts} HTTP attempts calling XFeedAPI.`);
}

function buildGatewayUrl(baseUrl: string, path: string, queryParams: Record<string, string | number | boolean | undefined>): string {
  const url = new URL(path, baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`);
  for (const [key, value] of Object.entries(queryParams)) {
    if (value === undefined || value === '') continue;
    url.searchParams.set(key, String(value));
  }
  return url.toString();
}

function extractRecords(mode: ScraperMode, payload: Record<string, unknown>): Record<string, unknown>[] {
  if (mode === 'user_tweets') {
    const data = asObject(payload.data);
    const tweets = Array.isArray(data?.tweets) ? data.tweets : Array.isArray(payload.tweets) ? payload.tweets : [];
    return tweets.map(asObject).filter((item): item is Record<string, unknown> => item !== null);
  }
  if (mode === 'search_tweets' || mode === 'tweet_replies' || mode === 'tweets_by_ids') {
    const tweets = Array.isArray(payload.tweets) ? payload.tweets : [];
    return tweets.map(asObject).filter((item): item is Record<string, unknown> => item !== null);
  }
  if (mode === 'user_profiles') {
    if (Array.isArray(payload.users)) {
      return payload.users.map(asObject).filter((item): item is Record<string, unknown> => item !== null);
    }
    const single = asObject(payload.data);
    return single ? [single] : [];
  }
  if (mode === 'user_followers') {
    const followers = Array.isArray(payload.followers) ? payload.followers : Array.isArray(payload.users) ? payload.users : [];
    return followers.map(asObject).filter((item): item is Record<string, unknown> => item !== null);
  }
  const followings = Array.isArray(payload.followings) ? payload.followings : Array.isArray(payload.users) ? payload.users : [];
  return followings.map(asObject).filter((item): item is Record<string, unknown> => item !== null);
}

function nextCursorFromPayload(payload: Record<string, unknown>): string | null {
  if (payload.pagination_status === 'stalled' || payload.pagination_status === 'exhausted') {
    return null;
  }
  const hasMore = payload.has_next_page === true || payload.has_more === true;
  if (!hasMore) return null;
  const cursor = asString(payload.next_cursor);
  return cursor;
}

export async function runXFeedApiActor(options: RunXFeedApiOptions): Promise<RunXFeedApiSummary> {
  const logger = options.logger ?? defaultLogger;
  const fetchFn = options.fetchFn ?? fetch;
  const sleep = options.sleep ?? defaultSleep;
  const baseUrl = options.baseUrl ?? DEFAULT_XFEEDAPI_BASE_URL;
  const maxHttpAttempts = options.maxHttpAttempts ?? DEFAULT_MAX_HTTP_ATTEMPTS;
  const httpTimeoutMs = options.httpTimeoutMs ?? DEFAULT_HTTP_TIMEOUT_MS;
  const baseBackoffMs = options.baseBackoffMs ?? 1_000;

  const cfg = validateInput(options.input, options.envApiKey);
  const eventName = eventNameForMode(cfg.mode);

  let itemsPushed = 0;
  let eventsCharged = 0;
  let pagesFetched = 0;
  let chargeLimitReached = false;

  const commitBatch = async (records: Record<string, unknown>[], batchKey: string): Promise<void> => {
    const remainingCapacity = cfg.maxItems - itemsPushed;
    if (remainingCapacity <= 0 || records.length === 0 || chargeLimitReached) return;
    const sliced = records.slice(0, remainingCapacity);
    const mapped =
      cfg.mode === 'user_profiles' || cfg.mode === 'user_followers' || cfg.mode === 'user_followings'
        ? sliced.map((r) => mapUserItem(r, cfg.mode))
        : sliced.map((r) => mapTweetItem(r, cfg.mode));

    await options.pushData(mapped);
    itemsPushed += mapped.length;

    const chargeResult = await options.charge({
      eventName,
      count: mapped.length,
      idempotencyKey: `xfeed-${options.runId}-${batchKey}`.slice(0, 128),
    });
    eventsCharged += chargeResult.chargedCount;
    if (chargeResult.eventChargeLimitReached) {
      chargeLimitReached = true;
      logger.warning(`Apify Pay-Per-Event limit reached for "${eventName}". Stopping cleanly.`);
    }
  };

  if (cfg.mode === 'tweets_by_ids') {
    const ids = cfg.tweetIds.slice(0, cfg.maxItems);
    const chunks = chunkList(ids, TWEET_BATCH_LIMIT);
    for (let i = 0; i < chunks.length; i++) {
      if (chargeLimitReached || itemsPushed >= cfg.maxItems) break;
      const url = buildGatewayUrl(baseUrl, '/v1/tweets', {
        tweet_ids: chunks[i].join(','),
        fresh: cfg.fresh ? 'true' : undefined,
      });
      const payload = await fetchGatewayJson({
        url,
        apiKey: cfg.apiKey,
        fetchFn,
        sleep,
        logger,
        maxHttpAttempts,
        httpTimeoutMs,
        baseBackoffMs,
      });
      pagesFetched += 1;
      await commitBatch(extractRecords(cfg.mode, payload), `tweets-${i}`);
    }
  } else if (cfg.mode === 'user_profiles') {
    const idChunks = chunkList(cfg.userIds.slice(0, cfg.maxItems), USER_BATCH_LIMIT);
    for (let i = 0; i < idChunks.length; i++) {
      if (chargeLimitReached || itemsPushed >= cfg.maxItems) break;
      const url = buildGatewayUrl(baseUrl, '/v1/user/batch_info_by_ids', {
        userIds: idChunks[i].join(','),
        fresh: cfg.fresh ? 'true' : undefined,
      });
      const payload = await fetchGatewayJson({
        url,
        apiKey: cfg.apiKey,
        fetchFn,
        sleep,
        logger,
        maxHttpAttempts,
        httpTimeoutMs,
        baseBackoffMs,
      });
      pagesFetched += 1;
      await commitBatch(extractRecords(cfg.mode, payload), `uid-${i}`);
    }
    for (let i = 0; i < cfg.userNames.length; i++) {
      if (chargeLimitReached || itemsPushed >= cfg.maxItems) break;
      const url = buildGatewayUrl(baseUrl, '/v1/user/info', {
        userName: cfg.userNames[i],
        fresh: cfg.fresh ? 'true' : undefined,
      });
      const payload = await fetchGatewayJson({
        url,
        apiKey: cfg.apiKey,
        fetchFn,
        sleep,
        logger,
        maxHttpAttempts,
        httpTimeoutMs,
        baseBackoffMs,
      });
      pagesFetched += 1;
      await commitBatch(extractRecords(cfg.mode, payload), `uname-${i}`);
    }
  } else {
    let cursor: string | undefined;
    const seenCursors = new Set<string>();
    const maxPages = Math.ceil(cfg.maxItems / 10) + 10;

    for (let page = 0; page < maxPages; page++) {
      if (chargeLimitReached || itemsPushed >= cfg.maxItems) break;

      let path = '';
      const queryParams: Record<string, string | number | boolean | undefined> = {
        cursor,
        fresh: cfg.fresh ? 'true' : undefined,
      };

      if (cfg.mode === 'search_tweets') {
        path = '/v1/tweet/advanced_search';
        queryParams.query = cfg.query;
        queryParams.queryType = cfg.queryType === 'Top' ? 'Top' : 'Latest';
        queryParams.sinceTime = cfg.sinceTime;
        queryParams.untilTime = cfg.untilTime;
      } else if (cfg.mode === 'user_tweets') {
        path = '/v1/user/last_tweets';
        if (cfg.userNames[0]) queryParams.userName = cfg.userNames[0];
        else queryParams.userId = cfg.userIds[0];
        queryParams.includeReplies = cfg.includeReplies ? 'true' : 'false';
        queryParams.sinceTime = cfg.sinceTime;
        queryParams.untilTime = cfg.untilTime;
      } else if (cfg.mode === 'tweet_replies') {
        path = '/v1/tweet/replies';
        queryParams.tweetId = cfg.tweetIds[0];
        queryParams.queryType = ['Recency', 'Relevance', 'Latest', 'Likes'].includes(cfg.queryType)
          ? cfg.queryType
          : 'Recency';
        queryParams.sinceTime = cfg.sinceTime;
        queryParams.untilTime = cfg.untilTime;
      } else if (cfg.mode === 'user_followers') {
        path = '/v1/user/followers';
        if (cfg.userNames[0]) queryParams.userName = cfg.userNames[0];
        else queryParams.userId = cfg.userIds[0];
        queryParams.pageSize = Math.min(100, cfg.maxItems - itemsPushed);
      } else if (cfg.mode === 'user_followings') {
        path = '/v1/user/followings';
        if (cfg.userNames[0]) queryParams.userName = cfg.userNames[0];
        else queryParams.userId = cfg.userIds[0];
        queryParams.pageSize = Math.min(100, cfg.maxItems - itemsPushed);
      }

      const url = buildGatewayUrl(baseUrl, path, queryParams);
      const payload = await fetchGatewayJson({
        url,
        apiKey: cfg.apiKey,
        fetchFn,
        sleep,
        logger,
        maxHttpAttempts,
        httpTimeoutMs,
        baseBackoffMs,
      });
      pagesFetched += 1;
      const records = extractRecords(cfg.mode, payload);
      await commitBatch(records, `page-${page}`);

      const next = nextCursorFromPayload(payload);
      if (!next || seenCursors.has(next) || records.length === 0) break;
      seenCursors.add(next);
      cursor = next;
    }
  }

  logger.info(
    `Finished ${cfg.mode}: pushed=${itemsPushed}, pages=${pagesFetched}, event=${eventName}, eventsCharged=${eventsCharged}, chargeLimitReached=${chargeLimitReached}.`,
  );

  return {
    mode: cfg.mode,
    itemsPushed,
    eventsCharged,
    eventName,
    pagesFetched,
    chargeLimitReached,
  };
}
