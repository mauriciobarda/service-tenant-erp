import { randomUUID } from 'node:crypto'
import { type Client } from 'pg'

type Organization = {
  id: string
  name: string
  slug: string
}

type User = {
  id: string
  name: string
  email: string
}

type MembershipRole = 'owner' | 'employee'

type OrganizationMembership = {
  id: string
  organizationId: string
  userId: string
  name: string
  role: MembershipRole
}

export async function createOrganization(
  client: Client,
  input: { name?: string; slug?: string } = {}
): Promise<Organization> {
  const uniqueId = randomUUID()
  const name = input.name ?? `Test Organization ${uniqueId.slice(0, 8)}`
  const slug = input.slug ?? `test-organization-${uniqueId}`

  const result = await client.query<Organization>(
    `INSERT into organizations (name, slug, updated_at)
    VALUES ($1, $2, NOW())
    RETURNING id, name, slug`,
    [name, slug]
  )

  const organization = result.rows[0]
  if (!organization)
    throw new Error('Failed to create organization: no row returned')

  return organization
}

export async function createUser(
  client: Client,
  input: { name?: string; email?: string } = {}
): Promise<User> {
  const uniqueId = randomUUID()
  const name = input.name ?? `Test User ${uniqueId.slice(0, 8)}`
  const email = input.email ?? `test-${uniqueId}@example.com`

  const result = await client.query<User>(
    `INSERT into users (name, email, password_hash, updated_at)
    VALUES ($1, $2, $3, NOW())
    RETURNING id, name, email`,
    [name, email, 'test-only-hashed-password']
  )

  const user = result.rows[0]
  if (!user) throw new Error('Failed to create user: no row returned')

  return user
}

export async function createOrganizationMembership(
  client: Client,
  input: {
    organizationId: string
    userId: string
    role: MembershipRole
    name?: string
  }
): Promise<OrganizationMembership> {
  const name = input.name ?? 'Test Member'

  const result = await client.query<OrganizationMembership>(
    `INSERT into organization_memberships (organization_id, user_id, name, role, updated_at)
    VALUES ($1, $2, $3, $4, NOW())
    RETURNING id, organization_id as "organizationId", user_id as "userId", name, role `,
    [input.organizationId, input.userId, name, input.role]
  )

  const membership = result.rows[0]
  if (!membership)
    throw new Error('Failed to create membership: no row returned')

  return membership
}
