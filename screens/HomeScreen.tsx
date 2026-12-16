// screens/HomeScreen.tsx
import { useNavigation } from '@react-navigation/native';
import { useEffect, useMemo } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsOnline } from '../api/network.ts';
import { useRemote } from '../api/useRemote.ts';
import { getTestsResult, subscribeTestsUpdated } from '../db/repository.ts';
import { shuffle } from '../logic/random.ts';
import type { HomeNavigation } from '../navigation/types.ts';
import { FONTS } from '../styles/fonts.ts';

export default function HomeScreen() {
  const navigation = useNavigation<HomeNavigation>();
  const insets = useSafeAreaInsets();
  const isOnline = useIsOnline();

  const { data: result, setData, loading, error, reload } = useRemote(() =>
    getTestsResult(false)
  );

  useEffect(() => {
    return subscribeTestsUpdated((updated) => {
      setData(updated);
    });
  }, [setData]);

  const rawTests = result?.data;
  // Tasowanie raz na wczytanie danych, nie przy każdym przerysowaniu.
  const tests = useMemo(
    () => (rawTests ? shuffle(rawTests) : []),
    [rawTests]
  );

  const source = result?.source;
  const banner = !isOnline
    ? {
        text: 'Brak połączenia – testy pochodzą z pamięci urządzenia.',
        style: styles.bannerOffline,
        textStyle: styles.bannerOfflineText,
      }
    : source === 'cache'
      ? {
          text: 'Testy z pamięci urządzenia (zapisane w ciągu ostatnich 24 h).',
          style: styles.bannerCache,
          textStyle: styles.bannerCacheText,
        }
      : source === 'network'
        ? {
            text: 'Świeże testy pobrane z serwera.',
            style: styles.bannerFresh,
            textStyle: styles.bannerFreshText,
          }
        : null;

  return (
    <View style={styles.container}>
      {banner !== null && tests.length > 0 && (
        <View style={[styles.banner, banner.style]}>
          <Text style={[styles.bannerText, banner.textStyle]}>
            {banner.text}
          </Text>
        </View>
      )}

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#0f2a44" />
        </View>
      ) : error !== null ? (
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
      ) : tests.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.message}>Brak dostępnych testów.</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.list}>
          {tests.map((test) => (
            <Pressable
              key={test.id}
              style={({ pressed }) => [
                styles.card,
                pressed && styles.cardPressed,
              ]}
              onPress={() => navigation.navigate('Quiz', { testId: test.id })}
            >
              <Text style={styles.title}>{test.name}</Text>
              {test.description.length > 0 && (
                <Text style={styles.description}>{test.description}</Text>
              )}
              <Text style={styles.meta}>{test.numberOfTasks} pytań</Text>
            </Pressable>
          ))}
        </ScrollView>
      )}

      <Pressable
        style={({ pressed }) => [
          styles.footer,
          { paddingBottom: 18 + insets.bottom },
          pressed && styles.buttonPressed,
        ]}
        onPress={() => navigation.navigate('Results')}
      >
        <Text style={styles.footerText}>Wyniki</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  banner: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  bannerOffline: {
    backgroundColor: '#fef3c7',
    borderBottomColor: '#fde68a',
  },
  bannerCache: {
    backgroundColor: '#f1f5f9',
    borderBottomColor: '#e2e8f0',
  },
  bannerFresh: {
    backgroundColor: '#ecfdf5',
    borderBottomColor: '#a7f3d0',
  },
  bannerText: {
    fontFamily: FONTS.body,
    fontSize: 13,
    textAlign: 'center',
  },
  bannerOfflineText: {
    color: '#92400e',
  },
  bannerCacheText: {
    color: '#475569',
  },
  bannerFreshText: {
    color: '#065f46',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 16,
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
  retryButtonText: {
    fontFamily: FONTS.body,
    color: '#ffffff',
    fontSize: 15,
  },
  list: {
    padding: 16,
    gap: 12,
  },
  card: {
    backgroundColor: '#f1f5f9',
    borderRadius: 12,
    padding: 18,
    gap: 6,
  },
  cardPressed: {
    backgroundColor: '#e2e8f0',
  },
  title: {
    fontFamily: FONTS.heading,
    fontSize: 18,
    color: '#0f2a44',
  },
  description: {
    fontFamily: FONTS.body,
    fontSize: 14,
    color: '#334155',
    lineHeight: 20,
  },
  meta: {
    fontFamily: FONTS.body,
    fontSize: 13,
    color: '#64748b',
    marginTop: 4,
  },
  footer: {
    backgroundColor: '#0f2a44',
    paddingTop: 18,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  buttonPressed: {
    opacity: 0.85,
  },
  footerText: {
    fontFamily: FONTS.heading,
    color: '#ffffff',
    fontSize: 16,
  },
});
