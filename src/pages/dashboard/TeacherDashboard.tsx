import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { getTeacherGroups, getTeacherAssignments, getGroupStudents, getTeacherSubmissions } from '../../store';
import StatCard from '../../components/ui/StatCard';
import ActivityFeed from '../../components/ui/ActivityFeed';
import ProgressBar from '../../components/ui/ProgressBar';
import { BookOpen, Users, Calendar, TrendingUp, Clock, FileText, ArrowUpRight, GraduationCap } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, PieChart, Pie, Cell } from 'recharts';

export default function TeacherDashboard() {
  const { user } = useAuth();
  const { subjects, schedules, grades, groups, assignments, submissions, students } = useData();
  if (!user) return null;

  const myGroups = getTeacherGroups(user.id);
  const myGroupIds = myGroups.map(g => g.id);
  const mySchedules = schedules.filter(s => s.teacherId === user.id);
  const mySubjects = subjects.filter(s => s.teacherId === user.id);
  const myGrades = grades.filter(g => g.teacherId === user.id);
  const myAssignments = getTeacherAssignments(user.id);
  const mySubmissions = getTeacherSubmissions(user.id);
  const avgGrade = myGrades.length ? (myGrades.reduce((s, g) => s + g.value, 0) / myGrades.length).toFixed(1) : '0';

  // Students in teacher's groups
  const myStudents = students.filter(s => myGroupIds.includes(s.groupId));

  const today = new Date().getDay();
  const todayNum = today === 0 ? 7 : today;
  const todaySchedule = mySchedules
    .filter(s => s.dayOfWeek === todayNum)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const subjectPerformance = mySubjects.map(sub => {
    const subGrades = myGrades.filter(g => g.subjectId === sub.id);
    const avg = subGrades.length ? subGrades.reduce((s, g) => s + g.value, 0) / subGrades.length : 0;
    return { subject: sub.code, average: Math.round(avg), fullMark: 100 };
  });

  const gradeByType = ['exam', 'midterm', 'quiz', 'assignment', 'final'].map(type => {
    const typeGrades = myGrades.filter(g => g.type === type);
    const avg = typeGrades.length ? typeGrades.reduce((s, g) => s + g.value, 0) / typeGrades.length : 0;
    return { type: type.charAt(0).toUpperCase() + type.slice(1), average: Math.round(avg) };
  });

  // Assignment submission stats
  const assignmentStats = myAssignments.map(asgn => {
    const subs = submissions.filter(s => s.assignmentId === asgn.id);
    const groupStudents = getGroupStudents(asgn.groupId);
    const submitted = subs.filter(s => s.status !== 'pending').length;
    return {
      name: asgn.title.length > 20 ? asgn.title.slice(0, 20) + '...' : asgn.title,
      submitted,
      pending: groupStudents.length - submitted,
      total: groupStudents.length,
    };
  });

  // Recent activities from real data
  const recentSubmissions = mySubmissions
    .filter(s => s.submittedAt)
    .sort((a, b) => new Date(b.submittedAt!).getTime() - new Date(a.submittedAt!).getTime())
    .slice(0, 3);

  const recentActivities = [
    ...recentSubmissions.map(sub => {
      const student = students.find(s => s.id === sub.studentId);
      const assignment = assignments.find(a => a.id === sub.assignmentId);
      return {
        id: sub.id,
        type: 'submission' as const,
        title: 'New submission received',
        description: `${student?.firstName} ${student?.lastName} submitted "${assignment?.title}"`,
        time: sub.submittedAt ? new Date(sub.submittedAt).toLocaleDateString() : 'Recently',
        user: `${student?.firstName?.[0]}. ${student?.lastName}`,
      };
    }),
    {
      id: 'act-1',
      type: 'grade' as const,
      title: 'Grade updated',
      description: `You have ${myGrades.length} grades recorded`,
      time: 'Recently',
      user: 'You',
    },
    {
      id: 'act-2',
      type: 'assignment' as const,
      title: 'Active assignments',
      description: `You have ${myAssignments.filter(a => new Date(a.deadline) > new Date()).length} active assignments`,
      time: 'Currently',
      user: 'System',
    },
  ].slice(0, 4);

  const submissionPieData = [
    { name: 'Submitted', value: mySubmissions.filter(s => s.status === 'submitted').length, color: '#10b981' },
    { name: 'Pending', value: mySubmissions.filter(s => s.status === 'pending').length, color: '#f59e0b' },
    { name: 'Graded', value: mySubmissions.filter(s => s.status === 'graded').length, color: '#3b82f6' },
    { name: 'Late', value: mySubmissions.filter(s => s.status === 'late').length, color: '#ef4444' },
  ].filter(d => d.value > 0);

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-emerald-700 via-teal-700 to-cyan-700 rounded-2xl p-6 text-white relative overflow-hidden">
        <div className="absolute right-0 top-0 w-72 h-72 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/3" />
        <div className="absolute left-0 bottom-0 w-56 h-56 bg-emerald-400/10 rounded-full translate-y-1/2 -translate-x-1/3" />
        <div className="relative z-10">
          <h2 className="text-2xl font-bold">Welcome back, {user.firstName}! 👋</h2>
          <p className="text-emerald-100 mt-1">Here's your teaching overview for today</p>
          <div className="flex flex-wrap gap-4 mt-5">
            <div className="bg-white/15 backdrop-blur-sm rounded-xl px-5 py-3 border border-white/10">
              <p className="text-xs text-emerald-200">Today's Classes</p>
              <p className="text-2xl font-bold">{todaySchedule.length}</p>
            </div>
            <div className="bg-white/15 backdrop-blur-sm rounded-xl px-5 py-3 border border-white/10">
              <p className="text-xs text-emerald-200">My Subjects</p>
              <p className="text-2xl font-bold">{mySubjects.length}</p>
            </div>
            <div className="bg-white/15 backdrop-blur-sm rounded-xl px-5 py-3 border border-white/10">
              <p className="text-xs text-emerald-200">My Groups</p>
              <p className="text-2xl font-bold">{myGroups.length}</p>
            </div>
            <div className="bg-white/15 backdrop-blur-sm rounded-xl px-5 py-3 border border-white/10">
              <p className="text-xs text-emerald-200">Students</p>
              <p className="text-2xl font-bold">{myStudents.length}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="My Subjects" value={mySubjects.length} change="Active" changeType="neutral" icon={<BookOpen size={20} />} color="blue" />
        <StatCard title="My Groups" value={myGroups.length} change="Enrolled" changeType="neutral" icon={<Users size={20} />} color="green" />
        <StatCard title="Weekly Classes" value={mySchedules.length} change="Hours" changeType="neutral" icon={<Calendar size={20} />} color="purple" />
        <StatCard title="Avg Grade" value={avgGrade} change="Overall" changeType="positive" icon={<TrendingUp size={20} />} color="orange" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Today's Schedule */}
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Clock size={18} className="text-emerald-600" />
              <h3 className="font-semibold text-slate-900">Today's Schedule</h3>
            </div>
            <span className="text-xs text-slate-400">{todaySchedule.length} classes</span>
          </div>
          {todaySchedule.length === 0 ? (
            <div className="text-center py-10">
              <Calendar size={48} className="text-slate-200 mx-auto mb-3" />
              <p className="text-sm text-slate-400">No classes today</p>
              <p className="text-xs text-slate-300 mt-1">Enjoy your day off!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {todaySchedule.map(sch => {
                const sub = subjects.find(s => s.id === sch.subjectId);
                const grp = groups.find(g => g.id === sch.groupId);
                return (
                  <div key={sch.id} className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100 hover:border-emerald-200 transition-colors">
                    <div className="text-center min-w-[60px]">
                      <p className="text-xs font-bold text-emerald-600">{sch.startTime}</p>
                      <p className="text-[10px] text-slate-400">{sch.endTime}</p>
                    </div>
                    <div className="border-l-2 border-emerald-400 pl-3 flex-1">
                      <p className="text-sm font-semibold text-slate-900">{sub?.name}</p>
                      <p className="text-xs text-slate-500">{grp?.name} · Room {sch.room}</p>
                      <div className="flex items-center gap-2 mt-1.5">
                        <span className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                          sch.type === 'lecture' ? 'bg-blue-100 text-blue-700' :
                          sch.type === 'lab' ? 'bg-purple-100 text-purple-700' :
                          'bg-amber-100 text-amber-700'
                        }`}>{sch.type}</span>
                        <span className="text-[10px] text-slate-400">{sub?.credits} credits</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Subject Performance Radar */}
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h3 className="font-semibold text-slate-900 mb-4">Subject Performance</h3>
          {subjectPerformance.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <RadarChart data={subjectPerformance}>
                <PolarGrid stroke="#e2e8f0" />
                <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11, fill: '#64748b' }} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 10, fill: '#94a3b8' }} />
                <Radar name="Average" dataKey="average" stroke="#10b981" fill="#10b981" fillOpacity={0.15} strokeWidth={2} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0' }} />
              </RadarChart>
            </ResponsiveContainer>
          ) : (
            <div className="text-center py-16">
              <BookOpen size={40} className="text-slate-200 mx-auto mb-2" />
              <p className="text-sm text-slate-400">No grade data yet</p>
            </div>
          )}
        </div>

        {/* Grade by Assessment Type */}
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h3 className="font-semibold text-slate-900 mb-4">Average by Type</h3>
          {gradeByType.some(g => g.average > 0) ? (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={gradeByType} layout="vertical" barSize={24}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis dataKey="type" type="category" width={70} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0' }} />
                <Bar dataKey="average" fill="#10b981" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="text-center py-16">
              <TrendingUp size={40} className="text-slate-200 mx-auto mb-2" />
              <p className="text-sm text-slate-400">No grade data yet</p>
            </div>
          )}
        </div>
      </div>

      {/* Assignment Tracking */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Assignment Progress */}
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <FileText size={18} className="text-blue-600" />
              <h3 className="font-semibold text-slate-900">Assignment Submissions</h3>
            </div>
          </div>
          {assignmentStats.length > 0 ? (
            <div className="space-y-4">
              {assignmentStats.map(asgn => (
                <div key={asgn.name}>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-sm text-slate-700 font-medium">{asgn.name}</span>
                    <span className="text-xs text-slate-500">{asgn.submitted}/{asgn.total} submitted</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-emerald-500 rounded-full transition-all"
                        style={{ width: `${asgn.total > 0 ? (asgn.submitted / asgn.total) * 100 : 0}%` }}
                      />
                    </div>
                    <span className="text-xs font-semibold text-slate-600 w-8 text-right">
                      {asgn.total > 0 ? Math.round((asgn.submitted / asgn.total) * 100) : 0}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-10">
              <FileText size={40} className="text-slate-200 mx-auto mb-2" />
              <p className="text-sm text-slate-400">No assignments created yet</p>
            </div>
          )}
        </div>

        {/* Submission Status Pie */}
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h3 className="font-semibold text-slate-900 mb-4">Submission Status</h3>
          {submissionPieData.length > 0 ? (
            <div className="flex items-center gap-6">
              <ResponsiveContainer width="50%" height={200}>
                <PieChart>
                  <Pie
                    data={submissionPieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {submissionPieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0' }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-3 flex-1">
                {submissionPieData.map(item => (
                  <div key={item.name} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                      <span className="text-sm text-slate-600">{item.name}</span>
                    </div>
                    <span className="text-sm font-semibold text-slate-900">{item.value}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="text-center py-10">
              <FileText size={40} className="text-slate-200 mx-auto mb-2" />
              <p className="text-sm text-slate-400">No submission data yet</p>
            </div>
          )}
        </div>
      </div>

      {/* Student Progress & Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Student Progress */}
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <GraduationCap size={18} className="text-purple-600" />
              <h3 className="font-semibold text-slate-900">Student Progress</h3>
            </div>
            <span className="text-xs text-slate-400">{myStudents.length} students</span>
          </div>
          {myStudents.length > 0 ? (
            <div className="space-y-3 max-h-[320px] overflow-y-auto pr-1">
              {myStudents.slice(0, 8).map(student => {
                const studentGrades = myGrades.filter(g => g.studentId === student.id);
                const avg = studentGrades.length ? studentGrades.reduce((s, g) => s + g.value, 0) / studentGrades.length : 0;
                const pct = Math.min(100, avg);
                return (
                  <div key={student.id} className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-[10px] font-semibold flex-shrink-0">
                      {student.firstName[0]}{student.lastName[0]}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-medium text-slate-700 truncate">{student.firstName} {student.lastName}</span>
                        <span className={`text-xs font-bold ${pct >= 85 ? 'text-emerald-600' : pct >= 70 ? 'text-blue-600' : 'text-amber-600'}`}>
                          {avg.toFixed(1)}%
                        </span>
                      </div>
                      <ProgressBar value={avg} max={100} size="sm" color={pct >= 85 ? 'green' : pct >= 70 ? 'blue' : 'amber'} />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-10">
              <Users size={40} className="text-slate-200 mx-auto mb-2" />
              <p className="text-sm text-slate-400">No students in your groups</p>
            </div>
          )}
        </div>

        {/* Recent Activity */}
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h3 className="font-semibold text-slate-900 mb-4">Recent Activity</h3>
          {recentActivities.length > 0 ? (
            <ActivityFeed activities={recentActivities} />
          ) : (
            <div className="text-center py-10">
              <Clock size={40} className="text-slate-200 mx-auto mb-2" />
              <p className="text-sm text-slate-400">No recent activity</p>
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'My Groups', icon: <Users size={20} />, color: 'bg-emerald-50 text-emerald-700 border-emerald-200', desc: `${myGroups.length} groups` },
          { label: 'Assignments', icon: <FileText size={20} />, color: 'bg-blue-50 text-blue-700 border-blue-200', desc: `${myAssignments.length} tasks` },
          { label: 'Attendance', icon: <Clock size={20} />, color: 'bg-amber-50 text-amber-700 border-amber-200', desc: 'Mark attendance' },
          { label: 'Submissions', icon: <GraduationCap size={20} />, color: 'bg-purple-50 text-purple-700 border-purple-200', desc: `${mySubmissions.filter(s => s.status === 'submitted').length} to grade` },
        ].map(action => (
          <button
            key={action.label}
            className={`flex items-center gap-3 p-4 rounded-xl border ${action.color} hover:shadow-md transition-all text-left group`}
          >
            <div className="w-10 h-10 rounded-lg bg-white/60 flex items-center justify-center flex-shrink-0">
              {action.icon}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold">{action.label}</p>
              <p className="text-xs opacity-70">{action.desc}</p>
            </div>
            <ArrowUpRight size={16} className="opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
          </button>
        ))}
      </div>
    </div>
  );
}
