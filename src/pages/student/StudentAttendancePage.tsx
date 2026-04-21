import { useState, useMemo } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import Badge from '../../components/ui/Badge';
import { Target, Calendar, CheckCircle, XCircle, Clock, AlertCircle, TrendingUp } from 'lucide-react';

const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export default function StudentAttendancePage() {
  const { user } = useAuth();
  const { attendance, schedules, subjects } = useData();

  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth());
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());

  if (!user) return null;

  const myAttendance = attendance.filter(a => a.studentId === user.id);

  // Stats
  const totalRecords = myAttendance.length;
  const presentCount = myAttendance.filter(a => a.status === 'present').length;
  const lateCount = myAttendance.filter(a => a.status === 'late').length;
  const absentCount = myAttendance.filter(a => a.status === 'absent').length;
  const excusedCount = myAttendance.filter(a => a.status === 'excused').length;
  const attendanceRate = totalRecords > 0 ? (((presentCount + lateCount) / totalRecords) * 100).toFixed(1) : '0';

  // Monthly breakdown
  const monthlyStats = useMemo(() => {
    const stats: Record<string, { total: number; present: number; absent: number; late: number; excused: number }> = {};
    myAttendance.forEach(a => {
      const date = new Date(a.date);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      if (!stats[key]) stats[key] = { total: 0, present: 0, absent: 0, late: 0, excused: 0 };
      stats[key].total++;
      stats[key][a.status]++;
    });
    return Object.entries(stats).sort((a, b) => b[0].localeCompare(a[0]));
  }, [myAttendance]);

  // Calendar data
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const firstDayOfMonth = new Date(currentYear, currentMonth, 1).getDay();

  const calendarDays = Array.from({ length: daysInMonth }, (_, i) => {
    const day = i + 1;
    const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const dayAttendance = myAttendance.filter(a => a.date === dateStr);
    return { day, dateStr, attendance: dayAttendance };
  });

  const statusConfig: Record<string, { color: string; bg: string; icon: typeof CheckCircle }> = {
    present: { color: 'text-emerald-600', bg: 'bg-emerald-100', icon: CheckCircle },
    absent: { color: 'text-red-600', bg: 'bg-red-100', icon: XCircle },
    late: { color: 'text-amber-600', bg: 'bg-amber-100', icon: Clock },
    excused: { color: 'text-blue-600', bg: 'bg-blue-100', icon: AlertCircle },
  };

  const navigateMonth = (delta: number) => {
    let newMonth = currentMonth + delta;
    let newYear = currentYear;
    if (newMonth > 11) { newMonth = 0; newYear++; }
    if (newMonth < 0) { newMonth = 11; newYear--; }
    setCurrentMonth(newMonth);
    setCurrentYear(newYear);
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
          <Target size={20} />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Attendance History</h2>
          <p className="text-xs text-slate-500">Your personal attendance records</p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 text-center">
          <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center mx-auto mb-2 text-lg font-bold">{totalRecords}</div>
          <p className="text-xs text-slate-500 font-medium">Total Classes</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 text-center">
          <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-2 text-lg font-bold">{presentCount}</div>
          <p className="text-xs text-slate-500 font-medium">Present</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 text-center">
          <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mx-auto mb-2 text-lg font-bold">{lateCount}</div>
          <p className="text-xs text-slate-500 font-medium">Late</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 text-center">
          <div className="w-10 h-10 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-2 text-lg font-bold">{absentCount}</div>
          <p className="text-xs text-slate-500 font-medium">Absent</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 text-center">
          <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center mx-auto mb-2 text-lg font-bold">{excusedCount}</div>
          <p className="text-xs text-slate-500 font-medium">Excused</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 text-center">
          <div className="w-10 h-10 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center mx-auto mb-2 text-lg font-bold">{attendanceRate}%</div>
          <p className="text-xs text-slate-500 font-medium">Rate</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Calendar */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <Calendar size={18} className="text-indigo-600" />
              <h3 className="font-semibold text-slate-900">Attendance Calendar</h3>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => navigateMonth(-1)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 transition-colors">
                ←
              </button>
              <span className="text-sm font-medium text-slate-900 min-w-[120px] text-center">
                {monthNames[currentMonth]} {currentYear}
              </span>
              <button onClick={() => navigateMonth(1)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 transition-colors">
                →
              </button>
            </div>
          </div>

          {/* Day headers */}
          <div className="grid grid-cols-7 gap-1 mb-2">
            {dayNames.map(d => (
              <div key={d} className="text-center text-xs font-semibold text-slate-400 py-2">{d}</div>
            ))}
          </div>

          {/* Calendar grid */}
          <div className="grid grid-cols-7 gap-1">
            {/* Empty cells for days before the 1st */}
            {Array.from({ length: firstDayOfMonth }, (_, i) => (
              <div key={`empty-${i}`} className="aspect-square" />
            ))}
            {calendarDays.map(({ day, dateStr, attendance: dayAtt }) => {
              const isToday = dateStr === new Date().toISOString().split('T')[0];
              const hasAttendance = dayAtt.length > 0;

              return (
                <div
                  key={day}
                  className={`aspect-square rounded-lg border p-1 flex flex-col items-center justify-center gap-0.5 transition-colors ${
                    isToday ? 'border-indigo-300 bg-indigo-50' : 'border-slate-100 hover:border-slate-200'
                  }`}
                >
                  <span className={`text-xs font-medium ${isToday ? 'text-indigo-700' : 'text-slate-600'}`}>{day}</span>
                  {hasAttendance && (
                    <div className="flex flex-wrap gap-0.5 justify-center">
                      {dayAtt.map((a, i) => {
                        const config = statusConfig[a.status];
                        const Icon = config.icon;
                        const sch = schedules.find(s => s.id === a.scheduleId);
                        const sub = sch ? subjects.find(s => s.id === sch.subjectId) : null;
                        return (
                          <div
                            key={i}
                            title={`${sub?.name || 'Class'}: ${a.status}`}
                            className={`w-4 h-4 rounded-full flex items-center justify-center ${config.bg}`}
                          >
                            <Icon size={10} className={config.color} />
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Legend */}
          <div className="flex flex-wrap items-center gap-4 mt-4 pt-4 border-t border-slate-100">
            {Object.entries(statusConfig).map(([status, config]) => {
              const Icon = config.icon;
              return (
                <div key={status} className="flex items-center gap-1.5">
                  <div className={`w-5 h-5 rounded-full flex items-center justify-center ${config.bg}`}>
                    <Icon size={12} className={config.color} />
                  </div>
                  <span className="text-xs text-slate-600 capitalize">{status}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Monthly Breakdown */}
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp size={18} className="text-blue-600" />
            <h3 className="font-semibold text-slate-900">Monthly Breakdown</h3>
          </div>
          <div className="space-y-4">
            {monthlyStats.length === 0 && (
              <div className="text-center py-8">
                <Calendar size={40} className="text-slate-300 mx-auto mb-2" />
                <p className="text-sm text-slate-400">No attendance records yet</p>
              </div>
            )}
            {monthlyStats.map(([monthKey, stats]) => {
              const [year, month] = monthKey.split('-');
              const monthRate = stats.total > 0 ? ((stats.present + stats.late) / stats.total * 100).toFixed(1) : '0';
              return (
                <div key={monthKey} className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-sm font-semibold text-slate-900">{monthNames[parseInt(month) - 1]} {year}</p>
                    <span className="text-xs font-medium text-slate-500">{stats.total} classes</span>
                  </div>
                  <div className="grid grid-cols-4 gap-2 mb-3">
                    <div className="text-center">
                      <p className="text-lg font-bold text-emerald-600">{stats.present}</p>
                      <p className="text-[10px] text-slate-500">Present</p>
                    </div>
                    <div className="text-center">
                      <p className="text-lg font-bold text-amber-600">{stats.late}</p>
                      <p className="text-[10px] text-slate-500">Late</p>
                    </div>
                    <div className="text-center">
                      <p className="text-lg font-bold text-red-600">{stats.absent}</p>
                      <p className="text-[10px] text-slate-500">Absent</p>
                    </div>
                    <div className="text-center">
                      <p className="text-lg font-bold text-blue-600">{stats.excused}</p>
                      <p className="text-[10px] text-slate-500">Excused</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
                      <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${monthRate}%` }} />
                    </div>
                    <span className="text-xs font-medium text-slate-600">{monthRate}%</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Recent Records Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-900">Recent Attendance Records</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-100">
                <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 py-3">Date</th>
                <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 py-3">Subject</th>
                <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 py-3">Time</th>
                <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {myAttendance
                .sort((a, b) => b.date.localeCompare(a.date))
                .slice(0, 20)
                .map(a => {
                  const sch = schedules.find(s => s.id === a.scheduleId);
                  const sub = sch ? subjects.find(s => s.id === sch.subjectId) : null;
                  const config = statusConfig[a.status];
                  const Icon = config.icon;

                  return (
                    <tr key={a.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-5 py-3">
                        <span className="text-sm text-slate-700">{new Date(a.date).toLocaleDateString('en', { weekday: 'short', month: 'short', day: 'numeric' })}</span>
                      </td>
                      <td className="px-5 py-3">
                        <span className="text-sm font-medium text-slate-900">{sub?.name || '—'}</span>
                      </td>
                      <td className="px-5 py-3">
                        <span className="text-sm text-slate-500">{sch ? `${sch.startTime} - ${sch.endTime}` : '—'}</span>
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-1.5">
                          <Icon size={14} className={config.color} />
                          <Badge variant={a.status === 'present' ? 'success' : a.status === 'absent' ? 'danger' : a.status === 'late' ? 'warning' : 'info'}>
                            {a.status}
                          </Badge>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              {myAttendance.length === 0 && (
                <tr>
                  <td colSpan={4} className="text-center py-12">
                    <Calendar size={40} className="text-slate-300 mx-auto mb-3" />
                    <p className="text-slate-500 font-medium">No attendance records</p>
                    <p className="text-sm text-slate-400">Your attendance will appear here</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
