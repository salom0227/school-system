import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import FilePreview from '../../components/ui/FilePreview';
import { Submission } from '../../types';
import { FileMetadata, getFileMetadataByReference } from '../../services/fileStorage';
import { CheckCircle, Clock, AlertCircle, Star, FileText, Eye, Calendar, User, Paperclip } from 'lucide-react';

export default function StudentSubmissionsPage() {
  const { user } = useAuth();
  const { assignments, submissions, subjects, teachers, students } = useData();

  const [selectedSubmission, setSelectedSubmission] = useState<Submission | null>(null);
  const [filter, setFilter] = useState<'all' | 'submitted' | 'graded' | 'late' | 'pending'>('all');
  const [viewFiles, setViewFiles] = useState<FileMetadata[]>([]);

  // File metadata
  const [subFileMeta, setSubFileMeta] = useState<Record<string, FileMetadata[]>>({});

  if (!user) return null;

  const studentData = students.find(s => s.id === user.id);
  const myGroupId = studentData?.groupId;
  const mySubmissions = submissions.filter(s => s.studentId === user.id);
  const allAssignments = assignments.filter(a => a.groupId === myGroupId);

  // Load file metadata
  useEffect(() => {
    const meta: Record<string, FileMetadata[]> = {};
    mySubmissions.forEach(s => {
      const files = getFileMetadataByReference(s.id);
      if (files.length > 0) meta[s.id] = files;
    });
    setSubFileMeta(meta);
  }, [submissions]);

  interface SubmissionRow {
    assignment: typeof allAssignments[0];
    submission: Submission | null;
  }

  const submissionRows: SubmissionRow[] = allAssignments.map(asgn => {
    const sub = mySubmissions.find(s => s.assignmentId === asgn.id);
    return { assignment: asgn, submission: sub || null };
  });

  let filtered: SubmissionRow[] = submissionRows;
  if (filter === 'pending') filtered = submissionRows.filter(r => !r.submission);
  else if (filter === 'submitted') filtered = submissionRows.filter(r => r.submission && r.submission.status === 'submitted');
  else if (filter === 'graded') filtered = submissionRows.filter(r => r.submission?.status === 'graded');
  else if (filter === 'late') filtered = submissionRows.filter(r => r.submission?.status === 'late');

  const stats = {
    total: allAssignments.length,
    pending: submissionRows.filter(r => !r.submission).length,
    submitted: submissionRows.filter(r => r.submission && (r.submission.status === 'submitted' || r.submission.status === 'late')).length,
    graded: submissionRows.filter(r => r.submission?.status === 'graded').length,
    avgScore: (() => {
      const graded = mySubmissions.filter(s => s.score !== undefined);
      if (graded.length === 0) return 0;
      return (graded.reduce((s, g) => s + (g.score || 0), 0) / graded.length).toFixed(1);
    })(),
    filesUploaded: Object.values(subFileMeta).reduce((sum, arr) => sum + arr.length, 0),
  };

  const getStatusConfig = (submission: Submission | null, deadline: string) => {
    if (!submission) {
      const isOverdue = new Date(deadline) < new Date();
      return isOverdue
        ? { label: 'Missed', icon: AlertCircle, color: 'text-red-600', bg: 'bg-red-50', badge: 'danger' as const }
        : { label: 'Not Submitted', icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50', badge: 'warning' as const };
    }
    switch (submission.status) {
      case 'graded': return { label: 'Graded', icon: Star, color: 'text-emerald-600', bg: 'bg-emerald-50', badge: 'success' as const };
      case 'submitted': return { label: 'Submitted', icon: CheckCircle, color: 'text-blue-600', bg: 'bg-blue-50', badge: 'info' as const };
      case 'late': return { label: 'Late', icon: AlertCircle, color: 'text-orange-600', bg: 'bg-orange-50', badge: 'warning' as const };
      default: return { label: 'Pending', icon: Clock, color: 'text-slate-600', bg: 'bg-slate-50', badge: 'neutral' as const };
    }
  };

  const openView = (sub: Submission) => {
    setSelectedSubmission(sub);
    setViewFiles(getFileMetadataByReference(sub.id));
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
            <Star size={20} />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-slate-900">My Submissions</h2>
            <p className="text-xs text-slate-500">Track all your assignment submissions · {stats.filesUploaded} files uploaded</p>
          </div>
        </div>
        <div className="flex bg-slate-100 rounded-lg p-1">
          {(['all', 'pending', 'submitted', 'graded', 'late'] as const).map(f => (
            <button key={f} onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors capitalize ${filter === f ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
        {[
          { label: 'Total', value: stats.total, color: 'bg-indigo-100 text-indigo-600' },
          { label: 'Pending', value: stats.pending, color: 'bg-amber-100 text-amber-600' },
          { label: 'Submitted', value: stats.submitted, color: 'bg-blue-100 text-blue-600' },
          { label: 'Graded', value: stats.graded, color: 'bg-emerald-100 text-emerald-600' },
          { label: 'Avg Score', value: stats.avgScore, color: 'bg-purple-100 text-purple-600' },
        ].map((stat, i) => (
          <div key={i} className="bg-white rounded-xl border border-slate-200 p-4 text-center">
            <div className={`w-10 h-10 rounded-full ${stat.color} flex items-center justify-center mx-auto mb-2 text-lg font-bold`}>{stat.value}</div>
            <p className="text-xs text-slate-500 font-medium">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Submissions Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50">
                <th className="text-left text-xs font-semibold text-slate-500 uppercase px-5 py-3">Assignment</th>
                <th className="text-left text-xs font-semibold text-slate-500 uppercase px-5 py-3">Subject</th>
                <th className="text-left text-xs font-semibold text-slate-500 uppercase px-5 py-3">Files</th>
                <th className="text-left text-xs font-semibold text-slate-500 uppercase px-5 py-3">Deadline</th>
                <th className="text-left text-xs font-semibold text-slate-500 uppercase px-5 py-3">Status</th>
                <th className="text-left text-xs font-semibold text-slate-500 uppercase px-5 py-3">Score</th>
                <th className="text-right text-xs font-semibold text-slate-500 uppercase px-5 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map(row => {
                const subject = subjects.find(s => s.id === row.assignment.subjectId);
                const teacher = teachers.find(t => t.id === row.assignment.createdBy);
                const status = getStatusConfig(row.submission, row.assignment.deadline);
                const StatusIcon = status.icon;
                const files = row.submission ? (subFileMeta[row.submission.id] || []) : [];

                return (
                  <tr key={row.assignment.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className={`w-9 h-9 rounded-lg ${status.bg} ${status.color} flex items-center justify-center shrink-0`}>
                          <StatusIcon size={16} />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-slate-900">{row.assignment.title}</p>
                          <p className="text-xs text-slate-500">{teacher?.firstName} {teacher?.lastName}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <span className="text-sm text-slate-700">{subject?.name}</span>
                    </td>
                    <td className="px-5 py-4">
                      {files.length > 0 ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-600 text-xs font-medium">
                          <Paperclip size={11} /> {files.length}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-1.5 text-sm text-slate-600">
                        <Calendar size={13} />
                        {new Date(row.assignment.deadline).toLocaleDateString('en', { month: 'short', day: 'numeric' })}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <Badge variant={status.badge}>{status.label}</Badge>
                    </td>
                    <td className="px-5 py-4">
                      {row.submission?.score !== undefined ? (
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-emerald-600">{row.submission.score}</span>
                          <span className="text-xs text-slate-400">/ {row.assignment.maxScore}</span>
                          <div className="w-12 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                            <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${(row.submission.score / row.assignment.maxScore) * 100}%` }} />
                          </div>
                        </div>
                      ) : (
                        <span className="text-sm text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button
                        onClick={() => row.submission && openView(row.submission)}
                        disabled={!row.submission}
                        className={`p-2 rounded-lg transition-colors ${
                          row.submission ? 'hover:bg-slate-100 text-slate-400 hover:text-indigo-600' : 'text-slate-200 cursor-not-allowed'
                        }`}
                      >
                        <Eye size={16} />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center py-12">
                    <FileText size={40} className="text-slate-300 mx-auto mb-3" />
                    <p className="text-slate-500 font-medium">No submissions found</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail Modal */}
      <Modal isOpen={!!selectedSubmission} onClose={() => setSelectedSubmission(null)} title="Submission Details" size="lg">
        {selectedSubmission && (() => {
          const assignment = allAssignments.find(a => a.id === selectedSubmission.assignmentId);
          const subject = subjects.find(s => s.id === assignment?.subjectId);
          const teacher = teachers.find(t => t.id === assignment?.createdBy);

          return (
            <div className="space-y-5">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                <p className="text-xs text-slate-500 mb-1">Assignment</p>
                <p className="text-sm font-semibold text-slate-900">{assignment?.title}</p>
                <p className="text-xs text-slate-500 mt-0.5">{subject?.name}</p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-lg bg-slate-50">
                  <p className="text-xs text-slate-500 mb-1">Status</p>
                  <Badge variant={selectedSubmission.status === 'graded' ? 'success' : selectedSubmission.status === 'submitted' ? 'info' : selectedSubmission.status === 'late' ? 'warning' : 'neutral'}>
                    {selectedSubmission.status}
                  </Badge>
                </div>
                <div className="p-3 rounded-lg bg-slate-50">
                  <p className="text-xs text-slate-500 mb-1">Submitted</p>
                  <p className="text-sm font-medium text-slate-900">
                    {selectedSubmission.submittedAt ? new Date(selectedSubmission.submittedAt).toLocaleString() : '—'}
                  </p>
                </div>
                {selectedSubmission.score !== undefined && (
                  <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-100">
                    <p className="text-xs text-slate-500 mb-1">Score</p>
                    <p className="text-lg font-bold text-emerald-600">{selectedSubmission.score} <span className="text-sm text-slate-400">/ {assignment?.maxScore}</span></p>
                  </div>
                )}
                {selectedSubmission.gradedAt && (
                  <div className="p-3 rounded-lg bg-slate-50">
                    <p className="text-xs text-slate-500 mb-1">Graded On</p>
                    <p className="text-sm font-medium text-slate-900">{new Date(selectedSubmission.gradedAt).toLocaleString()}</p>
                  </div>
                )}
              </div>

              {selectedSubmission.content && (
                <div className="p-3 rounded-lg bg-slate-50">
                  <p className="text-xs text-slate-500 mb-1">Your Comment</p>
                  <p className="text-sm text-slate-700">{selectedSubmission.content}</p>
                </div>
              )}

              {/* Uploaded Files */}
              {viewFiles.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
                    <Paperclip size={14} /> Your Uploaded Files ({viewFiles.length})
                  </h4>
                  <FilePreview files={viewFiles} showPreview />
                </div>
              )}

              {viewFiles.length === 0 && !selectedSubmission.fileUrl && (
                <div className="text-center py-4 bg-slate-50 rounded-xl">
                  <Paperclip size={20} className="text-slate-300 mx-auto mb-1" />
                  <p className="text-xs text-slate-400">No files uploaded with this submission</p>
                </div>
              )}

              {selectedSubmission.feedback && (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-100">
                  <div className="flex items-center gap-2 mb-2">
                    <User size={14} className="text-amber-600" />
                    <p className="text-xs font-semibold text-amber-700">Teacher Feedback</p>
                  </div>
                  <p className="text-sm text-slate-700 italic">"{selectedSubmission.feedback}"</p>
                  {teacher && <p className="text-xs text-slate-500 mt-2">— {teacher.firstName} {teacher.lastName}</p>}
                </div>
              )}
            </div>
          );
        })()}
      </Modal>
    </div>
  );
}
