export type Source = 'instagram' | 'youtube' | 'tiktok' | 'twitter' | 'note' | 'etc';

export type Homework = {
  id: string;
  user_id: string;
  url: string | null;
  source: Source;
  memo: string;
  tags: string[];
  assigned_week_start: string;
  done: boolean;
  done_at: string | null;
  created_at: string;
  reminder_at?: string | null;       // ISO 8601 with offset, 예: "2026-05-20T09:00:00+09:00"
  reminder_notified?: boolean;        // cron이 푸시 발송 후 true
};

export type PushSub = {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
};

export const SOURCE_LABEL: Record<Source, string> = {
  instagram: 'Instagram',
  youtube: 'YouTube',
  tiktok: 'TikTok',
  twitter: 'Twitter',
  note: '메모',
  etc: '링크'
};
