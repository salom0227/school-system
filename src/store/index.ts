import { User, Student, Teacher, Group, Subject, Grade, Attendance, Assignment, Submission, Announcement, Schedule } from '../types';
import { mockUsers, mockStudents, mockTeachers, mockGroups, mockSubjects, mockGrades, mockAttendance, mockAssignments, mockSubmissions, mockAnnouncements, mockSchedules } from '../data/mockData';

// ─── Storage Keys ────────────────────────────────────────────────
const KEYS = {
  users: 'edums_users',
  students: 'edums_students',
  teachers: 'edums_teachers',
  groups: 'edums_groups',
  subjects: 'edums_subjects',
  grades: 'edums_grades',
  attendance: 'edums_attendance',
  assignments: 'edums_assignments',
  submissions: 'edums_submissions',
  announcements: 'edums_announcements',
  schedules: 'edums_schedules',
};

// ─── Generic helpers ─────────────────────────────────────────────
function load<T>(key: string, fallback: T[]): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw);
  } catch { /* ignore */ }
  return fallback;
}

function save<T>(key: string, data: T[]) {
  localStorage.setItem(key, JSON.stringify(data));
}

// ─── Initial seed ────────────────────────────────────────────────
function seedIfEmpty() {
  if (!localStorage.getItem(KEYS.users)) {
    save(KEYS.users, mockUsers);
    save(KEYS.students, mockStudents);
    save(KEYS.teachers, mockTeachers);
    save(KEYS.groups, mockGroups);
    save(KEYS.subjects, mockSubjects);
    save(KEYS.grades, mockGrades);
    save(KEYS.attendance, mockAttendance);
    save(KEYS.assignments, mockAssignments);
    save(KEYS.submissions, mockSubmissions);
    save(KEYS.announcements, mockAnnouncements);
    save(KEYS.schedules, mockSchedules);
  }
}
seedIfEmpty();

// ─── CRUD: Users ─────────────────────────────────────────────────
export const UsersStore = {
  getAll: (): User[] => load<User>(KEYS.users, mockUsers),
  getById: (id: string): User | undefined => load<User>(KEYS.users, mockUsers).find(u => u.id === id),
  create: (user: User) => {
    const all = load<User>(KEYS.users, mockUsers);
    all.push(user);
    save(KEYS.users, all);
    return user;
  },
  update: (id: string, updates: Partial<User>) => {
    const all = load<User>(KEYS.users, mockUsers);
    const idx = all.findIndex(u => u.id === id);
    if (idx === -1) return null;
    all[idx] = { ...all[idx], ...updates };
    save(KEYS.users, all);
    return all[idx];
  },
  delete: (id: string) => {
    const all = load<User>(KEYS.users, mockUsers);
    save(KEYS.users, all.filter(u => u.id !== id));
  },
  reset: () => {
    localStorage.removeItem(KEYS.users);
    seedIfEmpty();
  },
};

// ─── CRUD: Students ──────────────────────────────────────────────
export const StudentsStore = {
  getAll: (): Student[] => load<Student>(KEYS.students, mockStudents),
  getById: (id: string): Student | undefined => load<Student>(KEYS.students, mockStudents).find(s => s.id === id),
  create: (student: Student) => {
    const all = load<Student>(KEYS.students, mockStudents);
    all.push(student);
    save(KEYS.students, all);
    // Also add to users
    UsersStore.create(student);
    return student;
  },
  update: (id: string, updates: Partial<Student>) => {
    const all = load<Student>(KEYS.students, mockStudents);
    const idx = all.findIndex(s => s.id === id);
    if (idx === -1) return null;
    all[idx] = { ...all[idx], ...updates };
    save(KEYS.students, all);
    // Also update user
    UsersStore.update(id, updates);
    return all[idx];
  },
  delete: (id: string) => {
    const all = load<Student>(KEYS.students, mockStudents);
    save(KEYS.students, all.filter(s => s.id !== id));
    UsersStore.delete(id);
  },
};

