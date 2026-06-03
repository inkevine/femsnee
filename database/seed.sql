-- Seed data for development and testing
USE fems_db;

-- Default admin (password: Admin@123) - bcrypt hash generated at runtime in seed script
-- Inspector and user accounts created via seed.js

INSERT IGNORE INTO fire_extinguishers (serial_number, location, type, size, installation_date, expiry_date, status) VALUES
('FE-2024-001', 'Building A - Floor 1 Lobby', 'Dry Chemical', '5 lb', '2024-01-15', '2026-01-15', 'active'),
('FE-2024-002', 'Building A - Floor 2 East', 'CO2', '9 lb', '2024-02-20', '2026-02-20', 'active'),
('FE-2024-003', 'Building B - Warehouse', 'Foam', '12 lb', '2023-06-10', '2025-06-10', 'expired'),
('FE-2024-004', 'Building C - Kitchen', 'Water', '1.5 lb', '2024-03-01', '2026-03-01', 'active'),
('FE-2024-005', 'Building C - Parking Level', 'Dry Chemical', '5 lb', '2024-04-12', '2025-12-12', 'active');
