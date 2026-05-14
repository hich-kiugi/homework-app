<script lang="ts">
  import type { Homework } from '$lib/types';
  import { weeksOld } from '$lib/week';
  import { app } from '$lib/storage.svelte';
  import { SOURCE_EMOJI } from '$lib/source';

  // 묵은 순(오래된 주차가 위) → 같은 주차 내 최신순
  const sorted = $derived(
    [...app.items]
      .filter((i) => !i.done)
      .sort((a, b) => {
        if (a.assigned_week_start !== b.assigned_week_start) {
          return a.assigned_week_start.localeCompare(b.assigned_week_start);
        }
        return b.created_at.localeCompare(a.created_at);
      })
  );

  type Group = { weekStart: string; weeksOld: number; items: Homework[] };
  const grouped = $derived.by<Group[]>(() => {
    const map = new Map<string, Homework[]>();
    for (const it of sorted) {
      const arr = map.get(it.assigned_week_start) ?? [];
      arr.push(it);
      map.set(it.assigned_week_start, arr);
    }
    return [...map.entries()].map(([weekStart, items]) => ({
      weekStart,
      weeksOld: weeksOld(weekStart),
      items
    }));
  });

  function groupLabel(g: Group): string {
    if (g.weeksOld === 0) return '이번 주 추가';
    if (g.weeksOld === 1) return '지난주에서 넘어옴';
    return `${g.weeksOld}주 묵음`;
  }

  function groupIcon(g: Group): string {
    if (g.weeksOld === 0) return '';
    if (g.weeksOld >= 3) return '⚠';
    return '🔁';
  }

  function shortUrl(url: string): string {
    try {
      const u = new URL(url);
      return u.host.replace(/^www\./, '') + u.pathname.slice(0, 20);
    } catch {
      return url;
    }
  }

  function formatReminder(iso: string): string {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    const now = new Date();
    const sameDay =
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate();
    const time = d.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false });
    if (sameDay) return `오늘 ${time}`;
    const tomorrow = new Date(now);
    tomorrow.setDate(now.getDate() + 1);
    if (
      d.getFullYear() === tomorrow.getFullYear() &&
      d.getMonth() === tomorrow.getMonth() &&
      d.getDate() === tomorrow.getDate()
    ) {
      return `내일 ${time}`;
    }
    return `${d.getMonth() + 1}/${d.getDate()} ${time}`;
  }
</script>

<header
  class="sticky top-0 z-10 flex items-center justify-between border-b border-[color:var(--color-border)] bg-[color:var(--color-bg)]/95 px-5 py-3 backdrop-blur"
