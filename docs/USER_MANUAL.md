# User Manual — TZW LTD Fire Extinguisher Management System

## Getting Started

1. Open the application URL (default: http://localhost:5173)
2. Sign in with your credentials or register a new account
3. Use the sidebar to navigate between modules

## User Roles

### Admin
- Manage all fire extinguishers (create, edit, delete)
- View all reports and export PDF/CSV
- List system users
- Full dashboard access

### Inspector
- Register and update extinguishers
- Complete inspections and log maintenance
- View and export reports

### User
- View extinguisher status
- Schedule inspections
- View inspection history on the Inspections page

## Modules

### Dashboard
Shows real-time KPIs: total extinguishers, pending/overdue inspections, and compliance rate. Highlights expired units requiring attention.

### Fire Extinguishers
- **View** — Browse inventory with status badges
- **Add** (Admin/Inspector) — Register serial number, location, type, size, dates, status
- **Edit** — Update location, dates, status
- **Delete** (Admin only) — Remove records

**Extinguisher Types:** Water, CO₂, Foam, Dry Chemical  
**Sizes:** 1.5 lb, 5 lb, 9 lb, 12 lb

### Inspections
1. Click **Schedule Inspection**
2. Select extinguisher, date, and time
3. Relevant inspectors receive notifications automatically

Inspectors can **Log Maintenance** with action taken, issues, and recommendations.

### Reports
- Switch between Inventory, Inspection, Compliance, and Maintenance reports
- Use period filter on Inventory (daily/monthly/yearly)
- **Export CSV** or **Export PDF** for offline sharing

### Profile
View your name, email, and assigned role.

## Password Requirements

- Minimum 8 characters
- At least one uppercase letter, one lowercase letter, and one number

## Forgot Password

Use the API endpoint `POST /api/users/forgot-password` with your email. In development, the reset token is returned in the response for testing.

## Support

Contact TZW LTD IT support for account issues or system access requests.
