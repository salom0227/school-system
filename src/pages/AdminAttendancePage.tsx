import { useState } from 'react';
import { useData } from '../contexts/DataContext';
import Badge from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, AreaChart, Area, Legend,
} from 'recharts';
import {
  Calendar, TrendingUp, AlertTriangle, CheckCircle,
  XCircle, Clock, Download, Eye, Search, ChevronDown,
} from 'lucide-react';

export default function AdminAttendancePage() {
  const { attendance, students, groups, attendanceStats, getGroupStats } = useData();
  const [selectedGroup, setSelectedGroup] = useState<string>('all');
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [showDetail, setShowDetail] = useState(false);
  const [detailStudent, setDetailStudent] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');

  // Filtered attendance
  const filteredAttendance = attendance.filter((a: { studentId: string; date: string }) => {
    if (selectedGroup !== 'all') {
      const student = students.find((s: { id: string; groupId: string }) => s.id === a.studentId);
      if (student?.groupId !== selectedGroup) return false;
    }
    if (selectedDate && a.date !== selectedDate) return false;
    if (searchTerm) {
      const student = students.find((s: { id: string; firstName: string; lastName: string }) => s.id === a.studentId);
      const name = student ? `${student.firstName} ${student.lastName}`.toLowerCase() : '';
      if (!name.includes(searchTerm.toLowerCase())) return false;
    }
    return true;
  });

  // Group attendance stats
  const groupStats = groups.map((g: { id: string; name: string }) => ({
    group: g,
    stats: getGroupStats(g.id),
    studentCount: students.filter((s: { groupId: string }) => s.groupId === g.id).length,
  }));

  // Daily trend
  const dailyTrend = (() => {
    const dates = [...new Set(attendance.map((a: { date: string }) => a.date))].sort().slice(-14);
    return dates.map((date: string) => {
      const dayRecords = attendance.filter((a: { date: string; status: string }) => a.date === date);
      const present = dayRecords.filter((a: { status: string }) => a.status === 'present' || a.status === 'late').length;
      const absent = dayRecords.filter((a: { status: string }) => a.status === 'absent').length;
      const total = dayRecords.length;
      return {
        date: new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        present,
        absent,
        rate: total > 0 ? ((present / total) * 100).toFixed(0) : 0,
      };
    });
  })();

  // Status distribution for chart
  const statusDistribution = [
    { name: 'Present', value: attendanceStats.present, color: '#10b981' },
    { name: 'Absent', value: attendanceStats.absent, color: '#ef4444' },
    { name: 'Late', value: attendanceStats.late, color: '#f59e0b' },
    { name: 'Excused', value: attendanceStats.excused, color: '#8b5cf6' },
  ];

  // Per-group comparison
  const groupComparison = groupStats.map((g: { group: { name: string }; stats: { present: number; absent: number; rate: string } }) => ({
    name: g.group.name,
    present: g.stats.present,
    absent: g.stats.absent,
    rate: parseFloat(g.stats.rate),
  }));

  // Student detail
  const selectedStudent = students.find((s: { id: string }) => s.id === detailStudent);
  const studentAttendance = selectedStudent
    ? attendance.filter((a: { studentId: string }) => a.studentId === selectedStudent.id).sort((a: { date: string }, b: { date: string }) => b.date.localeCompare(a.date))
    : [];
  const studentStats = selectedStudent ? (() => {
    const total = studentAttendance.length;
    const present = studentAttendance.filter((a: { status: string }) => a.status === 'present').length;
    const absent = studentAttendance.filter((a: { status: string }) => a.status === 'absent').length;
    const late = studentAttendance.filter((a: { status: string }) => a.status === 'late').length;
    return { total, present, absent, late, rate: total > 0 ? ((present + late) / total * 100).toFixed(1) : '0' };
  })() : null;

  // Helpers
  const getStudentName = (id: string) => {
    const s = students.find((st: { id: string; firstName: string; lastName: string }) => st.id === id);
    return s ? `${s.firstName} ${s.lastName}` : 'Unknown';
  };

  const getStudentGroup = (id: string) => {
    const s = students.find((st: { id: string; groupId: string }) => st.id === id);
    return s ? groups.find((g: { id: string; name: string }) => g.id === s.groupId)?.name || 'N/A' : 'N/A';
  };

  const statusColors: Record<string, string> = {
    present: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    absent: 'bg-red-100 text-red-700 border-red-200',
    late: 'bg-amber-100 text-amber-700 border-amber-200',
    excused: 'bg-purple-100 text-purple-700 border-purple-200',
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-slate-500">Overall Rate</span>
            <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center">
              <TrendingUp size={20} className="text-emerald-600" />
            </div>
          </div>
          <p className="text-3xl font-bold text-slate-900">{attendanceStats.rate}%</p>
          <p className="text-xs text-slate-400 mt-1">Present + Late</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-slate-500">Present</span>
            <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center">
              <CheckCircle size={20} className="text-emerald-600" />
            </div>
          </div>
          <p className="text-3xl font-bold text-emerald-600">{attendanceStats.present}</p>
          <p className="text-xs text-slate-400 mt-1">Total records</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-slate-500">Absent</span>
            <div className="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center">
              <XCircle size={20} className="text-red-600" />
            </div>
          </div>
          <p className="text-3xl font-bold text-red-600">{attendanceStats.absent}</p>
          <p className="text-xs text-slate-400 mt-1">Total records</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-slate-500">Late</span>
            <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center">
              <Clock size={20} className="text-amber-600" />
            </div>
          </div>
          <p className="text-3xl font-bold text-amber-600">{attendanceStats.late}</p>
          <p className="text-xs text-slate-400 mt-1">Total records</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-slate-500">Total Records</span>
            <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center">
              <Calendar size={20} className="text-blue-600" />
            </div>
          </div>
          <p className="text-3xl font-bold text-slate-900">{attendanceStats.total}</p>
          <p className="text-xs text-slate-400 mt-1">All time</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search students..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div className="relative">
            <select
              value={selectedGroup}
              onChange={e => setSelectedGroup(e.target.value)}
              className="appearance-none pl-3 pr-8 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            >
              <option value="all">All Groups</option>
              {groups.map((g: { id: string; name: string }) => (
                <option key={g.id} value={g.id}>{g.name}</option>
              ))}
            </select>
            <ChevronDown size={14} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          </div>
          <div className="relative">
            <input
              type="date"
              value={selectedDate}
              onChange={e => setSelectedDate(e.target.value)}
              className="pl-3 pr-8 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          {(selectedGroup !== 'all' || selectedDate || searchTerm) && (
            <button
              onClick={() => { setSelectedGroup('all'); setSelectedDate(''); setSearchTerm(''); }}
              className="px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors"
            >
              Clear Filters
            </button>
          )}
          <button className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors">
            <Download size={16} />
            Export
          </button>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-6">
          <h3 className="font-semibold text-slate-900 mb-4">Daily Attendance Trend</h3>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={dailyTrend}>
              <defs>
                <linearGradient id="gradPresent" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }} />
              <Area type="monotone" dataKey="present" stroke="#10b981" fill="url(#gradPresent)" strokeWidth={2} name="Present" />
              <Area type="monotone" dataKey="absent" stroke="#ef4444" fill="none" strokeWidth={2} strokeDasharray="4 4" name="Absent" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h3 className="font-semibold text-slate-900 mb-4">Status Distribution</h3>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={statusDistribution} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3} dataKey="value" strokeWidth={0}>
                {statusDistribution.map((entry, idx) => (
                  <Cell key={idx} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
          <div className="grid grid-cols-2 gap-2 mt-2">
            {statusDistribution.map(s => (
              <div key={s.name} className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: s.color }} />
                <span className="text-xs text-slate-600">{s.name}: {s.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Group Comparison */}
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <h3 className="font-semibold text-slate-900 mb-4">Attendance by Group</h3>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={groupComparison} barGap={12}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }} />
            <Legend iconType="circle" iconSize={8} />
            <Bar dataKey="present" fill="#10b981" radius={[6, 6, 0, 0]} name="Present" barSize={32} />
            <Bar dataKey="absent" fill="#ef4444" radius={[6, 6, 0, 0]} name="Absent" barSize={32} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Group Stats Cards */}
      <div>
        <h3 className="text-sm font-semibold text-slate-700 mb-3 uppercase tracking-wider">Group Breakdown</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {groupStats.map(({ group, stats, studentCount }: { group: { id: string; name: string }; stats: { present: number; absent: number; late: number; rate: string }; studentCount: number }) => (
            <div key={group.id} className="bg-white rounded-xl border border-slate-200 p-4 hover:border-blue-300 transition-colors">
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-semibold text-slate-900">{group.name}</h4>
                <Badge variant="info">{studentCount} students</Badge>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Attendance Rate</span>
                  <span className="font-semibold text-slate-900">{stats.rate}%</span>
                </div>
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${stats.rate}%`,
                      backgroundColor: parseFloat(stats.rate) >= 90 ? '#10b981' : parseFloat(stats.rate) >= 75 ? '#f59e0b' : '#ef4444',
                    }}
                  />
                </div>
                <div className="flex justify-between text-xs text-slate-400">
                  <span>✓ {stats.present}</span>
                  <span>✗ {stats.absent}</span>
                  <span>⏰ {stats.late}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Attendance Records Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-semibold text-slate-900">
            Attendance Records
            <span className="ml-2 text-sm font-normal text-slate-400">({filteredAttendance.length})</span>
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-slate-50">
                <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Student</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Group</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Date</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredAttendance.slice(0, 50).map((record: { id: string; studentId: string; date: string; status: string }) => (
                <tr key={record.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xs font-semibold flex-shrink-0">
                        {getStudentName(record.studentId).split(' ').map((n: string) => n[0]).join('')}
                      </div>
                      <span className="text-sm font-medium text-slate-900">{getStudentName(record.studentId)}</span>
                    </div>
                  </td>
                  <td className="px-6 py-3">
                    <Badge variant="primary">{getStudentGroup(record.studentId)}</Badge>
                  </td>
                  <td className="px-6 py-3 text-sm text-slate-600">
                    {new Date(record.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </td>
                  <td className="px-6 py-3">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${statusColors[record.status]}`}>
                      {record.status.charAt(0).toUpperCase() + record.status.slice(1)}
                    </span>
                  </td>
                  <td className="px-6 py-3">
                    <button
                      onClick={() => { setDetailStudent(record.studentId); setShowDetail(true); }}
                      className="p-1.5 rounded-lg hover:bg-blue-50 text-slate-400 hover:text-blue-600 transition-colors"
                    >
                      <Eye size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filteredAttendance.length === 0 && (
          <div className="px-6 py-12 text-center">
            <AlertTriangle size={40} className="mx-auto text-slate-300 mb-3" />
            <p className="text-slate-500 font-medium">No attendance records found</p>
            <p className="text-slate-400 text-sm mt-1">Try adjusting your filters</p>
          </div>
        )}
      </div>

      {/* Student Detail Modal */}
      <Modal isOpen={showDetail} onClose={() => setShowDetail(false)} title="Student Attendance Detail" size="lg">
        {selectedStudent && studentStats && (
          <div className="space-y-6">
            <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-xl">
              <div className="w-14 h-14 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center text-xl font-bold">
                {(selectedStudent as { firstName: string; lastName: string }).firstName[0]}{(selectedStudent as { firstName: string; lastName: string }).lastName[0]}
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">{(selectedStudent as { firstName: string; lastName: string }).firstName} {(selectedStudent as { firstName: string; lastName: string }).lastName}</h3>
                <p className="text-sm text-slate-500">{(selectedStudent as { email: string }).email}</p>
                <Badge variant="primary">{getStudentGroup(selectedStudent.id)}</Badge>
              </div>
              <div className="ml-auto text-right">
                <p className="text-3xl font-bold text-slate-900">{studentStats.rate}%</p>
                <p className="text-xs text-slate-400">Attendance Rate</p>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-3">
              {[
                { label: 'Total', value: studentStats.total, color: 'text-slate-900' },
                { label: 'Present', value: studentStats.present, color: 'text-emerald-600' },
                { label: 'Absent', value: studentStats.absent, color: 'text-red-600' },
                { label: 'Late', value: studentStats.late, color: 'text-amber-600' },
              ].map(s => (
                <div key={s.label} className="text-center p-3 bg-slate-50 rounded-lg">
                  <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
                  <p className="text-xs text-slate-400">{s.label}</p>
                </div>
              ))}
            </div>

            <div>
              <h4 className="font-semibold text-slate-900 mb-3">Recent Records</h4>
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {studentAttendance.slice(0, 20).map((record: { id: string; date: string; status: string }) => (
                  <div key={record.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <Calendar size={16} className="text-slate-400" />
                      <span className="text-sm text-slate-700">
                        {new Date(record.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                      </span>
                    </div>
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${statusColors[record.status]}`}>
                      {record.status.charAt(0).toUpperCase() + record.status.slice(1)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