>
  <h1 class="flex items-center gap-2 text-lg font-semibold tracking-tight">
    숙제장
    {#if app.syncing}
      <span class="text-xs font-normal text-[color:var(--color-fg-subtle)]">저장 중…</span>
    {/if}
  </h1>
  <a
    href="settings/"
    class="rounded-full p-1.5 text-[color:var(--color-fg-muted)] hover:bg-[color:var(--color-bg-subtle)] hover:text-[color:var(--color-fg)]"
    aria-label="설정"
    title="설정"
  >
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  </a>
</header>

<main class="px-5 py-5 pb-24">
  {#if app.error}
    <div class="mt-6 rounded-lg border border-[color:var(--color-warning)] p-4 text-sm">
      <p class="text-[color:var(--color-warning)]">{app.error}</p>
      <button class="mt-2 text-xs underline" onclick={() => app.load()}>다시 시도</button>
    </div>
  {/if}

  {#if sorted.length === 0 && !app.error}
    <div class="mt-24 text-center text-[color:var(--color-fg-muted)]">
      <p class="text-base leading-relaxed">
        {#if app.items.some((i) => i.done)}
          이번 주 숙제 끝! 🎉
        {:else}
          여기에 숙제가 쌓일 거예요.<br />
          +로 새 숙제를 추가해보세요.
        {/if}
      </p>
    </div>
  {:else}
    {#each grouped as g (g.weekStart)}
      <section class="mb-6">
        <h2
          class="mb-2 flex items-center gap-1.5 text-xs font-medium text-[color:var(--color-fg-muted)]"
        >
          <span>{groupLabel(g)}</span>
          <span class="text-[color:var(--color-fg-subtle)]">({g.items.length})</span>
          {#if groupIcon(g)}
            <span class={g.weeksOld >= 3 ? 'text-[color:var(--color-warning)]' : ''}
              >{groupIcon(g)}</span
            >
          {/if}
        </h2>

        <ul class="space-y-1">
          {#each g.items as item (item.id)}
            <li
              class="flex items-start gap-3 rounded-lg px-2 py-3 transition-colors hover:bg-[color:var(--color-bg-subtle)]"
            >
              <button
                class="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-[color:var(--color-fg-subtle)] hover:border-[color:var(--color-fg)]"
                aria-label="완료 표시"
                onclick={() => app.toggleDone(item.id)}
              ></button>

              {#if item.url}
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  class="flex-1 text-left"
                  aria-label="원본 열기"
                >
                  <div class="flex items-baseline gap-1.5">
                    <span class="text-base leading-none">{SOURCE_EMOJI[item.source]}</span>
                    <span class="text-[15px] font-medium leading-snug text-[color:var(--color-fg)]"
                      >{item.memo}</span
                    >
                  </div>
                  <div class="mt-0.5 truncate text-xs text-[color:var(--color-fg-subtle)]">
                    {shortUrl(item.url)}
                  </div>
                  {#if item.tags.length > 0 || item.reminder_at}
                    <div class="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                      {#if item.reminder_at}
                        <span class="text-xs text-[color:var(--color-fg)]">
                          ⏰ {formatReminder(item.reminder_at)}
                        </span>
                      {/if}
                      {#each item.tags as tag}
                        <span class="text-xs text-[color:var(--color-fg-muted)]">#{tag}</span>
                      {/each}
                    </div>
                  {/if}
                </a>
              {:else}
                <div class="flex-1 text-left">
                  <div class="flex items-baseline gap-1.5">
                    <span class="text-base leading-none">{SOURCE_EMOJI[item.source]}</span>
                    <span class="text-[15px] font-medium leading-snug text-[color:var(--color-fg)]"
                      >{item.memo}</span
                    >
                  </div>
                  {#if item.tags.length > 0 || item.reminder_at}
                    <div class="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                      {#if item.reminder_at}
                        <span class="text-xs text-[color:var(--color-fg)]">
                          ⏰ {formatReminder(item.reminder_at)}
                        </span>
                      {/if}
                      {#each item.tags as tag}
                        <span class="text-xs text-[color:var(--color-fg-muted)]">#{tag}</span>
                      {/each}
                    </div>
                  {/if}
                </div>
              {/if}
            </li>
          {/each}
        </ul>
      </section>
    {/each}
  {/if}

  {#if app.items.some((i) => i.done)}
    <a
      href="done/"
      class="mx-auto mt-8 flex w-fit items-center gap-1.5 rounded-full px-4 py-2 text-sm text-[color:var(--color-fg-muted)] hover:bg-[color:var(--color-bg-subtle)] hover:text-[color:var(--color-fg)]"
    >
      <span>완료한 숙제 {app.items.filter((i) => i.done).length}개</span>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="9 18 15 12 9 6" />
      </svg>
    </a>
  {/if}
</main>

<a
  href="add/"
  class="fixed bottom-6 right-6 flex h-14 w-14 items-center justify-center rounded-full bg-[color:var(--color-accent)] text-white shadow-lg shadow-black/15 transition-transform active:scale-95"
  style="right: max(1.5rem, calc((100vw - 28rem) / 2 + 1.5rem))"
  aria-label="새 숙제 추가"
>
  <svg
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    <line x1="12" y1="5" x2="12" y2="19" />
    <line x1="5" y1="12" x2="19" y2="12" />
  </svg>
</a>
