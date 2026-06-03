# FEMS — Input Validation Rules

Central implementation: `packages/shared/validators.js`  
Applied via `validateRequest` middleware on each Express route.

---

## Email (all services)

| Rule | Detail |
|------|--------|
| Required | Yes (where email is collected) |
| Format | Valid email structure |
| **Case** | **Lowercase only — capital letters rejected** |
| Max length | 255 characters |
| Storage | Sanitized to lowercase before DB |

**Endpoints:** login, register/send-otp, register, forgot-password.

**Example valid:** `inspector@tzw.ltd`  
**Example invalid:** `Inspector@tzw.ltd` (capital I)

---

## Password

| Rule | Detail |
|------|--------|
| Length | 8–20 characters |
| Complexity | At least one uppercase, one lowercase, one digit |
| Hashing | bcrypt (12 rounds) before storage |

**Endpoints:** register, change-password, reset-password.

---

## Person name (first / last)

| Rule | Detail |
|------|--------|
| Length | 2–100 characters |
| Characters | Letters, spaces, hyphen, apostrophe only |
| Trim | Leading/trailing whitespace removed |

---

## OTP (registration)

| Rule | Detail |
|------|--------|
| Length | Exactly 6 characters |
| Type | Numeric digits only |

---

## Phone (optional, profile)

| Rule | Detail |
|------|--------|
| Length | 7–20 characters |
| Characters | Digits, space, `+`, `-`, `(`, `)` |

---

## Fire extinguisher

| Field | Rules |
|-------|--------|
| serialNumber | Required on create; max 50; trimmed |
| location | Required; max 255 |
| type | One of: Water, CO2, Foam, Dry Chemical |
| size | One of: 1.5 lb, 5 lb, 9 lb, 12 lb |
| installationDate | ISO date YYYY-MM-DD |
| expiryDate | ISO date; must be **after** installationDate |
| status | active, inactive, expired, maintenance |
| notes | Optional; max 2000 chars |

---

## Inspection

| Field | Rules |
|-------|--------|
| extinguisherId | Positive integer |
| inspectionDate | ISO date |
| inspectionTime | 24h `HH:MM` or `HH:MM:SS` |
| assignedInspectorId | Optional positive integer |
| result (complete) | `pass` or `fail` |
| findings | Optional; max 2000 chars |

---

## Maintenance log

| Field | Rules |
|-------|--------|
| extinguisherId | Positive integer |
| actionTaken | Required; max 500 chars |
| maintenanceDate | ISO date |
| issuesIdentified / notes | Optional; max 2000 chars |

---

## Admin: user status

| Field | Rules |
|-------|--------|
| isActive | Must be boolean `true` or `false` |

---

## HTTP response on validation failure

```json
{
  "success": false,
  "message": "Email must not contain capital letters — use lowercase only",
  "errors": [ { "type": "field", "msg": "...", "path": "email", ... } ]
}
```

Status code: **400 Bad Request**

---

## Frontend parity

`frontend/src/utils/validation.js` mirrors these rules for immediate feedback before API calls. Email inputs auto-convert typing to lowercase on Login and Register screens.
