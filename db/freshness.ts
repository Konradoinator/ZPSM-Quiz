// db/freshness.ts
export const DAY_MS = 24 * 60 * 60 * 1000;

export function isStale(lastSync: Date | null, now: Date): boolean {
  if (lastSync === null) return true;
  const age = now.getTime() - lastSync.getTime();
  // Cofnięty zegar daje ujemny wiek - traktujemy dane jako nieświeże,
  // żeby nie zamrozić aplikacji do czasu aż zegar nadrobi różnicę.
  if (age < 0) return true;
  return age >= DAY_MS;
}
