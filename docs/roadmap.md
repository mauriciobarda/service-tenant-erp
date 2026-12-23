# Project Development Roadmap

This document outlines the planned execution phases, technical milestones, and completion status for the Service Tenant ERP.

The project follows a **Domain-first** implementation strategy: establishing relational data integrity, core business processes, and contract specification before writing application code.

---

## Phase 0: System Architecture & Specifications

_Goal: Establish technical specifications, data contracts, and project scope prior to implementation._

- [x] Define core project vision and high-level goals (`README.md`)
- [x] Document core business processes and domain nouns (`docs/business-process.md`)
- [x] Select the technical stack and document it (`README.md`)
- [x] Establish data architectural decisions and draw high-level ERD (`docs/database.md`)
- [x] Define global software layers, directory tree, and data flow (`docs/architecture.md`)
- [x] Document low-level table schemas, data types, and structural field rules (`docs/database.md`)
- [x] Outline initial REST API endpoints for seeding and core loop validation (`docs/api.md`)

## Phase 1: Environment Setup & Database Foundations

_Goal: Create a runnable local environment with isolated database containers and migration management._

- [x] Set up global and API container-level configurations for Prettier, ESLint and Typescript
- [x] Write `compose.yaml` for local PostgreSQL containerization
- [x] Initialize Prisma ORM, map out ERD constraints, and execute the initial migration

## Phase 2: Testing Foundation & Developer Data

_Goal: Make database verification and local sample data repeatable without risking development data._

- [x] Add a PostgreSQL initialization SQL script, mounted into `/docker-entrypoint-initdb.d`, to create a dedicated test database on first initialization of a fresh data volume
- [x] Add a repeatable test setup that applies Prisma migrations to the test database
- [x] Configure Vitest and add representative fixtures and integration tests for tenant-scoped foreign keys constraints
- [x] Add representative PostgreSQL integration tests for format and status consistency check constraints, lifecycle triggers, and partial unique indexes
- [ ] Enforce child-record write restrictions for cancelled and completed projects & status immutability for completed projects; add integration tests
- [ ] Enforce task status/completed_at consistency and read-only behaviour for done tasks; add integration tests
- [ ] Build an automated idempotent database seed script using Prisma Client to hydrate mock tenant data
- [ ] Add and document the commands for migrating, testing, seeding, and resetting the corresponding databases
