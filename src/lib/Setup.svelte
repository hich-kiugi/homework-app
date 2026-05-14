<script lang="ts">
  import { app } from './storage.svelte';
  import { getAuthenticatedUser, getRepo } from './github';

  let username = $state('');
  let repo = $state('homework-data');
  let token = $state('');
  let busy = $state(false);
  let error = $state('');
  let showHelp = $state(false);

  async function submit(e: Event) {
    e.preventDefault();
    if (busy) return;
    busy = true;
    error = '';

    try {
      const user = await getAuthenticatedUser(token.trim());
      const owner = username.trim() || user.login;
      const config = { owner, repo: repo.trim(), token: token.trim() };

      // repo 존재 확인
      await getRepo(config);

      app.setConfig(config);
      await app.load();

      if (app.error) {
        error = app.error;
        app.clearConfig();
      }
    } catch (e) {
      error = e instanceof Error ? e.message : '셋업 실패';
    } finally {
      busy = false;
    }
  }
</script>

<div class="flex min-h-dvh flex-col px-6 py-10">
  <div class="mx-auto w-full max-w-sm">
    <h1 class="text-2xl font-semibold tracking-tight">숙제장</h1>
    <p class="mt-2 text-sm text-[color:var(--color-fg-muted)]">
      데이터는 본인 GitHub private repo에 저장됩니다.<br />
      한 번만 설정하면 폰·PC 어디서나 같은 메모장.
    </p>

    <button
      type="button"
      class="mt-4 text-xs text-[color:var(--color-fg-muted)] underline"
      onclick={() => (showHelp = !showHelp)}
    >
      {showHelp ? '안내 접기' : '셋업 안내 보기'}
    </button>

    {#if showHelp}
      <ol
        class="mt-3 space-y-3 rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-bg-subtle)] p-4 text-xs leading-relaxed text-[color:var(--color-fg-muted)]"
      >
        <li>
          <strong class="text-[color:var(--color-fg)]">1. 데이터 repo 만들기</strong><br />
          GitHub →
          <a
            class="underline"
            href="https://github.com/new"
            target="_blank"
            rel="noopener noreferrer">New repository</a
          > → 이름 자유 (예: <code class="rounded bg-white px-1">homework-data</code>) → Private
          체크 → README 옵션 켜기 → Create.
        </li>
        <li>
          <strong class="text-[color:var(--color-fg)]">2. Fine-grained PAT 발급</strong><br />
          <a
            class="underline"
            href="https://github.com/settings/personal-access-tokens/new"
            target="_blank"
            rel="noopener noreferrer">Settings → Developer settings → Fine-grained tokens</a
          > → Generate new token.
          <br />
          - Repository access: <em>Only select repositories</em> → 위에서 만든 repo 선택
          <br />
          - Repository permissions → <strong>Contents: Read and write</strong>
          <br />
          - Generate → 표시된 토큰 복사 (한 번만 보임)
        </li>
        <li>
          <strong class="text-[color:var(--color-fg)]">3. 아래에 입력</strong><br />
          username은 비워두면 PAT로 자동 감지.
        </li>
      </ol>
    {/if}

    <form onsubmit={submit} class="mt-6 space-y-3">
      <div>
        <label class="block text-xs font-medium text-[color:var(--color-fg-muted)]"
          >GitHub 사용자명 <span class="font-normal text-[color:var(--color-fg-subtle)]"
            >(선택)</span
          ></label
        >
        <input
          bind:value={username}
          placeholder="비우면 자동 감지"
          autocomplete="username"
          class="mt-1 w-full rounded-lg border border-[color:var(--color-border)] bg-white px-3 py-2.5 text-base outline-none focus:border-[color:var(--color-fg)]"
        />
      </div>

      <div>
        <label class="block text-xs font-medium text-[color:var(--color-fg-muted)]"
          >데이터 repo 이름</label
        >
        <input
          bind:value={repo}
          required
          class="mt-1 w-full rounded-lg border border-[color:var(--color-border)] bg-white px-3 py-2.5 text-base outline-none focus:border-[color:var(--color-fg)]"
        />
      </div>

      <div>
        <label class="block text-xs font-medium text-[color:var(--color-fg-muted)]"
          >Personal Access Token</label
        >
        <input
          type="password"
          bind:value={token}
          required
          placeholder="github_pat_…"
          autocomplete="off"
          class="mt-1 w-full rounded-lg border border-[color:var(--color-border)] bg-white px-3 py-2.5 text-base outline-none focus:border-[color:var(--color-fg)]"
        />
      </div>

      <button
        type="submit"
        disabled={busy || !token || !repo}
        class="mt-2 w-full rounded-lg bg-[color:var(--color-accent)] py-3 text-base font-medium text-white disabled:opacity-50"
      >
        {busy ? '연결 중…' : '시작하기'}
      </button>

      {#if error}
        <p class="text-sm text-[color:var(--color-warning)]">{error}</p>
      {/if}
    </form>

    <p class="mt-6 text-xs leading-relaxed text-[color:var(--color-fg-subtle)]">
      PAT는 이 브라우저의 localStorage에만 저장됩니다. 서버로 전송되지 않습니다.
    </p>
  </div>
</div>
