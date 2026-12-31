import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const repoRoot = resolve(process.cwd(), '../..');

let dir: string;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'guard-'));
});

afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

function writeSource(relativePath: string, text: string) {
  const full = join(dir, relativePath);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, text);
}

function runGuard() {
  return spawnSync('node', ['scripts/check_mutation_guard.mjs', dir], {
    cwd: repoRoot,
    encoding: 'utf8',
  });
}

describe('mutation guard script', () => {
  it('Importing useMutation outside the hook fails the check', () => {
    writeSource('a.tsx', "import { useMutation, useQueryClient } from '@tanstack/react-query';\n");
    writeSource(
      'multi.tsx',
      "import {\n  useMutation,\n  useQueryClient,\n} from '@tanstack/react-query';\n",
    );
    const result = runGuard();
    expect(result.status).toBe(1);
    expect(result.stdout).toContain('a.tsx');
    expect(result.stdout).toContain('multi.tsx');
  });

  it('Importing useMutationState only passes the check', () => {
    writeSource(
      'state.tsx',
      "import { useMutationState } from '@tanstack/react-query';\n",
    );
    const result = runGuard();
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('ok');
  });

  it('A test file may import useMutation', () => {
    writeSource('x.test.tsx', "import { useMutation } from '@tanstack/react-query';\n");
    const result = runGuard();
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('ok');
  });

  it('The hook itself may import useMutation', () => {
    writeSource(
      'shared/useOnceMutation.ts',
      "import { useMutation } from '@tanstack/react-query';\n",
    );
    const result = runGuard();
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('ok');
  });
});
