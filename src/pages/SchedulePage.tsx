import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';
import { Calendar, Clock, MapPin } from 'lucide-react';

const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function SchedulePage() {
  const { user } = useAuth();
  const { schedules, subjects, groups, teachers, students } = useData();
  if (!user) return null;

  let filteredSchedules = schedules;
  if (user.role === 'teacher') {
    filteredSchedules = schedules.filter(s => s.teacherId === user.id);
  } else if (user.role === 'student') {
    const studentData = students.find(s => s.id === user.id);
    if (studentData) {
      filteredSchedules = schedules.filter(s => s.groupId === studentData.groupId);
    }
  }

  const groupedByDay: Record<number, typeof filteredSchedules> = {};
  filteredSchedules.forEach(s => {
    if (!groupedByDay[s.dayOfWeek]) groupedByDay[s.dayOfWeek] = [];
    groupedByDay[s.dayOfWeek].push(s);
  });

  Object.values(groupedByDay).forEach(arr => arr.sort((a, b) => a.startTime.localeCompare(b.startTime)));

  const typeColors: Record<string, string> = {
    lecture: 'border-l-blue-500 bg-blue-50/50',
    seminar: 'border-l-amber-500 bg-amber-50/50',
    lab: 'border-l-purple-500 bg-purple-50/50',
  };

  const typeBadgeColors: Record<string, string> = {
    lecture: 'bg-blue-100 text-blue-700',
    seminar: 'bg-amber-100 text-amber-700',
    lab: 'bg-purple-100 text-purple-700',
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Legend */}
      <div className="bg-white rounded-xl border border-slate-200 p-4">
        <div className="flex flex-wrap items-center gap-4">
          <span className="text-sm font-medium text-slate-700">Class Types:</span>
          <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded bg-blue-500" /><span className="text-xs text-slate-600">Lecture</span></div>
          <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded bg-amber-500" /><span className="text-xs text-slate-600">Seminar</span></div>
          <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded bg-purple-500" /><span className="text-xs text-slate-600">Lab</span></div>
        </div>
      </div>

      {/* Schedule Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {[1, 2, 3, 4, 5, 6].map(day => {
          const daySchedules = groupedByDay[day] || [];
          const isToday = (new Date().getDay() === 0 ? 7 : new Date().getDay()) === day;

          return (
            <div key={day} className={`bg-white rounded-xl border ${isToday ? 'border-primary-300 ring-2 ring-primary-100' : 'border-slate-200'} overflow-hidden`}>
              <div className={`px-4 py-3 ${isToday ? 'bg-primary-600 text-white' : 'bg-slate-50'}`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Calendar size={16} />
                    <h3 className={`font-semibold ${isToday ? 'text-white' : 'text-slate-900'}`}>{dayNames[day - 1]}</h3>
                  </div>
                  {isToday && <span className="text-xs bg-white/20 px-2 py-0.5 rounded-full">Today</span>}
                </div>
              </div>
              <div className="p-3 space-y-2">
                {daySchedules.length === 0 ? (
                  <div className="text-center py-6 text-slate-400 text-sm">No classes</div>
                ) : (
                  daySchedules.map(sch => {
                    const sub = subjects.find(s => s.id === sch.subjectId);
                    const grp = groups.find(g => g.id === sch.groupId);
                    const teacher = teachers.find(t => t.id === sch.teacherId);
                    return (
                      <div key={sch.id} className={`border-l-4 rounded-lg p-3 ${typeColors[sch.type] || 'border-l-slate-400 bg-slate-50/50'}`}>
                        <div className="flex items-start justify-between mb-1">
                          <h4 className="text-sm font-semibold text-slate-900">{sub?.name}</h4>
                          <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${typeBadgeColors[sch.type] || 'bg-slate-100 text-slate-600'}`}>{sch.type}</span>
                        </div>
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5 text-xs text-slate-500">
                            <Clock size={12} />
                            <span>{sch.startTime} - {sch.endTime}</span>
                          </div>
                          <div className="flex items-center gap-1.5 text-xs text-slate-500">
                            <MapPin size={12} />
                            <span>{sch.room}</span>
                          </div>
                          {user.role !== 'teacher' && teacher && (
                            <p className="text-xs text-slate-500">{teacher.firstName} {teacher.lastName}</p>
                          )}
                          {user.role !== 'student' && grp && (
                            <p className="text-xs text-slate-500">Group: {grp.name}</p>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
