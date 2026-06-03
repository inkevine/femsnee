# Entity Relationship Diagram — Detailed Description
## TZW LTD Fire Extinguisher Management System (FEMS)

This document explains **what each table stores**, **how entities relate**, and **why** key constraints exist. For the visual diagram, see `docs/ERD.md`.

---

## 1. Overview

The database `fems_db` uses **InnoDB** with **utf8mb4** encoding. All timestamps default to `CURRENT_TIMESTAMP` where noted. The model supports:

- Identity and access (users, tokens, OTP)
- Asset inventory (fire extinguishers)
- Operational workflows (inspections, maintenance)
- User messaging (notifications)

---

## 2. Entity: `users`

**Purpose:** Stores every person who can log into FEMS.

| Column | Type | Description |
|--------|------|-------------|
| `id` | INT UNSIGNED PK | Surrogate primary key |
| `first_name` | VARCHAR(100) | Given name; validated (letters, 2–100 chars) |
| `last_name` | VARCHAR(100) | Family name; same validation |
| `email` | VARCHAR(255) UNIQUE | Login identifier; **lowercase only** at application layer |
| `password_hash` | VARCHAR(255) | bcrypt hash; never store plain passwords |
| `role` | ENUM | `admin` \| `inspector` \| `user` — drives RBAC |
| `phone` | VARCHAR(20) NULL | Optional contact number |
| `is_active` | TINYINT(1) | `1` = can login; `0` = disabled by admin |
| `created_at` / `updated_at` | TIMESTAMP | Audit trail |

**Relationships:**

- One user may **create** many extinguishers (`fire_extinguishers.created_by`).
- One user may **schedule** many inspections (`inspections.scheduled_by`).
- One user may be **assigned** to many inspections (`inspections.assigned_inspector_id`).
- One user may **perform** many maintenance logs (`maintenance_logs.inspector_id`).
- One user receives many **notifications**.

**Business rules:**

- Email uniqueness prevents duplicate accounts.
- Deactivated users (`is_active = 0`) are rejected at login.
- Public registration always creates role `user`; admins promote roles via DB/seed.

---

## 3. Entity: `registration_otps`

**Purpose:** Temporary storage between “send OTP” and “complete registration”.

| Column | Description |
|--------|-------------|
| `email` | Target mailbox (lowercase) |
| `otp_hash` | bcrypt hash of 6-digit code |
| `payload` | JSON: `{ firstName, lastName, passwordHash }` pending verification |
| `expires_at` | 10-minute validity window |
| `attempts` | Failed verify counter (lockout after threshold) |

**Lifecycle:** Row inserted on `POST /users/register/send-otp`; deleted after successful `POST /users/register` or expiry.

---

## 4. Entity: `password_reset_tokens`

**Purpose:** One-time tokens for forgot-password flow.

| Column | Description |
|--------|-------------|
| `user_id` | FK → `users.id` |
| `token` | Random hex string (email link) |
| `expires_at` | Typically 1 hour |
| `used` | Prevents token reuse |

**On delete:** CASCADE when user deleted.

---

## 5. Entity: `refresh_tokens`

**Purpose:** Persist refresh JWT hashes for session renewal and logout revocation.

| Column | Description |
|--------|-------------|
| `user_id` | FK → `users.id` |
| `token_hash` | SHA-256 of refresh token |
| `revoked` | Set on logout |

Supports `POST /auth/refresh` and invalidates stolen refresh tokens on logout.

---

## 6. Entity: `fire_extinguishers`

**Purpose:** Core asset — each physical extinguisher in the fleet.

| Column | Description |
|--------|-------------|
| `serial_number` | UNIQUE business identifier |
| `location` | Building/room description |
| `type` | ENUM: Water, CO2, Foam, Dry Chemical |
| `size` | ENUM: 1.5 lb, 5 lb, 9 lb, 12 lb |
| `installation_date` | When placed in service |
| `expiry_date` | Must be after installation (validated) |
| `status` | active \| inactive \| expired \| maintenance |
| `notes` | Free text |
| `created_by` | FK → `users.id` (nullable, SET NULL on user delete) |

