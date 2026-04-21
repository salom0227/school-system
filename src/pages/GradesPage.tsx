import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';
import DataTable from '../components/ui/DataTable';
import Badge from '../components/ui/Badge';
import { Grade } from '../types';

export default function GradesPage() {
  const { user } = useAuth();
  const { grades, students, subjects, teachers } = useData();
  if (!user) return null;

  let filteredGrades = grades;
  if (user.role === 'student') {
    filteredGrades = grades.filter(g => g.studentId === user.id);
  } else if (user.role === 'teacher') {
    filteredGrades = grades.filter(g => g.teacherId === user.id);
  }

  const typeVariant = (type: string) => {
    switch (type) {
      case 'exam': return 'primary';
      case 'final': return 'danger';
      case 'midterm': return 'warning';
      case 'quiz': return 'info';
      default: return 'neutral';
    }
  };

  const columns = [
    {
      key: 'studentId',
      label: 'Student',
      render: (g: Grade) => {
        const student = students.find(s => s.id === g.studentId);
        if (!student) return '—';
        return (
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center text-[10px] font-semibold">
              {student.firstName[0]}{student.lastName[0]}
            </div>
            <span className="text-sm font-medium">{student.firstName} {student.lastName}</span>
          </div>
        );
      },
    },
    {
      key: 'subjectId',
      label: 'Subject',
      render: (g: Grade) => {
        const sub = subjects.find(s => s.id === g.subjectId);
        return <span className="text-sm">{sub?.name || '—'}</span>;
      },
    },
    {
      key: 'type',
      label: 'Type',
      render: (g: Grade) => <Badge variant={typeVariant(g.type) as any}>{g.type}</Badge>,
    },
    {
      key: 'value',
      label: 'Grade',
      sortable: true,
      render: (g: Grade) => {
        const pct = (g.value / g.maxValue) * 100;
        return (
          <div className="flex items-center gap-2">
            <span className={`text-sm font-bold ${pct >= 90 ? 'text-emerald-600' : pct >= 70 ? 'text-blue-600' : pct >= 60 ? 'text-amber-600' : 'text-red-600'}`}>
              {g.value}/{g.maxValue}
            </span>
            <div className="w-16 h-1.5 bg-slate-200 rounded-full overflow-hidden">
              <div className={`h-full rounded-full ${pct >= 90 ? 'bg-emerald-500' : pct >= 70 ? 'bg-blue-500' : pct >= 60 ? 'bg-amber-500' : 'bg-red-500'}`} style={{ width: `${pct}%` }} />
            </div>
          </div>
        );
      },
    },
    {
      key: 'date',
      label: 'Date',
      sortable: true,
      render: (g: Grade) => <span className="text-xs text-slate-500">{new Date(g.date).toLocaleDateString()}</span>,
    },
    ...(user.role !== 'student' ? [{
      key: 'teacherId',
      label: 'Teacher',
      render: (g: Grade) => {
        const teacher = teachers.find(t => t.id === g.teacherId);
        return teacher ? <span className="text-sm">{teacher.firstName} {teacher.lastName}</span> : '—';
      },
    }] : []),
  ];

  return (
    <div className="animate-fadeIn">
      <DataTable
        columns={columns}
        data={filteredGrades}
        title={`Grades (${filteredGrades.length})`}
        searchKeys={['type', 'date']}
      />
    </div>
  );
}
