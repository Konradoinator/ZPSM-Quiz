// db/database.ts
import * as SQLite from 'expo-sqlite';
import type { Task } from '../data/tasks.ts';
import type { TestSummary } from '../data/tests.ts';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const database = await SQLite.openDatabaseAsync('quiz.db');
      await database.execAsync(`
        CREATE TABLE IF NOT EXISTS tests (
          id TEXT PRIMARY KEY NOT NULL,
          name TEXT NOT NULL,
          description TEXT NOT NULL,
          numberOfTasks INTEGER NOT NULL
        );
        CREATE TABLE IF NOT EXISTS tasks (
          testId TEXT PRIMARY KEY NOT NULL,
          payload TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS meta (
          key TEXT PRIMARY KEY NOT NULL,
          value TEXT NOT NULL
        );
      `);
      return database;
    })().catch((error: unknown) => {
      dbPromise = null;
      throw error;
    });
  }
  return dbPromise;
}

export async function saveTests(tests: readonly TestSummary[]): Promise<void> {
  const database = await getDatabase();
  // Jedna transakcja: szybciej i bez ryzyka zostawienia połowy listy po błędzie.
  await database.withTransactionAsync(async () => {
    await database.execAsync('DELETE FROM tests;');
    for (const test of tests) {
      await database.runAsync(
        'INSERT INTO tests (id, name, description, numberOfTasks) VALUES (?, ?, ?, ?)',
        test.id,
        test.name,
        test.description,
        test.numberOfTasks
      );
    }
  });
}

export async function loadTests(): Promise<TestSummary[]> {
  const database = await getDatabase();
  return database.getAllAsync<TestSummary>(
    'SELECT id, name, description, numberOfTasks FROM tests'
  );
}

export async function loadTestById(id: string): Promise<TestSummary | null> {
  const database = await getDatabase();
  return database.getFirstAsync<TestSummary>(
    'SELECT id, name, description, numberOfTasks FROM tests WHERE id = ?',
    id
  );
}

export async function saveTasks(
  testId: string,
  tasks: readonly Task[]
): Promise<void> {
  const database = await getDatabase();
  await database.runAsync(
    'INSERT OR REPLACE INTO tasks (testId, payload) VALUES (?, ?)',
    testId,
    JSON.stringify(tasks)
  );
}

export async function loadTasks(testId: string): Promise<Task[] | null> {
  const database = await getDatabase();
  const row = await database.getFirstAsync<{ payload: string }>(
    'SELECT payload FROM tasks WHERE testId = ?',
    testId
  );
  if (!row) return null;
  try {
    const parsed: unknown = JSON.parse(row.payload);
    return Array.isArray(parsed) ? (parsed as Task[]) : null;
  } catch {
    return null;
  }
}

export async function readMeta(key: string): Promise<string | null> {
  const database = await getDatabase();
  const row = await database.getFirstAsync<{ value: string }>(
    'SELECT value FROM meta WHERE key = ?',
    key
  );
  return row ? row.value : null;
}

export async function writeMeta(key: string, value: string): Promise<void> {
  const database = await getDatabase();
  await database.runAsync(
    'INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)',
    key,
    value
  );
}
