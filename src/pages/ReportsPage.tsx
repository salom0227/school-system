import { mockStudents, mockTeachers, mockGrades, mockAttendance, mockSubjects } from '../data/mockData';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { Download, FileText, TrendingUp, Users } from 'lucide-react';

export default function ReportsPage() {
  // GPA Distribution
  const gpaRanges = [
    { range: '3.5-4.0', count: mockStudents.filter(s => s.gpa >= 3.5).length, color: '#22c55e' },
    { range: '3.0-3.4', count: mockStudents.filter(s => s.gpa >= 3.0 && s.gpa < 3.5).length, color: '#3b82f6' },
    { range: '2.5-2.9', count: mockStudents.filter(s => s.gpa >= 2.5 && s.gpa < 3.0).length, color: '#f59e0b' },
    { range: '2.0-2.4', count: mockStudents.filter(s => s.gpa >= 2.0 && s.gpa < 2.5).length, color: '#ef4444' },
    { range: '<2.0', count: mockStudents.filter(s => s.gpa < 2.0).length, color: '#6b7280' },
  ];

  // Attendance breakdown
  const attBreakdown = [
    { name: 'Present', value: mockAttendance.filter(a => a.status === 'present').length, color: '#22c55e' },
    { name: 'Late', value: mockAttendance.filter(a => a.status === 'late').length, color: '#f59e0b' },
    { name: 'Absent', value: mockAttendance.filter(a => a.status === 'absent').length, color: '#ef4444' },
    { name: 'Excused', value: mockAttendance.filter(a => a.status === 'excused').length, color: '#3b82f6' },
  ];

  // Subject stats
  const subjectStats = mockSubjects.map(sub => {
    const grades = mockGrades.filter(g => g.subjectId === sub.id);
    const avg = grades.length ? grades.reduce((s, g) => s + g.value, 0) / grades.length : 0;
    return { name: sub.code, average: Math.round(avg), students: grades.length };
  });

  const reports = [
    { name: 'Student Performance Report', type: 'PDF', size: '2.4 MB', date: '2025-02-15' },
    { name: 'Attendance Summary Q1', type: 'XLSX', size: '1.1 MB', date: '2025-02-10' },
    { name: 'Grade Distribution Analysis', type: 'PDF', size: '3.2 MB', date: '2025-02-05' },
    { name: 'Department Comparison', type: 'PDF', size: '1.8 MB', date: '2025-01-28' },
  ];

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-5 text-white">
          <Users size={24} className="mb-2 opacity-80" />
          <p className="text-2xl font-bold">{mockStudents.length}</p>
          <p className="text-sm text-blue-100">Total Students</p>
        </div>
        <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-xl p-5 text-white">
          <Users size={24} className="mb-2 opacity-80" />
          <p className="text-2xl font-bold">{mockTeachers.length}</p>
          <p className="text-sm text-emerald-100">Total Teachers</p>
        </div>
        <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl p-5 text-white">
          <TrendingUp size={24} className="mb-2 opacity-80" />
          <p className="text-2xl font-bold">{(mockStudents.reduce((s, st) => s + st.gpa, 0) / mockStudents.length).toFixed(2)}</p>
          <p className="text-sm text-purple-100">Average GPA</p>
        </div>
        <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl p-5 text-white">
          <FileText size={24} className="mb-2 opacity-80" />
          <p className="text-2xl font-bold">{mockGrades.length}</p>
          <p className="text-sm text-orange-100">Total Grades</p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h3 className="font-semibold text-slate-900 mb-4">GPA Distribution</h3>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={gpaRanges}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="range" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
              <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0' }} />
              <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                {gpaRanges.map((entry, idx) => <Cell key={idx} fill={entry.color} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h3 className="font-semibold text-slate-900 mb-4">Attendance Breakdown</h3>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie data={attBreakdown} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={4} dataKey="value">
                {attBreakdown.map((entry, idx) => <Cell key={idx} fill={entry.color} />)}
              </Pie>
              <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0' }} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Subject Performance */}
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <h3 className="font-semibold text-slate-900 mb-4">Subject Average Grades</h3>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={subjectStats}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis dataKey="name" tick={{ fontSize: 12 }} />
            <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
            <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0' }} />
            <Bar dataKey="average" fill="#8b5cf6" radius={[6, 6, 0, 0]} name="Avg Grade" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Downloadable Reports */}
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <h3 className="font-semibold text-slate-900 mb-4">Available Reports</h3>
        <div className="space-y-3">
          {reports.map((report, idx) => (
            <div key={idx} className="flex items-center justify-between p-4 rounded-lg bg-slate-50 border border-slate-100 hover:bg-slate-100 transition-colors">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                  report.type === 'PDF' ? 'bg-red-100 text-red-600' : 'bg-emerald-100 text-emerald-600'
                }`}>
                  <FileText size={18} />
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-900">{report.name}</p>
                  <p className="text-xs text-slate-500">{report.type} · {report.size} · {report.date}</p>
                </div>
              </div>
              <button className="p-2 rounded-lg hover:bg-white text-slate-400 hover:text-primary-600 transition-colors">
                <Download size={18} />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
