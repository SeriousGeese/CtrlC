import os from 'node:os';
import { defineConfig } from 'vitest/config';

// Half the cores, at most 4: parallel test runs must not exhaust a big host's memory.
const workers = Math.max(1, Math.min(4, Math.floor(os.availableParallelism() / 2)));

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.test.ts'],
    maxWorkers: workers,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
    },
  },
});
