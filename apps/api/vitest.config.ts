import dotenv from 'dotenv'
import dotenvExpand from 'dotenv-expand'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

const rootEnvPath = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../.env'
)

dotenvExpand.expand(dotenv.config({ path: rootEnvPath }))

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    fileParallelism: false
  }
})
