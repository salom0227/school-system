-- ============================================================
-- EduMS - Educational Management System
-- PostgreSQL Database Schema
-- Version: 1.0.0
-- ============================================================

-- Enable UUID extension for generating unique IDs
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- ENUM TYPES
-- ============================================================

CREATE TYPE user_role AS ENUM ('admin', 'teacher', 'student');
CREATE TYPE attendance_status AS ENUM ('present', 'absent', 'late', 'excused');
CREATE TYPE grade_type AS ENUM ('exam', 'quiz', 'assignment', 'midterm', 'final');
CREATE TYPE schedule_type AS ENUM ('lecture', 'seminar', 'lab');
CREATE TYPE announcement_priority AS ENUM ('low', 'medium', 'high');
CREATE TYPE announcement_target AS ENUM ('all', 'admin', 'teacher', 'student');
CREATE TYPE submission_status AS ENUM ('pending', 'submitted', 'graded', 'late');

-- ============================================================
-- TABLE: users
-- Central user table for all roles (admin, teacher, student)
-- ============================================================

CREATE TABLE users (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    full_name       VARCHAR(255) NOT NULL,
    email           VARCHAR(255) NOT NULL UNIQUE,
    password        VARCHAR(255) NOT NULL,  -- bcrypt hashed
    role            user_role NOT NULL DEFAULT 'student',
    phone           VARCHAR(20),
    avatar_url      VARCHAR(500),
    is_active       BOOLEAN DEFAULT TRUE,
    email_verified  BOOLEAN DEFAULT FALSE,
    last_login      TIMESTAMP WITH TIME ZONE,
    created_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

    CONSTRAINT chk_email_format CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'),
    CONSTRAINT chk_phone_format CHECK (phone IS NULL OR phone ~ '^\+?[0-9\s\-]{7,20}$')
);

-- Indexes for users
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_active ON users(is_active) WHERE is_active = TRUE;
CREATE INDEX idx_users_created ON users(created_at DESC);

-- ============================================================
-- TABLE: departments
-- Academic departments
-- ============================================================

