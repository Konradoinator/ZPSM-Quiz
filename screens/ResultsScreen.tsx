// screens/ResultsScreen.tsx
import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { fetchResults } from '../api/client.ts';
import { useRemote } from '../api/useRemote.ts';
import type { Result } from '../data/results.ts';
import { FONTS } from '../styles/fonts.ts';

function ResultRow({ result }: { result: Result }) {
  return (
    <View style={styles.row}>
      <View style={styles.rowLeft}>
        <Text style={styles.nick}>{result.nick}</Text>
        <Text style={styles.meta}>
          {result.type} · {result.date}
        </Text>
      </View>
      <Text style={styles.score}>
        {result.score}/{result.total}
      </Text>
    </View>
  );
}

export default function ResultsScreen() {
  const { data: results, loading, error, reload } = useRemote(fetchResults);
  const [refreshing, setRefreshing] = useState(false);
  const firstFocus = useRef(true);

  // Ponowne pobranie po powrocie na ekran (np. po wysłaniu własnego wyniku).
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      void reload();
    }, [reload])
  );

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await reload();
    } finally {
      setRefreshing(false);
    }
  }, [reload]);

  if (loading && !refreshing) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#0f2a44" />
      </View>
    );
  }

  if (error !== null) {
    return (
      <View style={styles.center}>
        <Text style={styles.message}>{error}</Text>
        <Pressable
          style={({ pressed }) => [
            styles.retryButton,
            pressed && styles.buttonPressed,
          ]}
          onPress={() => void reload()}
        >
          <Text style={styles.retryButtonText}>Spróbuj ponownie</Text>
        </Pressable>
      </View>
    );
  }

  const items = results ?? [];

  return (
    <FlatList
      style={styles.list}
      contentContainerStyle={
        items.length === 0 ? styles.center : styles.listContent
      }
      data={items}
      keyExtractor={(item) => item.id}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={refresh} />
      }
      ListEmptyComponent={
        <Text style={styles.message}>Nie ma jeszcze żadnych wyników.</Text>
      }
      renderItem={({ item }) => <ResultRow result={item} />}
    />
  );
}

const styles = StyleSheet.create({
  list: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  listContent: {
    padding: 16,
    gap: 10,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 16,
    backgroundColor: '#f8fafc',
  },
  message: {
    fontFamily: FONTS.body,
    fontSize: 15,
    color: '#475569',
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: '#0f2a44',
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 22,
  },
  buttonPressed: {
    opacity: 0.85,
  },
  retryButtonText: {
    fontFamily: FONTS.body,
    color: '#ffffff',
    fontSize: 15,
  },
  row: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowLeft: {
    gap: 4,
    flex: 1,
  },
  nick: {
    fontFamily: FONTS.heading,
    fontSize: 16,
    color: '#0f2a44',
  },
  meta: {
    fontFamily: FONTS.body,
    fontSize: 13,
    color: '#64748b',
  },
  score: {
    fontFamily: FONTS.heading,
    fontSize: 18,
    color: '#0f2a44',
    marginLeft: 12,
  },
});
