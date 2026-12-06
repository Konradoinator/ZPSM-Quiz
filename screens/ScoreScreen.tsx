// screens/ScoreScreen.tsx
import { useNavigation } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { postResult } from '../api/client.ts';
import type { Result } from '../data/results.ts';
import type {
  HomeStackParamList,
  ScoreNavigation,
} from '../navigation/types.ts';
import { saveResult } from '../storage/storage.ts';
import { FONTS } from '../styles/fonts.ts';

type Props = NativeStackScreenProps<HomeStackParamList, 'Score'>;

function formatToday(): string {
  return new Date().toISOString().slice(0, 10);
}

export default function ScoreScreen({ route }: Props) {
  const navigation = useNavigation<ScoreNavigation>();
  const { testId, score, total } = route.params;

  const [nick, setNick] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  async function handleSave(): Promise<void> {
    if (submitting || submitted) return;
    setSubmitting(true);
    setStatusMessage(null);

    const playerNick = nick.trim() || 'Anonim';
    const localResult: Result = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      nick: playerNick,
      score,
      total,
      type: testId,
      date: formatToday(),
    };

    try {
      // 1. Zawsze najpierw zapis lokalny na urządzeniu (z Lab 8).
      await saveResult(localResult);

      // 2. Próba wysłania wyniku na serwer metodą POST (4 pola, bez daty).
      try {
        await postResult({
          nick: playerNick,
          score,
          total,
          type: testId,
        });
        setSubmitted(true);
        setStatusMessage('Wynik zapisany i wysłany na serwer.');
      } catch (caught: unknown) {
        console.warn(caught);
        setSubmitted(true);
        setStatusMessage(
          'Zapisano na tym urządzeniu (nie udało się wysłać na serwer).'
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.score}>
        {score} / {total}
      </Text>
      <Text style={styles.testName}>{testId}</Text>

      <TextInput
        style={styles.input}
        placeholder="Pseudonim"
        value={nick}
        onChangeText={setNick}
        editable={!submitting && !submitted}
        autoCapitalize="words"
      />

      <Pressable
        style={({ pressed }) => [
          styles.saveButton,
          (pressed || submitting || submitted) && styles.buttonDisabled,
        ]}
        disabled={submitting || submitted}
        onPress={() => void handleSave()}
      >
        <Text style={styles.saveButtonText}>
          {submitting
            ? 'Wysyłanie...'
            : submitted
              ? 'Zapisano'
              : 'Zapisz i wyślij wynik'}
        </Text>
      </Pressable>

      {statusMessage !== null && (
        <Text style={styles.statusMessage}>{statusMessage}</Text>
      )}

      <Pressable
        style={styles.linkButton}
        onPress={() => {
          navigation.popTo('Home');
          navigation.navigate('Results');
        }}
      >
        <Text style={styles.linkText}>Zobacz listę wyników</Text>
      </Pressable>

      <Pressable
        style={styles.linkButton}
        onPress={() => navigation.popTo('Home')}
      >
        <Text style={styles.linkText}>Wróć do listy testów</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 14,
  },
  score: {
    fontFamily: FONTS.heading,
    fontSize: 44,
    color: '#0f2a44',
  },
  testName: {
    fontFamily: FONTS.body,
    fontSize: 15,
    color: '#64748b',
    marginBottom: 8,
  },
  input: {
    width: '100%',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    fontFamily: FONTS.body,
    fontSize: 16,
    color: '#0f172a',
  },
  saveButton: {
    width: '100%',
    backgroundColor: '#0f2a44',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.65,
  },
  saveButtonText: {
    fontFamily: FONTS.heading,
    color: '#ffffff',
    fontSize: 15,
  },
  statusMessage: {
    fontFamily: FONTS.body,
    fontSize: 14,
    color: '#334155',
    textAlign: 'center',
  },
  linkButton: {
    paddingVertical: 6,
  },
  linkText: {
    fontFamily: FONTS.body,
    color: '#0f766e',
    fontSize: 15,
  },
});
