import { useState } from 'react';
import { Database, Table2, Key, Link2, ArrowRight, ChevronDown, ChevronRight, Shield, Zap, Eye, FileText, Copy, Check } from 'lucide-react';
import Badge from '../components/ui/Badge';

interface TableDef {
  name: string;
  description: string;
  color: string;
  columns: {
    name: string;
    type: string;
    constraints: string[];
    description: string;
  }[];
}

const tables: TableDef[] = [
  {
    name: 'users',
    description: 'Central user table for all roles (admin, teacher, student)',
    color: 'blue',
    columns: [
      { name: 'id', type: 'UUID', constraints: ['PK', 'DEFAULT uuid_generate_v4()'], description: 'Unique identifier' },
      { name: 'full_name', type: 'VARCHAR(255)', constraints: ['NOT NULL'], description: 'User\'s full name' },
      { name: 'email', type: 'VARCHAR(255)', constraints: ['NOT NULL', 'UNIQUE', 'CHECK regex'], description: 'Email with format validation' },
      { name: 'password', type: 'VARCHAR(255)', constraints: ['NOT NULL'], description: 'Bcrypt hashed password' },
      { name: 'role', type: 'user_role', constraints: ['NOT NULL', 'DEFAULT student'], description: 'ENUM: admin, teacher, student' },
      { name: 'phone', type: 'VARCHAR(20)', constraints: ['CHECK regex'], description: 'Phone number with validation' },
      { name: 'avatar_url', type: 'VARCHAR(500)', constraints: [], description: 'Profile avatar URL' },
      { name: 'is_active', type: 'BOOLEAN', constraints: ['DEFAULT TRUE'], description: 'Soft delete flag' },
      { name: 'email_verified', type: 'BOOLEAN', constraints: ['DEFAULT FALSE'], description: 'Email verification status' },
      { name: 'last_login', type: 'TIMESTAMPTZ', constraints: [], description: 'Last login timestamp' },
      { name: 'created_at', type: 'TIMESTAMPTZ', constraints: ['DEFAULT NOW()'], description: 'Record creation time' },
      { name: 'updated_at', type: 'TIMESTAMPTZ', constraints: ['DEFAULT NOW()'], description: 'Last update time (auto-trigger)' },
    ],
  },
  {
    name: 'groups',
    description: 'Student groups / classes / cohorts',
    color: 'purple',
    columns: [
      { name: 'id', type: 'UUID', constraints: ['PK'], description: 'Unique identifier' },
      { name: 'name', type: 'VARCHAR(50)', constraints: ['NOT NULL', 'UNIQUE', 'CHECK format'], description: 'Group name (e.g., CS-21)' },
      { name: 'department_id', type: 'UUID', constraints: ['NOT NULL', 'FK → departments'], description: 'Department reference' },
      { name: 'course_year', type: 'SMALLINT', constraints: ['NOT NULL', 'CHECK 1-6'], description: 'Academic year' },
      { name: 'max_students', type: 'SMALLINT', constraints: ['DEFAULT 30', 'CHECK > 0'], description: 'Maximum capacity' },
      { name: 'teacher_id', type: 'UUID', constraints: ['FK → users', 'ON DELETE SET NULL'], description: 'Curator/advisor teacher' },
      { name: 'is_active', type: 'BOOLEAN', constraints: ['DEFAULT TRUE'], description: 'Active status' },
      { name: 'created_at', type: 'TIMESTAMPTZ', constraints: ['DEFAULT NOW()'], description: 'Creation timestamp' },
    ],
  },
  {
    name: 'students_groups',
    description: 'Junction table: many-to-many relationship between students and groups',
    color: 'cyan',
    columns: [
      { name: 'id', type: 'UUID', constraints: ['PK'], description: 'Unique identifier' },
      { name: 'student_id', type: 'UUID', constraints: ['NOT NULL', 'FK → users', 'ON DELETE CASCADE'], description: 'Student reference' },
      { name: 'group_id', type: 'UUID', constraints: ['NOT NULL', 'FK → groups', 'ON DELETE CASCADE'], description: 'Group reference' },
      { name: 'enrolled_at', type: 'TIMESTAMPTZ', constraints: ['DEFAULT NOW()'], description: 'Enrollment timestamp' },
      { name: 'is_active', type: 'BOOLEAN', constraints: ['DEFAULT TRUE'], description: 'Active enrollment status' },
    ],
  },
  {
    name: 'assignments',
    description: 'Homework, projects, and tasks assigned by teachers to groups',
    color: 'orange',
    columns: [
      { name: 'id', type: 'UUID', constraints: ['PK'], description: 'Unique identifier' },
      { name: 'title', type: 'VARCHAR(255)', constraints: ['NOT NULL'], description: 'Assignment title' },
      { name: 'description', type: 'TEXT', constraints: [], description: 'Detailed description' },
      { name: 'file_url', type: 'VARCHAR(500)', constraints: [], description: 'Attached file URL' },
      { name: 'subject_id', type: 'UUID', constraints: ['NOT NULL', 'FK → subjects', 'ON DELETE CASCADE'], description: 'Subject reference' },
      { name: 'group_id', type: 'UUID', constraints: ['NOT NULL', 'FK → groups', 'ON DELETE CASCADE'], description: 'Target group' },
      { name: 'created_by', type: 'UUID', constraints: ['NOT NULL', 'FK → users', 'ON DELETE CASCADE'], description: 'Teacher who created it' },
      { name: 'max_score', type: 'SMALLINT', constraints: ['DEFAULT 100', 'CHECK > 0'], description: 'Maximum possible score' },
      { name: 'deadline', type: 'TIMESTAMPTZ', constraints: ['NOT NULL', 'CHECK > created_at'], description: 'Submission deadline' },
      { name: 'is_active', type: 'BOOLEAN', constraints: ['DEFAULT TRUE'], description: 'Active status' },
      { name: 'created_at', type: 'TIMESTAMPTZ', constraints: ['DEFAULT NOW()'], description: 'Creation timestamp' },
      { name: 'updated_at', type: 'TIMESTAMPTZ', constraints: ['DEFAULT NOW()'], description: 'Last update (auto-trigger)' },
    ],
  },
  {
    name: 'submissions',
    description: 'Student submissions for assignments with grading info',
    color: 'green',
    columns: [
      { name: 'id', type: 'UUID', constraints: ['PK'], description: 'Unique identifier' },
      { name: 'assignment_id', type: 'UUID', constraints: ['NOT NULL', 'FK → assignments', 'ON DELETE CASCADE'], description: 'Assignment reference' },
      { name: 'student_id', type: 'UUID', constraints: ['NOT NULL', 'FK → users', 'ON DELETE CASCADE'], description: 'Student who submitted' },
      { name: 'file_url', type: 'VARCHAR(500)', constraints: [], description: 'Submitted file URL' },
      { name: 'content', type: 'TEXT', constraints: [], description: 'Text content of submission' },
      { name: 'score', type: 'SMALLINT', constraints: ['CHECK >= 0'], description: 'Assigned score' },
      { name: 'feedback', type: 'TEXT', constraints: [], description: 'Teacher feedback' },
      { name: 'status', type: 'submission_status', constraints: ['NOT NULL', 'DEFAULT pending'], description: 'ENUM: pending, submitted, graded, late' },
      { name: 'submitted_at', type: 'TIMESTAMPTZ', constraints: [], description: 'When submitted' },
      { name: 'graded_at', type: 'TIMESTAMPTZ', constraints: [], description: 'When graded' },
      { name: 'graded_by', type: 'UUID', constraints: ['FK → users', 'ON DELETE SET NULL'], description: 'Teacher who graded' },
      { name: 'created_at', type: 'TIMESTAMPTZ', constraints: ['DEFAULT NOW()'], description: 'Creation timestamp' },
      { name: 'updated_at', type: 'TIMESTAMPTZ', constraints: ['DEFAULT NOW()'], description: 'Last update (auto-trigger)' },
    ],
  },
  {
    name: 'attendance',
    description: 'Daily attendance records per student per scheduled class',
    color: 'red',
    columns: [
      { name: 'id', type: 'UUID', constraints: ['PK'], description: 'Unique identifier' },
      { name: 'student_id', type: 'UUID', constraints: ['NOT NULL', 'FK → users', 'ON DELETE CASCADE'], description: 'Student reference' },
      { name: 'schedule_id', type: 'UUID', constraints: ['NOT NULL', 'FK → schedules', 'ON DELETE CASCADE'], description: 'Schedule/class reference' },
      { name: 'group_id', type: 'UUID', constraints: ['NOT NULL', 'FK → groups', 'ON DELETE CASCADE'], description: 'Group reference' },
      { name: 'date', type: 'DATE', constraints: ['NOT NULL', 'DEFAULT CURRENT_DATE'], description: 'Attendance date' },
      { name: 'status', type: 'attendance_status', constraints: ['NOT NULL', 'DEFAULT present'], description: 'ENUM: present, absent, late, excused' },
      { name: 'remarks', type: 'VARCHAR(500)', constraints: [], description: 'Optional notes' },
      { name: 'recorded_by', type: 'UUID', constraints: ['FK → users', 'ON DELETE SET NULL'], description: 'Teacher who recorded' },
      { name: 'created_at', type: 'TIMESTAMPTZ', constraints: ['DEFAULT NOW()'], description: 'Creation timestamp' },
    ],
  },
  {
    name: 'grades',
    description: 'Academic grades for exams, quizzes, assignments, midterms, and finals',
    color: 'emerald',
    columns: [
      { name: 'id', type: 'UUID', constraints: ['PK'], description: 'Unique identifier' },
      { name: 'student_id', type: 'UUID', constraints: ['NOT NULL', 'FK → users', 'ON DELETE CASCADE'], description: 'Student reference' },
      { name: 'subject_id', type: 'UUID', constraints: ['NOT NULL', 'FK → subjects', 'ON DELETE CASCADE'], description: 'Subject reference' },
      { name: 'teacher_id', type: 'UUID', constraints: ['NOT NULL', 'FK → users', 'ON DELETE CASCADE'], description: 'Teacher who graded' },
      { name: 'value', type: 'SMALLINT', constraints: ['NOT NULL', 'CHECK 0-100', 'CHECK ≤ max_value'], description: 'Numeric grade value' },
      { name: 'max_value', type: 'SMALLINT', constraints: ['NOT NULL', 'DEFAULT 100'], description: 'Maximum possible grade' },
      { name: 'type', type: 'grade_type', constraints: ['NOT NULL'], description: 'ENUM: exam, quiz, assignment, midterm, final' },
      { name: 'date', type: 'DATE', constraints: ['NOT NULL', 'DEFAULT CURRENT_DATE'], description: 'Grade date' },
      { name: 'comment', type: 'TEXT', constraints: [], description: 'Teacher comment' },
      { name: 'is_final', type: 'BOOLEAN', constraints: ['DEFAULT FALSE'], description: 'Final grade flag' },
      { name: 'created_at', type: 'TIMESTAMPTZ', constraints: ['DEFAULT NOW()'], description: 'Creation timestamp' },
      { name: 'updated_at', type: 'TIMESTAMPTZ', constraints: ['DEFAULT NOW()'], description: 'Last update (auto-trigger)' },
    ],
  },
];

