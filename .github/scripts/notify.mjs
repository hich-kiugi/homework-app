// GitHub Actions에서 매 30분마다 실행.
// 1) data.json 읽고 → 만기된 항목별 알림 발송
// 2) 토요일 09:00 KST 이후 첫 실행이면 → 주간 리뷰 알림 발송 (주1회)
// 3) 변경사항 있으면 data.json 저장

import { Buffer } from 'node:buffer';
import webpush from 'web-push';

const {
  GH_TOKEN,
  DATA_OWNER,
  DATA_REPO,
  VAPID_PUBLIC,
  VAPID_PRIVATE,
  VAPID_SUBJECT
} = process.env;

if (!GH_TOKEN || !DATA_OWNER || !DATA_REPO || !VAPID_PUBLIC || !VAPID_PRIVATE) {
  console.error('환경변수 누락. 필요: GH_TOKEN, DATA_OWNER, DATA_REPO, VAPID_PUBLIC, VAPID_PRIVATE');
  process.exit(1);
}

webpush.setVapidDetails(
  VAPID_SUBJECT || 'mailto:noreply@example.com',
  VAPID_PUBLIC,
  VAPID_PRIVATE
);

const API = 'https://api.github.com';
const PATH = 'data.json';

async function gh(method, path, body) {
  const r = await fetch(`${API}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${GH_TOKEN}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      ...(body && { 'Content-Type': 'application/json' })
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store'
  });
  if (!r.ok) {
    const text = await r.text();
    throw new Error(`${method} ${path} → ${r.status} ${text.slice(0, 200)}`);
  }
  return r.json();
}

async function readData() {
  const data = await gh('GET', `/repos/${DATA_OWNER}/${DATA_REPO}/contents/${PATH}`);
  const content = Buffer.from(data.content, 'base64').toString('utf-8');
  return { parsed: JSON.parse(content), sha: data.sha };
}

async function writeData(content, sha) {
  return gh('PUT', `/repos/${DATA_OWNER}/${DATA_REPO}/contents/${PATH}`, {
    message: `notify ${new Date().toISOString()}`,
    content: Buffer.from(content, 'utf-8').toString('base64'),
    sha
  });
}

// ─── KST 시간 유틸 ───
function nowKstParts() {
  const offsetMs = 9 * 60 * 60 * 1000;
  const d = new Date(Date.now() + offsetMs);
  const day = d.getUTCDay(); // 0=일, 1=월, ..., 6=토
  const offset = day === 0 ? -6 : 1 - day;
  const monday = new Date(d);
  monday.setUTCDate(d.getUTCDate() + offset);
  return {
    day,
    hour: d.getUTCHours(),
    weekStart: monday.toISOString().slice(0, 10)
  };
}

function shouldSendWeekly(parsed) {
  const { day, hour, weekStart } = nowKstParts();
  if (day !== 6) return false; // 토요일 아님
  if (hour < 9) return false; // KST 09:00 이전
  return parsed.last_weekly_at !== weekStart; // 이번 주 이미 보냈으면 skip
}

// ─── 본격 처리 ───
const { parsed, sha } = await readData();
let sub = parsed.push_subscription;

if (!sub) {
  console.log('구독 없음 — 종료');
  process.exit(0);
}

const now = Date.now();
const due = [];
for (const item of parsed.items ?? []) {
  if (item.done) continue;
  if (item.reminder_notified) continue;
  if (!item.reminder_at) continue;
  const t = new Date(item.reminder_at).getTime();
  if (Number.isNaN(t)) continue;
  if (t > now) continue;
  due.push(item);
}

console.log(`만기된 항목 알림: ${due.length}건`);

let changed = false;
let subExpired = false;

for (const item of due) {
  if (subExpired) break;
  const payload = JSON.stringify({
    title: '🔔 숙제장',
    body: item.memo,
    url: item.url || '/',
    tag: 'item-' + item.id
  });
  try {
    await webpush.sendNotification(sub, payload);
    item.reminder_notified = true;
    changed = true;
    console.log(`✓ ${item.memo}`);
  } catch (e) {
    const code = e?.statusCode;
    if (code === 404 || code === 410) {
      console.log('구독 만료 — push_subscription 비웁니다');
      parsed.push_subscription = null;
      sub = null;
      subExpired = true;
      changed = true;
    } else {
      console.error(`✗ ${item.memo}: ${e.message}`);
    }
  }
}

// 주간 리뷰 알림 (토요일 09:00+ KST, 주1회)
if (!subExpired && parsed.push_subscription && shouldSendWeekly(parsed)) {
  const { weekStart } = nowKstParts();
  const undone = (parsed.items ?? []).filter((i) => !i.done).length;
  const body =
    undone > 0
      ? `이번 주 처리할 숙제 ${undone}개`
      : '이번 주 다 끝났어요. 잘했어요! 👏';
  const payload = JSON.stringify({
    title: '🔔 숙제장 — 주말 리뷰',
    body,
    url: '/',
    tag: 'weekly-' + weekStart
  });
  try {
    await webpush.sendNotification(parsed.push_subscription, payload);
    parsed.last_weekly_at = weekStart;
    changed = true;
    console.log(`✓ 주간 리뷰 발송 (${undone}건)`);
  } catch (e) {
    const code = e?.statusCode;
    if (code === 404 || code === 410) {
      console.log('주간 발송 중 구독 만료');
      parsed.push_subscription = null;
      changed = true;
    } else {
      console.error('주간 발송 실패:', e.message);
    }
  }
}

if (changed) {
  const newContent = JSON.stringify(parsed, null, 2);
  await writeData(newContent, sha);
  console.log('data.json 업데이트 완료');
} else {
  console.log('변경사항 없음 — skip');
}
