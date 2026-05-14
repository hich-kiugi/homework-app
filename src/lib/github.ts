// GitHub Contents API — data.json을 private repo에 읽고 씀.

export type GitHubConfig = {
  owner: string;
  repo: string;
  token: string;
};

const BASE = 'https://api.github.com';

function authHeaders(token: string): HeadersInit {
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28'
  };
}

// UTF-8 ↔ base64
function toBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

function fromBase64(b64: string): string {
  const bin = atob(b64.replace(/\s/g, ''));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export type GitHubError = Error & { status?: number };

function makeError(message: string, status?: number): GitHubError {
  const err = new Error(message) as GitHubError;
  err.status = status;
  return err;
}

export async function getAuthenticatedUser(token: string): Promise<{ login: string }> {
  const r = await fetch(`${BASE}/user`, { headers: authHeaders(token) });
  if (r.status === 401) throw makeError('PAT가 유효하지 않습니다', 401);
  if (!r.ok) throw makeError(`GitHub 인증 실패 (${r.status})`, r.status);
  return r.json();
}

export async function getRepo(config: GitHubConfig): Promise<{ private: boolean }> {
  const r = await fetch(`${BASE}/repos/${config.owner}/${config.repo}`, {
    headers: authHeaders(config.token)
  });
  if (r.status === 404)
    throw makeError(`repo를 찾을 수 없습니다: ${config.owner}/${config.repo}`, 404);
  if (!r.ok) throw makeError(`repo 접근 실패 (${r.status})`, r.status);
  return r.json();
}

export type FileBlob = { content: string; sha: string };

export async function readFile(
  config: GitHubConfig,
  path: string
): Promise<FileBlob | null> {
  const r = await fetch(
    `${BASE}/repos/${config.owner}/${config.repo}/contents/${encodeURIComponent(path)}`,
    { headers: authHeaders(config.token), cache: 'no-store' }
  );
  if (r.status === 404) return null;
  if (!r.ok) throw makeError(`읽기 실패 (${r.status})`, r.status);
  const data = await r.json();
  return { content: fromBase64(data.content), sha: data.sha };
}

export async function writeFile(
  config: GitHubConfig,
  path: string,
  content: string,
  sha: string | null,
  message: string
): Promise<{ sha: string }> {
  const body: Record<string, unknown> = {
    message,
    content: toBase64(content)
  };
  if (sha) body.sha = sha;

  const r = await fetch(
    `${BASE}/repos/${config.owner}/${config.repo}/contents/${encodeURIComponent(path)}`,
    {
      method: 'PUT',
      headers: {
        ...authHeaders(config.token),
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body)
    }
  );
  if (!r.ok) {
    const text = await r.text();
    throw makeError(`쓰기 실패 (${r.status}): ${text.slice(0, 120)}`, r.status);
  }
  const data = await r.json();
  return { sha: data.content.sha };
}
