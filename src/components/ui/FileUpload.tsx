import { useState, useRef, useCallback } from 'react';
import { Upload, X, FileText, Image, Archive, File as FileIcon, AlertCircle, CheckCircle } from 'lucide-react';
import { validateFile, formatFileSize, getFileIcon } from '../../services/fileStorage';

interface FileUploadProps {
  onFileSelect: (file: File) => void;
  onRemove?: () => void;
  selectedFile?: File | null;
  accept?: string;
  maxSize?: number;
  label?: string;
  hint?: string;
  error?: string;
  disabled?: boolean;
  compact?: boolean;
}

function FileTypeIcon({ type, className = '', size = 20 }: { type: string; className?: string; size?: number }) {
  switch (type) {
    case 'pdf': return <FileText size={size} className={`text-red-500 ${className}`} />;
    case 'docx': return <FileText size={size} className={`text-blue-500 ${className}`} />;
    case 'zip': return <Archive size={size} className={`text-amber-500 ${className}`} />;
    case 'png': return <Image size={size} className={`text-emerald-500 ${className}`} />;
    default: return <FileIcon size={size} className={`text-slate-400 ${className}`} />;
  }
}

export { FileTypeIcon };

export default function FileUpload({
  onFileSelect,
  onRemove,
  selectedFile,
  accept = '.pdf,.docx,.zip,.png',
  label = 'Upload File',
  hint,
  error: externalError,
  disabled = false,
  compact = false,
}: FileUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const displayError = externalError || validationError;

  const handleFile = useCallback((file: File) => {
    const validation = validateFile(file);
    if (!validation.valid) {
      setValidationError(validation.error || 'Invalid file');
      return;
    }
    setValidationError(null);
    onFileSelect(file);
  }, [onFileSelect]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (disabled) return;
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [disabled, handleFile]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    if (!disabled) setIsDragging(true);
  }, [disabled]);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    // Reset input so same file can be re-selected
    if (inputRef.current) inputRef.current.value = '';
  };

  const handleRemove = () => {
    setValidationError(null);
    if (onRemove) onRemove();
  };

  // Compact mode (inline file selector)
  if (compact) {
    return (
      <div className="space-y-1">
        {label && <label className="text-sm font-medium text-slate-700">{label}</label>}
        {selectedFile ? (
          <div className="flex items-center gap-3 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3">
            <FileTypeIcon type={getFileIcon(selectedFile.name)} className="shrink-0" size={20} />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-slate-900 truncate">{selectedFile.name}</p>
              <p className="text-xs text-slate-500">{formatFileSize(selectedFile.size)}</p>
            </div>
            <div className="flex items-center gap-1">
              <CheckCircle size={14} className="text-emerald-500" />
              {onRemove && (
                <button onClick={handleRemove} className="p-1 hover:bg-slate-200 rounded-lg transition-colors" title="Remove file">
                  <X size={14} className="text-slate-500" />
                </button>
              )}
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={disabled}
            className={`w-full flex items-center gap-3 px-4 py-3 border-2 border-dashed rounded-xl transition-colors ${
              displayError
                ? 'border-red-300 bg-red-50'
                : isDragging
                ? 'border-indigo-400 bg-indigo-50'
                : 'border-slate-200 hover:border-indigo-300 hover:bg-slate-50'
            } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
          >
            <Upload size={18} className={isDragging ? 'text-indigo-500' : 'text-slate-400'} />
            <span className="text-sm text-slate-500">Choose file or drag & drop</span>
          </button>
        )}
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          onChange={handleInputChange}
          className="hidden"
          disabled={disabled}
        />
        {displayError && (
          <p className="text-xs text-red-500 flex items-center gap-1 mt-1">
            <AlertCircle size={12} /> {displayError}
          </p>
        )}
      </div>
    );
  }

  // Full mode (drag & drop zone)
  return (
    <div className="space-y-2">
      {label && <label className="text-sm font-medium text-slate-700">{label}</label>}
      
      {selectedFile ? (
        <div className="border-2 border-emerald-200 bg-emerald-50/50 rounded-2xl p-6 text-center">
          <div className="w-16 h-16 rounded-2xl bg-white shadow-sm flex items-center justify-center mx-auto mb-4">
            <FileTypeIcon type={getFileIcon(selectedFile.name)} className="" size={32} />
          </div>
          <p className="text-sm font-semibold text-slate-900 mb-1 truncate max-w-xs mx-auto">{selectedFile.name}</p>
          <p className="text-xs text-slate-500 mb-4">{formatFileSize(selectedFile.size)}</p>
          <div className="flex items-center justify-center gap-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 text-xs font-medium">
              <CheckCircle size={12} /> Ready to upload
            </span>
            {onRemove && (
              <button
                onClick={handleRemove}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-100 text-red-600 text-xs font-medium hover:bg-red-200 transition-colors"
              >
                <X size={12} /> Remove
              </button>
            )}
          </div>
        </div>
      ) : (
        <div
          className={`border-2 border-dashed rounded-2xl p-8 text-center transition-all duration-200 ${
            displayError
              ? 'border-red-300 bg-red-50/50'
              : isDragging
              ? 'border-indigo-400 bg-indigo-50/50 scale-[1.02]'
              : 'border-slate-200 hover:border-indigo-300 hover:bg-slate-50/50'
          } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
          onClick={() => !disabled && inputRef.current?.click()}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
        >
          <div className={`w-14 h-14 rounded-2xl mx-auto mb-4 flex items-center justify-center transition-colors ${
            isDragging ? 'bg-indigo-100' : 'bg-slate-100'
          }`}>
            <Upload size={24} className={isDragging ? 'text-indigo-500' : 'text-slate-400'} />
          </div>
          <p className="text-sm font-medium text-slate-700 mb-1">
            {isDragging ? 'Drop your file here' : 'Click to upload or drag & drop'}
          </p>
          <p className="text-xs text-slate-400">
            {hint || 'PDF, DOCX, ZIP, PNG up to 50MB'}
          </p>
        </div>
      )}
      
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={handleInputChange}
        className="hidden"
        disabled={disabled}
      />
      
      {displayError && (
        <p className="text-xs text-red-500 flex items-center gap-1.5">
          <AlertCircle size={12} /> {displayError}
        </p>
      )}
    </div>
  );
}
