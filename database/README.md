# EduMS — PostgreSQL Database Schema

## 📋 Overview

Complete PostgreSQL database schema for the Educational Management System (EduMS), supporting three roles: **Admin**, **Teacher**, and **Student**.

## 🗂️ File Structure

```
database/
├── 001_schema.sql              # Core tables, indexes, constraints
├── 002_functions_triggers.sql  # Functions, triggers, views
├── 003_seed_data.sql           # Development seed data
└── README.md                   # This file
```

## 🏗️ Tables

### Core Tables (7 tables)

| Table | Description | Relationships |
|-------|-------------|---------------|
| `users` | Central user table (admin, teacher, student) | Referenced by all tables |
| `departments` | Academic departments | Has many groups, teachers |
| `groups` | Student groups/cohorts | Belongs to department, has curator |
| `students_groups` | Junction: students ↔ groups (M:N) | FK to users, groups |
| `subjects` | Academic courses | Belongs to department, teacher |
| `teacher_profiles` | Extended teacher data | 1:1 with users |
| `student_profiles` | Extended student data | 1:1 with users |

### Feature Tables (6 tables)

| Table | Description | Relationships |
|-------|-------------|---------------|
| `assignments` | Homework, projects, tasks | FK to subjects, groups, users |
| `submissions` | Student assignment submissions | FK to assignments, users |
| `attendance` | Daily attendance records | FK to users, schedules, groups |
| `grades` | Academic grades | FK to users (student, teacher), subjects |
| `schedules` | Weekly class timetable | FK to subjects, users, groups |
| `announcements` | System notifications | FK to users (author) |

### System Tables (2 tables)

| Table | Description |
|-------|-------------|
| `audit_log` | Action audit trail (JSONB) |
| `refresh_tokens` | JWT refresh token storage |

## 🔗 Entity Relationships

```
users (PK: id)
  ├── 1:1 → teacher_profiles
  ├── 1:1 → student_profiles
  ├── 1:N → groups (as curator)
  ├── 1:N → assignments (as creator)
  ├── 1:N → grades (as student, as teacher)
  ├── 1:N → attendance (as student)
  ├── 1:N → submissions (as student)
  └── 1:N → announcements (as author)

groups (PK: id)
  ├── N:1 → departments
  ├── N:1 → users (curator)
  ├── M:N → users via students_groups
  ├── 1:N → assignments
  ├── 1:N → attendance
  └── 1:N → schedules

assignments (PK: id)
  ├── N:1 → subjects
  ├── N:1 → groups
  ├── N:1 → users (creator)
  └── 1:N → submissions
```

## 🔐 Constraints & Validations

- **Email format**: Regex validation (`CHECK` constraint)
- **Phone format**: International format validation
- **GPA range**: `CHECK (gpa BETWEEN 0.00 AND 4.00)`
- **Course year**: `CHECK (course_year BETWEEN 1 AND 6)`
- **Grade value**: `CHECK (value BETWEEN 0 AND 100)`, `CHECK (value <= max_value)`
- **Schedule time**: `CHECK (end_time > start_time)`
- **Deadline**: `CHECK (deadline > created_at)`
- **Room scheduling**: `UNIQUE (day_of_week, start_time, room, academic_year)`
- **Attendance**: `UNIQUE (student_id, schedule_id, date)`
- **Submission**: `UNIQUE (assignment_id, student_id)`

## ⚡ Triggers & Functions

| Trigger | Table | Purpose |
|---------|-------|---------|
| `trg_*_updated_at` | users, assignments, grades, etc. | Auto-update `updated_at` |
| `trg_recalculate_gpa` | grades | Recalculate student GPA on grade change |
| `trg_check_submission_deadline` | submissions | Auto-set status to 'late' if past deadline |
| `trg_audit_*` | users, grades, attendance | Write to audit_log table |

## 👁️ Database Views

| View | Purpose |
|------|---------|
| `v_student_overview` | Student with group, department, GPA |
| `v_teacher_overview` | Teacher with department, subject/group counts |
| `v_attendance_summary` | Attendance rates per student |
| `v_assignment_overview` | Assignments with submission stats |
| `v_grade_report` | Grades per student per subject with averages |

## 🚀 Quick Setup

```bash
# Create database
createdb edums

# Run migrations in order
psql edums < database/001_schema.sql
psql edums < database/002_functions_triggers.sql
psql edums < database/003_seed_data.sql
```

## 🔑 Demo Accounts (Seed Data)

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@edums.uz | admin123 |
| Teacher | teacher@edums.uz | teacher123 |
| Student | student@edums.uz | student123 |

## 📊 ENUM Types

```sql
CREATE TYPE user_role AS ENUM ('admin', 'teacher', 'student');
CREATE TYPE attendance_status AS ENUM ('present', 'absent', 'late', 'excused');
CREATE TYPE grade_type AS ENUM ('exam', 'quiz', 'assignment', 'midterm', 'final');
CREATE TYPE schedule_type AS ENUM ('lecture', 'seminar', 'lab');
CREATE TYPE announcement_priority AS ENUM ('low', 'medium', 'high');
CREATE TYPE announcement_target AS ENUM ('all', 'admin', 'teacher', 'student');
CREATE TYPE submission_status AS ENUM ('pending', 'submitted', 'graded', 'late');
```