// ─── CRUD: Teachers ──────────────────────────────────────────────
export const TeachersStore = {
  getAll: (): Teacher[] => load<Teacher>(KEYS.teachers, mockTeachers),
  getById: (id: string): Teacher | undefined => load<Teacher>(KEYS.teachers, mockTeachers).find(t => t.id === id),
  create: (teacher: Teacher) => {
    const all = load<Teacher>(KEYS.teachers, mockTeachers);
    all.push(teacher);
    save(KEYS.teachers, all);
    UsersStore.create(teacher);
    return teacher;
  },
  update: (id: string, updates: Partial<Teacher>) => {
    const all = load<Teacher>(KEYS.teachers, mockTeachers);
    const idx = all.findIndex(t => t.id === id);
    if (idx === -1) return null;
    all[idx] = { ...all[idx], ...updates };
    save(KEYS.teachers, all);
    UsersStore.update(id, updates);
    return all[idx];
  },
  delete: (id: string) => {
    const all = load<Teacher>(KEYS.teachers, mockTeachers);
    save(KEYS.teachers, all.filter(t => t.id !== id));
    UsersStore.delete(id);
  },
};

// ─── CRUD: Groups ────────────────────────────────────────────────
export const GroupsStore = {
  getAll: (): Group[] => load<Group>(KEYS.groups, mockGroups),
  getById: (id: string): Group | undefined => load<Group>(KEYS.groups, mockGroups).find(g => g.id === id),
  create: (group: Group) => {
    const all = load<Group>(KEYS.groups, mockGroups);
    all.push(group);
    save(KEYS.groups, all);
    return group;
  },
  update: (id: string, updates: Partial<Group>) => {
    const all = load<Group>(KEYS.groups, mockGroups);
    const idx = all.findIndex(g => g.id === id);
    if (idx === -1) return null;
    all[idx] = { ...all[idx], ...updates };
    save(KEYS.groups, all);
    return all[idx];
  },
  delete: (id: string) => {
    const all = load<Group>(KEYS.groups, mockGroups);
    save(KEYS.groups, all.filter(g => g.id !== id));
  },
  assignTeacher: (groupId: string, teacherId: string) => {
    const all = load<Group>(KEYS.groups, mockGroups);
    const idx = all.findIndex(g => g.id === groupId);
    if (idx === -1) return null;
    all[idx].curatorId = teacherId;
    save(KEYS.groups, all);
    return all[idx];
  },
  getStudentCount: (groupId: string): number => {
    const students = StudentsStore.getAll();
    return students.filter(s => s.groupId === groupId).length;
  },
};

// ─── CRUD: Subjects ──────────────────────────────────────────────
export const SubjectsStore = {
  getAll: (): Subject[] => load<Subject>(KEYS.subjects, mockSubjects),
  getById: (id: string): Subject | undefined => load<Subject>(KEYS.subjects, mockSubjects).find(s => s.id === id),
  create: (subject: Subject) => {
    const all = load<Subject>(KEYS.subjects, mockSubjects);
    all.push(subject);
    save(KEYS.subjects, all);
    return subject;
  },
  update: (id: string, updates: Partial<Subject>) => {
    const all = load<Subject>(KEYS.subjects, mockSubjects);
    const idx = all.findIndex(s => s.id === id);
    if (idx === -1) return null;
    all[idx] = { ...all[idx], ...updates };
    save(KEYS.subjects, all);
    return all[idx];
  },
  delete: (id: string) => {
    const all = load<Subject>(KEYS.subjects, mockSubjects);
    save(KEYS.subjects, all.filter(s => s.id !== id));
  },
};

// ─── CRUD: Assignments ───────────────────────────────────────────
export const AssignmentsStore = {
  getAll: (): Assignment[] => load<Assignment>(KEYS.assignments, mockAssignments),
  getById: (id: string): Assignment | undefined => load<Assignment>(KEYS.assignments, mockAssignments).find(a => a.id === id),
  create: (assignment: Assignment) => {
    const all = load<Assignment>(KEYS.assignments, mockAssignments);
    all.push(assignment);
    save(KEYS.assignments, all);
    return assignment;
  },
  update: (id: string, updates: Partial<Assignment>) => {
    const all = load<Assignment>(KEYS.assignments, mockAssignments);
    const idx = all.findIndex(a => a.id === id);
    if (idx === -1) return null;
    all[idx] = { ...all[idx], ...updates };
    save(KEYS.assignments, all);
    return all[idx];
  },
  delete: (id: string) => {
    const all = load<Assignment>(KEYS.assignments, mockAssignments);
    save(KEYS.assignments, all.filter(a => a.id !== id));
    // Also delete related submissions
    const subs = load<Submission>(KEYS.submissions, mockSubmissions);
    save(KEYS.submissions, subs.filter(s => s.assignmentId !== id));
  },
};

