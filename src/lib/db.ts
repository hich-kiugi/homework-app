import type { Homework, PushSub } from './types';
import { readFile, writeFile, type GitHubConfig } from './github';

const DATA_PATH = 'data.json';

export type DataFile = {
  version: 2;
  items: Homework[];
  push_subscription: PushSub | null;
  last_weekly_at: string | null; // 마지막 주간 알림이 발송된 주의 월요일 (YYYY-MM-DD)
};

let cachedSha: string | null = null;
let cachedSubscription: PushSub | null = null;
let cachedLastWeeklyAt: string | null = null; // server(cron)가 갱신하는 값을 보존

function emptyFile(): DataFile {
  return { version: 2, items: [], push_subscription: null, last_weekly_at: null };
}

export function resetCache() {
  cachedSha = null;
  cachedSubscription = null;
  cachedLastWeeklyAt = null;
}

export async function loadAll(
  config: GitHubConfig
): Promise<{ items: Homework[]; subscription: PushSub | null }> {
  const blob = await readFile(config, DATA_PATH);
  if (!blob) {
    const init = emptyFile();
    const result = await writeFile(
      config,
      DATA_PATH,
      JSON.stringify(init, null, 2),
      null,
      'init data'
    );
    cachedSha = result.sha;
    cachedSubscription = null;
    cachedLastWeeklyAt = null;
    return { items: [], subscription: null };
  }
  cachedSha = blob.sha;
  try {
    const parsed = JSON.parse(blob.content) as Partial<DataFile>;
    cachedSubscription = parsed.push_subscription ?? null;
    cachedLastWeeklyAt = parsed.last_weekly_at ?? null;
    return { items: parsed.items ?? [], subscription: cachedSubscription };
  } catch {
    cachedSubscription = null;
    cachedLastWeeklyAt = null;
    return { items: [], subscription: null };
  }
}

export async function saveAll(
  config: GitHubConfig,
  items: Homework[],
  subscription: PushSub | null
): Promise<void> {
  const data: DataFile = {
    version: 2,
    items,
    push_subscription: subscription,
    last_weekly_at: cachedLastWeeklyAt
  };
  const result = await writeFile(
    config,
    DATA_PATH,
    JSON.stringify(data, null, 2),
    cachedSha,
    `update ${new Date().toISOString()}`
  );
  cachedSha = result.sha;
  cachedSubscription = subscription;
}
