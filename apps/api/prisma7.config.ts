import dotenv from 'dotenv'
import dotenvExpand from 'dotenv-expand'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'prisma/config'

const rootEnvPath = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../.env'
)

dotenvExpand.expand(dotenv.config({ path: rootEnvPath }))

const databaseUrl =
  process.env['NODE_ENV'] === 'test'
    ? process.env['TEST_DATABASE_URL']
    : process.env['DATABASE_URL']

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations'
  },
  datasource: {
    url: databaseUrl
  }
})
