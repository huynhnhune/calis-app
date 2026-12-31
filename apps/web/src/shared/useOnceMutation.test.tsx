// spec: app-shell (A button that writes sends one request per tap) — change single-tap-save
import { act, renderHook } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { byVariables, useOnceMutation } from './useOnceMutation';

type Pending = { slot: string; resolve: (v: string) => void; reject: (e: Error) => void };

function makeClient() {
  return new QueryClient({ defaultOptions: { mutations: { retry: false } } });
}

function wrapperFor(client: QueryClient) {
  return ({ children }: { children: ReactNode }) => createElement(QueryClientProvider, { client }, children);
}

function setup<TVariables>(
  options: Partial<Parameters<typeof useOnceMutation<string, Error, TVariables>>[0]> = {},
  fromVars: (v: TVariables) => string = (v) => String(v),
) {
  const pending: Pending[] = [];
  const mutationFn = vi.fn((v: TVariables) => new Promise<string>((resolve, reject) => {
    pending.push({ slot: fromVars(v), resolve, reject });
  }));
  const client = makeClient();
  const hook = renderHook(
    () => useOnceMutation<string, Error, TVariables>({ mutationFn, ...options } as Parameters<typeof useOnceMutation<string, Error, TVariables>>[0]),
    { wrapper: wrapperFor(client) },
  );
  return { mutationFn, pending, result: hook.result, unmount: hook.unmount };
}

const first = (pending: Pending[]): Pending => {
  const p = pending[0];
  if (!p) throw new Error('no request in flight');
  return p;
};

const commit = () => act(async () => { for (let i = 0; i < 4; i++) await vi.runOnlyPendingTimersAsync(); });
const flush = () => act(async () => {});

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

describe('useOnceMutation', () => {
  it('Quick second tap sends nothing more', async () => {
    const { mutationFn, result } = setup<string>();
    act(() => { result.current.mutate('x'); result.current.mutate('x'); });
    await flush();
    expect(mutationFn).toHaveBeenCalledTimes(1);
  });

  it('Tapping again after a success sends again', async () => {
    const { mutationFn, pending, result } = setup<string>();
    act(() => { result.current.mutate('x'); });
    await flush();
    await act(async () => { first(pending).resolve('ok'); });
    await commit();
    act(() => { result.current.mutate('x'); });
    await flush();
    expect(mutationFn).toHaveBeenCalledTimes(2);
  });

  it('Tapping again after a failure sends again', async () => {
    const { mutationFn, pending, result } = setup<string>();
    act(() => { result.current.mutate('x'); });
    await flush();
    await act(async () => { first(pending).reject(new Error('x')); });
    await commit();
    act(() => { result.current.mutate('x'); });
    await flush();
    expect(mutationFn).toHaveBeenCalledTimes(2);
  });

  it('A different choice is still sent', async () => {
    const { mutationFn, result } = setup<string>({ value: byVariables }, (v) => v);
    act(() => { result.current.mutate('a'); result.current.mutate('b'); });
    await flush();
    expect(mutationFn).toHaveBeenCalledTimes(2);
  });

  it('Going back to the first choice is still sent', async () => {
    const { mutationFn, result } = setup<string>({ value: byVariables }, (v) => v);
    act(() => { result.current.mutate('a'); result.current.mutate('b'); result.current.mutate('a'); });
    await flush();
    expect(mutationFn).toHaveBeenCalledTimes(3);
  });

  it('The same choice twice is sent once', async () => {
    const { mutationFn, pending, result } = setup<string>({ value: byVariables }, (v) => v);
    act(() => { result.current.mutate('a'); result.current.mutate('a'); });
    await flush();
    expect(mutationFn).toHaveBeenCalledTimes(1);
    await act(async () => { first(pending).resolve('ok'); });
    await commit();
    act(() => { result.current.mutate('a'); result.current.mutate('b'); result.current.mutate('b'); });
    await flush();
    expect(mutationFn).toHaveBeenCalledTimes(3);
  });

  it('Two slots never block each other', async () => {
    const { mutationFn, result } = setup<{ slot: string }>({ key: (v) => v.slot }, (v) => v.slot);
    act(() => { result.current.mutate({ slot: 'a' }); result.current.mutate({ slot: 'b' }); });
    await flush();
    expect(mutationFn).toHaveBeenCalledTimes(2);
  });

  it('A call made after settle but before the commit is still dropped', async () => {
    const { mutationFn, pending, result } = setup<string>();
    act(() => { result.current.mutate('x'); });
    await flush();
    await act(async () => { first(pending).resolve('ok'); });
    act(() => { result.current.mutate('x'); });
    await flush();
    expect(mutationFn).toHaveBeenCalledTimes(1);
  });

  it('A call after the commit runs', async () => {
    const { mutationFn, pending, result } = setup<string>();
    act(() => { result.current.mutate('x'); });
    await flush();
    await act(async () => { first(pending).resolve('ok'); });
    await commit();
    act(() => { result.current.mutate('x'); });
    await flush();
    expect(mutationFn).toHaveBeenCalledTimes(2);
  });

  it('A throwing caller onSettled still releases the slot', async () => {
    const { mutationFn, pending, result } = setup<string>({
      onSettled: vi.fn().mockImplementationOnce(() => { throw new Error('boom'); }),
    });
    act(() => { result.current.mutate('x'); });
    await flush();
    await act(async () => { first(pending).resolve('ok'); });
    await commit();
    act(() => { result.current.mutate('x'); });
    await flush();
    expect(mutationFn).toHaveBeenCalledTimes(2);
  });

  it('Unmounting with a request in flight raises no error', async () => {
    const { mutationFn, pending, result, unmount } = setup<string>();
    act(() => { result.current.mutate('x'); });
    await flush();
    unmount();
    await act(async () => { first(pending).resolve('ok'); });
    await commit();
    expect(mutationFn).toHaveBeenCalledTimes(1);
  });

  it('A dropped call does not run its mutate-level onSuccess', async () => {
    const { pending, result } = setup<string>();
    const onSuccess = vi.fn();
    act(() => { result.current.mutate('x'); result.current.mutate('x', { onSuccess }); });
    await flush();
    await act(async () => { first(pending).resolve('ok'); });
    await commit();
    expect(onSuccess).not.toHaveBeenCalled();
  });
});

