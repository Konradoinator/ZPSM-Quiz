// navigation/RootNavigator.tsx
import {
  createDrawerNavigator,
  DrawerToggleButton,
} from '@react-navigation/drawer';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import HomeScreen from '../screens/HomeScreen.tsx';
import QuizScreen from '../screens/QuizScreen.tsx';
import ResultsScreen from '../screens/ResultsScreen.tsx';
import ScoreScreen from '../screens/ScoreScreen.tsx';
import { FONTS } from '../styles/fonts.ts';
import DrawerContent from './DrawerContent.tsx';
import type { HomeStackParamList, RootDrawerParamList } from './types.ts';

const Stack = createNativeStackNavigator<HomeStackParamList>();
const Drawer = createDrawerNavigator<RootDrawerParamList>();

function HomeStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerTitleStyle: { fontFamily: FONTS.heading },
      }}
    >
      <Stack.Screen
        name="Home"
        component={HomeScreen}
        options={{
          title: 'Quiz',
          headerLeft: () => <DrawerToggleButton />,
        }}
      />
      <Stack.Screen
        name="Quiz"
        component={QuizScreen}
        options={{ title: 'Test' }}
      />
      <Stack.Screen
        name="Score"
        component={ScoreScreen}
        options={{ title: 'Wynik' }}
      />
    </Stack.Navigator>
  );
}

export default function RootNavigator() {
  return (
    <Drawer.Navigator
      drawerContent={(props) => <DrawerContent {...props} />}
      screenOptions={{
        headerTitleStyle: { fontFamily: FONTS.heading },
        drawerLabelStyle: { fontFamily: FONTS.body },
      }}
    >
      <Drawer.Screen
        name="Main"
        component={HomeStack}
        options={{
          title: 'Ekran główny',
          headerShown: false,
        }}
      />
      <Drawer.Screen
        name="Results"
        component={ResultsScreen}
        options={{ title: 'Wyniki' }}
      />
    </Drawer.Navigator>
  );
}
