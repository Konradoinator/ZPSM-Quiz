// api/useRemote.ts
import { useCallback, useEffect, useRef, useState } from 'react';

export type Remote<T> = {
  data: T | null;
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
};

export function useRemote<T>(
  load: () => Promise<T>,
  deps: readonly unknown[] = []
): Remote<T> {
  // Referencja zapobiega pętli ponownych zapytań przy funkcji strzałkowej z ekranu.
  const loadRef = useRef(load);
  useEffect(() => {
    loadRef.current = load;
  });

  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await loadRef.current();
      setData(result);
    } catch (caught: unknown) {
      // Szczegóły (np. HTTP 404 / AbortError) trafiają do konsoli, nie na ekran.
      console.warn(caught);
      setError('Nie udało się pobrać danych. Sprawdź połączenie.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reload, ...deps]);

  return { data, loading, error, reload };
}
