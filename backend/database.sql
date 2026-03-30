-- =============================================
-- Mini CRM Database Setup Script
-- Run this in MySQL Workbench or mysql CLI:
--   mysql -u root -p < database.sql
-- =============================================

CREATE DATABASE IF NOT EXISTS mini_crm;
USE mini_crm;

-- Admin Users Table
CREATE TABLE IF NOT EXISTS admins (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Leads Table
CREATE TABLE IF NOT EXISTS leads (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL,
  phone VARCHAR(20),
  company VARCHAR(100),
  source ENUM('website', 'referral', 'social_media', 'email_campaign', 'cold_outreach', 'other') DEFAULT 'website',
  message TEXT,
  status ENUM('new', 'contacted', 'qualified', 'converted', 'lost') DEFAULT 'new',
  assigned_to INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (assigned_to) REFERENCES admins(id) ON DELETE SET NULL
);

-- Follow-up Notes Table
CREATE TABLE IF NOT EXISTS notes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  lead_id INT NOT NULL,
  admin_id INT NOT NULL,
  note TEXT NOT NULL,
  follow_up_date DATE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (lead_id) REFERENCES leads(id) ON DELETE CASCADE,
  FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE CASCADE
);

-- Insert default admin (password: Admin@123)
INSERT INTO admins (name, email, password_hash)
VALUES (
  'Admin',
  'admin@crm.com',
  '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi'
)
ON DUPLICATE KEY UPDATE name = name;

-- Sample leads for demo
INSERT INTO leads (name, email, phone, company, source, message, status) VALUES
('Priya Sharma', 'priya@techstartup.in', '+91 98765 43210', 'TechStartup Pvt Ltd', 'website', 'Looking for a custom web application for our logistics company.', 'new'),
('Rajesh Kumar', 'rajesh@manufacturing.com', '+91 87654 32109', 'Kumar Manufacturing', 'referral', 'Need ERP integration and inventory management system.', 'contacted'),
('Anita Patel', 'anita@digitalagency.in', '+91 76543 21098', 'Digital Agency', 'social_media', 'Interested in building a mobile app for our clients.', 'qualified'),
('Mohammed Ali', 'ali@retail.com', '+91 65432 10987', 'Ali Retail Chain', 'email_campaign', 'Want to build an e-commerce platform with 500+ products.', 'converted'),
('Sunita Reddy', 'sunita@consulting.in', '+91 54321 09876', 'SR Consulting', 'website', 'Need a professional website redesign and SEO services.', 'new');
