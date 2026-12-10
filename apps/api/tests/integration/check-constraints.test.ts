import { describe, expect, test } from 'vitest'
import { setupTestDb } from '../helpers/test-db.ts'
import { createOrganization } from '../factories/tenant.factory.ts'

const { getClient } = setupTestDb()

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
      code: '23514',
      constraint: 'organizations_slug_format_check'
    })
  })
})