type Step = { k: 'call'; slot: string; choice: string } | { k: 'settle'; slot: string; ok: boolean } | { k: 'commit' };

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function genSteps(seed: number): Step[] {
  const rand = mulberry32(seed);
  const pick = <T,>(xs: T[]): T | undefined => xs[Math.floor(rand() * xs.length)];
  const steps: Step[] = [];
  for (let i = 0; i < 30; i++) {
    const r = rand();
    if (r < 0.45) steps.push({ k: 'call', slot: pick(['a', 'b']) ?? 'a', choice: pick(['x', 'y']) ?? 'x' });
    else if (r < 0.75) steps.push({ k: 'settle', slot: pick(['a', 'b']) ?? 'a', ok: rand() < 0.7 });
    else steps.push({ k: 'commit' });
  }
  return steps;
}

type Held = Map<string, { last: string; inFlight: number }>;
type Probe = (held: Held, step: Step, accepted: boolean, wasHeld: boolean) => void;

async function runSequence(seed: number, probe: Probe) {
  const steps = genSteps(seed);
  const log: Step[] = [];
  const pending: Pending[] = [];
  const mutationFn = vi.fn((v: { slot: string; choice: string }) => new Promise<string>((resolve, reject) => {
    pending.push({ slot: v.slot, resolve, reject });
  }));
  const client = makeClient();
  const { result, unmount } = renderHook(
    () => useOnceMutation<string, Error, { slot: string; choice: string }>({
      mutationFn,
      key: (v) => v.slot,
      value: (v) => v.choice,
    }),
    { wrapper: wrapperFor(client) },
  );
  const held: Held = new Map();
  const settled = new Map<string, number>();
  for (const step of steps) {
    log.push(step);
    if (step.k === 'call') {
      const before = mutationFn.mock.calls.length;
      const h = held.get(step.slot);
      const wasHeld = h !== undefined;
      const accepted = !(h && h.last === step.choice);
      act(() => { result.current.mutate({ slot: step.slot, choice: step.choice }); });
      await flush();
      const started = mutationFn.mock.calls.length - before;
      if (started !== (accepted ? 1 : 0)) expect(started, `seed ${seed}, order ${JSON.stringify(log)}`).toBe(accepted ? 1 : 0);
      if (accepted) {
        if (h) { h.last = step.choice; h.inFlight += 1; } else held.set(step.slot, { last: step.choice, inFlight: 1 });
      }
      probe(held, step, accepted, wasHeld);
    } else if (step.k === 'settle') {
      const idx = pending.findIndex((p) => p.slot === step.slot);
      if (idx >= 0) {
        const [p] = pending.splice(idx, 1);
        if (!p) throw new Error('unreachable');
        await act(async () => { if (step.ok) p.resolve('ok'); else p.reject(new Error('x')); });
        settled.set(step.slot, (settled.get(step.slot) ?? 0) + 1);
      }
    } else {
      await commit();
      settled.forEach((count, slot) => {
        const h = held.get(slot);
        if (h && h.inFlight - count > 0) h.inFlight -= count; else held.delete(slot);
      });
      settled.clear();
      probe(held, step, false, false);
    }
  }
  unmount();
}

const seedsFrom = (first: number) => Array.from({ length: 40 }, (_, i) => first + i);

describe('useOnceMutation invariants', () => {
  it('I1: A call that repeats the last accepted choice of a slot that still has a request in flight, or whose settled state is not yet committed, never starts a second `mutationFn`', async () => {
    for (const seed of seedsFrom(1)) {
      await runSequence(seed, (held, step, accepted) => {
        if (step.k !== 'call' || accepted) return;
        const h = held.get(step.slot);
        expect(h && h.last === step.choice && h.inFlight > 0, `seed ${seed}`).toBe(true);
      });
    }
  }, 60000);

  it('I2: Once every accepted call of a slot has settled (success or error) and React has committed, the next call of that slot starts, whatever its choice', async () => {
    for (const seed of seedsFrom(41)) {
      await runSequence(seed, (_held, step, accepted, wasHeld) => {
        if (step.k !== 'call') return;
        if (!wasHeld) expect(accepted, `seed ${seed}`).toBe(true);
      });
    }
  }, 60000);

  it('I3: A call is never dropped because of another slot, nor because of an earlier choice other than the last one: A, B, A in one slot starts three requests', async () => {
    for (const seed of seedsFrom(81)) {
      await runSequence(seed, (held, step, accepted) => {
        if (step.k !== 'call' || accepted) return;
        const h = held.get(step.slot);
        expect(h?.last, `seed ${seed}`).toBe(step.choice);
      });
    }
  }, 60000);
});
