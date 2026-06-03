-- TZW LTD Fire Extinguisher Management System
-- MySQL 8 Database Schema

CREATE DATABASE IF NOT EXISTS fems_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE fems_db;

-- ============================================================
-- USER MANAGEMENT
-- ============================================================

CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('admin', 'inspector', 'user') NOT NULL DEFAULT 'user',
  phone VARCHAR(20) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  has_logged_in TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_users_role (role),
  INDEX idx_users_active (is_active)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  token VARCHAR(255) NOT NULL UNIQUE,
  expires_at TIMESTAMP NOT NULL,
  used TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_reset_user (user_id),
  INDEX idx_reset_expires (expires_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS registration_otps (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255) NOT NULL,
  otp_hash VARCHAR(255) NOT NULL,
  payload JSON NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  attempts INT UNSIGNED NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_reg_otp_email (email),
  INDEX idx_reg_otp_expires (expires_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS refresh_tokens (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  token_hash VARCHAR(255) NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  revoked TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_refresh_user (user_id)
) ENGINE=InnoDB;

-- ============================================================
-- FIRE EXTINGUISHER MANAGEMENT
-- ============================================================

CREATE TABLE IF NOT EXISTS fire_extinguishers (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  serial_number VARCHAR(50) NOT NULL UNIQUE,
  location VARCHAR(255) NOT NULL,
  type ENUM('Water', 'CO2', 'Foam', 'Dry Chemical') NOT NULL,
  size ENUM('1.5 lb', '5 lb', '9 lb', '12 lb') NOT NULL,
  installation_date DATE NOT NULL,
  expiry_date DATE NOT NULL,
  status ENUM('active', 'inactive', 'expired', 'maintenance') NOT NULL DEFAULT 'active',
  notes TEXT NULL,
  created_by INT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_ext_status (status),
  INDEX idx_ext_expiry (expiry_date),
  INDEX idx_ext_location (location)
) ENGINE=InnoDB;

-- ============================================================
-- INSPECTION & MAINTENANCE
-- ============================================================

CREATE TABLE IF NOT EXISTS inspections (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  extinguisher_id INT UNSIGNED NOT NULL,
  scheduled_by INT UNSIGNED NOT NULL,
  assigned_inspector_id INT UNSIGNED NULL,
  inspection_date DATE NOT NULL,
  inspection_time TIME NOT NULL,
  status ENUM('pending', 'completed', 'overdue', 'cancelled') NOT NULL DEFAULT 'pending',
  result ENUM('pass', 'fail', 'pending') NULL DEFAULT 'pending',
  findings TEXT NULL,
  completed_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (extinguisher_id) REFERENCES fire_extinguishers(id) ON DELETE CASCADE,
  FOREIGN KEY (scheduled_by) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (assigned_inspector_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_insp_status (status),
  INDEX idx_insp_date (inspection_date),
  INDEX idx_insp_ext (extinguisher_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS maintenance_logs (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  extinguisher_id INT UNSIGNED NOT NULL,
  inspector_id INT UNSIGNED NOT NULL,
  action_taken VARCHAR(500) NOT NULL,
  maintenance_date DATE NOT NULL,
  issues_identified TEXT NULL,
  notes TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (extinguisher_id) REFERENCES fire_extinguishers(id) ON DELETE CASCADE,
  FOREIGN KEY (inspector_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_maint_date (maintenance_date),
  INDEX idx_maint_ext (extinguisher_id)
) ENGINE=InnoDB;

-- ============================================================
-- NOTIFICATIONS
-- ============================================================

CREATE TABLE IF NOT EXISTS notifications (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  type ENUM('inspection', 'maintenance', 'compliance', 'system') NOT NULL DEFAULT 'system',
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  related_id INT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_notif_user (user_id),
  INDEX idx_notif_read (is_read)
) ENGINE=InnoDB;
