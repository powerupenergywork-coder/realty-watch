export type User = { id: number; telegramId: number; telegramUsername: string | null; plan: string };
export type Source = { id: number; topicId: number; type: string; config: Record<string, string>; status: string };
export type Topic = { id: number; title: string; description: string | null; entityType: string; entityName: string | null; status: string; frequency: string; createdAt: string; sources: Source[] };
export type DigestRun = { id: number; runDate: string; itemsFound: number; status: string; errorMessage: string | null };

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(path, { credentials: 'include', ...options, headers: { 'Content-Type': 'application/json', ...options?.headers } });
  if (!res.ok) {
    const body = await res.json().catch(() => ({})) as Record<string, string>;
    throw new Error(body['error'] ?? `Ошибка ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  me: () => request<User>('/api/me'),

  authTelegram: (data: Record<string, string | number>) =>
    request<{ ok: boolean; user: User }>('/api/auth/telegram', { method: 'POST', body: JSON.stringify(data) }),

  logout: () => request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),

  getTopics: () => request<Topic[]>('/api/topics'),

  createTopic: (body: { title: string; description?: string; entityType?: string; entityName?: string }) =>
    request<Topic>('/api/topics', { method: 'POST', body: JSON.stringify(body) }),

  addSource: (topicId: number, body: { type: string; config: Record<string, string> }) =>
    request<Source>(`/api/topics/${topicId}/sources`, { method: 'POST', body: JSON.stringify(body) }),

  setTopicStatus: (topicId: number, status: 'active' | 'paused') =>
    request<{ ok: boolean }>(`/api/topics/${topicId}`, { method: 'PATCH', body: JSON.stringify({ status }) }),

  deleteTopic: (topicId: number) =>
    request<{ ok: boolean }>(`/api/topics/${topicId}`, { method: 'DELETE' }),

  getDigests: (topicId: number) =>
    request<DigestRun[]>(`/api/topics/${topicId}/digests`),
};
