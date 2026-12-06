// navigation/DrawerContent.tsx
import {
  DrawerContentScrollView,
  DrawerItem,
  DrawerItemList,
  type DrawerContentComponentProps,
} from '@react-navigation/drawer';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { fetchTests } from '../api/client.ts';
import { useRemote } from '../api/useRemote.ts';
import { FONTS } from '../styles/fonts.ts';

export default function DrawerContent(props: DrawerContentComponentProps) {
  const { data: tests, loading, error, reload } = useRemote(fetchTests);

  return (
    <DrawerContentScrollView {...props}>
      <DrawerItemList {...props} />

      <Text style={styles.sectionHeader}>Testy</Text>

      {loading ? (
        <View style={styles.stateBox}>
          <ActivityIndicator size="small" color="#0f2a44" />
        </View>
      ) : error !== null ? (
        <View style={styles.stateBox}>
          <Text style={styles.errorText}>Nie udało się pobrać listy.</Text>
          <Pressable onPress={() => void reload()}>
            <Text style={styles.retryLink}>Spróbuj ponownie</Text>
          </Pressable>
        </View>
      ) : (
        (tests ?? []).map((test) => (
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
