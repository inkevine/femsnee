# Entity Relationship Diagram — FEMS Database

> **Detailed narrative** (column descriptions, workflows, delete rules): see [`ERD_DESCRIPTION.md`](./ERD_DESCRIPTION.md).

## Visual ERD (Mermaid)

```mermaid
erDiagram
    USERS ||--o{ PASSWORD_RESET_TOKENS : has
    USERS ||--o{ REFRESH_TOKENS : has
    REGISTRATION_OTPS }o--|| USERS : "pending signup by email"
    USERS ||--o{ FIRE_EXTINGUISHERS : creates
    USERS ||--o{ INSPECTIONS : schedules
    USERS ||--o{ INSPECTIONS : assigned_to
    USERS ||--o{ MAINTENANCE_LOGS : performs
    USERS ||--o{ NOTIFICATIONS : receives

    FIRE_EXTINGUISHERS ||--o{ INSPECTIONS : has
    FIRE_EXTINGUISHERS ||--o{ MAINTENANCE_LOGS : has

    USERS {
        int id PK
        string first_name
        string last_name
        string email UK
        string password_hash
        enum role
        string phone
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }

    FIRE_EXTINGUISHERS {
        int id PK
        string serial_number UK
        string location
        enum type
        enum size
        date installation_date
        date expiry_date
        enum status
        text notes
        int created_by FK
    }

    INSPECTIONS {
        int id PK
        int extinguisher_id FK
        int scheduled_by FK
        int assigned_inspector_id FK
        date inspection_date
        time inspection_time
        enum status
        enum result
        text findings
    }

    MAINTENANCE_LOGS {
        int id PK
        int extinguisher_id FK
        int inspector_id FK
        string action_taken
        date maintenance_date
        text issues_identified
        text notes
    }

    NOTIFICATIONS {
        int id PK
        int user_id FK
        string title
        text message
        enum type
        boolean is_read
        int related_id
    }
```

## Table Relationships

| Parent | Child | Relationship | On Delete |
|--------|-------|--------------|-----------|
| users | fire_extinguishers | 1:N (created_by) | SET NULL |
| users | inspections | 1:N (scheduled_by) | CASCADE |
| users | inspections | 1:N (assigned_inspector) | SET NULL |
| users | maintenance_logs | 1:N (inspector_id) | CASCADE |
| users | notifications | 1:N | CASCADE |
| fire_extinguishers | inspections | 1:N | CASCADE |
| fire_extinguishers | maintenance_logs | 1:N | CASCADE |

## Key Constraints

- **users.email** — UNIQUE, prevents duplicate registration
- **fire_extinguishers.serial_number** — UNIQUE
- **Role enum** — admin | inspector | user
- **Extinguisher type** — Water, CO2, Foam, Dry Chemical
- **Extinguisher size** — 1.5 lb, 5 lb, 9 lb, 12 lb

## Indexes (Performance)

| Table | Index | Purpose |
|-------|-------|---------|
| users | email (UK), role | Login and RBAC queries |
| fire_extinguishers | status, expiry_date | Compliance reports |
| inspections | status, inspection_date | Pending/overdue reports |
| maintenance_logs | maintenance_date | History reports |
| notifications | user_id, is_read | Inbox queries |
