// logic/random.ts
import type { Task } from '../data/tasks.ts';

// Algorytm Fishera-Yatesa: każda permutacja ma identyczne prawdopodobieństwo.
export function shuffle<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function pickOne<T>(items: readonly T[]): T | undefined {
  if (items.length === 0) return undefined;
  return items[Math.floor(Math.random() * items.length)];
}

// Tasuje pytania oraz odpowiedzi wewnątrz każdego pytania, bez rozłączania par.
export function shuffleTasks(tasks: readonly Task[]): Task[] {
  return shuffle(tasks).map((task) => ({
    ...task,
    answers: shuffle(task.answers),
  }));
}
