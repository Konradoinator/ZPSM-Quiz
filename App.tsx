// App.tsx
import 'react-native-gesture-handler';
import { Merriweather_700Bold } from '@expo-google-fonts/merriweather';
import { OpenSans_400Regular } from '@expo-google-fonts/open-sans';
import { NavigationContainer } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import RootNavigator from './navigation/RootNavigator.tsx';
import WelcomeScreen from './screens/WelcomeScreen.tsx';
import { acceptTerms, hasAcceptedTerms } from './storage/storage.ts';

SplashScreen.preventAutoHideAsync();
SplashScreen.setOptions({ duration: 400, fade: true });

export default function App() {
  const [fontsReady] = useFonts({
    Merriweather_700Bold,
    OpenSans_400Regular,
  });
  const [accepted, setAccepted] = useState<boolean | null>(null);

  useEffect(() => {
    hasAcceptedTerms()
      .then((value) => setAccepted(value === true))
      .catch(() => setAccepted(false));
  }, []);

  // Ekran startowy znika dopiero, gdy oba asynchroniczne kroki się zakończą.
  useEffect(() => {
    if (fontsReady && accepted !== null) {
      SplashScreen.hideAsync();
    }
  }, [fontsReady, accepted]);

  async function handleAccept(): Promise<void> {
    await acceptTerms();
    setAccepted(true);
  }

  if (!fontsReady || accepted === null) {
    return (
      <SafeAreaProvider>
        <View style={styles.loading}>
          <ActivityIndicator size="large" color="#0f2a44" />
        </View>
      </SafeAreaProvider>
    );
  }

  if (!accepted) {
    return (
      <SafeAreaProvider>
        <WelcomeScreen onAccept={handleAccept} />
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <RootNavigator />
      </NavigationContainer>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
  },
});
