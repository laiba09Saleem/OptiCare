-- ========================================================
-- OptiCare Virtual Hospital & Clinical Management Schema
-- Target Database: Supabase PostgreSQL
-- ========================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. HOSPITALS TABLE
CREATE TABLE IF NOT EXISTS hospitals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    address TEXT,
    contact_email VARCHAR(255) UNIQUE NOT NULL,
    contact_phone VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. PROFILES TABLE (Doctors, Nurses, Patients, Admins)
CREATE TABLE IF NOT EXISTS profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    hospital_id UUID REFERENCES hospitals(id) ON DELETE SET NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255),
    full_name VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL DEFAULT 'patient', -- 'doctor', 'nurse', 'patient', 'admin'
    phone VARCHAR(50),
    avatar_url TEXT,
    age INTEGER,
    department VARCHAR(100) DEFAULT 'General',
    clinical_status VARCHAR(50) DEFAULT 'Stable', -- 'Stable', 'Observation', 'Critical', 'Discharged'
    bpm VARCHAR(20) DEFAULT 'N/A',
    temp VARCHAR(20) DEFAULT 'N/A',
    spo2 VARCHAR(20) DEFAULT 'N/A',
    subscription_expiry VARCHAR(50),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. BEDS TABLE
CREATE TABLE IF NOT EXISTS beds (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    hospital_id UUID REFERENCES hospitals(id) ON DELETE CASCADE,
    bed_number VARCHAR(50) NOT NULL,
    ward_name VARCHAR(100) NOT NULL,
    is_occupied BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. ADMISSIONS TABLE
CREATE TABLE IF NOT EXISTS admissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    bed_id UUID REFERENCES beds(id) ON DELETE CASCADE,
    hospital_id UUID REFERENCES hospitals(id) ON DELETE CASCADE,
    admitted_by_doctor UUID REFERENCES profiles(id) ON DELETE SET NULL,
    assigned_nurse UUID REFERENCES profiles(id) ON DELETE SET NULL,
    admission_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    discharge_date TIMESTAMP WITH TIME ZONE,
    reason TEXT,
    status VARCHAR(50) DEFAULT 'active', -- 'active', 'discharged'
    discharge_requested_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
    discharge_requested_at TIMESTAMP WITH TIME ZONE,
    discharge_approved_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
    discharge_approved_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 5. PRESCRIPTIONS TABLE (Doctor's Digital Rx)
CREATE TABLE IF NOT EXISTS prescriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    doctor_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    hospital_id UUID REFERENCES hospitals(id) ON DELETE CASCADE,
    medicine_name VARCHAR(255) NOT NULL,
    dosage VARCHAR(100),
    duration VARCHAR(100),
    instructions TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    prescribed_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 6. MEDICATION LOGS (Nurse E-MAR)
CREATE TABLE IF NOT EXISTS medication_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    prescription_id UUID REFERENCES prescriptions(id) ON DELETE CASCADE,
    administered_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
    hospital_id UUID REFERENCES hospitals(id) ON DELETE CASCADE,
    status VARCHAR(50) NOT NULL, -- 'given', 'skipped', 'refused'
    notes TEXT,
    administered_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 7. VITALS LOGS (Continuous Patient Telemetry)
CREATE TABLE IF NOT EXISTS vitals_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    bpm VARCHAR(20),
    temp VARCHAR(20),
    spo2 VARCHAR(20),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 8. EMERGENCY ALERTS TABLE (Rapid SOS & Triage)
CREATE TABLE IF NOT EXISTS emergency_alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    hospital_id UUID REFERENCES hospitals(id) ON DELETE CASCADE,
    alert_time TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    resolved_time TIMESTAMP WITH TIME ZONE,
    resolved_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
    status VARCHAR(50) DEFAULT 'active', -- 'active', 'resolved'
    message TEXT,
    doctor_recommendation TEXT
);

-- 9. MEDICAL REPORTS TABLE
CREATE TABLE IF NOT EXISTS medical_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    hospital_id UUID REFERENCES hospitals(id) ON DELETE CASCADE,
    file_url TEXT,
    medical_details TEXT,
    report_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 10. ACTIVITY LOGS
CREATE TABLE IF NOT EXISTS activity_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    actor_name VARCHAR(255) NOT NULL,
    action VARCHAR(255) NOT NULL,
    status VARCHAR(50) DEFAULT 'info',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 11. SUBSCRIPTIONS TABLE
CREATE TABLE IF NOT EXISTS subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    hospital_id UUID REFERENCES hospitals(id) ON DELETE CASCADE,
    start_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    end_date TIMESTAMP WITH TIME ZONE NOT NULL,
    amount NUMERIC,
    payment_status VARCHAR(50) DEFAULT 'paid',
    payment_method VARCHAR(50),
    transaction_id VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ========================================================
-- INITIAL SEED DATA (Ready-to-Use Demo Accounts & Wards)
-- Password for all demo accounts: password123
-- (Bcrypt hash: $2b$12$e80yq9g3z1wDqFpW4p.jUeRcm3D8vQd5vHhZ5jP2cZ4u4T9w9z3mO)
-- ========================================================

-- Insert Hospital
INSERT INTO hospitals (id, name, address, contact_email, contact_phone)
VALUES (
    'b91af362-4996-42b3-a9cd-bb0418ba4fe4',
    'OptiCare Central Hospital',
    '742 Evergreen Terrace, Medical District',
    'contact@opticare.health',
    '+1-800-OPTICARE'
) ON CONFLICT (contact_email) DO NOTHING;

-- Insert Default Hospital Beds
INSERT INTO beds (id, hospital_id, bed_number, ward_name, is_occupied) VALUES
('11111111-1111-1111-1111-111111111101', 'b91af362-4996-42b3-a9cd-bb0418ba4fe4', 'Bed-101', 'Cardiology Ward', TRUE),
('11111111-1111-1111-1111-111111111102', 'b91af362-4996-42b3-a9cd-bb0418ba4fe4', 'Bed-102', 'Cardiology Ward', FALSE),
('11111111-1111-1111-1111-111111111103', 'b91af362-4996-42b3-a9cd-bb0418ba4fe4', 'Bed-201', 'General Ward', TRUE),
('11111111-1111-1111-1111-111111111104', 'b91af362-4996-42b3-a9cd-bb0418ba4fe4', 'Bed-202', 'General Ward', FALSE),
('11111111-1111-1111-1111-111111111105', 'b91af362-4996-42b3-a9cd-bb0418ba4fe4', 'ICU-01', 'Intensive Care Unit', TRUE),
('11111111-1111-1111-1111-111111111106', 'b91af362-4996-42b3-a9cd-bb0418ba4fe4', 'Virtual-01', 'Virtual At-Home Ward', TRUE)
ON CONFLICT (id) DO NOTHING;

-- Insert Demo Accounts (Password: doctor123 / nurse123 / patient123 / admin123)
-- Hash generated with standard bcrypt (cost 12)
INSERT INTO profiles (id, hospital_id, email, password_hash, full_name, role, department, clinical_status, bpm, temp, spo2) VALUES
(
    '22222222-2222-2222-2222-222222222201',
    'b91af362-4996-42b3-a9cd-bb0418ba4fe4',
    'doctor@hospital.com',
    '$2b$12$9to5.N3iLJDoKCVSIv/OS.wT8GGtWgkK5K2EIXKGOj4RU35gMs1bi', -- doctor123
    'Dr. Sarah Al-Mansoor',
    'doctor',
    'Cardiology',
    'Stable',
    'N/A', 'N/A', 'N/A'
),
(
    '22222222-2222-2222-2222-222222222202',
    'b91af362-4996-42b3-a9cd-bb0418ba4fe4',
    'nurse@hospital.com',
    '$2b$12$gNZxVfl6lb2/zxrNON2qIegxqhCQdUsqVvwLC.3ACNNfu9URMRiX6', -- nurse123
    'Sister Emily Watson',
    'nurse',
    'General Ward',
    'Stable',
    'N/A', 'N/A', 'N/A'
),
(
    '22222222-2222-2222-2222-222222222203',
    'b91af362-4996-42b3-a9cd-bb0418ba4fe4',
    'patient@hospital.com',
    '$2b$12$Vaa3we7caZzXxPAcdUcOFODL.ggyn/n4cnDDjgxlH.IjqxlWiMYlK', -- patient123
    'Ahmed Khan',
    'patient',
    'Cardiology',
    'Stable',
    '76', '98.6', '98'
),
(
    '22222222-2222-2222-2222-222222222204',
    'b91af362-4996-42b3-a9cd-bb0418ba4fe4',
    'admin@hospital.com',
    '$2b$12$OilXvkWEKduQY/eEhQd08uN4f1.u0wfRzjWJJ9tVKC8YFCyjWckBe', -- admin123
    'System Administrator',
    'admin',
    'Administration',
    'Stable',
    'N/A', 'N/A', 'N/A'
)
ON CONFLICT (email) DO NOTHING;
