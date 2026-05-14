<script lang="ts">
  import { goto } from '$app/navigation';
  import { base } from '$app/paths';
  import { app } from '$lib/storage.svelte';
  import { SOURCE_EMOJI } from '$lib/source';

  let activeTag = $state<string | null>(null);

  // 완료된 항목 (최근 완료 순)
  const done = $derived(
    [...app.items]
      .filter((i) => i.done)
      .sort((a, b) => {
        const at = a.done_at || a.created_at;
        const bt = b.done_at || b.created_at;
        return bt.localeCompare(at);
      })
  );

  // 태그별 카운트 (빈도순)
  const tagCounts = $derived.by<Array<[string, number]>>(() => {
    const counts = new Map<string, number>();
    for (const item of done) {
      for (const t of item.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  });

  // 필터 적용
  const filtered = $derived(
    activeTag ? done.filter((i) => i.tags.includes(activeTag!)) : done
  );

  // 완료시각별 그룹 ("오늘" / "이번 주" / "이번 달" / "이전")
  type Group = { label: string; items: typeof done };
  const grouped = $derived.by<Group[]>(() => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const weekAgo = today - 7 * 24 * 3600 * 1000;
    const monthAgo = today - 30 * 24 * 3600 * 1000;

    const buckets: Record<string, typeof done> = {
      오늘: [],
      '이번 주': [],
      '이번 달': [],
      이전: []
    };
    for (const item of filtered) {
      const t = new Date(item.done_at || item.created_at).getTime();
      if (t >= today) buckets['오늘'].push(item);
      else if (t >= weekAgo) buckets['이번 주'].push(item);
      else if (t >= monthAgo) buckets['이번 달'].push(item);
      else buckets['이전'].push(item);
    }
    return (['오늘', '이번 주', '이번 달', '이전'] as const)
      .filter((label) => buckets[label].length > 0)
      .map((label) => ({ label, items: buckets[label] }));
  });

  function formatDoneAt(iso: string | null | undefined): string {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric' });
  }

  function shortUrl(url: string): string {
    try {
      const u = new URL(url);
      return u.host.replace(/^www\./, '') + u.pathname.slice(0, 20);
    } catch {
      return url;
    }
  }

  async function uncheck(id: string) {
    await app.toggleDone(id);
  }

  function back() {
    history.length > 1 ? history.back() : goto(`${base}/`);
  }
</script>

<header
  class="sticky top-0 z-10 flex items-center justify-between border-b border-[color:var(--color-border)] bg-[color:var(--color-bg)]/95 px-5 py-3 backdrop-blur"
>
  <button
    onclick={back}
    class="rounded-full p-1.5 text-[color:var(--color-fg-muted)] hover:text-[color:var(--color-fg)]"
    aria-label="뒤로"
  >
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <line x1="19" y1="12" x2="5" y2="12" />
      <polyline points="12 19 5 12 12 5" />
    </svg>
  </button>
  <h1 class="text-base font-semibold">완료한 숙제</h1>
  <div class="w-8"></div>
</header>

<main class="px-5 py-5 pb-20">
  {#if done.length === 0}
    <div class="mt-24 text-center text-[color:var(--color-fg-muted)]">
      <p class="text-base leading-relaxed">
        아직 완료한 숙제가 없어요.<br />
        체크하면 여기에 쌓입니다.
      </p>
    </div>
  {:else}
    <!-- 태그 필터 -->
    {#if tagCounts.length > 0}
      <div class="-mx-1 mb-4 flex flex-wrap gap-1">
        <button
          onclick={() => (activeTag = null)}
          class="rounded-full px-3 py-1 text-xs transition-colors {!activeTag
            ? 'bg-[color:var(--color-accent)] text-white'
            : 'bg-[color:var(--color-bg-subtle)] text-[color:var(--color-fg-muted)]'}"
        >
          전체 {done.length}
        </button>
        {#each tagCounts as [tag, count] (tag)}
          <button
            onclick={() => (activeTag = activeTag === tag ? null : tag)}
            class="rounded-full px-3 py-1 text-xs transition-colors {activeTag === tag
              ? 'bg-[color:var(--color-accent)] text-white'
              : 'bg-[color:var(--color-bg-subtle)] text-[color:var(--color-fg-muted)]'}"
          >
            #{tag} {count}
          </button>
        {/each}
      </div>
    {/if}

    {#each grouped as g (g.label)}
      <section class="mb-6">
        <h2 class="mb-2 text-xs font-medium text-[color:var(--color-fg-muted)]">
          {g.label} <span class="text-[color:var(--color-fg-subtle)]">({g.items.length})</span>
        </h2>

        <ul class="space-y-1">
          {#each g.items as item (item.id)}
            <li
              class="flex items-start gap-3 rounded-lg px-2 py-3 transition-colors hover:bg-[color:var(--color-bg-subtle)]"
            >
              <button
                class="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-[color:var(--color-fg-subtle)] bg-[color:var(--color-fg-subtle)] hover:bg-[color:var(--color-bg-subtle)] hover:border-[color:var(--color-fg)]"
                aria-label="되돌리기"
                title="되돌리기"
                onclick={() => uncheck(item.id)}
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white"
                  stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </button>

              {#if item.url}
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  class="flex-1 text-left"
                >
                  <div class="flex items-baseline gap-1.5">
                    <span class="text-base leading-none opacity-60">{SOURCE_EMOJI[item.source]}</span>
                    <span class="text-[15px] font-medium leading-snug text-[color:var(--color-fg-muted)] line-through"
                      >{item.memo}</span
                    >
                  </div>
                  <div class="mt-0.5 truncate text-xs text-[color:var(--color-fg-subtle)]">
                    {shortUrl(item.url)}
                  </div>
                  {#if item.tags.length > 0 || item.done_at}
                    <div class="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                      {#each item.tags as tag}
                        <span class="text-xs text-[color:var(--color-fg-subtle)]">#{tag}</span>
                      {/each}
                      {#if item.done_at}
                        <span class="text-xs text-[color:var(--color-fg-subtle)]"
                          >{formatDoneAt(item.done_at)} 완료</span
                        >
                      {/if}
                    </div>
                  {/if}
                </a>
              {:else}
                <div class="flex-1 text-left">
                  <div class="flex items-baseline gap-1.5">
                    <span class="text-base leading-none opacity-60">{SOURCE_EMOJI[item.source]}</span>
                    <span class="text-[15px] font-medium leading-snug text-[color:var(--color-fg-muted)] line-through"
                      >{item.memo}</span
                    >
                  </div>
                  {#if item.tags.length > 0 || item.done_at}
                    <div class="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                      {#each item.tags as tag}
                        <span class="text-xs text-[color:var(--color-fg-subtle)]">#{tag}</span>
                      {/each}
                      {#if item.done_at}
                        <span class="text-xs text-[color:var(--color-fg-subtle)]"
                          >{formatDoneAt(item.done_at)} 완료</span
                        >
                      {/if}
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
</main>
