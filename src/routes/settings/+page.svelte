<script lang="ts">
  import { goto } from '$app/navigation';
  import { base } from '$app/paths';
  import { onMount } from 'svelte';
  import { app } from '$lib/storage.svelte';
  import { notify } from '$lib/notifications.svelte';

  let busy = $state(false);
  let message = $state('');

  onMount(() => {
    notify.init();
  });

  async function toggleNotifications() {
    if (busy) return;
    busy = true;
    message = '';
    if (app.subscription) {
      await notify.disable();
      message = '알림을 껐어요.';
    } else {
      const r = await notify.enable();
      if (r.ok) message = '알림이 켜졌어요.';
      else message = r.error || '알림 켜기 실패';
    }
    busy = false;
  }

  async function testNotification() {
    await notify.testLocal();
  }

  function disconnect() {
    if (confirm('연결을 끊을까요? PAT가 이 기기에서 지워집니다. 데이터는 GitHub에 남아있어요.')) {
      app.clearConfig();
      goto(`${base}/`);
    }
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
  <h1 class="text-base font-semibold">설정</h1>
  <div class="w-8"></div>
</header>

<main class="px-5 py-6 space-y-8">
  <!-- 알림 -->
  <section>
    <h2 class="mb-3 text-xs font-medium text-[color:var(--color-fg-muted)]">알림</h2>
    <div class="rounded-lg border border-[color:var(--color-border)] divide-y divide-[color:var(--color-border)]">
      <button
        onclick={toggleNotifications}
        disabled={busy || !notify.supported}
        class="flex w-full items-center justify-between px-4 py-3.5 text-left disabled:opacity-50"
      >
        <div>
          <div class="text-[15px] font-medium">푸시 알림</div>
          <div class="text-xs text-[color:var(--color-fg-muted)]">
            {#if !notify.supported}
              브라우저가 지원하지 않음
            {:else if app.subscription}
              이 기기에서 활성화됨
            {:else}
              꺼짐
            {/if}
          </div>
        </div>
        <div
          class="relative h-6 w-11 rounded-full transition-colors {app.subscription
            ? 'bg-[color:var(--color-accent)]'
            : 'bg-[color:var(--color-fg-subtle)]'}"
        >
          <div
            class="absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform {app.subscription
              ? 'translate-x-5'
              : 'translate-x-0.5'}"
          ></div>
        </div>
      </button>

      {#if app.subscription}
        <button
          onclick={testNotification}
          class="flex w-full items-center justify-between px-4 py-3.5 text-left hover:bg-[color:var(--color-bg-subtle)]"
        >
          <span class="text-[15px]">테스트 알림 보내기</span>
          <span class="text-xs text-[color:var(--color-fg-muted)]">→</span>
        </button>
      {/if}
    </div>

    {#if message}
      <p class="mt-2 text-xs text-[color:var(--color-fg-muted)]">{message}</p>
    {/if}
  </section>

  <!-- 연결 -->
  <section>
    <h2 class="mb-3 text-xs font-medium text-[color:var(--color-fg-muted)]">GitHub 연결</h2>
    <div class="rounded-lg border border-[color:var(--color-border)] p-4">
      <div class="text-[15px] font-medium">
        {app.config?.owner}/{app.config?.repo}
      </div>
      <div class="mt-1 text-xs text-[color:var(--color-fg-muted)]">
        데이터는 이 repo의 data.json에 저장됩니다.
      </div>
      <button
        onclick={disconnect}
        class="mt-4 text-sm text-[color:var(--color-warning)] underline"
      >
        연결 끊기
      </button>
    </div>
  </section>

  <!-- 정보 -->
  <section class="pb-12 text-xs text-[color:var(--color-fg-subtle)]">
    <p>숙제장 v0.1</p>
  </section>
</main>
