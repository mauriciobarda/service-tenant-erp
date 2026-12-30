import { Client } from 'pg'
import { describe, expect, test } from 'vitest'
import { setupTestDb } from '../helpers/test-db.ts'
import {
  createOrganization,
  createOrganizationMembership,
  createUser
} from '../factories/tenant.factory.ts'
import { createProject } from '../factories/project.factory.ts'
import { createCustomer } from '../factories/customer.factory.ts'
import { POSTGRES_ERROR_CODES } from '../helpers/postgres-error-codes.ts'

const { getClient } = setupTestDb()

async function createProjectScenario(client: Client) {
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

  return { organization, managerMembership, customer }
}

describe('organization slug format constraint', () => {
  test('allows a valid organization slug', async () => {
    const organization = await createOrganization(getClient(), {
      slug: 'correct-slug-format'
    })

    expect(organization.slug).toBe('correct-slug-format')
  })

  test('rejects an invalid organization slug', async () => {
    await expect(
      createOrganization(getClient(), {
        slug: '#incorrect#slug#format#'
      })
    ).rejects.toMatchObject({
      code: POSTGRES_ERROR_CODES.CHECK_VIOLATION,
      constraint: 'organizations_slug_format_check'
    })
  })
})

describe('project status & dates consistency constraints', () => {
  test('allows consistent in_progress status state', async () => {
    const { organization, managerMembership, customer } =
      await createProjectScenario(getClient())
    await expect(
      createProject(getClient(), {
        organizationId: organization.id,
        managerMembershipId: managerMembership.id,
        customerId: customer.id,
        status: 'in_progress',
        plannedStartDate: null,
        actualStartDate: new Date('2026-01-10'),
        actualEndDate: null
      })
    ).resolves.toBeDefined()
  })

  test.each([
    {
      label: 'completed without actual_end_date',
      status: 'completed' as const,
      plannedStartDate: null,
      actualStartDate: new Date('2026-01-10'),
      actualEndDate: null
    },
    {
      label: 'planning with planned_start_date set',
      status: 'planning' as const,
      plannedStartDate: new Date('2026-01-10'),
      actualStartDate: null,
      actualEndDate: null
    }
  ])(
    'rejects $label',
    async ({ status, plannedStartDate, actualStartDate, actualEndDate }) => {
      const { organization, managerMembership, customer } =
        await createProjectScenario(getClient())
      await expect(
        createProject(getClient(), {
          organizationId: organization.id,
          managerMembershipId: managerMembership.id,
          customerId: customer.id,
          status,
          plannedStartDate,
          actualStartDate,
          actualEndDate
        })
      ).rejects.toMatchObject({
        code: POSTGRES_ERROR_CODES.CHECK_VIOLATION,
        constraint: 'projects_status_dates_consistency_check'
      })
    }
  )
})
