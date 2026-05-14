<script lang="ts">
  import '../app.css';
  import { onMount } from 'svelte';
  import { app } from '$lib/storage.svelte';
  import { notify } from '$lib/notifications.svelte';
  import Setup from '$lib/Setup.svelte';

  let { children } = $props();

  onMount(() => {
    if (app.config && !app.initialized) {
      app.load();
    }
    notify.init();
  });
</script>

<div class="mx-auto min-h-dvh max-w-md">
  {#if !app.config}
    <Setup />
  {:else if app.loading && !app.initialized}
    <div
      class="flex min-h-dvh items-center justify-center text-sm text-[color:var(--color-fg-muted)]"
    >
      불러오는 중…
    </div>
  {:else}
    {@render children()}
  {/if}
</div>
