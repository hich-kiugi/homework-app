<script lang="ts">
  import { goto } from '$app/navigation';
  import { base } from '$app/paths';
  import { app } from '$lib/storage.svelte';
  import { detectSource, SOURCE_EMOJI } from '$lib/source';

  let url = $state('');
  let memo = $state('');
  let tagsInput = $state('');
  let reminderLocal = $state(''); // <input type="datetime-local"> 값
  let busy = $state(false);
  let error = $state('');

  const previewSource = $derived(detectSource(url));

  function parseTags(raw: string): string[] {
    return raw
      .split(/[\s,]+/)
      .map((t) => t.replace(/^#/, '').trim())
      .filter(Boolean);
  }

  // 현재 입력칸의 태그
  const currentTags = $derived(parseTags(tagsInput));

  // 기존 모든 태그 (빈도순)
  const allTags = $derived.by(() => {
    const counts = new Map<string, number>();
    for (const item of app.items) {
      for (const t of item.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([t]) => t);
  });

  // 추천: 아직 안 고른 것
  const suggested = $derived(allTags.filter((t) => !currentTags.includes(t)));

  function toggleTag(tag: string) {
    const set = new Set(currentTags);
    if (set.has(tag)) set.delete(tag);
    else set.add(tag);
    tagsInput = [...set].map((t) => `#${t}`).join(' ');
  }

  function toIsoKst(local: string): string | null {
    if (!local) return null;
    return `${local}:00+09:00`;
  }

  async function submit(e: Event) {
    e.preventDefault();
    if (busy) return;
    const trimmedMemo = memo.trim();
    if (!trimmedMemo) {
      error = '메모를 입력해주세요';
      return;
    }
    busy = true;
    error = '';
    try {
      await app.addItem({
        url: url.trim() || null,
        memo: trimmedMemo,
        tags: parseTags(tagsInput),
        reminder_at: toIsoKst(reminderLocal)
      });
      if (app.error) {
        error = app.error;
        busy = false;
        return;
      }
      goto(`${base}/`);
    } catch (e) {
      error = e instanceof Error ? e.message : '저장 실패';
      busy = false;
    }
  }

  function cancel() {
    history.length > 1 ? history.back() : goto(`${base}/`);
  }
</script>

<header
  class="sticky top-0 z-10 flex items-center justify-between border-b border-[color:var(--color-border)] bg-[color:var(--color-bg)]/95 px-5 py-3 backdrop-blur"
>
  <button
    onclick={cancel}
    class="rounded-full p-1.5 text-[color:var(--color-fg-muted)] hover:text-[color:var(--color-fg)]"
    aria-label="뒤로"
  >
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <line x1="19" y1="12" x2="5" y2="12" />
      <polyline points="12 19 5 12 12 5" />
    </svg>
  </button>
  <h1 class="text-base font-semibold">새 숙제</h1>
  <div class="w-8"></div>
</header>

<main class="px-5 py-5">
  <form onsubmit={submit} class="space-y-5">
    <div>
      <label class="block text-xs font-medium text-[color:var(--color-fg-muted)]"
        >링크 <span class="font-normal text-[color:var(--color-fg-subtle)]">(선택)</span></label
      >
      <input
        bind:value={url}
        type="url"
        placeholder="https://"
        inputmode="url"
        autocomplete="off"
        class="mt-1 w-full rounded-lg border border-[color:var(--color-border)] bg-white px-3 py-2.5 text-base outline-none focus:border-[color:var(--color-fg)]"
      />
      {#if url}
        <p class="mt-1 text-xs text-[color:var(--color-fg-muted)]">
          {SOURCE_EMOJI[previewSource]} {previewSource}
        </p>
      {/if}
    </div>

    <div>
      <label class="block text-xs font-medium text-[color:var(--color-fg-muted)]">메모</label>
      <input
        bind:value={memo}
        type="text"
        required
        autofocus
        placeholder="뭘 해야 하는지 한 줄로"
        class="mt-1 w-full rounded-lg border border-[color:var(--color-border)] bg-white px-3 py-2.5 text-base outline-none focus:border-[color:var(--color-fg)]"
      />
    </div>

    <div>
      <label class="block text-xs font-medium text-[color:var(--color-fg-muted)]">태그</label>
      <input
        bind:value={tagsInput}
        type="text"
        placeholder="#맛집 #영상참고"
        class="mt-1 w-full rounded-lg border border-[color:var(--color-border)] bg-white px-3 py-2.5 text-base outline-none focus:border-[color:var(--color-fg)]"
      />

      {#if currentTags.length > 0}
        <div class="mt-2 flex flex-wrap gap-1.5">
          {#each currentTags as t}
            <button
              type="button"
              onclick={() => toggleTag(t)}
              class="rounded-full bg-[color:var(--color-accent)] px-2.5 py-1 text-xs font-medium text-white"
            >
              #{t} ✕
            </button>
          {/each}
        </div>
      {/if}

      {#if suggested.length > 0}
        <div class="mt-2">
          <p class="mb-1.5 text-xs text-[color:var(--color-fg-subtle)]">기존 태그</p>
          <div class="flex flex-wrap gap-1.5">
            {#each suggested as t}
              <button
                type="button"
                onclick={() => toggleTag(t)}
                class="rounded-full border border-[color:var(--color-border)] bg-white px-2.5 py-1 text-xs text-[color:var(--color-fg-muted)] hover:border-[color:var(--color-fg)] hover:text-[color:var(--color-fg)]"
              >
                #{t}
              </button>
            {/each}
          </div>
        </div>
      {/if}
    </div>

    <div>
      <label class="block text-xs font-medium text-[color:var(--color-fg-muted)]"
        >알림 시간 <span class="font-normal text-[color:var(--color-fg-subtle)]"
          >(선택)</span
        ></label
      >
      <input
        bind:value={reminderLocal}
        type="datetime-local"
        class="mt-1 w-full rounded-lg border border-[color:var(--color-border)] bg-white px-3 py-2.5 text-base outline-none focus:border-[color:var(--color-fg)]"
      />
      <p class="mt-1 text-xs text-[color:var(--color-fg-subtle)]">
        설정한 시간에 배너 알림이 와요. (배포 + 알림 켜기 필요)
      </p>
    </div>

    <button
      type="submit"
      disabled={busy || !memo.trim()}
      class="w-full rounded-lg bg-[color:var(--color-accent)] py-3 text-base font-medium text-white disabled:opacity-50"
    >
      {busy ? '저장 중…' : '저장'}
    </button>

    {#if error}
      <p class="text-sm text-[color:var(--color-warning)]">{error}</p>
    {/if}
  </form>
</main>
