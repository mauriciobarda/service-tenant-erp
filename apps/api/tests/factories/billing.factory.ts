import { Client } from 'pg'

type BillabeItem = {
  id: string
  organizationId: string
  projectId: string
  type: 'task' | 'expense' | 'direct'
  totalValueInCents: bigint
}

type createBillableItemInputs = {
  organizationId: string
  projectId: string
  expenseId?: string | null
  taskId?: string | null
  type: 'task' | 'expense' | 'direct'
  totalValueInCents: bigint
}

type BillableItemPortion = {
  id: string
  organizationId: string
  billableItemId: string
  invoiceId: string
  amountInCents: bigint
}

type Invoice = {
  id: string
  organizationId: string
  customerId: string
  projectId: string
  invoice_number: string
  status: 'draft' | 'sent' | 'paid' | 'void'
}

export async function createBillableItem(
  client: Client,
  input: createBillableItemInputs
): Promise<BillabeItem> {
  const expenseId = input.expenseId ?? null
  const taskId = input.taskId ?? null

  const result = await client.query<BillabeItem>(
    `INSERT into billable_items (organization_id, project_id, expense_id, task_id, type, total_value_in_cents, updated_at)
    VALUES ($1, $2, $3, $4, $5, $6, NOW()) 
    RETURNING id, organization_id as "organizationId", project_id as "projectId", type, total_value_in_cents as "totalValueInCents"`,
    [
      input.organizationId,
      input.projectId,
      expenseId,
      taskId,
      input.type,
      input.totalValueInCents
    ]
  )

  const billableItem = result.rows[0]
  if (!billableItem)
    throw new Error('Failed to create billable item: no row returned')

  return billableItem
}

export async function createInvoice(
  client: Client,
  input: {
    organizationId: string
    customerId: string
    projectId: string
    invoice_number: string
    status: 'draft' | 'sent' | 'paid' | 'void'
  }
): Promise<Invoice> {
  const result = await client.query<Invoice>(
    `INSERT into invoices (organization_id, customer_id, project_id, invoice_number, status, updated_at)
    VALUES ($1, $2, $3, $4, $5, NOW()) 
    RETURNING id, organization_id as "organizationId", customer_id as "customerId", project_id as "projectId", invoice_number, status`,
    [
      input.organizationId,
      input.customerId,
      input.projectId,
      input.invoice_number,
      input.status
    ]
  )

  const invoice = result.rows[0]
  if (!invoice) throw new Error('Failed to create invoice: no row returned')

  return invoice
}

export async function createBillableItemPortion(
  client: Client,
  input: {
    organizationId: string
    billableItemId: string
    invoiceId: string
    amountInCents: bigint
  }
): Promise<BillableItemPortion> {
  const result = await client.query<BillableItemPortion>(
    `INSERT into billable_item_portions (organization_id, billable_item_id, invoice_id, amount_in_cents)
    VALUES ($1, $2, $3, $4) 
    RETURNING id, organization_id as "organizationId", billable_item_id as "billableItemId", invoice_id as "invoiceId", amount_in_cents as "amountInCents"`,
    [
      input.organizationId,
      input.billableItemId,
      input.invoiceId,
      input.amountInCents
    ]
  )

  const billableItemPortion = result.rows[0]
  if (!billableItemPortion)
    throw new Error('Failed to create billable item portion: no row returned')

  return billableItemPortion
}
