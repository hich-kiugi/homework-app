<script lang="ts">
  import { goto } from '$app/navigation';
  import { base } from '$app/paths';
  import { app } from '$lib/storage.svelte';
  import { detectSource, SOURCE_EMOJI } from '$lib/source';

  let mode = $state<'link' | 'note'>('link');
  let url = $state('');
  let memo = $state('');
  let tagsInput = $state('');
  let reminderLocal = $state(''); // <input type="datetime-local"> 값
  let busy = $state(false);
  let error = $state('');

  // datetime-local 값 ("2026-05-20T09:00") → ISO with KST offset
  function toIsoKst(local: string): string | null {
    if (!local) return null;
    return `${local}:00+09:00`;
  }

  const previewSource = $derived(detectSource(url));

  // URL 붙여넣으면 자동으로 링크 모드로
  $effect(() => {
    if (url && mode === 'note') mode = 'link';
  });

  function parseTags(raw: string): string[] {
    return raw
      .split(/[\s,]+/)
      .map((t) => t.replace(/^#/, '').trim())
      .filter(Boolean);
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
    const finalUrl = mode === 'link' && url.trim() ? url.trim() : null;
    try {
      await app.addItem({
        url: finalUrl,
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
  <div class="mb-5 flex gap-2 rounded-lg bg-[color:var(--color-bg-subtle)] p-1">
    <button
      type="button"
      class="flex-1 rounded-md py-2 text-sm font-medium transition-colors {mode === 'link'
        ? 'bg-white shadow-sm text-[color:var(--color-fg)]'
        : 'text-[color:var(--color-fg-muted)]'}"
      onclick={() => (mode = 'link')}>🔗 링크</button
    >
    <button
      type="button"
      class="flex-1 rounded-md py-2 text-sm font-medium transition-colors {mode === 'note'
        ? 'bg-white shadow-sm text-[color:var(--color-fg)]'
        : 'text-[color:var(--color-fg-muted)]'}"
      onclick={() => {
        mode = 'note';
        url = '';
      }}>📝 메모</button
    >
  </div>

  <form onsubmit={submit} class="space-y-4">
    {#if mode === 'link'}
      <div>
        <label class="block text-xs font-medium text-[color:var(--color-fg-muted)]">링크</label>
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
    {/if}

    <div>
      <label class="block text-xs font-medium text-[color:var(--color-fg-muted)]">메모</label>
      <input
        bind:value={memo}
        type="text"
        required
        autofocus
        placeholder={mode === 'link' ? '한 줄 메모' : '뭘 해야 하는지'}
        class="mt-1 w-full rounded-lg border border-[color:var(--color-border)] bg-white px-3 py-2.5 text-base outline-none focus:border-[color:var(--color-fg)]"
      />
    </div>

    <div>
      <label class="block text-xs font-medium text-[color:var(--color-fg-muted)]"
        >태그 <span class="font-normal text-[color:var(--color-fg-subtle)]"
          >(쉼표 또는 공백으로 구분)</span
        ></label
      >
      <input
        bind:value={tagsInput}
        type="text"
        placeholder="#맛집 #영상참고"
        class="mt-1 w-full rounded-lg border border-[color:var(--color-border)] bg-white px-3 py-2.5 text-base outline-none focus:border-[color:var(--color-fg)]"
      />
    </div>

    <div>
      <label class="block text-xs font-medium text-[color:var(--color-fg-muted)]"
        >알림 시간 <span class="font-normal text-[color:var(--color-fg-subtle)]">(선택)</span></label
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
      class="mt-4 w-full rounded-lg bg-[color:var(--color-accent)] py-3 text-base font-medium text-white disabled:opacity-50"
    >
      {busy ? '저장 중…' : '저장'}
    </button>

    {#if error}
      <p class="text-sm text-[color:var(--color-warning)]">{error}</p>
    {/if}
  </form>
</main>