**Relationships:**

- One extinguisher → many **inspections**
- One extinguisher → many **maintenance_logs**

**Reporting:** Indexed on `status` and `expiry_date` for compliance dashboards.

---

## 7. Entity: `inspections`

**Purpose:** Scheduled and completed safety inspections.

| Column | Description |
|--------|-------------|
| `extinguisher_id` | FK → asset being inspected |
| `scheduled_by` | FK → user who created the schedule |
| `assigned_inspector_id` | FK → inspector (optional) |
| `inspection_date` / `inspection_time` | When inspection should occur |
| `status` | pending \| completed \| overdue \| cancelled |
| `result` | pass \| fail \| pending |
| `findings` | Inspector notes after completion |
| `completed_at` | Timestamp when marked done |

**Workflow:**

1. User/admin schedules → `status = pending`.
2. Background/report job may mark **overdue** if date passed.
3. Inspector completes → `result` + `findings` set.

**On delete:** CASCADE from extinguisher; scheduler user CASCADE.

---

## 8. Entity: `maintenance_logs`

**Purpose:** Records repair, refill, or service actions.

| Column | Description |
|--------|-------------|
| `extinguisher_id` | FK → asset serviced |
| `inspector_id` | FK → staff who performed work |
| `action_taken` | Short description (required) |
| `maintenance_date` | Date of service |
| `issues_identified` | Problems found |
| `notes` | Additional detail |

Only **admin** and **inspector** roles may create entries (RBAC).

---

## 9. Entity: `notifications`

**Purpose:** In-app alerts (inspection due, compliance, system).

| Column | Description |
|--------|-------------|
| `user_id` | Recipient |
| `title` / `message` | Display content |
| `type` | inspection \| maintenance \| compliance \| system |
| `is_read` | Inbox state |
| `related_id` | Optional link to inspection/extinguisher id |

---

## 10. Relationship cardinality summary

```
users (1) ──< (N) fire_extinguishers     [created_by, optional]
users (1) ──< (N) inspections          [scheduled_by]
users (1) ──< (N) inspections          [assigned_inspector_id, optional]
users (1) ──< (N) maintenance_logs     [inspector_id]
users (1) ──< (N) notifications

fire_extinguishers (1) ──< (N) inspections
fire_extinguishers (1) ──< (N) maintenance_logs
```

---

## 11. Referential integrity (ON DELETE)

| Child table | FK | ON DELETE |
|-------------|-----|-----------|
| fire_extinguishers | created_by → users | SET NULL |
| inspections | extinguisher_id | CASCADE |
| inspections | scheduled_by → users | CASCADE |
| inspections | assigned_inspector_id | SET NULL |
| maintenance_logs | extinguisher_id | CASCADE |
| maintenance_logs | inspector_id | CASCADE |
| notifications | user_id | CASCADE |
| password_reset_tokens | user_id | CASCADE |
| refresh_tokens | user_id | CASCADE |

---

## 12. Indexes and performance

| Table | Index | Use case |
|-------|-------|----------|
| users | role, is_active | Admin user list, active inspector lookup |
| fire_extinguishers | status, expiry_date, location | Reports, compliance |
| inspections | status, inspection_date, extinguisher_id | Dashboard workload |
| maintenance_logs | maintenance_date | History reports |
| notifications | user_id, is_read | Unread count |
| registration_otps | email, expires_at | OTP lookup and cleanup |

---

## 13. Data integrity beyond SQL

Application layer enforces:

- Lowercase emails before INSERT
- Password strength before hashing
- Enum values for type/size/status matching schema
- OTP expiry and attempt limits
- JWT role claims matching `users.role`

---

## 14. Schema source of truth

Canonical DDL: `database/schema.sql`  
Seed data: `database/seed.js` (demo admin, inspector, user accounts)
