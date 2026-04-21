import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { BookOpen, Calendar, TrendingUp, Clock, Award, Target, FileText, CheckCircle, AlertTriangle, ArrowUpRight, Flame, Users } from 'lucide-react';
import StatCard from '../../components/ui/StatCard';
import ActivityFeed from '../../components/ui/ActivityFeed';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Cell } from 'recharts';

export default function StudentDashboard() {
  const { user } = useAuth();
  const { students, groups, subjects, schedules, grades, attendance, assignments, submissions, teachers } = useData();

  if (!user) return null;

  const studentData = students.find(s => s.id === user.id);
  const myGroup = studentData ? groups.find(g => g.id === studentData.groupId) : null;
  const mySchedules = myGroup ? schedules.filter(s => s.groupId === myGroup.id) : [];
  const myGrades = grades.filter(g => g.studentId === user.id);
  const myAttendance = attendance.filter(a => a.studentId === user.id);
  const presentCount = myAttendance.filter(a => a.status === 'present' || a.status === 'late').length;
  const attendanceRate = myAttendance.length ? ((presentCount / myAttendance.length) * 100).toFixed(1) : '0';
  const avgGrade = myGrades.length ? (myGrades.reduce((s, g) => s + g.value, 0) / myGrades.length).toFixed(1) : '0';

  const today = new Date().getDay();
  const todayNum = today === 0 ? 7 : today;
  const todaySchedule = mySchedules
    .filter(s => s.dayOfWeek === todayNum)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const gradeHistory = myGrades
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(g => {
      const sub = subjects.find(s => s.id === g.subjectId);
      return { date: new Date(g.date).toLocaleDateString('en', { month: 'short', day: 'numeric' }), grade: g.value, subject: sub?.code || '' };
    });

  const subjectGrades = subjects
    .filter(sub => myGrades.some(g => g.subjectId === sub.id))
    .map(sub => {
      const gradesForSub = myGrades.filter(g => g.subjectId === sub.id);
      const avg = gradesForSub.reduce((s, g) => s + g.value, 0) / gradesForSub.length;
      return { subject: sub.code, average: Math.round(avg), name: sub.name };
    });

  // My assignments
  const myAssignments = assignments.filter(a => a.groupId === studentData?.groupId);
  const mySubmissionsList = submissions.filter(s => s.studentId === user.id);

  // Upcoming deadlines
  const upcomingAssignments = myAssignments
    .filter(a => new Date(a.deadline) > new Date())
    .sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime())
    .slice(0, 3);

  // Group members
  const groupMembers = myGroup ? students.filter(s => s.groupId === myGroup.id && s.id !== user.id) : [];

  const recentActivities = [
    { id: '1', type: 'grade' as const, title: 'New grade received', description: `You scored ${myGrades[0]?.value || 92} on ${subjects.find(s => s.id === myGrades[0]?.subjectId)?.name || 'Data Structures'}`, time: '1 day ago', user: teachers.find(t => t.id === myGrades[0]?.teacherId)?.firstName || 'Teacher' },
    { id: '2', type: 'assignment' as const, title: 'Assignment due soon', description: `${upcomingAssignments[0]?.title || 'BST Implementation'} deadline approaching`, time: '2 days ago', user: 'System' },
    { id: '3', type: 'announcement' as const, title: 'New announcement', description: 'Spring Semester Registration is now open', time: '3 days ago', user: 'Admin' },
    { id: '4', type: 'submission' as const, title: 'Assignment submitted', description: `${mySubmissionsList[0]?.submittedAt ? 'Recent submission' : 'No recent submissions'}`, time: '5 days ago', user: 'You' },
  ];

  const getGradeColor = (value: number) => {
    if (value >= 90) return '#10b981';
    if (value >= 80) return '#3b82f6';
    if (value >= 70) return '#f59e0b';
    if (value >= 60) return '#f97316';
    return '#ef4444';
  };

  const getGradeLetter = (value: number) => {
    if (value >= 90) return 'A';
    if (value >= 80) return 'B';
    if (value >= 70) return 'C';
    if (value >= 60) return 'D';
    return 'F';
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-violet-700 rounded-2xl p-6 text-white relative overflow-hidden">
        <div className="absolute right-0 top-0 w-72 h-72 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/3" />
        <div className="absolute left-0 bottom-0 w-56 h-56 bg-blue-400/10 rounded-full translate-y-1/2 -translate-x-1/3" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold">Hi, {user.firstName}! 🎓</h2>
            <p className="text-blue-100 mt-1">Keep up the great work! Here's your academic overview</p>
          </div>
          {studentData && (
            <div className="flex items-center gap-2 bg-white/15 backdrop-blur-sm rounded-xl px-4 py-2 border border-white/10">
              <Flame size={18} className="text-amber-300" />
              <div>
                <p className="text-xs text-blue-200">Streak</p>
                <p className="text-lg font-bold">12 days</p>
              </div>
            </div>
          )}
        </div>
        <div className="relative z-10 flex flex-wrap gap-3 mt-5">
          {myGroup && (
            <div className="bg-white/15 backdrop-blur-sm rounded-xl px-4 py-2.5 border border-white/10">
              <p className="text-[10px] text-blue-200 uppercase tracking-wider">Group</p>
              <p className="text-lg font-bold">{myGroup.name}</p>
            </div>
          )}
          {studentData && (
            <div className="bg-white/15 backdrop-blur-sm rounded-xl px-4 py-2.5 border border-white/10">
              <p className="text-[10px] text-blue-200 uppercase tracking-wider">GPA</p>
              <p className="text-lg font-bold">{studentData.gpa}</p>
            </div>
          )}
          {studentData && (
            <div className="bg-white/15 backdrop-blur-sm rounded-xl px-4 py-2.5 border border-white/10">
              <p className="text-[10px] text-blue-200 uppercase tracking-wider">Year</p>
              <p className="text-lg font-bold">{studentData.courseYear}</p>
            </div>
          )}
          <div className="bg-white/15 backdrop-blur-sm rounded-xl px-4 py-2.5 border border-white/10">
            <p className="text-[10px] text-blue-200 uppercase tracking-wider">Credits</p>
            <p className="text-lg font-bold">{subjects.filter(s => myGrades.some(g => g.subjectId === s.id)).reduce((s, sub) => s + sub.credits, 0)}</p>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="My Subjects" value={subjectGrades.length} change="Enrolled" changeType="neutral" icon={<BookOpen size={20} />} color="blue" />
        <StatCard title="Average Grade" value={avgGrade} change="Overall" changeType="positive" icon={<TrendingUp size={20} />} color="green" />
        <StatCard title="Attendance" value={`${attendanceRate}%`} change="This month" changeType="positive" icon={<Target size={20} />} color="purple" />
        <StatCard title="Today's Classes" value={todaySchedule.length} change="Scheduled" changeType="neutral" icon={<Calendar size={20} />} color="orange" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Today's Schedule */}
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Clock size={18} className="text-blue-600" />
              <h3 className="font-semibold text-slate-900">Today's Schedule</h3>
            </div>
          </div>
          {todaySchedule.length === 0 ? (
            <div className="text-center py-10">
              <Calendar size={48} className="text-slate-200 mx-auto mb-3" />
              <p className="text-sm text-slate-400">No classes today! 🎉</p>
              <p className="text-xs text-slate-300 mt-1">Use this time to study or relax</p>
            </div>
          ) : (
            <div className="space-y-3">
              {todaySchedule.map(sch => {
                const sub = subjects.find(s => s.id === sch.subjectId);
                return (
                  <div key={sch.id} className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100 hover:border-blue-200 transition-colors">
                    <div className="text-center min-w-[60px]">
                      <p className="text-xs font-bold text-blue-600">{sch.startTime}</p>
                      <p className="text-[10px] text-slate-400">{sch.endTime}</p>
                    </div>
                    <div className="border-l-2 border-blue-400 pl-3 flex-1">
                      <p className="text-sm font-semibold text-slate-900">{sub?.name}</p>
                      <p className="text-xs text-slate-500">Room {sch.room}</p>
                      <div className="flex items-center gap-2 mt-1.5">
                        <span className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                          sch.type === 'lecture' ? 'bg-blue-100 text-blue-700' :
                          sch.type === 'lab' ? 'bg-purple-100 text-purple-700' :
                          'bg-amber-100 text-amber-700'
                        }`}>{sch.type}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Grade Trend */}
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h3 className="font-semibold text-slate-900 mb-4">Grade Trend</h3>
          {gradeHistory.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={gradeHistory}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0' }} />
                <Line type="monotone" dataKey="grade" stroke="#3b82f6" strokeWidth={2.5} dot={{ fill: '#3b82f6', r: 4 }} activeDot={{ r: 6, fill: '#3b82f6' }} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-64 text-slate-400 text-sm">No grades yet</div>
          )}
        </div>

        {/* Subject Averages */}
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h3 className="font-semibold text-slate-900 mb-4">Subject Performance</h3>
          {subjectGrades.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={subjectGrades} barSize={28}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="subject" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0' }} />
                <Bar dataKey="average" radius={[6, 6, 0, 0]}>
                  {subjectGrades.map((entry, idx) => (
                    <Cell key={idx} fill={getGradeColor(entry.average)} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-64 text-slate-400 text-sm">No grades yet</div>
          )}
        </div>
      </div>

      {/* Upcoming Assignments & Recent Grades */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upcoming Deadlines */}
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <FileText size={18} className="text-amber-600" />
              <h3 className="font-semibold text-slate-900">Upcoming Deadlines</h3>
            </div>
            <span className="text-xs text-slate-400">{upcomingAssignments.length} pending</span>
          </div>
          <div className="space-y-3">
            {upcomingAssignments.map(asgn => {
              const sub = subjects.find(s => s.id === asgn.subjectId);
              const submission = mySubmissionsList.find(s => s.assignmentId === asgn.id);
              const daysLeft = Math.ceil((new Date(asgn.deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
              const isUrgent = daysLeft <= 3;

              return (
                <div key={asgn.id} className={`p-4 rounded-xl border transition-colors ${
                  isUrgent ? 'bg-red-50 border-red-200' : 'bg-slate-50 border-slate-100'
                }`}>
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold text-slate-900">{asgn.title}</p>
                        {isUrgent && <AlertTriangle size={14} className="text-red-500 flex-shrink-0" />}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">{sub?.name}</p>
                      <div className="flex items-center gap-3 mt-2">
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                          isUrgent ? 'bg-red-100 text-red-600' : 'bg-blue-100 text-blue-600'
                        }`}>
                          {daysLeft} days left
                        </span>
                        <span className="text-xs text-slate-400">Max: {asgn.maxScore} pts</span>
                      </div>
                    </div>
                    <div className="text-right ml-3">
                      {submission ? (
                        <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-full ${
                          submission.status === 'graded' ? 'bg-emerald-100 text-emerald-700' :
                          submission.status === 'submitted' ? 'bg-blue-100 text-blue-700' :
                          'bg-amber-100 text-amber-700'
                        }`}>
                          <CheckCircle size={12} />
                          {submission.status}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-full bg-amber-100 text-amber-700">
                          Pending
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
            {upcomingAssignments.length === 0 && (
              <div className="text-center py-8">
                <CheckCircle size={40} className="text-emerald-300 mx-auto mb-2" />
                <p className="text-sm text-slate-400">All caught up! No pending assignments.</p>
              </div>
            )}
          </div>
        </div>

        {/* Recent Grades */}
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Award size={18} className="text-purple-600" />
              <h3 className="font-semibold text-slate-900">Recent Grades</h3>
            </div>
            <button className="text-xs text-slate-500 hover:text-slate-700 flex items-center gap-1">
              View All <ArrowUpRight size={12} />
            </button>
          </div>
          <div className="space-y-3">
            {myGrades.slice(-5).reverse().map(grade => {
              const sub = subjects.find(s => s.id === grade.subjectId);
              const pct = (grade.value / grade.maxValue) * 100;
              const color = getGradeColor(grade.value);
              const letter = getGradeLetter(grade.value);

              return (
                <div key={grade.id} className="p-4 rounded-xl bg-slate-50 border border-slate-100 hover:border-slate-200 transition-colors">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-slate-900">{sub?.name}</p>
                      <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-slate-200 text-slate-600 font-medium uppercase">{grade.type}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-lg font-bold" style={{ color }}>{grade.value}</span>
                      <span className="text-xs text-slate-400">/ {grade.maxValue}</span>
                      <span className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white" style={{ backgroundColor: color }}>
                        {letter}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-400">{new Date(grade.date).toLocaleDateString()}</span>
                    {grade.comment && <span className="text-xs text-slate-500 italic">"{grade.comment}"</span>}
                  </div>
                  <div className="mt-2.5 h-2 bg-slate-200 rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, backgroundColor: color }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Activity */}
        <ActivityFeed activities={recentActivities} title="Recent Activity" />

        {/* Attendance Summary */}
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex items-center gap-2 mb-4">
            <Target size={18} className="text-emerald-600" />
            <h3 className="font-semibold text-slate-900">Attendance Summary</h3>
          </div>
          <div className="space-y-4">
            <div className="text-center py-4">
              <div className="relative inline-flex items-center justify-center">
                <svg className="w-28 h-28 transform -rotate-90">
                  <circle cx="56" cy="56" r="48" stroke="#f1f5f9" strokeWidth="8" fill="none" />
                  <circle
                    cx="56" cy="56" r="48"
                    stroke="#10b981"
                    strokeWidth="8"
                    fill="none"
                    strokeDasharray={`${2 * Math.PI * 48}`}
                    strokeDashoffset={`${2 * Math.PI * 48 * (1 - parseFloat(attendanceRate) / 100)}`}
                    strokeLinecap="round"
                    className="transition-all duration-1000"
                  />
                </svg>
                <div className="absolute text-center">
                  <p className="text-2xl font-bold text-slate-900">{attendanceRate}%</p>
                  <p className="text-[10px] text-slate-400">Attendance</p>
                </div>
              </div>
            </div>

            {['present', 'absent', 'late', 'excused'].map(status => {
              const count = myAttendance.filter(a => a.status === status).length;
              const total = myAttendance.length || 1;
              const pct = (count / total) * 100;
              const colors: Record<string, string> = {
                present: 'bg-emerald-500',
                absent: 'bg-red-500',
                late: 'bg-amber-500',
                excused: 'bg-blue-500',
              };
              return (
                <div key={status}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm text-slate-600 capitalize">{status}</span>
                    <span className="text-sm font-medium text-slate-900">{count}</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className={`h-full ${colors[status]} rounded-full transition-all duration-500`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Group Members */}
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex items-center gap-2 mb-4">
            <Users size={18} className="text-blue-600" />
            <h3 className="font-semibold text-slate-900">Group Members</h3>
            <span className="text-xs text-slate-400 ml-auto">{groupMembers.length + 1} total</span>
          </div>
          <div className="space-y-3">
            {/* Current user first */}
            <div className="flex items-center gap-3 p-3 rounded-xl bg-blue-50 border border-blue-100">
              <div className="w-9 h-9 rounded-full bg-blue-500 text-white flex items-center justify-center text-xs font-semibold">
                {user.firstName[0]}{user.lastName[0]}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-900">{user.firstName} {user.lastName}</p>
                <p className="text-xs text-blue-600">You · {studentData?.studentId}</p>
              </div>
            </div>
            {groupMembers.map(member => (
              <div key={member.id} className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100">
                <div className="w-9 h-9 rounded-full bg-slate-200 text-slate-600 flex items-center justify-center text-xs font-semibold">
                  {member.firstName[0]}{member.lastName[0]}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-900">{member.firstName} {member.lastName}</p>
                  <p className="text-xs text-slate-500">{member.studentId} · GPA {member.gpa}</p>
                </div>
              </div>
            ))}
            {groupMembers.length === 0 && (
              <p className="text-sm text-slate-400 text-center py-4">No other members in your group</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
