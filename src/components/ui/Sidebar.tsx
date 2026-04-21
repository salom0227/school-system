import { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { Role } from '../../types';
import {
  LayoutDashboard, Users, GraduationCap, BookOpen, Calendar,
  ClipboardList, Bell, Settings, LogOut, ChevronLeft, ChevronRight,
  UserCheck, BarChart3, Menu, X, Building2, FileText, Database,
  Star, UsersRound
} from 'lucide-react';

interface NavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  roles: Role[];
}

const navItems: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={20} />, roles: ['admin', 'teacher', 'student'] },
  { id: 'students', label: 'Students', icon: <GraduationCap size={20} />, roles: ['admin', 'teacher'] },
  { id: 'teachers', label: 'Teachers', icon: <Users size={20} />, roles: ['admin'] },
  { id: 'groups', label: 'Groups', icon: <Building2 size={20} />, roles: ['admin'] },
  { id: 'teacherGroups', label: 'My Groups', icon: <UsersRound size={20} />, roles: ['teacher'] },
  { id: 'subjects', label: 'Subjects', icon: <BookOpen size={20} />, roles: ['admin', 'teacher', 'student'] },
  { id: 'assignments', label: 'Assignments', icon: <FileText size={20} />, roles: ['admin', 'teacher', 'student'] },
  { id: 'submissions', label: 'Submissions', icon: <Star size={20} />, roles: ['teacher', 'student'] },
  { id: 'grades', label: 'Grades', icon: <BarChart3 size={20} />, roles: ['admin', 'teacher', 'student'] },
  { id: 'schedule', label: 'Schedule', icon: <Calendar size={20} />, roles: ['admin', 'teacher', 'student'] },
  { id: 'attendance', label: 'Attendance', icon: <UserCheck size={20} />, roles: ['admin', 'teacher', 'student'] },
  { id: 'attendanceStats', label: 'Attendance Stats', icon: <BarChart3 size={20} />, roles: ['admin'] },
  { id: 'announcements', label: 'Announcements', icon: <Bell size={20} />, roles: ['admin', 'teacher', 'student'] },
  { id: 'reports', label: 'Reports', icon: <ClipboardList size={20} />, roles: ['admin'] },
  { id: 'database', label: 'DB Schema', icon: <Database size={20} />, roles: ['admin'] },
  { id: 'settings', label: 'Settings', icon: <Settings size={20} />, roles: ['admin', 'teacher', 'student'] },
];

interface SidebarProps {
  activePage: string;
  onNavigate: (page: string) => void;
}

export default function Sidebar({ activePage, onNavigate }: SidebarProps) {
  const { user, logout } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!user) return null;

  const filteredItems = navItems.filter(item => item.roles.includes(user.role));
  const initials = `${user.firstName[0]}${user.lastName[0]}`;

  const roleColors: Record<Role, { bg: string; text: string; ring: string }> = {
    admin: { bg: 'bg-rose-500', text: 'text-rose-400', ring: 'ring-rose-500/30' },
    teacher: { bg: 'bg-emerald-500', text: 'text-emerald-400', ring: 'ring-emerald-500/30' },
    student: { bg: 'bg-blue-500', text: 'text-blue-400', ring: 'ring-blue-500/30' },
  };

  const roleConfig = roleColors[user.role];

  const sidebarContent = (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-white/10">
        <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center flex-shrink-0 border border-white/10">
          <GraduationCap size={22} className="text-white" />
        </div>
        {!collapsed && (
          <div className="animate-fadeIn">
            <h1 className="text-lg font-bold text-white tracking-tight">EduMS</h1>
            <p className="text-[10px] text-slate-400 uppercase tracking-widest">Management System</p>
          </div>
        )}
      </div>

      {/* User Card */}
      <div className={`mx-3 mt-4 mb-2 p-3 rounded-xl bg-white/5 border border-white/5 ${collapsed ? 'flex justify-center' : ''}`}>
        <div className={`flex items-center gap-3 ${collapsed ? 'justify-center' : ''}`}>
          <div className={`w-9 h-9 rounded-full ${roleConfig.bg} flex items-center justify-center text-white text-sm font-semibold flex-shrink-0 ring-2 ${roleConfig.ring}`}>
            {initials}
          </div>
          {!collapsed && (
            <div className="min-w-0 animate-fadeIn">
              <p className="text-sm font-medium text-white truncate">{user.firstName} {user.lastName}</p>
              <p className={`text-xs ${roleConfig.text} capitalize font-medium`}>{user.role}</p>
            </div>
          )}
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-2 space-y-0.5 overflow-y-auto">
        <p className={`text-[10px] font-semibold text-slate-500 uppercase tracking-wider px-3 mb-2 mt-2 ${collapsed ? 'hidden' : ''}`}>
          Menu
        </p>
        {filteredItems.map(item => {
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => { onNavigate(item.id); setMobileOpen(false); }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200
                ${isActive
                  ? 'bg-white/10 text-white shadow-lg shadow-black/20'
                  : 'text-slate-400 hover:bg-white/5 hover:text-white'
                }
                ${collapsed ? 'justify-center' : ''}
              `}
              title={collapsed ? item.label : undefined}
            >
              <span className={`flex-shrink-0 ${isActive ? 'text-white' : ''}`}>{item.icon}</span>
              {!collapsed && <span className="truncate">{item.label}</span>}
              {isActive && !collapsed && (
                <div className="ml-auto w-1.5 h-1.5 rounded-full bg-white" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Logout */}
      <div className="px-3 py-4 border-t border-white/10">
        <button
          onClick={logout}
          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-400 hover:bg-red-500/15 hover:text-red-400 transition-all duration-200 ${collapsed ? 'justify-center' : ''}`}
        >
          <LogOut size={20} />
          {!collapsed && <span>Log Out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile hamburger */}
      <button
        onClick={() => setMobileOpen(true)}
        className="fixed top-4 left-4 z-50 lg:hidden bg-slate-900 text-white p-2.5 rounded-xl shadow-lg"
      >
        <Menu size={20} />
      </button>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden" onClick={() => setMobileOpen(false)} />
      )}

      {/* Mobile sidebar */}
      <aside className={`fixed top-0 left-0 h-full w-72 bg-[#0f172a] z-50 transform transition-transform duration-300 lg:hidden ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <button onClick={() => setMobileOpen(false)} className="absolute top-4 right-4 text-slate-400 hover:text-white p-1">
          <X size={20} />
        </button>
        {sidebarContent}
      </aside>

      {/* Desktop sidebar */}
      <aside className={`hidden lg:flex flex-col h-screen bg-[#0f172a] sticky top-0 transition-all duration-300 ${collapsed ? 'w-[72px]' : 'w-64'}`}>
        {sidebarContent}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="absolute -right-3 top-20 w-6 h-6 bg-slate-700 hover:bg-slate-600 rounded-full flex items-center justify-center text-white shadow-lg transition-colors border border-slate-600"
        >
          {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
        </button>
      </aside>
    </>
  );
}
