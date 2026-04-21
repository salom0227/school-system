// ─── IndexedDB File Storage Service ──────────────────────────────
// Stores actual file binary data in IndexedDB (supports large files)
// Tracks metadata in localStorage via the store layer

const DB_NAME = 'edums_files';
const DB_VERSION = 1;
const STORE_NAME = 'files';

export interface StoredFile {
  id: string;
  name: string;
  type: string;
  size: number;
  data: ArrayBuffer;
  uploadedBy: string;
  uploadedAt: string;
  category: 'assignment' | 'submission';
  referenceId: string; // assignmentId or submissionId
}

export interface FileMetadata {
  id: string;
  name: string;
  type: string;
  size: number;
  uploadedBy: string;
  uploadedAt: string;
  category: 'assignment' | 'submission';
  referenceId: string;
}

// Allowed MIME types
const ALLOWED_TYPES: Record<string, string> = {
  'application/pdf': 'pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/zip': 'zip',
  'application/x-zip-compressed': 'zip',
  'image/png': 'png',
};

const ALLOWED_EXTENSIONS = ['pdf', 'docx', 'zip', 'png'];
const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB

// ─── Validation ──────────────────────────────────────────────────
export function validateFile(file: File): { valid: boolean; error?: string } {
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  
  if (!ALLOWED_EXTENSIONS.includes(ext) && !ALLOWED_TYPES[file.type]) {
    return { valid: false, error: `File type ".${ext}" not allowed. Accepted: PDF, DOCX, ZIP, PNG` };
  }
  
  if (file.size > MAX_FILE_SIZE) {
    return { valid: false, error: `File too large (${formatFileSize(file.size)}). Maximum: 50MB` };
  }
  
  if (file.size === 0) {
    return { valid: false, error: 'File is empty' };
  }
  
  return { valid: true };
}

// ─── Format helpers ──────────────────────────────────────────────
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

export function getFileIcon(fileName: string): 'pdf' | 'docx' | 'zip' | 'png' | 'unknown' {
  const ext = fileName.split('.').pop()?.toLowerCase() || '';
  if (ext === 'pdf') return 'pdf';
  if (ext === 'docx' || ext === 'doc') return 'docx';
  if (ext === 'zip') return 'zip';
  if (ext === 'png') return 'png';
  return 'unknown';
}

export function getFileColor(fileName: string): string {
  const type = getFileIcon(fileName);
  switch (type) {
    case 'pdf': return 'text-red-500 bg-red-50';
    case 'docx': return 'text-blue-500 bg-blue-50';
    case 'zip': return 'text-amber-500 bg-amber-50';
    case 'png': return 'text-emerald-500 bg-emerald-50';
    default: return 'text-slate-500 bg-slate-50';
  }
}

// ─── IndexedDB connection ────────────────────────────────────────
function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    
    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('category', 'category', { unique: false });
        store.createIndex('referenceId', 'referenceId', { unique: false });
        store.createIndex('uploadedBy', 'uploadedBy', { unique: false });
      }
    };
  });
}

// ─── File Operations ─────────────────────────────────────────────

export async function saveFile(
  file: File,
  uploadedBy: string,
  category: 'assignment' | 'submission',
  referenceId: string
): Promise<FileMetadata> {
  const validation = validateFile(file);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const id = `file-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  const arrayBuffer = await file.arrayBuffer();
  
  const storedFile: StoredFile = {
    id,
    name: file.name,
    type: file.type,
    size: file.size,
    data: arrayBuffer,
    uploadedBy,
    uploadedAt: new Date().toISOString(),
    category,
    referenceId,
  };

  const db = await openDB();
  
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const request = store.put(storedFile);
    
    request.onsuccess = () => {
      // Save metadata to localStorage for quick lookup
      saveFileMetadata({
        id,
        name: file.name,
        type: file.type,
        size: file.size,
        uploadedBy,
        uploadedAt: storedFile.uploadedAt,
        category,
        referenceId,
      });
      
      resolve({
        id,
        name: file.name,
        type: file.type,
        size: file.size,
        uploadedBy,
        uploadedAt: storedFile.uploadedAt,
        category,
        referenceId,
      });
    };
    
    request.onerror = () => reject(request.error);
  });
}

export async function getFile(id: string): Promise<StoredFile | null> {
  const db = await openDB();
  
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const request = store.get(id);
    
    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error);
  });
}

export async function deleteFile(id: string): Promise<void> {
  const db = await openDB();
  
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const request = store.delete(id);
    
    request.onsuccess = () => {
      removeFileMetadata(id);
      resolve();
    };
    request.onerror = () => reject(request.error);
  });
}

export async function getFilesByReference(referenceId: string): Promise<StoredFile[]> {
  const db = await openDB();
  
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const index = store.index('referenceId');
    const request = index.getAll(referenceId);
    
    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error);
  });
}

export async function downloadFile(id: string): Promise<void> {
  const file = await getFile(id);
  if (!file) {
    throw new Error('File not found');
  }
  
  const blob = new Blob([file.data], { type: file.type });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  
  // Clean up the object URL
  setTimeout(() => URL.revokeObjectURL(url), 100);
}

export async function previewFile(id: string): Promise<string | null> {
  const file = await getFile(id);
  if (!file) return null;
  
  const blob = new Blob([file.data], { type: file.type });
  return URL.createObjectURL(blob);
}

// ─── Metadata in localStorage (for quick listing) ────────────────

const META_KEY = 'edums_file_metadata';

function loadMetadata(): FileMetadata[] {
  try {
    const raw = localStorage.getItem(META_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveMetadata(meta: FileMetadata[]) {
  localStorage.setItem(META_KEY, JSON.stringify(meta));
}

function saveFileMetadata(meta: FileMetadata) {
  const all = loadMetadata();
  // Replace existing or add new
  const idx = all.findIndex(m => m.id === meta.id);
  if (idx >= 0) {
    all[idx] = meta;
  } else {
    all.push(meta);
  }
  saveMetadata(all);
}

function removeFileMetadata(id: string) {
  const all = loadMetadata();
  saveMetadata(all.filter(m => m.id !== id));
}

export function getAllFileMetadata(): FileMetadata[] {
  return loadMetadata();
}

export function getFileMetadataByReference(referenceId: string): FileMetadata[] {
  return loadMetadata().filter(m => m.referenceId === referenceId);
}

export function getFileMetadataById(id: string): FileMetadata | undefined {
  return loadMetadata().find(m => m.id === id);
}

export function getFileMetadataByCategory(category: 'assignment' | 'submission'): FileMetadata[] {
  return loadMetadata().filter(m => m.category === category);
}

// ─── Storage usage info ──────────────────────────────────────────
export async function getStorageUsage(): Promise<{ used: number; files: number }> {
  const meta = loadMetadata();
  const totalSize = meta.reduce((sum, m) => sum + m.size, 0);
  return { used: totalSize, files: meta.length };
}
