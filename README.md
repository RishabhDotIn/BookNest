# BookNest — Institutional Library Management System

> **A high-integrity Library Management System featuring route-level Role-Based Access Control (RBAC), atomic transaction-safe inventory circulation, and a refined Apple-inspired Liquid Glass interface.**

[![Project Status](https://img.shields.io/badge/Status-Phase_1_MVP_Complete-brightgreen.svg)](#project-status)
[![Specification](https://img.shields.io/badge/Spec-Hitbullseye_Project_6-orange.svg)](./docs/MASTER_PLAN.md#1-source-of-truth-hitbullseye-project-6)
[![Stack](https://img.shields.io/badge/Stack-MERN_%2B_Vite_%2B_Tailwind-green.svg)](#technology-stack)
[![Design](https://img.shields.io/badge/Design-Apple_Liquid_Glass-purple.svg)](./docs/DESIGN_SYSTEM.md)
[![Tests](https://img.shields.io/badge/Tests-19_Passed_%2B_E2E_Smoke-success.svg)](./docs/DEVELOPMENT_GUIDE.md)

---

## 1. Project Overview

**BookNest** is an institutional library management system engineered to professional enterprise standards for academic, municipal, and corporate libraries. The system governs catalogue administration, circulation desk operations (issue, return, and renewal), overdue tracking with automated fine calculation, priority reservation queues, and aggregation-based executive analytics.

BookNest enforces business rules where they belong: **strictly on the server**. Borrowing caps, renewal limits, date arithmetic, and inventory decrements are executed inside atomic database transactions to eliminate race conditions.

The project is developed incrementally across structured evaluation milestones, originating with the **Evaluation 1 MVP** (Catalogue management, real-time metrics, search/filtering, and secure authentication).

---

## 2. Source of Truth

The foundational requirements for BookNest are derived directly from the authoritative document:  
**Hitbullseye — "Project 6: Library / Book Management System with Role-Based Access"**.

* **Learning Objectives:** Route-level RBAC middleware; Mongoose sessions/transactions; race condition prevention on limited inventory; date arithmetic and fine calculation; background reminders with `node-cron` & `Nodemailer`; aggregation reporting; database seeding.
* **Traceability:** Every requirement from Project 6 has been mapped into the [Requirements Traceability Matrix](./docs/MASTER_PLAN.md#3-requirements-traceability-matrix). Nothing has been omitted or silently altered.

---

## 3. Technology Stack

The technology stack adheres strictly to the project specification without unnecessary dependencies:

| Tier | Technologies | Purpose |
|:---|:---|:---|
| **Frontend** | React 18, Vite, JavaScript (JSX) | High-performance Single Page Application (SPA) client |
| **Routing & Styling** | React Router v6, Tailwind CSS | Client-side routing, responsive layouts, Apple utility styles |
| **Data & Tables** | Axios, TanStack Table | API communication with interceptors, dense catalogue data grid |
| **Visualization** | Recharts (Phase 5) | Admin analytics charts for borrowing trends and fine collections |
| **Backend** | Node.js, Express | Modular REST API server with centralized error handling |
| **Database & ODM** | MongoDB Atlas, Mongoose | Cloud document database with Replica Set enabled for transactions |
| **Auth & Security** | JWT (jsonwebtoken), bcryptjs | Stateless bearer authentication and cryptographic password hashing |
| **Background Jobs** | node-cron, Nodemailer (Phase 5) | Scheduled overdue scans and automated email notifications |

---

## 4. Current Status & Phase Roadmap

| Phase | Milestone | Scope Summary | Status |
|:---|:---|:---|:---:|
| **Phase 0** | **Master Planning** | Architecture, schema design, API specs, design system, docs | **COMPLETED** |
| **Phase 1** | **Evaluation 1 MVP** | Book catalogue CRUD, search/filters, live stats, auth, persistence | **COMPLETED** |
| **Phase 2** | **Role-Based Access** | Multi-role dashboards, full circulation & administrative workspaces | **COMPLETED** |
| **Phase 3** | **Circulation Desk** | Issue/return, due dates, renewal limits, atomic transactions | **COMPLETED** |
| **Phase 4** | **Fines & Queuing** | Server-side overdue calculation, fine settlement, FIFO reservation | **COMPLETED** |
| **Phase 5** | **Reports & Jobs** | Aggregation analytics dashboards, scheduled cron email reminders | **COMPLETED** |
| **Phase 6** | **Deploy & Stretch** | ISBN auto-fill, Barcode scanner, Recommendation engine, PDF receipt | **COMPLETED** |

For the full breakdown of tasks, deliverables, and verification procedures, consult the [Master Implementation Plan](./docs/MASTER_PLAN.md#6-ordered-implementation-roadmap).

---

## 5. Repository Documentation Index

This repository maintains a dedicated, comprehensive documentation suite inside the [`docs/`](./docs/) directory:

1. **[Master Implementation Plan (`docs/MASTER_PLAN.md`)](./docs/MASTER_PLAN.md):**  
   The primary blueprint containing the Hitbullseye specification summary, Requirements Traceability Matrix (R01–R25), Phase 1–6 roadmap, environment requirements, dependencies to install, and college evaluation interview preparation.
2. **[System Architecture & API Contracts (`docs/ARCHITECTURE_AND_API.md`)](./docs/ARCHITECTURE_AND_API.md):**  
   Detailed data models (`User`, `Book`, `IssueRecord`, `Reservation`), indexes, Mongoose replica-set session transaction mechanics, concurrency edge-case resolution, and complete HTTP REST API specifications.
3. **[Apple-Inspired Design System (`docs/DESIGN_SYSTEM.md`)](./docs/DESIGN_SYSTEM.md):**  
   Visual identity, Liquid Glass 4-layer optical recipe, CSS custom properties (`tokens.css`), typography scale with optical tracking, spacing grid, continuous corners (`squircles`), and glass surface allocation rules.
4. **[Development & Maintenance Guide (`docs/DEVELOPMENT_GUIDE.md`)](./docs/DEVELOPMENT_GUIDE.md):**  
   Guidelines for developers and AI coding agents: setup workflows, Test-Driven Development (TDD) rules, verification commands, and the documentation maintenance lifecycle.

---

## 6. Development Demo Personas (Seeded & Verified)

To fulfill the college evaluation rubric (*"the live demo must expose all three roles with seeded data so a reviewer can test in under two minutes"*), the database seeder creates three standardized institutional development personas (using development-only credentials), which have been verified via fresh authentication tests:

| Persona | Role | Verified Development Email | Development Password | Verified Capabilities |
|:---|:---|:---|:---|:---|
| **Dr. Arthur Pendelton** | `admin` | `admin@booknest.edu` | `AdminPass2026!` | Full system governance, all reports, catalogue mutation, role audit |
| **Eleanor Vance** | `librarian` | `librarian@booknest.edu` | `LibrarianPass2026!` | Catalogue CRUD, circulation desk (issue/return/renew), reservation management |
| **Julian Hayes** | `member` | `member@booknest.edu` | `MemberPass2026!` | Read-only catalogue, personal borrowing dashboard, dues & reservations |

*Status: Verified and functional. Reviewers can log in manually or click the quick-fill persona pills directly on the `/login` portal.*

---

## 7. Instructions for Future Developers & AI Agents

When opening this repository in future Antigravity sessions:

1. **Always Inspect the Codebase First:** Verify actual files, configuration, and git status before proposing modifications.
2. **Read the Relevant Documentation:** Review [`docs/MASTER_PLAN.md`](./docs/MASTER_PLAN.md) to understand current scope boundaries and [`docs/ARCHITECTURE_AND_API.md`](./docs/ARCHITECTURE_AND_API.md) before altering APIs or models.
3. **Never Skip TDD:** Follow the Red-Green-Refactor cycle. No production code without a failing test first.
4. **Evidence Before Assertions:** Execute verification commands and inspect exit codes/output before claiming any task is complete.
5. **Keep Documentation Synchronized:** When a phase is completed, update the status badges, implementation checkboxes, and verified behavior in the docs following the [Documentation Maintenance Workflow](./docs/DEVELOPMENT_GUIDE.md#4-documentation-maintenance-workflow).