interface Relationship {
  from: string;
  to: string;
  fromCol: string;
  toCol: string;
  type: string;
  onDelete: string;
}

const relationships: Relationship[] = [
  { from: 'groups', to: 'users', fromCol: 'teacher_id', toCol: 'id', type: 'Many-to-One', onDelete: 'SET NULL' },
  { from: 'students_groups', to: 'users', fromCol: 'student_id', toCol: 'id', type: 'Many-to-One', onDelete: 'CASCADE' },
  { from: 'students_groups', to: 'groups', fromCol: 'group_id', toCol: 'id', type: 'Many-to-One', onDelete: 'CASCADE' },
  { from: 'assignments', to: 'groups', fromCol: 'group_id', toCol: 'id', type: 'Many-to-One', onDelete: 'CASCADE' },
  { from: 'assignments', to: 'users', fromCol: 'created_by', toCol: 'id', type: 'Many-to-One', onDelete: 'CASCADE' },
  { from: 'submissions', to: 'assignments', fromCol: 'assignment_id', toCol: 'id', type: 'Many-to-One', onDelete: 'CASCADE' },
  { from: 'submissions', to: 'users', fromCol: 'student_id', toCol: 'id', type: 'Many-to-One', onDelete: 'CASCADE' },
  { from: 'attendance', to: 'users', fromCol: 'student_id', toCol: 'id', type: 'Many-to-One', onDelete: 'CASCADE' },
  { from: 'attendance', to: 'groups', fromCol: 'group_id', toCol: 'id', type: 'Many-to-One', onDelete: 'CASCADE' },
  { from: 'grades', to: 'users', fromCol: 'student_id', toCol: 'id', type: 'Many-to-One', onDelete: 'CASCADE' },
  { from: 'grades', to: 'users', fromCol: 'teacher_id', toCol: 'id', type: 'Many-to-One', onDelete: 'CASCADE' },
];

