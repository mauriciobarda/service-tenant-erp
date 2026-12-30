import { Client } from 'pg'
import { describe, expect, test } from 'vitest'
import { setupTestDb } from '../helpers/test-db.ts'
import {
  createOrganization,
  createUser,
  createOrganizationMembership
} from '../factories/tenant.factory.ts'
import { createCustomer } from '../factories/customer.factory.ts'
import { createProject } from '../factories/project.factory.ts'
import { createTask } from '../factories/task.factory.ts'
import { createBillableItem } from '../factories/billing.factory.ts'
import { POSTGRES_ERROR_CODES } from '../helpers/postgres-error-codes.ts'

const { getClient } = setupTestDb()

async function createItemScenario(client: Client) {
  const organization = await createOrganization(client)

  const user = await createUser(client)
  const managerMembership = await createOrganizationMembership(client, {
    organizationId: organization.id,
    userId: user.id,
    role: 'employee'
  })

  const customer = await createCustomer(client, {
    organizationId: organization.id
  })

  const project = await createProject(client, {
    organizationId: organization.id,
    customerId: customer.id,
    managerMembershipId: managerMembership.id
  })

  const task = await createTask(client, {
    organizationId: organization.id,
    projectId: project.id
  })

  return { organization, managerMembership, customer, project, task }
}

describe('partial unique index constraints', () => {
  test('no two non-written-off billable items can reference the same task', async () => {
    const client = getClient()
    const { organization, project, task } = await createItemScenario(client)

    await createBillableItem(client, {
      organizationId: organization.id,
      projectId: project.id,
      taskId: task.id,
      type: 'task',
      totalValueInCents: 50000n
    })

    await expect(
      createBillableItem(client, {
        organizationId: organization.id,
        projectId: project.id,
        taskId: task.id,
        type: 'task',
        totalValueInCents: 75000n
      })
    ).rejects.toMatchObject({
      code: POSTGRES_ERROR_CODES.UNIQUE_VIOLATION,
      constraint: 'uq_billable_items_active_task'
    })
  })
})
