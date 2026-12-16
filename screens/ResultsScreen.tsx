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
import { useIsOnline } from '../api/network.ts';
import { useRemote } from '../api/useRemote.ts';
import type { Result } from '../data/results.ts';
import { getResultsResult } from '../db/repository.ts';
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
  const isOnline = useIsOnline();
  const { data: result, loading, error, reload } = useRemote(getResultsResult);
  const [refreshing, setRefreshing] = useState(false);
  const firstFocus = useRef(true);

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

  const items = result?.data ?? [];
  const bannerText =
    !isOnline || result?.source === 'cache'
      ? 'Brak połączenia – wyniki zapisane na urządzeniu.'
      : 'Świeże wyniki z serwera.';

  return (
    <View style={styles.wrapper}>
      <View
        style={[
          styles.banner,
          !isOnline || result?.source === 'cache'
            ? styles.bannerCache
            : styles.bannerFresh,
        ]}
      >
        <Text style={styles.bannerText}>{bannerText}</Text>
      </View>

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
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  banner: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  bannerCache: {
    backgroundColor: '#fef3c7',
    borderBottomColor: '#fde68a',
  },
  bannerFresh: {
    backgroundColor: '#ecfdf5',
    borderBottomColor: '#a7f3d0',
  },
  bannerText: {
    fontFamily: FONTS.body,
    fontSize: 13,
    color: '#334155',
    textAlign: 'center',
  },
  list: {
    flex: 1,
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
