import { browser } from '$app/environment';
import type { Homework, PushSub } from './types';
import { detectSource } from './source';
import { loadAll, saveAll, resetCache } from './db';
import type { GitHubConfig } from './github';
import { currentWeekStart } from './week';

const CONFIG_KEY = 'homework-config-v1';

function loadConfigFromStorage(): GitHubConfig | null {
  if (!browser) return null;
  const raw = localStorage.getItem(CONFIG_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (parsed?.owner && parsed?.repo && parsed?.token) return parsed;
  } catch {
    /* fall through */
  }
  return null;
}

function uuid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

class AppState {
  config = $state<GitHubConfig | null>(loadConfigFromStorage());
  items = $state<Homework[]>([]);
  subscription = $state<PushSub | null>(null);
  loading = $state(false);
  syncing = $state(false);
  error = $state('');
  initialized = $state(false);

  setConfig(c: GitHubConfig) {
    this.config = c;
    if (browser) localStorage.setItem(CONFIG_KEY, JSON.stringify(c));
    resetCache();
  }

  clearConfig() {
    this.config = null;
    this.items = [];
    this.subscription = null;
    this.initialized = false;
    if (browser) localStorage.removeItem(CONFIG_KEY);
    resetCache();
  }

  async load() {
    if (!this.config) return;
    this.loading = true;
    this.error = '';
    try {
      const { items, subscription } = await loadAll(this.config);
      this.items = items;
      this.subscription = subscription;
      this.initialized = true;
    } catch (e) {
      this.error = e instanceof Error ? e.message : '불러오기 실패';
    } finally {
      this.loading = false;
    }
  }

  private async persist() {
    if (!this.config) return;
    this.syncing = true;
    try {
      await saveAll(this.config, this.items, this.subscription);
    } catch (e) {
      this.error = e instanceof Error ? e.message : '저장 실패';
      throw e;
    } finally {
      this.syncing = false;
    }
  }

  async addItem(input: {
    url: string | null;
    memo: string;
    tags: string[];
    reminder_at?: string | null;
  }) {
    const now = new Date().toISOString();
    const item: Homework = {
      id: uuid(),
      user_id: 'local',
      url: input.url,
      source: detectSource(input.url),
      memo: input.memo,
      tags: input.tags,
      assigned_week_start: currentWeekStart(),
      done: false,
      done_at: null,
      created_at: now,
      reminder_at: input.reminder_at ?? null,
      reminder_notified: false
    };
    const prev = this.items;
    this.items = [item, ...prev];
    try {
      await this.persist();
    } catch {
      this.items = prev;
    }
  }

  async toggleDone(id: string) {
    const prev = this.items;
    const next = prev.map((i) =>
      i.id === id
        ? { ...i, done: !i.done, done_at: !i.done ? new Date().toISOString() : null }
        : i
    );
    this.items = next;
    try {
      await this.persist();
    } catch {
      this.items = prev;
    }
  }

  async deleteItem(id: string) {
    const prev = this.items;
    this.items = prev.filter((i) => i.id !== id);
    try {
      await this.persist();
    } catch {
      this.items = prev;
    }
  }

  async updateItem(id: string, patch: Partial<Homework>) {
    const prev = this.items;
    this.items = prev.map((i) => (i.id === id ? { ...i, ...patch } : i));
    try {
      await this.persist();
    } catch {
      this.items = prev;
    }
  }

  async setSubscription(sub: PushSub | null) {
    const prev = this.subscription;
    this.subscription = sub;
    try {
      await this.persist();
    } catch {
      this.subscription = prev;
    }
  }
}

export const app = new AppState();
