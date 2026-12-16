// navigation/DrawerContent.tsx
import {
  DrawerContentScrollView,
  DrawerItem,
  DrawerItemList,
  type DrawerContentComponentProps,
} from '@react-navigation/drawer';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRemote } from '../api/useRemote.ts';
import { getTestsResult, subscribeTestsUpdated } from '../db/repository.ts';
import { pickOne, shuffle } from '../logic/random.ts';
import { FONTS } from '../styles/fonts.ts';

export default function DrawerContent(props: DrawerContentComponentProps) {
  const { data: result, setData, loading, error, reload } = useRemote(() =>
    getTestsResult(false)
  );
  const [forcing, setForcing] = useState(false);

  useEffect(() => {
    return subscribeTestsUpdated((updated) => {
      setData(updated);
    });
  }, [setData]);

  const rawTests = result?.data;
  const tests = useMemo(
    () => (rawTests ? shuffle(rawTests) : []),
    [rawTests]
  );

  function handleRandomTest(): void {
    const picked = pickOne(tests);
    // Pusta lista nie jest błędem - pozycja po prostu nic nie robi.
    if (!picked) return;
    props.navigation.navigate('Main', {
      screen: 'Quiz',
      params: { testId: picked.id },
    });
  }

  async function handleForceFetch(): Promise<void> {
    if (forcing) return;
    setForcing(true);
    try {
      const updated = await getTestsResult(true);
      setData(updated);
    } catch (caught: unknown) {
      console.warn(caught);
    } finally {
      setForcing(false);
    }
  }

  return (
    <DrawerContentScrollView {...props}>
      <DrawerItemList {...props} />

      <Text style={styles.sectionHeader}>Akcje</Text>
      <DrawerItem
        label="Losowy test"
        labelStyle={styles.drawerItemLabel}
        onPress={handleRandomTest}
      />
      <DrawerItem
        label={forcing ? 'Pobieranie...' : 'Pobierz najnowsze testy'}
        labelStyle={styles.drawerItemLabel}
        onPress={() => void handleForceFetch()}
      />

      <Text style={styles.sectionHeader}>Testy</Text>

      {loading ? (
        <View style={styles.stateBox}>
          <ActivityIndicator size="small" color="#0f2a44" />
        </View>
      ) : error !== null && tests.length === 0 ? (
        <View style={styles.stateBox}>
          <Text style={styles.errorText}>Nie udało się pobrać listy.</Text>
          <Pressable onPress={() => void reload()}>
            <Text style={styles.retryLink}>Spróbuj ponownie</Text>
          </Pressable>
        </View>
      ) : (
        tests.map((test) => (
          <DrawerItem
            key={test.id}
            label={test.name}
            labelStyle={styles.drawerItemLabel}
            onPress={() =>
              props.navigation.navigate('Main', {
                screen: 'Quiz',
                params: { testId: test.id },
              })
            }
          />
        ))
      )}
    </DrawerContentScrollView>
  );
}

const styles = StyleSheet.create({
  sectionHeader: {
    fontFamily: FONTS.heading,
    fontSize: 13,
    color: '#64748b',
    marginTop: 16,
    marginBottom: 4,
    marginLeft: 18,
  },
  drawerItemLabel: {
    fontFamily: FONTS.body,
  },
  stateBox: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    gap: 6,
  },
  errorText: {
    fontFamily: FONTS.body,
    fontSize: 13,
    color: '#64748b',
  },
  retryLink: {
    fontFamily: FONTS.heading,
    fontSize: 13,
    color: '#0f2a44',
  },
});