const colorClasses: Record<string, { header: string; border: string; bg: string; text: string; icon: string }> = {
  blue: { header: 'bg-blue-600', border: 'border-blue-200', bg: 'bg-blue-50', text: 'text-blue-700', icon: 'bg-blue-100' },
  purple: { header: 'bg-purple-600', border: 'border-purple-200', bg: 'bg-purple-50', text: 'text-purple-700', icon: 'bg-purple-100' },
  cyan: { header: 'bg-cyan-600', border: 'border-cyan-200', bg: 'bg-cyan-50', text: 'text-cyan-700', icon: 'bg-cyan-100' },
  orange: { header: 'bg-orange-600', border: 'border-orange-200', bg: 'bg-orange-50', text: 'text-orange-700', icon: 'bg-orange-100' },
  green: { header: 'bg-green-600', border: 'border-green-200', bg: 'bg-green-50', text: 'text-green-700', icon: 'bg-green-100' },
  red: { header: 'bg-red-600', border: 'border-red-200', bg: 'bg-red-50', text: 'text-red-700', icon: 'bg-red-100' },
  emerald: { header: 'bg-emerald-600', border: 'border-emerald-200', bg: 'bg-emerald-50', text: 'text-emerald-700', icon: 'bg-emerald-100' },
};

export default function DatabaseSchemaPage() {
  const [expanded, setExpanded] = useState<string[]>(['users', 'assignments', 'submissions', 'attendance']);
  const [activeTab, setActiveTab] = useState<'tables' | 'relationships' | 'sql'>('tables');
  const [copied, setCopied] = useState(false);

  const toggle = (name: string) => {
    setExpanded(prev => prev.includes(name) ? prev.filter(n => n !== name) : [...prev, name]);
  };

  const sqlPreview = `-- Create the users table
CREATE TABLE users (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    full_name       VARCHAR(255) NOT NULL,
    email           VARCHAR(255) NOT NULL UNIQUE,
    password        VARCHAR(255) NOT NULL,
    role            user_role NOT NULL DEFAULT 'student',
    phone           VARCHAR(20),
    is_active       BOOLEAN DEFAULT TRUE,
    created_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create the groups table
CREATE TABLE groups (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name            VARCHAR(50) NOT NULL UNIQUE,
    course_year     SMALLINT NOT NULL CHECK (course_year BETWEEN 1 AND 6),
    teacher_id      UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create the students_groups junction table
CREATE TABLE students_groups (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    group_id        UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
    CONSTRAINT uq_student_group UNIQUE (student_id, group_id)
);

-- Create the assignments table
CREATE TABLE assignments (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title           VARCHAR(255) NOT NULL,
    description     TEXT,
    file_url        VARCHAR(500),
    group_id        UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
    created_by      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    deadline        TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create the submissions table
CREATE TABLE submissions (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    assignment_id   UUID NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
    student_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    file_url        VARCHAR(500),
    submitted_at    TIMESTAMP WITH TIME ZONE,
    CONSTRAINT uq_submission UNIQUE (assignment_id, student_id)
);

-- Create the attendance table
CREATE TABLE attendance (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    group_id        UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
    date            DATE NOT NULL DEFAULT CURRENT_DATE,
    status          attendance_status NOT NULL DEFAULT 'present',
    CONSTRAINT uq_attendance UNIQUE (student_id, group_id, date)
);`;

  const handleCopy = () => {
    navigator.clipboard.writeText(sqlPreview);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Hero Header */}
      <div className="bg-gradient-to-r from-slate-800 via-slate-900 to-slate-800 rounded-2xl p-6 text-white relative overflow-hidden">
        <div className="absolute right-0 top-0 w-96 h-96 bg-indigo-500/10 rounded-full -translate-y-1/2 translate-x-1/3" />
        <div className="absolute left-1/3 bottom-0 w-64 h-64 bg-emerald-500/10 rounded-full translate-y-1/2" />
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-12 h-12 bg-white/10 backdrop-blur rounded-xl flex items-center justify-center">
              <Database size={24} />
            </div>
            <div>
              <h2 className="text-2xl font-bold">PostgreSQL Database Schema</h2>
              <p className="text-slate-400 text-sm">EduMS — Educational Management System</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-3 mt-4">
            <div className="flex items-center gap-2 bg-white/10 backdrop-blur rounded-lg px-3 py-1.5">
              <Table2 size={14} />
              <span className="text-sm">{tables.length} Core Tables</span>
            </div>
            <div className="flex items-center gap-2 bg-white/10 backdrop-blur rounded-lg px-3 py-1.5">
              <Link2 size={14} />
              <span className="text-sm">{relationships.length} Relationships</span>
            </div>
            <div className="flex items-center gap-2 bg-white/10 backdrop-blur rounded-lg px-3 py-1.5">
              <Shield size={14} />
              <span className="text-sm">Role-Based Access</span>
            </div>
            <div className="flex items-center gap-2 bg-white/10 backdrop-blur rounded-lg px-3 py-1.5">
              <Zap size={14} />
              <span className="text-sm">Auto-Triggers</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex bg-white rounded-xl border border-slate-200 p-1">
        {([
          { id: 'tables', label: 'Tables & Columns', icon: <Table2 size={16} /> },
          { id: 'relationships', label: 'Relationships', icon: <Link2 size={16} /> },
          { id: 'sql', label: 'SQL Preview', icon: <FileText size={16} /> },
        ] as const).map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-all ${
              activeTab === tab.id
                ? 'bg-primary-600 text-white shadow-md'
                : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'
            }`}
          >
            {tab.icon}
            <span className="hidden sm:inline">{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Tables Tab */}
      {activeTab === 'tables' && (
        <div className="space-y-4">
          {tables.map(table => {
            const isExpanded = expanded.includes(table.name);
            const colors = colorClasses[table.color];
            return (
              <div key={table.name} className={`bg-white rounded-xl border ${colors.border} overflow-hidden transition-all duration-300 ${isExpanded ? 'shadow-lg' : 'shadow-sm'}`}>
                <button
                  onClick={() => toggle(table.name)}
                  className={`w-full flex items-center justify-between p-4 hover:bg-slate-50 transition-colors`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 ${colors.header} rounded-lg flex items-center justify-center text-white`}>
                      <Table2 size={18} />
                    </div>
                    <div className="text-left">
                      <h3 className="font-bold text-slate-900 font-mono text-sm">{table.name}</h3>
                      <p className="text-xs text-slate-500">{table.description}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`text-xs font-medium ${colors.text} ${colors.bg} px-2 py-1 rounded-full`}>
                      {table.columns.length} columns
                    </span>
                    {isExpanded ? <ChevronDown size={18} className="text-slate-400" /> : <ChevronRight size={18} className="text-slate-400" />}
                  </div>
                </button>

                {isExpanded && (
                  <div className="border-t border-slate-100 animate-fadeIn">
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="bg-slate-50">
                            <th className="text-left px-4 py-2 text-[10px] font-semibold text-slate-500 uppercase tracking-wider w-8"></th>
                            <th className="text-left px-4 py-2 text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Column</th>
                            <th className="text-left px-4 py-2 text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Type</th>
                            <th className="text-left px-4 py-2 text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Constraints</th>
                            <th className="text-left px-4 py-2 text-[10px] font-semibold text-slate-500 uppercase tracking-wider hidden lg:table-cell">Description</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                          {table.columns.map(col => {
                            const isPk = col.constraints.some(c => c === 'PK');
                            const isFk = col.constraints.some(c => c.startsWith('FK'));
                            return (
                              <tr key={col.name} className="hover:bg-slate-50/80 transition-colors">
                                <td className="px-4 py-2.5">
                                  {isPk ? <Key size={13} className="text-amber-500" /> :
                                   isFk ? <Link2 size={13} className="text-blue-500" /> :
                                   <span className="w-3 h-3 block rounded-full bg-slate-200" />}
                                </td>
                                <td className="px-4 py-2.5">
                                  <span className={`font-mono text-xs ${isPk ? 'font-bold text-amber-700' : isFk ? 'font-semibold text-blue-700' : 'text-slate-800'}`}>
                                    {col.name}
                                  </span>
                                </td>
                                <td className="px-4 py-2.5">
                                  <span className="text-xs font-mono bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                                    {col.type}
                                  </span>
                                </td>
                                <td className="px-4 py-2.5">
                                  <div className="flex flex-wrap gap-1">
                                    {col.constraints.map((c, i) => (
                                      <span key={i} className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
                                        c === 'PK' ? 'bg-amber-100 text-amber-700' :
                                        c.startsWith('FK') ? 'bg-blue-100 text-blue-700' :
                                        c === 'NOT NULL' ? 'bg-red-50 text-red-600' :
                                        c === 'UNIQUE' ? 'bg-purple-100 text-purple-700' :
                                        c.startsWith('DEFAULT') ? 'bg-emerald-50 text-emerald-600' :
                                        c.startsWith('CHECK') ? 'bg-orange-50 text-orange-600' :
                                        c.startsWith('ON DELETE') ? 'bg-slate-100 text-slate-600' :
                                        'bg-slate-100 text-slate-500'
                                      }`}>
                                        {c}
                                      </span>
                                    ))}
                                  </div>
                                </td>
                                <td className="px-4 py-2.5 hidden lg:table-cell">
                                  <span className="text-xs text-slate-500">{col.description}</span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Relationships Tab */}
      {activeTab === 'relationships' && (
        <div className="space-y-4">
          {/* Visual ERD-like Diagram */}
          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <h3 className="font-semibold text-slate-900 mb-6 flex items-center gap-2">
              <Eye size={18} className="text-primary-600" />
              Entity Relationship Diagram
            </h3>
            <div className="flex justify-center">
              <div className="grid grid-cols-3 gap-8 max-w-3xl">
                {/* Users - center */}
                <div className="col-start-2 row-start-1">
                  <div className="bg-blue-50 border-2 border-blue-300 rounded-xl p-4 text-center shadow-md">
                    <div className="w-10 h-10 bg-blue-600 rounded-lg mx-auto mb-2 flex items-center justify-center text-white"><Table2 size={18} /></div>
                    <h4 className="font-bold text-blue-900 font-mono text-sm">users</h4>
                    <p className="text-[10px] text-blue-600 mt-1">PK: id (UUID)</p>
                    <p className="text-[10px] text-blue-500">role: admin | teacher | student</p>
                  </div>
                </div>

                {/* Groups */}
                <div className="col-start-1 row-start-2">
                  <div className="bg-purple-50 border-2 border-purple-300 rounded-xl p-4 text-center shadow-md">
                    <div className="w-10 h-10 bg-purple-600 rounded-lg mx-auto mb-2 flex items-center justify-center text-white"><Table2 size={18} /></div>
                    <h4 className="font-bold text-purple-900 font-mono text-sm">groups</h4>
                    <p className="text-[10px] text-purple-600 mt-1">FK: teacher_id → users</p>
                  </div>
                </div>

                {/* students_groups */}
                <div className="col-start-2 row-start-2">
                  <div className="bg-cyan-50 border-2 border-cyan-300 rounded-xl p-4 text-center shadow-md">
                    <div className="w-10 h-10 bg-cyan-600 rounded-lg mx-auto mb-2 flex items-center justify-center text-white"><Link2 size={18} /></div>
                    <h4 className="font-bold text-cyan-900 font-mono text-sm">students_groups</h4>
                    <p className="text-[10px] text-cyan-600 mt-1">FK: student_id → users</p>
                    <p className="text-[10px] text-cyan-500">FK: group_id → groups</p>
                  </div>
                </div>

                {/* Assignments */}
                <div className="col-start-3 row-start-2">
                  <div className="bg-orange-50 border-2 border-orange-300 rounded-xl p-4 text-center shadow-md">
                    <div className="w-10 h-10 bg-orange-600 rounded-lg mx-auto mb-2 flex items-center justify-center text-white"><Table2 size={18} /></div>
                    <h4 className="font-bold text-orange-900 font-mono text-sm">assignments</h4>
                    <p className="text-[10px] text-orange-600 mt-1">FK: group_id → groups</p>
                    <p className="text-[10px] text-orange-500">FK: created_by → users</p>
                  </div>
                </div>

                {/* Attendance */}
                <div className="col-start-1 row-start-3">
                  <div className="bg-red-50 border-2 border-red-300 rounded-xl p-4 text-center shadow-md">
                    <div className="w-10 h-10 bg-red-600 rounded-lg mx-auto mb-2 flex items-center justify-center text-white"><Table2 size={18} /></div>
                    <h4 className="font-bold text-red-900 font-mono text-sm">attendance</h4>
                    <p className="text-[10px] text-red-600 mt-1">FK: student_id → users</p>
                    <p className="text-[10px] text-red-500">FK: group_id → groups</p>
                  </div>
                </div>

                {/* Submissions */}
                <div className="col-start-2 row-start-3">
                  <div className="bg-green-50 border-2 border-green-300 rounded-xl p-4 text-center shadow-md">
                    <div className="w-10 h-10 bg-green-600 rounded-lg mx-auto mb-2 flex items-center justify-center text-white"><Table2 size={18} /></div>
                    <h4 className="font-bold text-green-900 font-mono text-sm">submissions</h4>
                    <p className="text-[10px] text-green-600 mt-1">FK: assignment_id → assignments</p>
                    <p className="text-[10px] text-green-500">FK: student_id → users</p>
                  </div>
                </div>

                {/* Grades */}
                <div className="col-start-3 row-start-3">
                  <div className="bg-emerald-50 border-2 border-emerald-300 rounded-xl p-4 text-center shadow-md">
                    <div className="w-10 h-10 bg-emerald-600 rounded-lg mx-auto mb-2 flex items-center justify-center text-white"><Table2 size={18} /></div>
                    <h4 className="font-bold text-emerald-900 font-mono text-sm">grades</h4>
                    <p className="text-[10px] text-emerald-600 mt-1">FK: student_id → users</p>
                    <p className="text-[10px] text-emerald-500">FK: teacher_id → users</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Relationships Table */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="p-4 border-b border-slate-100">
              <h3 className="font-semibold text-slate-900">Foreign Key Relationships</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-slate-50">
                    <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">From Table</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Column</th>
                    <th className="text-center px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider"></th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">To Table</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Column</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Type</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">On Delete</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {relationships.map((rel, idx) => (
                    <tr key={idx} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3">
                        <span className="font-mono text-xs font-semibold text-slate-800">{rel.from}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-mono text-xs text-blue-600">{rel.fromCol}</span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <ArrowRight size={14} className="text-slate-400 mx-auto" />
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-mono text-xs font-semibold text-slate-800">{rel.to}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-mono text-xs text-amber-600">{rel.toCol}</span>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="info">{rel.type}</Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={rel.onDelete === 'CASCADE' ? 'danger' : 'warning'}>{rel.onDelete}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SQL Preview Tab */}
      {activeTab === 'sql' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="flex items-center justify-between p-4 border-b border-slate-100 bg-slate-50">
            <div className="flex items-center gap-2">
              <FileText size={16} className="text-slate-500" />
              <span className="text-sm font-medium text-slate-700">SQL Schema (Simplified Preview)</span>
            </div>
            <button
              onClick={handleCopy}
              className="flex items-center gap-2 px-3 py-1.5 bg-primary-600 text-white rounded-lg text-xs font-medium hover:bg-primary-700 transition-colors"
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? 'Copied!' : 'Copy SQL'}
            </button>
          </div>
          <div className="p-4 bg-slate-900 overflow-x-auto">
            <pre className="text-sm font-mono leading-relaxed">
              {sqlPreview.split('\n').map((line, i) => (
                <div key={i} className="flex">
                  <span className="text-slate-600 select-none w-8 text-right mr-4 flex-shrink-0 text-xs leading-relaxed">{i + 1}</span>
                  <span className={
                    line.trim().startsWith('--') ? 'text-emerald-400' :
                    line.includes('CREATE TABLE') ? 'text-blue-400 font-semibold' :
                    line.includes('PRIMARY KEY') || line.includes('NOT NULL') || line.includes('UNIQUE') ? 'text-amber-400' :
                    line.includes('REFERENCES') || line.includes('FK') ? 'text-cyan-400' :
                    line.includes('DEFAULT') ? 'text-purple-400' :
                    line.includes('CHECK') || line.includes('CONSTRAINT') ? 'text-orange-400' :
                    'text-slate-300'
                  }>
                    {line || '\u00A0'}
                  </span>
                </div>
              ))}
            </pre>
          </div>
          <div className="p-4 border-t border-slate-100 bg-slate-50">
            <p className="text-xs text-slate-500">
              💡 Full schema with all tables, triggers, views, and seed data is available in the <code className="bg-slate-200 px-1 rounded">database/</code> directory:
              <span className="font-semibold"> 001_schema.sql</span>,
              <span className="font-semibold"> 002_functions_triggers.sql</span>,
              <span className="font-semibold"> 003_seed_data.sql</span>
            </p>
          </div>
        </div>
      )}

      {/* Features Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="w-9 h-9 bg-amber-100 text-amber-600 rounded-lg flex items-center justify-center mb-3">
            <Key size={18} />
          </div>
          <h4 className="font-semibold text-slate-900 text-sm">UUID Primary Keys</h4>
          <p className="text-xs text-slate-500 mt-1">All tables use UUID v4 for globally unique, non-sequential identifiers</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="w-9 h-9 bg-blue-100 text-blue-600 rounded-lg flex items-center justify-center mb-3">
            <Shield size={18} />
          </div>
          <h4 className="font-semibold text-slate-900 text-sm">Constraint Checks</h4>
          <p className="text-xs text-slate-500 mt-1">Email regex, phone format, GPA range, deadline validation, and more</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="w-9 h-9 bg-emerald-100 text-emerald-600 rounded-lg flex items-center justify-center mb-3">
            <Zap size={18} />
          </div>
          <h4 className="font-semibold text-slate-900 text-sm">Auto Triggers</h4>
          <p className="text-xs text-slate-500 mt-1">updated_at timestamps, GPA recalculation, late submission detection</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="w-9 h-9 bg-purple-100 text-purple-600 rounded-lg flex items-center justify-center mb-3">
            <Eye size={18} />
          </div>
          <h4 className="font-semibold text-slate-900 text-sm">Database Views</h4>
          <p className="text-xs text-slate-500 mt-1">Pre-built views for student overview, attendance summary, grade reports</p>
        </div>
      </div>
    </div>
  );
}
