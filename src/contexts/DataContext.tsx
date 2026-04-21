import { createContext, useContext, useState, useCallback, ReactNode, useEffect } from 'react';
import {
  UsersStore, StudentsStore, TeachersStore, GroupsStore,
  SubjectsStore, AssignmentsStore, SubmissionsStore,
  AttendanceStore, GradesStore, AnnouncementsStore, SchedulesStore,
  resetAllData, getAttendanceStats, getGroupAttendanceStats, getAssignmentStats,
} from '../store';
import { User, Student, Teacher, Group, Subject, Assignment, Submission, Attendance, Grade, Announcement, Schedule } from '../types';

interface DataContextType {
  // Data
  users: User[];
  students: Student[];
  teachers: Teacher[];
  groups: Group[];
  subjects: Subject[];
  assignments: Assignment[];
  submissions: Submission[];
  attendance: Attendance[];
  grades: Grade[];
  announcements: Announcement[];
  schedules: Schedule[];

  // Stats
  attendanceStats: ReturnType<typeof getAttendanceStats>;
  assignmentStats: ReturnType<typeof getAssignmentStats>;
  getGroupStats: typeof getGroupAttendanceStats;

  // Actions
  refresh: () => void;
  resetAll: () => void;

  // Users
  createUser: (user: User) => void;
  updateUser: (id: string, updates: Partial<User>) => void;
  deleteUser: (id: string) => void;

  // Students
  createStudent: (student: Student) => void;
  updateStudent: (id: string, updates: Partial<Student>) => void;
  deleteStudent: (id: string) => void;

  // Teachers
  createTeacher: (teacher: Teacher) => void;
  updateTeacher: (id: string, updates: Partial<Teacher>) => void;
  deleteTeacher: (id: string) => void;

  // Groups
  createGroup: (group: Group) => void;
  updateGroup: (id: string, updates: Partial<Group>) => void;
  deleteGroup: (id: string) => void;
  assignTeacherToGroup: (groupId: string, teacherId: string) => void;

  // Subjects
  createSubject: (subject: Subject) => void;
  updateSubject: (id: string, updates: Partial<Subject>) => void;
  deleteSubject: (id: string) => void;

  // Assignments
  createAssignment: (assignment: Assignment) => void;
  updateAssignment: (id: string, updates: Partial<Assignment>) => void;
  deleteAssignment: (id: string) => void;

  // Attendance
  createAttendance: (attendance: Attendance) => void;
  updateAttendance: (id: string, updates: Partial<Attendance>) => void;
  deleteAttendance: (id: string) => void;
  bulkCreateAttendance: (records: Attendance[]) => void;

  // Grades
  createGrade: (grade: Grade) => void;
  updateGrade: (id: string, updates: Partial<Grade>) => void;
  deleteGrade: (id: string) => void;

  // Announcements
  createAnnouncement: (announcement: Announcement) => void;
  updateAnnouncement: (id: string, updates: Partial<Announcement>) => void;
  deleteAnnouncement: (id: string) => void;

  // Submissions
  createSubmission: (submission: Submission) => void;
  updateSubmission: (id: string, updates: Partial<Submission>) => void;
  deleteSubmission: (id: string) => void;

  // Schedules
  createSchedule: (schedule: Schedule) => void;
  updateSchedule: (id: string, updates: Partial<Schedule>) => void;
  deleteSchedule: (id: string) => void;
}

const DataContext = createContext<DataContextType | null>(null);

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used within DataProvider');
  return ctx;
}

