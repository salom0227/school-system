import { useState } from 'react';
import { useData } from '../contexts/DataContext';
import { Teacher } from '../types';
import Badge from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import { Plus, Eye, Pencil, Trash2 } from 'lucide-react';

export default function TeachersPage() {
  const { teachers, subjects, createTeacher, updateTeacher, deleteTeacher, refresh } = useData();
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState<Teacher | null>(null);
  const [viewing, setViewing] = useState<Teacher | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const departments = ['Computer Science', 'Mathematics', 'Physics', 'Chemistry', 'Biology', 'Economics', 'English', 'History'];

  const emptyForm = {
    firstName: '', lastName: '', email: '', phone: '',
    department: '', qualification: '', employeeId: '',
    password: '', subjects: [] as string[],
  };
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const openAdd = () => {
    const nextId = teachers.length + 1;
    setForm({ ...emptyForm, employeeId: `EMP-${String(nextId).padStart(3, '0')}` });
    setErrors({});
    setShowAdd(true);
  };

  const openEdit = (t: Teacher) => {
    setEditing(t);
    setForm({
      firstName: t.firstName, lastName: t.lastName, email: t.email, phone: t.phone || '',
      department: t.department, qualification: t.qualification, employeeId: t.employeeId,
      password: '', subjects: t.subjects || [],
    });
    setErrors({});
  };

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!form.firstName.trim()) errs.firstName = 'Required';
    if (!form.lastName.trim()) errs.lastName = 'Required';
    if (!form.email.trim()) errs.email = 'Required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.email = 'Invalid email';
    else if (teachers.some(t => t.email === form.email && t.id !== editing?.id)) errs.email = 'Email exists';
    if (!form.department) errs.department = 'Required';
    if (!form.password && !editing) errs.password = 'Required';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    if (editing) {
      updateTeacher(editing.id, {
        firstName: form.firstName, lastName: form.lastName, email: form.email,
        phone: form.phone, department: form.department, qualification: form.qualification,
        subjects: form.subjects,
      });
      setEditing(null);
    } else {
      const newTeacher: Teacher = {
        id: `teacher-${Date.now()}`,
        firstName: form.firstName, lastName: form.lastName, email: form.email,
        phone: form.phone, role: 'teacher', password: form.password,
        department: form.department, qualification: form.qualification,
        employeeId: form.employeeId, subjects: form.subjects,
        createdAt: new Date().toISOString(),
      };
      createTeacher(newTeacher);
    }
    setForm(emptyForm);
    setShowAdd(false);
    refresh();
  };

  const handleDelete = (id: string) => {
    deleteTeacher(id);
    setConfirmDelete(null);
    refresh();
  };

  const toggleSubject = (subId: string) => {
    setForm(prev => ({
      ...prev,
      subjects: prev.subjects.includes(subId)
        ? prev.subjects.filter(s => s !== subId)
        : [...prev.subjects, subId],
    }));
  };

  const inputClass = (field: string) =>
    `w-full px-3 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-colors ${errors[field] ? 'border-red-300 bg-red-50' : 'border-slate-300'}`;

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Teachers ({teachers.length})</h2>
          <p className="text-sm text-slate-500 mt-0.5">Manage faculty members and their assignments</p>
        </div>
        <button onClick={openAdd} className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700 transition-colors shadow-md shadow-emerald-600/25">
          <Plus size={16} /> Add Teacher
        </button>
      </div>

      {/* Teacher Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {teachers.map(teacher => (
          <div key={teacher.id} className="bg-white rounded-xl border border-slate-200 p-5 hover:border-emerald-300 hover:shadow-md transition-all group">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600 text-white flex items-center justify-center text-sm font-bold shadow-sm">
                  {teacher.firstName[0]}{teacher.lastName[0]}
                </div>
                <div>
                  <h3 className="font-semibold text-slate-900">{teacher.firstName} {teacher.lastName}</h3>
                  <p className="text-xs text-slate-500">{teacher.email}</p>
                </div>
              </div>
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button onClick={() => setViewing(teacher)} className="p-1.5 rounded-lg hover:bg-blue-50 text-slate-400 hover:text-blue-600 transition-colors">
                  <Eye size={14} />
                </button>
                <button onClick={() => openEdit(teacher)} className="p-1.5 rounded-lg hover:bg-amber-50 text-slate-400 hover:text-amber-600 transition-colors">
                  <Pencil size={14} />
                </button>
                <button onClick={() => setConfirmDelete(teacher.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-600 transition-colors">
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Badge variant="info">{teacher.department}</Badge>
                <Badge variant="neutral">{teacher.employeeId}</Badge>
              </div>
              <p className="text-xs text-slate-500 truncate">{teacher.qualification}</p>
              <div className="flex flex-wrap gap-1 pt-1">
                {(teacher.subjects || []).map(subId => {
                  const sub = subjects.find(s => s.id === subId);
                  return sub ? <Badge key={subId} variant="success">{sub.code}</Badge> : null;
                })}
                {(!teacher.subjects || teacher.subjects.length === 0) && (
                  <span className="text-xs text-slate-400 italic">No subjects assigned</span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {teachers.length === 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <p className="text-slate-500 font-medium">No teachers found</p>
          <p className="text-slate-400 text-sm mt-1">Add your first teacher to get started</p>
        </div>
      )}

      {/* View Modal */}
      <Modal isOpen={!!viewing} onClose={() => setViewing(null)} title="Teacher Details" size="lg">
        {viewing && (
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-600 text-white flex items-center justify-center text-2xl font-bold shadow-lg shadow-emerald-500/25">
                {viewing.firstName[0]}{viewing.lastName[0]}
              </div>
              <div>
                <h3 className="text-xl font-bold text-slate-900">{viewing.firstName} {viewing.lastName}</h3>
                <p className="text-sm text-slate-500">{viewing.email}</p>
                <div className="flex gap-2 mt-1">
                  <Badge variant="success">{viewing.department}</Badge>
                  <Badge variant="neutral">{viewing.employeeId}</Badge>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Qualification', value: viewing.qualification },
                { label: 'Phone', value: viewing.phone || 'N/A' },
                { label: 'Department', value: viewing.department },
                { label: 'Employee ID', value: viewing.employeeId },
                { label: 'Subjects', value: (viewing.subjects || []).length },
                { label: 'Status', value: 'Active' },
              ].map(item => (
                <div key={item.label} className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                  <p className="text-xs text-slate-500 mb-1">{item.label}</p>
                  <p className="text-sm font-medium text-slate-900">{item.value}</p>
                </div>
              ))}
            </div>
            <div>
              <p className="text-sm font-medium text-slate-700 mb-2">Assigned Subjects</p>
              <div className="space-y-2">
                {(viewing.subjects || []).map(subId => {
                  const sub = subjects.find(s => s.id === subId);
                  return sub ? (
                    <div key={sub.id} className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-100">
                      <div>
                        <p className="text-sm font-medium text-slate-900">{sub.name}</p>
                        <p className="text-xs text-slate-500">{sub.code} · {sub.credits} credits</p>
                      </div>
                      <Badge variant="info">Semester {sub.semester}</Badge>
                    </div>
                  ) : null;
                })}
                {(!viewing.subjects || viewing.subjects.length === 0) && (
                  <p className="text-sm text-slate-400 italic">No subjects assigned</p>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Add/Edit Modal */}
      <Modal isOpen={showAdd || !!editing} onClose={() => { setShowAdd(false); setEditing(null); setForm(emptyForm); setErrors({}); }} title={editing ? 'Edit Teacher' : 'Add New Teacher'} size="lg">
        <form className="space-y-4" onSubmit={handleSave}>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">First Name *</label>
              <input type="text" value={form.firstName} onChange={e => setForm({ ...form, firstName: e.target.value })} required className={inputClass('firstName')} placeholder="Enter first name" />
              {errors.firstName && <p className="text-xs text-red-500 mt-1">{errors.firstName}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Last Name *</label>
              <input type="text" value={form.lastName} onChange={e => setForm({ ...form, lastName: e.target.value })} required className={inputClass('lastName')} placeholder="Enter last name" />
              {errors.lastName && <p className="text-xs text-red-500 mt-1">{errors.lastName}</p>}
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Email *</label>
            <input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required className={inputClass('email')} placeholder="teacher@edums.uz" />
            {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email}</p>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Phone</label>
              <input type="tel" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} className={inputClass('phone')} placeholder="+998 90 000 00 00" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Employee ID</label>
              <input type="text" value={form.employeeId} onChange={e => setForm({ ...form, employeeId: e.target.value })} className={inputClass('employeeId')} placeholder="EMP-001" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Department *</label>
              <select value={form.department} onChange={e => setForm({ ...form, department: e.target.value })} required className={inputClass('department')}>
                <option value="">Select department</option>
                {departments.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
              {errors.department && <p className="text-xs text-red-500 mt-1">{errors.department}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Qualification</label>
              <input type="text" value={form.qualification} onChange={e => setForm({ ...form, qualification: e.target.value })} className={inputClass('qualification')} placeholder="PhD, MSc, etc." />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Assign Subjects</label>
            <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto p-2 bg-slate-50 rounded-lg border border-slate-200">
              {subjects.map(sub => (
                <label key={sub.id} className={`flex items-center gap-2 p-2 rounded-lg cursor-pointer transition-colors ${form.subjects.includes(sub.id) ? 'bg-emerald-50 border border-emerald-200' : 'hover:bg-slate-100 border border-transparent'}`}>
                  <input
                    type="checkbox"
                    checked={form.subjects.includes(sub.id)}
                    onChange={() => toggleSubject(sub.id)}
                    className="w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500"
                  />
                  <div>
                    <p className="text-sm font-medium text-slate-700">{sub.name}</p>
                    <p className="text-xs text-slate-400">{sub.code} · {sub.credits} cr</p>
                  </div>
                </label>
              ))}
            </div>
          </div>
          {!editing && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Password *</label>
              <input type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required className={inputClass('password')} placeholder="Set initial password" />
              {errors.password && <p className="text-xs text-red-500 mt-1">{errors.password}</p>}
            </div>
          )}
          <div className="flex gap-3 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => { setShowAdd(false); setEditing(null); setForm(emptyForm); setErrors({}); }} className="flex-1 px-4 py-2.5 border border-slate-300 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-50 transition-colors">Cancel</button>
            <button type="submit" className="flex-1 px-4 py-2.5 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700 shadow-md shadow-emerald-600/25 transition-colors">
              {editing ? 'Update Teacher' : 'Create Teacher'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <Modal isOpen={!!confirmDelete} onClose={() => setConfirmDelete(null)} title="Confirm Delete" size="sm">
        <div className="space-y-4">
          <div className="flex items-center gap-3 p-4 bg-red-50 rounded-xl border border-red-100">
            <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
              <Trash2 size={20} className="text-red-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-900">Delete this teacher?</p>
              <p className="text-xs text-slate-500">This action cannot be undone. All related data will be removed.</p>
            </div>
          </div>
          <div className="flex gap-3">
            <button onClick={() => setConfirmDelete(null)} className="flex-1 px-4 py-2.5 border border-slate-300 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-50 transition-colors">Cancel</button>
            <button onClick={() => confirmDelete && handleDelete(confirmDelete)} className="flex-1 px-4 py-2.5 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 shadow-md shadow-red-600/25 transition-colors">Delete</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
