import { Client } from 'pg'
import {
  describe,
  test,
  afterAll,
  beforeAll,
  beforeEach,
  afterEach,
  expect
} from 'vitest'
import {
  createOrganization,
  createOrganizationMembership,
  createUser
} from '../factories/tenant.factory.ts'
import { createCustomer } from '../factories/customer.factory.ts'
import { createProject } from '../factories/project.factory.ts'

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

async function createProjectScenario(client: Client) {
  const organizationA = await createOrganization(client)
  const organizationB = await createOrganization(client)

  const userA = await createUser(client)
  const managerMembershipA = await createOrganizationMembership(client, {
    organizationId: organizationA.id,
    userId: userA.id,
    role: 'employee'
  })

  const userB = await createUser(client)
  const managerMembershipB = await createOrganizationMembership(client, {
    organizationId: organizationB.id,
    userId: userB.id,
    role: 'employee'
  })

  const customerA = await createCustomer(client, {
    organizationId: organizationA.id
  })
  const customerB = await createCustomer(client, {
    organizationId: organizationB.id
  })

  return {
    organizationA,
    managerMembershipA,
    managerMembershipB,
    customerA,
    customerB
  }
}

describe('project tenant-scoped foreign keys', () => {
  test('allows a customer from the same organization', async () => {
    const { organizationA, managerMembershipA, customerA } =
      await createProjectScenario(getClient())

    const project = await createProject(getClient(), {
      organizationId: organizationA.id,
      customerId: customerA.id,
      managerMembershipId: managerMembershipA.id
    })

    expect(project.organizationId).toBe(organizationA.id)
    expect(project.customerId).toBe(customerA.id)
    expect(project.managerMembershipId).toBe(managerMembershipA.id)
  })

  test('rejects a customer from another organization', async () => {
    const { organizationA, managerMembershipA, customerB } =
      await createProjectScenario(getClient())

    await expect(
      createProject(getClient(), {
        organizationId: organizationA.id,
        customerId: customerB.id,
        managerMembershipId: managerMembershipA.id
      })
    ).rejects.toMatchObject({
      code: '23503',
      constraint: 'projects_organization_id_customer_id_fkey'
    })
  })

  test('rejects a manager from another organization', async () => {
    const { organizationA, managerMembershipB, customerA } =
      await createProjectScenario(getClient())

    await expect(
      createProject(getClient(), {
        organizationId: organizationA.id,
        customerId: customerA.id,
        managerMembershipId: managerMembershipB.id
      })
    ).rejects.toMatchObject({
      code: '23503',
      constraint: 'projects_organization_id_manager_membership_id_fkey'
    })
  })
})
