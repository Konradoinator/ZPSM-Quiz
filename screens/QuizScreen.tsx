// screens/QuizScreen.tsx
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useIsOnline } from '../api/network.ts';
import { useRemote } from '../api/useRemote.ts';
import { getTestTasksResult } from '../db/repository.ts';
import { shuffleTasks } from '../logic/random.ts';
import type { HomeStackParamList } from '../navigation/types.ts';
import { FONTS } from '../styles/fonts.ts';

type Props = NativeStackScreenProps<HomeStackParamList, 'Quiz'>;

export default function QuizScreen({ route, navigation }: Props) {
  const { testId } = route.params;
  const isOnline = useIsOnline();
  const {
    data: result,
    loading,
    error,
    reload,
  } = useRemote(() => getTestTasksResult(testId, false), [testId]);

  const rawTasks = result?.data;
  // Tasowanie tylko przy zmianie pobranych danych - nie przy każdym renderze.
  const tasks = useMemo(
    () => (rawTasks ? shuffleTasks(rawTasks) : []),
    [rawTasks]
  );

  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [remaining, setRemaining] = useState(0);

  useEffect(() => {
    setIndex(0);
    setScore(0);
    setRemaining(tasks.length > 0 ? tasks[0].duration : 0);
  }, [testId, tasks]);

  const task = tasks.length > 0 ? tasks[index] : undefined;

  const advance = useCallback(
    (gained: number) => {
      if (tasks.length === 0) return;
      const nextScore = score + gained;
      const nextIndex = index + 1;

      if (nextIndex < tasks.length) {
        setScore(nextScore);
        setIndex(nextIndex);
        setRemaining(tasks[nextIndex].duration);
      } else {
        navigation.replace('Score', {
          testId,
          score: nextScore,
          total: tasks.length,
        });
      }
    },
    [index, navigation, score, tasks, testId]
  );

  useEffect(() => {
    if (loading || error !== null || !task) return;

    const timer = setInterval(() => {
      setRemaining((left) => (left <= 0 ? 0 : left - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, [error, index, loading, task]);

  useEffect(() => {
    if (!loading && error === null && task && remaining === 0) {
      advance(0);
    }
  }, [advance, error, loading, remaining, task]);

  if (loading) {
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

  if (!task) {
    return (
      <View style={styles.center}>
        <Text style={styles.emptyTitle}>Brak pytań</Text>
        <Text style={styles.message}>
          Ten test nie zawiera jeszcze żadnych pytań.
        </Text>
      </View>
    );
  }

  const sourceLabel = !isOnline
    ? 'Tryb offline – pytania z pamięci urządzenia.'
    : result?.source === 'cache'
      ? 'Pytania z pamięci urządzenia.'
      : 'Świeże pytania z serwera.';

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.sourceBar,
          !isOnline
            ? styles.sourceBarOffline
            : result?.source === 'cache'
              ? styles.sourceBarCache
              : styles.sourceBarFresh,
        ]}
      >
        <Text style={styles.sourceBarText}>{sourceLabel}</Text>
      </View>

      <View style={styles.topRow}>
        <Text style={styles.progress}>
          Pytanie {index + 1} z {tasks.length}
        </Text>
        <Text style={[styles.timer, remaining <= 5 && styles.timerLow]}>
          {remaining} s
        </Text>
      </View>

      <Text style={styles.question}>{task.question}</Text>

      <View style={styles.answers}>
        {task.answers.map((answer, answerIndex) => (
          <Pressable
            key={`${index}-${answerIndex}-${answer.content}`}
            style={({ pressed }) => [
              styles.answerButton,
              pressed && styles.answerButtonPressed,
            ]}
            onPress={() => advance(answer.isCorrect ? 1 : 0)}
          >
            <Text style={styles.answerText}>{answer.content}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
    padding: 20,
    gap: 18,
  },
  sourceBar: {
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  sourceBarOffline: {
    backgroundColor: '#fef3c7',
  },
  sourceBarCache: {
    backgroundColor: '#f1f5f9',
  },
  sourceBarFresh: {
    backgroundColor: '#ecfdf5',
  },
  sourceBarText: {
    fontFamily: FONTS.body,
    fontSize: 12,
    color: '#334155',
    textAlign: 'center',
  },
  center: {
    flex: 1,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 14,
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
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progress: {
    fontFamily: FONTS.body,
    fontSize: 14,
    color: '#64748b',
  },
  timer: {
    fontFamily: FONTS.heading,
    fontSize: 15,
    color: '#0f2a44',
  },
  timerLow: {
    color: '#dc2626',
  },
  question: {
    fontFamily: FONTS.heading,
    fontSize: 20,
    color: '#0f172a',
    lineHeight: 28,
  },
  answers: {
    gap: 12,
  },
  answerButton: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 18,
    backgroundColor: '#ffffff',
  },
  answerButtonPressed: {
    backgroundColor: '#f1f5f9',
  },
  answerText: {
    fontFamily: FONTS.body,
    fontSize: 16,
    color: '#0f172a',
  },
  emptyTitle: {
    fontFamily: FONTS.heading,
    fontSize: 20,
    color: '#0f2a44',
  },
});
