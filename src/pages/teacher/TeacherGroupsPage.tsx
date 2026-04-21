import { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { getTeacherGroups, getGroupStudents } from '../../store';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import { Users, ChevronDown, ChevronUp, GraduationCap, Mail, Phone, BookOpen, Calendar } from 'lucide-react';

export default function TeacherGroupsPage() {
  const { user } = useAuth();
  const { subjects, schedules } = useData();
  const [expandedGroup, setExpandedGroup] = useState<string | null>(null);
  const [selectedStudent, setSelectedStudent] = useState<any>(null);

  if (!user) return null;

  const myGroups = getTeacherGroups(user.id);

  const getGroupSubjects = (groupId: string) => {
    const groupSchedules = schedules.filter(s => s.groupId === groupId && s.teacherId === user.id);
    const subjectIds = [...new Set(groupSchedules.map(s => s.subjectId))];
    return subjects.filter(s => subjectIds.includes(s.id));
  };

  const getGroupScheduleCount = (groupId: string) => {
    return schedules.filter(s => s.groupId === groupId && s.teacherId === user.id).length;
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
          <Users size={20} />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-slate-900">My Groups</h2>
          <p className="text-xs text-slate-500">{myGroups.length} groups assigned to you</p>
        </div>
      </div>

      {myGroups.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <Users size={48} className="text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500 font-medium">No groups assigned</p>
          <p className="text-sm text-slate-400 mt-1">Contact admin to be assigned to a group</p>
        </div>
      ) : (
        <div className="space-y-4">
          {myGroups.map(group => {
            const students = getGroupStudents(group.id);
            const groupSubjects = getGroupSubjects(group.id);
            const scheduleCount = getGroupScheduleCount(group.id);
            const isExpanded = expandedGroup === group.id;

            return (
              <div key={group.id} className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                {/* Group Header */}
                <button
                  onClick={() => setExpandedGroup(isExpanded ? null : group.id)}
                  className="w-full flex items-center justify-between p-5 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
                      <GraduationCap size={24} />
                    </div>
                    <div className="text-left">
                      <h3 className="font-semibold text-slate-900 text-lg">{group.name}</h3>
                      <div className="flex items-center gap-3 mt-1">
                        <Badge variant="neutral">Year {group.courseYear}</Badge>
                        <Badge variant="info">{group.department}</Badge>
                        <span className="text-xs text-slate-500">{students.length} students</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="hidden sm:flex items-center gap-4 text-xs text-slate-500">
                      <div className="flex items-center gap-1.5">
                        <BookOpen size={14} className="text-emerald-500" />
                        <span>{groupSubjects.length} subjects</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Calendar size={14} className="text-blue-500" />
                        <span>{scheduleCount} classes/week</span>
                      </div>
                    </div>
                    {isExpanded ? (
                      <ChevronUp size={20} className="text-slate-400" />
                    ) : (
                      <ChevronDown size={20} className="text-slate-400" />
                    )}
                  </div>
                </button>

                {/* Expanded Content */}
                {isExpanded && (
                  <div className="border-t border-slate-100">
                    {/* Subjects taught */}
                    {groupSubjects.length > 0 && (
                      <div className="px-5 py-3 bg-slate-50/50 border-b border-slate-100">
                        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Your Subjects</p>
                        <div className="flex flex-wrap gap-2">
                          {groupSubjects.map(sub => (
                            <span key={sub.id} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700">
                              <BookOpen size={12} className="text-emerald-500" />
                              {sub.code} — {sub.name}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Students Table */}
                    <div className="px-5 py-4">
                      <div className="flex items-center justify-between mb-3">
                        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                          Students ({students.length})
                        </p>
                      </div>
                      {students.length === 0 ? (
                        <p className="text-sm text-slate-400 py-4">No students in this group</p>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full">
                            <thead>
                              <tr className="border-b border-slate-100">
                                <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider py-2 pr-4">Student</th>
                                <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider py-2 pr-4">ID</th>
                                <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider py-2 pr-4">Email</th>
                                <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider py-2 pr-4">Phone</th>
                                <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider py-2 pr-4">GPA</th>
                                <th className="text-right text-xs font-semibold text-slate-500 uppercase tracking-wider py-2">Actions</th>
                              </tr>
                            </thead>
                            <tbody>
                              {students.map(student => (
                                <tr key={student.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                                  <td className="py-3 pr-4">
                                    <div className="flex items-center gap-3">
                                      <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xs font-semibold">
                                        {student.firstName[0]}{student.lastName[0]}
                                      </div>
                                      <div>
                                        <p className="text-sm font-medium text-slate-900">{student.firstName} {student.lastName}</p>
                                      </div>
                                    </div>
                                  </td>
                                  <td className="py-3 pr-4 text-xs text-slate-500 font-mono">{student.studentId}</td>
                                  <td className="py-3 pr-4">
                                    <div className="flex items-center gap-1.5 text-xs text-slate-500">
                                      <Mail size={12} />
                                      {student.email}
                                    </div>
                                  </td>
                                  <td className="py-3 pr-4">
                                    <div className="flex items-center gap-1.5 text-xs text-slate-500">
                                      <Phone size={12} />
                                      {student.phone || '—'}
                                    </div>
                                  </td>
                                  <td className="py-3 pr-4">
                                    <span className={`text-xs font-bold ${student.gpa >= 3.5 ? 'text-emerald-600' : student.gpa >= 3.0 ? 'text-blue-600' : 'text-amber-600'}`}>
                                      {student.gpa.toFixed(2)}
                                    </span>
                                  </td>
                                  <td className="py-3 text-right">
                                    <button
                                      onClick={() => setSelectedStudent(student)}
                                      className="text-xs text-emerald-600 hover:text-emerald-700 font-medium"
                                    >
                                      View Profile
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Student Profile Modal */}
      <Modal isOpen={!!selectedStudent} onClose={() => setSelectedStudent(null)} title="Student Profile" size="md">
        {selectedStudent && (
          <div className="space-y-5">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xl font-bold">
                {selectedStudent.firstName[0]}{selectedStudent.lastName[0]}
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">{selectedStudent.firstName} {selectedStudent.lastName}</h3>
                <p className="text-sm text-slate-500">{selectedStudent.studentId}</p>
                <span className="mt-1 inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-slate-100 text-slate-700">{selectedStudent.email}</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                <p className="text-xs text-slate-500 mb-1">Phone</p>
                <p className="text-sm font-medium text-slate-900">{selectedStudent.phone || '—'}</p>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                <p className="text-xs text-slate-500 mb-1">Course Year</p>
                <p className="text-sm font-medium text-slate-900">Year {selectedStudent.courseYear}</p>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                <p className="text-xs text-slate-500 mb-1">GPA</p>
                <p className={`text-sm font-bold ${selectedStudent.gpa >= 3.5 ? 'text-emerald-600' : selectedStudent.gpa >= 3.0 ? 'text-blue-600' : 'text-amber-600'}`}>
                  {selectedStudent.gpa.toFixed(2)}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                <p className="text-xs text-slate-500 mb-1">Enrolled</p>
                <p className="text-sm font-medium text-slate-900">{new Date(selectedStudent.enrollmentDate).toLocaleDateString()}</p>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
