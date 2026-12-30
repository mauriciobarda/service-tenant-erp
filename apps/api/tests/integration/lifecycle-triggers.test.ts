import { Client } from 'pg'
import { setupTestDb } from '../helpers/test-db.ts'
import { describe, expect, test } from 'vitest'
import {
  createOrganization,
  createOrganizationMembership,
  createUser
} from '../factories/tenant.factory.ts'
import { createProject } from '../factories/project.factory.ts'
import { createCustomer } from '../factories/customer.factory.ts'
import {
  createBillableItem,
  createBillableItemPortion,
  createInvoice
} from '../factories/billing.factory.ts'
import { POSTGRES_ERROR_CODES } from '../helpers/postgres-error-codes.ts'

const { getClient } = setupTestDb()

async function createBillableItemPortionScenario(client: Client) {
  const organization = await createOrganization(client)
  const user = await createUser(client)
  const manager = await createOrganizationMembership(client, {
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
    managerMembershipId: manager.id
  })
  const item = await createBillableItem(client, {
    organizationId: organization.id,
    projectId: project.id,
    type: 'direct',
    totalValueInCents: 1000n
  })
  const invoice = await createInvoice(client, {
    organizationId: organization.id,
    customerId: customer.id,
    projectId: project.id,
    invoice_number: 'invoice-1',
    status: 'draft'
  })
  const portion = await createBillableItemPortion(client, {
    organizationId: organization.id,
    billableItemId: item.id,
    invoiceId: invoice.id,
    amountInCents: 500n
  })

  return { organization, item, invoice, portion }
}

describe('billable_item_portions lifecycle trigger constraints', () => {
  test('rejects updating a billable item portion', async () => {
    const client = getClient()
    const { portion } = await createBillableItemPortionScenario(client)
    await expect(
      client.query(
        `UPDATE billable_item_portions SET amount_in_cents = $1 WHERE id = $2`,
        [600n, portion.id]
      )
    ).rejects.toMatchObject({
      code: POSTGRES_ERROR_CODES.RAISE_EXCEPTION,
      message: 'Portions are immutable once created and cannot be updated'
    })
  })

  test('rejects adding a portion to a sent invoice', async () => {
    const client = getClient()
    const { organization, item, invoice } =
      await createBillableItemPortionScenario(client)
    await client.query(
      `UPDATE invoices SET status = 'sent', issued_at = NOW() WHERE id = $1`,
      [invoice.id]
    )
    await expect(
      createBillableItemPortion(client, {
        organizationId: organization.id,
        billableItemId: item.id,
        invoiceId: invoice.id,
        amountInCents: 500n
      })
    ).rejects.toMatchObject({ code: POSTGRES_ERROR_CODES.RAISE_EXCEPTION })
  })

  test('rejects deleting a portion from a sent invoice', async () => {
    const client = getClient()
    const { invoice, portion } = await createBillableItemPortionScenario(client)
    await client.query(
      `UPDATE invoices SET status = 'sent', issued_at = NOW() WHERE id = $1`,
      [invoice.id]
    )
    await expect(
      client.query(`DELETE FROM billable_item_portions WHERE id = $1`, [
        portion.id
      ])
    ).rejects.toMatchObject({ code: POSTGRES_ERROR_CODES.RAISE_EXCEPTION })
  })
})
