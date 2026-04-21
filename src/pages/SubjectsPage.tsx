import { useData } from '../contexts/DataContext';
import DataTable from '../components/ui/DataTable';
import Badge from '../components/ui/Badge';
import { Subject } from '../types';
import { BookOpen } from 'lucide-react';

export default function SubjectsPage() {
  const { subjects, teachers } = useData();

  const columns = [
    {
      key: 'code',
      label: 'Code',
      sortable: true,
      render: (s: Subject) => <span className="font-mono text-xs font-semibold text-primary-600 bg-primary-50 px-2 py-1 rounded">{s.code}</span>,
    },
    {
      key: 'name',
      label: 'Subject',
      sortable: true,
      render: (s: Subject) => (
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
            <BookOpen size={16} />
          </div>
          <span className="font-medium text-slate-900">{s.name}</span>
        </div>
      ),
    },
    {
      key: 'department',
      label: 'Department',
      render: (s: Subject) => <Badge variant="info">{s.department}</Badge>,
    },
    {
      key: 'credits',
      label: 'Credits',
      sortable: true,
      render: (s: Subject) => (
        <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-amber-100 text-amber-700 text-sm font-semibold">
          {s.credits}
        </span>
      ),
    },
    {
      key: 'semester',
      label: 'Semester',
      sortable: true,
      render: (s: Subject) => <Badge variant="neutral">Sem {s.semester}</Badge>,
    },
    {
      key: 'teacherId',
      label: 'Teacher',
      render: (s: Subject) => {
        const teacher = teachers.find(t => t.id === s.teacherId);
        return teacher ? (
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-[10px] font-semibold">
              {teacher.firstName[0]}{teacher.lastName[0]}
            </div>
            <span className="text-sm">{teacher.firstName} {teacher.lastName}</span>
          </div>
        ) : '—';
      },
    },
  ];

  return (
    <div className="animate-fadeIn">
      <DataTable
        columns={columns}
        data={subjects}
        title={`Subjects (${subjects.length})`}
        searchKeys={['name', 'code', 'department']}
      />
    </div>
  );
}
