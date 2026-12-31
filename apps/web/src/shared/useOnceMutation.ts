import { useCallback, useEffect, useRef, useState } from 'react';
import {
  useMutation,
  type DefaultError,
  type UseMutateFunction,
  type UseMutationOptions,
  type UseMutationResult,
} from '@tanstack/react-query';

/** The JSON of the variables, for a `value` where the variables are the choice. */
export const byVariables = (variables: unknown): string => JSON.stringify(variables) ?? '';

/** A `useMutation` that drops an immediate repeat of the last accepted choice of a slot still in flight. */
export function useOnceMutation<TData = unknown, TError = DefaultError, TVariables = void, TContext = unknown>(
  options: UseMutationOptions<TData, TError, TVariables, TContext> & {
    key?: (variables: TVariables) => string;
    value?: (variables: TVariables) => string;
  },
): Omit<UseMutationResult<TData, TError, TVariables, TContext>, 'mutateAsync'> {
  const { key, value, onSettled, ...rest } = options;
  const keyRef = useRef(key);
  keyRef.current = key;
  const valueRef = useRef(value);
  valueRef.current = value;
  const held = useRef(new Map<string, { value: string; inFlight: number }>());
  const settled = useRef(new Map<string, number>());
  const [, setTick] = useState(0);
  const slotOf = (variables: TVariables) => keyRef.current?.(variables) ?? '';
  const choiceOf = (variables: TVariables) => valueRef.current?.(variables) ?? '';
  const mutation = useMutation<TData, TError, TVariables, TContext>({
    ...rest,
    onSettled: async (...args) => {
      try {
        await onSettled?.(...args);
      } finally {
        const slot = slotOf(args[2]);
        setTimeout(() => setTimeout(() => {
          settled.current.set(slot, (settled.current.get(slot) ?? 0) + 1);
          setTick((t) => t + 1);
        }, 0), 0);
      }
    },
  });
  useEffect(() => {
    settled.current.forEach((count, slot) => {
      const h = held.current.get(slot);
      if (h && h.inFlight - count > 0) h.inFlight -= count;
      else held.current.delete(slot);
    });
    settled.current.clear();
  });
  const run = mutation.mutate;
  const mutate = useCallback<UseMutateFunction<TData, TError, TVariables, TContext>>((...args) => {
    const [variables, callbacks] = args as [TVariables, Parameters<typeof run>[1]];
    const slot = slotOf(variables);
    const choice = choiceOf(variables);
    const h = held.current.get(slot);
    if (h && h.value === choice) return;
    if (h) {
      h.value = choice;
      h.inFlight += 1;
    } else {
      held.current.set(slot, { value: choice, inFlight: 1 });
    }
    run(variables, callbacks);
  }, [run]);
  const { mutateAsync, ...result } = mutation;
  return { ...result, mutate };
}
