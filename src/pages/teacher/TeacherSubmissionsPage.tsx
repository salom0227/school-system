import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { getTeacherAssignments } from '../../store';
import Modal from '../../components/ui/Modal';
import Badge from '../../components/ui/Badge';
import FilePreview from '../../components/ui/FilePreview';
import { Submission } from '../../types';
import { FileMetadata, getFileMetadataByReference } from '../../services/fileStorage';
import { FileText, CheckCircle, Search, Eye, Star, Paperclip } from 'lucide-react';

export default function TeacherSubmissionsPage() {
  const { user } = useAuth();
  const { assignments, submissions, students, subjects, updateSubmission, refresh } = useData();
  const [selectedAssignment, setSelectedAssignment] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [gradingSubmission, setGradingSubmission] = useState<Submission | null>(null);
  const [gradeForm, setGradeForm] = useState({ score: 0, feedback: '' });
  const [viewingSubmission, setViewingSubmission] = useState<Submission | null>(null);
  const [viewFiles, setViewFiles] = useState<FileMetadata[]>([]);

  // File metadata
  const [subFileMeta, setSubFileMeta] = useState<Record<string, FileMetadata[]>>({});

  if (!user) return null;

  const myAssignments = getTeacherAssignments(user.id);
  const myAssignmentIds = myAssignments.map(a => a.id);
  let mySubmissions = submissions.filter(s => myAssignmentIds.includes(s.assignmentId));

  // Load file meta for submissions
  useEffect(() => {
    const meta: Record<string, FileMetadata[]> = {};
    submissions.filter(s => myAssignmentIds.includes(s.assignmentId)).forEach(s => {
      const files = getFileMetadataByReference(s.id);
      if (files.length > 0) meta[s.id] = files;
    });
    setSubFileMeta(meta);
  }, [submissions]);

  // Filters
  if (selectedAssignment !== 'all') {
    mySubmissions = mySubmissions.filter(s => s.assignmentId === selectedAssignment);
  }
  if (statusFilter !== 'all') {
    mySubmissions = mySubmissions.filter(s => s.status === statusFilter);
  }
  if (searchQuery) {
    mySubmissions = mySubmissions.filter(s => {
      const student = students.find(st => st.id === s.studentId);
      const assignment = assignments.find(a => a.id === s.assignmentId);
      const query = searchQuery.toLowerCase();
      return (
        student?.firstName.toLowerCase().includes(query) ||
        student?.lastName.toLowerCase().includes(query) ||
        assignment?.title.toLowerCase().includes(query)
      );
    });
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'graded': return <Badge variant="success">Graded</Badge>;
      case 'submitted': return <Badge variant="info">Submitted</Badge>;
      case 'late': return <Badge variant="warning">Late</Badge>;
      default: return <Badge variant="neutral">Pending</Badge>;
    }
  };

  const openGradeModal = (sub: Submission) => {
    const assignment = assignments.find(a => a.id === sub.assignmentId);
    setGradingSubmission(sub);
    setGradeForm({
      score: sub.score ?? (assignment?.maxScore || 100),
      feedback: sub.feedback || '',
    });
  };

  const handleGrade = () => {
    if (!gradingSubmission) return;
    updateSubmission(gradingSubmission.id, {
      score: gradeForm.score,
      feedback: gradeForm.feedback,
      status: 'graded',
      gradedAt: new Date().toISOString(),
    });
    setGradingSubmission(null);
    refresh();
  };

  const openView = (sub: Submission) => {
    setViewingSubmission(sub);
    setViewFiles(getFileMetadataByReference(sub.id));
  };

  // Stats
  const totalSubmissions = mySubmissions.length;
  const gradedCount = mySubmissions.filter(s => s.status === 'graded').length;
  const submittedCount = mySubmissions.filter(s => s.status === 'submitted').length;
  const lateCount = mySubmissions.filter(s => s.status === 'late').length;
  const filesCount = Object.values(subFileMeta).reduce((sum, arr) => sum + arr.length, 0);

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
            <FileText size={20} />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Submissions</h2>
            <p className="text-xs text-slate-500">{totalSubmissions} submissions · {filesCount} files uploaded by students</p>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
        {[
          { label: 'Total', value: totalSubmissions, color: 'bg-indigo-100 text-indigo-600' },
          { label: 'Submitted', value: submittedCount, color: 'bg-blue-100 text-blue-600' },
          { label: 'Graded', value: gradedCount, color: 'bg-emerald-100 text-emerald-600' },
          { label: 'Late', value: lateCount, color: 'bg-amber-100 text-amber-600' },
          { label: 'Files', value: filesCount, color: 'bg-cyan-100 text-cyan-600' },
        ].map((stat, i) => (
          <div key={i} className="bg-white rounded-xl border border-slate-200 p-4 text-center">
            <div className={`w-10 h-10 rounded-full ${stat.color} flex items-center justify-center mx-auto mb-2 text-lg font-bold`}>{stat.value}</div>
            <p className="text-xs text-slate-500 font-medium">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search by student or assignment..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400"
            />
          </div>
          <select
            value={selectedAssignment}
            onChange={e => setSelectedAssignment(e.target.value)}
            className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400"
          >
            <option value="all">All Assignments</option>
            {myAssignments.map(a => <option key={a.id} value={a.id}>{a.title}</option>)}
          </select>
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400"
          >
            <option value="all">All Status</option>
            <option value="submitted">Submitted</option>
            <option value="graded">Graded</option>
            <option value="late">Late</option>
            <option value="pending">Pending</option>
          </select>
        </div>
      </div>

      {/* Submissions Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="text-left px-5 py-3.5 text-xs font-semibold text-slate-500 uppercase">Student</th>
                <th className="text-left px-5 py-3.5 text-xs font-semibold text-slate-500 uppercase">Assignment</th>
                <th className="text-left px-5 py-3.5 text-xs font-semibold text-slate-500 uppercase">Files</th>
                <th className="text-left px-5 py-3.5 text-xs font-semibold text-slate-500 uppercase">Status</th>
                <th className="text-left px-5 py-3.5 text-xs font-semibold text-slate-500 uppercase">Score</th>
                <th className="text-left px-5 py-3.5 text-xs font-semibold text-slate-500 uppercase">Submitted</th>
                <th className="text-right px-5 py-3.5 text-xs font-semibold text-slate-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {mySubmissions.map(sub => {
                const student = students.find(st => st.id === sub.studentId);
                const assignment = assignments.find(a => a.id === sub.assignmentId);
                const subject = assignment ? subjects.find(s => s.id === assignment.subjectId) : null;
                const files = subFileMeta[sub.id] || [];

                return (
                  <tr key={sub.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center text-xs font-bold">
                          {student?.firstName?.[0]}{student?.lastName?.[0]}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-slate-900">{student?.firstName} {student?.lastName}</p>
                          <p className="text-xs text-slate-500">{student?.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <p className="text-sm text-slate-900 font-medium line-clamp-1">{assignment?.title}</p>
                      <p className="text-xs text-slate-500">{subject?.code}</p>
                    </td>
                    <td className="px-5 py-4">
                      {files.length > 0 ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-600 text-xs font-medium">
                          <Paperclip size={11} /> {files.length} file{files.length > 1 ? 's' : ''}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">No files</span>
                      )}
                    </td>
                    <td className="px-5 py-4">{getStatusBadge(sub.status)}</td>
                    <td className="px-5 py-4">
                      {sub.score !== undefined ? (
                        <span className="text-sm font-semibold text-slate-900">{sub.score}/{assignment?.maxScore}</span>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <span className="text-xs text-slate-500">
                        {sub.submittedAt ? new Date(sub.submittedAt).toLocaleDateString('en', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => openView(sub)} className="p-2 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-indigo-600 transition-colors" title="View">
                          <Eye size={16} />
                        </button>
                        <button onClick={() => openGradeModal(sub)} className="p-2 rounded-lg hover:bg-emerald-50 text-slate-400 hover:text-emerald-600 transition-colors" title="Grade">
                          <Star size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {mySubmissions.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center py-16">
                    <FileText size={40} className="text-slate-300 mx-auto mb-3" />
                    <p className="text-slate-500 font-medium">No submissions found</p>
                    <p className="text-sm text-slate-400">Student submissions will appear here</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* View Submission Modal */}
      <Modal isOpen={!!viewingSubmission} onClose={() => setViewingSubmission(null)} title="Submission Details" size="lg">
        {viewingSubmission && (() => {
          const student = students.find(st => st.id === viewingSubmission.studentId);
          const assignment = assignments.find(a => a.id === viewingSubmission.assignmentId);
          const subject = assignment ? subjects.find(s => s.id === assignment.subjectId) : null;

          return (
            <div className="space-y-6">
              {/* Student Info */}
              <div className="flex items-center gap-4 bg-slate-50 rounded-xl p-4">
                <div className="w-12 h-12 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center text-sm font-bold">
                  {student?.firstName?.[0]}{student?.lastName?.[0]}
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">{student?.firstName} {student?.lastName}</p>
                  <p className="text-xs text-slate-500">{student?.email}</p>
                </div>
                <div className="ml-auto">{getStatusBadge(viewingSubmission.status)}</div>
              </div>

              {/* Assignment Info */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="p-3 rounded-lg bg-slate-50">
                  <p className="text-xs text-slate-500 mb-1">Assignment</p>
                  <p className="text-sm font-medium text-slate-900">{assignment?.title}</p>
                </div>
                <div className="p-3 rounded-lg bg-slate-50">
                  <p className="text-xs text-slate-500 mb-1">Subject</p>
                  <p className="text-sm font-medium text-slate-900">{subject?.name}</p>
                </div>
                <div className="p-3 rounded-lg bg-slate-50">
                  <p className="text-xs text-slate-500 mb-1">Submitted</p>
                  <p className="text-sm font-medium text-slate-900">
                    {viewingSubmission.submittedAt ? new Date(viewingSubmission.submittedAt).toLocaleString() : 'N/A'}
                  </p>
                </div>
              </div>

              {/* Comment */}
              {viewingSubmission.content && (
                <div>
                  <p className="text-xs font-medium text-slate-500 mb-2">Student Comment</p>
                  <div className="bg-slate-50 rounded-xl p-4">
                    <p className="text-sm text-slate-700">{viewingSubmission.content}</p>
                  </div>
                </div>
              )}

              {/* Uploaded Files */}
              <div>
                <h4 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
                  <Paperclip size={14} /> Uploaded Files ({viewFiles.length})
                </h4>
                {viewFiles.length > 0 ? (
                  <FilePreview files={viewFiles} showPreview />
                ) : (
                  <div className="text-center py-6 bg-slate-50 rounded-xl">
                    <Paperclip size={24} className="text-slate-300 mx-auto mb-2" />
                    <p className="text-sm text-slate-400">No files uploaded</p>
                  </div>
                )}
              </div>

              {/* Grade info */}
              {viewingSubmission.status === 'graded' && (
                <div className="bg-emerald-50 rounded-xl p-4 border border-emerald-100">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-emerald-700">Score</span>
                    <span className="text-xl font-bold text-emerald-700">{viewingSubmission.score}/{assignment?.maxScore}</span>
                  </div>
                  {viewingSubmission.feedback && (
                    <div className="pt-2 border-t border-emerald-200">
                      <p className="text-xs text-emerald-600 mb-1">Your feedback:</p>
                      <p className="text-sm text-emerald-800">{viewingSubmission.feedback}</p>
                    </div>
                  )}
                </div>
              )}

              {/* Quick Grade Button */}
              {viewingSubmission.status !== 'graded' && (
                <div className="flex justify-end">
                  <button
                    onClick={() => { setViewingSubmission(null); openGradeModal(viewingSubmission); }}
                    className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 text-white rounded-xl text-sm font-medium hover:bg-emerald-700 transition-colors"
                  >
                    <Star size={15} /> Grade This Submission
                  </button>
                </div>
              )}
            </div>
          );
        })()}
      </Modal>

      {/* Grade Modal */}
      <Modal isOpen={!!gradingSubmission} onClose={() => setGradingSubmission(null)} title="Grade Submission" size="md">
        {gradingSubmission && (() => {
          const student = students.find(st => st.id === gradingSubmission.studentId);
          const assignment = assignments.find(a => a.id === gradingSubmission.assignmentId);
          const files = subFileMeta[gradingSubmission.id] || [];

          return (
            <div className="space-y-5">
              <div className="flex items-center gap-3 bg-slate-50 rounded-xl p-3">
                <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center text-xs font-bold">
                  {student?.firstName?.[0]}{student?.lastName?.[0]}
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-900">{student?.firstName} {student?.lastName}</p>
                  <p className="text-xs text-slate-500">{assignment?.title}</p>
                </div>
              </div>

              {/* Show student's files */}
              {files.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-slate-500 mb-2">Student files:</p>
                  <FilePreview files={files} showPreview compact />
                </div>
              )}

              {gradingSubmission.content && (
                <div className="bg-slate-50 rounded-xl p-3">
                  <p className="text-xs text-slate-500 mb-1">Student comment</p>
                  <p className="text-sm text-slate-700">{gradingSubmission.content}</p>
                </div>
              )}

              <div>
                <label className="text-sm font-medium text-slate-700 mb-1.5 block">Score (max: {assignment?.maxScore})</label>
                <input
                  type="number"
                  value={gradeForm.score}
                  onChange={e => setGradeForm(f => ({ ...f, score: Number(e.target.value) }))}
                  min="0"
                  max={assignment?.maxScore || 100}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400 text-sm"
                />
                {/* Score slider */}
                <input
                  type="range"
                  value={gradeForm.score}
                  onChange={e => setGradeForm(f => ({ ...f, score: Number(e.target.value) }))}
                  min="0"
                  max={assignment?.maxScore || 100}
                  className="w-full mt-2 accent-emerald-600"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-slate-700 mb-1.5 block">Feedback</label>
                <textarea
                  value={gradeForm.feedback}
                  onChange={e => setGradeForm(f => ({ ...f, feedback: e.target.value }))}
                  placeholder="Provide feedback to the student..."
                  rows={3}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400 text-sm resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
                <button onClick={() => setGradingSubmission(null)} className="px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-xl transition-colors">
                  Cancel
                </button>
                <button onClick={handleGrade} className="px-5 py-2.5 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors flex items-center gap-2">
                  <CheckCircle size={15} /> Save Grade
                </button>
              </div>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
}
