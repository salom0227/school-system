import { useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { DataProvider } from './contexts/DataContext';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import Sidebar from './components/ui/Sidebar';
import Header from './components/ui/Header';
import AdminDashboard from './pages/dashboard/AdminDashboard';
import TeacherDashboard from './pages/dashboard/TeacherDashboard';
import StudentDashboard from './pages/dashboard/StudentDashboard';
import StudentsPage from './pages/StudentsPage';
import TeachersPage from './pages/TeachersPage';
import GroupsPage from './pages/GroupsPage';
import TeacherGroupsPage from './pages/teacher/TeacherGroupsPage';
import SubjectsPage from './pages/SubjectsPage';
import AssignmentsPage from './pages/AssignmentsPage';
import TeacherSubmissionsPage from './pages/teacher/TeacherSubmissionsPage';
import StudentAssignmentsPage from './pages/student/StudentAssignmentsPage';
import StudentSubmissionsPage from './pages/student/StudentSubmissionsPage';
import StudentAttendancePage from './pages/student/StudentAttendancePage';
import GradesPage from './pages/GradesPage';
import SchedulePage from './pages/SchedulePage';
import AttendancePage from './pages/AttendancePage';
import AnnouncementsPage from './pages/AnnouncementsPage';
import ReportsPage from './pages/ReportsPage';
import DatabaseSchemaPage from './pages/DatabaseSchemaPage';
import SettingsPage from './pages/SettingsPage';
import AdminAttendancePage from './pages/AdminAttendancePage';

function AppContent() {
  const { user, isAuthenticated, loading } = useAuth();
  const [activePage, setActivePage] = useState('dashboard');
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-slate-900 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-500 text-sm font-medium">Loading EduMS...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return authMode === 'login'
      ? <LoginPage onToggle={() => setAuthMode('register')} />
      : <RegisterPage onToggle={() => setAuthMode('login')} />;
  }

  const pageConfig: Record<string, { title: string; subtitle: string }> = {
    dashboard: { title: 'Dashboard', subtitle: 'Overview of your academic system' },
    students: { title: 'Students', subtitle: 'Manage student records and enrollment' },
    teachers: { title: 'Teachers', subtitle: 'Manage faculty members and departments' },
    groups: { title: 'Groups', subtitle: 'Manage student groups and cohorts' },
    teacherGroups: { title: 'My Groups', subtitle: 'Your assigned groups and students' },
    subjects: { title: 'Subjects', subtitle: 'Course catalog and curriculum management' },
    assignments: { title: 'Assignments', subtitle: 'Tasks, homework, and project management' },
    submissions: { title: 'Submissions', subtitle: 'Review and grade student work' },
    grades: { title: 'Grades', subtitle: 'Academic performance tracking and reports' },
    schedule: { title: 'Schedule', subtitle: 'Weekly class timetable and room allocation' },
    attendance: { title: 'Attendance', subtitle: 'Attendance tracking and records' },
    attendanceStats: { title: 'Attendance Statistics', subtitle: 'Comprehensive attendance analytics and reports' },
    announcements: { title: 'Announcements', subtitle: 'News, events, and notifications' },
    reports: { title: 'Reports', subtitle: 'Analytics, insights, and data exports' },
    database: { title: 'Database Schema', subtitle: 'PostgreSQL database architecture' },
    settings: { title: 'Settings', subtitle: 'Account preferences and system configuration' },
  };

  const currentConfig = pageConfig[activePage] || pageConfig.dashboard;

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard':
        if (user?.role === 'admin') return <AdminDashboard />;
        if (user?.role === 'teacher') return <TeacherDashboard />;
        return <StudentDashboard />;
      case 'students': return <StudentsPage />;
      case 'teachers': return <TeachersPage />;
      case 'groups': return <GroupsPage />;
      case 'teacherGroups': return <TeacherGroupsPage />;
      case 'subjects': return <SubjectsPage />;
      case 'assignments': return user?.role === 'student' ? <StudentAssignmentsPage /> : <AssignmentsPage />;
      case 'submissions': return user?.role === 'student' ? <StudentSubmissionsPage /> : <TeacherSubmissionsPage />;
      case 'grades': return <GradesPage />;
      case 'schedule': return <SchedulePage />;
      case 'attendance': return user?.role === 'student' ? <StudentAttendancePage /> : <AttendancePage />;
      case 'attendanceStats': return <AdminAttendancePage />;
      case 'announcements': return <AnnouncementsPage />;
      case 'reports': return <ReportsPage />;
      case 'database': return <DatabaseSchemaPage />;
      case 'settings': return <SettingsPage />;
      default: return user?.role === 'admin' ? <AdminDashboard /> : user?.role === 'teacher' ? <TeacherDashboard /> : <StudentDashboard />;
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar activePage={activePage} onNavigate={setActivePage} />
      <div className="flex-1 flex flex-col min-w-0">
        <Header
          title={currentConfig.title}
          subtitle={currentConfig.subtitle}
          onNavigate={setActivePage}
        />
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
          {renderPage()}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <DataProvider>
        <AppContent />
      </DataProvider>
    </AuthProvider>
  );
}
