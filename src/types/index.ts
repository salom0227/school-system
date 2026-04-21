export type Role = 'admin' | 'teacher' | 'student';

export interface User {
  id: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role: Role;
  avatar?: string;
  phone?: string;
  createdAt: string;
}

export interface Student extends User {
  role: 'student';
  studentId: string;
  groupId: string;
  courseYear: number;
  gpa: number;
  enrollmentDate: string;
}

export interface Teacher extends User {
  role: 'teacher';
  department: string;
  subjects: string[];
  employeeId: string;
  qualification: string;
}

export interface Admin extends User {
  role: 'admin';
}

export interface Group {
  id: string;
  name: string;
  courseYear: number;
  department: string;
  studentCount: number;
  curatorId: string;
}

export interface Subject {
  id: string;
  name: string;
  code: string;
  credits: number;
  department: string;
  teacherId: string;
  semester: number;
}

export interface Grade {
  id: string;
  studentId: string;
  subjectId: string;
  teacherId: string;
  value: number;
  maxValue: number;
  type: 'exam' | 'quiz' | 'assignment' | 'midterm' | 'final';
  date: string;
  comment?: string;
}

export interface Schedule {
  id: string;
  subjectId: string;
  teacherId: string;
  groupId: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  room: string;
  type: 'lecture' | 'seminar' | 'lab';
}

export interface Attendance {
  id: string;
  studentId: string;
  scheduleId: string;
  date: string;
  status: 'present' | 'absent' | 'late' | 'excused';
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  authorId: string;
  targetRole: Role | 'all';
  createdAt: string;
  priority: 'low' | 'medium' | 'high';
}

export interface Assignment {
  id: string;
  title: string;
  description: string;
  fileUrl?: string;
  fileIds?: string[]; // References to files in IndexedDB
  subjectId: string;
  groupId: string;
  createdBy: string;
  maxScore: number;
  deadline: string;
  createdAt: string;
}

export interface Submission {
  id: string;
  assignmentId: string;
  studentId: string;
  fileUrl?: string;
  fileIds?: string[]; // References to files in IndexedDB
  content?: string;
  score?: number;
  feedback?: string;
  status: 'pending' | 'submitted' | 'graded' | 'late';
  submittedAt?: string;
  gradedAt?: string;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
}

export interface DashboardStats {
  totalStudents: number;
  totalTeachers: number;
  totalGroups: number;
  totalSubjects: number;
  averageGpa: number;
  attendanceRate: number;
}

// Database schema types (matching PostgreSQL)
export interface DBTable {
  name: string;
  description: string;
  columns: DBColumn[];
  constraints?: string[];
  indexes?: string[];
}

export interface DBColumn {
  name: string;
  type: string;
  nullable: boolean;
  default?: string;
  description: string;
  isPrimary?: boolean;
  isForeign?: boolean;
  references?: string;
}

export interface DBRelationship {
  from: string;
  fromColumn: string;
  to: string;
  toColumn: string;
  type: 'one-to-one' | 'one-to-many' | 'many-to-many';
}
