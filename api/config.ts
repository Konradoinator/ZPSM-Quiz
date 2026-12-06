// api/config.ts
export const API_BASE_URL = 'https://tgryl.pl/quiz';
export const TIMEOUT_MS = 10_000;

export const ENDPOINTS = {
  tests: `${API_BASE_URL}/tests`,
  testDetails: (id: string) => `${API_BASE_URL}/test/${encodeURIComponent(id)}`,
  results: `${API_BASE_URL}/results?last=20`,
  submitResult: `${API_BASE_URL}/result`,
} as const;
