# System Architecture Specifications

This document defines the **technical architecture**, **operational layers**, **execution flow**, **directory organization**, and **data isolation mechanisms** for the Service Tenant ERP platform. It serves as the engineering blueprint for the platform's execution core.

## HTTP Requests Lifecycle & Backend Layer Architecture

The backend engine processes incoming requests through a sequence of **decoupled layers**. Each layer has a singular responsibility and can only communicate with the layer beneath it.

The application adopts a **Clean Request Pipeline**, consisting of a **Infrastructural Middleware Chain** feeding into a **Pragmatic 2-Layer Model** (Controller &rarr; Use Case). This design decouples HTTP transport mechanics and multi-tenant routing from domain business while keeping data access straightforward via Prisma ORM.

### Request Lifecycle Diagram

```mermaid
flowchart TD
    classDef layerStyle fill:#f9f9f9,stroke:#333,stroke-width:2px;
    classDef boundaryStyle stroke-dasharray: 5 5, fill:#ffffff, stroke:#666;

    Client[React Client / Frontend] -->|1. HTTP Request + Auth Cookie| Middleware

    subgraph Express_Backend [Express Backend App Boundary]
        Middleware["Express Middleware Chain
        - Verifies Cookie Session
        - Validates Workspace Membership via Header
        -Injects Authorized req.tenantId Context & req.userRole
        - Global Error Catching"]

        Middleware -->|2. Secure Context & Raw Payload| Controller["Controller Layer
        - Executes Zod Input Validation
        - Maps incoming parameters
        - Formats HTTP JSON Responses"]

        %% The Unified Layer combining logic and data access via Prisma
        subgraph UseCase_Layer [Pragmatic Use Case Layer]
            DirectionalBusiness["Core Domain Logic
            - Lifecycle State Changes
            - Workflow Rules
            - Data Mutations"]

            PrismaEngine["Prisma Client Engine
            - Native SQL Generation
            - Isolated Transactions
            - Type-Safe Relational Data Mapping"]

            DirectionalBusiness <==> PrismaEngine
        end

        Controller -->|3. Triggers Execution DTO| DirectionalBusiness
    end

    PrismaEngine <-->|4. Direct Database Connection| DB[(PostgreSQL Database)]
    Controller -->|5. HTTP JSON Response| Client
```

### Layer Responsibilities

- **Express Middleware Chain:** Handles session extraction, verifies that the user belongs to the requested workspace (binding `req.tenantId` and `req.userRole`), and catches global exception.
- **Controller Layer:** Executes structural validation via _Zod_, transforms raw parameters into type-safe DTOs, and sets HTTP status responses.
- **Pragmatic Use Case Layer:** Executes core domain logic and runs direct _Prisma Client_ queries.

## Directory and File System Organization

The project uses a **Feature-Based Modular Structure** under `src/modules`. Code is organized around business domain entities rather than technical roles.

### Root Workspace Structure

```text
service-tenant-erp/
├── apps/
│   ├── api/                    # Express + TypeScript Backend API
│   └── web/                    # React + Vite Frontend Client
├── packages/
│   └── contracts/              # Shared Zod validation schemas & types
├── docs/
├── compose.yaml
├── package.json
└── eslint.config.js
```

### API Application (apps/api)

```text
apps/api/
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts
├── tests/
│   ├── factories/
│   ├── fixtures/
│   ├── helpers/
│   ├── integration/
│   └── unit/
├── src/
│   ├── config/
│   │   └── env.ts                  # Runtime environment parsing via Zod
│   ├── middleware/
│   │   ├── auth.middleware.ts
│   │   ├── tenant.middleware.ts    # Validates membership and binds data
│   │   └── error.middleware.ts
│   ├── types/
│   │   └── express.d.ts            # Express request augmentation for tenant context
│   ├── utils/
│   └── modules/                    # Domain Feature Modules
│       ├── auth/
│       ├── users/
│       ├── customers/
│       ├── projects/
│       ├── tasks/
│       ├── expenses/
│       └── invoices/
│           ├── [module].routes.ts
│           ├── [module].controller.ts
│           ├── [module].schemas.ts
│           └── use-cases/           #Single-purpose transaction handlers
│               ├── create-[entity].ts
│               └── update-[entity].ts
│   ├── app.ts
│   └── server.ts
├── Dockerfile
├── eslint.config.js
├── prisma7.config.ts
├── vitest.config.ts
└── tsconfig.json
```

## Multi-Tenancy & Data Isolation

Data isolation is enforced via **User-First Global Authentication and Workspace Context Verification**.

### Tenant Verification Flow

Users authenticate once globally and are then presented with a router dashboard to select from their authorized workspaces. Once a workspace is selected, the client attaches that active workspace ID to all operational requests, which is validated by the express middleware on every request.

```mermaid
sequenceDiagram
    autonumber
    actor Client as React Client
    participant MW as Tenant Middleware
    participant Engine as Express Controller
    participant DB as PostgreSQL (Prisma)

    Client->>MW: HTTP Request (X-Organization-Id Header + Auth Cookie)
    MW->>DB: Verify User has Active Membership for this Organization ID
    DB->>MW: Confirm Active Membership & Return Role Context
    Note over MW: Injects req.tenantId & req.userRole into Request Object
    MW->>Engine: Forward Sanitized Request Context
    Engine->>DB: Execute Query (WHERE organization_id = req.tenantId)
    DB-->>Client: Returns Isolated Dataset Response
```
