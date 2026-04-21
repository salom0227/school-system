import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';
import Modal from '../components/ui/Modal';
import Badge from '../components/ui/Badge';
import FileUpload from '../components/ui/FileUpload';
import FilePreview from '../components/ui/FilePreview';
import { Assignment } from '../types';
import { FileMetadata, saveFile, getFileMetadataByReference, deleteFile as deleteStoredFile, formatFileSize, getStorageUsage } from '../services/fileStorage';
import { Plus, FileText, Clock, AlertCircle, Eye, Pencil, Trash2, Upload, CheckCircle, HardDrive, Paperclip } from 'lucide-react';

export default function AssignmentsPage() {
  const { user } = useAuth();
  const { assignments, submissions, subjects, groups, teachers, createAssignment, updateAssignment, deleteAssignment, refresh } = useData();

  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState<Assignment | null>(null);
  const [selected, setSelected] = useState<Assignment | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'active' | 'past'>('all');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  // Form
  const emptyForm = { title: '', description: '', subjectId: '', groupId: '', maxScore: 100, deadline: '' };
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);

  // File metadata cache
  const [fileMeta, setFileMeta] = useState<Record<string, FileMetadata[]>>({});
  const [storageInfo, setStorageInfo] = useState({ used: 0, files: 0 });

  // Selected assignment files
  const [selectedAssignmentFiles, setSelectedAssignmentFiles] = useState<FileMetadata[]>([]);

  // Load file metadata for all assignments
  useEffect(() => {
    const meta: Record<string, FileMetadata[]> = {};
    assignments.forEach(a => {
      const files = getFileMetadataByReference(a.id);
      if (files.length > 0) meta[a.id] = files;
    });
    setFileMeta(meta);
    getStorageUsage().then(setStorageInfo);
  }, [assignments]);

  if (!user) return null;

  // Filter by role
  let filteredAssignments = assignments;
  if (user.role === 'teacher') {
    filteredAssignments = assignments.filter(a => a.createdBy === user.id);
  }

  const now = new Date();
  if (filter === 'active') {
    filteredAssignments = filteredAssignments.filter(a => new Date(a.deadline) > now);
  } else if (filter === 'past') {
    filteredAssignments = filteredAssignments.filter(a => new Date(a.deadline) <= now);
  }

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const getSubmissionStats = (assignmentId: string) => {
    const subs = submissions.filter(s => s.assignmentId === assignmentId);
    return {
      total: subs.length,
      graded: subs.filter(s => s.status === 'graded').length,
      submitted: subs.filter(s => s.status === 'submitted').length,
      pending: subs.filter(s => s.status === 'pending').length,
    };
  };

  const getDeadlineStatus = (deadline: string) => {
    const dl = new Date(deadline);
    const diff = dl.getTime() - now.getTime();
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
    if (days < 0) return { text: 'Overdue', variant: 'danger' as const };
    if (days <= 3) return { text: `${days}d left`, variant: 'warning' as const };
    return { text: `${days}d left`, variant: 'success' as const };
  };

  const openAdd = () => {
    setForm(emptyForm);
    setErrors({});
    setSelectedFiles([]);
    setShowAdd(true);
  };

  const openEdit = (a: Assignment) => {
    setEditing(a);
    setForm({
      title: a.title, description: a.description, subjectId: a.subjectId,
      groupId: a.groupId, maxScore: a.maxScore,
      deadline: a.deadline.substring(0, 16),
    });
    setErrors({});
    setSelectedFiles([]);
  };

  const openView = (a: Assignment) => {
    setSelected(a);
    setSelectedAssignmentFiles(getFileMetadataByReference(a.id));
  };

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!form.title.trim()) errs.title = 'Title is required';
    if (!form.description.trim()) errs.description = 'Description is required';
    if (!form.subjectId) errs.subjectId = 'Select a subject';
    if (!form.groupId) errs.groupId = 'Select a group';
    if (!form.deadline) errs.deadline = 'Deadline is required';
    if (form.maxScore <= 0) errs.maxScore = 'Must be positive';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setUploading(true);

    try {
      if (editing) {
        // Upload new files
        const newFileIds: string[] = [...(editing.fileIds || [])];
        for (const file of selectedFiles) {
          const meta = await saveFile(file, user.id, 'assignment', editing.id);
          newFileIds.push(meta.id);
        }
        updateAssignment(editing.id, {
          title: form.title, description: form.description, subjectId: form.subjectId,
          groupId: form.groupId, maxScore: form.maxScore, deadline: form.deadline,
          fileIds: newFileIds,
        });
        showToast('Assignment updated successfully!', 'success');
        setEditing(null);
      } else {
        const assignmentId = `asgn-${Date.now()}`;
        const fileIds: string[] = [];

        // Upload files
        for (const file of selectedFiles) {
          const meta = await saveFile(file, user.id, 'assignment', assignmentId);
          fileIds.push(meta.id);
        }

        const newAssignment: Assignment = {
          id: assignmentId,
          title: form.title,
          description: form.description,
          subjectId: form.subjectId,
          groupId: form.groupId,
          maxScore: form.maxScore,
          deadline: form.deadline,
          createdBy: user.id,
          createdAt: new Date().toISOString(),
          fileIds,
        };
        createAssignment(newAssignment);
        showToast(`Assignment created with ${fileIds.length} file(s)!`, 'success');
        setShowAdd(false);
      }

      setSelectedFiles([]);
      refresh();
      getStorageUsage().then(setStorageInfo);
    } catch (err) {
      showToast(`Error: ${err instanceof Error ? err.message : 'Upload failed'}`, 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!confirmDelete) return;
    // Delete associated files
    const files = getFileMetadataByReference(confirmDelete);
    for (const f of files) {
      await deleteStoredFile(f.id);
    }
    deleteAssignment(confirmDelete);
    setConfirmDelete(null);
    showToast('Assignment deleted', 'success');
    refresh();
    getStorageUsage().then(setStorageInfo);
  };

  const handleFileRemoveFromAssignment = async (fileId: string) => {
    await deleteStoredFile(fileId);
    if (selected) {
      setSelectedAssignmentFiles(prev => prev.filter(f => f.id !== fileId));
      const updated = (selected.fileIds || []).filter(id => id !== fileId);
      updateAssignment(selected.id, { fileIds: updated });
      refresh();
    }
    getStorageUsage().then(setStorageInfo);
  };

  const addFileToSelection = (file: File) => {
    setSelectedFiles(prev => [...prev, file]);
  };

  const removeFileFromSelection = (idx: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== idx));
  };

  // Stats
  const activeCount = assignments.filter(a => new Date(a.deadline) > now).length;
  const totalFiles = Object.values(fileMeta).reduce((sum, arr) => sum + arr.length, 0);

  const isTeacherOrAdmin = user.role === 'teacher' || user.role === 'admin';

  // Form component
  const renderForm = () => (
    <form onSubmit={handleSave} className="space-y-5">
      {/* Title */}
      <div>
        <label className="text-sm font-medium text-slate-700 mb-1.5 block">Title *</label>
        <input
          value={form.title}
          onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
          placeholder="e.g. Chapter 5 Exercises"
          className={`w-full px-4 py-2.5 rounded-xl border ${errors.title ? 'border-red-300 bg-red-50' : 'border-slate-200'} focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 text-sm`}
        />
        {errors.title && <p className="text-xs text-red-500 mt-1">{errors.title}</p>}
      </div>

      {/* Description */}
      <div>
        <label className="text-sm font-medium text-slate-700 mb-1.5 block">Description *</label>
        <textarea
          value={form.description}
          onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
          placeholder="Assignment instructions and details..."
          rows={3}
          className={`w-full px-4 py-2.5 rounded-xl border ${errors.description ? 'border-red-300 bg-red-50' : 'border-slate-200'} focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 text-sm resize-none`}
        />
        {errors.description && <p className="text-xs text-red-500 mt-1">{errors.description}</p>}
      </div>

      {/* Subject & Group */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="text-sm font-medium text-slate-700 mb-1.5 block">Subject *</label>
          <select
            value={form.subjectId}
            onChange={e => setForm(f => ({ ...f, subjectId: e.target.value }))}
            className={`w-full px-4 py-2.5 rounded-xl border ${errors.subjectId ? 'border-red-300 bg-red-50' : 'border-slate-200'} focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 text-sm`}
          >
            <option value="">Select subject</option>
            {subjects.map(s => <option key={s.id} value={s.id}>{s.name} ({s.code})</option>)}
          </select>
          {errors.subjectId && <p className="text-xs text-red-500 mt-1">{errors.subjectId}</p>}
        </div>
        <div>
          <label className="text-sm font-medium text-slate-700 mb-1.5 block">Group *</label>
          <select
            value={form.groupId}
            onChange={e => setForm(f => ({ ...f, groupId: e.target.value }))}
            className={`w-full px-4 py-2.5 rounded-xl border ${errors.groupId ? 'border-red-300 bg-red-50' : 'border-slate-200'} focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 text-sm`}
          >
            <option value="">Select group</option>
            {groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
          {errors.groupId && <p className="text-xs text-red-500 mt-1">{errors.groupId}</p>}
        </div>
      </div>

      {/* Max Score & Deadline */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="text-sm font-medium text-slate-700 mb-1.5 block">Max Score</label>
          <input
            type="number"
            value={form.maxScore}
            onChange={e => setForm(f => ({ ...f, maxScore: Number(e.target.value) }))}
            min="1"
            className={`w-full px-4 py-2.5 rounded-xl border ${errors.maxScore ? 'border-red-300 bg-red-50' : 'border-slate-200'} focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 text-sm`}
          />
        </div>
        <div>
          <label className="text-sm font-medium text-slate-700 mb-1.5 block">Deadline *</label>
          <input
            type="datetime-local"
            value={form.deadline}
            onChange={e => setForm(f => ({ ...f, deadline: e.target.value }))}
            className={`w-full px-4 py-2.5 rounded-xl border ${errors.deadline ? 'border-red-300 bg-red-50' : 'border-slate-200'} focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 text-sm`}
          />
          {errors.deadline && <p className="text-xs text-red-500 mt-1">{errors.deadline}</p>}
        </div>
      </div>

      {/* File Upload Section */}
      <div className="space-y-3">
        <label className="text-sm font-medium text-slate-700 flex items-center gap-2">
          <Paperclip size={14} /> Attach Files
          <span className="text-xs font-normal text-slate-400">(PDF, DOCX, ZIP, PNG · max 50MB each)</span>
        </label>

        {/* Existing files when editing */}
        {editing && fileMeta[editing.id] && fileMeta[editing.id].length > 0 && (
          <div className="space-y-1.5">
            <p className="text-xs text-slate-500 font-medium">Current files:</p>
            <FilePreview
              files={fileMeta[editing.id]}
              showDelete
              compact
              onDelete={async (fileId) => {
                await deleteStoredFile(fileId);
                const updatedIds = (editing.fileIds || []).filter(id => id !== fileId);
                updateAssignment(editing.id, { fileIds: updatedIds });
                refresh();
              }}
            />
          </div>
        )}

        {/* New file picker */}
        <FileUpload
          label=""
          onFileSelect={addFileToSelection}
          compact
          hint="Click or drag files here"
        />

        {/* Selected files queue */}
        {selectedFiles.length > 0 && (
          <div className="bg-indigo-50/50 border border-indigo-100 rounded-xl p-3 space-y-2">
            <p className="text-xs font-medium text-indigo-700 flex items-center gap-1.5">
              <Upload size={12} /> {selectedFiles.length} file(s) ready to upload
            </p>
            {selectedFiles.map((file, idx) => (
              <div key={idx} className="flex items-center gap-2.5 bg-white rounded-lg px-3 py-2 text-sm">
                <FileText size={14} className="text-indigo-500 shrink-0" />
                <span className="truncate flex-1 text-slate-700">{file.name}</span>
                <span className="text-xs text-slate-400 shrink-0">{formatFileSize(file.size)}</span>
                <button type="button" onClick={() => removeFileFromSelection(idx)} className="p-0.5 hover:bg-red-50 rounded text-slate-400 hover:text-red-500 transition-colors">
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
        <button type="button" onClick={() => { setShowAdd(false); setEditing(null); }} className="px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-xl transition-colors">
          Cancel
        </button>
        <button
          type="submit"
          disabled={uploading}
          className="px-5 py-2.5 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-colors flex items-center gap-2 disabled:opacity-50"
        >
          {uploading ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              Uploading...
            </>
          ) : (
            <>
              {selectedFiles.length > 0 && <Upload size={15} />}
              {editing ? 'Update Assignment' : 'Create Assignment'}
            </>
          )}
        </button>
      </div>
    </form>
  );

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Toast */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-xl shadow-lg flex items-center gap-2 text-sm font-medium animate-slideIn ${
          toast.type === 'success' ? 'bg-emerald-600 text-white' :
          toast.type === 'error' ? 'bg-red-600 text-white' :
          'bg-slate-800 text-white'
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
            <h2 className="text-lg font-semibold text-slate-900">Assignments</h2>
            <p className="text-xs text-slate-500">{filteredAssignments.length} assignments · {totalFiles} files attached</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex bg-slate-100 rounded-lg p-1">
            {(['all', 'active', 'past'] as const).map(f => (
              <button key={f} onClick={() => setFilter(f)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors capitalize ${filter === f ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
                {f}
              </button>
            ))}
          </div>
          {isTeacherOrAdmin && (
            <button onClick={openAdd} className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-medium hover:bg-indigo-700 transition-colors shadow-sm">
              <Plus size={16} /> New Assignment
            </button>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center">
              <FileText size={18} />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{assignments.length}</p>
              <p className="text-xs text-slate-500">Total</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
              <CheckCircle size={18} />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{activeCount}</p>
              <p className="text-xs text-slate-500">Active</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center">
              <Paperclip size={18} />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{totalFiles}</p>
              <p className="text-xs text-slate-500">Files</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-100 text-cyan-600 flex items-center justify-center">
              <HardDrive size={18} />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{formatFileSize(storageInfo.used)}</p>
              <p className="text-xs text-slate-500">Storage Used</p>
            </div>
          </div>
        </div>
      </div>

      {/* Assignment Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filteredAssignments.map(asgn => {
          const subject = subjects.find(s => s.id === asgn.subjectId);
          const group = groups.find(g => g.id === asgn.groupId);
          const dlStatus = getDeadlineStatus(asgn.deadline);
          const stats = getSubmissionStats(asgn.id);
          const assignmentFiles = fileMeta[asgn.id] || [];

          return (
            <div key={asgn.id} className="bg-white rounded-xl border border-slate-200 overflow-hidden hover:shadow-lg transition-all duration-300 group/card">
              <div className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="text-xs font-mono font-semibold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">{subject?.code || 'N/A'}</span>
                      <Badge variant={dlStatus.variant}>{dlStatus.text}</Badge>
                      {assignmentFiles.length > 0 && (
                        <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded flex items-center gap-1">
                          <Paperclip size={10} /> {assignmentFiles.length}
                        </span>
                      )}
                    </div>
                    <h3 className="font-semibold text-slate-900 line-clamp-1 group-hover/card:text-indigo-600 transition-colors">{asgn.title}</h3>
                  </div>
                  {isTeacherOrAdmin && (
                    <div className="flex items-center gap-1 ml-2 opacity-0 group-hover/card:opacity-100 transition-opacity">
                      <button onClick={() => openEdit(asgn)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-indigo-600 transition-colors" title="Edit">
                        <Pencil size={14} />
                      </button>
                      <button onClick={() => setConfirmDelete(asgn.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-600 transition-colors" title="Delete">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  )}
                </div>

                <p className="text-sm text-slate-500 line-clamp-2 mb-3">{asgn.description}</p>

                {/* File attachments preview */}
                {assignmentFiles.length > 0 && (
                  <div className="mb-3 space-y-1">
                    {assignmentFiles.slice(0, 2).map(file => (
                      <div key={file.id} className="flex items-center gap-2 bg-slate-50 rounded-lg px-2.5 py-1.5 text-xs">
                        <Paperclip size={11} className="text-slate-400 shrink-0" />
                        <span className="text-slate-600 truncate">{file.name}</span>
                        <span className="text-slate-400 shrink-0">{formatFileSize(file.size)}</span>
                      </div>
                    ))}
                    {assignmentFiles.length > 2 && (
                      <p className="text-xs text-slate-400 pl-1">+{assignmentFiles.length - 2} more file(s)</p>
                    )}
                  </div>
                )}

                <div className="flex items-center gap-3 text-xs text-slate-500 mb-4">
                  <div className="flex items-center gap-1.5">
                    <Clock size={12} />
                    <span>{new Date(asgn.deadline).toLocaleDateString('en', { month: 'short', day: 'numeric' })}</span>
                  </div>
                  <span className="text-slate-300">·</span>
                  <span>{group?.name}</span>
                  <span className="text-slate-300">·</span>
                  <span>{asgn.maxScore} pts</span>
                </div>

                {/* Submission stats */}
                <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                  <div className="flex items-center gap-3 text-xs">
                    <span className="text-emerald-600 font-medium">{stats.graded} graded</span>
                    <span className="text-blue-600 font-medium">{stats.submitted} submitted</span>
                  </div>
                  <button onClick={() => openView(asgn)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 text-slate-600 hover:bg-indigo-100 hover:text-indigo-600 transition-colors">
                    <Eye size={13} /> View
                  </button>
                </div>
              </div>
            </div>
          );
        })}
        {filteredAssignments.length === 0 && (
          <div className="col-span-full text-center py-16">
            <FileText size={48} className="text-slate-300 mx-auto mb-3" />
            <p className="text-slate-500 font-medium">No assignments found</p>
            <p className="text-sm text-slate-400">{isTeacherOrAdmin ? 'Create your first assignment' : 'No assignments available'}</p>
          </div>
        )}
      </div>

      {/* Add Modal */}
      <Modal isOpen={showAdd} onClose={() => setShowAdd(false)} title="Create New Assignment" size="lg">
        {renderForm()}
      </Modal>

      {/* Edit Modal */}
      <Modal isOpen={!!editing} onClose={() => setEditing(null)} title="Edit Assignment" size="lg">
        {renderForm()}
      </Modal>

      {/* View Modal */}
      <Modal isOpen={!!selected} onClose={() => setSelected(null)} title="Assignment Details" size="lg">
        {selected && (() => {
          const subject = subjects.find(s => s.id === selected.subjectId);
          const group = groups.find(g => g.id === selected.groupId);
          const teacher = teachers.find(t => t.id === selected.createdBy);
          const dlStatus = getDeadlineStatus(selected.deadline);
          const stats = getSubmissionStats(selected.id);

          return (
            <div className="space-y-6">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs font-mono font-semibold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">{subject?.code}</span>
                  <Badge variant={dlStatus.variant}>{dlStatus.text}</Badge>
                </div>
                <h3 className="text-xl font-bold text-slate-900">{selected.title}</h3>
                <p className="text-sm text-slate-500 mt-2 leading-relaxed">{selected.description}</p>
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
                  <p className="text-sm font-medium text-slate-900">{selected.maxScore}</p>
                </div>
                <div className="p-3 rounded-lg bg-slate-50">
                  <p className="text-xs text-slate-500 mb-1">Deadline</p>
                  <p className="text-sm font-medium text-slate-900">{new Date(selected.deadline).toLocaleString()}</p>
                </div>
              </div>

              {teacher && (
                <div className="p-3 rounded-lg bg-slate-50">
                  <p className="text-xs text-slate-500 mb-1">Created by</p>
                  <p className="text-sm font-medium text-slate-900">{teacher.firstName} {teacher.lastName}</p>
                </div>
              )}

              {/* Attached Files */}
              {selectedAssignmentFiles.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
                    <Paperclip size={14} /> Attached Files ({selectedAssignmentFiles.length})
                  </h4>
                  <FilePreview
                    files={selectedAssignmentFiles}
                    showDelete={isTeacherOrAdmin}
                    showPreview
                    onDelete={handleFileRemoveFromAssignment}
                  />
                </div>
              )}

              {selectedAssignmentFiles.length === 0 && (
                <div className="text-center py-4 bg-slate-50 rounded-xl">
                  <Paperclip size={20} className="text-slate-300 mx-auto mb-1" />
                  <p className="text-xs text-slate-400">No files attached to this assignment</p>
                </div>
              )}

              {/* Submission stats */}
              <div className="bg-slate-50 rounded-xl p-4">
                <h4 className="text-sm font-semibold text-slate-900 mb-3">Submissions Overview</h4>
                <div className="grid grid-cols-3 gap-3">
                  <div className="text-center p-2 bg-white rounded-lg">
                    <p className="text-lg font-bold text-emerald-600">{stats.graded}</p>
                    <p className="text-xs text-slate-500">Graded</p>
                  </div>
                  <div className="text-center p-2 bg-white rounded-lg">
                    <p className="text-lg font-bold text-blue-600">{stats.submitted}</p>
                    <p className="text-xs text-slate-500">Submitted</p>
                  </div>
                  <div className="text-center p-2 bg-white rounded-lg">
                    <p className="text-lg font-bold text-amber-600">{stats.pending}</p>
                    <p className="text-xs text-slate-500">Pending</p>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}
      </Modal>

      {/* Delete Confirmation */}
      <Modal isOpen={!!confirmDelete} onClose={() => setConfirmDelete(null)} title="Delete Assignment" size="sm">
        <div className="space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center shrink-0">
              <AlertCircle size={20} className="text-red-600" />
            </div>
            <div>
              <p className="text-sm text-slate-700">Are you sure you want to delete this assignment?</p>
              <p className="text-xs text-slate-500 mt-1">All associated files and submissions will be permanently removed.</p>
            </div>
          </div>
          <div className="flex items-center justify-end gap-3">
            <button onClick={() => setConfirmDelete(null)} className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-xl transition-colors">
              Cancel
            </button>
            <button onClick={handleDeleteConfirm} className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-xl transition-colors">
              Delete
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
