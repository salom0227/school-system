import { useState } from 'react';
import { useData } from '../contexts/DataContext';
import { Student } from '../types';
import DataTable from '../components/ui/DataTable';
import Badge from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import { Plus, Eye, Pencil, Trash2 } from 'lucide-react';

export default function StudentsPage() {
  const { students, groups, createStudent, updateStudent, deleteStudent, refresh } = useData();
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState<Student | null>(null);
  const [viewing, setViewing] = useState<Student | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  // Form state
  const emptyForm = {
    firstName: '', lastName: '', email: '', phone: '',
    groupId: '', courseYear: 1, gpa: 0,
    password: '', studentId: '',
  };
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const openAdd = () => {
    const nextId = students.length + 1;
    setForm({ ...emptyForm, studentId: `STU-2025-${String(nextId).padStart(3, '0')}` });
    setErrors({});
    setShowAdd(true);
  };

  const openEdit = (s: Student) => {
    setEditing(s);
    setForm({
      firstName: s.firstName, lastName: s.lastName, email: s.email, phone: s.phone || '',
      groupId: s.groupId, courseYear: s.courseYear, gpa: s.gpa,
      password: '', studentId: s.studentId,
    });
    setErrors({});
  };

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!form.firstName.trim()) errs.firstName = 'Required';
    if (!form.lastName.trim()) errs.lastName = 'Required';
    if (!form.email.trim()) errs.email = 'Required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.email = 'Invalid email';
    else if (students.some(s => s.email === form.email && s.id !== editing?.id)) errs.email = 'Email exists';
    if (!form.groupId) errs.groupId = 'Select a group';
    if (!form.password && !editing) errs.password = 'Required';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    if (editing) {
      updateStudent(editing.id, {
        firstName: form.firstName, lastName: form.lastName, email: form.email,
        phone: form.phone, groupId: form.groupId, courseYear: form.courseYear,
        gpa: form.gpa,
      });
      setEditing(null);
    } else {
      const newStudent: Student = {
        id: `student-${Date.now()}`,
        firstName: form.firstName, lastName: form.lastName, email: form.email,
        phone: form.phone, role: 'student', password: form.password,
        groupId: form.groupId, courseYear: form.courseYear, gpa: form.gpa,
        studentId: form.studentId, enrollmentDate: new Date().toISOString().split('T')[0],
        createdAt: new Date().toISOString(),
      };
      createStudent(newStudent);
    }
    setForm(emptyForm);
    setShowAdd(false);
    refresh();
  };

  const handleDelete = (id: string) => {
    deleteStudent(id);
    setConfirmDelete(null);
    refresh();
  };

  const columns = [
    {
      key: 'studentId',
      label: 'ID',
      sortable: true,
      render: (s: Student) => <span className="font-mono text-xs text-blue-600 bg-blue-50 px-2 py-0.5 rounded">{s.studentId}</span>,
    },
    {
      key: 'name',
      label: 'Student',
      sortable: true,
      render: (s: Student) => (
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 text-white flex items-center justify-center text-xs font-bold shadow-sm">
            {s.firstName[0]}{s.lastName[0]}
          </div>
          <div>
            <p className="font-medium text-slate-900">{s.firstName} {s.lastName}</p>
            <p className="text-xs text-slate-500">{s.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'groupId',
      label: 'Group',
      sortable: true,
      render: (s: Student) => {
        const group = groups.find(g => g.id === s.groupId);
        return group ? <Badge variant="primary">{group.name}</Badge> : <Badge variant="neutral">Unassigned</Badge>;
      },
    },
    {
      key: 'courseYear',
      label: 'Year',
      sortable: true,
      render: (s: Student) => <span className="text-sm text-slate-700 font-medium">Year {s.courseYear}</span>,
    },
    {
      key: 'gpa',
      label: 'GPA',
      sortable: true,
      render: (s: Student) => (
        <span className={`font-bold text-sm ${s.gpa >= 3.5 ? 'text-emerald-600' : s.gpa >= 3.0 ? 'text-blue-600' : s.gpa >= 2.5 ? 'text-amber-600' : 'text-red-600'}`}>
          {s.gpa.toFixed(2)}
        </span>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (s: Student) => (
        <div className="flex items-center gap-1">
          <button onClick={() => setViewing(s)} className="p-1.5 rounded-lg hover:bg-blue-50 text-slate-400 hover:text-blue-600 transition-colors" title="View">
            <Eye size={15} />
          </button>
          <button onClick={() => openEdit(s)} className="p-1.5 rounded-lg hover:bg-amber-50 text-slate-400 hover:text-amber-600 transition-colors" title="Edit">
            <Pencil size={15} />
          </button>
          <button onClick={() => setConfirmDelete(s.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-600 transition-colors" title="Delete">
            <Trash2 size={15} />
          </button>
        </div>
      ),
    },
  ];

  const inputClass = (field: string) =>
    `w-full px-3 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors ${errors[field] ? 'border-red-300 bg-red-50' : 'border-slate-300'}`;

  return (
    <div className="space-y-6 animate-fadeIn">
      <DataTable
        columns={columns}
        data={students}
        title={`Students (${students.length})`}
        searchKeys={['firstName', 'lastName', 'email', 'studentId']}
        actions={
          <button onClick={openAdd} className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors shadow-md shadow-blue-600/25">
            <Plus size={16} /> Add Student
          </button>
        }
      />

      {/* View Modal */}
      <Modal isOpen={!!viewing} onClose={() => setViewing(null)} title="Student Details" size="lg">
        {viewing && (
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-600 text-white flex items-center justify-center text-2xl font-bold shadow-lg shadow-blue-500/25">
                {viewing.firstName[0]}{viewing.lastName[0]}
              </div>
              <div>
                <h3 className="text-xl font-bold text-slate-900">{viewing.firstName} {viewing.lastName}</h3>
                <p className="text-sm text-slate-500">{viewing.email}</p>
                <div className="flex gap-2 mt-1">
                  <Badge variant="primary">{viewing.studentId}</Badge>
                  <Badge variant={viewing.gpa >= 3.5 ? 'success' : viewing.gpa >= 3.0 ? 'info' : 'warning'}>GPA: {viewing.gpa.toFixed(2)}</Badge>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Group', value: groups.find(g => g.id === viewing.groupId)?.name || 'Unassigned' },
                { label: 'Course Year', value: `Year ${viewing.courseYear}` },
                { label: 'Phone', value: viewing.phone || 'N/A' },
                { label: 'Enrolled', value: new Date(viewing.enrollmentDate).toLocaleDateString() },
                { label: 'Student ID', value: viewing.studentId },
                { label: 'Status', value: 'Active' },
              ].map(item => (
                <div key={item.label} className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                  <p className="text-xs text-slate-500 mb-1">{item.label}</p>
                  <p className="text-sm font-medium text-slate-900">{item.value}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>

      {/* Add/Edit Modal */}
      <Modal isOpen={showAdd || !!editing} onClose={() => { setShowAdd(false); setEditing(null); setForm(emptyForm); setErrors({}); }} title={editing ? 'Edit Student' : 'Add New Student'} size="lg">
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
            <input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required className={inputClass('email')} placeholder="student@edums.uz" />
            {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email}</p>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Phone</label>
              <input type="tel" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} className={inputClass('phone')} placeholder="+998 90 000 00 00" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Student ID</label>
              <input type="text" value={form.studentId} onChange={e => setForm({ ...form, studentId: e.target.value })} className={inputClass('studentId')} placeholder="STU-2025-001" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Group *</label>
              <select value={form.groupId} onChange={e => setForm({ ...form, groupId: e.target.value })} required className={inputClass('groupId')}>
                <option value="">Select group</option>
                {groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
              </select>
              {errors.groupId && <p className="text-xs text-red-500 mt-1">{errors.groupId}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Course Year</label>
              <select value={form.courseYear} onChange={e => setForm({ ...form, courseYear: parseInt(e.target.value) })} className={inputClass('courseYear')}>
                {[1, 2, 3, 4].map(y => <option key={y} value={y}>Year {y}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">GPA</label>
              <input type="number" step="0.01" min="0" max="5" value={form.gpa} onChange={e => setForm({ ...form, gpa: parseFloat(e.target.value) || 0 })} className={inputClass('gpa')} />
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
            <button type="submit" className="flex-1 px-4 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 shadow-md shadow-blue-600/25 transition-colors">
              {editing ? 'Update Student' : 'Create Student'}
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
              <p className="text-sm font-medium text-slate-900">Delete this student?</p>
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
