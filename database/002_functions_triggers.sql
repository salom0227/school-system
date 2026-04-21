-- ============================================================
-- EduMS - Functions, Triggers & Views
-- ============================================================

-- ============================================================
-- FUNCTION: Auto-update updated_at timestamp
-- ============================================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply to all tables with updated_at
CREATE TRIGGER trg_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trg_assignments_updated_at
    BEFORE UPDATE ON assignments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trg_submissions_updated_at
    BEFORE UPDATE ON submissions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trg_grades_updated_at
    BEFORE UPDATE ON grades
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trg_announcements_updated_at
    BEFORE UPDATE ON announcements
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================
-- FUNCTION: Auto-recalculate student GPA
-- ============================================================

CREATE OR REPLACE FUNCTION recalculate_student_gpa()
RETURNS TRIGGER AS $$
DECLARE
    avg_score DECIMAL(5,2);
    new_gpa DECIMAL(3,2);
BEGIN
    -- Calculate average of all final grades
    SELECT AVG(g.value::DECIMAL / g.max_value * 4.0)
    INTO avg_score
    FROM grades g
    WHERE g.student_id = COALESCE(NEW.student_id, OLD.student_id)
      AND g.type IN ('final', 'exam');

    -- Convert to 4.0 scale GPA
    new_gpa := LEAST(COALESCE(avg_score, 0), 4.00);

    UPDATE student_profiles
    SET gpa = new_gpa
    WHERE user_id = COALESCE(NEW.student_id, OLD.student_id);

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_recalculate_gpa
    AFTER INSERT OR UPDATE OR DELETE ON grades
    FOR EACH ROW EXECUTE FUNCTION recalculate_student_gpa();

-- ============================================================
-- FUNCTION: Auto-set submission status to 'late'
-- ============================================================

CREATE OR REPLACE FUNCTION check_submission_deadline()
RETURNS TRIGGER AS $$
DECLARE
    deadline_time TIMESTAMP WITH TIME ZONE;
BEGIN
    SELECT a.deadline INTO deadline_time
    FROM assignments a
    WHERE a.id = NEW.assignment_id;

    IF NEW.submitted_at > deadline_time THEN
        NEW.status := 'late';
    ELSIF NEW.submitted_at IS NOT NULL THEN
        NEW.status := 'submitted';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_check_submission_deadline
    BEFORE INSERT OR UPDATE ON submissions
    FOR EACH ROW EXECUTE FUNCTION check_submission_deadline();

-- ============================================================
-- FUNCTION: Log audit trail
-- ============================================================

CREATE OR REPLACE FUNCTION audit_log_trigger()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        INSERT INTO audit_log (action, table_name, record_id, new_values)
        VALUES ('INSERT', TG_TABLE_NAME, NEW.id, to_jsonb(NEW));
    ELSIF TG_OP = 'UPDATE' THEN
        INSERT INTO audit_log (action, table_name, record_id, old_values, new_values)
        VALUES ('UPDATE', TG_TABLE_NAME, NEW.id, to_jsonb(OLD), to_jsonb(NEW));
    ELSIF TG_OP = 'DELETE' THEN
        INSERT INTO audit_log (action, table_name, record_id, old_values)
        VALUES ('DELETE', TG_TABLE_NAME, OLD.id, to_jsonb(OLD));
    END IF;
    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Apply audit triggers to critical tables
CREATE TRIGGER trg_audit_grades
    AFTER INSERT OR UPDATE OR DELETE ON grades
    FOR EACH ROW EXECUTE FUNCTION audit_log_trigger();

CREATE TRIGGER trg_audit_attendance
    AFTER INSERT OR UPDATE OR DELETE ON attendance
    FOR EACH ROW EXECUTE FUNCTION audit_log_trigger();

CREATE TRIGGER trg_audit_users
    AFTER INSERT OR UPDATE OR DELETE ON users
    FOR EACH ROW EXECUTE FUNCTION audit_log_trigger();

-- ============================================================
-- VIEWS: Common query shortcuts
-- ============================================================

