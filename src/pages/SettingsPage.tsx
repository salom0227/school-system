import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';
import { User, Mail, Phone, Lock, Save, CheckCircle, HardDrive, FileText, Trash2, AlertCircle, Database } from 'lucide-react';
import { getAllFileMetadata, getStorageUsage, formatFileSize, deleteFile } from '../services/fileStorage';
import { FileMetadata } from '../services/fileStorage';
import FilePreview from '../components/ui/FilePreview';

export default function SettingsPage() {
  const { user } = useAuth();
  const { resetAll, refresh } = useData();
  const [saved, setSaved] = useState(false);
  const [storageInfo, setStorageInfo] = useState({ used: 0, files: 0 });
  const [allFiles, setAllFiles] = useState<FileMetadata[]>([]);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [showClearFilesConfirm, setShowClearFilesConfirm] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    loadStorageInfo();
  }, []);

  const loadStorageInfo = async () => {
    const info = await getStorageUsage();
    setStorageInfo(info);
    setAllFiles(getAllFileMetadata());
  };

  if (!user) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleClearAllFiles = async () => {
    try {
      for (const file of allFiles) {
        await deleteFile(file.id);
      }
      await loadStorageInfo();
      refresh();
      showToast(`Deleted ${allFiles.length} files`, 'success');
      setShowClearFilesConfirm(false);
    } catch {
      showToast('Error clearing files', 'error');
    }
  };

  const handleFileDelete = async (_fileId: string) => {
    await loadStorageInfo();
    refresh();
  };

  const handleResetAll = () => {
    resetAll();
    handleClearAllFiles();
    setShowResetConfirm(false);
    showToast('All data reset to defaults', 'success');
  };

  const assignmentFiles = allFiles.filter(f => f.category === 'assignment');
  const submissionFiles = allFiles.filter(f => f.category === 'submission');
  const storagePercent = Math.min((storageInfo.used / (100 * 1024 * 1024)) * 100, 100); // 100MB max display

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fadeIn">
      {/* Toast */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-xl shadow-lg flex items-center gap-2 text-sm font-medium animate-slideIn ${
          toast.type === 'success' ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white'
        }`}>
          {toast.type === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
          {toast.message}
        </div>
      )}

      {/* Profile Section */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="p-6 border-b border-slate-100">
          <h3 className="font-semibold text-slate-900">Profile Settings</h3>
          <p className="text-sm text-slate-500">Manage your account information</p>
        </div>
        <form onSubmit={handleSave} className="p-6 space-y-5">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-16 h-16 rounded-2xl bg-primary-600 flex items-center justify-center text-white text-2xl font-bold">
              {user.firstName[0]}{user.lastName[0]}
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">{user.firstName} {user.lastName}</h3>
              <p className="text-sm text-slate-500 capitalize">{user.role}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">First Name</label>
              <div className="relative">
                <User size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input type="text" defaultValue={user.firstName}
                  className="w-full pl-9 pr-3 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Last Name</label>
              <input type="text" defaultValue={user.lastName}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent" />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
            <div className="relative">
              <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input type="email" defaultValue={user.email}
                className="w-full pl-9 pr-3 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent" />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Phone</label>
            <div className="relative">
              <Phone size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input type="tel" defaultValue={user.phone || ''}
                className="w-full pl-9 pr-3 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent" />
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button type="submit"
              className="flex items-center gap-2 px-5 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-medium hover:bg-primary-700 transition-colors shadow-lg shadow-primary-600/25">
              {saved ? <CheckCircle size={16} /> : <Save size={16} />}
              {saved ? 'Saved!' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>

      {/* Password Section */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="p-6 border-b border-slate-100">
          <h3 className="font-semibold text-slate-900">Change Password</h3>
          <p className="text-sm text-slate-500">Update your account password</p>
        </div>
        <form onSubmit={e => { e.preventDefault(); setSaved(true); setTimeout(() => setSaved(false), 2000); }} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Current Password</label>
            <div className="relative">
              <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input type="password" placeholder="Enter current password"
                className="w-full pl-9 pr-3 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent" />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">New Password</label>
              <input type="password" placeholder="Enter new password"
                className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Confirm Password</label>
              <input type="password" placeholder="Confirm new password"
                className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent" />
            </div>
          </div>
          <button type="submit"
            className="flex items-center gap-2 px-5 py-2.5 bg-slate-800 text-white rounded-xl text-sm font-medium hover:bg-slate-900 transition-colors">
            <Lock size={16} /> Update Password
          </button>
        </form>
      </div>

      {/* File Storage Section */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="p-6 border-b border-slate-100">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-slate-900 flex items-center gap-2">
                <HardDrive size={18} /> File Storage
              </h3>
              <p className="text-sm text-slate-500">Manage uploaded files stored in your browser</p>
            </div>
            {allFiles.length > 0 && (
              <button
                onClick={() => setShowClearFilesConfirm(true)}
                className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-xl transition-colors"
              >
                <Trash2 size={13} /> Clear All Files
              </button>
            )}
          </div>
        </div>
        <div className="p-6 space-y-5">
          {/* Storage usage bar */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-700">Storage Used</span>
              <span className="text-sm text-slate-500">{formatFileSize(storageInfo.used)}</span>
            </div>
            <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  storagePercent > 80 ? 'bg-red-500' : storagePercent > 50 ? 'bg-amber-500' : 'bg-indigo-500'
                }`}
                style={{ width: `${Math.max(storagePercent, 1)}%` }}
              />
            </div>
          </div>

          {/* File stats */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-slate-50 rounded-xl p-4 text-center">
              <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center mx-auto mb-2">
                <FileText size={18} />
              </div>
              <p className="text-lg font-bold text-slate-900">{storageInfo.files}</p>
              <p className="text-xs text-slate-500">Total Files</p>
            </div>
            <div className="bg-slate-50 rounded-xl p-4 text-center">
              <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center mx-auto mb-2">
                <FileText size={18} />
              </div>
              <p className="text-lg font-bold text-slate-900">{assignmentFiles.length}</p>
              <p className="text-xs text-slate-500">Assignment Files</p>
            </div>
            <div className="bg-slate-50 rounded-xl p-4 text-center">
              <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-2">
                <FileText size={18} />
              </div>
              <p className="text-lg font-bold text-slate-900">{submissionFiles.length}</p>
              <p className="text-xs text-slate-500">Submission Files</p>
            </div>
          </div>

          {/* File list */}
          {allFiles.length > 0 ? (
            <div>
              <h4 className="text-sm font-semibold text-slate-700 mb-3">All Stored Files</h4>
              <FilePreview
                files={allFiles}
                showDelete={user.role === 'admin'}
                showPreview
                onDelete={handleFileDelete}
              />
            </div>
          ) : (
            <div className="text-center py-8 bg-slate-50 rounded-xl">
              <HardDrive size={32} className="text-slate-300 mx-auto mb-3" />
              <p className="text-slate-500 font-medium">No files stored</p>
              <p className="text-xs text-slate-400 mt-1">Upload files through assignments or submissions</p>
            </div>
          )}
        </div>
      </div>

      {/* Danger Zone */}
      <div className="bg-white rounded-xl border border-red-200 overflow-hidden">
        <div className="p-6 border-b border-red-100">
          <h3 className="font-semibold text-red-700 flex items-center gap-2">
            <AlertCircle size={18} /> Danger Zone
          </h3>
          <p className="text-sm text-red-400">Irreversible actions</p>
        </div>
        <div className="p-6 space-y-4">
          <div className="flex items-center justify-between p-4 border border-red-100 rounded-xl">
            <div>
              <p className="text-sm font-medium text-slate-900">Reset All Data</p>
              <p className="text-xs text-slate-500">Reset all data to factory defaults. This cannot be undone.</p>
            </div>
            <button
              onClick={() => setShowResetConfirm(true)}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-red-600 border border-red-300 hover:bg-red-50 rounded-xl transition-colors"
            >
              <Database size={14} /> Reset
            </button>
          </div>
        </div>
      </div>

      {/* Clear Files Confirm */}
      {showClearFilesConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowClearFilesConfirm(false)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 animate-scaleIn">
            <div className="flex items-start gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center shrink-0">
                <Trash2 size={20} className="text-red-600" />
              </div>
              <div>
                <h3 className="font-semibold text-slate-900">Clear All Files</h3>
                <p className="text-sm text-slate-500 mt-1">
                  This will permanently delete {allFiles.length} files ({formatFileSize(storageInfo.used)}) from storage.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-3">
              <button onClick={() => setShowClearFilesConfirm(false)} className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-xl">Cancel</button>
              <button onClick={handleClearAllFiles} className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-xl">Delete All Files</button>
            </div>
          </div>
        </div>
      )}

      {/* Reset Confirm */}
      {showResetConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowResetConfirm(false)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 animate-scaleIn">
            <div className="flex items-start gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center shrink-0">
                <AlertCircle size={20} className="text-red-600" />
              </div>
              <div>
                <h3 className="font-semibold text-slate-900">Reset All Data</h3>
                <p className="text-sm text-slate-500 mt-1">This will reset all users, assignments, grades, and files to defaults. You will be logged out.</p>
              </div>
            </div>
            <div className="flex justify-end gap-3">
              <button onClick={() => setShowResetConfirm(false)} className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-xl">Cancel</button>
              <button onClick={handleResetAll} className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-xl">Reset Everything</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
