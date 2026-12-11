import { randomUUID } from 'node:crypto'
import type { Client } from 'pg'

type Project = {
  id: string
  organizationId: string
  customerId: string
  managerMembershipId: string
  name: string
}

type ProjectPriority = 'low' | 'medium' | 'high'

type ProjectStatus =
  | 'planning'
  | 'scheduled'
  | 'in_progress'
  | 'on_hold'
  | 'cancelled'
  | 'completed'

type CreateProjectInput = {
  organizationId: string
  customerId: string
  managerMembershipId: string
  name?: string
  priority?: ProjectPriority
  status?: ProjectStatus
  plannedStartDate?: Date | null
  actualStartDate?: Date | null
  actualEndDate?: Date | null
}

export async function createProject(
  client: Client,
  input: CreateProjectInput
): Promise<Project> {
  const uniqueId = randomUUID()
  const name = input.name ?? `Project ${uniqueId.slice(0, 8)}`
  const priority = input.priority ?? 'medium'
  const status = input.status ?? 'planning'
  const plannedStartDate = input.plannedStartDate ?? null
  const actualStartDate = input.actualStartDate ?? null
  const actualEndDate = input.actualEndDate ?? null

  const result = await client.query<Project>(
    `INSERT into projects (organization_id, customer_id, manager_membership_id, name, priority, status, planned_start_date, actual_start_date, actual_end_date, updated_at)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())
    RETURNING id, organization_id as "organizationId", customer_id as "customerId", manager_membership_id as "managerMembershipId", name`,
    [
      input.organizationId,
      input.customerId,
      input.managerMembershipId,
      name,
      priority,
      status,
      plannedStartDate,
      actualStartDate,
      actualEndDate
    ]
  )

  const project = result.rows[0]

  if (!project) throw new Error('Failed to create project: no row returned')

  return project
}