-- Student overview with group and department info
CREATE OR REPLACE VIEW v_student_overview AS
SELECT
    u.id,
    u.full_name,
    u.email,
    u.phone,
    u.is_active,
    sp.student_id,
    sp.course_year,
    sp.gpa,
    sp.enrollment_date,
    g.name AS group_name,
    d.name AS department_name,
    d.code AS department_code
FROM users u
JOIN student_profiles sp ON u.id = sp.user_id
JOIN groups g ON sp.group_id = g.id
JOIN departments d ON g.department_id = d.id
WHERE u.role = 'student';

-- Teacher overview with department info
CREATE OR REPLACE VIEW v_teacher_overview AS
SELECT
    u.id,
    u.full_name,
    u.email,
    u.phone,
    u.is_active,
    tp.employee_id,
    tp.qualification,
    tp.specialization,
    tp.hire_date,
    d.name AS department_name,
    d.code AS department_code,
    (SELECT COUNT(*) FROM subjects s WHERE s.teacher_id = u.id) AS subject_count,
    (SELECT COUNT(DISTINCT g.id) FROM schedules sc JOIN groups g ON sc.group_id = g.id WHERE sc.teacher_id = u.id) AS group_count
FROM users u
JOIN teacher_profiles tp ON u.id = tp.user_id
JOIN departments d ON tp.department_id = d.id
WHERE u.role = 'teacher';

-- Attendance summary per student
CREATE OR REPLACE VIEW v_attendance_summary AS
SELECT
    u.id AS student_id,
    u.full_name,
    sp.student_id AS student_code,
    g.name AS group_name,
    COUNT(*) AS total_classes,
    COUNT(*) FILTER (WHERE a.status = 'present') AS present_count,
    COUNT(*) FILTER (WHERE a.status = 'absent') AS absent_count,
    COUNT(*) FILTER (WHERE a.status = 'late') AS late_count,
    COUNT(*) FILTER (WHERE a.status = 'excused') AS excused_count,
    ROUND(
        COUNT(*) FILTER (WHERE a.status IN ('present', 'late'))::DECIMAL / NULLIF(COUNT(*), 0) * 100, 1
    ) AS attendance_rate
FROM users u
JOIN student_profiles sp ON u.id = sp.user_id
JOIN groups g ON sp.group_id = g.id
LEFT JOIN attendance a ON u.id = a.student_id
GROUP BY u.id, u.full_name, sp.student_id, g.name;

-- Assignment overview with submission stats
CREATE OR REPLACE VIEW v_assignment_overview AS
SELECT
    a.id,
    a.title,
    a.description,
    a.deadline,
    a.max_score,
    a.created_at,
    s.name AS subject_name,
    s.code AS subject_code,
    g.name AS group_name,
    u.full_name AS created_by_name,
    (SELECT COUNT(*) FROM submissions sub WHERE sub.assignment_id = a.id) AS total_submissions,
    (SELECT COUNT(*) FROM submissions sub WHERE sub.assignment_id = a.id AND sub.status = 'graded') AS graded_count,
    (SELECT ROUND(AVG(sub.score), 1) FROM submissions sub WHERE sub.assignment_id = a.id AND sub.score IS NOT NULL) AS avg_score
FROM assignments a
JOIN subjects s ON a.subject_id = s.id
JOIN groups g ON a.group_id = g.id
JOIN users u ON a.created_by = u.id
WHERE a.is_active = TRUE;

-- Grade report per student per subject
CREATE OR REPLACE VIEW v_grade_report AS
SELECT
    u.id AS student_id,
    u.full_name AS student_name,
    sp.student_id AS student_code,
    s.id AS subject_id,
    s.name AS subject_name,
    s.code AS subject_code,
    s.credits,
    ROUND(AVG(g.value), 1) AS average_grade,
    MAX(g.value) AS highest_grade,
    MIN(g.value) AS lowest_grade,
    COUNT(g.id) AS grade_count,
    t.full_name AS teacher_name
FROM users u
JOIN student_profiles sp ON u.id = sp.user_id
JOIN grades g ON u.id = g.student_id
JOIN subjects s ON g.subject_id = s.id
JOIN users t ON g.teacher_id = t.id
GROUP BY u.id, u.full_name, sp.student_id, s.id, s.name, s.code, s.credits, t.full_name;
