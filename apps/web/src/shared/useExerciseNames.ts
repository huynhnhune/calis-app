import { useQuery } from '@tanstack/react-query';
import { api } from './api';

/** Exercise names by id, so a combo reads "5 Pull-up + 10 Push-up" rather than its ids. */
export function useExerciseNames(): Record<string, string> {
  const exercises = useQuery({ queryKey: ['exercises'], queryFn: () => api.exercises() });
  return Object.fromEntries((exercises.data ?? []).map((e) => [e.id, e.name]));
}
