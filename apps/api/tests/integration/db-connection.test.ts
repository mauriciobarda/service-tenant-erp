import { expect, test } from 'vitest'
import { Client } from 'pg'

test('connect to the test database', async () => {
  expect(process.env.TEST_DATABASE_URL).toBeDefined()

  const client = new Client({
    connectionString: process.env.TEST_DATABASE_URL
  })

  await client.connect()

  try {
    const result = await client.query('SELECT current_database()')
    expect(result.rows[0].current_database).toBe('service_tenant_erp_test')
  } finally {
    await client.end()
  }
})
