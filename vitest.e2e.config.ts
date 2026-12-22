import os from 'node:os';
import { defineConfig } from 'vitest/config';

// Half the cores, at most 4: parallel test runs must not exhaust a big host's memory.
const workers = Math.max(1, Math.min(4, Math.floor(os.availableParallelism() / 2)));

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['e2e/**/*.test.ts'],
    maxWorkers: workers,
    testTimeout: 30_000,
    hookTimeout: 35_000,
  },
  // Don't constrain vitest to src/ rootDir from tsconfig
  esbuild: {
    tsconfigRaw: {
      compilerOptions: {
        rootDir: '.',
        types: ['node', 'electron'],
      },
    },
  },
});