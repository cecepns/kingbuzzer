-- KingBuzzer SMM Panel Database Dump
-- Created: 2026-10-12

CREATE DATABASE IF NOT EXISTS `kingbuzzer_db` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `kingbuzzer_db`;

-- 1. Table Users
DROP TABLE IF EXISTS `balance_mutations`;
DROP TABLE IF EXISTS `orders`;
DROP TABLE IF EXISTS `deposits`;
DROP TABLE IF EXISTS `services`;
DROP TABLE IF EXISTS `settings`;
DROP TABLE IF EXISTS `users`;

CREATE TABLE `users` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(100) NOT NULL,
  `username` VARCHAR(50) NOT NULL UNIQUE,
  `email` VARCHAR(100) NOT NULL UNIQUE,
  `password` VARCHAR(255) NOT NULL,
  `phone` VARCHAR(25) DEFAULT '',
  `balance` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `role` ENUM('admin', 'user') NOT NULL DEFAULT 'user',
  `status` ENUM('active', 'suspended') NOT NULL DEFAULT 'active',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Table Services
CREATE TABLE `services` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `provider_service_id` INT NOT NULL,
  `category` VARCHAR(100) NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `type` VARCHAR(50) NOT NULL DEFAULT 'Default',
  `rate_usd` DECIMAL(10,4) NOT NULL DEFAULT 0.0000,
  `min_quantity` INT NOT NULL DEFAULT 10,
  `max_quantity` INT NOT NULL DEFAULT 100000,
  `refill` TINYINT(1) NOT NULL DEFAULT 0,
  `cancel` TINYINT(1) NOT NULL DEFAULT 0,
  `custom_rate_idr` DECIMAL(15,2) DEFAULT NULL,
  `custom_markup_percent` DECIMAL(5,2) DEFAULT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `show_on_home` TINYINT(1) NOT NULL DEFAULT 0,
  `description` TEXT DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_provider_id` (`provider_service_id`),
  INDEX `idx_category` (`category`),
  INDEX `idx_active` (`is_active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Table Orders
CREATE TABLE `orders` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `order_code` VARCHAR(50) NOT NULL UNIQUE,
  `user_id` INT NOT NULL,
  `service_id` INT NOT NULL,
  `provider_order_id` VARCHAR(50) DEFAULT NULL,
  `target_link` TEXT NOT NULL,
  `quantity` INT NOT NULL,
  `price_idr` DECIMAL(15,2) NOT NULL,
  `rate_idr_per_1k` DECIMAL(15,2) NOT NULL,
  `cost_usd` DECIMAL(10,4) NOT NULL DEFAULT 0.0000,
  `start_count` VARCHAR(50) DEFAULT '0',
  `remains` VARCHAR(50) DEFAULT '0',
  `status` ENUM('Pending', 'Processing', 'In Progress', 'Completed', 'Partial', 'Canceled', 'Error') NOT NULL DEFAULT 'Pending',
  `provider_status` VARCHAR(50) DEFAULT NULL,
  `refill_status` VARCHAR(50) DEFAULT NULL,
  `error_message` TEXT DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`service_id`) REFERENCES `services`(`id`) ON DELETE RESTRICT,
  INDEX `idx_status` (`status`),
  INDEX `idx_order_code` (`order_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Table Deposits
CREATE TABLE `deposits` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `deposit_code` VARCHAR(50) NOT NULL UNIQUE,
  `user_id` INT NOT NULL,
  `amount` DECIMAL(15,2) NOT NULL,
  `unique_code` INT NOT NULL DEFAULT 0,
  `total_transfer` DECIMAL(15,2) NOT NULL,
  `payment_method` VARCHAR(50) NOT NULL,
  `proof_image` VARCHAR(255) DEFAULT NULL,
  `status` ENUM('pending', 'approved', 'rejected', 'expired') NOT NULL DEFAULT 'pending',
  `notes` TEXT DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  INDEX `idx_deposit_status` (`status`),
  INDEX `idx_deposit_code` (`deposit_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Table Balance Mutations
CREATE TABLE `balance_mutations` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NOT NULL,
  `type` ENUM('credit', 'debit') NOT NULL,
  `amount` DECIMAL(15,2) NOT NULL,
  `balance_before` DECIMAL(15,2) NOT NULL,
  `balance_after` DECIMAL(15,2) NOT NULL,
  `reference_type` ENUM('order', 'deposit', 'refund', 'admin_adjustment') NOT NULL,
  `reference_id` INT DEFAULT NULL,
  `description` VARCHAR(255) NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  INDEX `idx_user_mutation` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Table Settings
CREATE TABLE `settings` (
  `setting_key` VARCHAR(100) PRIMARY KEY,
  `setting_value` TEXT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Initial Settings
INSERT INTO `settings` (`setting_key`, `setting_value`) VALUES
('jap_api_url', 'https://justanotherpanel.com/api/v2'),
('jap_api_key', ''),
('usd_to_idr_rate', '16000'),
('global_markup_percent', '25'),
('site_name', 'KingBuzzer'),
('site_tagline', 'Pusat Layanan Social Media Panel Termurah & Tercepat #1 di Indonesia'),
('site_announcement', '🎉 Selamat datang di KingBuzzer! Layanan Instagram, TikTok & YouTube otomatis aktif 24/7 dengan proses kilat dan garansi isi ulang.'),
('contact_whatsapp', '082214094779'),
('contact_telegram', '@kingbuzzersupport'),
('contact_email', 'support@kingbuzzer.id'),
('min_deposit', '10000'),
('bank_accounts', '[{"bank":"BCA","account_number":"8735019283","account_name":"PT KINGBUZZER DIGITAL","type":"Bank Transfer"},{"bank":"MANDIRI","account_number":"1370019283741","account_name":"PT KINGBUZZER DIGITAL","type":"Bank Transfer"},{"bank":"QRIS All Payment","account_number":"NMID: ID1020304050","account_name":"KINGBUZZER QRIS","type":"Instant QRIS"},{"bank":"DANA / GoPay / OVO","account_number":"081234567890","account_name":"KINGBUZZER DIGITAL","type":"E-Wallet"}]');

-- Sample Initial Users (Password is bcrypt for 'admin123' and 'user123')
-- $2b$10$wO0.VlE7k5YyWJz8Z2.7.OGcM0r9U5E9i7M4h6iV6J9I7V5o6Hk0i -> will be seeded via script to ensure accurate bcrypt salt
