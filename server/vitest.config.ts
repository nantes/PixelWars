import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    // This empty config can sometimes help Vitest resolve modules correctly
    // by establishing a clear project root for the test runner.
  },
})
