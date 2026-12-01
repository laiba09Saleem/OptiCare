# OptiCare Database (Supabase PostgreSQL)

This folder contains the PostgreSQL schema, seed data, and setup instructions for **OptiCare**.

## Setup Steps

1. Open your **Supabase** project dashboard → **SQL Editor**.
2. Copy the contents of [`schema.sql`](./schema.sql) and click **Run**.
   - Creates all 11 core tables (`hospitals`, `profiles`, `beds`, `admissions`, `prescriptions`, `medication_logs`, `vitals_logs`, `emergency_alerts`, `medical_reports`, `activity_logs`, `subscriptions`).
   - Seeds the default hospital, initial ward beds, and demo accounts (`doctor@hospital.com`, `nurse@hospital.com`, `patient@hospital.com`, `admin@hospital.com`).
3. Go to **Storage** in Supabase and create a **Public** bucket named:
   - `reports` (for medical reports and lab PDFs).