// ─── CRUD: Submissions ───────────────────────────────────────────
export const SubmissionsStore = {
  getAll: (): Submission[] => load<Submission>(KEYS.submissions, mockSubmissions),
  getById: (id: string): Submission | undefined => load<Submission>(KEYS.submissions, mockSubmissions).find(s => s.id === id),
  create: (submission: Submission) => {
    const all = load<Submission>(KEYS.submissions, mockSubmissions);
    all.push(submission);
    save(KEYS.submissions, all);
    return submission;
  },
  update: (id: string, updates: Partial<Submission>) => {
    const all = load<Submission>(KEYS.submissions, mockSubmissions);
    const idx = all.findIndex(s => s.id === id);
    if (idx === -1) return null;
    all[idx] = { ...all[idx], ...updates };
    save(KEYS.submissions, all);
    return all[idx];
  },
  delete: (id: string) => {
    const all = load<Submission>(KEYS.submissions, mockSubmissions);
    save(KEYS.submissions, all.filter(s => s.id !== id));
  },
};

// ─── CRUD: Attendance ────────────────────────────────────────────
export const AttendanceStore = {
  getAll: (): Attendance[] => load<Attendance>(KEYS.attendance, mockAttendance),
  getById: (id: string): Attendance | undefined => load<Attendance>(KEYS.attendance, mockAttendance).find(a => a.id === id),
  create: (attendance: Attendance) => {
    const all = load<Attendance>(KEYS.attendance, mockAttendance);
    all.push(attendance);
    save(KEYS.attendance, all);
    return attendance;
  },
  update: (id: string, updates: Partial<Attendance>) => {
    const all = load<Attendance>(KEYS.attendance, mockAttendance);
    const idx = all.findIndex(a => a.id === id);
    if (idx === -1) return null;
    all[idx] = { ...all[idx], ...updates };
    save(KEYS.attendance, all);
    return all[idx];
  },
  delete: (id: string) => {
    const all = load<Attendance>(KEYS.attendance, mockAttendance);
    save(KEYS.attendance, all.filter(a => a.id !== id));
  },
  bulkCreate: (records: Attendance[]) => {
    const all = load<Attendance>(KEYS.attendance, mockAttendance);
    all.push(...records);
    save(KEYS.attendance, all);
    return records;
  },
};

// ─── CRUD: Grades ────────────────────────────────────────────────
export const GradesStore = {
  getAll: (): Grade[] => load<Grade>(KEYS.grades, mockGrades),
  getById: (id: string): Grade | undefined => load<Grade>(KEYS.grades, mockGrades).find(g => g.id === id),
  create: (grade: Grade) => {
    const all = load<Grade>(KEYS.grades, mockGrades);
    all.push(grade);
    save(KEYS.grades, all);
    return grade;
  },
  update: (id: string, updates: Partial<Grade>) => {
    const all = load<Grade>(KEYS.grades, mockGrades);
    const idx = all.findIndex(g => g.id === id);
    if (idx === -1) return null;
    all[idx] = { ...all[idx], ...updates };
    save(KEYS.grades, all);
    return all[idx];
  },
  delete: (id: string) => {
    const all = load<Grade>(KEYS.grades, mockGrades);
    save(KEYS.grades, all.filter(g => g.id !== id));
  },
};

// ─── CRUD: Announcements ─────────────────────────────────────────
export const AnnouncementsStore = {
  getAll: (): Announcement[] => load<Announcement>(KEYS.announcements, mockAnnouncements),
  getById: (id: string): Announcement | undefined => load<Announcement>(KEYS.announcements, mockAnnouncements).find(a => a.id === id),
  create: (announcement: Announcement) => {
    const all = load<Announcement>(KEYS.announcements, mockAnnouncements);
    all.push(announcement);
    save(KEYS.announcements, all);
    return announcement;
  },
  update: (id: string, updates: Partial<Announcement>) => {
    const all = load<Announcement>(KEYS.announcements, mockAnnouncements);
    const idx = all.findIndex(a => a.id === id);
    if (idx === -1) return null;
    all[idx] = { ...all[idx], ...updates };
    save(KEYS.announcements, all);
    return all[idx];
  },
  delete: (id: string) => {
    const all = load<Announcement>(KEYS.announcements, mockAnnouncements);
    save(KEYS.announcements, all.filter(a => a.id !== id));
  },
};