CREATE TABLE departments (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name            VARCHAR(255) NOT NULL UNIQUE,
    code            VARCHAR(10) NOT NULL UNIQUE,
    head_id         UUID REFERENCES users(id) ON DELETE SET NULL,
    description     TEXT,
    is_active       BOOLEAN DEFAULT TRUE,
    created_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_departments_code ON departments(code);

-- ============================================================
-- TABLE: teacher_profiles
-- Extended profile info for teachers
-- ============================================================

CREATE TABLE teacher_profiles (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    employee_id     VARCHAR(20) NOT NULL UNIQUE,
    department_id   UUID NOT NULL REFERENCES departments(id) ON DELETE RESTRICT,
    qualification   VARCHAR(255),
    specialization  VARCHAR(255),
    hire_date       DATE DEFAULT CURRENT_DATE,
    created_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

    CONSTRAINT fk_teacher_user_role CHECK (TRUE)
    -- Note: Role check enforced at application level
);

CREATE INDEX idx_teacher_profiles_user ON teacher_profiles(user_id);
CREATE INDEX idx_teacher_profiles_dept ON teacher_profiles(department_id);

-- ============================================================
-- TABLE: groups
-- Student groups (classes/cohorts)
-- ============================================================

CREATE TABLE groups (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name            VARCHAR(50) NOT NULL UNIQUE,
    department_id   UUID NOT NULL REFERENCES departments(id) ON DELETE RESTRICT,
    course_year     SMALLINT NOT NULL CHECK (course_year BETWEEN 1 AND 6),
    max_students    SMALLINT DEFAULT 30 CHECK (max_students > 0),
    teacher_id      UUID REFERENCES users(id) ON DELETE SET NULL,  -- curator/advisor
    is_active       BOOLEAN DEFAULT TRUE,
    created_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

    CONSTRAINT chk_group_name_format CHECK (name ~ '^[A-Z]{2,4}-[0-9]{2,3}$')
);

CREATE INDEX idx_groups_department ON groups(department_id);
CREATE INDEX idx_groups_teacher ON groups(teacher_id);
CREATE INDEX idx_groups_active ON groups(is_active) WHERE is_active = TRUE;

-- ============================================================
-- TABLE: student_profiles
-- Extended profile info for students
-- ============================================================

CREATE TABLE student_profiles (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    student_id      VARCHAR(20) NOT NULL UNIQUE,
    group_id        UUID NOT NULL REFERENCES groups(id) ON DELETE RESTRICT,
    course_year     SMALLINT NOT NULL CHECK (course_year BETWEEN 1 AND 6),
    gpa             DECIMAL(3,2) DEFAULT 0.00 CHECK (gpa BETWEEN 0.00 AND 4.00),
    enrollment_date DATE NOT NULL DEFAULT CURRENT_DATE,
    graduation_date DATE,
    is_active       BOOLEAN DEFAULT TRUE,
    created_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

    CONSTRAINT chk_graduation_after_enrollment CHECK (
        graduation_date IS NULL OR graduation_date > enrollment_date
    )
);

CREATE INDEX idx_student_profiles_user ON student_profiles(user_id);
CREATE INDEX idx_student_profiles_group ON student_profiles(group_id);
CREATE INDEX idx_student_profiles_student_id ON student_profiles(student_id);

-- ============================================================
-- TABLE: students_groups (junction table)
-- Many-to-many: students can belong to multiple groups
-- (e.g., elective courses, cross-department enrollment)
-- ============================================================

CREATE TABLE students_groups (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    group_id        UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
    enrolled_at     TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    is_active       BOOLEAN DEFAULT TRUE,

    CONSTRAINT uq_student_group UNIQUE (student_id, group_id)
);

CREATE INDEX idx_students_groups_student ON students_groups(student_id);
CREATE INDEX idx_students_groups_group ON students_groups(group_id);

-- ============================================================
-- TABLE: subjects
-- Academic courses/subjects
-- ============================================================

CREATE TABLE subjects (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name            VARCHAR(255) NOT NULL,
    code            VARCHAR(20) NOT NULL UNIQUE,
    credits         SMALLINT NOT NULL CHECK (credits BETWEEN 1 AND 12),
    department_id   UUID NOT NULL REFERENCES departments(id) ON DELETE RESTRICT,
    teacher_id      UUID REFERENCES users(id) ON DELETE SET NULL,
    semester        SMALLINT NOT NULL CHECK (semester BETWEEN 1 AND 12),
    description     TEXT,
    syllabus_url    VARCHAR(500),
    is_active       BOOLEAN DEFAULT TRUE,
    created_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_subjects_code ON subjects(code);
CREATE INDEX idx_subjects_department ON subjects(department_id);
CREATE INDEX idx_subjects_teacher ON subjects(teacher_id);

-- ============================================================
-- TABLE: schedules
-- Weekly class schedule entries
-- ============================================================

CREATE TABLE schedules (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    subject_id      UUID NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    teacher_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    group_id        UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
    day_of_week     SMALLINT NOT NULL CHECK (day_of_week BETWEEN 1 AND 7),
    start_time      TIME NOT NULL,
    end_time        TIME NOT NULL,
    room            VARCHAR(50) NOT NULL,
    type            schedule_type NOT NULL DEFAULT 'lecture',
    semester        SMALLINT,
    academic_year   VARCHAR(9),  -- e.g., '2024-2025'
    is_active       BOOLEAN DEFAULT TRUE,
    created_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

    CONSTRAINT chk_end_after_start CHECK (end_time > start_time),
    CONSTRAINT uq_schedule_slot UNIQUE (day_of_week, start_time, room, academic_year)
    -- Prevents double-booking the same room at the same time
);

CREATE INDEX idx_schedules_subject ON schedules(subject_id);
CREATE INDEX idx_schedules_teacher ON schedules(teacher_id);
CREATE INDEX idx_schedules_group ON schedules(group_id);
CREATE INDEX idx_schedules_day ON schedules(day_of_week);

-- ============================================================
-- TABLE: assignments
-- Homework, projects, and tasks assigned by teachers
-- ============================================================

CREATE TABLE assignments (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title           VARCHAR(255) NOT NULL,
    description     TEXT,
    file_url        VARCHAR(500),
    subject_id      UUID NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    group_id        UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
    created_by      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    max_score       SMALLINT DEFAULT 100 CHECK (max_score > 0),
    deadline        TIMESTAMP WITH TIME ZONE NOT NULL,
    is_active       BOOLEAN DEFAULT TRUE,
    created_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

    CONSTRAINT chk_deadline_future CHECK (deadline > created_at)
);

CREATE INDEX idx_assignments_subject ON assignments(subject_id);
CREATE INDEX idx_assignments_group ON assignments(group_id);
CREATE INDEX idx_assignments_created_by ON assignments(created_by);
CREATE INDEX idx_assignments_deadline ON assignments(deadline);
CREATE INDEX idx_assignments_active ON assignments(is_active, deadline DESC);

-- ============================================================
-- TABLE: submissions
-- Student submissions for assignments
-- ============================================================

CREATE TABLE submissions (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    assignment_id   UUID NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
    student_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    file_url        VARCHAR(500),
    content         TEXT,
    score           SMALLINT CHECK (score >= 0),
    feedback        TEXT,
    status          submission_status NOT NULL DEFAULT 'pending',
    submitted_at    TIMESTAMP WITH TIME ZONE,
    graded_at       TIMESTAMP WITH TIME ZONE,
    graded_by       UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

    CONSTRAINT uq_submission UNIQUE (assignment_id, student_id),
    CONSTRAINT chk_graded_has_score CHECK (
        (status != 'graded') OR (score IS NOT NULL AND graded_at IS NOT NULL)
    )
);

CREATE INDEX idx_submissions_assignment ON submissions(assignment_id);
CREATE INDEX idx_submissions_student ON submissions(student_id);
CREATE INDEX idx_submissions_status ON submissions(status);

-- ============================================================
-- TABLE: attendance
-- Daily attendance records per student per class
-- ============================================================

CREATE TABLE attendance (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    schedule_id     UUID NOT NULL REFERENCES schedules(id) ON DELETE CASCADE,
    group_id        UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
    date            DATE NOT NULL DEFAULT CURRENT_DATE,
    status          attendance_status NOT NULL DEFAULT 'present',
    remarks         VARCHAR(500),
    recorded_by     UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

    CONSTRAINT uq_attendance_record UNIQUE (student_id, schedule_id, date)
    -- One record per student per class per day
);

CREATE INDEX idx_attendance_student ON attendance(student_id);
CREATE INDEX idx_attendance_schedule ON attendance(schedule_id);
CREATE INDEX idx_attendance_group ON attendance(group_id);
CREATE INDEX idx_attendance_date ON attendance(date DESC);
CREATE INDEX idx_attendance_status ON attendance(status);
CREATE INDEX idx_attendance_student_date ON attendance(student_id, date DESC);

-- ============================================================
-- TABLE: grades
-- Academic grades for various assessment types
-- ============================================================

CREATE TABLE grades (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    subject_id      UUID NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    teacher_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    value           SMALLINT NOT NULL CHECK (value BETWEEN 0 AND 100),
    max_value       SMALLINT NOT NULL DEFAULT 100 CHECK (max_value > 0),
    type            grade_type NOT NULL,
    date            DATE NOT NULL DEFAULT CURRENT_DATE,
    comment         TEXT,
    is_final        BOOLEAN DEFAULT FALSE,
    created_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

    CONSTRAINT chk_value_max CHECK (value <= max_value)
);

CREATE INDEX idx_grades_student ON grades(student_id);
CREATE INDEX idx_grades_subject ON grades(subject_id);
CREATE INDEX idx_grades_teacher ON grades(teacher_id);
CREATE INDEX idx_grades_type ON grades(type);
CREATE INDEX idx_grades_date ON grades(date DESC);
CREATE INDEX idx_grades_student_subject ON grades(student_id, subject_id);

-- ============================================================
-- TABLE: announcements
-- System-wide and targeted announcements
-- ============================================================

CREATE TABLE announcements (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title           VARCHAR(255) NOT NULL,
    content         TEXT NOT NULL,
    author_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    target_role     announcement_target NOT NULL DEFAULT 'all',
    priority        announcement_priority NOT NULL DEFAULT 'low',
    is_pinned       BOOLEAN DEFAULT FALSE,
    expires_at      TIMESTAMP WITH TIME ZONE,
    created_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_announcements_author ON announcements(author_id);
CREATE INDEX idx_announcements_target ON announcements(target_role);
CREATE INDEX idx_announcements_priority ON announcements(priority);
CREATE INDEX idx_announcements_created ON announcements(created_at DESC);
CREATE INDEX idx_announcements_pinned ON announcements(is_pinned) WHERE is_pinned = TRUE;

-- ============================================================
-- TABLE: audit_log
-- Track important actions for security/compliance
-- ============================================================

CREATE TABLE audit_log (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID REFERENCES users(id) ON DELETE SET NULL,
    action          VARCHAR(100) NOT NULL,
    table_name      VARCHAR(100),
    record_id       UUID,
    old_values      JSONB,
    new_values      JSONB,
    ip_address      INET,
    user_agent      TEXT,
    created_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_audit_log_user ON audit_log(user_id);
CREATE INDEX idx_audit_log_action ON audit_log(action);
CREATE INDEX idx_audit_log_table ON audit_log(table_name);
CREATE INDEX idx_audit_log_created ON audit_log(created_at DESC);

-- ============================================================
-- TABLE: refresh_tokens
-- JWT refresh token storage
-- ============================================================

CREATE TABLE refresh_tokens (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token           VARCHAR(500) NOT NULL UNIQUE,
    expires_at      TIMESTAMP WITH TIME ZONE NOT NULL,
    is_revoked      BOOLEAN DEFAULT FALSE,
    created_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_refresh_tokens_user ON refresh_tokens(user_id);
CREATE INDEX idx_refresh_tokens_token ON refresh_tokens(token);
CREATE INDEX idx_refresh_tokens_expires ON refresh_tokens(expires_at);
