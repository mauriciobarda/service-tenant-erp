import { randomUUID, randomInt } from 'node:crypto'
import { Client } from 'pg'

type Customer = {
  id: string
  organizationId: string
  name: string
  phoneNumber: string
}

export async function createCustomer(
  client: Client,
  input: { organizationId: string; name?: string; phoneNumber?: string }
) {
  const uniqueId = randomUUID()
  const randomDigits = randomInt(10000000, 99999999)
  const name = input.name ?? `Client ${uniqueId.slice(0, 8)}`
  // phone number required format '^\+[1-9][0-9]{7,14}$'
  const phoneNumber = input.phoneNumber ?? `+1${randomDigits}`

  const result = await client.query<Customer>(
    `INSERT into customers (organization_id, name, phone_number, updated_at) 
    VALUES ($1, $2, $3, NOW())
    RETURNING id, organization_id AS "organizationId", name, phone_number AS "phoneNumber"`,
    [input.organizationId, name, phoneNumber]
  )

  const customer = result.rows[0]
  if (!customer) throw new Error('Failed to create customer: no row returned')

  return customer
}
