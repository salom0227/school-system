import { useState } from 'react';
import { useData } from '../contexts/DataContext';
import { Group } from '../types';
import Modal from '../components/ui/Modal';
import { Plus, Users, UserPlus, Pencil, Trash2, X, UserMinus } from 'lucide-react';

export default function GroupsPage() {
  const { groups, teachers, students, createGroup, updateGroup, deleteGroup, assignTeacherToGroup, updateStudent, refresh } = useData();
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState<Group | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [manageStudents, setManageStudents] = useState<Group | null>(null);

  // Form state
  const emptyForm = { name: '', courseYear: 1, department: '', curatorId: '' };
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const departments = ['Computer Science', 'Mathematics', 'Physics', 'Chemistry', 'Biology', 'Economics', 'English', 'History'];

  const getGroupStudents = (groupId: string) => students.filter(s => s.groupId === groupId);
  const getCurator = (id: string) => teachers.find(t => t.id === id);

  const openAdd = () => {
    setForm(emptyForm);
    setErrors({});
    setShowAdd(true);
  };

  const openEdit = (g: Group) => {
    setEditing(g);
    setForm({ name: g.name, courseYear: g.courseYear, department: g.department, curatorId: g.curatorId });
    setErrors({});
  };

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!form.name.trim()) errs.name = 'Required';
    else if (!editing && groups.some(g => g.name.toLowerCase() === form.name.toLowerCase())) errs.name = 'Name exists';
    if (!form.department) errs.department = 'Required';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    if (editing) {
      updateGroup(editing.id, {
        name: form.name, courseYear: form.courseYear,
        department: form.department, curatorId: form.curatorId,
      });
      setEditing(null);
    } else {
      const newGroup: Group = {
        id: `group-${Date.now()}`,
        name: form.name, courseYear: form.courseYear,
        department: form.department, curatorId: form.curatorId,
        studentCount: 0,
      };
      createGroup(newGroup);
    }
    setForm(emptyForm);
    setShowAdd(false);
    refresh();
  };

  const handleDelete = (id: string) => {
    deleteGroup(id);
    setConfirmDelete(null);
    refresh();
  };

  const handleAssignTeacher = (groupId: string, teacherId: string) => {
    assignTeacherToGroup(groupId, teacherId);
    refresh();
  };

  const handleAssignStudent = (groupId: string, studentId: string) => {
    updateStudent(studentId, { groupId });
    refresh();
  };

  const handleRemoveStudent = (studentId: string) => {
    updateStudent(studentId, { groupId: '' });
    refresh();
  };

  const inputClass = (field: string) =>
    `w-full px-3 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 transition-colors ${errors[field] ? 'border-red-300 bg-red-50' : 'border-slate-300'}`;

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Groups ({groups.length})</h2>
          <p className="text-sm text-slate-500 mt-0.5">Manage student groups, assign teachers and students</p>
        </div>
        <button onClick={openAdd} className="flex items-center gap-2 px-4 py-2.5 bg-purple-600 text-white rounded-lg text-sm font-medium hover:bg-purple-700 transition-colors shadow-md shadow-purple-600/25">
          <Plus size={16} /> Create Group
        </button>
      </div>

      {/* Group Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {groups.map(group => {
          const groupStudents = getGroupStudents(group.id);
          const curator = getCurator(group.curatorId);
          return (
            <div key={group.id} className="bg-white rounded-xl border border-slate-200 overflow-hidden hover:border-purple-300 hover:shadow-md transition-all group">
              {/* Card Header */}
              <div className="bg-gradient-to-r from-purple-500 to-purple-600 px-5 py-4 text-white">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-lg font-bold">{group.name}</h3>
                    <p className="text-purple-200 text-sm">{group.department} · Year {group.courseYear}</p>
                  </div>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => openEdit(group)} className="p-1.5 rounded-lg hover:bg-white/20 text-white/70 hover:text-white transition-colors">
                      <Pencil size={14} />
                    </button>
                    <button onClick={() => setConfirmDelete(group.id)} className="p-1.5 rounded-lg hover:bg-white/20 text-white/70 hover:text-white transition-colors">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>

              {/* Card Body */}
              <div className="p-5 space-y-4">
                {/* Curator */}
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Curator</p>
                  {curator ? (
                    <div className="flex items-center gap-2 p-2 bg-emerald-50 rounded-lg border border-emerald-100">
                      <div className="w-7 h-7 rounded-full bg-emerald-500 text-white flex items-center justify-center text-xs font-bold">
                        {curator.firstName[0]}{curator.lastName[0]}
                      </div>
                      <span className="text-sm font-medium text-slate-700">{curator.firstName} {curator.lastName}</span>
                    </div>
                  ) : (
                    <select
                      value=""
                      onChange={e => handleAssignTeacher(group.id, e.target.value)}
                      className="w-full px-3 py-2 border border-dashed border-slate-300 rounded-lg text-sm text-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500 bg-slate-50"
                    >
                      <option value="">Assign curator...</option>
                      {teachers.map(t => <option key={t.id} value={t.id}>{t.firstName} {t.lastName}</option>)}
                    </select>
                  )}
                </div>

                {/* Students */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Students</p>
                    <span className="text-xs font-bold text-purple-600">{groupStudents.length}</span>
                  </div>
                  <div className="space-y-1.5 max-h-36 overflow-y-auto">
                    {groupStudents.slice(0, 8).map(s => (
                      <div key={s.id} className="flex items-center justify-between p-2 bg-slate-50 rounded-lg group/item">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-[10px] font-bold">
                            {s.firstName[0]}{s.lastName[0]}
                          </div>
                          <span className="text-sm text-slate-700">{s.firstName} {s.lastName}</span>
                        </div>
                        <button onClick={() => handleRemoveStudent(s.id)} className="p-1 rounded opacity-0 group-hover/item:opacity-100 hover:bg-red-100 text-slate-400 hover:text-red-500 transition-all">
                          <X size={12} />
                        </button>
                      </div>
                    ))}
                    {groupStudents.length > 8 && (
                      <p className="text-xs text-slate-400 text-center py-1">+{groupStudents.length - 8} more</p>
                    )}
                    {groupStudents.length === 0 && (
                      <p className="text-xs text-slate-400 italic py-2 text-center">No students assigned</p>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-2 pt-2 border-t border-slate-100">
                  <button
                    onClick={() => setManageStudents(group)}
                    className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-purple-50 text-purple-700 rounded-lg text-sm font-medium hover:bg-purple-100 transition-colors"
                  >
                    <UserPlus size={14} /> Manage Students
                  </button>
                  {curator && (
                    <button
                      onClick={() => handleAssignTeacher(group.id, '')}
                      className="px-3 py-2 bg-slate-50 text-slate-500 rounded-lg text-sm hover:bg-slate-100 transition-colors"
                      title="Remove curator"
                    >
                      <UserMinus size={14} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {groups.length === 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <Users size={48} className="mx-auto text-slate-300 mb-3" />
          <p className="text-slate-500 font-medium">No groups created yet</p>
          <p className="text-slate-400 text-sm mt-1">Create your first group to organize students</p>
        </div>
      )}

      {/* Add/Edit Modal */}
      <Modal isOpen={showAdd || !!editing} onClose={() => { setShowAdd(false); setEditing(null); setForm(emptyForm); setErrors({}); }} title={editing ? 'Edit Group' : 'Create New Group'} size="md">
        <form className="space-y-4" onSubmit={handleSave}>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Group Name *</label>
            <input type="text" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required className={inputClass('name')} placeholder="e.g., CS-21" />
            {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name}</p>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Department *</label>
              <select value={form.department} onChange={e => setForm({ ...form, department: e.target.value })} required className={inputClass('department')}>
                <option value="">Select</option>
                {departments.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
              {errors.department && <p className="text-xs text-red-500 mt-1">{errors.department}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Course Year</label>
              <select value={form.courseYear} onChange={e => setForm({ ...form, courseYear: parseInt(e.target.value) })} className={inputClass('courseYear')}>
                {[1, 2, 3, 4].map(y => <option key={y} value={y}>Year {y}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Curator (Teacher)</label>
            <select value={form.curatorId} onChange={e => setForm({ ...form, curatorId: e.target.value })} className={inputClass('curatorId')}>
              <option value="">No curator</option>
              {teachers.map(t => <option key={t.id} value={t.id}>{t.firstName} {t.lastName} — {t.department}</option>)}
            </select>
          </div>
          <div className="flex gap-3 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => { setShowAdd(false); setEditing(null); setForm(emptyForm); setErrors({}); }} className="flex-1 px-4 py-2.5 border border-slate-300 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-50 transition-colors">Cancel</button>
            <button type="submit" className="flex-1 px-4 py-2.5 bg-purple-600 text-white rounded-lg text-sm font-medium hover:bg-purple-700 shadow-md shadow-purple-600/25 transition-colors">
              {editing ? 'Update Group' : 'Create Group'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Manage Students Modal */}
      <Modal isOpen={!!manageStudents} onClose={() => setManageStudents(null)} title={`Manage Students — ${manageStudents?.name}`} size="lg">
        {manageStudents && (() => {
          const currentStudents = getGroupStudents(manageStudents.id);
          const availableStudents = students.filter(s => s.groupId !== manageStudents.id);
          return (
            <div className="space-y-6">
              {/* Current Students */}
              <div>
                <h4 className="text-sm font-semibold text-slate-700 mb-2">Current Students ({currentStudents.length})</h4>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {currentStudents.map(s => (
                    <div key={s.id} className="flex items-center justify-between p-3 bg-emerald-50 rounded-lg border border-emerald-100">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center text-xs font-bold">
                          {s.firstName[0]}{s.lastName[0]}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-slate-900">{s.firstName} {s.lastName}</p>
                          <p className="text-xs text-slate-500">{s.email}</p>
                        </div>
                      </div>
                      <button onClick={() => handleRemoveStudent(s.id)} className="p-1.5 rounded-lg hover:bg-red-100 text-slate-400 hover:text-red-600 transition-colors">
                        <X size={16} />
                      </button>
                    </div>
                  ))}
                  {currentStudents.length === 0 && (
                    <p className="text-sm text-slate-400 italic py-4 text-center">No students in this group</p>
                  )}
                </div>
              </div>

              {/* Available Students */}
              <div>
                <h4 className="text-sm font-semibold text-slate-700 mb-2">Available Students ({availableStudents.length})</h4>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {availableStudents.map(s => (
                    <div key={s.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-100 hover:border-purple-200 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xs font-bold">
                          {s.firstName[0]}{s.lastName[0]}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-slate-900">{s.firstName} {s.lastName}</p>
                          <p className="text-xs text-slate-500">{s.email}</p>
                        </div>
                      </div>
                      <button onClick={() => handleAssignStudent(manageStudents.id, s.id)} className="flex items-center gap-1 px-3 py-1.5 bg-purple-600 text-white rounded-lg text-xs font-medium hover:bg-purple-700 transition-colors">
                        <Plus size={12} /> Add
                      </button>
                    </div>
                  ))}
                  {availableStudents.length === 0 && (
                    <p className="text-sm text-slate-400 italic py-4 text-center">All students are assigned to this group</p>
                  )}
                </div>
              </div>
            </div>
          );
        })()}
      </Modal>

      {/* Delete Confirmation */}
      <Modal isOpen={!!confirmDelete} onClose={() => setConfirmDelete(null)} title="Confirm Delete" size="sm">
        <div className="space-y-4">
          <div className="flex items-center gap-3 p-4 bg-red-50 rounded-xl border border-red-100">
            <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
              <Trash2 size={20} className="text-red-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-900">Delete this group?</p>
              <p className="text-xs text-slate-500">Students will become unassigned. This cannot be undone.</p>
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
