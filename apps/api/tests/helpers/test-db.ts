import { Client } from 'pg'

import { afterAll, beforeAll, beforeEach, afterEach } from 'vitest'

export function setupTestDb(): { getClient: () => Client } {
  let client: Client | undefined

  function getClient(): Client {
    if (!client) throw new Error('Test database client is not connected')
    return client
  }

  beforeAll(async () => {
    const connectionString = process.env.TEST_DATABASE_URL
    if (!connectionString) throw new Error('TEST_DATABASE_URL is not set')

    const dbClient = new Client({ connectionString })
    await dbClient.connect()

    try {
      const result = await dbClient.query('SELECT current_database()')
      if (result.rows[0].current_database !== 'service_tenant_erp_test') {
        throw new Error('Connected to the wrong database')
      }
      client = dbClient
    } catch (error) {
      dbClient.end()
      throw error
    }
  })

  afterAll(async () => {
    await client?.end()
    client = undefined
  })

  beforeEach(async () => await getClient().query('BEGIN'))

  afterEach(async () => await getClient().query('ROLLBACK'))

  return { getClient }
}
