// api/client.ts
import type { Result } from '../data/results.ts';
import type { Task } from '../data/tasks.ts';
import type { TestSummary } from '../data/tests.ts';
import { toResultList, toTaskList, toTestList } from './adapters.ts';
import { ENDPOINTS, TIMEOUT_MS } from './config.ts';

export class NetworkError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NetworkError';
  }
}

export async function request(
  url: string,
  init: RequestInit = {}
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(url, { ...init, signal: controller.signal });
    if (!response.ok) {
      throw new NetworkError(`HTTP ${response.status} for ${url}`);
    }
    return response;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchJson(url: string): Promise<unknown> {
  const response = await request(url);
  const raw: unknown = await response.json();
  return raw;
}

export async function fetchTests(): Promise<TestSummary[]> {
  const raw = await fetchJson(ENDPOINTS.tests);
  return toTestList(raw);
}

export async function fetchTestTasks(testId: string): Promise<Task[]> {
  const raw = await fetchJson(ENDPOINTS.testDetails(testId));
  return toTaskList(raw);
}

export async function fetchResults(): Promise<Result[]> {
  const raw = await fetchJson(ENDPOINTS.results);
  return toResultList(raw);
}

export type SubmitResultPayload = {
  nick: string;
  score: number;
  total: number;
  type: string;
};

export async function postResult(payload: SubmitResultPayload): Promise<unknown> {
  const response = await request(ENDPOINTS.submitResult, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const text = await response.text();
  if (!text) return null;
  try {
    const parsed: unknown = JSON.parse(text);
    return parsed;
  } catch {
    return text;
  }
}
