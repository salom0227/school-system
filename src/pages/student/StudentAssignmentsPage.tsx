import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import Modal from '../../components/ui/Modal';
import Badge from '../../components/ui/Badge';
import FileUpload from '../../components/ui/FileUpload';
import FilePreview from '../../components/ui/FilePreview';
import { Assignment, Submission } from '../../types';
import { FileMetadata, saveFile, getFileMetadataByReference, downloadFile, formatFileSize } from '../../services/fileStorage';
import { FileText, Clock, AlertCircle, Upload, Download, CheckCircle, Eye, Paperclip, Loader2, Send } from 'lucide-react';

export default function StudentAssignmentsPage() {
  const { user } = useAuth();
  const { assignments, submissions, subjects, groups, teachers, students, createSubmission, updateSubmission, refresh } = useData();

  const [selectedAssignment, setSelectedAssignment] = useState<Assignment | null>(null);
  const [uploadingFor, setUploadingFor] = useState<Assignment | null>(null);
  const [uploadContent, setUploadContent] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filter, setFilter] = useState<'all' | 'pending' | 'submitted' | 'graded'>('all');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [downloading, setDownloading] = useState<string | null>(null);

  // File metadata cache
  const [assignmentFiles, setAssignmentFiles] = useState<Record<string, FileMetadata[]>>({});
  const [submissionFiles, setSubmissionFiles] = useState<Record<string, FileMetadata[]>>({});

  if (!user) return null;

  const studentData = students.find(s => s.id === user.id);
  const myGroupId = studentData?.groupId;
  const myAssignments = assignments.filter(a => a.groupId === myGroupId);
  const mySubmissions = submissions.filter(s => s.studentId === user.id);

  // Load file metadata
  useEffect(() => {
    const aMeta: Record<string, FileMetadata[]> = {};
    const sMeta: Record<string, FileMetadata[]> = {};
    myAssignments.forEach(a => {
      const files = getFileMetadataByReference(a.id);
      if (files.length > 0) aMeta[a.id] = files;
    });
    mySubmissions.forEach(s => {
      const files = getFileMetadataByReference(s.id);
      if (files.length > 0) sMeta[s.id] = files;
    });
    setAssignmentFiles(aMeta);
    setSubmissionFiles(sMeta);
  }, [assignments, submissions]);

  // Enrich assignments
  const assignmentsWithStatus = myAssignments.map(asgn => {
    const submission = mySubmissions.find(s => s.assignmentId === asgn.id);
    const isOverdue = new Date(asgn.deadline) < new Date();
    return { ...asgn, submission, isOverdue };
  });

  let filtered = assignmentsWithStatus;
  if (filter === 'pending') filtered = assignmentsWithStatus.filter(a => !a.submission && !a.isOverdue);
  else if (filter === 'submitted') filtered = assignmentsWithStatus.filter(a => a.submission && a.submission.status !== 'graded');
  else if (filter === 'graded') filtered = assignmentsWithStatus.filter(a => a.submission?.status === 'graded');

  const getDeadlineStatus = (deadline: string) => {
    const dl = new Date(deadline);
    const diff = dl.getTime() - Date.now();
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
    if (days < 0) return { text: 'Overdue', variant: 'danger' as const, days };
    if (days <= 3) return { text: `${days}d left`, variant: 'warning' as const, days };
    return { text: `${days}d left`, variant: 'success' as const, days };
  };

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleDownloadAssignment = async (assignmentId: string) => {
    const files = assignmentFiles[assignmentId];
    if (!files || files.length === 0) {
      showToast('No files attached to this assignment', 'info');
      return;
    }
    setDownloading(assignmentId);
    try {
      for (const file of files) {
        await downloadFile(file.id);
      }
      showToast(`Downloaded ${files.length} file(s)`, 'success');
    } catch (err) {
      showToast('Download failed', 'error');
    } finally {
      setDownloading(null);
    }
  };

  const handleSubmitHomework = async () => {
    if (!uploadingFor || !user) return;
    if (!uploadContent.trim() && !selectedFile) {
      showToast('Please add a comment or select a file', 'error');
      return;
    }

    setUploading(true);
    try {
      const existing = mySubmissions.find(s => s.assignmentId === uploadingFor.id);
      const now = new Date().toISOString();
      const isLate = new Date(uploadingFor.deadline) < new Date();

      if (existing) {
        // Resubmit: upload new file
        const fileIds = [...(existing.fileIds || [])];
        if (selectedFile) {
          const meta = await saveFile(selectedFile, user.id, 'submission', existing.id);
          fileIds.push(meta.id);
        }
        updateSubmission(existing.id, {
          content: uploadContent || existing.content,
          fileIds,
          status: isLate ? 'late' : 'submitted',
          submittedAt: now,
        });
        showToast(isLate ? 'Resubmitted (late)' : 'Homework resubmitted!', 'success');
      } else {
        const submissionId = `sub-${Date.now()}`;
        const fileIds: string[] = [];

        if (selectedFile) {
          const meta = await saveFile(selectedFile, user.id, 'submission', submissionId);
          fileIds.push(meta.id);
        }

        const newSubmission: Submission = {
          id: submissionId,
          assignmentId: uploadingFor.id,
          studentId: user.id,
          content: uploadContent,
          fileIds,
          status: isLate ? 'late' : 'submitted',
          submittedAt: now,
        };
        createSubmission(newSubmission);
        showToast(
          selectedFile
            ? `Homework submitted with file "${selectedFile.name}"!`
            : 'Homework submitted!',
          'success'
        );
      }

      setUploadingFor(null);
      setUploadContent('');
      setSelectedFile(null);
      refresh();
    } catch (err) {
      showToast(`Error: ${err instanceof Error ? err.message : 'Upload failed'}`, 'error');
    } finally {
      setUploading(false);
    }
  };

  const getSubmissionStatusBadge = (submission?: Submission, isOverdue?: boolean) => {
    if (!submission) {
      return isOverdue ? <Badge variant="danger">Missed</Badge> : <Badge variant="warning">Pending</Badge>;
    }
    switch (submission.status) {
      case 'graded': return <Badge variant="success">Graded {submission.score !== undefined ? `· ${submission.score}` : ''}</Badge>;
      case 'submitted': return <Badge variant="info">Submitted</Badge>;
      case 'late': return <Badge variant="warning">Late</Badge>;
      default: return <Badge variant="neutral">Pending</Badge>;
    }
  };

  // Stats
  const pendingCount = myAssignments.filter(a => !mySubmissions.find(s => s.assignmentId === a.id) && new Date(a.deadline) > new Date()).length;
  const submittedCount = mySubmissions.filter(s => s.status === 'submitted' || s.status === 'late').length;
  const gradedCount = mySubmissions.filter(s => s.status === 'graded').length;

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Toast */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-xl shadow-lg flex items-center gap-2 text-sm font-medium animate-slideIn ${
          toast.type === 'success' ? 'bg-emerald-600 text-white' :
          toast.type === 'error' ? 'bg-red-600 text-white' : 'bg-slate-800 text-white'
        }`}>
          {toast.type === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
          {toast.message}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center">
            <FileText size={20} />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-slate-900">My Assignments</h2>
            <p className="text-xs text-slate-500">{myGroupId ? groups.find(g => g.id === myGroupId)?.name : 'No group'} · {filtered.length} assignments</p>
          </div>
        </div>
        <div className="flex bg-slate-100 rounded-lg p-1">
          {(['all', 'pending', 'submitted', 'graded'] as const).map(f => (
            <button key={f} onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors capitalize ${filter === f ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 text-center">
          <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center mx-auto mb-2 text-lg font-bold">{myAssignments.length}</div>
          <p className="text-xs text-slate-500 font-medium">Total</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 text-center">
          <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mx-auto mb-2 text-lg font-bold">{pendingCount}</div>
          <p className="text-xs text-slate-500 font-medium">Pending</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 text-center">
          <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center mx-auto mb-2 text-lg font-bold">{submittedCount}</div>
          <p className="text-xs text-slate-500 font-medium">Submitted</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 text-center">
          <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-2 text-lg font-bold">{gradedCount}</div>
          <p className="text-xs text-slate-500 font-medium">Graded</p>
        </div>
      </div>

      {/* Assignment Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map(asgn => {
          const subject = subjects.find(s => s.id === asgn.subjectId);
          const dlStatus = getDeadlineStatus(asgn.deadline);
          const hasSubmission = !!asgn.submission;
          const canSubmit = !hasSubmission || asgn.submission?.status === 'pending' || asgn.submission?.status === 'submitted';
          const aFiles = assignmentFiles[asgn.id] || [];
          const sFiles = asgn.submission ? (submissionFiles[asgn.submission.id] || []) : [];

          return (
            <div key={asgn.id} className="bg-white rounded-xl border border-slate-200 overflow-hidden hover:shadow-lg transition-all duration-300 group">
              <div className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="text-xs font-mono font-semibold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">{subject?.code || 'N/A'}</span>
                      <Badge variant={dlStatus.variant}>{dlStatus.text}</Badge>
                      {aFiles.length > 0 && (
                        <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded flex items-center gap-1">
                          <Paperclip size={10} /> {aFiles.length}
                        </span>
                      )}
                    </div>
                    <h3 className="font-semibold text-slate-900 line-clamp-1 group-hover:text-indigo-600 transition-colors">{asgn.title}</h3>
                  </div>
                  <button onClick={() => setSelectedAssignment(asgn)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-indigo-600 transition-colors ml-2" title="View details">
                    <Eye size={16} />
                  </button>
                </div>

                <p className="text-sm text-slate-500 line-clamp-2 mb-3">{asgn.description}</p>

                {/* Attached files preview */}
                {aFiles.length > 0 && (
                  <div className="mb-3 space-y-1">
                    {aFiles.slice(0, 2).map(file => (
                      <div key={file.id} className="flex items-center gap-2 bg-slate-50 rounded-lg px-2.5 py-1.5 text-xs">
                        <Paperclip size={11} className="text-slate-400 shrink-0" />
                        <span className="text-slate-600 truncate">{file.name}</span>
                        <span className="text-slate-400 shrink-0">{formatFileSize(file.size)}</span>
                      </div>
                    ))}
                    {aFiles.length > 2 && <p className="text-xs text-slate-400 pl-1">+{aFiles.length - 2} more</p>}
                  </div>
                )}

                {/* My submission files */}
                {sFiles.length > 0 && (
                  <div className="mb-3 p-2.5 bg-emerald-50 border border-emerald-100 rounded-lg">
                    <p className="text-xs font-medium text-emerald-700 mb-1.5 flex items-center gap-1"><Upload size={11} /> My uploaded files</p>
                    {sFiles.map(file => (
                      <div key={file.id} className="flex items-center gap-2 text-xs text-emerald-600">
                        <CheckCircle size={11} />
                        <span className="truncate">{file.name}</span>
                        <span className="text-emerald-400 shrink-0">{formatFileSize(file.size)}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex items-center gap-3 text-xs text-slate-500 mb-4">
                  <div className="flex items-center gap-1.5">
                    <Clock size={12} />
                    <span>{new Date(asgn.deadline).toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                  </div>
                  <span className="text-slate-300">·</span>
                  <span>Max: {asgn.maxScore} pts</span>
                </div>

                {/* Status & Actions */}
                <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                  <div>{getSubmissionStatusBadge(asgn.submission, asgn.isOverdue)}</div>
                  <div className="flex items-center gap-2">
                    {aFiles.length > 0 && (
                      <button
                        onClick={() => handleDownloadAssignment(asgn.id)}
                        disabled={downloading === asgn.id}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 text-slate-600 hover:bg-slate-200 transition-colors"
                      >
                        {downloading === asgn.id ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />}
                        Download
                      </button>
                    )}
                    {canSubmit && (
                      <button
                        onClick={() => { setUploadingFor(asgn); setUploadContent(''); setSelectedFile(null); }}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                          asgn.isOverdue
                            ? 'bg-amber-100 text-amber-700 hover:bg-amber-200'
                            : 'bg-indigo-600 text-white hover:bg-indigo-700'
                        }`}
                      >
                        <Upload size={13} /> {hasSubmission ? 'Resubmit' : 'Submit'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
        {filtered.length === 0 && (
          <div className="col-span-full text-center py-16">
            <FileText size={48} className="text-slate-300 mx-auto mb-3" />
            <p className="text-slate-500 font-medium">No assignments found</p>
            <p className="text-sm text-slate-400">Assignments for your group will appear here</p>
          </div>
        )}
      </div>

      {/* Detail Modal */}
      <Modal isOpen={!!selectedAssignment} onClose={() => setSelectedAssignment(null)} title="Assignment Details" size="lg">
        {selectedAssignment && (() => {
          const subject = subjects.find(s => s.id === selectedAssignment.subjectId);
          const group = groups.find(g => g.id === selectedAssignment.groupId);
          const teacher = teachers.find(t => t.id === selectedAssignment.createdBy);
          const submission = mySubmissions.find(s => s.assignmentId === selectedAssignment.id);
          const dlStatus = getDeadlineStatus(selectedAssignment.deadline);
          const aFiles = assignmentFiles[selectedAssignment.id] || [];
          const sFiles = submission ? (submissionFiles[submission.id] || []) : [];

          return (
            <div className="space-y-6">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs font-mono font-semibold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">{subject?.code}</span>
                  <Badge variant={dlStatus.variant}>{dlStatus.text}</Badge>
                </div>
                <h3 className="text-xl font-bold text-slate-900">{selectedAssignment.title}</h3>
                <p className="text-sm text-slate-500 mt-2 leading-relaxed">{selectedAssignment.description}</p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-lg bg-slate-50">
                  <p className="text-xs text-slate-500 mb-1">Subject</p>
                  <p className="text-sm font-medium text-slate-900">{subject?.name}</p>
                </div>
                <div className="p-3 rounded-lg bg-slate-50">
                  <p className="text-xs text-slate-500 mb-1">Group</p>
                  <p className="text-sm font-medium text-slate-900">{group?.name}</p>
                </div>
                <div className="p-3 rounded-lg bg-slate-50">
                  <p className="text-xs text-slate-500 mb-1">Max Score</p>
                  <p className="text-sm font-medium text-slate-900">{selectedAssignment.maxScore}</p>
                </div>
                <div className="p-3 rounded-lg bg-slate-50">
                  <p className="text-xs text-slate-500 mb-1">Deadline</p>
                  <p className="text-sm font-medium text-slate-900">{new Date(selectedAssignment.deadline).toLocaleString()}</p>
                </div>
              </div>

              {teacher && (
                <div className="p-3 rounded-lg bg-slate-50">
                  <p className="text-xs text-slate-500 mb-1">Assigned by</p>
                  <p className="text-sm font-medium text-slate-900">{teacher.firstName} {teacher.lastName}</p>
                </div>
              )}

              {/* Assignment Files - Download */}
              {aFiles.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
                    <Paperclip size={14} /> Assignment Files ({aFiles.length})
                  </h4>
                  <FilePreview files={aFiles} showPreview />
                </div>
              )}

              {aFiles.length === 0 && (
                <div className="text-center py-4 bg-slate-50 rounded-xl">
                  <Paperclip size={20} className="text-slate-300 mx-auto mb-1" />
                  <p className="text-xs text-slate-400">No files attached by teacher</p>
                </div>
              )}

              {/* My Submission */}
              <div className="bg-indigo-50/50 border border-indigo-100 rounded-xl p-4">
                <h4 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
                  <Upload size={14} /> My Submission
                </h4>
                {submission ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      {getSubmissionStatusBadge(submission)}
                      <span className="text-xs text-slate-500">
                        Submitted {submission.submittedAt ? new Date(submission.submittedAt).toLocaleString() : 'N/A'}
                      </span>
                    </div>
                    {submission.content && (
                      <div className="bg-white rounded-lg p-3">
                        <p className="text-xs text-slate-500 mb-1">Comment</p>
                        <p className="text-sm text-slate-700">{submission.content}</p>
                      </div>
                    )}
                    {sFiles.length > 0 && (
                      <div>
                        <p className="text-xs text-slate-500 mb-2">Uploaded files:</p>
                        <FilePreview files={sFiles} showPreview compact />
                      </div>
                    )}
                    {submission.status === 'graded' && (
                      <div className="bg-emerald-50 rounded-lg p-3 border border-emerald-100">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-medium text-emerald-700">Score</span>
                          <span className="text-lg font-bold text-emerald-700">{submission.score}/{selectedAssignment.maxScore}</span>
                        </div>
                        {submission.feedback && (
                          <div className="mt-2 pt-2 border-t border-emerald-200">
                            <p className="text-xs text-emerald-600 mb-1">Teacher feedback:</p>
                            <p className="text-sm text-emerald-800">{submission.feedback}</p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-slate-500">No submission yet</p>
                )}
              </div>
            </div>
          );
        })()}
      </Modal>

      {/* Upload Homework Modal */}
      <Modal isOpen={!!uploadingFor} onClose={() => setUploadingFor(null)} title="Submit Homework" size="lg">
        {uploadingFor && (() => {
          const subject = subjects.find(s => s.id === uploadingFor.subjectId);
          const isLate = new Date(uploadingFor.deadline) < new Date();
          const existing = mySubmissions.find(s => s.assignmentId === uploadingFor.id);

          return (
            <div className="space-y-6">
              {/* Assignment info */}
              <div className="bg-slate-50 rounded-xl p-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs font-mono font-semibold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">{subject?.code}</span>
                  {isLate && <Badge variant="warning">Late Submission</Badge>}
                </div>
                <h4 className="font-semibold text-slate-900">{uploadingFor.title}</h4>
                <p className="text-xs text-slate-500 mt-1">Deadline: {new Date(uploadingFor.deadline).toLocaleString()}</p>
              </div>

              {isLate && (
                <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-xl p-4">
                  <AlertCircle size={18} className="text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-amber-800">Late submission</p>
                    <p className="text-xs text-amber-600 mt-0.5">This submission is past the deadline and will be marked as late.</p>
                  </div>
                </div>
              )}

              {/* File Upload */}
              <FileUpload
                label="Upload Homework File"
                hint="PDF, DOCX, ZIP, PNG · max 50MB"
                selectedFile={selectedFile}
                onFileSelect={setSelectedFile}
                onRemove={() => setSelectedFile(null)}
              />

              {/* Comment */}
              <div>
                <label className="text-sm font-medium text-slate-700 mb-1.5 block">Comment (optional)</label>
                <textarea
                  value={uploadContent}
                  onChange={e => setUploadContent(e.target.value)}
                  placeholder="Add a note about your submission..."
                  rows={3}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 text-sm resize-none"
                />
              </div>

              {/* Previous submission info */}
              {existing && (
                <div className="bg-blue-50 border border-blue-100 rounded-xl p-3">
                  <p className="text-xs font-medium text-blue-700 mb-1">Previous submission exists</p>
                  <p className="text-xs text-blue-600">
                    Submitted {existing.submittedAt ? new Date(existing.submittedAt).toLocaleString() : 'N/A'}
                    {existing.fileIds && existing.fileIds.length > 0 && ` · ${existing.fileIds.length} file(s)`}
                  </p>
                  <p className="text-xs text-blue-500 mt-1">New files will be added to your submission.</p>
                </div>
              )}

              {/* Actions */}
              <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
                <button onClick={() => setUploadingFor(null)} className="px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-xl transition-colors">
                  Cancel
                </button>
                <button
                  onClick={handleSubmitHomework}
                  disabled={uploading || (!uploadContent.trim() && !selectedFile)}
                  className="px-5 py-2.5 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {uploading ? (
                    <>
                      <Loader2 size={15} className="animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <Send size={15} />
                      {existing ? 'Resubmit' : 'Submit Homework'}
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
}
