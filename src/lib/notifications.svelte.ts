import { browser } from '$app/environment';
import { base } from '$app/paths';
import { app } from './storage.svelte';
import type { PushSub } from './types';

// VAPID public key — SvelteKit $env/static/public 으로 빌드 시 주입.
// 공개해도 무방한 키 (web-push 설계상).
import { PUBLIC_VAPID_KEY as INJECTED } from '$env/static/public';
export const VAPID_PUBLIC_KEY = INJECTED || '';

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  const arr = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) arr[i] = raw.charCodeAt(i);
  return arr;
}

class NotificationState {
  supported = $state(false);
  permission = $state<NotificationPermission>('default');
  registering = $state(false);
  swRegistration = $state<ServiceWorkerRegistration | null>(null);

  async init() {
    if (!browser) return;
    this.supported =
      'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
    if (!this.supported) return;
    this.permission = Notification.permission;

    try {
      const reg = await navigator.serviceWorker.register(`${base}/service-worker.js`, {
        scope: `${base}/`
      });
      this.swRegistration = reg;
    } catch (err) {
      console.error('Service worker registration failed', err);
    }
  }

  async enable(): Promise<{ ok: boolean; error?: string }> {
    if (!this.supported) return { ok: false, error: '이 브라우저는 알림을 지원하지 않아요' };
    if (!this.swRegistration) await this.init();
    if (!this.swRegistration) return { ok: false, error: 'Service worker 등록 실패' };
    if (!VAPID_PUBLIC_KEY) {
      return { ok: false, error: '아직 VAPID 키가 설정되지 않았어요 (배포 후 사용 가능)' };
    }

    this.registering = true;
    try {
      const perm = await Notification.requestPermission();
      this.permission = perm;
      if (perm !== 'granted') return { ok: false, error: '알림 권한이 거부됐어요' };

      const existing = await this.swRegistration.pushManager.getSubscription();
      if (existing) await existing.unsubscribe();

      const sub = await this.swRegistration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY)
      });
      const json = sub.toJSON() as PushSub;
      await app.setSubscription(json);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : '구독 실패' };
    } finally {
      this.registering = false;
    }
  }

  async disable(): Promise<void> {
    if (this.swRegistration) {
      const existing = await this.swRegistration.pushManager.getSubscription();
      if (existing) await existing.unsubscribe();
    }
    await app.setSubscription(null);
  }

  async testLocal(): Promise<void> {
    if (!this.swRegistration) return;
    await this.swRegistration.showNotification('🔔 테스트 알림', {
      body: '알림이 정상 작동합니다.',
      icon: `${base}/favicon.svg`,
      tag: 'test'
    });
  }
}

export const notify = new NotificationState();
