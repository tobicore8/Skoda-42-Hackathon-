import type { Journey, User } from '../../shared/types';

const TOKEN_KEY = 'nlj.token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  const res = await fetch(path, {
    ...init,
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
  });
  if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}`), { status: res.status });
  return res.json() as Promise<T>;
}

export async function login(username: string, password: string): Promise<User> {
  const { token, user } = await request<{ token: string; user: User }>('/api/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
  localStorage.setItem(TOKEN_KEY, token);
  return user;
}

export const fetchMe = () => request<User>('/api/me');
export const fetchJourneys = () => request<Pick<Journey, 'id' | 'title' | 'audience'>[]>('/api/journeys');
