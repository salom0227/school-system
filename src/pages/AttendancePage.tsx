import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';
import { getTeacherGroups, getGroupStudents } from '../store';
import DataTable from '../components/ui/DataTable';
import Badge from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import { Attendance } from '../types';
import { UserCheck, CheckCircle, XCircle, Clock, AlertCircle, Save } from 'lucide-react';

export default function AttendancePage() {
  const { user } = useAuth();
  const { attendance, students, schedules, subjects, groups, createAttendance, updateAttendance, refresh } = useData();

  // Teacher marking state
  const [markingGroup, setMarkingGroup] = useState<string>('');
  const [markingDate, setMarkingDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [markingSchedule, setMarkingSchedule] = useState<string>('');
  const [studentStatuses, setStudentStatuses] = useState<Record<string, string>>({});
  const [showMarkingModal, setShowMarkingModal] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  if (!user) return null;

  const isTeacher = user.role === 'teacher';
  const isAdmin = user.role === 'admin';

  // Get filtered attendance based on role
  let filteredAttendance = attendance;
  if (user.role === 'student') {
    filteredAttendance = attendance.filter(a => a.studentId === user.id);
  } else if (user.role === 'teacher') {
    const teacherSchedules = schedules.filter(s => s.teacherId === user.id);
    const teacherScheduleIds = teacherSchedules.map(s => s.id);
    filteredAttendance = attendance.filter(a => teacherScheduleIds.includes(a.scheduleId));
  }

  const statusVariant = (status: string) => {
    switch (status) {
      case 'present': return 'success';
      case 'absent': return 'danger';
      case 'late': return 'warning';
      case 'excused': return 'info';
      default: return 'neutral';
    }
  };

  // Teacher: get their groups and schedules
  const teacherGroups = isTeacher ? getTeacherGroups(user.id) : groups;
  const teacherSchedules = isTeacher ? schedules.filter(s => s.teacherId === user.id) : schedules;

  // Get schedules for selected group
  const availableSchedules = markingGroup
    ? teacherSchedules.filter(s => s.groupId === markingGroup)
    : [];

  // Get students for selected group
  const groupStudents = markingGroup ? getGroupStudents(markingGroup) : [];

  // Initialize statuses when opening modal
  const openMarkingModal = () => {
    if (!markingGroup || !markingSchedule) return;
    const existingRecords = attendance.filter(
      a => a.scheduleId === markingSchedule && a.date === markingDate
    );
    const statuses: Record<string, string> = {};
    groupStudents.forEach(student => {
      const existing = existingRecords.find(a => a.studentId === student.id);
      statuses[student.id] = existing ? existing.status : 'present';
    });
    setStudentStatuses(statuses);
    setShowMarkingModal(true);
    setSaveSuccess(false);
  };

  const handleSaveAttendance = () => {
    if (!markingSchedule || !markingDate) return;

    // Update or create attendance records for each student

    // Create new attendance records
    Object.entries(studentStatuses).forEach(([studentId, status]) => {
      const existing = attendance.find(
        a => a.studentId === studentId && a.scheduleId === markingSchedule && a.date === markingDate
      );
      if (existing) {
        updateAttendance(existing.id, { status: status as Attendance['status'] });
      } else {
        createAttendance({
          id: `att-${Date.now()}-${studentId}`,
          studentId,
          scheduleId: markingSchedule,
          date: markingDate,
          status: status as Attendance['status'],
        });
      }
    });

    setSaveSuccess(true);
    setTimeout(() => {
      setShowMarkingModal(false);
      setSaveSuccess(false);
      refresh();
    }, 1200);
  };

  const columns = [
    {
      key: 'studentId',
      label: 'Student',
      render: (a: Attendance) => {
        const student = students.find(s => s.id === a.studentId);
        if (!student) return '—';
        return (
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center text-[10px] font-semibold">
              {student.firstName[0]}{student.lastName[0]}
            </div>
            <span className="text-sm font-medium">{student.firstName} {student.lastName}</span>
          </div>
        );
      },
    },
    {
      key: 'scheduleId',
      label: 'Subject',
      render: (a: Attendance) => {
        const sch = schedules.find(s => s.id === a.scheduleId);
        const sub = sch ? subjects.find(s => s.id === sch.subjectId) : null;
        return <span className="text-sm">{sub?.name || '—'}</span>;
      },
    },
    {
      key: 'group',
      label: 'Group',
      render: (a: Attendance) => {
        const sch = schedules.find(s => s.id === a.scheduleId);
        const grp = sch ? groups.find(g => g.id === sch.groupId) : null;
        return grp ? <Badge variant="neutral">{grp.name}</Badge> : <span>—</span>;
      },
    },
    {
      key: 'date',
      label: 'Date',
      sortable: true,
      render: (a: Attendance) => <span className="text-xs text-slate-500">{new Date(a.date).toLocaleDateString()}</span>,
    },
    {
      key: 'status',
      label: 'Status',
      render: (a: Attendance) => <Badge variant={statusVariant(a.status) as any}>{a.status}</Badge>,
    },
  ];

  // Stats
  const totalPresent = filteredAttendance.filter(a => a.status === 'present').length;
  const totalLate = filteredAttendance.filter(a => a.status === 'late').length;
  const totalAbsent = filteredAttendance.filter(a => a.status === 'absent').length;
  const totalExcused = filteredAttendance.filter(a => a.status === 'excused').length;

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 text-center">
          <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-2 text-lg font-bold">{totalPresent}</div>
          <p className="text-xs text-slate-500 font-medium">Present</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 text-center">
          <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mx-auto mb-2 text-lg font-bold">{totalLate}</div>
          <p className="text-xs text-slate-500 font-medium">Late</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 text-center">
          <div className="w-10 h-10 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-2 text-lg font-bold">{totalAbsent}</div>
          <p className="text-xs text-slate-500 font-medium">Absent</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 text-center">
          <div className="w-10 h-10 rounded-full bg-cyan-100 text-cyan-600 flex items-center justify-center mx-auto mb-2 text-lg font-bold">{totalExcused}</div>
          <p className="text-xs text-slate-500 font-medium">Excused</p>
        </div>
      </div>

      {/* Teacher: Mark Attendance Panel */}
      {(isTeacher || isAdmin) && (
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
              <UserCheck size={20} />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900">Mark Attendance</h3>
              <p className="text-xs text-slate-500">Record attendance for your classes</p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">Group</label>
              <select
                value={markingGroup}
                onChange={e => { setMarkingGroup(e.target.value); setMarkingSchedule(''); }}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="">Select group</option>
                {teacherGroups.map(g => (
                  <option key={g.id} value={g.id}>{g.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">Class / Schedule</label>
              <select
                value={markingSchedule}
                onChange={e => setMarkingSchedule(e.target.value)}
                disabled={!markingGroup}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:bg-slate-100 disabled:text-slate-400"
              >
                <option value="">Select class</option>
                {availableSchedules.map(s => {
                  const sub = subjects.find(subj => subj.id === s.subjectId);
                  return (
                    <option key={s.id} value={s.id}>
                      {sub?.name || 'Unknown'} · {s.startTime}-{s.endTime} · {s.type}
                    </option>
                  );
                })}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">Date</label>
              <input
                type="date"
                value={markingDate}
                onChange={e => setMarkingDate(e.target.value)}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>
          <div className="mt-4">
            <button
              onClick={openMarkingModal}
              disabled={!markingGroup || !markingSchedule}
              className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors shadow-md shadow-emerald-600/25"
            >
              <UserCheck size={16} />
              Start Marking
            </button>
          </div>
        </div>
      )}

      <DataTable
        columns={columns}
        data={filteredAttendance}
        title={`Attendance Records (${filteredAttendance.length})`}
        searchKeys={['date', 'status']}
      />

      {/* Marking Modal */}
      <Modal isOpen={showMarkingModal} onClose={() => setShowMarkingModal(false)} title={`Mark Attendance · ${markingDate}`} size="lg">
        <div className="space-y-4">
          {saveSuccess ? (
            <div className="text-center py-8">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-3">
                <CheckCircle size={32} />
              </div>
              <p className="text-lg font-semibold text-slate-900">Attendance Saved!</p>
              <p className="text-sm text-slate-500">Records have been updated successfully</p>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-4 text-xs text-slate-500 mb-2">
                <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-emerald-500" /> Present</div>
                <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-red-500" /> Absent</div>
                <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-amber-500" /> Late</div>
                <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-blue-500" /> Excused</div>
              </div>

              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200">
                      <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider py-3 px-4">Student</th>
                      <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider py-3 px-4">Student ID</th>
                      <th className="text-center text-xs font-semibold text-slate-500 uppercase tracking-wider py-3 px-4">Present</th>
                      <th className="text-center text-xs font-semibold text-slate-500 uppercase tracking-wider py-3 px-4">Absent</th>
                      <th className="text-center text-xs font-semibold text-slate-500 uppercase tracking-wider py-3 px-4">Late</th>
                      <th className="text-center text-xs font-semibold text-slate-500 uppercase tracking-wider py-3 px-4">Excused</th>
                    </tr>
                  </thead>
                  <tbody>
                    {groupStudents.map(student => {
                      const currentStatus = studentStatuses[student.id] || 'present';
                      return (
                        <tr key={student.id} className="border-b border-slate-100 hover:bg-slate-50/50">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xs font-semibold">
                                {student.firstName[0]}{student.lastName[0]}
                              </div>
                              <span className="text-sm font-medium text-slate-900">{student.firstName} {student.lastName}</span>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-500 font-mono">{student.studentId}</td>
                          <td className="py-3 px-4 text-center">
                            <button
                              onClick={() => setStudentStatuses({ ...studentStatuses, [student.id]: 'present' })}
                              className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${currentStatus === 'present' ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-400 hover:bg-emerald-100 hover:text-emerald-600'}`}
                            >
                              <CheckCircle size={16} />
                            </button>
                          </td>
                          <td className="py-3 px-4 text-center">
                            <button
                              onClick={() => setStudentStatuses({ ...studentStatuses, [student.id]: 'absent' })}
                              className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${currentStatus === 'absent' ? 'bg-red-500 text-white' : 'bg-slate-100 text-slate-400 hover:bg-red-100 hover:text-red-600'}`}
                            >
                              <XCircle size={16} />
                            </button>
                          </td>
                          <td className="py-3 px-4 text-center">
                            <button
                              onClick={() => setStudentStatuses({ ...studentStatuses, [student.id]: 'late' })}
                              className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${currentStatus === 'late' ? 'bg-amber-500 text-white' : 'bg-slate-100 text-slate-400 hover:bg-amber-100 hover:text-amber-600'}`}
                            >
                              <Clock size={16} />
                            </button>
                          </td>
                          <td className="py-3 px-4 text-center">
                            <button
                              onClick={() => setStudentStatuses({ ...studentStatuses, [student.id]: 'excused' })}
                              className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${currentStatus === 'excused' ? 'bg-blue-500 text-white' : 'bg-slate-100 text-slate-400 hover:bg-blue-100 hover:text-blue-600'}`}
                            >
                              <AlertCircle size={16} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-between pt-2">
                <div className="text-xs text-slate-500">
                  <span className="font-medium">{Object.values(studentStatuses).filter(s => s === 'present').length}</span> present · 
                  <span className="font-medium"> {Object.values(studentStatuses).filter(s => s === 'absent').length}</span> absent · 
                  <span className="font-medium"> {Object.values(studentStatuses).filter(s => s === 'late').length}</span> late · 
                  <span className="font-medium"> {Object.values(studentStatuses).filter(s => s === 'excused').length}</span> excused
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={() => setShowMarkingModal(false)}
                    className="px-4 py-2.5 border border-slate-300 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSaveAttendance}
                    className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700 shadow-md shadow-emerald-600/25 transition-colors"
                  >
                    <Save size={16} />
                    Save Attendance
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </Modal>
    </div>
  );
}
