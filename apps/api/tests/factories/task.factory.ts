import { Client } from 'pg'

export async function createTask(
  client: Client,
  input: {
    organizationId: string
    projectId: string
    title?: string
    status?: 'todo' | 'in_progress' | 'cancelled' | 'done'
    priority?: 'low' | 'medium' | 'high'
  }
) {
  const title = input.title ?? 'Test Task'
  const status = input.status ?? 'todo'
  const priority = input.priority ?? 'medium'

  const result = await client.query(
    `INSERT into tasks (organization_id, project_id, title, status, priority, updated_at)
    VALUES ($1, $2, $3, $4, $5, NOW())
    RETURNING id`,
    [input.organizationId, input.projectId, title, status, priority]
  )

  const task = result.rows[0]
  if (!task) throw new Error('Failed to create task: no row returned')

  return task
}
