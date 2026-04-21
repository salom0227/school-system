import { useState } from 'react';
import { Download, Trash2, Eye, Loader2, ExternalLink, HardDrive } from 'lucide-react';
import { FileTypeIcon } from './FileUpload';
import { FileMetadata, formatFileSize, getFileIcon, downloadFile, previewFile, deleteFile } from '../../services/fileStorage';

interface FilePreviewProps {
  files: FileMetadata[];
  onDelete?: (fileId: string) => void;
  showDelete?: boolean;
  showPreview?: boolean;
  compact?: boolean;
}

export default function FilePreview({
  files,
  onDelete,
  showDelete = false,
  showPreview = true,
  compact = false,
}: FilePreviewProps) {
  const [downloading, setDownloading] = useState<string | null>(null);
  const [previewing, setPreviewing] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  if (files.length === 0) return null;

  const handleDownload = async (file: FileMetadata) => {
    setDownloading(file.id);
    try {
      await downloadFile(file.id);
    } catch (err) {
      console.error('Download failed:', err);
    } finally {
      setDownloading(null);
    }
  };

  const handlePreview = async (file: FileMetadata) => {
    // Only preview PNG and PDF
    if (!['png', 'pdf'].includes(getFileIcon(file.name))) {
      handleDownload(file);
      return;
    }
    
    setPreviewing(file.id);
    try {
      const url = await previewFile(file.id);
      if (url) {
        setPreviewUrl(url);
      }
    } catch (err) {
      console.error('Preview failed:', err);
    }
  };

  const handleDelete = async (file: FileMetadata) => {
    setDeleting(file.id);
    try {
      await deleteFile(file.id);
      if (onDelete) onDelete(file.id);
    } catch (err) {
      console.error('Delete failed:', err);
    } finally {
      setDeleting(null);
    }
  };

  const closePreview = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl(null);
    setPreviewing(null);
  };

  // Compact mode: single-line list
  if (compact) {
    return (
      <>
        <div className="space-y-1.5">
          {files.map(file => (
            <div
              key={file.id}
              className="flex items-center gap-2.5 bg-slate-50 hover:bg-slate-100 rounded-lg px-3 py-2 transition-colors group"
            >
              <FileTypeIcon type={getFileIcon(file.name)} size={16} />
              <span className="text-sm text-slate-700 truncate flex-1 min-w-0">{file.name}</span>
              <span className="text-xs text-slate-400 shrink-0">{formatFileSize(file.size)}</span>
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                {showPreview && (
                  <button onClick={() => handlePreview(file)} className="p-1 hover:bg-white rounded transition-colors" title="Preview">
                    <Eye size={13} className="text-slate-500" />
                  </button>
                )}
                <button
                  onClick={() => handleDownload(file)}
                  disabled={downloading === file.id}
                  className="p-1 hover:bg-white rounded transition-colors"
                  title="Download"
                >
                  {downloading === file.id ? (
                    <Loader2 size={13} className="text-indigo-500 animate-spin" />
                  ) : (
                    <Download size={13} className="text-indigo-500" />
                  )}
                </button>
                {showDelete && (
                  <button
                    onClick={() => handleDelete(file)}
                    disabled={deleting === file.id}
                    className="p-1 hover:bg-red-50 rounded transition-colors"
                    title="Delete"
                  >
                    {deleting === file.id ? (
                      <Loader2 size={13} className="text-red-500 animate-spin" />
                    ) : (
                      <Trash2 size={13} className="text-red-400 hover:text-red-600" />
                    )}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
        
        {/* Preview modal */}
        {previewUrl && previewing && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={closePreview} />
            <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col animate-scaleIn">
              <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <FileTypeIcon type={getFileIcon(files.find(f => f.id === previewing)?.name || '')} size={18} />
                  <span className="text-sm font-medium text-slate-900 truncate max-w-xs">
                    {files.find(f => f.id === previewing)?.name}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => handleDownload(files.find(f => f.id === previewing)!)} className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors" title="Download">
                    <Download size={16} className="text-slate-500" />
                  </button>
                  <a href={previewUrl} target="_blank" rel="noopener noreferrer" className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors" title="Open in new tab">
                    <ExternalLink size={16} className="text-slate-500" />
                  </a>
                  <button onClick={closePreview} className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors text-slate-500">✕</button>
                </div>
              </div>
              <div className="flex-1 p-4 overflow-auto bg-slate-50 flex items-center justify-center">
                {files.find(f => f.id === previewing)?.type.startsWith('image/') ? (
                  <img src={previewUrl} alt="Preview" className="max-w-full max-h-[70vh] rounded-lg shadow-sm" />
                ) : (
                  <iframe src={previewUrl} className="w-full h-[70vh] rounded-lg border border-slate-200" title="File preview" />
                )}
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  // Full mode: card-style
  return (
    <>
      <div className="space-y-2">
        {files.map(file => (
          <div
            key={file.id}
            className="flex items-center gap-4 bg-white border border-slate-200 rounded-xl px-4 py-3.5 hover:shadow-md transition-all group"
          >
            <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
              getFileIcon(file.name) === 'pdf' ? 'bg-red-50' :
              getFileIcon(file.name) === 'docx' ? 'bg-blue-50' :
              getFileIcon(file.name) === 'zip' ? 'bg-amber-50' :
              getFileIcon(file.name) === 'png' ? 'bg-emerald-50' : 'bg-slate-50'
            }`}>
              <FileTypeIcon type={getFileIcon(file.name)} size={22} />
            </div>
            
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-slate-900 truncate">{file.name}</p>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-xs text-slate-400 flex items-center gap-1">
                  <HardDrive size={10} /> {formatFileSize(file.size)}
                </span>
                <span className="text-xs text-slate-300">·</span>
                <span className="text-xs text-slate-400">
                  {new Date(file.uploadedAt).toLocaleDateString('en', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {showPreview && ['png', 'pdf'].includes(getFileIcon(file.name)) && (
                <button
                  onClick={() => handlePreview(file)}
                  className="p-2 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-indigo-600 transition-colors"
                  title="Preview"
                >
                  <Eye size={16} />
                </button>
              )}
              <button
                onClick={() => handleDownload(file)}
                disabled={downloading === file.id}
                className="p-2 rounded-lg hover:bg-indigo-50 text-slate-400 hover:text-indigo-600 transition-colors"
                title="Download"
              >
                {downloading === file.id ? (
                  <Loader2 size={16} className="animate-spin text-indigo-500" />
                ) : (
                  <Download size={16} />
                )}
              </button>
              {showDelete && (
                <button
                  onClick={() => handleDelete(file)}
                  disabled={deleting === file.id}
                  className="p-2 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-600 transition-colors"
                  title="Delete file"
                >
                  {deleting === file.id ? (
                    <Loader2 size={16} className="animate-spin text-red-500" />
                  ) : (
                    <Trash2 size={16} />
                  )}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Preview modal */}
      {previewUrl && previewing && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={closePreview} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col animate-scaleIn">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <FileTypeIcon type={getFileIcon(files.find(f => f.id === previewing)?.name || '')} size={18} />
                <span className="text-sm font-medium text-slate-900 truncate max-w-xs">
                  {files.find(f => f.id === previewing)?.name}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => handleDownload(files.find(f => f.id === previewing)!)} className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors" title="Download">
                  <Download size={16} className="text-slate-500" />
                </button>
                <a href={previewUrl} target="_blank" rel="noopener noreferrer" className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors" title="Open in new tab">
                  <ExternalLink size={16} className="text-slate-500" />
                </a>
                <button onClick={closePreview} className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors text-slate-500">✕</button>
              </div>
            </div>
            <div className="flex-1 p-4 overflow-auto bg-slate-50 flex items-center justify-center">
              {files.find(f => f.id === previewing)?.type.startsWith('image/') ? (
                <img src={previewUrl} alt="Preview" className="max-w-full max-h-[70vh] rounded-lg shadow-sm" />
              ) : (
                <iframe src={previewUrl} className="w-full h-[70vh] rounded-lg border border-slate-200" title="File preview" />
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
