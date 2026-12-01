# OptiCare — Virtual Hospital & Clinical Management Platform

A production-ready, role-based Hospital & Virtual Ward Management System built with **React (TypeScript)**, **FastAPI**, and **Supabase PostgreSQL**.

## Project Structure

```text
OptiCare_Frontend/
├── frontend/          # React + Vite + Tailwind CSS (Deployed on Vercel)
│   ├── src/
│   │   ├── components/    # Reusable UI, PrescriptionDialog, AddPatientDialog, etc.
│   │   ├── context/       # AuthContext (JWT & Role state)
│   │   ├── pages/         # Doctor Dashboard, PatientPortal, NurseWard, AdminDashboard
│   │   └── services/      # API clients & config
│   ├── vercel.json        # SPA routing configuration
│   └── package.json
├── backend/           # FastAPI + SQLAlchemy + PyJWT (Deployed on Render)
│   ├── app/
│   │   ├── core/          # App factory, CORS, JWT & RBAC dependencies, Supabase storage
│   │   ├── db/            # SQLAlchemy models, engine, & data access layer
│   │   ├── routes/        # Role-protected API routers (auth, patients, portal, nurse, admin)
│   │   └── schemas/       # Pydantic request/response schemas
│   ├── Dockerfile
│   ├── main.py
│   └── requirements.txt
└── database/          # Supabase PostgreSQL schema & seed data
    ├── schema.sql
    └── README.md
```

## User Roles & Portals

| Role | Route | Capabilities |
| :--- | :--- | :--- |
| **Doctor** | `/dashboard` | Patient monitoring, vitals trends, E-Prescriptions (`Rx` + print), discharge, emergency triage |
| **Nurse** | `/ward` | Bed occupancy grid, Medication Administration Record (E-MAR), round vitals charting |
| **Patient** | `/portal` | In-home vitals logging, active prescriptions, medical reports, Emergency SOS button |
| **Admin** | `/admin` | Staff account provisioning, role management, bed/ward configuration, hospital KPIs |
