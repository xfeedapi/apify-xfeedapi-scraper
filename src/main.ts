import { randomUUID } from 'node:crypto';
import { Actor, log } from 'apify';
import { DEFAULT_XFEEDAPI_BASE_URL, runXFeedApiActor, type ActorInput } from './scraper.js';

await Actor.init();

try {
  const input = await Actor.getInput<Partial<ActorInput>>();
  const env = Actor.getEnv();
  const runId = env.actorRunId ?? `local-${randomUUID().slice(0, 12)}`;
  const baseUrl = process.env.XFEEDAPI_BASE_URL?.trim() || DEFAULT_XFEEDAPI_BASE_URL;

  await runXFeedApiActor({
    input,
    envApiKey: process.env.XFEEDAPI_API_KEY,
    runId,
    baseUrl,
    pushData: (items) => Actor.pushData(items),
    charge: (options) => Actor.charge(options),
    logger: log,
  });

  await Actor.exit();
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  log.error(message);
  await Actor.fail(message);
}
