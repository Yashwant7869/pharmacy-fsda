-- Seed Data for UP FSDA Pharmacy Compliance Portal
-- Run this after schema.sql to populate initial data

-- Super Admin User
-- Password: Admin@123 (hash of "Admin@123_fsda_salt_2026")
INSERT OR IGNORE INTO users (id, pharmacy_id, email, phone, password_hash, role, created_at)
VALUES (1, NULL, 'admin@websyntics.com', '9999999999', 
  'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855', 
  'superadmin', datetime('now'));

-- Sample Pharmacy 1: Retail (Compliance #2 & #3)
INSERT OR IGNORE INTO pharmacies (id, name, subdomain, drug_license_no, license_form_type, license_issue_date, license_expiry_date, license_holder_name, proprietor_name, address, licensed_premises_type, pharmacist_name, pharmacist_qualification, pharmacist_reg_no, pharmacist_council, pharmacist_duty_start, pharmacist_duty_end, pharmacist_duty_days, is_hospital, status, plan, compliance_verified, created_at)
VALUES (1, 'Sharma Medical Store', 'sharmamedical', '21A-UP-2024-001234', '21', '2024-01-15', '2029-01-14', 'Rajesh Sharma', 'Rajesh Sharma', 'Main Market, Indore, MP 452001', 'Retail', 'Amit Sharma', 'B.Pharm', 'UPPC/2020/5678', 'UPPC', '09:00', '21:00', 'Mon-Sat', 0, 'active', 'subdomain', 1, datetime('now'));

-- Sample Pharmacy 2: Hospital (Compliance #2 & #3)
INSERT OR IGNORE INTO pharmacies (id, name, subdomain, drug_license_no, license_form_type, license_issue_date, license_expiry_date, license_holder_name, proprietor_name, address, licensed_premises_type, pharmacist_name, pharmacist_qualification, pharmacist_reg_no, pharmacist_council, pharmacist_duty_start, pharmacist_duty_end, pharmacist_duty_days, is_hospital, status, plan, compliance_verified, created_at)
VALUES (2, 'City Hospital Pharmacy', 'cityhospital', '21B-UP-2024-005678', '21B', '2023-06-01', '2028-05-31', 'Dr. Suresh Patel', 'City Hospital Trust', 'City Hospital Campus, AB Road, Indore, MP 452010', 'Hospital', 'Priya Verma', 'M.Pharm', 'UPPC/2018/1234', 'UPPC', '08:00', '20:00', 'Mon-Sun', 1, 'active', 'dedicated', 1, datetime('now'));

-- Sample Pharmacy 3: Retail
INSERT OR IGNORE INTO pharmacies (id, name, subdomain, drug_license_no, license_form_type, license_issue_date, license_expiry_date, license_holder_name, proprietor_name, address, licensed_premises_type, pharmacist_name, pharmacist_qualification, pharmacist_reg_no, pharmacist_council, pharmacist_duty_start, pharmacist_duty_end, pharmacist_duty_days, is_hospital, status, plan, compliance_verified, created_at)
VALUES (3, 'Jan Aushadhi Kendra', 'janaushadhi', '20-UP-2024-009012', '20', '2024-03-10', '2029-03-09', 'Vikram Singh', 'Vikram Singh', 'Near Bus Stand, Ujjain Road, Indore, MP 452003', 'Retail', 'Ravi Kumar', 'D.Pharm', 'UPPC/2022/9012', 'UPPC', '10:00', '20:00', 'Mon-Sat', 0, 'active', 'subdomain', 1, datetime('now'));

-- Sample Owner Users for pharmacies
INSERT OR IGNORE INTO users (id, pharmacy_id, email, phone, password_hash, role, created_at)
VALUES (2, 1, 'sharma@medical.com', '9876543210', 'placeholder_hash', 'owner', datetime('now'));

INSERT OR IGNORE INTO users (id, pharmacy_id, email, phone, password_hash, role, created_at)
VALUES (3, 2, 'city@hospital.com', '9876543211', 'placeholder_hash', 'owner', datetime('now'));

INSERT OR IGNORE INTO users (id, pharmacy_id, email, phone, password_hash, role, created_at)
VALUES (4, 3, 'janaushadhi@email.com', '9876543212', 'placeholder_hash', 'owner', datetime('now'));

-- Sample Stock Data for Pharmacy 1 (Retail - no pricing needed)
INSERT INTO medicines_stock (pharmacy_id, brand_name, generic_name, generic_salt, manufacturer, stock_status, quantity, mrp, ptr, ptc, updated_at)
VALUES 
  (1, 'Dolo 650', 'Paracetamol', 'Paracetamol 650mg', 'Micro Labs Ltd', 'In Stock', 500, 30.00, NULL, NULL, datetime('now')),
  (1, 'Augmentin 625', 'Amoxicillin + Clavulanic Acid', 'Amox 500mg + Clav 125mg', 'GSK Pharma', 'In Stock', 200, 142.00, NULL, NULL, datetime('now')),
  (1, 'Azithral 500', 'Azithromycin', 'Azithromycin 500mg', 'Alembic Pharma', 'In Stock', 150, 100.00, NULL, NULL, datetime('now')),
  (1, 'Cetzine', 'Cetirizine', 'Cetirizine 10mg', 'Dr. Reddys', 'In Stock', 300, 18.00, NULL, NULL, datetime('now')),
  (1, 'Pan 40', 'Pantoprazole', 'Pantoprazole 40mg', 'Alkem Labs', 'In Stock', 400, 53.00, NULL, NULL, datetime('now')),
  (1, 'Crocin Advance', 'Paracetamol', 'Paracetamol 500mg', 'GSK Consumer', 'In Stock', 250, 25.00, NULL, NULL, datetime('now')),
  (1, 'Voveran SR', 'Diclofenac', 'Diclofenac Sodium 100mg', 'Novartis', 'Out of Stock', 0, 35.00, NULL, NULL, datetime('now')),
  (1, 'Limcee', 'Vitamin C', 'Ascorbic Acid 500mg', 'Abbott', 'In Stock', 180, 28.00, NULL, NULL, datetime('now')),
  (1, 'Shelcal 500', 'Calcium + Vitamin D3', 'Calcium Carbonate 500mg', 'Torrent Pharma', 'In Stock', 350, 130.00, NULL, NULL, datetime('now')),
  (1, 'Zincovit', 'Multivitamin + Zinc', 'Multivitamin with Zinc', 'Apex Labs', 'In Stock', 220, 95.00, NULL, NULL, datetime('now'));

-- Sample Stock Data for Pharmacy 2 (Hospital - with full pricing Compliance #6)
INSERT INTO medicines_stock (pharmacy_id, brand_name, generic_name, generic_salt, manufacturer, stock_status, quantity, mrp, ptr, ptc, updated_at)
VALUES 
  (2, 'Dolo 650', 'Paracetamol', 'Paracetamol 650mg', 'Micro Labs Ltd', 'In Stock', 2000, 30.00, 25.50, 30.00, datetime('now')),
  (2, 'Augmentin 625', 'Amoxicillin + Clavulanic Acid', 'Amox 500mg + Clav 125mg', 'GSK Pharma', 'In Stock', 1000, 142.00, 120.00, 142.00, datetime('now')),
  (2, 'Meropenem 1g', 'Meropenem', 'Meropenem 1000mg', 'Sun Pharma', 'In Stock', 500, 532.00, 450.00, 532.00, datetime('now')),
  (2, 'Inj. Ceftriaxone', 'Ceftriaxone', 'Ceftriaxone 1000mg', 'Cipla', 'In Stock', 800, 41.50, 35.00, 41.50, datetime('now')),
  (2, 'Inj. Pantoprazole', 'Pantoprazole', 'Pantoprazole 40mg', 'Mankind', 'In Stock', 600, 33.20, 28.00, 33.20, datetime('now')),
  (2, 'Inj. Tramadol', 'Tramadol', 'Tramadol 100mg', 'Intas Pharma', 'Out of Stock', 0, 21.30, 18.00, 21.30, datetime('now')),
  (2, 'Normal Saline 500ml', 'Sodium Chloride 0.9%', 'NaCl 0.9% 500ml', 'Fresenius Kabi', 'In Stock', 1500, 26.00, 22.00, 26.00, datetime('now')),
  (2, 'Dextrose 5%', 'Dextrose Monohydrate', 'Dextrose 5% 500ml', 'Baxter', 'In Stock', 800, 41.50, 35.00, 41.50, datetime('now')),
  (2, 'Atorvastatin 20mg', 'Atorvastatin', 'Atorvastatin 20mg', 'Ranbaxy', 'In Stock', 1200, 49.70, 42.00, 49.70, datetime('now')),
  (2, 'Metformin 500mg', 'Metformin HCl', 'Metformin 500mg', 'USV', 'In Stock', 1800, 14.20, 12.00, 14.20, datetime('now'));

-- Sample Stock for Pharmacy 3
INSERT INTO medicines_stock (pharmacy_id, brand_name, generic_name, generic_salt, manufacturer, stock_status, quantity, mrp, ptr, ptc, updated_at)
VALUES 
  (3, 'Dolo 650', 'Paracetamol', 'Paracetamol 650mg', 'Micro Labs Ltd', 'In Stock', 300, 30.00, NULL, NULL, datetime('now')),
  (3, 'Metformin 500', 'Metformin', 'Metformin 500mg', 'USV', 'In Stock', 200, 14.20, NULL, NULL, datetime('now')),
  (3, 'Amlodipine 5mg', 'Amlodipine', 'Amlodipine Besylate 5mg', 'Cipla', 'In Stock', 150, 26.50, NULL, NULL, datetime('now')),
  (3, 'Atorvastatin 10mg', 'Atorvastatin', 'Atorvastatin 10mg', 'Ranbaxy', 'In Stock', 180, 35.00, NULL, NULL, datetime('now')),
  (3, 'Omeprazole 20mg', 'Omeprazole', 'Omeprazole 20mg', 'Dr. Reddys', 'In Stock', 250, 42.00, NULL, NULL, datetime('now'));

-- Update last stock timestamps
UPDATE pharmacies SET last_stock_updated_at = datetime('now') WHERE id IN (1, 2, 3);
