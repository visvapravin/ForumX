# ForumX Production Role & Authorization Model

## 1. Overview

ForumX uses a multi-tenant, role-based access control (RBAC) model combined with stateless JWT authentication.

This document outlines the account roles, support participant roles, permission structures, and tenant scoping rules implemented in **Phase A (Role & Registration Security Foundation)**.

---

## 2. Account Roles vs. Support Participant Roles

> [!IMPORTANT]
> **Account Roles** and **Support Participant Roles** are separate domain concepts and must not be confused or merged.

- **Account Role**: System-wide privilege level stored in PostgreSQL (`roles` & `user_roles` tables) and encoded in JWT claims (`roles: [...]`). Account roles determine system operations (e.g. queue review, staff administration, content reporting).
- **Support Participant Role**: Specific role within a private support ticket session stored in `support_session_participants.role`. Determines capabilities inside a private chat room.

| Domain Concept | Storage Location | Values | Purpose |
| :--- | :--- | :--- | :--- |
| **Account Role** | `roles`, `user_roles` | `PLATFORM_ADMIN`, `TENANT_ADMIN`, `MODERATOR`, `USER`, `GUEST` | System access, administrative APIs, moderation queue |
| **Support Participant Role** | `support_session_participants` | `CUSTOMER`, `MODERATOR`, `LEAD_MODERATOR` | Active chat room participation, session lifecycle |

### Example Mapping:
- **Account `USER`** → Support participant **`CUSTOMER`** (ticket creator)
- **Account `MODERATOR`** → Support participant **`MODERATOR`** or **`LEAD_MODERATOR`** (claimed support ticket staff)
- **Account `TENANT_ADMIN`** → Support participant **`MODERATOR`** or **`LEAD_MODERATOR`** (supervisor)

---

## 3. Production Account Role Definitions

### 1. `PLATFORM_ADMIN`
- **Scope**: System-wide platform operator.
- **Description**: Superuser managing cross-tenant configurations, platform telemetry, system health, and workspace lifecycle.
- **Tenant Scope**: Associated with system tenant (`users.tenant_id`).

### 2. `TENANT_ADMIN`
- **Scope**: Administrator of ONE specific tenant organization.
- **Description**: Organization workspace administrator managing tenant staff, moderator invitations, workspace settings, and overall tenant operations.
- **Tenant Scope**: Strictly bound to `users.tenant_id`. Cannot perform operations across other tenants.

### 3. `MODERATOR`
- **Scope**: Operational staff of ONE specific tenant organization.
- **Description**: Operational user responsible for processing public forum reports, enforcing content policy, claiming support tickets, and participating in private support chats.
- **Tenant Scope**: Strictly bound to `users.tenant_id`.

### 4. `USER`
- **Scope**: Standard tenant user.
- **Description**: Regular participant who creates forum questions, writes answers, posts comments, votes, reports content, and raises support tickets.
- **Tenant Scope**: Strictly bound to `users.tenant_id`. Assigned automatically to all self-registered accounts.

### 5. `GUEST`
- **Scope**: Unauthenticated context.
- **Description**: Anonymous visitor viewing public content.

---

## 4. Public Registration Security Policy

- **Endpoint**: `POST /api/v1/auth/register`
- **Policy**: Public registration **ALWAYS** assigns `RoleType.USER` unconditionally.
- **Privilege Escalation Prevention**: Username substring checks for `"moderator"` or `"admin"` have been permanently removed. Clients cannot supply or self-select `MODERATOR`, `TENANT_ADMIN`, or `PLATFORM_ADMIN`.

---

## 5. Dev Persona Isolation Policy

- **Environment Isolation**: `DevPersonaSeeder` is configured with `@Profile({"dev", "local", "test"})`.
- **Default Profile Execution**: Excluded from Spring's `"default"` profile.
- **Production Safety**: In production or when profile is unassigned (`"default"`), `DevPersonaSeeder` will not execute, preventing seeding of hardcoded development credentials (`Password123!`).