export function DataProvider({ children }: { children: ReactNode }) {
  const [, setVersion] = useState(0);

  const refresh = useCallback(() => setVersion(v => v + 1), []);

  // ─── Loaders ───────────────────────────────────────────────────
  const users = UsersStore.getAll();
  const students = StudentsStore.getAll();
  const teachers = TeachersStore.getAll();
  const groups = GroupsStore.getAll();
  const subjects = SubjectsStore.getAll();
  const assignments = AssignmentsStore.getAll();
  const submissions = SubmissionsStore.getAll();
  const attendance = AttendanceStore.getAll();
  const grades = GradesStore.getAll();
  const announcements = AnnouncementsStore.getAll();
  const schedules = SchedulesStore.getAll();

  // ─── Stats ─────────────────────────────────────────────────────
  const attendanceStats = getAttendanceStats();
  const assignmentStats = getAssignmentStats();

  // ─── User Actions ──────────────────────────────────────────────
  const createUser = useCallback((user: User) => { UsersStore.create(user); refresh(); }, [refresh]);
  const updateUser = useCallback((id: string, updates: Partial<User>) => { UsersStore.update(id, updates); refresh(); }, [refresh]);
  const deleteUser = useCallback((id: string) => { UsersStore.delete(id); refresh(); }, [refresh]);

  // ─── Student Actions ───────────────────────────────────────────
  const createStudent = useCallback((student: Student) => { StudentsStore.create(student); refresh(); }, [refresh]);
  const updateStudent = useCallback((id: string, updates: Partial<Student>) => { StudentsStore.update(id, updates); refresh(); }, [refresh]);
  const deleteStudent = useCallback((id: string) => { StudentsStore.delete(id); refresh(); }, [refresh]);

  // ─── Teacher Actions ───────────────────────────────────────────
  const createTeacher = useCallback((teacher: Teacher) => { TeachersStore.create(teacher); refresh(); }, [refresh]);
  const updateTeacher = useCallback((id: string, updates: Partial<Teacher>) => { TeachersStore.update(id, updates); refresh(); }, [refresh]);
  const deleteTeacher = useCallback((id: string) => { TeachersStore.delete(id); refresh(); }, [refresh]);

  // ─── Group Actions ─────────────────────────────────────────────
  const createGroup = useCallback((group: Group) => { GroupsStore.create(group); refresh(); }, [refresh]);
  const updateGroup = useCallback((id: string, updates: Partial<Group>) => { GroupsStore.update(id, updates); refresh(); }, [refresh]);
  const deleteGroup = useCallback((id: string) => { GroupsStore.delete(id); refresh(); }, [refresh]);
  const assignTeacherToGroup = useCallback((groupId: string, teacherId: string) => { GroupsStore.assignTeacher(groupId, teacherId); refresh(); }, [refresh]);

  // ─── Subject Actions ───────────────────────────────────────────
  const createSubject = useCallback((subject: Subject) => { SubjectsStore.create(subject); refresh(); }, [refresh]);
  const updateSubject = useCallback((id: string, updates: Partial<Subject>) => { SubjectsStore.update(id, updates); refresh(); }, [refresh]);
  const deleteSubject = useCallback((id: string) => { SubjectsStore.delete(id); refresh(); }, [refresh]);

  // ─── Assignment Actions ────────────────────────────────────────
  const createAssignment = useCallback((assignment: Assignment) => { AssignmentsStore.create(assignment); refresh(); }, [refresh]);
  const updateAssignment = useCallback((id: string, updates: Partial<Assignment>) => { AssignmentsStore.update(id, updates); refresh(); }, [refresh]);
  const deleteAssignment = useCallback((id: string) => { AssignmentsStore.delete(id); refresh(); }, [refresh]);

  // ─── Attendance Actions ────────────────────────────────────────
  const createAttendance = useCallback((a: Attendance) => { AttendanceStore.create(a); refresh(); }, [refresh]);
  const updateAttendance = useCallback((id: string, updates: Partial<Attendance>) => { AttendanceStore.update(id, updates); refresh(); }, [refresh]);
  const deleteAttendance = useCallback((id: string) => { AttendanceStore.delete(id); refresh(); }, [refresh]);
  const bulkCreateAttendance = useCallback((records: Attendance[]) => { AttendanceStore.bulkCreate(records); refresh(); }, [refresh]);

  // ─── Grade Actions ─────────────────────────────────────────────
  const createGrade = useCallback((grade: Grade) => { GradesStore.create(grade); refresh(); }, [refresh]);
  const updateGrade = useCallback((id: string, updates: Partial<Grade>) => { GradesStore.update(id, updates); refresh(); }, [refresh]);
  const deleteGrade = useCallback((id: string) => { GradesStore.delete(id); refresh(); }, [refresh]);

  // ─── Announcement Actions ──────────────────────────────────────
  const createAnnouncement = useCallback((a: Announcement) => { AnnouncementsStore.create(a); refresh(); }, [refresh]);
  const updateAnnouncement = useCallback((id: string, updates: Partial<Announcement>) => { AnnouncementsStore.update(id, updates); refresh(); }, [refresh]);
  const deleteAnnouncement = useCallback((id: string) => { AnnouncementsStore.delete(id); refresh(); }, [refresh]);

  // ─── Submission Actions ────────────────────────────────────────
  const createSubmission = useCallback((s: Submission) => { SubmissionsStore.create(s); refresh(); }, [refresh]);
  const updateSubmission = useCallback((id: string, updates: Partial<Submission>) => { SubmissionsStore.update(id, updates); refresh(); }, [refresh]);
  const deleteSubmission = useCallback((id: string) => { SubmissionsStore.delete(id); refresh(); }, [refresh]);

  // ─── Schedule Actions ──────────────────────────────────────────
  const createSchedule = useCallback((s: Schedule) => { SchedulesStore.create(s); refresh(); }, [refresh]);
  const updateSchedule = useCallback((id: string, updates: Partial<Schedule>) => { SchedulesStore.update(id, updates); refresh(); }, [refresh]);
  const deleteSchedule = useCallback((id: string) => { SchedulesStore.delete(id); refresh(); }, [refresh]);

  // ─── Reset ─────────────────────────────────────────────────────
  const resetAll = useCallback(() => { resetAllData(); refresh(); }, [refresh]);

  // Force re-render when localStorage changes (cross-tab)
  useEffect(() => {
    const handler = () => refresh();
    window.addEventListener('storage', handler);
    return () => window.removeEventListener('storage', handler);
  }, [refresh]);

  const value: DataContextType = {
    users, students, teachers, groups, subjects, assignments, submissions,
    attendance, grades, announcements, schedules,
    attendanceStats, assignmentStats, getGroupStats: getGroupAttendanceStats,
    refresh, resetAll,
    createUser, updateUser, deleteUser,
    createStudent, updateStudent, deleteStudent,
    createTeacher, updateTeacher, deleteTeacher,
    createGroup, updateGroup, deleteGroup, assignTeacherToGroup,
    createSubject, updateSubject, deleteSubject,
    createAssignment, updateAssignment, deleteAssignment,
    createAttendance, updateAttendance, deleteAttendance, bulkCreateAttendance,
    createGrade, updateGrade, deleteGrade,
    createAnnouncement, updateAnnouncement, deleteAnnouncement,
    createSubmission, updateSubmission, deleteSubmission,
    createSchedule, updateSchedule, deleteSchedule,
  };

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}
