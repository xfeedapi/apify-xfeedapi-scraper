import assert from 'node:assert/strict';
import test from 'node:test';
import { runXFeedApiActor, type DatasetItem } from './scraper.js';

test('search_tweets paginates and charges tweet-scraped PPE events', async () => {
  const pushed: DatasetItem[] = [];
  const charges: Array<{ eventName: string; count: number }> = [];
  const requestedUrls: string[] = [];

  const mockFetch: typeof fetch = async (input) => {
    const url = String(input);
    requestedUrls.push(url);
    if (!url.includes('cursor=')) {
      return Response.json({
        status: 'success',
        msg: 'success',
        tweets: [
          { id: 't1', text: 'first', likeCount: 10, author: { userName: 'alice', name: 'Alice' } },
          { id: 't2', text: 'second', likeCount: 20, author: { userName: 'bob', name: 'Bob' } },
        ],
        has_next_page: true,
        has_more: true,
        next_cursor: 'cur_page_2',
        pagination_status: 'more',
      });
    }
    return Response.json({
      status: 'success',
      msg: 'success',
      tweets: [{ id: 't3', text: 'third', likeCount: 30, author: { userName: 'carol', name: 'Carol' } }],
      has_next_page: false,
      has_more: false,
      next_cursor: '',
      pagination_status: 'exhausted',
    });
  };

  const summary = await runXFeedApiActor({
    input: {
      mode: 'search_tweets',
      query: 'from:openai lang:en',
      maxItems: 5,
    },
    envApiKey: 'xf_test_key_123456789012345678901234',
    runId: 'run-1',
    fetchFn: mockFetch,
    sleep: async () => {},
    pushData: async (items) => {
      pushed.push(...items);
    },
    charge: async ({ eventName, count }) => {
      charges.push({ eventName, count: count ?? 0 });
      return {
        chargedCount: count ?? 0,
        eventChargeLimitReached: false,
        chargeableWithinLimit: {},
      };
    },
  });

  assert.equal(summary.itemsPushed, 3);
  assert.equal(summary.eventsCharged, 3);
  assert.equal(summary.eventName, 'tweet-scraped');
  assert.equal(pushed[0]?.author_user_name, 'alice');
  assert.equal(charges.length, 2);
  assert.ok(requestedUrls[1]?.includes('cursor=cur_page_2'));
});

test('user_followers charges follower-scraped and respects maxItems cap', async () => {
  const pushed: DatasetItem[] = [];
  const charges: Array<{ eventName: string; count: number }> = [];

  const mockFetch: typeof fetch = async () =>
    Response.json({
      status: 'success',
      msg: 'success',
      followers: [
        { id: 'u1', userName: 'u1', name: 'U1', followers: 100 },
        { id: 'u2', userName: 'u2', name: 'U2', followers: 200 },
        { id: 'u3', userName: 'u3', name: 'U3', followers: 300 },
      ],
      has_next_page: true,
      has_more: true,
      next_cursor: 'next_cur',
      pagination_status: 'more',
    });

  const summary = await runXFeedApiActor({
    input: {
      mode: 'user_followers',
      userNames: ['elonmusk'],
      maxItems: 2,
    },
    envApiKey: 'xf_test_key_123456789012345678901234',
    runId: 'run-2',
    fetchFn: mockFetch,
    sleep: async () => {},
    pushData: async (items) => {
      pushed.push(...items);
    },
    charge: async ({ eventName, count }) => {
      charges.push({ eventName, count: count ?? 0 });
      return {
        chargedCount: count ?? 0,
        eventChargeLimitReached: false,
        chargeableWithinLimit: {},
      };
    },
  });

  assert.equal(summary.itemsPushed, 2);
  assert.equal(summary.eventName, 'follower-scraped');
  assert.equal(charges[0]?.eventName, 'follower-scraped');
  assert.equal(charges[0]?.count, 2);
});

test('user_profiles batches numeric userIds up to 100 and fetches handles', async () => {
  const pushed: DatasetItem[] = [];
  const urls: string[] = [];

  const mockFetch: typeof fetch = async (input) => {
    const url = String(input);
    urls.push(url);
    if (url.includes('/v1/user/batch_info_by_ids')) {
      return Response.json({
        status: 'success',
        msg: 'success',
        users: [{ id: '44196397', userName: 'elonmusk', name: 'Elon Musk', followers: 210000000 }],
      });
    }
    return Response.json({
      status: 'success',
      msg: 'success',
      data: { id: '783214', userName: 'x', name: 'X', followers: 68000000 },
    });
  };

  const summary = await runXFeedApiActor({
    input: {
      mode: 'user_profiles',
      userIds: ['44196397'],
      userNames: ['@x'],
      maxItems: 10,
    },
    envApiKey: 'xf_test_key_123456789012345678901234',
    runId: 'run-3',
    fetchFn: mockFetch,
    sleep: async () => {},
    pushData: async (items) => {
      pushed.push(...items);
    },
    charge: async ({ count }) => ({
      chargedCount: count ?? 0,
      eventChargeLimitReached: false,
      chargeableWithinLimit: {},
    }),
  });

  assert.equal(summary.itemsPushed, 2);
  assert.equal(summary.eventName, 'profile-scraped');
  assert.ok(urls[0]?.includes('userIds=44196397'));
  assert.ok(urls[1]?.includes('userName=x'));
});
