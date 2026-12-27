import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'unit',
          include: ['tests/*.test.ts'],
        },
      },
      {
        test: {
          name: 'browser',
          include: ['tests/browser/*.test.ts'],
          globalSetup: './tests/browser/setup.ts',
          fileParallelism: false,
          testTimeout: 180_000,
          hookTimeout: 30_000,
        },
      },
    ],
  },
})
