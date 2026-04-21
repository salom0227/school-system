import { useState } from 'react';
import { useData } from '../../contexts/DataContext';
import { Users, GraduationCap, BookOpen, Building2, TrendingUp, UserCheck, ArrowUpRight, Download, Bell } from 'lucide-react';
import StatCard from '../../components/ui/StatCard';
import QuickActionCard from '../../components/ui/QuickActionCard';
import ActivityFeed from '../../components/ui/ActivityFeed';
import ProgressBar from '../../components/ui/ProgressBar';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend, AreaChart, Area } from 'recharts';

export default function AdminDashboard() {
  const { students, teachers, groups, subjects, grades, announcements, assignments, submissions, attendanceStats } = useData();
  const [timeRange, setTimeRange] = useState('week');

  const avgGpa = students.length > 0 ? (students.reduce((s, st) => s + st.gpa, 0) / students.length).toFixed(2) : '0.00';

  const deptData = (() => {
    const depts = [...new Set(groups.map(g => g.department))];
    return depts.map(dept => ({
      name: dept.length > 10 ? dept.substring(0, 8) + '.' : dept,
      students: students.filter(s => {
        const group = groups.find(g => g.id === s.groupId);
        return group?.department === dept;
      }).length,
      teachers: teachers.filter(t => t.department === dept).length,
      groups: groups.filter(g => g.department === dept).length,
    }));
  })();

  const gradeDistribution = [
    { name: 'A (90-100)', value: grades.filter(g => g.value >= 90).length, color: '#10b981' },
    { name: 'B (80-89)', value: grades.filter(g => g.value >= 80 && g.value < 90).length, color: '#3b82f6' },
    { name: 'C (70-79)', value: grades.filter(g => g.value >= 70 && g.value < 80).length, color: '#f59e0b' },
    { name: 'D (60-69)', value: grades.filter(g => g.value >= 60 && g.value < 70).length, color: '#ef4444' },
    { name: 'F (<60)', value: grades.filter(g => g.value < 60).length, color: '#6b7280' },
  ];

  const enrollmentTrend = [
    { month: 'Sep', students: Math.max(students.length - 50, 180), teachers: Math.max(teachers.length - 8, 42) },
    { month: 'Oct', students: Math.max(students.length - 35, 195), teachers: Math.max(teachers.length - 6, 44) },
    { month: 'Nov', students: Math.max(students.length - 20, 210), teachers: Math.max(teachers.length - 4, 45) },
    { month: 'Dec', students: Math.max(students.length - 10, 215), teachers: Math.max(teachers.length - 2, 46) },
    { month: 'Jan', students: students.length, teachers: teachers.length },
    { month: 'Feb', students: students.length + 5, teachers: teachers.length + 1 },
  ];

  const attendanceTrend = [
    { day: 'Mon', present: 95, absent: 5 },
    { day: 'Tue', present: 92, absent: 8 },
    { day: 'Wed', present: 88, absent: 12 },
    { day: 'Thu', present: 94, absent: 6 },
    { day: 'Fri', present: 90, absent: 10 },
  ];

  const topStudents = students
    .sort((a, b) => b.gpa - a.gpa)
    .slice(0, 5)
    .map((s, i) => ({ ...s, rank: i + 1 }));

  const recentActivities = [
    { id: '1', type: 'enrollment' as const, title: 'New student enrolled', description: `${students[students.length - 1]?.firstName || 'New'} joined the system`, time: '2 hours ago', user: 'Admin' },
    { id: '2', type: 'grade' as const, title: 'Grades updated', description: `${grades.length} grades recorded across all subjects`, time: '4 hours ago', user: 'System' },
    { id: '3', type: 'announcement' as const, title: 'Announcement posted', description: announcements.length > 0 ? announcements[0].title : 'No announcements', time: '6 hours ago', user: 'Admin' },
    { id: '4', type: 'assignment' as const, title: 'Assignment created', description: assignments.length > 0 ? assignments[0].title : 'No assignments', time: '8 hours ago', user: 'Teacher' },
    { id: '5', type: 'attendance' as const, title: 'Attendance recorded', description: `${attendanceStats.rate}% attendance rate today`, time: '10 hours ago', user: 'System' },
  ];

  const quickActions = [
    { title: 'Add Student', description: 'Register a new student', icon: <GraduationCap size={20} />, color: 'blue' as const, action: 'students' },
    { title: 'Add Teacher', description: 'Add faculty member', icon: <Users size={20} />, color: 'green' as const, action: 'teachers' },
    { title: 'Create Group', description: 'New student cohort', icon: <Building2 size={20} />, color: 'purple' as const, action: 'groups' },
    { title: 'Post Announcement', description: 'Share news with all', icon: <Bell size={20} />, color: 'orange' as const, action: 'announcements' },
  ];

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-700 rounded-2xl p-6 text-white relative overflow-hidden">
        <div className="absolute right-0 top-0 w-80 h-80 bg-blue-500/10 rounded-full -translate-y-1/2 translate-x-1/3" />
        <div className="absolute left-0 bottom-0 w-64 h-64 bg-emerald-500/10 rounded-full translate-y-1/2 -translate-x-1/3" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold">Admin Dashboard</h2>
            <p className="text-slate-300 mt-1">Overview of the entire educational system</p>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={timeRange}
              onChange={e => setTimeRange(e.target.value)}
              className="bg-white/10 border border-white/20 text-white text-sm rounded-lg px-3 py-2 outline-none backdrop-blur-sm"
            >
              <option value="week" className="text-slate-900">This Week</option>
              <option value="month" className="text-slate-900">This Month</option>
              <option value="semester" className="text-slate-900">This Semester</option>
            </select>
            <button className="flex items-center gap-2 bg-white/10 hover:bg-white/20 border border-white/20 text-white text-sm rounded-lg px-4 py-2 transition-colors backdrop-blur-sm">
              <Download size={16} />
              <span className="hidden sm:inline">Export</span>
            </button>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard title="Total Students" value={students.length} change="+12%" changeType="positive" icon={<GraduationCap size={20} />} color="blue" />
        <StatCard title="Total Teachers" value={teachers.length} change="+2 new" changeType="positive" icon={<Users size={20} />} color="green" />
        <StatCard title="Groups" value={groups.length} change="Active" changeType="neutral" icon={<Building2 size={20} />} color="purple" />
        <StatCard title="Subjects" value={subjects.length} change="This sem" changeType="neutral" icon={<BookOpen size={20} />} color="orange" />
        <StatCard title="Avg GPA" value={avgGpa} change="+0.15" changeType="positive" icon={<TrendingUp size={20} />} color="cyan" />
        <StatCard title="Attendance" value={`${attendanceStats.rate}%`} change="Overall" changeType="positive" icon={<UserCheck size={20} />} color="green" />
      </div>

      {/* Quick Actions */}
      <div>
        <h3 className="text-sm font-semibold text-slate-700 mb-3 uppercase tracking-wider">Quick Actions</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {quickActions.map(action => (
            <QuickActionCard key={action.title} {...action} />
          ))}
        </div>
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Department Overview */}
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-slate-900">Department Overview</h3>
            <button className="text-xs text-slate-500 hover:text-slate-700 flex items-center gap-1">
              View All <ArrowUpRight size={12} />
            </button>
          </div>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={deptData} barGap={8}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}
                cursor={{ fill: '#f8fafc' }}
              />
              <Legend iconType="circle" iconSize={8} />
              <Bar dataKey="students" fill="#3b82f6" radius={[6, 6, 0, 0]} name="Students" barSize={24} />
              <Bar dataKey="teachers" fill="#10b981" radius={[6, 6, 0, 0]} name="Teachers" barSize={24} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Grade Distribution */}
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-slate-900">Grade Distribution</h3>
            <span className="text-xs text-slate-400">{grades.length} total grades</span>
          </div>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie
                data={gradeDistribution}
                cx="50%"
                cy="50%"
                innerRadius={70}
                outerRadius={110}
                paddingAngle={3}
                dataKey="value"
                strokeWidth={0}
              >
                {gradeDistribution.map((entry, idx) => (
                  <Cell key={idx} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0' }} />
              <Legend
                verticalAlign="bottom"
                height={36}
                iconType="circle"
                iconSize={8}
                formatter={(value: string) => <span className="text-xs text-slate-600">{value}</span>}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Enrollment Trend */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-slate-900">Enrollment Trend</h3>
            <div className="flex items-center gap-4 text-xs">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-blue-500" /> Students
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500" /> Teachers
              </span>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={enrollmentTrend}>
              <defs>
                <linearGradient id="colorStudents" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="colorTeachers" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0' }} />
              <Area type="monotone" dataKey="students" stroke="#3b82f6" fill="url(#colorStudents)" strokeWidth={2} name="Students" />
              <Area type="monotone" dataKey="teachers" stroke="#10b981" fill="url(#colorTeachers)" strokeWidth={2} name="Teachers" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Weekly Attendance */}
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h3 className="font-semibold text-slate-900 mb-4">Weekly Attendance</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={attendanceTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
              <XAxis dataKey="day" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0' }} />
              <Legend iconType="circle" iconSize={8} />
              <Bar dataKey="present" stackId="a" fill="#10b981" radius={[6, 6, 0, 0]} name="Present" barSize={32} />
              <Bar dataKey="absent" stackId="a" fill="#ef4444" radius={[6, 6, 0, 0]} name="Absent" barSize={32} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Top Students */}
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h3 className="font-semibold text-slate-900 mb-4">Top Students</h3>
          <div className="space-y-3">
            {topStudents.map((s, i) => (
              <div key={s.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-slate-50 transition-colors">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${i === 0 ? 'bg-amber-100 text-amber-700' : i === 1 ? 'bg-slate-200 text-slate-600' : i === 2 ? 'bg-orange-100 text-orange-700' : 'bg-slate-100 text-slate-500'}`}>
                  {s.rank}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-900 truncate">{s.firstName} {s.lastName}</p>
                  <p className="text-xs text-slate-500">{groups.find(g => g.id === s.groupId)?.name || 'N/A'}</p>
                </div>
                <span className="text-sm font-bold text-emerald-600">{s.gpa.toFixed(2)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h3 className="font-semibold text-slate-900 mb-4">Recent Activity</h3>
          <ActivityFeed activities={recentActivities} />
        </div>

        {/* System Health */}
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h3 className="font-semibold text-slate-900 mb-4">System Health</h3>
          <div className="space-y-4">
            <ProgressBar label="Database" value={92} color="green" />
            <ProgressBar label="API Response" value={98} color="blue" />
            <ProgressBar label="Storage" value={67} color="orange" />
            <ProgressBar label="Active Users" value={85} color="purple" />
            <div className="pt-4 border-t border-slate-100">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-500">Assignments</span>
                <span className="font-medium text-slate-900">{assignments.length}</span>
              </div>
              <div className="flex items-center justify-between text-sm mt-1">
                <span className="text-slate-500">Submissions</span>
                <span className="font-medium text-slate-900">{submissions.length}</span>
              </div>
              <div className="flex items-center justify-between text-sm mt-1">
                <span className="text-slate-500">Attendance Rate</span>
                <span className="font-medium text-emerald-600">{attendanceStats.rate}%</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
