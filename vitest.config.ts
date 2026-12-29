import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    testTimeout: 30000,
    // DB integration suites share the app_settings row; avoid races on settings changes.
    fileParallelism: false,
  },
})
