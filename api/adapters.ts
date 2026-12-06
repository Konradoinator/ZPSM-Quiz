// api/adapters.ts
import type { Result } from '../data/results.ts';
import type { Answer, Task } from '../data/tasks.ts';
import type { TestSummary } from '../data/tests.ts';

export class ShapeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ShapeError';
  }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function requiredString(obj: Record<string, unknown>, ...keys: string[]): string {
  for (const key of keys) {
    const value = obj[key];
    if (typeof value === 'string' && value.trim().length > 0) {
      return value.trim();
    }
  }
  throw new ShapeError(`Missing required string field (${keys.join(' | ')})`);
}

function optionalString(
  obj: Record<string, unknown>,
  fallback: string,
  ...keys: string[]
): string {
  for (const key of keys) {
    const value = obj[key];
    if (typeof value === 'string') {
      return value;
    }
  }
  return fallback;
}

function optionalNumber(
  obj: Record<string, unknown>,
  fallback: number,
  ...keys: string[]
): number {
  for (const key of keys) {
    const value = obj[key];
    if (typeof value === 'number' && Number.isFinite(value)) {
      return value;
    }
  }
  return fallback;
}

function requiredNumber(obj: Record<string, unknown>, ...keys: string[]): number {
  for (const key of keys) {
    const value = obj[key];
    if (typeof value === 'number' && Number.isFinite(value)) {
      return value;
    }
  }
  throw new ShapeError(`Missing required number field (${keys.join(' | ')})`);
}

function toPlainDate(rawDate: unknown): string {
  if (typeof rawDate !== 'string' || rawDate.trim().length === 0) {
    return '';
  }
  // Wycina YYYY-MM-DD z pełnego znacznika czasu (np. "2026-09-22T14:30:00Z" lub "2026-09-22 14:30:00")
  const match = rawDate.trim().match(/^(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : rawDate.trim();
}

export function toTestSummary(raw: unknown): TestSummary {
  if (!isObject(raw)) {
    throw new ShapeError('A test has to be an object');
  }
  return {
    id: requiredString(raw, 'id', '_id'),
    name: requiredString(raw, 'name', 'title'),
    description: optionalString(raw, '', 'description'),
    numberOfTasks: optionalNumber(
      raw,
      0,
      'numberOfTasks',
      'nrOfTasks',
      'numberOfQuestions',
      'total'
    ),
  };
}

export function toTestList(raw: unknown): TestSummary[] {
  if (!Array.isArray(raw)) {
    throw new ShapeError('Test list has to be an array');
  }
  const list: TestSummary[] = [];
  for (const entry of raw) {
    try {
      list.push(toTestSummary(entry));
    } catch {
      // Jeden uszkodzony wiersz jest pomijany i nie przewraca całej listy.
    }
  }
  return list;
}

export function toAnswer(raw: unknown): Answer {
  if (!isObject(raw)) {
    throw new ShapeError('An answer has to be an object');
  }
  return {
    content: requiredString(raw, 'content', 'text'),
    // Ścisłe porównanie === true odrzuca wartości typu "yes" lub 1.
    isCorrect: raw.isCorrect === true,
  };
}

export function toTask(raw: unknown): Task {
  if (!isObject(raw)) {
    throw new ShapeError('A task has to be an object');
  }
  const question = requiredString(raw, 'question');
  if (!Array.isArray(raw.answers)) {
    throw new ShapeError('Task answers have to be an array');
  }

  const answers: Answer[] = [];
  for (const entry of raw.answers) {
    try {
      answers.push(toAnswer(entry));
    } catch {
      // Pomijamy pojedynczą niepoprawną odpowiedź.
    }
  }

  if (answers.length === 0) {
    throw new ShapeError('Task must contain at least one valid answer');
  }

  const duration = optionalNumber(raw, 30, 'duration');
  return {
    question,
    answers,
    duration: duration > 0 ? duration : 30,
  };
}

export function toTaskList(raw: unknown): Task[] {
  // Endpoint /quiz/test/{id} zwraca obiekt z polem tasks; obsługujemy też samą tablicę.
  const source = isObject(raw) && 'tasks' in raw ? raw.tasks : raw;
  if (!Array.isArray(source)) {
    throw new ShapeError('Tasks response has to contain a tasks array');
  }
  const list: Task[] = [];
  for (const entry of source) {
    try {
      list.push(toTask(entry));
    } catch {
      // Uszkodzone pytanie jest pomijane.
    }
  }
  return list;
}

export function toResult(raw: unknown, fallbackIndex = 0): Result {
  if (!isObject(raw)) {
    throw new ShapeError('A result has to be an object');
  }
  const nick = requiredString(raw, 'nick', 'name');
  const score = requiredNumber(raw, 'score');
  const total = requiredNumber(raw, 'total');
  const type = optionalString(raw, 'Quiz', 'type', 'testName');
  const date = toPlainDate(raw.date ?? raw.createdOn);

  const explicitId = optionalString(raw, '', 'id', '_id').trim();
  const id =
    explicitId.length > 0
      ? explicitId
      : `${nick}-${type}-${date}-${score}-${total}-${fallbackIndex}`;

  return { id, nick, score, total, type, date };
}

export function toResultList(raw: unknown): Result[] {
  if (!Array.isArray(raw)) {
    throw new ShapeError('Results response has to be an array');
  }
  const list: Result[] = [];
  for (let i = 0; i < raw.length; i++) {
    try {
      list.push(toResult(raw[i], i));
    } catch {
      // Uszkodzony wynik jest pomijany.
    }
  }
  return list;
}