// ─── CRUD: Schedules ─────────────────────────────────────────────
export const SchedulesStore = {
  getAll: (): Schedule[] => load<Schedule>(KEYS.schedules, mockSchedules),
  getById: (id: string): Schedule | undefined => load<Schedule>(KEYS.schedules, mockSchedules).find(s => s.id === id),
  create: (schedule: Schedule) => {
    const all = load<Schedule>(KEYS.schedules, mockSchedules);
    all.push(schedule);
    save(KEYS.schedules, all);
    return schedule;
  },
  update: (id: string, updates: Partial<Schedule>) => {
    const all = load<Schedule>(KEYS.schedules, mockSchedules);
    const idx = all.findIndex(s => s.id === id);
    if (idx === -1) return null;
    all[idx] = { ...all[idx], ...updates };
    save(KEYS.schedules, all);
    return all[idx];
  },
  delete: (id: string) => {
    const all = load<Schedule>(KEYS.schedules, mockSchedules);
    save(KEYS.schedules, all.filter(s => s.id !== id));
  },
};

// ─── Reset All Data ──────────────────────────────────────────────
export function resetAllData() {
  Object.values(KEYS).forEach(key => localStorage.removeItem(key));
  seedIfEmpty();
}

// ─── Teacher helpers ─────────────────────────────────────────────
export function getTeacherGroups(teacherId: string) {
  const groups = GroupsStore.getAll();
  const schedules = SchedulesStore.getAll().filter(s => s.teacherId === teacherId);
  const scheduledGroupIds = [...new Set(schedules.map(s => s.groupId))];
  // Groups where teacher is curator OR has scheduled classes
  return groups.filter(g => g.curatorId === teacherId || scheduledGroupIds.includes(g.id));
}

export function getTeacherSubjects(teacherId: string) {
  return SubjectsStore.getAll().filter(s => s.teacherId === teacherId);
}

export function getTeacherAssignments(teacherId: string) {
  return AssignmentsStore.getAll().filter(a => a.createdBy === teacherId);
}

export function getTeacherSubmissions(teacherId: string) {
  const assignments = getTeacherAssignments(teacherId);
  const assignmentIds = assignments.map(a => a.id);
  return SubmissionsStore.getAll().filter(s => assignmentIds.includes(s.assignmentId));
}

export function getGroupStudents(groupId: string) {
  return StudentsStore.getAll().filter(s => s.groupId === groupId);
}

export function getAssignmentSubmissions(assignmentId: string) {
  return SubmissionsStore.getAll().filter(s => s.assignmentId === assignmentId);
}

export function getStudentAttendanceForDate(studentId: string, date: string) {
  return AttendanceStore.getAll().find(a => a.studentId === studentId && a.date === date);
}

// ─── Statistics helpers ──────────────────────────────────────────
export function getAttendanceStats() {
  const attendance = AttendanceStore.getAll();
  const total = attendance.length;
  const present = attendance.filter(a => a.status === 'present').length;
  const absent = attendance.filter(a => a.status === 'absent').length;
  const late = attendance.filter(a => a.status === 'late').length;
  const excused = attendance.filter(a => a.status === 'excused').length;
  return { total, present, absent, late, excused, rate: total > 0 ? ((present + late) / total * 100).toFixed(1) : '0' };
}

export function getGroupAttendanceStats(groupId: string) {
  const students = StudentsStore.getAll().filter(s => s.groupId === groupId);
  const studentIds = students.map(s => s.id);
  const attendance = AttendanceStore.getAll().filter(a => studentIds.includes(a.studentId));
  const total = attendance.length;
  const present = attendance.filter(a => a.status === 'present').length;
  const absent = attendance.filter(a => a.status === 'absent').length;
  const late = attendance.filter(a => a.status === 'late').length;
  const excused = attendance.filter(a => a.status === 'excused').length;
  return { total, present, absent, late, excused, rate: total > 0 ? ((present + late) / total * 100).toFixed(1) : '0' };
}

export function getAssignmentStats() {
  const assignments = AssignmentsStore.getAll();
  const submissions = SubmissionsStore.getAll();
  const total = assignments.length;
  const submitted = submissions.filter(s => s.status === 'submitted' || s.status === 'graded').length;
  const graded = submissions.filter(s => s.status === 'graded').length;
  const pending = submissions.filter(s => s.status === 'pending').length;
  const late = submissions.filter(s => s.status === 'late').length;
  return { total, submitted, graded, pending, late };
}
